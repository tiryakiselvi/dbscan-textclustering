# Vortragsmanuskript

**DBSCAN auf Texten** · 21.12.2026 · 35 Minuten Vortrag, 7 Minuten Diskussion und 3 Minuten Puffer, zusammen höchstens 45 Minuten

Suheda spricht 18:15 Minuten, Selvi 16:45 Minuten. Wir wechseln nach einer oder zwei Folien.

Zeichen: **fett** = betonen · `/` = kurze Pause · `//` = längere Pause, Luft holen · ▶ = Übergabe.

| Folie | Thema | Wer | Dauer | Beginn |
| --- | --- | --- | --- | --- |
| 1 | Titel | Suheda | 0:45 | 0:00 |
| 2 | Gliederung | Selvi | 0:45 | 0:45 |
| 3 | Silhouette 0,93 | Selvi | 1:45 | 1:30 |
| 4 | Forschungsfrage und Hypothesen | Suheda | 2:15 | 3:15 |
| 5 | Drei Korpora | Selvi | 1:30 | 5:30 |
| 6 | Warum dichtebasiert? | Selvi | 1:15 | 7:00 |
| 7 | Grundbegriffe | Suheda | 2:15 | 8:15 |
| 8 | Dichte-Erreichbarkeit | Suheda | 1:15 | 10:30 |
| 9 | k-Distanz-Graph | Selvi | 1:45 | 11:45 |
| 10 | OPTICS | Suheda | 1:45 | 13:30 |
| 11 | Texte als Vektoren | Selvi | 1:45 | 15:15 |
| 12 | Fluch der Dimension | Suheda | 1:30 | 17:00 |
| 13 | Evaluation mit Rauschen | Suheda | 2:00 | 18:30 |
| 14 | Versuchsaufbau | Selvi | 1:15 | 20:30 |
| 15 | H1: Dimension | Selvi | 1:45 | 21:45 |
| 16 | H2: Silhouette-Falle | Suheda | 2:00 | 23:30 |
| 17 | H3: Perspektive | Selvi | 1:45 | 25:30 |
| 18 | H4: Repräsentation | Suheda | 2:00 | 27:15 |
| 19 | Was die Cluster finden | Selvi | 1:00 | 29:15 |
| 20 | Robustheit | Suheda | 1:15 | 30:15 |
| 21 | Grenzen | Suheda | 1:15 | 31:30 |
| 22 | Fazit | Selvi | 1:45 | 32:45 |
| 23 | Literatur | Selvi | 0:15 | 34:30 |
| 24 | Dank und Diskussion | Selvi | 0:15 | 34:45 |
| – | Diskussion | beide | 7:00 | 35:00 |
| – | Puffer | – | 3:00 | 42:00 |

---

## Folie 1 · Titel (Suheda, 0:45)

Guten Tag zusammen. / Ich bin Suheda Sahintürk, / und das ist Selvinaz Tiryaki. // Wir stellen heute **DBSCAN** vor, / ein dichtebasiertes Clusteringverfahren, / und zwar nicht nur in der Theorie. / Wir haben es auf die drei Korpora aus dem Kurs angewendet: / die Briefsammlung, die Huffington-Post-Nachrichten und die IMDB-Rezensionen. // Unsere Leitfrage steht im Untertitel: / Wann findet DBSCAN auf Texten die Klassen, / und wann täuscht der Silhouette Score? // ▶ Selvi gibt einen kurzen Überblick.

## Folie 2 · Gliederung (Selvi, 0:45)

Danke. / Unser Vortrag hat **fünf** Teile. // Zuerst die Motivation und unsere Fragestellung. / Dann erklären wir DBSCAN und OPTICS. / Danach geht es darum, / wie man Texte als Vektoren darstellt / und wie man Cluster bewertet. / Dann kommen unsere Experimente. / Am Ende sprechen wir über Robustheit, Grenzen und unser Fazit. // Hierarchisches Clustering stellt die andere Gruppe vor. / Wir bleiben beim **dichtebasierten** Clustering.

## Folie 3 · Silhouette 0,93 (Selvi, 1:45)

