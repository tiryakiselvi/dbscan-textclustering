# Ergebnisse selbst nachrechnen

Diese Anleitung führt Schritt für Schritt vom leeren Rechner bis zu denselben Zahlen, die in `results/` und auf den Folien stehen. Sie ist für Windows geschrieben; unter Linux und macOS gelten dieselben Befehle mit `source .venv/bin/activate` statt `.venv\Scripts\activate`.

## 0. Was gebraucht wird

| Programm | Version der Referenzergebnisse | Wofür |
| --- | --- | --- |
| Python | 3.13 (Referenz: 3.13.18) | alle Experimente |
| Pakete aus `requirements.txt` | exakt angegeben (scikit-learn 1.9.1, NumPy 2.5.3, …) | Clustering, Metriken, Abbildungen |
| Pakete aus `requirements-embeddings.txt` | Python 3.11.9, torch 2.15.0 (CPU), transformers 5.25.0, sentence-transformers 6.3.0 (Protokoll: `results/environment/embeddings.json`) | nur für die Sentence-Embeddings |
| Git oder GitHub Desktop | beliebig | Repository holen |
| Node.js (optional) | 18 oder neuer | nur, um die Folien neu zu erzeugen |

Arbeitsspeicher: 16 GB empfohlen. Pro Datensatz wird eine Distanzmatrix für 10.000 Texte berechnet (etwa 0,8 GB). Speicherplatz: etwa 3 GB inklusive Embedding-Modell.

## 1. Repository holen

GitHub Desktop → *File → Clone repository* → `tiryakiselvi/dbscan-textclustering`.
Oder in der Eingabeaufforderung:

```bat
git clone https://github.com/tiryakiselvi/dbscan-textclustering.git
cd dbscan-textclustering
```

## 2. Python-Umgebung einrichten

```bat
py -3.13 -m venv .venv
.venv\Scripts\activate
python -m pip install --upgrade pip
pip install -r requirements.txt
pip install -e .
pytest
```

`pytest` muss `14 passed` melden.

## 3. Daten bereitstellen

Die Kursdaten sind nicht im Repository (passwortgeschützt, Passwort im Kursmaterial). Das Archiv `classification_data.zip` so in den Ordner `data/` entpacken, dass diese Dateien existieren:

```
data/letters/clustering/clustering_data_full.json
data/letters/clustering/clustering_data_small.json
data/news/full_data/classification_news.jsonl
data/sentiment/full_data/classification_sentiment.jsonl
```

Beim Laden prüft der Code Größe, Pflichtfelder und Klassenzahl gegen das Datenmanifest und bricht bei Abweichungen ab.

## 4. Schnelltest (etwa 15 Sekunden)

```bat
python run_experiments.py --corpora letters_small --sample-size 0 --output smoke_test
```

## 5. Sentence-Embeddings berechnen

Das Modell `intfloat/multilingual-e5-base` wird beim ersten Lauf von Hugging Face geladen (etwa 1 GB).

```bat
python scripts\export_for_colab.py
```

Das schreibt die drei Stichproben nach `cache\colab_input.jsonl`. Danach eine der drei Möglichkeiten:

- **Windows, ein Klick:** `scripts\compute_embeddings_windows.bat` doppelklicken. Das Skript legt eine eigene Umgebung `.venv-emb` an, installiert die Pakete und schreibt die Embeddings nach `cache\`.
- **Manuell:** `pip install -r requirements-embeddings.txt`, dann `python scripts\compute_embeddings.py`.
- **Google Colab:** `notebooks/embeddings_colab.ipynb` hochladen, Laufzeit *T4 GPU*, alle Zellen ausführen, `embeddings.zip` nach `cache\` entpacken.

`compute_embeddings.py` protokolliert Modell, Gerät, Paketversionen, Laufzeit und die Zahl der bei 512 Token abgeschnittenen Texte in `cache\embedding_log.json`. Das Protokoll der Referenzrechnung liegt in `results\environment\embeddings.json`: auf einem Laptop ohne GPU (AMD-Prozessor) dauerten die Briefe 15 Minuten, die Nachrichten 10 Minuten und die IMDB-Rezensionen gut 2,5 Stunden; abgeschnitten wurden nur IMDB-Rezensionen (1.594 von 10.000). Wer einen eigenen Lauf auf den Folien sehen möchte, kopiert die eigene Datei an diese Stelle.

Die Dateinamen in `cache\` enthalten einen Hash der Texte. `run_experiments.py` findet die Embeddings deshalb nur, wenn sie zu genau dieser Stichprobe gehören.

## 6. Alle Experimente

```bat
python run_experiments.py --output mein_lauf
```

`--output mein_lauf` schreibt alles in einen eigenen Ordner, damit die Referenzergebnisse in `results\` erhalten bleiben. Die Laufzeiten der Referenzrechnung (Linux, 2 CPU-Kerne, 8 GB RAM) stehen im letzten Abschnitt von `results\TABELLEN.md`, das Protokoll jedes Laufs in `logs\`. Am längsten dauert OPTICS auf dem vollen TF-IDF-Raum der IMDB-Rezensionen (etwa 15 Minuten). Für 10.000 Texte braucht die Distanzmatrix rund 800 MB Arbeitsspeicher.

## 7. Mit den Referenzergebnissen vergleichen

```bat
python scripts\compare_results.py results\summary.csv mein_lauf\results\summary.csv
```

Das Skript ordnet jede Zeile (Korpus, Repräsentation, Verfahren, Parameter, Goldlabel) einander zu und meldet für jede Metrik die größte Abweichung. Bei denselben Paketversionen stimmen alle Werte exakt überein: Ein zweiter, vollständiger Lauf in einem leeren Ordner ergab für alle 218 Zeilen und alle Ergebnisdateien dieselben Zahlen, nur die Laufzeiten weichen ab. Andere Versionen von NumPy, BLAS oder PyTorch können kleine Abweichungen in der dritten Nachkommastelle verursachen. Die Embeddings können sich zwischen CPU und GPU minimal unterscheiden.

## 8. Abbildungen und Folien

```bat
python scripts\make_tables.py
python scripts\theory_figures.py
python slides\source\prepare_slide_data.py
cd slides\source
npm install
node build_deck.js
```

`make_tables.py` schreibt `results\TABELLEN.md`. `prepare_slide_data.py` liest alle Ergebnisse aus `results\` und schreibt sie nach `slides\source\slide_data.json`; für die Abbildung zur Distanzkonzentration braucht es außerdem `data\` und `cache\`. `build_deck.js` erzeugt daraus `slides\DBSCAN_auf_Texten.pptx`. Alle eigenen Ergebnisse auf den Folien kommen aus diesen Dateien; fest eingetragen sind nur die Korpusbeschreibung (Folie 5) und die Zahlen der Vorjahresgruppe (Folie 3).
