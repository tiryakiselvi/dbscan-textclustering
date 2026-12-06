# Erwartbare Fragen und Antworten

Kurze, sprechbare Antworten. **S** = Suheda antwortet, **T** = Selvinaz Tiryaki (Selvi) antwortet. Wer eine Folie vorgestellt hat, beantwortet in der Regel auch die Fragen dazu. Zahlen stammen aus `results/` und stimmen mit den Folien überein.

## Theorie

**1. Warum DBSCAN und nicht K-Means?** (T)
K-Means braucht die Zahl der Cluster vorher und nimmt eher runde, ähnlich große Cluster an; jeder Punkt muss in einen Cluster. DBSCAN braucht kein k, findet beliebige Formen und kann Rauschen erkennen. Bei Texten ist das interessant, weil viele Texte zu keiner klaren Gruppe gehören.

**2. Erklären Sie Kernpunkt, Randpunkt und Rauschen.** (S)
Ein Kernpunkt hat mindestens MinPts Punkte in seiner ε-Umgebung, er selbst mitgezählt. Ein Randpunkt ist kein Kernpunkt, liegt aber in der Umgebung eines Kernpunkts. Alles andere ist Rauschen.

**3. Was heißt dichte-erreichbar und dichte-verbunden?** (S)
Direkt dichte-erreichbar: q liegt in der ε-Umgebung eines Kernpunkts p. Dichte-erreichbar: über eine Kette solcher Schritte; das ist nicht symmetrisch. Dichte-verbunden: Beide Punkte sind von einem dritten Punkt aus dichte-erreichbar; das ist symmetrisch. Ein Cluster ist eine maximale Menge dichte-verbundener Punkte.

**4. Ist DBSCAN deterministisch?** (S)
Fast. Kernpunkte und Rauschen sind immer gleich. Nur ein Randpunkt, der zu zwei Clustern passt, kann je nach Reihenfolge im einen oder anderen landen.

**5. Wie ist die Laufzeit?** (S)
Mit einem räumlichen Index in wenigen Dimensionen meist deutlich besser als quadratisch; die oft genannte Schranke n log n gilt aber nur unter günstigen Bedingungen (Schubert et al. 2017). Im schlechtesten Fall und bei hochdimensionalen Textvektoren, wo der Index kaum hilft, ist es quadratisch. Deshalb 10.000 Texte pro Korpus und eine vorab berechnete Distanzmatrix.

**6. Wie wählt man ε und MinPts?** (T)
MinPts: Ester et al. schlagen für 2D-Daten 4 vor; wir testen 5, 10 und 20 und berichten 10 als Hauptergebnis. Die bekannte Faustregel „MinPts mindestens Dimension plus eins“ stammt aus niedrigdimensionalen Daten. Bei uns ergäbe sie 51 (nach SVD/PCA) oder 769 (e5), im vollen TF-IDF-Raum sogar über 20.000 Nachbarn. Das ist bei 10.000 Texten nicht sinnvoll: Kleine Klassen wie Goethe (gut 400 Segmente in der Stichprobe) könnten dann kaum noch dichte Kerne bilden. Deshalb folgen wir der Regel bewusst nicht. ε: über den k-Distanz-Graphen, am Knick. Weil der Knick bei Texten oft genau dort liegt, wo alles zu einem Cluster verschmilzt, haben wir eine zweite Regel: das größte ε, bei dem kein Cluster mehr als die Hälfte der Texte enthält. Beide Regeln benutzen keine Labels.

**7. Ist die 50-%-Regel nicht willkürlich?** (T)
Sie ist eine Setzung, das sagen wir auch so. Sie verhindert nur den trivialen Fall „ein Riesencluster“. Den Einfluss von ε zeigen wir vollständig im ε-Sweep über 30 Werte.