Wir beginnen mit drei Zahlen. // Ein Silhouette Score von **0,93**. / Das sieht fast perfekt aus. // Aber: / **98,7 Prozent** der Texte sind Rauschen. / Sie gehören also zu keinem Cluster. // Und der AMI gegen den Autor ist **0,02**. / Das ist praktisch Zufall. // Diese Zahlen kommen von OPTICS auf 10.000 Briefsegmenten. / OPTICS findet zwei sehr kompakte Cluster / und ignoriert fast alle anderen Texte. // Die DBSCAN-Gruppe aus dem letzten Wintersemester hat etwas Ähnliches gesehen: / 0,94 bei 97 Prozent Rauschen. / Sie hat daraus geschlossen, / dass man solchen Metriken nicht trauen kann. // Wir wollten genauer wissen, was hinter solchen Zahlen steckt. // Und wir haben einen Vorteil: / Wir haben **Goldlabels**. / Also können wir nachmessen, / ob die Cluster wirklich zu den Klassen passen. // ▶ Suheda stellt unsere Fragestellung vor.

## Folie 4 · Forschungsfrage und Hypothesen (Suheda, 2:15)

Unsere Forschungsfrage hat zwei Teile. // Erstens: / Unter welchen Bedingungen findet DBSCAN in Texten Cluster, die zu den vorhandenen Klassen passen? / Mit Bedingungen meinen wir vor allem die Textrepräsentation, die Dimension und die Parameter. // Zweitens: / Wie verlässlich ist der Silhouette Score, / wenn ein großer Teil der Texte als Rauschen aussortiert wird? // Dazu haben wir **vor** den Experimenten vier Hypothesen festgelegt. // **H1, Dimension:** / Im vollen TF-IDF-Raum mit Zehntausenden von Dimensionen findet DBSCAN kaum Struktur, / nach einer Reduktion auf fünfzig Dimensionen schon. // **H2, die Silhouette-Falle:** / Mehr Rauschen führt zu einer höheren Silhouette, / aber zu einer schlechteren Übereinstimmung mit den Klassen. // **H3, Perspektive:** / Die Briefe haben zwei Goldlabels, Autor und Sprache. / Wir erwarten, dass die Cluster eher der Sprache folgen. / Und bei IMDB erwarten wir für das Sentiment einen ARI nahe null; / einen ARI über 0,3 hätten wir als Widerlegung gewertet. // **H4, Repräsentation:** / Mehrsprachige Sentence-Embeddings sollten bei den Nachrichtenkategorien besser abschneiden als TF-IDF, / weil ein Thema eher an der Bedeutung hängt als an einzelnen Wörtern. // Jede dieser Hypothesen kann scheitern, / und wir zeigen später auch, wo das passiert ist. // Ein Grundsatz gilt für alles Weitere: / Die Goldlabels benutzen wir **nur** zur Evaluation, / nie für das Clustering selbst. // ▶ Selvi stellt die Daten vor.

## Folie 5 · Drei Korpora (Selvi, 1:30)

Wir arbeiten mit den drei Korpora aus dem Kurs. // Die **Briefe** sind in Segmente aufgeteilt, / insgesamt fast vierundvierzigtausend. / Es gibt zwei Goldlabels: / sieben Autoren und acht Sprachwerte. / In unserer Stichprobe kommen sechs Sprachen vor. // Die **Huffington Post** hat fast zweihunderttausend Nachrichten in vierunddreißig Kategorien. / Die Texte sind sehr kurz, / deshalb verbinden wir Überschrift und Kurzbeschreibung. // **IMDB** hat fünfzigtausend Filmrezensionen, / genau zur Hälfte positiv und negativ. // Aus jedem Korpus ziehen wir **zehntausend** Texte, / zufällig, mit Seed zweiundvierzig. / Alle Verfahren bekommen genau dieselben Texte. // Zwei Dinge sind wichtig. / Erstens: Autor und Sprache hängen stark zusammen. / Woolf schreibt fast nur Englisch, Busch fast nur Deutsch. / Zweitens: Die Klassen sind sehr unausgewogen. / Woolf allein hat über siebzehntausend Segmente, / Goethe nur etwa zweitausend. // Warum also dichtebasiert?

## Folie 6 · Warum dichtebasiert? (Selvi, 1:15)

