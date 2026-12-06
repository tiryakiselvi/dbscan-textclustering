# DBSCAN auf Texten: Wann findet dichtebasiertes Clustering die Klassen, und wann täuscht der Silhouette Score?

Suheda Sahintürk, Selvinaz Tiryaki
Hauptseminar Klassifikation und Clustering, Stefan Langer, CIS, LMU München, Wintersemester 2026/27

## Zusammenfassung

Wir untersuchen, unter welchen Bedingungen DBSCAN und OPTICS in den drei Kurskorpora (Briefe, Huffington Post, IMDB) Cluster finden, die zu den Goldklassen passen, und wie verlässlich der Silhouette Score ist, wenn viele Texte als Rauschen markiert werden. Auf je 10.000 Texten vergleichen wir TF-IDF, TF-IDF mit SVD, mehrsprachige e5-Embeddings und e5 mit PCA; ε wird ohne Labels gewählt. Drei Befunde: (1) Im vollen TF-IDF-Raum konzentrieren sich die Kosinusdistanzen bei 0,98 (Streuung 0,027), DBSCAN findet dort keine nützliche Struktur. Nach SVD trennt DBSCAN die Briefe nach Sprache (AMI 0,75) und weniger nach Autor (AMI 0,56). (2) Im ε-Sweep ist der Silhouette Score in allen sechs reduzierten Räumen positiv mit dem Rauschanteil korreliert (Spearman ρ zwischen 0,19 und 0,93), der AMI sinkt dabei aber nur in zwei Fällen; OPTICS erreicht eine Silhouette von 0,93 bei 98,7 % Rauschen und einem AMI von 0,02. (3) Die e5-Embeddings enthalten Thema und Sentiment: K-Means erreicht bei den Nachrichten einen AMI von 0,35 statt 0,06 und bei IMDB einen ARI von 0,58 statt 0,03. DBSCAN findet beides nicht (AMI 0,05, ARI höchstens 0,06), weil diese Klassen keine dichten, durch dünne Bereiche getrennten Regionen bilden.

## 1 Einleitung und Fragestellung

Dichtebasiertes Clustering verspricht drei Dinge, die K-Means nicht bietet: Die Zahl der Cluster muss nicht vorgegeben werden, Cluster dürfen beliebig geformt sein, und Punkte, die zu keiner dichten Region gehören, werden als Rauschen markiert (Ester et al. 1996). Für Texte ist das attraktiv, weil viele Dokumente keiner klaren Gruppe angehören. Gleichzeitig ist unklar, ob es in hochdimensionalen Textvektoren überhaupt dichte Regionen gibt. Abstände konzentrieren sich in hohen Dimensionen, nächster und fernster Nachbar werden ähnlich weit entfernt (Beyer et al. 1999).

Die DBSCAN-Gruppe des Vorjahres hat DBSCAN und OPTICS auf drei anderen Datensätzen untersucht und nur interne Maße verwendet (Debebe et al. 2025). Ihr zentrales Ergebnis war ein Silhouette Score von 0,94 bei 97 % Rauschen, mit dem Schluss, dass die Metriken ohne Goldlabels nicht zuverlässig seien. Genau hier setzt diese Arbeit an: Die drei Kurskorpora haben Goldlabels, sodass sich interne und externe Bewertung direkt gegenüberstellen lassen.

**Forschungsfrage.** Unter welchen Bedingungen (Textrepräsentation, Dimensionsreduktion, ε und MinPts) findet DBSCAN in den drei Kurskorpora Cluster, die zu den Klassen passen, und wie verlässlich ist der Silhouette Score, wenn ein großer Teil der Texte als Rauschen aussortiert wird?

**Hypothesen** (vor den Experimenten festgelegt):