**8. Was macht OPTICS anders?** (S)
OPTICS braucht kein festes ε. Es ordnet die Punkte und speichert für jeden die Erreichbarkeitsdistanz. Im Reachability-Plot sind Täler Cluster. Mit der ξ-Methode werden Täler mit steilem Abfall und Anstieg als Cluster extrahiert.

**9. Warum ist dichtebasiertes Clustering in hohen Dimensionen schwierig?** (S)
In hohen Dimensionen werden die Abstände zwischen allen Punkten sehr ähnlich (Beyer et al. 1999). Im vollen TF-IDF-Raum der Briefe liegen fast alle Distanzen bei 1. Dann gibt es keine dichten und dünnen Regionen, und kein ε trennt sie.

**10. Und HDBSCAN?** (S)
HDBSCAN baut eine Hierarchie über alle Dichteniveaus und braucht kein ε. Wir zeigen es als Ausblick in der Robustheitstabelle. Unser Schwerpunkt bleibt DBSCAN mit OPTICS; hierarchisches Clustering stellt die andere Gruppe vor.

## Daten und Vorgehen

**11. Warum nur 10.000 Texte?** (T)
Die Distanzmatrix wächst quadratisch: 10.000 Texte sind etwa 0,8 GB. Alle Verfahren bekommen genau dieselbe Stichprobe mit Seed 42; die Indizes sind gespeichert.

**12. Warum nicht stratifiziert?** (T)
Stratifizieren würde schon die Labels benutzen. Wir wollten die Labels nur zur Bewertung verwenden.

**13. Warum Kosinusdistanz?** (T)
Bei Texten zählt die Richtung des Vektors, nicht seine Länge; sonst hätten lange Texte automatisch größere Werte. Auf normierten Vektoren ist die euklidische Distanz eine monotone Funktion der Kosinusdistanz.

**14. Warum TF-IDF ohne Stoppwortliste?** (T)
Die Briefe sind mehrsprachig; eine Stoppwortliste würde die Sprachen ungleich behandeln. Der Preis: Funktionswörter prägen den Raum, und die Cluster folgen stark der Sprache. Das diskutieren wir als Grenze.

**15. Warum genau dieses Embedding-Modell?** (T)
`multilingual-e5-base` ist mehrsprachig, also für Deutsch, Englisch und Dänisch geeignet, und läuft auf einem Laptop. Die e5-Modelle wurden auf MTEB und MMTEB einschließlich Clustering-Aufgaben evaluiert (Wang et al. 2024). Lange Texte werden bei 512 Token abgeschnitten. Das betrifft nur IMDB: 1.594 von 10.000 Rezensionen, also knapp 16 %; bei den Briefen und Nachrichten keinen einzigen Text.

**16. Haben Sie die Labels irgendwo zur Optimierung benutzt?** (T)
Nein. ε, MinPts und ξ werden ohne Labels gewählt. Der ε-Sweep mit AMI ist ausdrücklich eine diagnostische Analyse. Nur K-Means bekommt die Klassenzahl k, und das kennzeichnen wir als Oracle-k.

## Evaluation

**17. Warum ARI und AMI und nicht Accuracy?** (S)
Cluster haben keine Namen, und ihre Zahl ist oft eine andere als die der Klassen. ARI und AMI brauchen keine Zuordnung und sind zufallskorrigiert: 0 heißt etwa Zufall, 1 perfekt.

**18. Wie gehen Sie mit dem Rauschen in den Metriken um?** (S)
Jedes Maß zweimal: über alle Texte, mit Rauschen als eigener Gruppe, und nur über die geclusterten Texte, zusammen mit der Abdeckung. Die Silhouette ist für Rauschpunkte nicht definiert; deshalb berichten wir immer auch den Rauschanteil.

**19. Warum nicht Purity?** (S)
Purity steigt automatisch mit der Zahl der Cluster. Wenn jedes Dokument ein eigener Cluster ist, ist sie 1. AMI korrigiert das.