Hier sieht man den Unterschied zwischen K-Means und DBSCAN an einem kleinen Beispiel. / Das sind künstliche Daten: / zwei Halbmonde und ein paar zufällige Punkte. // Links K-Means mit k gleich zwei. / K-Means trennt die Daten mit einer geraden Grenze. / Die Halbmonde werden falsch geteilt, / und jeder Punkt muss zu einem Cluster gehören, / auch die Ausreißer. // Rechts DBSCAN. / Es findet beide Halbmonde richtig, / und die einzelnen Punkte werden grau, / also **Rauschen**. // DBSCAN braucht kein k, / es findet beliebige Formen / und erkennt Ausreißer. / Dafür braucht es zwei Parameter: / **Epsilon** und **MinPts**. // ▶ Suheda erklärt, was diese Parameter genau bedeuten.

## Folie 7 · Grundbegriffe (Suheda, 2:15)

Danke. / DBSCAN wurde 1996 von Ester, Kriegel, Sander und Xu vorgestellt, / übrigens hier an der LMU. // Die Grundidee: / Ein Cluster ist ein Bereich, in dem die Punkte dicht liegen, / und er ist von anderen Clustern durch Bereiche mit geringer Dichte getrennt. // Dafür braucht man zwei Parameter. / **Epsilon** ist ein Radius. / Die Epsilon-Umgebung eines Punktes sind alle Punkte, die höchstens Epsilon entfernt sind. / **MinPts** gibt an, wie viele Punkte in dieser Umgebung mindestens liegen müssen. // Daraus ergeben sich drei Arten von Punkten. / Ein **Kernpunkt** hat mindestens MinPts Punkte in seiner Umgebung, / in der Grafik die grünen Punkte mit Kreis. / Ein **Randpunkt** ist selbst kein Kernpunkt, / liegt aber in der Umgebung eines Kernpunkts; / das sind die weißen Punkte. / Alles andere ist **Rauschen**, hier grau. / scikit-learn gibt diesen Punkten das Label minus eins. // Ein Detail, das für unsere Experimente wichtig ist: / In scikit-learn zählt der Punkt selbst bei min_samples mit. / In der Grafik ist MinPts vier, / ein Kernpunkt braucht also drei Nachbarn und sich selbst. / Das spielt gleich bei der Wahl von Epsilon eine Rolle. // Auf Texte übertragen heißt das: / Ein Text ist ein Kernpunkt, / wenn es genug andere Texte gibt, die ihm sehr ähnlich sind. / Ein Text ohne ähnliche Nachbarn wird zu Rauschen. / Für ein Korpus ist das zunächst eine attraktive Eigenschaft, / denn nicht jeder Text muss in eine Gruppe passen.

## Folie 8 · Dichte-Erreichbarkeit (Suheda, 1:15)

Wie werden aus diesen Punkten Cluster? // Ein Punkt q ist **direkt dichte-erreichbar** von p, / wenn p ein Kernpunkt ist / und q in seiner Epsilon-Umgebung liegt. / **Dichte-erreichbar** heißt: / Es gibt eine Kette solcher Schritte. / Das ist nicht symmetrisch, / denn von einem Randpunkt aus kommt man nicht weiter. / Deshalb gibt es **dichte-verbunden**: / Beide Punkte sind von einem dritten Punkt aus dichte-erreichbar. // Ein Cluster ist eine maximale Menge dichte-verbundener Punkte. / Nur Randpunkte zwischen zwei Clustern hängen von der Reihenfolge ab. // Zur Laufzeit: / Bei Textvektoren hilft ein räumlicher Index kaum, / dann ist die Laufzeit quadratisch; / Schubert und Kollegen haben das 2017 genau untersucht. / Wir berechnen deshalb einmal die Distanzmatrix / und verwenden sie für alle Läufe. // ▶ Selvi zeigt, wie man Epsilon wählt.

## Folie 9 · k-Distanz-Graph (Selvi, 1:45)

