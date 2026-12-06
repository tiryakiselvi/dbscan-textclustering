"""Führt die Versuchsreihe aus und schreibt Ergebnisse, Tabellen und Abbildungen.

    python run_experiments.py                                   # alles aus config.yaml
    python run_experiments.py --corpora letters_small --sample-size 0 --output smoke_test   # Schnelltest
    python run_experiments.py --representations emb emb_pca50   # nur die Embedding-Räume
    python run_experiments.py --gold-silhouette-only            # nur die Silhouette der Goldklassen, ohne Clustering

Jedes Paar aus Korpus und Repräsentation schreibt eine eigene Ergebnisdatei nach
results/runs/. Am Ende werden alle dort gefundenen Dateien zu results/summary.csv
zusammengeführt, so lassen sich Teilläufe kombinieren.

Goldlabels werden erst nach dem Clustering und nur für die Evaluation verwendet.
ε wird ohne Labels gewählt (Knick im k-Distanz-Graphen, Regel zum größten Cluster);
der ε-Sweep mit ARI/AMI ist eine diagnostische Analyse und wird auch so berichtet.
"""

from __future__ import annotations

import argparse
import json
import logging
import platform
import time
from pathlib import Path

import numpy as np
import pandas as pd
import scipy
import sklearn
import yaml
from sklearn.decomposition import PCA, TruncatedSVD
from sklearn.metrics import adjusted_rand_score

from textclust import cluster, evaluate, plots
from textclust.data import load_corpus
from textclust.represent import load_cached_embeddings, reduce, tfidf

log = logging.getLogger("experimente")

# deutsche Namen für Abbildungstitel
RULE_NAMES = {"knee": "Knick", "nogiant": "Regel ≤ 50 %"}
LABEL_NAMES = plots.LABEL_NAMES


def environment() -> dict:
    return {
        "python": platform.python_version(),
        "platform": platform.platform(),
        "processor": platform.processor() or platform.machine(),
        "numpy": np.__version__,
        "scipy": scipy.__version__,
        "scikit-learn": sklearn.__version__,
        "pandas": pd.__version__,
        "started": time.strftime("%Y-%m-%d %H:%M:%S"),
    }


def representations(corpus, cfg: dict, wanted: list[str] | None) -> tuple[dict, object]:
    """Baut die Merkmalsräume, die für dieses Korpus verfügbar (und angefordert) sind."""
    seed, dims = cfg["seed"], cfg["reduction_dims"]
    X_tfidf, vectorizer = tfidf(corpus.texts, **cfg["tfidf"])
    reps = {"tfidf": {"X": X_tfidf}, f"tfidf_svd{dims}": None}
    emb_cfg = cfg["embedding"]
    E = load_cached_embeddings(corpus.texts, emb_cfg["model"], cfg["cache_dir"])
    if E is None and (not wanted or any(w.startswith("emb") for w in wanted)):
        log.warning("%s: keine gespeicherten Embeddings für %s (siehe docs/REPRODUKTION.md, Schritt 5)", corpus.spec.name, emb_cfg["model"])
    else:
        reps["emb"] = {"X": E}
        reps[f"emb_pca{dims}"] = None
    if wanted:
        reps = {k: v for k, v in reps.items() if k in wanted}
    # Reduktionen werden nur berechnet, wenn sie angefordert sind
    if f"tfidf_svd{dims}" in reps:
        reps[f"tfidf_svd{dims}"] = {"X": reduce(X_tfidf, dims, seed)}
    if f"emb_pca{dims}" in reps:
        reps[f"emb_pca{dims}"] = {"X": reduce(E, dims, seed)}
    return reps, (X_tfidf, vectorizer)


def evaluate_result(res, D, corpus, cfg) -> list[dict]:
    rows = []
    intern = evaluate.internal(D, res.labels, cfg["silhouette_sample_size"], cfg["seed"])
    for label_key, y in corpus.labels.items():
        rows.append({"method": res.method, "label": label_key, "runtime_s": round(res.runtime_s, 3),
                     **{f"param_{k}": v for k, v in res.params.items()}, **intern,
                     **evaluate.external(y, res.labels)})
    return rows


def gold_silhouette(name: str, rep_name: str, D: np.ndarray, corpus, cfg: dict, out: Path) -> pd.DataFrame:
    """Silhouette der Goldklassen (Goldlabels als Clustering) für jedes Label; schreibt results/gold_silhouette/."""
    frame = pd.DataFrame([{"corpus": name, "representation": rep_name, "label": label_key,
                           "n_classes": int(len(np.unique(y))),
                           "silhouette_gold": evaluate.gold_silhouette(D, y, cfg["silhouette_sample_size"], cfg["seed"])}
                          for label_key, y in corpus.labels.items()])
    (out / "gold_silhouette").mkdir(exist_ok=True)
    frame.to_csv(out / "gold_silhouette" / f"{name}_{rep_name}.csv", index=False)
    return frame