- **H1 Dimension.** Im vollen TF-IDF-Raum findet DBSCAN kaum Struktur; nach Reduktion auf 50 Dimensionen entstehen mehrere Cluster.
- **H2 Silhouette-Falle.** Je mehr Rauschen DBSCAN aussortiert, desto höher ist der Silhouette Score der verbleibenden Punkte, während der AMI über alle Texte sinkt.
- **H3 Perspektive.** Bei den Briefen folgen die Cluster eher der Sprache als dem Autor; bei IMDB liegt der ARI für Sentiment nahe 0 (widerlegt bei ARI > 0,3).
- **H4 Repräsentation.** Mehrsprachige Sentence-Embeddings erreichen bei den Nachrichten einen höheren AMI als TF-IDF.

## 2 Verfahren

### 2.1 DBSCAN

DBSCAN hat zwei Parameter: den Radius ε und die Mindestzahl MinPts. Die ε-Umgebung eines Punktes p umfasst alle Punkte q mit dist(p, q) ≤ ε. Ein **Kernpunkt** hat mindestens MinPts Punkte in seiner ε-Umgebung (in scikit-learn zählt der Punkt selbst mit). Ein **Randpunkt** ist kein Kernpunkt, liegt aber in der ε-Umgebung eines Kernpunkts. Alle übrigen Punkte sind **Rauschen**. Ein Punkt q ist von p direkt dichte-erreichbar, wenn p ein Kernpunkt ist und q in seiner ε-Umgebung liegt; dichte-erreichbar über eine Kette solcher Schritte; zwei Punkte sind dichte-verbunden, wenn beide von einem dritten Punkt aus dichte-erreichbar sind. Ein Cluster ist eine maximale Menge dichte-verbundener Punkte (Ester et al. 1996). Kernpunkte und Rauschen sind eindeutig bestimmt; ein Randpunkt, der zu zwei Clustern passt, kann je nach Reihenfolge dem einen oder anderen zugeordnet werden. Mit einem räumlichen Index ist DBSCAN in wenigen Dimensionen meist deutlich schneller als quadratisch; die oft zitierte Schranke O(n log n) gilt aber nur unter günstigen Bedingungen, im schlechtesten Fall und in hohen Dimensionen ist die Laufzeit O(n²) (Schubert et al. 2017).

**Wahl von ε ohne Labels.** Für jeden Text wird die Distanz zum k-ten Nachbarn berechnet (k = MinPts, Punkt selbst mitgezählt) und sortiert. ε wird am Knick dieser Kurve gewählt (Ester et al. 1996), operationalisiert als der Punkt mit dem größten Abstand unter der Sehne zwischen erstem und letztem Wert. Weil der Knick in unseren Daten häufig genau dort liegt, wo alle Texte zu einem Cluster verschmelzen, verwenden wir eine zweite, ebenfalls labelfreie Regel: das größte ε aus einem Gitter von 30 Werten, bei dem mindestens zwei Cluster entstehen und kein Cluster mehr als 50 % der Texte enthält. Diese Grenze ist eine eigene Setzung.

### 2.2 OPTICS

OPTICS ordnet die Punkte so, dass dichte Bereiche nebeneinanderliegen, und speichert für jeden Punkt die Erreichbarkeitsdistanz reach(q) = max(Kerndistanz(p), dist(p, q)) (Ankerst et al. 1999). Im Reachability-Plot erscheinen Cluster als Täler. Cluster werden mit der ξ-Methode extrahiert (ξ ∈ {0,03; 0,05; 0,1}; MinPts = 10, Mindestclustergröße 0,5 % der Texte, also 50); ein festes ε ist nicht nötig.

### 2.3 Vergleichsverfahren

- **K-Means** mit k-means++ und 10 Initialisierungen (Arthur & Vassilvitskii 2007), k = Zahl der Goldklassen (*Oracle-k*), 5 Seeds. Das ist kein fairer unüberwachter Vergleich, sondern eine Obergrenze für ein Verfahren, das die richtige Clusterzahl kennt.
- **HDBSCAN** (Campello et al. 2013; McInnes et al. 2017) als Ausblick: hierarchische Dichteschätzung ohne ε, min_cluster_size = 50.