Wie wählt man Epsilon, ohne die Labels zu benutzen? // Dafür gibt es den **k-Distanz-Graphen**. / Wir berechnen für jeden Text den Abstand zu seinem zehnten Nachbarn. / Der Text selbst zählt dabei mit. / Dann sortieren wir diese Werte. // Die Kurve steigt zuerst langsam / und am Ende sehr steil. / Die Punkte rechts vom Knick liegen in dünnen Regionen. / Der Knick ist also ein guter Vorschlag für Epsilon. / Bei den Briefen ist das **0,230**. // Bei Texten gibt es aber ein Problem. / Oft liegt der Knick genau dort, / wo fast alle Texte zu **einem** großen Cluster werden. / Deshalb haben wir eine zweite Regel, auch ohne Labels: / das größte Epsilon, / bei dem kein Cluster mehr als die Hälfte der Texte enthält. / Diese fünfzig Prozent haben wir selbst festgelegt. // Für MinPts testen wir fünf, zehn und zwanzig. / Unsere Hauptergebnisse nutzen zehn. // ▶ Suheda zeigt, wie OPTICS das Epsilon-Problem löst.

## Folie 10 · OPTICS (Suheda, 1:45)

OPTICS kommt aus derselben Arbeitsgruppe, / Ankerst und andere, 1999. / Die Idee: / Statt ein einziges Epsilon festzulegen, / rechnet OPTICS sozusagen DBSCAN für alle Epsilon-Werte gleichzeitig. // Dafür gibt es zwei Größen. / Die **Kerndistanz** eines Punktes ist der kleinste Radius, / mit dem er gerade noch Kernpunkt wäre. / Die **Erreichbarkeitsdistanz** von q aus p ist das Maximum aus der Kerndistanz von p / und dem tatsächlichen Abstand zwischen p und q. // OPTICS ordnet die Punkte so, / dass dichte Bereiche direkt hintereinander kommen, / und speichert für jeden Punkt seine Erreichbarkeitsdistanz. // Das Ergebnis ist der **Reachability-Plot**. / Jeder Balken steht für einen Text. / **Täler** sind dichte Bereiche, also Cluster, / **Spitzen** sind die Grenzen dazwischen. // Die Cluster schneidet man mit der Xi-Methode aus: / Ein Tal braucht einen steilen Abfall und einen steilen Anstieg, / relativ mindestens um den Wert Xi. // Hier sieht man schon ein Warnsignal: / Mit Xi gleich 0,05 findet OPTICS fünf Cluster, / aber **96 Prozent** der Texte sind Rauschen. / Der größte Teil des Plots ist flach und hoch, / es gibt also kaum ausgeprägte Dichteunterschiede. // ▶ Selvi erklärt, wie aus Texten Vektoren werden.

## Folie 11 · Texte als Vektoren (Selvi, 1:45)

Damit DBSCAN rechnen kann, müssen Texte zu Vektoren werden. / Wir vergleichen zwei Repräsentationen. // Links **TF-IDF**. / Jedes Wort und jedes Wortpaar ist eine Dimension. / Wörter, die in sehr vielen Texten vorkommen, bekommen wenig Gewicht. / Wir behalten Wörter, die in mindestens fünf Texten / und in höchstens der Hälfte aller Texte vorkommen. / Höchstens fünfzigtausend Merkmale lassen wir zu; / bei den Briefen sind es gut einundzwanzigtausend Dimensionen, / und die meisten Werte sind null. / Als Variante reduzieren wir mit einer **SVD** auf fünfzig Dimensionen. / Das nennt man auch latente semantische Analyse. // Rechts die **Sentence-Embeddings**. / Wir nutzen das Modell multilingual-e5-base. / Jeder Text wird zu einem dichten Vektor mit 768 Dimensionen. / Das Modell ist mehrsprachig, / deshalb liegen Deutsch, Englisch und Dänisch im selben Raum. / Auch hier gibt es eine Variante mit PCA auf fünfzig Dimensionen. // Als Abstand nehmen wir überall die **Kosinusdistanz**, / also eins minus die Kosinus-Ähnlichkeit. // ▶ Suheda zeigt, warum die Dimension so wichtig ist.

## Folie 12 · Fluch der Dimension (Suheda, 1:30)

