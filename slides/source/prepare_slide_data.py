"""Sammelt alle Zahlen, die auf den Folien stehen, in slides/source/slide_data.json.

Die meisten Werte kommen aus results/. Einige Abbildungen (k-Distanz-Kurve,
Distanzhistogramme, Reachability-Plot) werden aus der Briefstichprobe neu berechnet;
dafür werden die Kursdaten in data/ gebraucht. Fehlen sie, werden diese Werte aus der
bisherigen slide_data.json übernommen (mit Hinweis).

    python slides/source/prepare_slide_data.py
"""

import json
import math
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import yaml
from scipy.stats import spearmanr

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "src"))
from textclust import cluster  # noqa: E402
from textclust.data import load_corpus  # noqa: E402
from textclust.represent import load_cached_embeddings, reduce, tfidf  # noqa: E402

R = ROOT / "results"
cfg = yaml.safe_load((ROOT / "config.yaml").read_text(encoding="utf-8"))
S = pd.read_csv(R / "summary.csv")
METRICS = ["n_clusters", "noise_ratio", "largest_cluster_share", "silhouette_clustered", "silhouette_all",
           "ari_all", "ami_all", "ami_clustered", "ari_clustered", "v_measure_all", "homogeneity_all",
           "completeness_all", "coverage", "param_eps", "runtime_s"]
LABEL = {"letters": "author", "news": "category", "imdb": "sentiment"}


def clean(o):
    if isinstance(o, float) and (math.isnan(o) or math.isinf(o)):
        return None
    if isinstance(o, dict):
        return {k: clean(v) for k, v in o.items()}
    if isinstance(o, (list, tuple)):
        return [clean(v) for v in o]
    if isinstance(o, (np.floating, np.integer)):
        return clean(o.item())
    return o


def rows(corpus, rep, method, label, **params):
    d = S[(S.corpus == corpus) & (S.representation == rep) & (S.method == method) & (S.label == label)]
    for k, v in params.items():
        d = d[d[f"param_{k}"] == v]
    return d


def one(corpus, rep, method, label, **params):
    d = rows(corpus, rep, method, label, **params)
    if len(d) != 1:
        return None
    r = d.iloc[0]
    return {k: (None if pd.isna(r[k]) else float(r[k])) for k in METRICS if k in r}


def kmeans(corpus, rep, label):
    d = rows(corpus, rep, "kmeans", label)
    if d.empty:
        return None
    return {"k": int(d.param_k.iloc[0]), "seeds": int(len(d)),
            **{f"{m}_mean": float(d[m].mean()) for m in ("ami_all", "ari_all", "silhouette_clustered", "v_measure_all")},
            **{f"{m}_sd": float(d[m].std(ddof=1)) for m in ("ami_all", "ari_all", "silhouette_clustered")}}


def reps_of(corpus):
    return sorted(S[S.corpus == corpus].representation.unique())


out = {"labels": LABEL, "corpora": {}}
for corpus in cfg["corpora"]:
    labels = sorted(S[S.corpus == corpus].label.unique())
    c = {"representations": reps_of(corpus), "labels": labels, "by_rep": {}}
    for rep in c["representations"]:
        e = {}
        for lab in labels:
            e[lab] = {
                "knee": one(corpus, rep, "dbscan", lab, min_samples=10, eps_rule="knee"),
                "nogiant": one(corpus, rep, "dbscan", lab, eps_rule="largest_cluster<=50%"),
                "optics": {str(xi): one(corpus, rep, "optics", lab, xi=xi) for xi in cfg["optics"]["xi"]},
                "hdbscan": one(corpus, rep, "hdbscan", lab),
                "kmeans": kmeans(corpus, rep, lab),
            }
        sweep_path = R / "sweeps" / f"{corpus}_{rep}.csv"
        if sweep_path.exists():
            sw = pd.read_csv(sweep_path)
            e["sweep"] = sw.round(4).to_dict(orient="list")
            valid = sw.dropna(subset=["silhouette_clustered"])
            e["spearman"] = {
                "n": int(len(valid)),
                "noise_silhouette": float(spearmanr(valid.noise_ratio, valid.silhouette_clustered).statistic),
                **{f"noise_ami_{lab}": float(spearmanr(valid.noise_ratio, valid[f"ami_all__{lab}"]).statistic)
                   for lab in labels}}
            best = sw.loc[sw[f"ami_all__{LABEL[corpus]}"].idxmax()]
            e["sweep_best"] = {"eps": float(best.eps), "ami": float(best[f"ami_all__{LABEL[corpus]}"]),
                               "noise": float(best.noise_ratio)}
        stab_path = R / "stability" / f"{corpus}_{rep}_dbscan.csv"
        if stab_path.exists():
            st = pd.read_csv(stab_path)
            e["stability"] = {"rule": st.eps_rule.iloc[0], "ari_mean": float(st.ari_vs_full.mean()),
                              "ari_sd": float(st.ari_vs_full.std(ddof=1)), "runs": int(len(st))}
        c["by_rep"][rep] = e
    out["corpora"][corpus] = c

