# Ergebnistabellen

Erzeugt mit `python scripts/make_tables.py` aus `results/summary.csv`. Je 10.000 Texte pro Korpus, Seed 42, MinPts = 10. AMI und ARI über **alle** Texte, Rauschen zählt als eigene Gruppe. Silhouette nur über geclusterte Texte (Kosinusdistanz). K-Means: Mittelwert ± Standardabweichung über 5 Seeds, k = Zahl der Goldklassen (Oracle-k).

## Briefe (Goldlabel: Autor, Sprache)

| Repräsentation | Verfahren | Cluster | Rauschen | Silhouette | AMI Autor | AMI Sprache | ARI Autor |
| --- | --- | --- | --- | --- | --- | --- | --- |
| TF-IDF | DBSCAN, Knick-ε | 1 | 0,0 % | – | 0,00 | 0,00 | 0,00 |
| TF-IDF | DBSCAN, Regel ≤ 50 % | 14 | 49,3 % | -0,02 | 0,18 | 0,25 | 0,18 |
| TF-IDF | OPTICS, ξ = 0,05 | 1 | 99,4 % | – | 0,01 | 0,06 | 0,00 |
| TF-IDF | HDBSCAN | 3 | 92,5 % | 0,10 | 0,11 | 0,18 | 0,03 |
| TF-IDF + SVD 50 | DBSCAN, Knick-ε | 2 | 1,2 % | 0,35 | 0,56 | 0,75 | 0,44 |
| TF-IDF + SVD 50 | DBSCAN, Regel ≤ 50 % | 3 | 2,6 % | 0,27 | 0,54 | 0,71 | 0,41 |
| TF-IDF + SVD 50 | OPTICS, ξ = 0,05 | 5 | 96,1 % | 0,86 | 0,08 | 0,15 | 0,02 |
| TF-IDF + SVD 50 | HDBSCAN | 10 | 32,6 % | 0,44 | 0,49 | 0,62 | 0,32 |
| TF-IDF + SVD 50 | K-Means (Oracle-k) | 7 | 0,0 % | 0,22 | 0,57 ± 0,01 | 0,72 ± 0,02 | 0,39 |
| e5-Embeddings | DBSCAN, Knick-ε | 1 | 0,6 % | – | 0,00 | 0,01 | 0,00 |
| e5-Embeddings | DBSCAN, Regel ≤ 50 % | 2 | 50,6 % | 0,09 | 0,17 | 0,23 | 0,17 |
| e5-Embeddings | OPTICS, ξ = 0,05 | 1 | 0,0 % | – | 0,00 | 0,00 | 0,00 |
| e5-Embeddings | HDBSCAN | 3 | 74,7 % | 0,16 | 0,23 | 0,26 | 0,11 |
| e5-Embeddings | K-Means (Oracle-k) | 7 | 0,0 % | 0,04 | 0,62 ± 0,01 | 0,69 ± 0,01 | 0,45 |
| e5 + PCA 50 | DBSCAN, Knick-ε | 1 | 0,2 % | – | 0,00 | 0,00 | 0,00 |
| e5 + PCA 50 | DBSCAN, Regel ≤ 50 % | 13 | 50,2 % | -0,11 | 0,18 | 0,23 | 0,16 |
| e5 + PCA 50 | OPTICS, ξ = 0,05 | 1 | 99,5 % | – | 0,01 | 0,02 | 0,00 |
| e5 + PCA 50 | HDBSCAN | 6 | 80,2 % | 0,37 | 0,25 | 0,28 | 0,05 |
| e5 + PCA 50 | K-Means (Oracle-k) | 7 | 0,0 % | 0,15 | 0,61 ± 0,01 | 0,68 ± 0,02 | 0,45 |

## Huffington Post (Goldlabel: Kategorie)