Warum ist das für ein dichtebasiertes Verfahren so schwierig? / Wir haben zweihunderttausend zufällige Paare von Briefsegmenten genommen / und ihre Kosinusdistanz gemessen. // Grau ist der volle TF-IDF-Raum. / Fast alle Abstände liegen knapp unter eins: / Mittelwert 0,98, Standardabweichung nur **0,027**. / Jeder Text ist von jedem anderen fast gleich weit entfernt. / Beyer und Kollegen haben 1999 gezeigt, / dass das in hohen Dimensionen typisch ist: / **Distanzkonzentration**. / Dann trennt kein Epsilon dichte von dünnen Bereichen: / Etwas zu klein, und fast alles ist Rauschen; / etwas zu groß, und alles verschmilzt. // Grün ist der Raum nach der SVD. / Hier streuen die Abstände viel stärker, / Standardabweichung **0,24**. // Blau sind die e5-Embeddings, / im Mittel nur 0,2 voneinander entfernt. / Ihre Streuung von 0,023 wirkt klein, / ist relativ zum Mittelwert aber etwa viermal so groß wie bei TF-IDF; / nur nach der SVD streuen die Abstände noch deutlich stärker. // Bleibt die Frage: / Wie bewertet man ein Clustering, das Rauschen enthält?

## Folie 13 · Evaluation mit Rauschen (Suheda, 2:00)

Wir unterscheiden zwei Arten von Maßen. // Links die **internen** Maße, ohne Labels. / Das wichtigste ist der Silhouette Score von Rousseeuw. / Für einen Punkt i ist a der mittlere Abstand zu den Punkten im eigenen Cluster / und b der mittlere Abstand zum nächsten fremden Cluster. / Der Silhouette-Wert ist b minus a, geteilt durch das Maximum von a und b. / Er liegt zwischen minus eins und eins; / ein hoher Wert heißt kompakt und gut getrennt. // Rechts die **externen** Maße mit Goldlabels. / ARI und AMI sind **zufallskorrigiert**: / Eine zufällige Zuordnung bekommt ungefähr null, / eine perfekte bekommt eins. / Das ist wichtig, weil unkorrigierte Maße wie die NMI bei vielen kleinen Clustern automatisch steigen; / das haben Vinh und Kollegen 2010 gezeigt. / Dazu kommen Homogenität, Vollständigkeit und V-Measure / sowie die Kontingenztabelle, also Cluster mal Klasse. // Das eigentliche Problem ist das **Rauschen**. / Wir berichten deshalb zwei Sichten. / In der ersten zählen alle Texte, / und das Rauschen ist eine eigene Gruppe. / In der zweiten zählen nur die geclusterten Texte, / dazu geben wir die Abdeckung in Prozent an. // Für Rauschpunkte ist die Silhouette gar nicht definiert. / Man lässt sie weg, / und genau dadurch kann der Wert stark steigen. // Im Anhang stehen außerdem Klassifikationsbericht und Konfusionsmatrizen nach Mehrheitszuordnung, / so wie es die Seminaranforderung vorsieht. // ▶ Selvi zeigt unseren Versuchsaufbau.

## Folie 14 · Versuchsaufbau (Selvi, 1:15)

Hier ist unser Versuchsaufbau auf einen Blick. // Drei Korpora, je zehntausend Texte, Seed zweiundvierzig. / Vier Repräsentationen: / TF-IDF, TF-IDF mit SVD, e5 und e5 mit PCA. / Als Verfahren DBSCAN mit unseren zwei Regeln, / OPTICS mit drei Xi-Werten, / HDBSCAN als Ausblick / und K-Means als Vergleich. // Ganz wichtig: / Epsilon und MinPts wählen wir **ohne** Goldlabels. / Den Epsilon-Sweep über dreißig Werte nutzen wir nur zur Diagnose. // Und alles ist reproduzierbar. / Stichproben, Parameter, Versionen und Ergebnisse liegen im Repository. / Wir haben alle Experimente ein zweites Mal komplett neu gerechnet, / und die Ergebnisse waren identisch. // Jetzt zu den Ergebnissen.

## Folie 15 · H1: Dimension (Selvi, 1:45)

