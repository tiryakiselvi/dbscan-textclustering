"""Schreibt die wichtigsten Ergebnistabellen als Markdown nach results/TABELLEN.md.

    python scripts/make_tables.py
"""

from pathlib import Path

import pandas as pd
from scipy.stats import spearmanr

R = Path(__file__).resolve().parent.parent / "results"
S = pd.read_csv(R / "summary.csv")
MAIN = {"letters": "author", "news": "category", "imdb": "sentiment"}
NAMES = {"tfidf": "TF-IDF", "tfidf_svd50": "TF-IDF + SVD 50", "emb": "e5-Embeddings", "emb_pca50": "e5 + PCA 50"}
ORDER = ["tfidf", "tfidf_svd50", "emb", "emb_pca50"]
CORPUS_NAMES = {"letters": "Briefe", "news": "Huffington Post", "imdb": "IMDB"}
LABEL_NAMES = {"author": "Autor", "lang": "Sprache", "category": "Kategorie", "sentiment": "Sentiment"}


def f(x, d=2):
    if pd.isna(x):
        return "–"
    s = f"{x:.{d}f}"
    if s.startswith("-") and float(s) == 0:
        s = s[1:]  # kein „-0,00“
    return s.replace(".", ",")


def pct(x):
    return "–" if pd.isna(x) else f"{100 * x:.1f} %".replace(".", ",")


def pick(c, rep, method, label, **params):
    d = S[(S.corpus == c) & (S.representation == rep) & (S.method == method) & (S.label == label)]
    for k, v in params.items():
        d = d[d[f"param_{k}"] == v]
    return d


lines = ["# Ergebnistabellen", "",
         "Erzeugt mit `python scripts/make_tables.py` aus `results/summary.csv`. Je 10.000 Texte pro Korpus, Seed 42, "
         "MinPts = 10. AMI und ARI über **alle** Texte, Rauschen zählt als eigene Gruppe. Silhouette nur über geclusterte Texte "
         "(Kosinusdistanz). K-Means: Mittelwert ± Standardabweichung über 5 Seeds, k = Zahl der Goldklassen (Oracle-k).", ""]

for c, lab in MAIN.items():
    labels = sorted(S[S.corpus == c].label.unique())
    lines += [f"## {CORPUS_NAMES[c]} (Goldlabel: {', '.join(LABEL_NAMES[l] for l in labels)})", ""]
    head = ("| Repräsentation | Verfahren | Cluster | Rauschen | Silhouette | "
            + " | ".join(f"AMI {LABEL_NAMES[l]}" for l in labels) + f" | ARI {LABEL_NAMES[lab]} |")
    lines += [head, "|" + " --- |" * (5 + len(labels) + 1)]
    for rep in [r for r in ORDER if r in set(S[S.corpus == c].representation)]:
        variants = [("DBSCAN, Knick-ε", "dbscan", {"min_samples": 10, "eps_rule": "knee"}),
                    ("DBSCAN, Regel ≤ 50 %", "dbscan", {"eps_rule": "largest_cluster<=50%"}),
                    ("OPTICS, ξ = 0,05", "optics", {"xi": 0.05}),
                    ("HDBSCAN", "hdbscan", {})]
        for vname, method, params in variants:
            base = pick(c, rep, method, lab, **params)
            if base.empty:
                continue
            r = base.iloc[0]
            amis = [f(pick(c, rep, method, l, **params).iloc[0].ami_all) for l in labels]
            lines.append(f"| {NAMES[rep]} | {vname} | {int(r.n_clusters)} | {pct(r.noise_ratio)} | "
                         f"{f(r.silhouette_clustered)} | " + " | ".join(amis) + f" | {f(r.ari_all)} |")
        km = pick(c, rep, "kmeans", lab)
        if not km.empty:
            amis = []
            for l in labels:
                k2 = pick(c, rep, "kmeans", l)
                amis.append(f"{f(k2.ami_all.mean())} ± {f(k2.ami_all.std(ddof=1))}")
            lines.append(f"| {NAMES[rep]} | K-Means (Oracle-k) | {int(km.param_k.iloc[0])} | 0,0 % | "
                         f"{f(km.silhouette_clustered.mean())} | " + " | ".join(amis) + f" | {f(km.ari_all.mean())} |")
    lines.append("")

lines += ["## H2: Rauschanteil und Silhouette im ε-Sweep", "",
          "Spearman-Rangkorrelation über die ε-Werte mit mindestens zwei Clustern.", "",
          "| Korpus | Repräsentation | n | ρ(Rauschen, Silhouette) | ρ(Rauschen, AMI) |", "| --- | --- | --- | --- | --- |"]