def top_terms(X_tfidf, vectorizer, labels: np.ndarray, n: int = 8) -> dict:
    terms = np.asarray(vectorizer.get_feature_names_out())
    out = {}
    for c in np.unique(labels):
        if c == -1:
            continue
        centroid = np.asarray(X_tfidf[labels == c].mean(axis=0)).ravel()
        out[int(c)] = {"size": int((labels == c).sum()), "terms": terms[np.argsort(centroid)[::-1][:n]].tolist()}
    return out


def bootstrap_stability(D: np.ndarray, labels_full: np.ndarray, eps: float, min_samples: int,
                        y: np.ndarray, n_runs: int, share: float, seed: int) -> pd.DataFrame:
    """DBSCAN auf zufälligen Teilstichproben wiederholen und mit dem vollen Lauf auf denselben Texten vergleichen.

    Der ARI zwischen beiden Zuordnungen misst, wie stabil die gefundene Struktur ist;
    Rauschen zählt in beiden als eine Gruppe.
    """
    rng = np.random.default_rng(seed)
    rows = []
    for run in range(n_runs):
        idx = np.sort(rng.choice(len(labels_full), size=int(share * len(labels_full)), replace=False))
        sub = cluster.run_dbscan(D[np.ix_(idx, idx)], eps, min_samples).labels
        ext = evaluate.external(y[idx], sub)
        rows.append({"run": run, "n": len(idx),
                     "ari_vs_full": float(adjusted_rand_score(labels_full[idx], sub)),
                     "n_clusters": int(len(set(sub)) - (1 if -1 in sub else 0)),
                     "noise_ratio": float((sub == -1).mean()), "ami_all": ext["ami_all"]})
    return pd.DataFrame(rows)


def projection(X, seed: int) -> np.ndarray:
    model = TruncatedSVD(2, random_state=seed) if hasattr(X, "tocsr") else PCA(2, random_state=seed)
    return model.fit_transform(X)