Hypothese eins: / Ohne Reduktion findet DBSCAN kaum Struktur. // Links sehen Sie den vollen TF-IDF-Raum der Briefe. / Auf der x-Achse ist Epsilon, mit dreißig Werten. / Grau ist der Rauschanteil, / grün ist der AMI gegen die Sprache. / Der Rauschanteil fällt von neunzig Prozent auf null. / Aber der AMI steigt bei **keinem** Epsilon über 0,27. // Rechts derselbe Versuch nach der SVD. / Hier erreicht der AMI bis zu **0,75**, / und das bei sehr wenig Rauschen. // Die Tabelle unten zeigt alle drei Korpora. / Im vollen Raum findet DBSCAN am Knick überall nur **einen** Cluster. / Bei den Briefen hilft die Reduktion deutlich: / drei Cluster und ein AMI von 0,54 gegen den Autor. / Bei den Nachrichten und bei IMDB hilft sie **nicht**. // H1 gilt also nur für die Briefe. / Die Reduktion ist notwendig, aber nicht ausreichend. // ▶ Suheda zeigt, was dabei mit der Silhouette passiert.

## Folie 16 · H2: Silhouette-Falle (Suheda, 2:00)

Hypothese zwei ist die **Silhouette-Falle**, / also unser Beispiel vom Anfang. // Die Grafik zeigt den Epsilon-Sweep auf den Briefen nach der SVD. / Grau ist der Rauschanteil, / rot die Silhouette, / grün der AMI gegen den Autor. // Von rechts nach links gelesen: / Je kleiner Epsilon wird, / desto mehr Texte werden zu Rauschen, / desto höher steigt die Silhouette, / aber der AMI fällt. / Die Spearman-Korrelation zwischen Rauschen und Silhouette beträgt **plus 0,73**, / zwischen Rauschen und AMI **minus 0,83**. // Rechts alle reduzierten Räume: / Die Silhouette hängt in **allen sechs** Fällen positiv mit dem Rauschen zusammen. / Der AMI sinkt aber nur in zwei von sechs Fällen, / und ein einfaches Muster steckt nicht dahinter: / Bei IMDB mit SVD gibt es keine Klassenstruktur, / und der AMI sinkt trotzdem; / bei den Briefen mit e5 gibt es Struktur, / und er steigt. // Die echten Autorenklassen erreichen nur 0,14; / OPTICS liegt mit 0,93 weit darüber, / weil es fast alles aussortiert. // H2 ist also **teilweise** gestützt. / Die Silhouette belohnt das Aussortieren von Texten, / egal ob die übrigen Cluster stimmen oder nicht. / Bei DBSCAN sollte man sie deshalb nie ohne den Rauschanteil berichten. / Genau das erklärt auch die hohen Werte der Vorjahresgruppe. // ▶ Selvi zeigt, welche Struktur DBSCAN tatsächlich findet.

## Folie 17 · H3: Perspektive (Selvi, 1:45)

Hypothese drei: / Welche Perspektive findet DBSCAN, / Autor oder Sprache? // Das ist eine **Kontingenztabelle**. / Die Zeilen sind die Cluster, / die Spalten die Autoren. / Gezeigt ist DBSCAN am Knick, auf TF-IDF mit SVD. // Cluster null enthält Kafka, Schiller, Ibsen, Goethe und Busch, / also die **deutschen** und **dänischen** Texte. / Cluster eins enthält Joyce und Woolf, / also die **englischen** Texte. / Nur 1,2 Prozent sind Rauschen. // Deshalb ist der AMI gegen die Sprache mit **0,75** / höher als gegen den Autor mit **0,56**. // Warum werden Deutsch und Dänisch nicht getrennt? / In Cluster null dominieren Funktionswörter wie „und“, „ich“, / dänisch „jeg“ und „og“; / zwischen den beiden Sprachen gibt es offenbar keine dünne Zone. // Mit e5 ist DBSCAN hier schlechter: / AMI 0,23 für die Sprache. // Bei IMDB erreicht DBSCAN in keiner Repräsentation einen ARI über 0,06. / Für DBSCAN ist H3 also gestützt. // ▶ Suheda zeigt eine Überraschung bei Hypothese vier.

## Folie 18 · H4: Repräsentation (Suheda, 2:00)