| Repräsentation | Verfahren | Cluster | Rauschen | Silhouette | AMI Kategorie | ARI Kategorie |
| --- | --- | --- | --- | --- | --- | --- |
| TF-IDF | DBSCAN, Knick-ε | 1 | 0,0 % | – | 0,00 | 0,00 |
| TF-IDF | DBSCAN, Regel ≤ 50 % | 34 | 52,2 % | -0,02 | 0,03 | 0,01 |
| TF-IDF | OPTICS, ξ = 0,05 | 1 | 99,5 % | – | 0,01 | 0,00 |
| TF-IDF | HDBSCAN | 2 | 96,5 % | 0,06 | 0,02 | 0,00 |
| TF-IDF + SVD 50 | DBSCAN, Knick-ε | 1 | 0,2 % | – | 0,00 | 0,00 |
| TF-IDF + SVD 50 | DBSCAN, Regel ≤ 50 % | 9 | 51,8 % | -0,06 | 0,02 | 0,01 |
| TF-IDF + SVD 50 | OPTICS, ξ = 0,05 | 2 | 98,4 % | 0,74 | 0,02 | 0,00 |
| TF-IDF + SVD 50 | HDBSCAN | 2 | 68,1 % | 0,09 | 0,02 | 0,00 |
| TF-IDF + SVD 50 | K-Means (Oracle-k) | 34 | 0,0 % | 0,14 | 0,06 ± 0,00 | 0,02 |
| e5-Embeddings | DBSCAN, Knick-ε | 1 | 0,3 % | – | 0,00 | 0,00 |
| e5-Embeddings | DBSCAN, Regel ≤ 50 % | 2 | 50,0 % | 0,05 | 0,06 | 0,03 |
| e5-Embeddings | OPTICS, ξ = 0,05 | 1 | 0,0 % | – | 0,00 | 0,00 |
| e5-Embeddings | HDBSCAN | 2 | 97,5 % | 0,18 | 0,02 | 0,00 |
| e5-Embeddings | K-Means (Oracle-k) | 34 | 0,0 % | 0,02 | 0,36 ± 0,01 | 0,18 |
| e5 + PCA 50 | DBSCAN, Knick-ε | 1 | 0,1 % | – | 0,00 | 0,00 |
| e5 + PCA 50 | DBSCAN, Regel ≤ 50 % | 13 | 53,4 % | -0,25 | 0,05 | 0,01 |
| e5 + PCA 50 | OPTICS, ξ = 0,05 | 1 | 0,0 % | – | 0,00 | 0,00 |
| e5 + PCA 50 | HDBSCAN | 3 | 90,0 % | 0,35 | 0,07 | 0,00 |
| e5 + PCA 50 | K-Means (Oracle-k) | 34 | 0,0 % | 0,09 | 0,35 ± 0,00 | 0,18 |

## IMDB (Goldlabel: Sentiment)

| Repräsentation | Verfahren | Cluster | Rauschen | Silhouette | AMI Sentiment | ARI Sentiment |
| --- | --- | --- | --- | --- | --- | --- |
| TF-IDF | DBSCAN, Knick-ε | 1 | 0,0 % | – | 0,00 | 0,00 |
| TF-IDF | DBSCAN, Regel ≤ 50 % | 20 | 52,1 % | -0,01 | 0,00 | 0,00 |
| TF-IDF | OPTICS, ξ = 0,05 | 1 | 0,0 % | – | 0,00 | 0,00 |
| TF-IDF | HDBSCAN | 0 | 100,0 % | – | 0,00 | 0,00 |
| TF-IDF + SVD 50 | DBSCAN, Knick-ε | 1 | 0,6 % | – | 0,00 | 0,00 |
| TF-IDF + SVD 50 | DBSCAN, Regel ≤ 50 % | 4 | 51,6 % | 0,09 | 0,00 | 0,00 |
| TF-IDF + SVD 50 | OPTICS, ξ = 0,05 | 1 | 0,0 % | – | 0,00 | 0,00 |
| TF-IDF + SVD 50 | HDBSCAN | 0 | 100,0 % | – | 0,00 | 0,00 |
| TF-IDF + SVD 50 | K-Means (Oracle-k) | 2 | 0,0 % | 0,07 | 0,02 ± 0,00 | 0,03 |
| e5-Embeddings | DBSCAN, Knick-ε | 1 | 1,1 % | – | 0,00 | 0,00 |
| e5-Embeddings | DBSCAN, Regel ≤ 50 % | 2 | 59,7 % | 0,11 | 0,05 | 0,06 |
| e5-Embeddings | OPTICS, ξ = 0,05 | 1 | 0,0 % | – | 0,00 | 0,00 |
| e5-Embeddings | HDBSCAN | 0 | 100,0 % | – | 0,00 | 0,00 |
| e5-Embeddings | K-Means (Oracle-k) | 2 | 0,0 % | 0,09 | 0,47 ± 0,00 | 0,53 |
| e5 + PCA 50 | DBSCAN, Knick-ε | 1 | 0,1 % | – | 0,00 | 0,00 |
| e5 + PCA 50 | DBSCAN, Regel ≤ 50 % | 6 | 56,1 % | -0,12 | 0,00 | 0,00 |
| e5 + PCA 50 | OPTICS, ξ = 0,05 | 1 | 0,0 % | – | 0,00 | 0,00 |
| e5 + PCA 50 | HDBSCAN | 0 | 100,0 % | – | 0,00 | 0,00 |
| e5 + PCA 50 | K-Means (Oracle-k) | 2 | 0,0 % | 0,21 | 0,51 ± 0,00 | 0,58 |