### 2.4 Textrepräsentationen

- **TF-IDF:** Wort-Uni- und Bigramme, min_df = 5, max_df = 0,5, sublineare Termfrequenz, L2-Normierung, höchstens 50.000 Merkmale (bei den Briefen bleiben 21.555 Dimensionen). Bewusst ohne Stoppwortliste, damit die drei Sprachen der Briefe gleich behandelt werden.
- **TF-IDF + SVD:** TruncatedSVD auf 50 Dimensionen (latente semantische Analyse; Deerwester et al. 1990), danach L2-Normierung.
- **Sentence-Embeddings** (Reimers & Gurevych 2019): `intfloat/multilingual-e5-base` (Wang et al. 2024) mit dem Präfix „query: “, maximal 512 Token, normalisiert; 768 Dimensionen. Das Modell ist mehrsprachig und wurde auf MTEB/MMTEB-Aufgaben einschließlich Clustering evaluiert (Muennighoff et al. 2023; Enevoldsen et al. 2025).
- **Embeddings + PCA:** PCA auf 50 Dimensionen, danach L2-Normierung.

Alle Verfahren und Maße stammen aus scikit-learn (Pedregosa et al. 2011) und verwenden die **Kosinusdistanz**. DBSCAN, HDBSCAN und der Silhouette Score arbeiten auf derselben vorab berechneten Distanzmatrix; OPTICS berechnet dieselben Kosinusdistanzen direkt, weil scikit-learn bei vorab berechneten Matrizen für jede Nachbarschaftsanfrage die ganze Matrix erneut prüft.

## 3 Daten und Versuchsaufbau

| Korpus | Texte gesamt | Stichprobe | Goldlabels | Textfeld |
| --- | --- | --- | --- | --- |
| Briefe (Segmente) | 43.958 | 10.000 | Autor (7), Sprache (8; 6 in der Stichprobe) | `text` |
| Huffington Post | 199.724 | 10.000 | Kategorie (34) | `headline` + `short_description` |
| IMDB | 50.000 | 10.000 | Sentiment (2) | `text` ohne HTML-Umbrüche |

Die Stichproben sind zufällig (Seed 42) und **nicht stratifiziert**, weil eine Stratifizierung bereits die Labels benutzen würde. Alle Verfahren sehen pro Korpus exakt dieselben Texte; die Indizes liegen in `results/samples/`. Die Datensätze wurden beim Laden gegen das Datenmanifest geprüft (Größe, Felder, Klassenzahl). Auffällig ist die enge Kopplung von Autor und Sprache in den Briefen: Woolf schreibt zu 99,96 % Englisch, Busch zu 99,9 % Deutsch, Ibsen zu 93,5 % Dänisch; Kafka, Schiller, Goethe und Busch schreiben alle Deutsch.

**Evaluation.** Intern: Silhouette Score (Rousseeuw 1987) mit Kosinusdistanz, einmal nur über geclusterte Texte und einmal mit Rauschen als eigener Gruppe; dazu Rauschanteil, Clusterzahl, Größe des größten Clusters. Extern: ARI (Hubert & Arabie 1985), AMI (Vinh et al. 2010), Homogeneity, Completeness und V-Measure (Rosenberg & Hirschberg 2007), jeweils über alle Texte (Rauschen als Gruppe „−1“) und nur über geclusterte Texte mit Abdeckung; Kontingenztabellen Cluster × Klasse. Zusätzlich im Format der Seminaranforderung (vgl. Langer 2025): Klassifikationsbericht und Konfusionsmatrix nach Zuordnung jedes Clusters zu seiner häufigsten Klasse (`results/reports/`). Die Goldlabels werden ausschließlich nach dem Clustering verwendet. Der ε-Sweep mit ARI/AMI ist eine diagnostische Analyse. Als Maßstab berechnen wir die Silhouette zusätzlich für die Goldklassen selbst: Die Goldlabels dienen dabei als Clustering, über alle 10.000 Texte und mit derselben Kosinusdistanz (`results/gold_silhouette.csv`).