**20. Wo ist der Klassifikationsbericht, den die Seminarseite verlangt?** (S)
Jeder Cluster wird seiner häufigsten Klasse zugeordnet, Rauschen zählt als Fehler. Daraus entstehen Klassifikationsbericht und Konfusionsmatrix für jeden DBSCAN-Lauf, im Ordner `results/reports/`. Auf den Folien steht im Anhang A1 ein vollständiger Bericht mit micro, macro und weighted average, in A2 je Korpus eine Konfusionsmatrix mit Accuracy und Makro-F1. Wichtig: Die Seminaranforderung ist für Klassifikationsverfahren formuliert; die Mehrheitszuordnung ist nur eine Übersetzung, die Hauptmaße bleiben AMI und ARI.

**21. Gibt es eine Alternative zur Silhouette für dichtebasierte Cluster?** (S)
Ja, zum Beispiel DBCV, Density-Based Clustering Validation (Moulavi et al. 2014). Es bewertet Cluster über die Dichte statt über mittlere Distanzen. Das nennen wir als Erweiterung.

**22. Wie gut sind die echten Klassen nach der Silhouette?** (S)
Schlecht. Wir haben die Goldlabels selbst als Clustering bewertet, über alle 10.000 Texte. Nach der SVD erreichen die Autoren der Briefe 0,14 und die Sprachen 0,44, die Nachrichten −0,04 und IMDB 0,04. OPTICS kommt mit 0,93 weit über die echten Klassen, weil es 98,7 % der Texte aussortiert. Und umgekehrt: Mit e5 + PCA haben die IMDB-Klassen nur 0,18, trotzdem trennt K-Means sie mit einem ARI von 0,58. Die Silhouette misst Kompaktheit, nicht ob Cluster zu Klassen passen.

## Ergebnisse

**23. Warum findet DBSCAN im vollen TF-IDF-Raum nur einen Cluster?** (T)
Weil fast alle Abstände gleich sind: Mittelwert 0,98, Streuung 0,027. Dann gibt es kein ε, das dichte und dünne Bereiche trennt. Entweder ist ε zu klein, dann ist fast alles Rauschen, oder zu groß, dann verschmilzt alles. Das ist die Distanzkonzentration in hohen Dimensionen (Beyer et al. 1999).

**24. Haben Sie ε mit den Labels optimiert?** (T)
Nein. ε kommt aus zwei labelfreien Regeln: dem Knick im k-Distanz-Graphen und dem größten ε, bei dem kein Cluster mehr als 50 % der Texte enthält. Der ε-Sweep mit AMI ist ausdrücklich eine diagnostische Analyse und zeigt nur, was im besten Fall möglich wäre.

**25. Woher kommt die 50-%-Grenze?** (T)
Das ist unsere Setzung. Sie verhindert den Fall, in dem ein Riesencluster alles schluckt. Wir nennen sie deshalb auch bei den Grenzen.

**26. Warum ist der AMI gegen die Sprache höher als gegen den Autor?** (T)
Weil DBSCAN auf den Briefen zwei Cluster findet: Deutsch und Dänisch zusammen, Englisch getrennt. Innerhalb des deutschen Clusters liegen Kafka, Schiller, Goethe und Busch. Die Sprache erklärt also mehr von der Clusterstruktur (AMI 0,75) als der Autor (0,56).

**27. Warum werden Deutsch und Dänisch nicht getrennt?** (T)
Der dänische Anteil ist in der Stichprobe kleiner, und ohne Stoppwortliste werden die Vektoren von Funktionswörtern geprägt. Zwischen den beiden germanischen Sprachen gibt es offenbar keine ausreichend dünne Zone. Im Klassifikationsbericht hat Dänisch deshalb F1 0.