for c, lab in MAIN.items():
    for rep in ORDER:
        p = R / "sweeps" / f"{c}_{rep}.csv"
        if not p.exists():
            continue
        sw = pd.read_csv(p).dropna(subset=["silhouette_clustered"])
        if len(sw) < 4:
            continue
        rs = spearmanr(sw.noise_ratio, sw.silhouette_clustered).statistic
        ra = spearmanr(sw.noise_ratio, sw[f"ami_all__{lab}"]).statistic
        lines.append(f"| {CORPUS_NAMES[c]} | {NAMES[rep]} | {len(sw)} | {f(rs)} | {f(ra)} |")
lines.append("")

GOLD = R / "gold_silhouette.csv"
if GOLD.exists():
    G = pd.read_csv(GOLD)
    lines += ["## Silhouette der Goldklassen im Vergleich zu den gefundenen Clustern", "",
              "Silhouette der Goldklassen: `silhouette_score(D, y, metric=\"precomputed\")` mit den Goldlabels als Clustering, "
              "über alle 10.000 Texte (Kosinusdistanz). DBSCAN und K-Means wie oben: Silhouette nur über geclusterte Texte, "
              "Rauschanteil in Klammern.", "",
              "| Korpus | Repräsentation | Goldlabel | Klassen | Silhouette Goldklassen | DBSCAN, Knick-ε | DBSCAN, Regel ≤ 50 % | K-Means (Oracle-k) |",
              "| --- | --- | --- | --- | --- | --- | --- | --- |"]
    for c in MAIN:
        for rep in ORDER:
            for g in G[(G.corpus == c) & (G.representation == rep)].sort_values("label").itertuples():
                cells = []
                for method, params in (("dbscan", {"min_samples": 10, "eps_rule": "knee"}),
                                       ("dbscan", {"eps_rule": "largest_cluster<=50%"})):
                    d = pick(c, rep, method, g.label, **params)
                    cells.append("–" if d.empty else f"{f(d.iloc[0].silhouette_clustered)} ({pct(d.iloc[0].noise_ratio)})")
                km = pick(c, rep, "kmeans", g.label)
                cells.append("–" if km.empty else f(km.silhouette_clustered.mean()))
                lines.append(f"| {CORPUS_NAMES[c]} | {NAMES[rep]} | {LABEL_NAMES[g.label]} | {g.n_classes} | "
                             f"**{f(g.silhouette_gold, 3)}** | " + " | ".join(cells) + " |")
    lines.append("")
else:
    print("Hinweis: results/gold_silhouette.csv fehlt; python run_experiments.py --gold-silhouette-only")

lines += ["## Stabilität von DBSCAN (5 Teilstichproben à 80 %)", "",
          "ARI zwischen dem Lauf auf der Teilstichprobe und dem vollen Lauf, auf denselben Texten.", "",
          "| Korpus | Repräsentation | ε-Regel | ARI Mittel | ARI Std. |", "| --- | --- | --- | --- | --- |"]
for c in MAIN:
    for rep in ORDER:
        p = R / "stability" / f"{c}_{rep}_dbscan.csv"
        if p.exists():
            st = pd.read_csv(p)
            lines.append(f"| {CORPUS_NAMES[c]} | {NAMES[rep]} | {st.eps_rule.iloc[0].replace('largest_cluster<=50%', '≤ 50 %')} | {f(st.ari_vs_full.mean(), 3)} | "
                         f"{f(st.ari_vs_full.std(ddof=1), 3)} |")
lines.append("")

lines += ["## Laufzeiten (Sekunden)", "",
          "DBSCAN: Summe über alle Läufe (MinPts 5/10/20 und Regel ≤ 50 %), ohne ε-Sweep und Distanzmatrix. OPTICS: eine Anpassung, "
          "die drei ξ-Werte werden daraus extrahiert. K-Means: Summe über 5 Seeds. Rechner: Linux, 2 CPU-Kerne, 8 GB RAM; TF-IDF- und Embedding-Läufe liefen gleichzeitig, die Zeiten sind daher nur Richtwerte.", "",
          "| Korpus | Repräsentation | DBSCAN | OPTICS | HDBSCAN | K-Means |", "| --- | --- | --- | --- | --- | --- |"]
for c, lab in MAIN.items():
    for rep in ORDER:
        d = S[(S.corpus == c) & (S.representation == rep) & (S.label == lab)]
        if d.empty:
            continue
        t = d.groupby("method").runtime_s.sum()
        if "optics" in t:  # OPTICS wird einmal angepasst; jede ξ-Zeile trägt dieselbe Anpassungszeit
            t["optics"] = d[d.method == "optics"].runtime_s.iloc[0]
        lines.append(f"| {CORPUS_NAMES[c]} | {NAMES[rep]} | {f(t.get('dbscan'), 1)} | {f(t.get('optics'), 1)} | "
                     f"{f(t.get('hdbscan'), 1)} | {f(t.get('kmeans'), 1)} |")
lines.append("")

(R / "TABELLEN.md").write_text("\n".join(lines), encoding="utf-8")
print("geschrieben:", R / "TABELLEN.md")