Hypothese vier: / Sind mehrsprachige Embeddings besser als TF-IDF? / Gleiche Texte, gleiche Verfahren, / nur die Repräsentation wechselt. / Links in der Tabelle steht DBSCAN mit unserer labelfreien Regel, / rechts K-Means mit vorgegebenem k. // Bei den Nachrichten ist das Bild klar. / Mit **K-Means** steigt der AMI von 0,06 auf **0,35**. / Die Embeddings enthalten also die Themen. / Mit **DBSCAN** steigt er nur von 0,02 auf 0,05. // Und jetzt die Überraschung bei IMDB. / K-Means mit zwei Clustern trennt auf den Embeddings das **Sentiment**, / mit einem ARI von **0,58**. / DBSCAN bleibt bei null. / Nach unserem eigenen Kriterium ist der IMDB-Teil von H3 damit für K-Means **widerlegt**. // Wie passt das zusammen? / Die Information steckt in den Embeddings, / aber nicht in Form dichter, getrennter Inseln. / Die Klassen bilden eher große Punktwolken, die direkt aneinandergrenzen. / K-Means legt einfach eine Grenze hindurch; / DBSCAN braucht eine dünne Zone dazwischen und findet keine. // H4 ist also nur für K-Means gestützt, nicht für DBSCAN. / Bei den Briefen ist DBSCAN mit Embeddings sogar schlechter als mit TF-IDF und SVD. / Eine Repräsentation kann also für ein Verfahren gut und für ein anderes ungeeignet sein. // ▶ Selvi zeigt, was in den Clustern stattdessen steckt.

## Folie 19 · Was die Cluster finden (Selvi, 1:00)

Wenn DBSCAN nicht die Klassen findet, / was findet es dann? / Hier die Wörter mit dem höchsten TF-IDF-Gewicht in den Clustern. // Links IMDB. / Der große Cluster hat Wörter wie „he“, „his“, „they“: / eher **Nacherzählung** der Handlung. / Ein kleiner Cluster hat „saw this movie“, „my“, „me“: / eher **persönliche Erfahrung**. / Die Cluster trennen also **Arten zu schreiben**, / nicht positiv und negativ. // Rechts die Nachrichten: / Hier dominieren Funktionswörter und Wörter wie „huffpost“. / Viele Kategorien liegen inhaltlich nah beieinander, / etwa WELLNESS und HEALTHY LIVING. // ▶ Suheda zur Robustheit.

## Folie 20 · Robustheit (Suheda, 1:15)

Wie stabil sind diese Ergebnisse? // Erstens die **Stabilität**: / DBSCAN fünfmal auf zufälligen achtzig Prozent der Texte, / verglichen mit dem vollen Lauf. / Bei den Briefen mit SVD liegt der ARI bei 0,96, / bei den Nachrichten nur bei 0,68 bis 0,73. / Aber: / Stabil heißt nicht richtig. / Bei IMDB ist DBSCAN mit über 0,8 stabil / und trifft das Sentiment trotzdem nicht. // Zweitens **K-Means** mit fünf Seeds: / Beim Hauptlabel streut der AMI um höchstens 0,01. // Drittens **HDBSCAN** von Campello und anderen. / Es braucht kein Epsilon / und findet auf den Briefen zehn Cluster mit einem AMI von 0,49. / Auf den anderen Korpora ist aber der Großteil Rauschen, / bei IMDB sogar alles. / Die fehlende Dichtestruktur löst auch HDBSCAN nicht.

## Folie 21 · Grenzen (Suheda, 1:15)

Natürlich hat unsere Arbeit Grenzen. // Erstens die **Stichprobe**: / zehntausend Texte pro Korpus, / weil die Distanzmatrix quadratisch wächst. // Zweitens die **Epsilon-Regeln**: / Knick und Fünfzig-Prozent-Regel sind Heuristiken, / die fünfzig Prozent sind unsere Setzung. // Drittens **Oracle-k**: / K-Means bekommt die richtige Klassenzahl; / das ist eine Vergleichsbasis, kein gleichwertiger Gegner. // Viertens die **Repräsentation**: / TF-IDF ohne Stoppwortliste, / und e5 schneidet lange Texte bei 512 Token ab; / das betrifft sechzehn Prozent der IMDB-Rezensionen. // Fünftens das **Ungleichgewicht**: / Große Klassen dominieren ARI und Accuracy, / deshalb berichten wir vor allem AMI und Kontingenztabellen. // Sechstens die **internen Maße**: / Die Silhouette bevorzugt kompakte, konvexe Cluster; / ein dichtebasiertes Maß wie DBCV von Moulavi und anderen wäre ein sinnvoller nächster Schritt. // ▶ Selvi fasst zusammen.