# Kontingenztabellen, die auf den Folien gezeigt werden
ct = {}
for rep in ("tfidf_svd50", "emb_pca50"):
    for lab in ("author", "lang"):
        for rule in ("knee", "nogiant"):
            p = R / "contingency" / f"letters_{rep}_dbscan-{rule}_{lab}.csv"
            if p.exists():
                t = pd.read_csv(p, index_col=0)
                ct[f"{rep}_{rule}_{lab}"] = {"index": [str(i) for i in t.index], "columns": list(t.columns),
                                             "values": t.values.tolist()}
out["contingency"] = ct

terms = {}
for p in sorted((R / "terms").glob("*.json")):
    terms[p.stem] = json.loads(p.read_text(encoding="utf-8"))
out["terms"] = terms


def parse_report(path):
    """Liest einen Klassifikationsbericht, den evaluate.classification_view geschrieben hat.

    Klassenzeilen landen in "rows", die Mittelwertzeilen (micro, macro, weighted avg) in "averages".
    """
    lines = path.read_text(encoding="utf-8").splitlines()
    acc = float(lines[1].rsplit(":", 1)[1])
    rows_, avgs = [], []
    for line in lines[3:]:
        parts = line.split()
        if len(parts) < 5 or line.strip().startswith("precision"):
            continue
        name = " ".join(parts[:-4])
        p_, r_, f_, n_ = parts[-4:]
        entry = {"class": name, "precision": float(p_), "recall": float(r_), "f1": float(f_), "support": int(n_)}
        (avgs if name.endswith(" avg") else rows_).append(entry)
    macro = next((a for a in avgs if a["class"] == "macro avg"), None)
    return {"accuracy": acc, "macro_f1": macro["f1"] if macro else None, "header": lines[0], "rows": rows_, "averages": avgs}


out["reports"] = {p.stem: parse_report(p) for p in sorted((R / "reports").glob("*_dbscan-*.txt"))}

# Konfusionsmatrizen für den Anhang: je Korpus DBSCAN mit der bevorzugten Regel auf TF-IDF + SVD 50, Hauptlabel
conf = {}
for corpus, lab in LABEL.items():
    for rule in ("nogiant", "knee"):
        stem = f"{corpus}_tfidf_svd50_dbscan-{rule}_{lab}"
        p = R / "reports" / f"{stem}_confusion.csv"
        if p.exists():
            t = pd.read_csv(p, index_col=0)
            conf[corpus] = {"stem": stem, "rule": rule, "label": lab, "index": [str(i) for i in t.index],
                            "columns": list(t.columns), "values": t.values.tolist()}
            break
out["confusion"] = conf

gold_path = R / "gold_silhouette.csv"
out["gold_silhouette"] = pd.read_csv(gold_path).to_dict(orient="records") if gold_path.exists() else None

