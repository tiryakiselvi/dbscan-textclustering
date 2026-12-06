# DBSCAN auf Texten

**Wann findet dichtebasiertes Clustering die Klassen – und wann täuscht der Silhouette Score?**

Referat im Hauptseminar *Klassifikation und Clustering* (Stefan Langer, CIS, LMU München, Wintersemester 2026/27)
Suheda Sahintürk und Selvinaz Tiryaki · Vortrag am 21.12.2026

## Worum es geht

DBSCAN braucht keine Clusterzahl, findet beliebig geformte Cluster und markiert Rauschen. Ob das bei Texten funktioniert, hängt davon ab, ob es in den Textvektoren überhaupt dichte Regionen gibt. Wir untersuchen DBSCAN und OPTICS auf den drei Kurskorpora, vergleichen die Cluster mit den Goldlabels und prüfen, wie verlässlich der Silhouette Score ist, wenn viele Texte als Rauschen aussortiert werden.

| Korpus | Texte | Stichprobe | Goldlabels |
| --- | --- | --- | --- |
| Briefe (Segmente) | 43.958 | 10.000 | Autor (7), Sprache (8, davon 6 in der Stichprobe) |
| Huffington Post | 199.724 | 10.000 | Kategorie (34) |
| IMDB | 50.000 | 10.000 | Sentiment (2) |

Repräsentationen: TF-IDF, TF-IDF + SVD (50 Dim.), mehrsprachige Sentence-Embeddings `intfloat/multilingual-e5-base`, Embeddings + PCA (50 Dim.).
Verfahren: DBSCAN (zwei labelfreie ε-Regeln), OPTICS (ξ-Extraktion), HDBSCAN als Ausblick, K-Means als Vergleichsbasis.

## Ergebnisse auf einen Blick

| Hypothese | Ergebnis | Kernzahlen |
| --- | --- | --- |
| **H1** Dimension: im vollen TF-IDF-Raum kaum Struktur, nach Reduktion schon | nur für die Briefe gestützt | Kosinusdistanzen im vollen Raum 0,98 ± 0,027; Briefe nach SVD AMI Sprache 0,75 statt höchstens 0,27 |
| **H2** Silhouette-Falle: mehr Rauschen, höhere Silhouette, niedrigerer AMI | teilweise gestützt | Silhouette in allen 6 reduzierten Räumen positiv mit dem Rauschen korreliert, AMI nur in 2 von 6 negativ; OPTICS: Silhouette 0,93 bei 98,7 % Rauschen, AMI 0,02 |
| **H3** Perspektive: Briefe eher nach Sprache als nach Autor, IMDB ARI ≈ 0 | für DBSCAN gestützt | AMI Sprache 0,75, Autor 0,56; IMDB: DBSCAN höchstens ARI 0,06, aber K-Means auf e5 ARI 0,58 |
| **H4** Embeddings schlagen TF-IDF bei den Nachrichten | nur für K-Means gestützt | K-Means AMI 0,06 → 0,35, DBSCAN 0,02 → 0,05 |

Kernbefund: Die Embeddings enthalten Thema und Sentiment, aber nicht als dichte, durch dünne Bereiche getrennte Regionen. Genau die braucht DBSCAN.


Alle Zahlen: [`results/TABELLEN.md`](results/TABELLEN.md) und [`results/summary.csv`](results/summary.csv).

## Inhalt des Repositorys

```
README.md                  dieser Überblick
config.yaml                alle Parameter (Seed, Stichprobe, TF-IDF, ε-Regeln, OPTICS, HDBSCAN, K-Means)
run_experiments.py         komplette Versuchsreihe → results/, figures/
src/textclust/
    data.py                Laden (JSONL), Prüfung gegen das Datenmanifest, Stichprobe
    represent.py           TF-IDF, SVD/PCA, Embedding-Cache
    cluster.py             Distanzmatrix, k-Distanz, Knick, DBSCAN, OPTICS, HDBSCAN, K-Means
    evaluate.py            interne und externe Maße mit Behandlung des Rauschens, Klassifikationsbericht
    plots.py               Abbildungen
scripts/
    export_for_colab.py    Stichproben als Eingabe für die Embedding-Berechnung
    compute_embeddings.py  Sentence-Embeddings lokal (CPU oder GPU)
    compute_embeddings_windows.bat   dasselbe mit einem Doppelklick unter Windows
    theory_figures.py      Illustrationen für den Theorieteil
    make_tables.py         Ergebnistabellen → results/TABELLEN.md
    compare_results.py     eigenen Lauf mit den Referenzergebnissen vergleichen
notebooks/embeddings_colab.ipynb   Alternative: Embeddings in Google Colab
tests/                     15 Tests mit synthetischen Daten (pytest)
results/                   Referenzergebnisse (siehe unten)
figures/                   alle Abbildungen
slides/                    Präsentation (PowerPoint) und Quellcode der Folien
docs/
    BERICHT.md             schriftliche Ausarbeitung
    MANUSKRIPT.md          Vortragsmanuskript mit Sprecherinnenverteilung
    FRAGEN_UND_ANTWORTEN.md  erwartbare Fragen mit Antworten
    REPRODUKTION.md        Schritt für Schritt nachrechnen
    literatur.bib          BibTeX
```