def run_pair(name: str, rep_name: str, X, corpus, tfidf_parts, cfg: dict, out: Path, fig_dir: Path) -> pd.DataFrame:
    tag = f"{name}/{rep_name}"
    X_tfidf, vectorizer = tfidf_parts
    first_label = next(iter(corpus.labels))
    t0 = time.perf_counter()
    D = cluster.distance_matrix(X)
    rows = []

    def step(what):
        log.info("%s: %s nach %.0f s", tag, what, time.perf_counter() - t0)

    def add(results):
        for r in results:
            for row in evaluate_result(r, D, corpus, cfg):
                rows.append({"corpus": name, "representation": rep_name, **row})

    step("Distanzmatrix")
    gold_silhouette(name, rep_name, D, corpus, cfg, out)
    step("Silhouette der Goldklassen")

    # 1) DBSCAN mit ε am Knick des k-Distanz-Graphen (ohne Labels)
    knee = {}
    for ms in cfg["dbscan"]["min_samples"]:
        kdist = cluster.k_distances(D, ms)
        res = cluster.run_dbscan(D, cluster.knee(kdist), ms)
        res.params["eps_rule"] = "knee"
        add([res])
        knee[ms] = (res, kdist)
    ms = cfg["dbscan"]["sweep_min_samples"]
    res, kdist = knee[ms]
    plots.k_distance_plot(kdist, res.params["eps"], ms, f"k-Distanz-Graph · {tag}",
                          fig_dir / name / f"{rep_name}_kdistance.png")
    step("DBSCAN (Knick)")

    # 2) ε-Sweep (diagnostisch): Rauschen gegen ε (H1), Silhouette gegen AMI (H2)
    sweep_rows = []
    for eps in cluster.eps_grid(kdist, cfg["dbscan"]["sweep_points"]):
        r = cluster.run_dbscan(D, eps, ms)
        row = {"eps": eps, **evaluate.internal(D, r.labels, cfg["silhouette_sample_size"], cfg["seed"])}
        for label_key, y in corpus.labels.items():
            ext = evaluate.external(y, r.labels)
            for k in ("ami_all", "ari_all", "ami_clustered"):
                row[f"{k}__{label_key}"] = ext[k]
        sweep_rows.append(row)
    sweep = pd.DataFrame(sweep_rows)
    (out / "sweeps").mkdir(exist_ok=True)
    sweep.to_csv(out / "sweeps" / f"{name}_{rep_name}.csv", index=False)
    for label_key in corpus.labels:
        plots.eps_sweep_plot(sweep, f"ε-Sweep · {tag} · MinPts = {ms}",
                             fig_dir / name / f"{rep_name}_sweep_{label_key}.png", label_key)
    step("ε-Sweep")

    # 3) zweite labelfreie Regel: größtes ε, bei dem kein Cluster mehr als die Hälfte der Texte enthält
    candidates = {"knee": res}
    ok = sweep[(sweep["n_clusters"] >= 2) & (sweep["largest_cluster_share"] <= 0.5)]
    if len(ok):
        alt = cluster.run_dbscan(D, float(ok["eps"].max()), ms)
        alt.params["eps_rule"] = "largest_cluster<=50%"
        add([alt])
        candidates["nogiant"] = alt

    # 4) Tabellen, Berichte und Abbildungen für beide DBSCAN-Ergebnisse
    for sub in ("contingency", "terms", "reports"):
        (out / sub).mkdir(exist_ok=True)
    for rule, r in candidates.items():
        for label_key, y in corpus.labels.items():
            stem = f"{name}_{rep_name}_dbscan-{rule}_{label_key}"
            table = evaluate.contingency(y, r.labels)
            table.to_csv(out / "contingency" / f"{stem}.csv")
            plots.contingency_heatmap(table, f"DBSCAN ({RULE_NAMES[rule]}, ε = {r.params['eps']:.3f}) · {tag} · {LABEL_NAMES[label_key]}",
                                      fig_dir / name / f"{rep_name}_contingency_{rule}_{label_key}.png")
            view = evaluate.classification_view(y, r.labels)
            (out / "reports" / f"{stem}.txt").write_text(view["text"], encoding="utf-8")
            view["confusion"].to_csv(out / "reports" / f"{stem}_confusion.csv")
        if evaluate.internal(D, r.labels)["n_clusters"] >= 2:
            plots.silhouette_plot(D, r.labels, f"Silhouette · DBSCAN ({RULE_NAMES[rule]}) · {tag}",
                                  fig_dir / name / f"{rep_name}_silhouette_{rule}.png")
        (out / "terms" / f"{name}_{rep_name}_dbscan-{rule}.json").write_text(
            json.dumps(top_terms(X_tfidf, vectorizer, r.labels), ensure_ascii=False, indent=1), encoding="utf-8")

    # 5) Stabilität des bevorzugten DBSCAN-Ergebnisses auf Teilstichproben
    pref = candidates.get("nogiant", candidates["knee"])
    st = cfg["stability"]
    stab = bootstrap_stability(D, pref.labels, pref.params["eps"], ms, corpus.labels[first_label],
                               st["runs"], st["share"], cfg["seed"])
    stab.insert(0, "eps_rule", pref.params["eps_rule"])
    (out / "stability").mkdir(exist_ok=True)
    stab.to_csv(out / "stability" / f"{name}_{rep_name}_dbscan.csv", index=False)
    step("DBSCAN-Tabellen und Stabilität")

    # 6) 2D-Projektion (nur zur Veranschaulichung; darauf wird keine Metrik berechnet)
    if rep_name != "tfidf":
        P = projection(X, cfg["seed"])
        plots.projection_plot(P, pref.labels, corpus.labels[first_label],
                              f"2D-Projektion (PCA) · {tag}", fig_dir / name / f"{rep_name}_projection.png")

    # 7) OPTICS einmal anpassen, Cluster für mehrere ξ-Werte extrahieren
    oc = cfg["optics"]
    optics_results = cluster.run_optics(X, oc["min_samples"], oc["xi"], oc["min_cluster_size"])
    add(optics_results)
    ref = next((r for r in optics_results if r.params["xi"] == 0.05), optics_results[0])
    plots.reachability_plot(ref.extra["reachability_ordered"], ref.labels[ref.extra["ordering"]],
                            f"OPTICS · {tag} · ξ = {ref.params['xi']}",
                            fig_dir / name / f"{rep_name}_reachability.png")
    step("OPTICS")

    # 8) HDBSCAN als kurzer Ausblick (hierarchische Dichte, kein ε)
    hc = cfg["hdbscan"]
    add([cluster.run_hdbscan(D, hc["min_cluster_size"], hc["min_samples"])])
    step("HDBSCAN")

    # 9) K-Means als Vergleich mit Oracle-k und mehreren Seeds (nur dichte Räume)
    if not hasattr(X, "tocsr"):
        for label_key, y in corpus.labels.items():
            for seed in cfg["kmeans"]["seeds"]:
                km = cluster.run_kmeans(X, len(np.unique(y)), seed)
                km.params["k_rule"] = f"oracle:{label_key}"
                add([km])
        step("K-Means")

    D = None  # Distanzmatrix freigeben (auch in den inneren Funktionen)
    return pd.DataFrame(rows)