# ein Label pro Korpus (die Laufzeit ist für jedes Label gleich); OPTICS wird für alle ξ-Werte einmal angepasst
main = S[S.label == S.corpus.map(LABEL)]
runtime = main.groupby(["corpus", "representation", "method"]).runtime_s.sum().reset_index()
optics_fit = main[main.method == "optics"].groupby(["corpus", "representation"]).runtime_s.first()
for (c, rep), t in optics_fit.items():
    runtime.loc[(runtime.corpus == c) & (runtime.representation == rep) & (runtime.method == "optics"), "runtime_s"] = t
out["runtime"] = runtime.to_dict(orient="records")
env_files = sorted((R / "environment").glob("run_*.json"))
out["environment"] = json.loads(env_files[-1].read_text(encoding="utf-8"))["environment"] if env_files else None

emb_env = R / "environment" / "embeddings.json"
out["embedding_run"] = json.loads(emb_env.read_text(encoding="utf-8")) if emb_env.exists() else None

target = Path(__file__).with_name("slide_data.json")

# Abbildungen, die aus der Briefstichprobe neu berechnet werden
if not (ROOT / cfg["data_dir"]).exists():
    out["illustrations"] = json.loads(target.read_text(encoding="utf-8"))["illustrations"]
    print(f"Hinweis: {cfg['data_dir']}/ fehlt; Distanzhistogramme, k-Distanz und Reachability aus der bisherigen slide_data.json übernommen.")
    target.write_text(json.dumps(clean(out), indent=1, ensure_ascii=False), encoding="utf-8")
    print("geschrieben:", target)
    sys.exit(0)
corpus, _ = load_corpus(ROOT / cfg["data_dir"], "letters", cfg["sample_size"], cfg["seed"])
X, _ = tfidf(corpus.texts, **cfg["tfidf"])
spaces = {"tfidf": X, "tfidf_svd50": reduce(X, cfg["reduction_dims"], cfg["seed"])}
E = load_cached_embeddings(corpus.texts, cfg["embedding"]["model"], ROOT / cfg["cache_dir"])
if E is not None:
    spaces["emb"] = E
rng = np.random.default_rng(0)
pairs = rng.integers(0, len(corpus.texts), size=(200_000, 2))
pairs = pairs[pairs[:, 0] != pairs[:, 1]]
bins = np.linspace(0, 1.2, 25)
ill = {"hist_bins": bins.round(3).tolist(), "spaces": {}}
for name, M in spaces.items():
    D = cluster.distance_matrix(M)
    kd = cluster.k_distances(D, 10)
    d = D[pairs[:, 0], pairs[:, 1]]
    h, _ = np.histogram(d, bins=bins)
    entry = {"hist": (h / h.sum()).round(4).tolist(),
             "mean": float(d.mean()), "std": float(d.std()), "dims": int(M.shape[1])}
    if name == "tfidf_svd50":
        idx = np.linspace(0, len(kd) - 1, 120).astype(int)
        entry["kdist"] = kd[idx].round(4).tolist()
        entry["knee"] = cluster.knee(kd)
        res = cluster.run_optics(M, cfg["optics"]["min_samples"], [0.05], cfg["optics"]["min_cluster_size"])[0]
        r = res.extra["reachability_ordered"]
        r = np.where(np.isinf(r), np.nan, r)
        lab = res.labels[res.extra["ordering"]]
        edges = np.linspace(0, len(r), 251).astype(int)
        entry["reach"] = [float(np.nanmax(r[a:b])) if np.isfinite(r[a:b]).any() else None
                          for a, b in zip(edges[:-1], edges[1:])]
        entry["reach_clustered"] = [float((lab[a:b] != -1).mean()) for a, b in zip(edges[:-1], edges[1:])]
        entry["optics_noise"] = float((res.labels == -1).mean())
        entry["optics_clusters"] = int(res.labels.max() + 1)
    ill["spaces"][name] = entry
    del D
out["illustrations"] = ill

target.write_text(json.dumps(clean(out), indent=1, ensure_ascii=False), encoding="utf-8")
print("geschrieben:", target)