**Robustheit.** DBSCAN wird für die bevorzugte ε-Regel auf fünf zufälligen Teilstichproben mit 80 % der Texte wiederholt und per ARI mit dem vollen Lauf auf denselben Texten verglichen. K-Means wird mit fünf Seeds gerechnet.

## 4 Ergebnisse

Alle Zahlen stammen aus `results/summary.csv` und sind in `results/TABELLEN.md` vollständig aufgeführt. AMI und ARI beziehen sich auf alle 10.000 Texte (Rauschen als eigene Gruppe), die Silhouette auf die geclusterten Texte.

### 4.1 Distanzkonzentration (Voraussetzung für H1)

Auf 200.000 zufälligen Paaren von Briefsegmenten liegt die Kosinusdistanz im vollen TF-IDF-Raum im Mittel bei 0,98 mit einer Standardabweichung von 0,027. Nach SVD auf 50 Dimensionen sinkt der Mittelwert auf 0,81, die Streuung steigt auf 0,24. Die e5-Embeddings liegen eng beieinander (Mittel 0,20, Streuung 0,023); relativ zum Mittelwert streuen sie mit 0,11 aber etwa viermal so stark wie TF-IDF (0,03), wenn auch deutlich schwächer als nach SVD (0,30).

### 4.2 H1: Dimension

| Korpus | voller TF-IDF-Raum, Knick-ε | TF-IDF + SVD 50, bevorzugte Regel | Befund |
| --- | --- | --- | --- |
| Briefe (AMI Autor) | 1 Cluster, AMI 0,00 | 3 Cluster, 2,6 % Rauschen, AMI 0,54 | gestützt |
| Huffington Post (AMI Kategorie) | 1 Cluster, AMI 0,00 | 9 Cluster, 51,8 % Rauschen, AMI 0,02 | nicht gestützt |
| IMDB (AMI Sentiment) | 1 Cluster, AMI 0,00 | 4 Cluster, 51,6 % Rauschen, AMI 0,00 | nicht gestützt |

Im vollen Raum liegt der Knick überall dort, wo alle Texte zu einem Cluster verschmelzen. Im ε-Sweep erreicht der AMI gegen die Sprache bei den Briefen im vollen Raum höchstens 0,27, nach SVD 0,75. Bei den Nachrichten und bei IMDB bleibt der AMI auch nach Reduktion bei nahezu 0. H1 gilt damit nur für die Briefe: Reduktion ist notwendig, aber nicht hinreichend.

### 4.3 H2: Silhouette-Falle

| Korpus | Raum | ρ(Rauschen, Silhouette) | ρ(Rauschen, AMI) |
| --- | --- | --- | --- |
| Briefe | TF-IDF + SVD 50 | 0,73 | −0,83 |
| Briefe | e5 + PCA 50 | 0,89 | 0,33 |
| Huffington Post | TF-IDF + SVD 50 | 0,75 | 0,86 |
| Huffington Post | e5 + PCA 50 | 0,19 | 0,97 |
| IMDB | TF-IDF + SVD 50 | 0,36 | −0,55 |
| IMDB | e5 + PCA 50 | 0,93 | 0,96 |