## Folie 22 · Fazit (Selvi, 1:45)

Wir fassen in drei Punkten zusammen. // **Erstens:** / Ohne passende Repräsentation gibt es keine Dichte. / Im vollen TF-IDF-Raum sind alle Texte fast gleich weit entfernt. / Die Reduktion hilft bei den Briefen. / Die Embeddings enthalten Thema und Sentiment, / das zeigt K-Means, / aber nicht als dichte Regionen. // **Zweitens:** / Die Silhouette nie allein berichten. / 0,93 bei fast hundert Prozent Rauschen / ist kein gutes Clustering. / Man braucht immer den Rauschanteil, die Abdeckung / und ein externes Maß wie ARI oder AMI. // **Drittens:** / DBSCAN findet die **gröbste** Dichtestruktur. / Bei den Briefen ist das die Sprache, nicht der Autor. / Bei IMDB ist es nicht das Sentiment, / obwohl es in den Embeddings steckt. // Für Textclustering heißt das: / Repräsentation, Distanz, Verfahren und Evaluation / muss man immer zusammen betrachten. / Kein Teil davon ist für sich allein gut oder schlecht.

## Folie 23 · Literatur (Selvi, 0:15)

Die wichtigste Literatur steht hier, / die vollständige Liste liegt als BibTeX-Datei im Repository.

## Folie 24 · Dank und Diskussion (Selvi, 0:15)

Vielen Dank für Ihre Aufmerksamkeit. / Wir freuen uns auf Ihre Fragen.

## Diskussion (beide, 7:00)

Wer antwortet, steht in `docs/FRAGEN_UND_ANTWORTEN.md`. Grundregel: Fragen zur Theorie, zur Evaluation und zu H2 und H4 beantwortet Suheda; Fragen zu den Daten, zur Wahl von ε, zu den Repräsentationen, zu H1 und H3 und zu den Clustertermen beantwortet Selvi. Bleibt Zeit, zeigt Suheda den Klassifikationsbericht im Anhang A1 und die Konfusionsmatrizen je Korpus in A2. Der Puffer von 3 Minuten fängt Verzögerungen im Vortrag auf, damit die Diskussion nicht gekürzt werden muss.

## Glossar mit Aussprache

Betonte Silbe in GROSSBUCHSTABEN.

| Begriff | Aussprache | Erklärung |
| --- | --- | --- |
| Epsilon (ε) | EP-si-lon | Radius der Nachbarschaft bei DBSCAN |
| Kernpunkt | KERN-punkt | Punkt mit mindestens MinPts Punkten in der ε-Umgebung, er selbst mitgezählt |
| Randpunkt | RAND-punkt | kein Kernpunkt, aber in der Umgebung eines Kernpunkts |
| Rauschen | RAU-schen | Punkte, die zu keinem Cluster gehören |
| dichte-erreichbar | DICH-te er-REICH-bar | über eine Kette von Kernpunkten verbunden |
| Erreichbarkeitsdistanz | er-REICH-bar-keits-dis-TANZ | zentrale Größe bei OPTICS |
| Silhouette | si-lu-ET-te | internes Maß: Kohäsion gegen Trennung |
| zufallskorrigiert | zu-FALLS-kor-ri-giert | Zufall ergibt ungefähr null |
| Kontingenztabelle | kon-tin-GENZ-ta-bel-le | Tabelle Cluster mal Klasse |
| Dimensionsreduktion | di-men-si-ONS-re-duk-tsi-on | weniger Dimensionen, z. B. mit SVD |
| Singulärwertzerlegung | sin-gu-LÄR-wert-zer-le-gung | SVD; Grundlage der latenten semantischen Analyse |
| Stichprobe | STICH-pro-be | zufällige Auswahl von Texten |
| Spearman-Korrelation | SPIR-män | Rangkorrelation zwischen zwei Größen |