def run_corpus(name: str, cfg: dict, out: Path, fig_dir: Path, wanted: list[str] | None, gold_only: bool = False) -> None:
    corpus, report = load_corpus(cfg["data_dir"], name, cfg["sample_size"], cfg["seed"])
    log.info("%s: %d Texte (Seed %d)", name, len(corpus.texts), cfg["seed"])
    if gold_only:
        # nur Evaluation: dieselbe Stichprobe und dieselben Räume, aber kein Clustering
        reps, _ = representations(corpus, cfg, wanted)
        for rep_name, rep in reps.items():
            frame = gold_silhouette(name, rep_name, cluster.distance_matrix(rep["X"]), corpus, cfg, out)
            log.info("%s/%s: Silhouette der Goldklassen %s", name, rep_name,
                     ", ".join(f"{r.label} {r.silhouette_gold:.3f}" for r in frame.itertuples()))
        return
    (out / "samples").mkdir(parents=True, exist_ok=True)
    np.save(out / "samples" / f"{name}_seed{cfg['seed']}_n{len(corpus.indices)}.npy", corpus.indices)
    (out / "validation").mkdir(exist_ok=True)
    (out / "validation" / f"{name}.json").write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")

    reps, tfidf_parts = representations(corpus, cfg, wanted)
    (out / "runs").mkdir(exist_ok=True)
    for rep_name, rep in reps.items():
        t0 = time.perf_counter()
        frame = run_pair(name, rep_name, rep["X"], corpus, tfidf_parts, cfg, out, fig_dir)
        frame.to_csv(out / "runs" / f"{name}__{rep_name}.csv", index=False)
        log.info("%s/%s fertig nach %.0f s", name, rep_name, time.perf_counter() - t0)


def merge_gold(out: Path) -> None:
    files = sorted((out / "gold_silhouette").glob("*.csv"))
    if files:
        pd.concat([pd.read_csv(p) for p in files], ignore_index=True).to_csv(out / "gold_silhouette.csv", index=False)
        log.info("%s enthält jetzt %d Zeilen", out / "gold_silhouette.csv", sum(len(pd.read_csv(p)) for p in files))


def merge_runs(out: Path) -> pd.DataFrame:
    frames = [pd.read_csv(p) for p in sorted((out / "runs").glob("*.csv"))]
    summary = pd.concat(frames, ignore_index=True)
    summary.to_csv(out / "summary.csv", index=False)
    return summary


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--config", default="config.yaml", help="Konfigurationsdatei")
    parser.add_argument("--corpora", nargs="+", help="z. B. letters news imdb")
    parser.add_argument("--representations", nargs="+", help="z. B. tfidf tfidf_svd50 emb emb_pca50")
    parser.add_argument("--sample-size", type=int, help="0 = alle Texte verwenden")
    parser.add_argument("--output", help="results/ und figures/ stattdessen unterhalb dieses Ordners schreiben")
    parser.add_argument("--gold-silhouette-only", action="store_true",
                        help="nur die Silhouette der Goldklassen berechnen (kein Clustering, summary.csv bleibt unverändert)")
    args = parser.parse_args()

    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s", datefmt="%H:%M:%S")
    cfg = yaml.safe_load(Path(args.config).read_text(encoding="utf-8"))
    if args.corpora:
        cfg["corpora"] = args.corpora
    if args.sample_size is not None:
        cfg["sample_size"] = args.sample_size or None

    out, fig_dir = Path(cfg["results_dir"]), Path(cfg["figures_dir"])
    if args.output:
        out, fig_dir = Path(args.output) / "results", Path(args.output) / "figures"
    out.mkdir(parents=True, exist_ok=True)
    env = environment()
    for name in cfg["corpora"]:
        t0 = time.perf_counter()
        run_corpus(name, cfg, out, fig_dir, args.representations, args.gold_silhouette_only)
        log.info("%s fertig nach %.0f s", name, time.perf_counter() - t0)

    env["finished"] = time.strftime("%Y-%m-%d %H:%M:%S")
    merge_gold(out)
    if args.gold_silhouette_only:
        (out / "environment").mkdir(exist_ok=True)
        (out / "environment" / "gold_silhouette.json").write_text(
            json.dumps({"config": cfg, "environment": env, "arguments": vars(args)}, indent=2, ensure_ascii=False),
            encoding="utf-8")
        return
    tag = "_".join(cfg["corpora"]) + ("__" + "_".join(args.representations) if args.representations else "")
    (out / "environment").mkdir(exist_ok=True)
    (out / "environment" / f"run_{tag}.json").write_text(
        json.dumps({"config": cfg, "environment": env, "arguments": vars(args)}, indent=2, ensure_ascii=False),
        encoding="utf-8")
    summary = merge_runs(out)
    log.info("%s enthält jetzt %d Zeilen", out / "summary.csv", len(summary))


if __name__ == "__main__":
    main()