Spearman-Korrelationen über die ε-Werte des Sweeps mit mindestens zwei Clustern. Die Silhouette ist in allen sechs reduzierten Räumen positiv mit dem Rauschanteil korreliert. Für den AMI gibt es dagegen kein einheitliches Muster: Er sinkt mit wachsendem Rauschen nur in zwei Räumen (Briefe · SVD, ρ = −0,83; IMDB · SVD, ρ = −0,55) und steigt in den übrigen vier. Mit vorhandener Klassenstruktur lässt sich das nicht erklären: Bei IMDB · SVD gibt es keine (der AMI bleibt im ganzen Sweep unter 0,01), trotzdem ist ρ negativ; bei den Briefen mit e5 + PCA gibt es eine (AMI bis 0,37), trotzdem ist ρ positiv (0,33). Bei den Nachrichten und bei IMDB liegt der AMI zudem im ganzen Sweep so niedrig (höchstens 0,13), dass das Vorzeichen dort wenig aussagt. Das deutlichste Einzelbeispiel liefert OPTICS auf den Briefen (SVD, ξ = 0,1): 2 Cluster, Silhouette 0,93, 98,7 % Rauschen, AMI gegen den Autor 0,02. Einen Maßstab liefert die Silhouette der Goldklassen im selben Raum: Die Autorenklassen der Briefe erreichen 0,14, die Sprachklassen 0,44. OPTICS liegt mit 0,93 also weit über der wahren Einteilung, obwohl es fast alle Texte aussortiert; DBSCAN am Knick liegt mit 0,35 bei 1,2 % Rauschen dazwischen und erreicht den höchsten AMI (0,75 gegen die Sprache). Bei den Nachrichten und bei IMDB ist schon die Silhouette der Goldklassen in allen vier Räumen niedrig (Nachrichten −0,04 bis 0,004, IMDB 0,002 bis 0,18). Eine niedrige Silhouette schließt Klassenstruktur aber nicht aus: Mit e5 + PCA haben die IMDB-Klassen eine Silhouette von 0,18, und K-Means trennt sie trotzdem mit einem ARI von 0,58. H2 ist damit **teilweise gestützt**: Die Silhouette belohnt das Aussortieren von Texten unabhängig davon, ob die verbleibenden Cluster zu den Klassen passen.

### 4.4 H3: Perspektive

Mit dem Knick-ε (0,230) findet DBSCAN auf TF-IDF + SVD zwei Cluster und 1,2 % Rauschen. Der erste Cluster enthält die deutschen und dänischen Autoren (Kafka, Schiller, Ibsen, Goethe, Busch), der zweite Joyce und Woolf. Seine häufigsten Terme sind deutsche und dänische Funktionswörter (*und, ich, die, der, jeg, og*), die des zweiten englische (*the, and, to, of*). Entsprechend ist der AMI gegen die Sprache (0,75) höher als gegen den Autor (0,56). Der Klassifikationsbericht nach Mehrheitszuordnung (Accuracy 0,800 über alle Texte) zeigt dasselbe: Englisch F1 0,977, Deutsch 0,770, Dänisch 0. Mit e5 + PCA findet die 50-%-Regel 13 Cluster bei 50,2 % Rauschen (AMI Sprache 0,23, Autor 0,18). Bei IMDB erreicht DBSCAN mit labelfreiem ε in keiner Repräsentation einen ARI über 0,06 (e5, 2 Cluster, 59,7 % Rauschen); auch der diagnostische ε-Sweep kommt nicht darüber hinaus, OPTICS und HDBSCAN liegen bei 0. K-Means mit k = 2 erreicht auf e5 dagegen einen ARI von 0,53, auf e5 + PCA von 0,58. H3 ist damit für die Briefe gestützt und für IMDB nur für die dichtebasierten Verfahren; nach unserem vorab festgelegten Kriterium (ARI > 0,3) ist der IMDB-Teil für K-Means mit Embeddings widerlegt.

### 4.5 H4: Repräsentation

| Korpus · Maß | DBSCAN TF-IDF + SVD | DBSCAN e5 + PCA | K-Means TF-IDF + SVD | K-Means e5 + PCA |
| --- | --- | --- | --- | --- |
| Briefe · AMI Autor | 0,54 (3 Cluster) | 0,18 (13 Cluster) | 0,57 | 0,61 |
| Huffington Post · AMI Kategorie | 0,02 (9 Cluster) | 0,05 (13 Cluster) | 0,06 | 0,35 |
| IMDB · ARI Sentiment | 0,00 (4 Cluster) | 0,00 (6 Cluster) | 0,03 | 0,58 |