## Schnellstart

```bat
py -3.13 -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
pip install -e .
pytest
python run_experiments.py --corpora letters_small --sample-size 0 --output smoke_test
```

Die Kursdaten gehören nach `data/` (siehe [`docs/REPRODUKTION.md`](docs/REPRODUKTION.md)); sie sind passwortgeschützt und deshalb nicht im Repository.

## Ergebnisse im Ordner `results/`

| Pfad | Inhalt |
| --- | --- |
| `summary.csv` | eine Zeile pro Lauf und Goldlabel: Parameter, Clusterzahl, Rauschen, Silhouette, ARI, AMI, Homogeneity, Completeness, V-Measure, Laufzeit |
| `TABELLEN.md` | Haupttabellen, Spearman-Korrelationen, Silhouette der Goldklassen, Stabilität, Laufzeiten |
| `gold_silhouette.csv`, `gold_silhouette/` | Silhouette der Goldklassen (Goldlabels als Clustering) pro Korpus, Repräsentation und Label |
| `runs/` | Einzelergebnisse pro Korpus und Repräsentation |
| `sweeps/` | DBSCAN über 30 ε-Werte |
| `contingency/` | Kontingenztabellen Cluster × Klasse |
| `reports/` | Klassifikationsbericht (mit micro, macro und weighted average) und Konfusionsmatrix nach Mehrheitszuordnung |
| `stability/` | DBSCAN auf fünf Teilstichproben |
| `terms/` | häufigste TF-IDF-Terme pro Cluster |
| `samples/`, `validation/` | Stichproben-Indizes und Datenprüfung |
| `environment/` | Konfiguration, Paketversionen, Hardware, Zeitstempel jedes Laufs |

Die Protokolle der beiden Läufe, aus denen `results/` und `figures/` stammen, liegen in `logs/` (TF-IDF und Embeddings liefen gleichzeitig).

## Methodische Entscheidungen

- **Goldlabels nur zur Evaluation.** ε und MinPts werden ohne Labels gewählt; der ε-Sweep mit ARI/AMI ist eine diagnostische Analyse.
- **Zwei labelfreie ε-Regeln.** (1) Knick im k-Distanz-Graphen; (2) größtes ε, bei dem mindestens zwei Cluster entstehen und keiner mehr als 50 % der Texte enthält (eigene Setzung, weil der Knick bei Texten oft dort liegt, wo alles zu einem Cluster verschmilzt).
- **Kosinusdistanz, einmal berechnet.** DBSCAN, HDBSCAN und Silhouette nutzen dieselbe Distanzmatrix; OPTICS berechnet dieselben Distanzen direkt, weil scikit-learn bei vorab berechneten Matrizen jede Nachbarschaftsanfrage gegen die ganze Matrix prüft.
- **Rauschen (Label −1).** Jedes Maß zweimal: über alle Texte (Rauschen als eigene Gruppe) und nur über geclusterte Texte mit Abdeckung. Die Silhouette ist für Rauschpunkte nicht definiert.
- **MinPts.** In scikit-learn zählt `min_samples` den Punkt selbst mit; die k-Distanz wird entsprechend berechnet (Test `test_k_distance_matches_dbscan_core_definition`).
- **K-Means** mit k = Zahl der Goldklassen (Oracle-k), fünf Seeds – nur als Vergleichsbasis.
- **Stichproben** zufällig, nicht stratifiziert, weil Stratifizieren bereits Labels benutzen würde.

## Quellen

Die wichtigsten Arbeiten: Ester et al. (1996) DBSCAN; Ankerst et al. (1999) OPTICS; Schubert et al. (2017) DBSCAN Revisited, Revisited; Campello et al. (2013) HDBSCAN; Rousseeuw (1987) Silhouette; Vinh et al. (2010) AMI; Wang et al. (2024) Multilingual E5. Vollständig in [`docs/literatur.bib`](docs/literatur.bib).