**28. Warum sind die Embeddings bei DBSCAN nicht besser, bei K-Means aber schon?** (S)
K-Means teilt den Raum vollständig in Zellen auf und braucht keine Dichtelücken. Bei den Nachrichten steigt der AMI mit K-Means von 0,06 auf 0,35. DBSCAN braucht dichte Regionen, die durch dünne Bereiche getrennt sind; die gibt es zwischen den Themen nicht, deshalb steigt der AMI nur von 0,02 auf 0,05.

**29. Ist Ihr Vergleich mit K-Means fair?** (S)
Nein, und das sagen wir auch. K-Means bekommt die richtige Klassenzahl. Es ist eine Obergrenze dafür, was eine Repräsentation mit bekanntem k leisten kann, kein gleichwertiger Gegner.

**30. Warum findet DBSCAN bei IMDB kein Sentiment?** (T)
Positive und negative Rezensionen benutzen weitgehend dasselbe Vokabular und unterscheiden sich in wenigen Wertungswörtern und in Negation. Global ähnliche Texte sind oft Rezensionen desselben Typs, zum Beispiel Nacherzählungen, egal ob positiv oder negativ. Das zeigen auch die Terme der Cluster. DBSCAN erreicht deshalb in keiner Repräsentation einen ARI über 0,06.

**31. Aber K-Means erreicht auf den Embeddings bei IMDB einen ARI von 0,58. Ist H3 damit widerlegt?** (S)
Für K-Means ja, und das sagen wir offen: Nach unserem vorab festgelegten Kriterium, ARI über 0,3, ist der IMDB-Teil von H3 für K-Means mit Embeddings widerlegt. Das Sentiment steckt also in den Embeddings. Es bildet aber keine dichten, getrennten Regionen, sondern eher zwei große, aneinandergrenzende Punktwolken. K-Means schneidet die Wolke einfach in zwei Hälften; DBSCAN braucht eine dünne Zone dazwischen und findet keine. Für die dichtebasierten Verfahren bleibt H3 gestützt.

**32. Wie stabil sind die Ergebnisse?** (S)
Bei den Briefen mit SVD ergibt DBSCAN auf fünf Teilstichproben mit 80 % der Texte einen ARI von 0,96 zum vollen Lauf. Bei den Nachrichten liegt er bei 0,68 bis 0,73. Stabil heißt aber nicht richtig: Bei IMDB ist DBSCAN mit 0,83 bis 0,88 stabil, die Cluster haben trotzdem nichts mit dem Sentiment zu tun. K-Means streut über fünf Seeds beim Hauptlabel um höchstens 0,01 im AMI; über alle Labels sind es höchstens 0,023 im AMI und 0,05 im ARI, beides bei den Briefen mit SVD gegen die Sprache.

**33. Was bringt HDBSCAN?** (S)
HDBSCAN braucht kein ε und kann Cluster mit unterschiedlicher Dichte finden. Auf den Briefen mit SVD findet es 10 Cluster bei 32,6 % Rauschen, AMI 0,49. Auf den anderen Korpora markiert es aber ebenfalls fast alles als Rauschen, bei IMDB alles. Das Grundproblem, fehlende Dichtestruktur, löst es nicht.

## Organisation

**Wie haben Sie die Arbeit aufgeteilt?** (beide)
Im Vortrag wechseln wir uns ab. Suheda hat die Fragestellung, die Theorie von DBSCAN und OPTICS, die Distanzkonzentration, die Evaluation sowie H2, H4, Robustheit und Grenzen übernommen; Selvi die Daten, die Wahl von ε, die Textrepräsentationen, den Versuchsaufbau, H1, H3, die Clusterterme und das Fazit. Code und Auswertung haben wir gemeinsam erstellt.

**Kann man Ihre Ergebnisse nachrechnen?** (T)
Ja. Code, Konfiguration, Stichproben und alle Ergebnisse liegen im Repository; `docs/REPRODUKTION.md` beschreibt die Schritte, und `scripts/compare_results.py` vergleicht einen eigenen Lauf mit unseren Zahlen.