DBSCAN mit der jeweils bevorzugten labelfreien Regel; K-Means mit Oracle-k, Mittel über 5 Seeds (Standardabweichung der Werte in dieser Tabelle ≤ 0,01; über alle Labels höchstens 0,023 beim AMI und 0,05 beim ARI, beides Briefe · SVD · Sprache). Mit K-Means steigt der AMI bei den Nachrichten durch die Embeddings um das Sechsfache, mit DBSCAN kaum. IMDB zeigt dasselbe Muster noch deutlicher: K-Means trennt das Sentiment auf e5 + PCA mit einem ARI von 0,58, DBSCAN gar nicht. Auch der diagnostische ε-Sweep erreicht für e5 + PCA höchstens einen AMI von 0,13. Die Themen sind in den Embeddings also vorhanden, bilden aber keine dichten, durch dünne Bereiche getrennten Regionen. H4 ist nur für K-Means gestützt, für DBSCAN nicht.

### 4.6 Qualitative Analyse

Die Terme mit dem höchsten mittleren TF-IDF-Gewicht (`results/terms/`) zeigen, was DBSCAN statt der Klassen findet. Bei IMDB ist der größte Cluster von Pronomen der dritten Person geprägt (*he, his, they, who*), ein kleiner Cluster von *saw this movie, my, me*: Die Cluster trennen eher Nacherzählung und persönliche Erfahrung als positive und negative Wertung. Bei den Nachrichten dominieren Funktionswörter und Plattformbegriffe (*huffpost, pinterest*); inhaltlich benachbarte Kategorien wie WELLNESS und HEALTHY LIVING lassen sich auf Basis kurzer Überschriften kaum trennen.

### 4.7 Robustheit

| Korpus · Raum | DBSCAN-Stabilität (ARI, 5 × 80 %) | HDBSCAN: Cluster · Rauschen · AMI |
| --- | --- | --- |
| Briefe · TF-IDF + SVD | 0,96 ± 0,02 | 10 · 32,6 % · 0,49 |
| Briefe · e5 + PCA | 0,74 ± 0,00 | 6 · 80,2 % · 0,25 |
| Huffington Post · TF-IDF + SVD | 0,68 ± 0,01 | 2 · 68,1 % · 0,02 |
| Huffington Post · e5 + PCA | 0,73 ± 0,08 | 3 · 90,0 % · 0,07 |
| IMDB · TF-IDF + SVD | 0,88 ± 0,01 | 0 · 100 % · 0,00 |
| IMDB · e5 + PCA | 0,83 ± 0,01 | 0 · 100 % · 0,00 |

Wo DBSCAN eine echte Struktur findet (Briefe, SVD), ist sie auch auf Teilstichproben stabil. Hohe Stabilität allein heißt aber nicht, dass die Cluster zu den Klassen passen: Bei IMDB ist DBSCAN mit ARI 0,83 bis 0,88 stabil, die Cluster haben aber nichts mit dem Sentiment zu tun. HDBSCAN braucht kein ε, markiert auf Texten aber ebenfalls große Teile als Rauschen, bei IMDB alle Texte.

## 5 Diskussion