## H2: Rauschanteil und Silhouette im ε-Sweep

Spearman-Rangkorrelation über die ε-Werte mit mindestens zwei Clustern.

| Korpus | Repräsentation | n | ρ(Rauschen, Silhouette) | ρ(Rauschen, AMI) |
| --- | --- | --- | --- | --- |
| Briefe | TF-IDF | 26 | 0,75 | -0,25 |
| Briefe | TF-IDF + SVD 50 | 30 | 0,73 | -0,83 |
| Briefe | e5-Embeddings | 17 | 0,78 | -0,26 |
| Briefe | e5 + PCA 50 | 22 | 0,89 | 0,33 |
| Huffington Post | TF-IDF | 21 | 0,64 | 1,00 |
| Huffington Post | TF-IDF + SVD 50 | 19 | 0,75 | 0,86 |
| Huffington Post | e5-Embeddings | 17 | -0,73 | 0,30 |
| Huffington Post | e5 + PCA 50 | 17 | 0,19 | 0,97 |
| IMDB | TF-IDF | 17 | -0,24 | 0,95 |
| IMDB | TF-IDF + SVD 50 | 12 | 0,36 | -0,55 |
| IMDB | e5-Embeddings | 5 | -0,70 | 1,00 |
| IMDB | e5 + PCA 50 | 16 | 0,93 | 0,96 |

## Stabilität von DBSCAN (5 Teilstichproben à 80 %)

ARI zwischen dem Lauf auf der Teilstichprobe und dem vollen Lauf, auf denselben Texten.

| Korpus | Repräsentation | ε-Regel | ARI Mittel | ARI Std. |
| --- | --- | --- | --- | --- |
| Briefe | TF-IDF | ≤ 50 % | 0,760 | 0,021 |
| Briefe | TF-IDF + SVD 50 | ≤ 50 % | 0,962 | 0,022 |
| Briefe | e5-Embeddings | ≤ 50 % | 0,926 | 0,004 |
| Briefe | e5 + PCA 50 | ≤ 50 % | 0,744 | 0,004 |
| Huffington Post | TF-IDF | ≤ 50 % | 0,540 | 0,016 |
| Huffington Post | TF-IDF + SVD 50 | ≤ 50 % | 0,682 | 0,014 |
| Huffington Post | e5-Embeddings | ≤ 50 % | 0,819 | 0,010 |
| Huffington Post | e5 + PCA 50 | ≤ 50 % | 0,731 | 0,085 |
| IMDB | TF-IDF | ≤ 50 % | 0,622 | 0,008 |
| IMDB | TF-IDF + SVD 50 | ≤ 50 % | 0,879 | 0,006 |
| IMDB | e5-Embeddings | ≤ 50 % | 0,883 | 0,006 |
| IMDB | e5 + PCA 50 | ≤ 50 % | 0,825 | 0,009 |

## Laufzeiten (Sekunden)

DBSCAN: Summe über alle Läufe (MinPts 5/10/20 und Regel ≤ 50 %), ohne ε-Sweep und Distanzmatrix. OPTICS: eine Anpassung, die drei ξ-Werte werden daraus extrahiert. K-Means: Summe über 5 Seeds. Rechner: Linux, 2 CPU-Kerne, 8 GB RAM; TF-IDF- und Embedding-Läufe liefen gleichzeitig, die Zeiten sind daher nur Richtwerte.

| Korpus | Repräsentation | DBSCAN | OPTICS | HDBSCAN | K-Means |
| --- | --- | --- | --- | --- | --- |
| Briefe | TF-IDF | 4,4 | 140,9 | 4,7 | – |
| Briefe | TF-IDF + SVD 50 | 3,8 | 48,1 | 4,3 | 59,8 |
| Briefe | e5-Embeddings | 2,1 | 648,2 | 3,8 | 81,0 |
| Briefe | e5 + PCA 50 | 2,5 | 48,9 | 4,3 | 37,7 |
| Huffington Post | TF-IDF | 4,3 | 76,2 | 4,0 | – |
| Huffington Post | TF-IDF + SVD 50 | 3,9 | 48,0 | 4,6 | 37,7 |
| Huffington Post | e5-Embeddings | 2,2 | 666,7 | 5,2 | 98,5 |
| Huffington Post | e5 + PCA 50 | 2,2 | 51,8 | 4,2 | 4,3 |
| IMDB | TF-IDF | 4,1 | 906,3 | 4,1 | – |
| IMDB | TF-IDF + SVD 50 | 4,6 | 50,2 | 4,1 | 11,4 |
| IMDB | e5-Embeddings | 2,4 | 623,5 | 3,3 | 3,6 |
| IMDB | e5 + PCA 50 | 2,4 | 50,6 | 4,4 | 0,3 |