Die Ergebnisse stützen die Leitthese des Seminars, dass die Qualität eines Textclusterings aus dem Zusammenspiel von Repräsentation, Distanzmaß, Clusterannahmen und Evaluation entsteht. DBSCAN setzt voraus, dass Klassen dichte Regionen bilden, die durch dünnere Bereiche getrennt sind. Diese Annahme ist bei den Briefen für die Sprache erfüllt, weil Funktionswörter die TF-IDF-Vektoren einer Sprache stark aneinander binden. Für Autoren innerhalb einer Sprache, für Nachrichtenkategorien und für Sentiment ist sie nicht erfüllt. Dass die Information trotzdem in den Repräsentationen steckt, zeigt K-Means: Es teilt den Raum vollständig in konvexe Zellen auf, braucht keine Dichtelücken und trennt mit den Embeddings Themen (AMI 0,35) und Sentiment (ARI 0,58) deutlich besser als mit TF-IDF. Die Klassen unterscheiden sich in den Embeddings also eher durch eine Verschiebung großer, zusammenhängender Punktwolken als durch getrennte dichte Inseln. Eine Repräsentation kann damit für ein Verfahren gut und für ein anderes ungeeignet sein; die Wahl der Repräsentation und die Annahmen des Algorithmus lassen sich nicht getrennt bewerten.

Für die Bewertung folgt daraus: Bei Verfahren mit Rauschen ist ein interner Wert ohne Rauschanteil und ohne Abdeckung nicht interpretierbar. Der Befund der Vorjahresgruppe lässt sich mit Goldlabels präzisieren: Hohe Silhouette-Werte bei hohem Rauschanteil beschreiben wenige kleine, sehr kompakte Gruppen, nicht die Struktur des Korpus.

## 6 Grenzen

- **Stichprobe.** 10.000 Texte pro Korpus; die Distanzmatrix wächst quadratisch. Ergebnisse auf dem vollen Korpus können abweichen.
- **ε-Regeln.** Knick und 50-%-Regel sind Heuristiken. Die 50-%-Grenze ist eine Setzung; andere Grenzen verschieben die Ergebnisse.
- **Oracle-k.** K-Means bekommt die Klassenzahl aus den Labels und ist daher kein fairer unüberwachter Vergleich.
- **Repräsentation.** TF-IDF ohne Stoppwortfilter wird von Funktionswörtern geprägt; das begünstigt die Sprachperspektive. Die Embeddings schneiden lange IMDB-Rezensionen bei 512 Token ab (1.594 von 10.000, also knapp 16 %; bei Briefen und Nachrichten kein Text).
- **Klassenungleichgewicht.** Große Klassen (POLITICS, Woolf, Englisch) dominieren ARI und Accuracy; deshalb zusätzlich AMI und Kontingenztabellen.
- **Interne Maße.** Der Silhouette Score bevorzugt kompakte, konvexe Cluster und ist für Rauschpunkte nicht definiert. Ein dichtebasiertes Gütemaß wie DBCV (Moulavi et al. 2014) wurde nicht berechnet.
- **Projektionen.** Die 2D-Abbildungen dienen nur der Veranschaulichung; keine Metrik wird auf ihnen berechnet.

## 7 Fazit

DBSCAN ist auf Texten kein Verfahren, das man ohne Vorarbeit anwenden kann. Erstens braucht es eine Repräsentation, in der Abstände überhaupt variieren; im vollen TF-IDF-Raum ist das nicht der Fall. Zweitens findet DBSCAN die gröbste Dichtestruktur eines Korpus, bei den Briefen die Sprache, nicht die Klassen, die man gerade sucht. Drittens darf der Silhouette Score bei Verfahren mit Rauschen nie allein berichtet werden. Als nächste Schritte bieten sich ein dichtebasiertes Gütemaß wie DBCV (Moulavi et al. 2014), Stoppwortfilter oder sprachspezifische Repräsentationen für die Autorenperspektive sowie Embedding-Modelle für lange Texte, die IMDB-Rezensionen nicht bei 512 Token abschneiden, an.

## Reproduzierbarkeit

Code, Konfiguration, Stichproben-Indizes, Ergebnisse und Abbildungen liegen im Repository. Die Schritte zum Nachrechnen beschreibt `docs/REPRODUKTION.md`; `scripts/compare_results.py` vergleicht einen eigenen Lauf mit den Referenzergebnissen. Zur Kontrolle haben wir alle Experimente ein zweites Mal vollständig in einem leeren Ordner gerechnet: Alle 218 Ergebniszeilen und alle 144 Dateien mit Sweeps, Stabilitätsläufen, Kontingenztabellen, Klassifikationsberichten und Termlisten waren identisch; nur die Laufzeiten unterscheiden sich. Die hier berichteten Ergebnisse stammen aus einem dritten vollständigen Lauf mit der endgültigen Codefassung, der ebenfalls dieselben Zahlen ergab.

## Literatur

Ankerst, M., Breunig, M. M., Kriegel, H.-P., Sander, J. (1999). OPTICS: Ordering Points To Identify the Clustering Structure. *Proc. ACM SIGMOD*, 49–60.

Arthur, D., Vassilvitskii, S. (2007). k-means++: The Advantages of Careful Seeding. *Proc. SODA*, 1027–1035.

Beyer, K., Goldstein, J., Ramakrishnan, R., Shaft, U. (1999). When Is "Nearest Neighbor" Meaningful? *ICDT'99*, LNCS 1540, 217–235.

Campello, R. J. G. B., Moulavi, D., Sander, J. (2013). Density-Based Clustering Based on Hierarchical Density Estimates. *PAKDD 2013*, LNCS 7819, 160–172.

Debebe, S., Freund, A., Straub, V. (2025). Density Based Clustering: DBSCAN and OPTICS algorithms. Referat im Hauptseminar Klassifikation und Clustering, LMU München, 15.12.2025.

Deerwester, S., Dumais, S. T., Furnas, G. W., Landauer, T. K., Harshman, R. (1990). Indexing by Latent Semantic Analysis. *JASIS* 41(6), 391–407.

Enevoldsen, K. et al. (2025). MMTEB: Massive Multilingual Text Embedding Benchmark. *ICLR 2025*.

Ester, M., Kriegel, H.-P., Sander, J., Xu, X. (1996). A Density-Based Algorithm for Discovering Clusters in Large Spatial Databases with Noise. *Proc. KDD-96*, 226–231.

Hubert, L., Arabie, P. (1985). Comparing Partitions. *Journal of Classification* 2(1), 193–218.

Langer, S. (2025). Evaluierung. Folien zum Hauptseminar Klassifikation und Clustering, CIS, LMU München.

McInnes, L., Healy, J., Astels, S. (2017). hdbscan: Hierarchical Density Based Clustering. *JOSS* 2(11), 205.

Moulavi, D., Jaskowiak, P. A., Campello, R. J. G. B., Zimek, A., Sander, J. (2014). Density-Based Clustering Validation. *Proc. SIAM SDM*, 839–847.

Muennighoff, N., Tazi, N., Magne, L., Reimers, N. (2023). MTEB: Massive Text Embedding Benchmark. *Proc. EACL*, 2014–2037.

Pedregosa, F. et al. (2011). Scikit-learn: Machine Learning in Python. *JMLR* 12, 2825–2830.

Reimers, N., Gurevych, I. (2019). Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks. *Proc. EMNLP-IJCNLP*, 3982–3992.

Rosenberg, A., Hirschberg, J. (2007). V-Measure: A Conditional Entropy-Based External Cluster Evaluation Measure. *Proc. EMNLP-CoNLL*, 410–420.

Rousseeuw, P. J. (1987). Silhouettes: A Graphical Aid to the Interpretation and Validation of Cluster Analysis. *J. Comput. Appl. Math.* 20, 53–65.

Schubert, E., Sander, J., Ester, M., Kriegel, H.-P., Xu, X. (2017). DBSCAN Revisited, Revisited: Why and How You Should (Still) Use DBSCAN. *ACM TODS* 42(3), 19.

Vinh, N. X., Epps, J., Bailey, J. (2010). Information Theoretic Measures for Clusterings Comparison. *JMLR* 11, 2837–2854.

Wang, L., Yang, N., Huang, X., Yang, L., Majumder, R., Wei, F. (2024). Multilingual E5 Text Embeddings: A Technical Report. arXiv:2402.05672.
