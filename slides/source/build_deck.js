// Erzeugt slides/DBSCAN_auf_Texten.pptx aus slide_data.json.
// Alle eigenen Ergebnisse kommen aus results/ (über prepare_slide_data.py). Fest eingetragen sind nur
// die Korpusbeschreibung (Folie 5), die Zahlen der Vorjahresgruppe (Folie 3) und die Parameter aus config.yaml als Text.
//   python slides/source/prepare_slide_data.py
//   cd slides/source && npm install && node build_deck.js

const path = require("path");
const fs = require("fs");
const JSZip = require("jszip");
const pptxgen = require("pptxgenjs");
const D = require("./slide_data.json");

const DATE = "21.12.2026";
const DATE_LONG = "21. Dezember 2026";
const ROOT = path.resolve(__dirname, "..", "..");
const FIG = path.join(ROOT, "figures", "theory");
const LOGO = path.join(__dirname, "assets", "lmu_logo.png");
const OUT = path.join(ROOT, "slides", "DBSCAN_auf_Texten.pptx");

// LMU-Farben
const GREEN = "2F854C", PALE = "E8F2EB", GREY = "B0B0B0", RED = "C0392B";
const INK = "2B2B2B", MUTED = "6B6B6B", BAR = "F2F2F2", MID = "E6E6E6", RIGHT = "D9D9D9", WHITE = "FFFFFF";

const pres = new pptxgen();
// alle Folien merken, damit die Sprechernotizen am Ende aus dem Manuskript gesetzt werden können
const SLIDES = [];
const addSlideOrig = pres.addSlide.bind(pres);
pres.addSlide = (opts) => { const sl = addSlideOrig(opts); SLIDES.push(sl); return sl; };
pres.defineLayout({ name: "LMU43", width: 10, height: 7.5 });
pres.layout = "LMU43";
pres.theme = { headFontFace: "Arial", bodyFontFace: "Arial" };
pres.author = "Suheda Sahintürk, Selvinaz Tiryaki";
pres.company = "LMU München, CIS";
pres.title = "DBSCAN auf Texten";

// ---------- Hilfsfunktionen für Zahlen ----------
const isNum = (x) => typeof x === "number" && isFinite(x);
// typografisches Minus (U+2212) wie im Bericht; „-0,00“ wird zu „0,00“
const fmt = (x, d = 2) => (isNum(x) ? x.toFixed(d).replace(/^-(0[.,]0+)$/, "$1").replace(".", ",").replace(/^-/, "−") : "–");
const pct = (x, d = 1) => (isNum(x) ? (x * 100).toFixed(d).replace(".", ",") + " %" : "–");
const fmtInt = (x) => x.toLocaleString("de-DE");
const C_ = (c) => D.corpora[c];
const R_ = (c, rep) => (C_(c) && C_(c).by_rep[rep]) || null;
const has = (c, rep) => !!R_(c, rep);
const V = (c, rep, lab, variant) => { const r = R_(c, rep); return r && r[lab] ? r[lab][variant] : null; };
const pref = (c, rep, lab) => V(c, rep, lab, "nogiant") || V(c, rep, lab, "knee");
const prefName = (c, rep, lab) => (V(c, rep, lab, "nogiant") ? "Regel ≤ 50 %" : "Knick-ε");
const MAIN = { letters: "author", news: "category", imdb: "sentiment" };
const CNAME = { letters: "Briefe", news: "Huffington Post", imdb: "IMDB" };
const EMB = has("letters", "emb_pca50");
const ILL = D.illustrations.spaces;

// ---------- Folienlayouts ----------
const AUTHORS = "S. Sahintürk, S. Tiryaki (LMU)";
function footer(objects) {
  objects.push(
    { rect: { x: 0, y: 7.2, w: 3.4, h: 0.3, fill: { color: GREEN } } },
    { text: { text: AUTHORS, options: { x: 0, y: 7.2, w: 3.4, h: 0.3, fontSize: 9, color: WHITE, align: "center", valign: "middle", margin: 0 } } },
    { rect: { x: 3.4, y: 7.2, w: 3.4, h: 0.3, fill: { color: MID } } },
    { text: { text: "DBSCAN auf Texten", options: { x: 3.4, y: 7.2, w: 3.4, h: 0.3, fontSize: 9, color: INK, align: "center", valign: "middle", margin: 0 } } },
    { rect: { x: 6.8, y: 7.2, w: 3.2, h: 0.3, fill: { color: RIGHT } } },
    { text: { text: DATE, options: { x: 6.8, y: 7.2, w: 2.3, h: 0.3, fontSize: 9, color: INK, align: "center", valign: "middle", margin: 0 } } },
  );
  return objects;
}
const SLIDE_NUM = { x: 9.05, y: 7.2, w: 0.8, h: 0.3, fontSize: 9, color: INK, align: "center", valign: "middle" };

pres.defineSlideMaster({
  title: "LMU Titel", background: { color: WHITE },
  objects: footer([
    { rect: { x: 0.4, y: 0.75, w: 9.2, h: 1.35, fill: { color: BAR }, rectRadius: 0.08 } },
    { image: { path: LOGO, x: 3.85, y: 4.0, w: 2.3, h: 1.2 } },
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.8, w: 8.8, h: 0.75, fontSize: 30, color: GREEN, align: "center", valign: "middle" }, text: "" } },
    { placeholder: { options: { name: "subtitle", type: "body", x: 0.6, y: 1.48, w: 8.8, h: 0.55, fontSize: 15, color: INK, align: "center", valign: "top" }, text: "" } },
    { placeholder: { options: { name: "authors", type: "body", x: 0.6, y: 2.45, w: 8.8, h: 1.2, fontSize: 16, color: INK, align: "center", valign: "middle" }, text: "" } },
    { placeholder: { options: { name: "info", type: "body", x: 0.6, y: 5.35, w: 8.8, h: 1.4, fontSize: 13, color: INK, align: "center", valign: "top" }, text: "" } },
  ]),
  slideNumber: SLIDE_NUM,
});
pres.defineSlideMaster({
  title: "LMU Inhalt", background: { color: WHITE }, margin: [0.9, 0.5, 0.5, 0.5],
  objects: footer([
    { rect: { x: 0, y: 0, w: 10, h: 0.8, fill: { color: BAR } } },
    { image: { path: LOGO, x: 8.5, y: 0.08, w: 1.25, h: 0.65 } },
    { placeholder: { options: { name: "title", type: "title", x: 0.35, y: 0.08, w: 8.0, h: 0.65, fontSize: 22, color: GREEN, align: "left", valign: "middle", margin: 0 }, text: "" } },
  ]),
  slideNumber: SLIDE_NUM,
});
pres.defineSlideMaster({
  title: "LMU Abschluss", background: { color: WHITE },
  objects: footer([
    { placeholder: { options: { name: "title", type: "title", x: 0.5, y: 2.6, w: 9, h: 1.2, fontSize: 32, color: INK, align: "center", valign: "middle" }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: 0.5, y: 3.9, w: 9, h: 1.0, fontSize: 16, color: GREEN, align: "center", valign: "top" }, text: "" } },
  ]),
  slideNumber: SLIDE_NUM,
});

// ---------- Bausteine ----------
let sec = "";
function section(t) { sec = t; pres.addSection({ title: t }); }
function content(title, notes) {
  const s = pres.addSlide({ masterName: "LMU Inhalt", sectionTitle: sec });
  s.addText(title, { placeholder: "title" });
  if (notes) s.addNotes(notes);
  return s;
}
const B = (t) => ({ text: t, options: { bold: true } });
const N = (t) => ({ text: t });
function bullets(slide, items, o) {
  const runs = items.map((it, i) => {
    const t = typeof it === "string" ? [{ text: it }] : it;
    return t.map((r, j) => ({ text: r.text, options: { ...(r.options || {}), bullet: j === 0 ? { indent: 15 } : undefined,
      breakLine: j === t.length - 1 && i < items.length - 1, paraSpaceAfter: 8 } }));
  }).flat();
  slide.addText(runs, { isTextBox: true, fontSize: 16, color: INK, valign: "top", ...o });
}
function card(slide, x, y, w, h, head, body, opt = {}) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: opt.fill || BAR }, line: { color: opt.fill || BAR }, objectName: "Karte " + head });
  slide.addText([{ text: head, options: { bold: true, fontSize: opt.headSize || 15, color: opt.headColor || GREEN, breakLine: true } },
                 { text: body, options: { fontSize: opt.bodySize || 13, color: INK } }],
    { isTextBox: true, x: x + 0.15, y: y + 0.1, w: w - 0.3, h: h - 0.2, valign: "top", margin: 0, paraSpaceAfter: 4 });
}
function stat(slide, x, y, w, value, label, color) {
  slide.addText(value, { isTextBox: true, x, y, w, h: 0.85, fontSize: 40, bold: true, color: color || GREEN, align: "center", valign: "bottom", margin: 0 });
  slide.addText(label, { isTextBox: true, x, y: y + 0.88, w, h: 0.55, fontSize: 12, color: INK, align: "center", valign: "top", margin: 0 });
}
function source(slide, text) {
  slide.addText(text, { isTextBox: true, x: 0.5, y: 6.8, w: 9, h: 0.3, fontSize: 10, color: MUTED, valign: "bottom", margin: 0 });
}
function arrow(slide, x, y, name) {
  slide.addShape(pres.shapes.LINE, { x, y, w: 0.21, h: 0, line: { color: GREEN, width: 1.5, endArrowType: "triangle" }, objectName: name });
}
const HDR = (t) => ({ text: t, options: { bold: true, color: WHITE, fill: { color: GREEN } } });
const TBL = { fontSize: 13, color: INK, align: "center", border: { type: "solid", pt: 0.5, color: "D0D0D0" }, valign: "middle" };
const AX = { catAxisLabelColor: MUTED, valAxisLabelColor: MUTED, catAxisLabelFontSize: 10, valAxisLabelFontSize: 10,
  catAxisLabelFontFace: "Arial", valAxisLabelFontFace: "Arial", valGridLine: { color: "E3E3E3", size: 0.5 }, catGridLine: { style: "none" },
  legendFontSize: 11, legendFontFace: "Arial", legendColor: INK, titleFontFace: "Arial", titleFontSize: 12, titleColor: INK,
  catAxisTitleFontSize: 11, valAxisTitleFontSize: 11, catAxisTitleColor: MUTED, valAxisTitleColor: MUTED,
  catAxisTitleFontFace: "Arial", valAxisTitleFontFace: "Arial" };

// ======================================================================
section("Einstieg");
{
  const s = pres.addSlide({ masterName: "LMU Titel", sectionTitle: sec });
  s.addText("DBSCAN auf Texten", { placeholder: "title" });
  s.addText("Wann findet dichtebasiertes Clustering die Klassen – und wann täuscht der Silhouette Score?", { placeholder: "subtitle" });
  s.addText([{ text: "Suheda Sahintürk  ·  Selvinaz Tiryaki", options: { breakLine: true } },
             { text: "Hauptseminar Klassifikation und Clustering · Stefan Langer", options: { fontSize: 13, color: MUTED } }], { placeholder: "authors" });
  s.addText([{ text: "Centrum für Informations- und Sprachverarbeitung (CIS), LMU München", options: { breakLine: true } },
             { text: "Wintersemester 2026/27 · " + DATE_LONG }], { placeholder: "info" });
}
{
  const s = content("Gliederung");
  [["1", "Motivation und Fragestellung"], ["2", "DBSCAN und OPTICS"], ["3", "Texte als Vektoren und Evaluation"], ["4", "Experimente auf den Kursdaten"], ["5", "Robustheit, Grenzen und Fazit"]].forEach(([n, t], i) => {
    const y = 1.45 + i * 1.0;
    s.addShape(pres.shapes.OVAL, { x: 1.2, y, w: 0.55, h: 0.55, fill: { color: GREEN }, line: { color: GREEN }, objectName: "Nummer " + n });
    s.addText(n, { isTextBox: true, x: 1.2, y, w: 0.55, h: 0.55, fontSize: 16, bold: true, color: WHITE, align: "center", valign: "middle", margin: 0 });
    s.addText(t, { isTextBox: true, x: 2.0, y, w: 6.5, h: 0.55, fontSize: 20, color: INK, valign: "middle", margin: 0 });
  });
}
{
  const o = V("letters", "tfidf_svd50", "author", "optics")["0.1"];
  const s = content(`Silhouette ${fmt(o.silhouette_clustered)} – ein fast perfektes Clustering?`);
  stat(s, 0.5, 1.4, 2.9, fmt(o.silhouette_clustered), "Silhouette Score\n(nur geclusterte Texte)");
  stat(s, 3.55, 1.4, 2.9, pct(o.noise_ratio), "der Texte als Rauschen\naussortiert", RED);
  stat(s, 6.6, 1.4, 2.9, fmt(o.ami_all), "AMI gegen den Autor\n(alle Texte)", RED);
  s.addText([B("Unser Befund: "), N(`OPTICS auf 10.000 Briefsegmenten (TF-IDF, 50 Dimensionen, ξ = 0,1) findet ${o.n_clusters} sehr kompakte Cluster – und ignoriert fast alle Texte.`)],
    { isTextBox: true, x: 0.8, y: 3.75, w: 8.4, h: 0.9, fontSize: 16, color: INK, valign: "top", margin: 0 });
  s.addText([N("Die DBSCAN-Gruppe im WS 2025/26 sah dasselbe auf anderen Daten (0,94 bei 97 % Rauschen) und schloss: "),
             { text: "„Metriken nicht zuverlässig“.", options: { italic: true } }, { text: " Wir haben Goldlabels – also messen wir nach.", options: { bold: true } }],
    { isTextBox: true, x: 0.8, y: 4.85, w: 8.4, h: 1.1, fontSize: 15, color: INK, valign: "top", margin: 0 });
  source(s, "Eigene Berechnung (results/summary.csv); Debebe, Freund, Straub (2025), Referat „Density Based Clustering“, Kursmaterial.");
}
{
  const s = content("Forschungsfrage und Hypothesen");
  s.addText("Unter welchen Bedingungen findet DBSCAN in Texten Cluster, die zu den Klassen passen – und wie verlässlich ist der Silhouette Score, wenn viele Texte als Rauschen gelten?",
    { isTextBox: true, x: 0.5, y: 1.05, w: 9, h: 1.0, fontSize: 17, italic: true, color: INK, valign: "middle", margin: 0 });
  [["H1 · Dimension", "Im vollen TF-IDF-Raum findet DBSCAN kaum Struktur, nach Reduktion auf 50 Dimensionen schon."],
   ["H2 · Silhouette-Falle", "Mehr Rauschen → höhere Silhouette, aber niedrigerer AMI über alle Texte."],
   ["H3 · Perspektive", "Briefe clustern eher nach Sprache als nach Autor. IMDB: ARI ≈ 0 für Sentiment."],
   ["H4 · Repräsentation", "Mehrsprachige Embeddings schlagen TF-IDF bei den Nachrichtenkategorien."]]
    .forEach(([h, b], i) => card(s, 0.5 + (i % 2) * 4.6, 2.3 + Math.floor(i / 2) * 2.15, 4.4, 1.95, h, b, { bodySize: 14 }));
}

section("Daten");
{
  const s = content("Drei Korpora, vier Perspektiven");
  const rows = [[HDR("Korpus"), HDR("Texte"), HDR("Stichprobe"), HDR("Goldlabels"), HDR("Länge (Median)")],
    ["Briefe (Segmente)", "43.958", "10.000", "Autor (7), Sprache (8)**", "53 Wörter"],
    ["Huffington Post", "199.724", "10.000", "Kategorie (34)", "10 Wörter*"],
    ["IMDB", "50.000", "10.000", "Sentiment (2)", "171 Wörter"]];
  s.addTable(rows, { x: 0.5, y: 1.15, w: 9, colW: [2.1, 1.2, 1.4, 2.4, 1.9], ...TBL, align: "left", rowH: 0.45 });
  s.addText("* nur Überschrift; wir verbinden Überschrift und Kurzbeschreibung   ** davon 6 in der Stichprobe (hu und sv fehlen)", { isTextBox: true, x: 0.5, y: 3.15, w: 9, h: 0.3, fontSize: 11, color: MUTED, margin: 0 });
  card(s, 0.5, 3.65, 4.4, 1.75, "Autor ≈ Sprache", "Woolf schreibt zu 99,96 % Englisch, Busch zu 99,9 % Deutsch, Ibsen zu 93,5 % Dänisch. Kafka, Schiller, Goethe und Busch schreiben alle Deutsch.");
  card(s, 5.1, 3.65, 4.4, 1.75, "Stark unbalanciert", "News: POLITICS 32.739 Texte, kleine Kategorien nur wenige Hundert. Briefe: Woolf 17.112 Segmente, Goethe 2.068.");
  source(s, "Kursdaten classification_data.zip; Prüfung gegen das Datenmanifest (results/validation/).");
}

section("DBSCAN und OPTICS");
{
  const s = content("Warum dichtebasiert?");
  s.addImage({ path: path.join(FIG, "kmeans_vs_dbscan.png"), x: 0.5, y: 1.05, w: 9, h: 3.55, sizing: { type: "contain", w: 9, h: 3.55 }, altText: "K-Means und DBSCAN auf zwei Halbmonden mit Rauschen" });
  card(s, 0.5, 4.85, 4.4, 1.35, "K-Means", "k vorgeben · konvexe Cluster · jeder Punkt gehört zu einem Cluster", { bodySize: 14 });
  card(s, 5.1, 4.85, 4.4, 1.35, "DBSCAN", "kein k · beliebige Formen · Rauschen · dafür zwei Parameter: ε und MinPts", { bodySize: 14 });
  source(s, "Synthetische Daten, eigene Abbildung (scripts/theory_figures.py); vgl. Ester et al. (1996).");
}
{
  const s = content("Grundbegriffe: ε, MinPts und drei Punkttypen");
  s.addImage({ path: path.join(FIG, "point_types.png"), x: 0.4, y: 1.1, w: 5.4, h: 3.6, sizing: { type: "contain", w: 5.4, h: 3.6 }, altText: "Kern-, Rand- und Rauschpunkte" });
  bullets(s, [[B("ε-Umgebung: "), N("Nε(p) = {q : dist(p, q) ≤ ε}")], [B("Kernpunkt: "), N("|Nε(p)| ≥ MinPts")],
              [B("Randpunkt: "), N("kein Kernpunkt, aber in der ε-Umgebung eines Kernpunkts")], [B("Rauschen: "), N("weder Kern- noch Randpunkt (Label −1)")]],
    { x: 6.0, y: 1.2, w: 3.6, h: 4.3, fontSize: 14 });
  s.addText("In scikit-learn zählt min_samples den Punkt selbst mit – das ist bei der Wahl von ε wichtig.", { isTextBox: true, x: 0.5, y: 5.2, w: 9, h: 0.8, fontSize: 14, italic: true, color: MUTED, margin: 0 });
  source(s, "Definitionen nach Ester et al. (1996); eigene Abbildung.");
}
{
  const s = content("Dichte-Erreichbarkeit und Algorithmus");
  bullets(s, [[B("direkt dichte-erreichbar: "), N("q ∈ Nε(p) und p ist Kernpunkt")], [B("dichte-erreichbar: "), N("Kette p = p₁, …, pₙ = q aus direkten Schritten (nicht symmetrisch)")],
              [B("dichte-verbunden: "), N("p und q sind von einem Punkt o aus dichte-erreichbar (symmetrisch)")], [B("Cluster: "), N("maximale Menge dichte-verbundener Punkte")]],
    { x: 0.5, y: 1.1, w: 9, h: 2.1, fontSize: 15 });
  ["Unbesuchten Punkt p wählen", "Ist p Kernpunkt? Sonst vorläufig Rauschen", "Alle dichte-erreichbaren Punkte zum Cluster", "Weiter, bis alle Punkte besucht sind"].forEach((t, i) => {
    const x = 0.5 + i * 2.3;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 3.3, w: 2.05, h: 1.5, rectRadius: 0.08, fill: { color: BAR }, line: { color: GREEN, width: 1 }, objectName: "Schritt " + (i + 1) });
    s.addText([{ text: String(i + 1), options: { bold: true, fontSize: 20, color: GREEN, breakLine: true } }, { text: t, options: { fontSize: 13, color: INK } }],
      { isTextBox: true, x: x + 0.1, y: 3.35, w: 1.85, h: 1.4, align: "center", valign: "middle", margin: 0 });
    if (i < 3) arrow(s, x + 2.07, 4.05, "Pfeil " + (i + 1));
  });
  s.addText("Kernpunkte und Rauschen sind eindeutig; nur Randpunkte zwischen zwei Clustern hängen von der Reihenfolge ab. Laufzeit: mit räumlichem Index in wenigen Dimensionen schnell; im schlechtesten Fall und bei Textvektoren O(n²).",
    { isTextBox: true, x: 0.5, y: 5.05, w: 9, h: 0.9, fontSize: 14, color: INK, margin: 0 });
  source(s, "Ester et al. (1996); Schubert et al. (2017).");
}
{
  const sv = ILL.tfidf_svd50, n = sv.kdist.length;
  // jeden step-ten Punkt beschriften (auf Tausend gerundete Textposition); PowerPoint gibt
  // einer Beschriftung dann die Breite von step Kategorien, sodass „2.000“ nicht umbricht
  const step = Math.round((n - 1) / 5);
  const labels = sv.kdist.map((_, i) => fmtInt(Math.round(i * 9999 / (n - 1) / 1000) * 1000));
  const s = content("ε wählen: der k-Distanz-Graph");
  s.addChart(pres.charts.LINE, [{ name: "k-Distanz (k = 10)", labels, values: sv.kdist }, { name: `Knick: ε = ${fmt(sv.knee, 3)}`, labels, values: sv.kdist.map(() => +sv.knee.toFixed(4)) }],
    { x: 0.4, y: 1.0, w: 5.9, h: 4.9, ...AX, chartColors: [INK, GREEN], lineSize: 2, lineDataSymbol: "none", catAxisLabelFrequency: step, catAxisMajorTickMark: "none", showLegend: true, legendPos: "b",
      showValAxisTitle: true, valAxisTitle: "Kosinusdistanz zum 10. Nachbarn", showCatAxisTitle: true, catAxisTitle: "Texte, sortiert",
      valAxisMinVal: 0, valAxisMaxVal: 0.5, valAxisMajorUnit: 0.1, valAxisLabelFormatCode: "0.0", objectName: "k-Distanz-Graph Briefe" });
  bullets(s, [[B("MinPts: "), N("Wir testen 5, 10, 20. Ester et al.: 4 für 2D; die Faustregel ≥ Dimension + 1 ergäbe bei 50 bzw. 768 Dim. 51 bzw. 769.")], [B("Regel 1: "), N("ε am Knick der sortierten k-Distanzen")],
              [B("Regel 2: "), N("größtes ε, bei dem kein Cluster > 50 % der Texte hat (eigene Setzung)")]], { x: 6.5, y: 1.2, w: 3.1, h: 4.6, fontSize: 14 });
  source(s, "Eigene Berechnung: 10.000 Briefsegmente, TF-IDF + SVD (50 Dim.), MinPts = 10; Ester et al. (1996); Schubert et al. (2017).");
}
{
  const sv = ILL.tfidf_svd50, labels = sv.reach.map((_, i) => String(i));
  const s = content("OPTICS: DBSCAN für alle ε gleichzeitig");
  s.addChart(pres.charts.BAR, [
    { name: "überwiegend im Cluster", labels, values: sv.reach.map((v, i) => (v !== null && sv.reach_clustered[i] >= 0.5 ? +v.toFixed(4) : 0)) },
    { name: "überwiegend Rauschen", labels, values: sv.reach.map((v, i) => (v !== null && sv.reach_clustered[i] < 0.5 ? +v.toFixed(4) : 0)) }],
    { x: 0.4, y: 1.0, w: 9.2, h: 3.3, ...AX, barDir: "col", barGrouping: "stacked", barGapWidthPct: 0, chartColors: [GREEN, GREY], catAxisHidden: true, showLegend: true, legendPos: "t",
      showValAxisTitle: true, valAxisTitle: "Erreichbarkeitsdistanz", valAxisLabelFormatCode: "0.0", objectName: "Reachability-Plot Briefe" });
  card(s, 0.5, 4.5, 2.9, 1.4, "Kerndistanz", "kleinster Radius, mit dem p ein Kernpunkt wird");
  card(s, 3.55, 4.5, 2.9, 1.4, "Erreichbarkeit", "reach(q) = max(Kerndistanz(p), dist(p, q))");
  card(s, 6.6, 4.5, 2.9, 1.4, "ξ-Extraktion", "Täler mit relativem Abfall ≥ ξ werden zu Clustern");
  source(s, "Ankerst et al. (1999); eigene Berechnung: Briefe, TF-IDF + SVD (50 Dim.), MinPts = 10, ξ = 0,05; Spitzenwerte je Abschnitt.");
}

section("Texte und Evaluation");
{
  const er = D.embedding_run;
  const embLine = er ? `768 Dimensionen, dicht · berechnet auf ${er.device === "cuda" ? "GPU" : "CPU"}` : "768 Dimensionen, dicht";
  const s = content("Texte als Vektoren");
  card(s, 0.5, 1.1, 4.4, 3.1, "TF-IDF (+ SVD)", `Uni- und Bigramme, min_df = 5, max_df = 0,5\n\nhöchstens 50.000 Merkmale (Briefe: ${fmtInt(ILL.tfidf.dims)}), dünn besetzt\n\nVariante: SVD auf 50 Dimensionen (LSA)\n\nTerme direkt interpretierbar`, { bodySize: 14 });
  card(s, 5.1, 1.1, 4.4, 3.1, "Sentence-Embeddings", `multilingual-e5-base\n\n${embLine}\n\nVariante: PCA auf 50 Dimensionen\n\nmehrsprachig: de, en, da im selben Raum`, { bodySize: 14 });
  s.addText([B("Distanz: "), N("Kosinus, d(a, b) = 1 − cos(a, b). Dieselben Distanzen für DBSCAN, HDBSCAN, OPTICS und Silhouette.")],
    { isTextBox: true, x: 0.5, y: 4.5, w: 9, h: 0.6, fontSize: 15, color: INK, margin: 0 });
  source(s, "Deerwester et al. (1990); Reimers & Gurevych (2019); Wang et al. (2024); Enevoldsen et al. (2025).");
}
{
  const t = ILL.tfidf, v = ILL.tfidf_svd50, e = ILL.emb;
  const mids = D.illustrations.hist_bins.slice(0, -1).map((b, i) => ((b + D.illustrations.hist_bins[i + 1]) / 2).toFixed(2).replace(".", ","));
  const series = [{ name: "TF-IDF, voll", labels: mids, values: t.hist }, { name: "TF-IDF + SVD 50", labels: mids, values: v.hist }];
  if (e) series.push({ name: "e5-Embeddings", labels: mids, values: e.hist });
  const s = content("Fluch der Dimension: alle Texte sind gleich weit weg");
  s.addChart(pres.charts.BAR, series, { x: 0.4, y: 1.0, w: 6.0, h: 5.0, ...AX, barDir: "col", barGrouping: "clustered", barGapWidthPct: 20, chartColors: [GREY, GREEN, "4A6FA5"],
    showLegend: true, legendPos: "t", catAxisLabelFrequency: 4, showValAxisTitle: true, valAxisTitle: "Anteil der Textpaare", valAxisLabelFormatCode: "0%",
    showCatAxisTitle: true, catAxisTitle: "Kosinusdistanz", objectName: "Distanzverteilung Briefe" });
  stat(s, 6.6, 1.2, 3.0, fmt(t.std, 3), "Streuung der Distanzen\nTF-IDF, voller Raum", MUTED);
  stat(s, 6.6, 2.85, 3.0, fmt(v.std, 2), "Streuung nach SVD\n(50 Dimensionen)");
  if (e) stat(s, 6.6, 4.5, 3.0, fmt(e.std, 3), `Streuung bei den e5-Embeddings\nrelativ ${fmt(e.std / e.mean)} (TF-IDF: ${fmt(t.std / t.mean)})`, "4A6FA5");
  source(s, "Eigene Berechnung: 200.000 zufällige Paare aus 10.000 Briefsegmenten; vgl. Beyer et al. (1999).");
}
{
  const s = content("Evaluation, wenn es Rauschen gibt");
  card(s, 0.5, 1.1, 4.4, 2.0, "Intern (ohne Labels)", "s(i) = (b(i) − a(i)) / max(a(i), b(i))\na = mittlere Distanz im eigenen Cluster\nb = zum nächsten fremden Cluster", { bodySize: 14 });
  card(s, 5.1, 1.1, 4.4, 2.0, "Extern (mit Goldlabels)", "ARI, AMI: zufallskorrigiert, 0 ≈ Zufall\nHomogeneity, Completeness, V-Measure\nKontingenztabelle Cluster × Klasse", { bodySize: 14 });
  card(s, 0.5, 3.4, 9.0, 1.75, "Rauschen (Label −1) – zwei Sichten", "Alle Texte: Rauschen zählt als eigene Gruppe.\nNur geclusterte Texte: Rauschen fällt weg, dazu die Abdeckung in %.\nDie Silhouette ist für Rauschen nicht definiert – lässt man es weg, kann der Wert stark steigen.", { bodySize: 14, fill: PALE });
  s.addText("Zusätzlich im Format der Seminaranforderung: Klassifikationsbericht und Konfusionsmatrizen nach Mehrheitszuordnung (Anhang A1, A2).",
    { isTextBox: true, x: 0.5, y: 5.4, w: 9, h: 0.6, fontSize: 13, italic: true, color: MUTED, margin: 0 });
  source(s, "Rousseeuw (1987); Hubert & Arabie (1985); Vinh et al. (2010); Rosenberg & Hirschberg (2007).");
}
{
  const s = content("Versuchsaufbau");
  [["Korpus", "Briefe · News · IMDB\nje 10.000 Texte\nSeed 42"], ["Repräsentation", "TF-IDF, TF-IDF + SVD\ne5, e5 + PCA"],
   ["Verfahren", "DBSCAN (2 ε-Regeln)\nOPTICS (3 ξ-Werte)\nHDBSCAN · K-Means"], ["Evaluation", "Silhouette\nARI, AMI, V-Measure\nRauschen, Stabilität"]]
    .forEach(([h, b], i) => { const x = 0.5 + i * 2.3; card(s, x, 1.3, 2.05, 2.6, h, b, { bodySize: 13 }); if (i < 3) arrow(s, x + 2.07, 2.6, "Pfeil Aufbau " + (i + 1)); });
  bullets(s, [[B("Labels nur zur Evaluation: "), N("ε und MinPts werden ohne Goldlabels gewählt.")],
              [B("ε-Sweep: "), N("30 Werte zwischen 5. und 95. Perzentil der k-Distanzen – diagnostisch.")],
              [B("Reproduzierbar: "), N("Stichproben, Parameter, Versionen und alle Ergebnisse im Repository.")]], { x: 0.5, y: 4.2, w: 9, h: 2.3, fontSize: 15 });
  source(s, "Code und Ergebnisse: github.com/tiryakiselvi/dbscan-textclustering");
}

// ======================================================================
section("Ergebnisse");
function sweepChart(s, sw, x, w, title, labKey, yTitle) {
  const labels = sw.eps.map((e) => e.toFixed(2).replace(".", ","));
  s.addChart(pres.charts.LINE, [{ name: "Rauschanteil", labels, values: sw.noise_ratio },
    { name: "AMI gegen " + ({ lang: "Sprache", author: "Autor", category: "Kategorie", sentiment: "Sentiment" }[labKey]) + " (alle Texte)", labels, values: sw["ami_all__" + labKey] }],
    { x, y: 1.0, w, h: 4.0, ...AX, chartColors: [GREY, GREEN], lineSize: 2, lineDataSymbol: "none", showLegend: true, legendPos: "b",
      showTitle: true, title, valAxisMinVal: 0, valAxisMaxVal: 1, valAxisLabelFormatCode: "0.0", catAxisLabelFrequency: 6, showCatAxisTitle: true, catAxisTitle: "ε", objectName: "Sweep " + title });
}
{
  const fullK = (c) => V(c, "tfidf", MAIN[c], "knee"), svdP = (c) => pref(c, "tfidf_svd50", MAIN[c]);
  const s = content("H1: Ohne Reduktion findet DBSCAN kaum Struktur");
  sweepChart(s, R_("letters", "tfidf").sweep, 0.3, 4.75, "Briefe, voller TF-IDF-Raum", "lang");
  sweepChart(s, R_("letters", "tfidf_svd50").sweep, 5.0, 4.75, "Briefe, TF-IDF + SVD 50", "lang");
  const rows = [[HDR("Korpus"), HDR("voll, Knick-ε"), HDR("SVD 50, bevorzugte Regel"), HDR("Ergebnis")]];
  ["letters", "news", "imdb"].forEach((c) => {
    const a = fullK(c), b = svdP(c);
    const ok = b.n_clusters >= 2 && b.ami_all > a.ami_all + 0.1;
    rows.push([CNAME[c], `${a.n_clusters} Cluster · AMI ${fmt(a.ami_all)}`, `${b.n_clusters} Cluster · AMI ${fmt(b.ami_all)}`, { text: ok ? "gestützt" : "nicht gestützt", options: { bold: true, color: ok ? GREEN : RED } }]);
  });
  s.addTable(rows, { x: 0.5, y: 5.15, w: 9, colW: [1.8, 2.7, 2.8, 1.7], ...TBL, fontSize: 12, rowH: 0.3 });
  source(s, "Eigene Berechnung; AMI gegen das Hauptlabel (Autor, Kategorie, Sentiment), MinPts = 10, 30 ε-Werte (results/sweeps/).");
}
{
  const sw = R_("letters", "tfidf_svd50").sweep, labels = sw.eps.map((e) => e.toFixed(2).replace(".", ","));
  const rowsH2 = [];
  ["letters", "news", "imdb"].forEach((c) => ["tfidf_svd50", "emb_pca50"].forEach((rep) => { const r = R_(c, rep); if (r && r.spearman && r.spearman.n >= 4) rowsH2.push([c, rep, r.spearman]); }));
  const posSil = rowsH2.filter(([, , sp]) => sp.noise_silhouette > 0).length;
  const negAmi = rowsH2.filter(([c, , sp]) => sp[`noise_ami_${MAIN[c]}`] < 0).length;
  const sp = R_("letters", "tfidf_svd50").spearman;
  const s = content("H2: Die Silhouette belohnt das Wegwerfen von Texten");
  s.addChart(pres.charts.LINE, [{ name: "Rauschanteil", labels, values: sw.noise_ratio }, { name: "Silhouette (nur Clusterpunkte)", labels, values: sw.silhouette_clustered.map((v) => (v === null ? 0 : v)) },
    { name: "AMI gegen Autor (alle Texte)", labels, values: sw.ami_all__author }],
    { x: 0.3, y: 1.0, w: 5.5, h: 5.0, ...AX, chartColors: [GREY, RED, GREEN], lineSize: 2, lineDataSymbol: "none", showLegend: true, legendPos: "b", valAxisMinVal: 0, valAxisMaxVal: 1,
      valAxisLabelFormatCode: "0.0", catAxisLabelFrequency: 6, showCatAxisTitle: true, catAxisTitle: "ε", showTitle: true, title: "DBSCAN, Briefe, TF-IDF + SVD 50", objectName: "Silhouette vs AMI" });
  const REPN = { tfidf_svd50: "SVD", emb_pca50: "e5+PCA" };
  const rows = [[HDR("Korpus"), HDR("Raum"), HDR("ρ Silh."), HDR("ρ AMI")]];
  rowsH2.forEach(([c, rep, p]) => rows.push([CNAME[c], REPN[rep], { text: fmt(p.noise_silhouette), options: { color: p.noise_silhouette > 0 ? RED : INK, bold: true } }, fmt(p[`noise_ami_${MAIN[c]}`])]));
  s.addText("Spearman ρ mit dem Rauschanteil über den ε-Sweep", { isTextBox: true, x: 6.0, y: 1.0, w: 3.6, h: 0.3, fontSize: 11, bold: true, color: INK, margin: 0 });
  s.addTable(rows, { x: 6.0, y: 1.35, w: 3.6, colW: [1.25, 0.85, 0.75, 0.75], ...TBL, fontSize: 11, rowH: 0.3 });
  const h2 = posSil === rowsH2.length && negAmi === rowsH2.length ? "H2 gestützt." : posSil > rowsH2.length / 2 ? "H2 teilweise gestützt: Die Silhouette belohnt Rauschen, ob die Cluster stimmen oder nicht." : "H2 nicht gestützt.";
  const yRes = 1.45 + 0.3 * (rows.length) + 0.1;
  s.addText(`Silhouette steigt mit dem Rauschen in ${posSil} von ${rowsH2.length} Fällen, der AMI sinkt nur in ${negAmi} von ${rowsH2.length}. ${h2}`, { isTextBox: true, x: 6.0, y: yRes, w: 3.6, h: 1.3, fontSize: 13, bold: true, color: GREEN, valign: "top", margin: 0 });
  // Silhouette der Goldklassen als Maßstab (results/gold_silhouette.csv)
  const gold = (c, rep, lab) => (D.gold_silhouette || []).find((g) => g.corpus === c && g.representation === rep && g.label === lab);
  const gs = ["letters", "news", "imdb"].map((c) => [c, gold(c, "tfidf_svd50", MAIN[c])]).filter(([, g]) => g);
  if (gs.length) {
    const o = V("letters", "tfidf_svd50", "author", "optics")["0.1"];
    s.addText([B("Maßstab – Silhouette der Goldklassen "), N("(SVD 50, alle Texte): " + gs.map(([c, g]) => `${CNAME[c]} ${fmt(g.silhouette_gold)}`).join(" · ")
      + `. OPTICS erreicht ${fmt(o.silhouette_clustered)} bei ${pct(o.noise_ratio, 0)} Rauschen.`)],
      { isTextBox: true, x: 6.0, y: yRes + 1.35, w: 3.6, h: 1.3, fontSize: 11, color: INK, valign: "top", margin: 0 });
  }
  source(s, "Eigene Berechnung; nur ε-Werte mit mindestens zwei Clustern; AMI gegen das Hauptlabel.");
}
{
  const ct = D.contingency["tfidf_svd50_knee_author"], a = V("letters", "tfidf_svd50", "author", "knee"), l = V("letters", "tfidf_svd50", "lang", "knee");
  const ea = EMB ? pref("letters", "emb_pca50", "author") : null, el = EMB ? pref("letters", "emb_pca50", "lang") : null;
  const s = content("H3: Bei den Briefen schlägt die Sprache den Autor");
  const short = { "Franz Kafka": "Kafka", "Friedrich Schiller": "Schiller", "Henrik Ibsen": "Ibsen", "James Joyce": "Joyce", "Johann Wolfgang von Goethe": "Goethe", "Virginia Woolf": "Woolf", "Wilhelm Busch": "Busch" };
  const max = Math.max(...ct.values.flat());
  const shade = (v) => (v === 0 ? WHITE : v / max > 0.5 ? "7FB892" : v / max > 0.15 ? "B9D9C3" : PALE);
  const rows = [[HDR("Cluster"), ...ct.columns.map((c) => HDR(short[c] || c))]];
  ct.index.forEach((r, i) => rows.push([{ text: r === "Rauschen" ? "Rauschen" : "Cluster " + r, options: { bold: true } }, ...ct.values[i].map((v) => ({ text: v.toLocaleString("de-DE"), options: { fill: { color: shade(v) } } }))]));
  s.addTable(rows, { x: 0.5, y: 1.15, w: 9, colW: [1.4, 1.05, 1.1, 1.1, 1.05, 1.1, 1.1, 1.1], ...TBL, rowH: 0.42 });
  stat(s, 0.5, 3.2, 2.9, fmt(l.ami_all), "AMI gegen Sprache\n(TF-IDF + SVD)");
  stat(s, 3.55, 3.2, 2.9, fmt(a.ami_all), "AMI gegen Autor\n(TF-IDF + SVD)", MUTED);
  stat(s, 6.6, 3.2, 2.9, pct(l.noise_ratio), "Rauschen");
  s.addText(ea ? [B("Mit e5-Embeddings: "), N(`AMI Sprache ${fmt(el.ami_all)}, AMI Autor ${fmt(ea.ami_all)} (${prefName("letters", "emb_pca50", "author")}, ${ea.n_clusters} Cluster, ${pct(ea.noise_ratio)} Rauschen).`)]
                : [N("Deutsch und Dänisch landen im selben Cluster: Funktionswörter prägen TF-IDF ohne Stoppwortfilter.")],
    { isTextBox: true, x: 0.5, y: 4.95, w: 9, h: 1.2, fontSize: 15, color: INK, valign: "top", margin: 0 });
  source(s, `Eigene Berechnung: DBSCAN, Knick-ε = ${fmt(a.param_eps, 3)}, MinPts = 10.`);
}
{
  const s = content("H4: Embeddings helfen K-Means, nicht DBSCAN");
  const rows = [[HDR("Korpus · Label"), HDR("DBSCAN\nTF-IDF+SVD"), HDR("DBSCAN\ne5+PCA"), HDR("K-Means\nTF-IDF+SVD"), HDR("K-Means\ne5+PCA")]];
  const verdict = [];
  ["letters", "news", "imdb"].forEach((c) => {
    const lab = MAIN[c], a = pref(c, "tfidf_svd50", lab), b = has(c, "emb_pca50") ? pref(c, "emb_pca50", lab) : null;
    const ka = V(c, "tfidf_svd50", lab, "kmeans"), kb = has(c, "emb_pca50") ? V(c, "emb_pca50", lab, "kmeans") : null;
    const metric = c === "imdb" ? "ari_all" : "ami_all", kmetric = c === "imdb" ? "ari_all_mean" : "ami_all_mean";
    const better = (x, y) => (isNum(x) && isNum(y) ? (y > x + 0.05 ? GREEN : y < x - 0.05 ? RED : INK) : INK);
    rows.push([`${CNAME[c]} · ${c === "imdb" ? "ARI" : "AMI"}`, `${fmt(a[metric])} (${a.n_clusters} Cl.)`,
      { text: b ? `${fmt(b[metric])} (${b.n_clusters} Cl.)` : "–", options: { bold: true, color: b ? better(a[metric], b[metric]) : INK } },
      fmt(ka[kmetric]), { text: kb ? fmt(kb[kmetric]) : "–", options: { bold: true, color: kb ? better(ka[kmetric], kb[kmetric]) : INK } }]);
    if (b) verdict.push([c, a[metric], b[metric], ka[kmetric], kb[kmetric]]);
  });
  s.addTable(rows, { x: 0.5, y: 1.2, w: 9, colW: [2.4, 1.65, 1.65, 1.65, 1.65], ...TBL, fontSize: 13, rowH: 0.5 });
  const news = verdict.find((v) => v[0] === "news");
  let msg = "Embeddings werden nach dem Lauf eingesetzt.";
  if (news) {
    const dbBetter = news[2] > news[1] + 0.05, kmBetter = news[4] > news[3] + 0.05;
    msg = dbBetter ? `Bei den Nachrichten steigt der AMI mit DBSCAN von ${fmt(news[1])} auf ${fmt(news[2])} – H4 wird gestützt.`
      : kmBetter ? `Mit K-Means steigt der AMI bei den Nachrichten von ${fmt(news[3])} auf ${fmt(news[4])}, mit DBSCAN kaum (${fmt(news[1])} → ${fmt(news[2])}): Die Embeddings enthalten die Themen, aber nicht als dichte, getrennte Regionen. H4 nur für K-Means gestützt.`
      : `Auch mit Embeddings bleibt der AMI bei den Nachrichten niedrig (${fmt(news[1])} → ${fmt(news[2])}) – H4 wird nicht gestützt.`;
  }
  const im = verdict.find((v) => v[0] === "imdb");
  if (im && im[4] > im[3] + 0.05) msg += ` IMDB zeigt dasselbe Muster: K-Means trennt das Sentiment mit e5 (ARI ${fmt(im[3])} → ${fmt(im[4])}), DBSCAN nicht (${fmt(im[1])} → ${fmt(im[2])}).`;
  s.addText([B("Ergebnis: "), N(msg)], { isTextBox: true, x: 0.5, y: 3.55, w: 9, h: 1.2, fontSize: 15, color: INK, valign: "top", margin: 0 });
  const missing = ["letters", "news", "imdb"].filter((c) => !verdict.find((v) => v[0] === c)).map((c) => CNAME[c]);
  s.addText("Grün = deutlich besser als TF-IDF (mehr als +0,05), rot = deutlich schlechter. DBSCAN mit labelfreier ε-Regel; K-Means mit Oracle-k, Mittel über 5 Seeds. IMDB: ARI gegen Sentiment."
    + (missing.length ? ` – = Embeddings für ${missing.join(", ")} nicht berechnet.` : ""),
    { isTextBox: true, x: 0.5, y: 4.85, w: 9, h: 0.7, fontSize: 12, color: MUTED, margin: 0 });
  const er = D.embedding_run;
  if (er) s.addText(`Embeddings: ${er.model}, ${er.device === "cuda" ? "GPU" : "CPU"}, max. 512 Token; abgeschnitten: Briefe ${fmtInt(er.corpora.letters?.truncated ?? 0)}, News ${fmtInt(er.corpora.news?.truncated ?? 0)}, IMDB ${er.corpora.imdb ? fmtInt(er.corpora.imdb.truncated) : "–"} von je 10.000 Texten.`,
    { isTextBox: true, x: 0.5, y: 5.6, w: 9, h: 0.6, fontSize: 12, color: MUTED, margin: 0 });
  source(s, "Eigene Berechnung; Wang et al. (2024).");
}
{
  const t = D.terms;
  const pick = (stem, n) => { const o = t[stem]; if (!o) return []; return Object.entries(o).sort((x, y) => y[1].size - x[1].size).slice(0, n); };
  const s = content("Was die Cluster stattdessen finden");
  const blocks = [["imdb", "IMDB · Sentiment"], ["news", "Huffington Post · Kategorie"]];
  blocks.forEach(([c, head], i) => {
    const rule = V(c, "tfidf_svd50", MAIN[c], "nogiant") ? "nogiant" : "knee";
    const clusters = pick(`${c}_tfidf_svd50_dbscan-${rule}`, 4);
    const lines = clusters.map(([id, o]) => `Cluster ${id} (${o.size} Texte): ${o.terms.slice(0, 6).join(", ")}`).join("\n\n");
    const p = pref(c, "tfidf_svd50", MAIN[c]);
    card(s, 0.5 + i * 4.6, 1.1, 4.4, 4.2, head, `${lines}\n\nAMI ${fmt(p.ami_all)} · ARI ${fmt(p.ari_all)} · Rauschen ${pct(p.noise_ratio, 0)}`, { bodySize: 12 });
  });
  const dbI = Math.max(...["tfidf", "tfidf_svd50", "emb", "emb_pca50"].filter((r) => has("imdb", r)).map((r) => pref("imdb", r, "sentiment").ari_all));
  const kmIe = has("imdb", "emb_pca50") ? V("imdb", "emb_pca50", "sentiment", "kmeans").ari_all_mean : null;
  s.addText(`IMDB: DBSCAN erreicht in keiner Repräsentation mehr als ARI ${fmt(dbI)} – Sentiment bildet keine dichten Regionen.`
    + (isNum(kmIe) && kmIe > 0.3 ? ` K-Means (k = 2) auf e5 trennt es dagegen (ARI ${fmt(kmIe)}).` : ""), { isTextBox: true, x: 0.5, y: 5.4, w: 9, h: 0.75, fontSize: 14, bold: true, color: GREEN, margin: 0 });
  source(s, "Eigene Berechnung: DBSCAN auf TF-IDF + SVD 50, Terme nach mittlerem TF-IDF-Gewicht im Cluster (results/terms/).");
}

section("Robustheit und Fazit");
{
  const s = content("Robustheit: Stichprobe, Seeds und HDBSCAN");
  const rows = [[HDR("Korpus · Raum"), HDR("DBSCAN-Stabilität\nARI (5 × 80 %)"), HDR("K-Means AMI\nMittel ± Std."), HDR("HDBSCAN\nCluster · Rauschen · AMI")]];
  ["letters", "news", "imdb"].forEach((c) => ["tfidf_svd50", "emb_pca50"].forEach((rep) => {
    const r = R_(c, rep); if (!r) return;
    const st = r.stability, km = r[MAIN[c]].kmeans, h = r[MAIN[c]].hdbscan;
    rows.push([`${CNAME[c]} · ${rep === "tfidf_svd50" ? "SVD" : "e5+PCA"}`, st ? `${fmt(st.ari_mean)} ± ${fmt(st.ari_sd)}` : "–",
      km ? `${fmt(km.ami_all_mean)} ± ${fmt(km.ami_all_sd)}` : "–", h ? `${h.n_clusters} · ${pct(h.noise_ratio, 0)} · ${fmt(h.ami_all)}` : "–"]);
  }));
  s.addTable(rows, { x: 0.5, y: 1.15, w: 9, colW: [2.4, 2.1, 2.0, 2.5], ...TBL, fontSize: 12, rowH: 0.42 });
  s.addText("Hohe ARI-Werte bei der Stabilität heißen: Dieselben Texte landen auch auf einer anderen Stichprobe in denselben Clustern. Stabil heißt aber nicht richtig: Bei IMDB ist DBSCAN stabil und trifft das Sentiment trotzdem nicht. HDBSCAN braucht kein ε, findet aber auf Texten ebenfalls viel Rauschen.",
    { isTextBox: true, x: 0.5, y: 1.25 + 0.42 * rows.length + 0.2, w: 9, h: 1.0, fontSize: 14, color: INK, margin: 0 });
  source(s, "Eigene Berechnung (results/stability/, results/summary.csv); Campello et al. (2013); McInnes et al. (2017).");
}
{
  const s = content("Grenzen");
  [["Stichprobe", "10.000 Texte je Korpus; Distanzmatrix wächst quadratisch"], ["ε-Regeln", "Knick und 50-%-Regel sind Heuristiken; die 50-%-Grenze ist unsere Setzung"],
   ["Oracle-k", "K-Means bekommt k aus den Labels – nur Vergleichsbasis"], ["Repräsentation", "TF-IDF ohne Stoppwortfilter; e5 schneidet lange Texte bei 512 Token ab" + (D.embedding_run && D.embedding_run.corpora.imdb ? ` (IMDB: ${pct(D.embedding_run.corpora.imdb.truncated / D.embedding_run.corpora.imdb.shape[0], 0)})` : "")],
   ["Ungleichgewicht", "große Klassen dominieren ARI und Accuracy; deshalb AMI und Kontingenz"], ["Interne Maße", "Silhouette bevorzugt kompakte Cluster; DBCV (Moulavi et al. 2014) als Ausblick"]]
    .forEach(([h, b], i) => card(s, 0.5 + (i % 2) * 4.6, 1.1 + Math.floor(i / 2) * 1.85, 4.4, 1.65, h, b, { bodySize: 13 }));
}
{
  const o = V("letters", "tfidf_svd50", "author", "optics")["0.1"];
  const s = content("Fazit");
  const kmN = has("news", "emb_pca50") ? [V("news", "tfidf_svd50", "category", "kmeans").ami_all_mean, V("news", "emb_pca50", "category", "kmeans").ami_all_mean] : null;
  const kmI = has("imdb", "emb_pca50") ? [V("imdb", "tfidf_svd50", "sentiment", "kmeans").ari_all_mean, V("imdb", "emb_pca50", "sentiment", "kmeans").ari_all_mean] : null;
  const f1 = "Im vollen TF-IDF-Raum sind alle Texte fast gleich weit entfernt. Reduktion hilft bei den Briefen."
    + (kmN && kmI ? ` e5-Embeddings enthalten Thema und Sentiment (K-Means: AMI ${fmt(kmN[0])} → ${fmt(kmN[1])}, ARI ${fmt(kmI[0])} → ${fmt(kmI[1])}), aber nicht als dichte Regionen.`
      : kmN ? ` Bei den Nachrichten trennen e5-Embeddings die Themen besser (K-Means: AMI ${fmt(kmN[0])} → ${fmt(kmN[1])}), aber nicht als dichte Regionen.` : " Bei den Nachrichten hilft sie kaum.");
  [["1", "Ohne passende Repräsentation keine Dichte", f1],
   ["2", "Silhouette nie allein berichten", `Silhouette ${fmt(o.silhouette_clustered)} bei ${pct(o.noise_ratio, 0)} Rauschen: Immer Rauschanteil, Abdeckung und ARI/AMI dazu.`],
   ["3", "DBSCAN findet die gröbste Dichtestruktur", "Bei den Briefen ist das die Sprache, nicht der Autor; bei IMDB nicht das Sentiment, obwohl es in den Embeddings steckt."]]
    .forEach(([n, h, b], i) => {
      const y = 1.15 + i * 1.8;
      s.addShape(pres.shapes.OVAL, { x: 0.5, y: y + 0.15, w: 0.75, h: 0.75, fill: { color: GREEN }, line: { color: GREEN }, objectName: "Fazit " + n });
      s.addText(n, { isTextBox: true, x: 0.5, y: y + 0.15, w: 0.75, h: 0.75, fontSize: 22, bold: true, color: WHITE, align: "center", valign: "middle", margin: 0 });
      s.addText([{ text: h, options: { bold: true, fontSize: 18, color: GREEN, breakLine: true } }, { text: b, options: { fontSize: 15, color: INK } }], { isTextBox: true, x: 1.5, y, w: 8.0, h: 1.55, valign: "middle", margin: 0 });
    });
}
{
  const s = content("Literatur");
  const refs = [
    "Ankerst, Breunig, Kriegel, Sander (1999). OPTICS: Ordering Points To Identify the Clustering Structure. Proc. ACM SIGMOD, 49–60.",
    "Beyer, Goldstein, Ramakrishnan, Shaft (1999). When Is “Nearest Neighbor” Meaningful? ICDT, LNCS 1540, 217–235.",
    "Campello, Moulavi, Sander (2013). Density-Based Clustering Based on Hierarchical Density Estimates. PAKDD, LNCS 7819, 160–172.",
    "Debebe, Freund, Straub (2025). Density Based Clustering: DBSCAN and OPTICS. Referat, Hauptseminar Klassifikation und Clustering, LMU.",
    "Ester, Kriegel, Sander, Xu (1996). A Density-Based Algorithm for Discovering Clusters in Large Spatial Databases with Noise. KDD-96, 226–231.",
    "Hubert, Arabie (1985). Comparing Partitions. Journal of Classification 2(1), 193–218.",
    "Moulavi, Jaskowiak, Campello, Zimek, Sander (2014). Density-Based Clustering Validation. SIAM SDM, 839–847.",
    "Rousseeuw (1987). Silhouettes. J. Computational and Applied Mathematics 20, 53–65.",
    "Schubert, Sander, Ester, Kriegel, Xu (2017). DBSCAN Revisited, Revisited. ACM TODS 42(3), 19.",
    "Vinh, Epps, Bailey (2010). Information Theoretic Measures for Clusterings Comparison. JMLR 11, 2837–2854.",
    "Wang, Yang, Huang, Yang, Majumder, Wei (2024). Multilingual E5 Text Embeddings: A Technical Report. arXiv:2402.05672.",
    "Weitere Quellen (LSA, Sentence-BERT, MMTEB, V-Measure, scikit-learn): docs/literatur.bib im Repository.",
  ];
  s.addText(refs.map((r, i) => ({ text: r, options: { breakLine: i < refs.length - 1, paraSpaceAfter: 5 } })), { isTextBox: true, x: 0.5, y: 1.0, w: 9, h: 6.0, fontSize: 10.5, color: INK, valign: "top", margin: 0 });
}
{
  const s = pres.addSlide({ masterName: "LMU Abschluss", sectionTitle: sec });
  s.addText("Vielen Dank für Ihre Aufmerksamkeit!", { placeholder: "title" });
  s.addText("Fragen und Diskussion", { placeholder: "body" });
}

// ======================================================================
section("Anhang");
{
  const rep = D.reports["letters_tfidf_svd50_dbscan-knee_lang"];
  const s = content("A1 · Klassifikationsbericht",
    "SUHEDA, nur bei Rückfragen oder wenn in der Diskussion Zeit bleibt. Jeder Cluster wird seiner häufigsten Klasse zugeordnet, Rauschen zählt als Fehler. Dänisch hat Recall 0, weil es im deutschen Cluster aufgeht.");
  const rows = [[HDR("Sprache"), HDR("Precision"), HDR("Recall"), HDR("F1"), HDR("Support")]];
  rep.rows.forEach((r) => rows.push([r.class, fmt(r.precision, 3), fmt(r.recall, 3), fmt(r.f1, 3), fmtInt(r.support)]));
  const AVG = { fill: { color: PALE }, bold: true };
  (rep.averages || []).forEach((r) => rows.push([{ text: r.class, options: AVG }, ...[r.precision, r.recall, r.f1].map((v) => ({ text: fmt(v, 3), options: AVG })), { text: fmtInt(r.support), options: AVG }]));
  s.addTable(rows, { x: 1.5, y: 1.1, w: 7, colW: [2, 1.25, 1.25, 1.25, 1.25], ...TBL, rowH: 0.38 });
  s.addText(`Briefe, DBSCAN (Knick-ε) auf TF-IDF + SVD 50, Goldlabel Sprache. Accuracy über alle 10.000 Texte: ${fmt(rep.accuracy, 3)}. „micro avg“ statt „accuracy“, weil RAUSCHEN keine Goldklasse ist: Rauschpunkte senken den Recall, aber nicht die Precision. Alle Berichte und Konfusionsmatrizen: results/reports/.`,
    { isTextBox: true, x: 0.5, y: 1.2 + 0.38 * rows.length + 0.15, w: 9, h: 1.0, fontSize: 12, color: INK, margin: 0 });
  source(s, "Eigene Berechnung; Format nach Langer (2025), Folien „Evaluierung“.");
}
{
  // eine Konfusionsmatrix je Korpus (Mehrheitszuordnung), dazu Accuracy und Makro-F1
  const s = content("A2 · Konfusionsmatrizen je Korpus",
    "Nur bei Rückfragen. DBSCAN mit der bevorzugten labelfreien Regel auf TF-IDF + SVD 50, Hauptlabel. Jeder Cluster bekommt seine häufigste Klasse, RAUSCHEN zählt als Fehler.");
  const short = { "Franz Kafka": "Kafka", "Friedrich Schiller": "Schiller", "Henrik Ibsen": "Ibsen", "James Joyce": "Joyce", "Johann Wolfgang von Goethe": "Goethe", "Virginia Woolf": "Woolf", "Wilhelm Busch": "Busch",
    negative: "negativ", positive: "positiv", RAUSCHEN: "Rauschen" };
  const nm = (x) => short[x] || x;
  const LNAME = { author: "Autor", category: "Kategorie", sentiment: "Sentiment" };
  function confTable(c, x, y, w, firstW, fontSize) {
    const cf = D.confusion[c]; if (!cf) return;
    const rep = D.reports[cf.stem];
    // Spalten: vorhergesagte Klassen, Rauschen zuletzt; bei vielen Goldklassen nur die vorhergesagten als eigene Zeile
    const cols = cf.columns.filter((k) => k !== "RAUSCHEN").concat(cf.columns.includes("RAUSCHEN") ? ["RAUSCHEN"] : []);
    const ci = cols.map((k) => cf.columns.indexOf(k));
    let idx = cf.index.map((_, i) => i), rest = null;
    if (cf.index.length > 10) {
      idx = idx.filter((i) => cols.includes(cf.index[i]));
      const others = cf.index.map((_, i) => i).filter((i) => !idx.includes(i));
      rest = { name: `übrige ${others.length} Klassen`, values: ci.map((j) => others.reduce((a, i) => a + cf.values[i][j], 0)) };
    }
    const diag = (g, k) => g === k;
    const cell = (v, hit) => ({ text: fmtInt(v), options: hit && v > 0 ? { fill: { color: "B9D9C3" }, bold: true } : {} });
    const rows = [[HDR("Gold \\ vorh."), ...cols.map((k) => HDR(nm(k)))]];
    idx.forEach((i) => rows.push([{ text: nm(cf.index[i]), options: { bold: true, align: "left" } }, ...ci.map((j, n) => cell(cf.values[i][j], diag(cf.index[i], cols[n])))]));
    if (rest) rows.push([{ text: rest.name, options: { italic: true, align: "left" } }, ...rest.values.map((v) => cell(v, false))]);
    s.addText([B(`${CNAME[c]} · ${LNAME[cf.label]}`), N(`  Accuracy ${fmt(rep.accuracy, 3)} · Makro-F1 ${fmt(rep.macro_f1, 3)}${cf.rule === "nogiant" ? "" : " · Knick-ε"}`)],
      { isTextBox: true, x, y, w, h: 0.3, fontSize: 11, color: INK, margin: 0 });
    const cw = (w - firstW) / cols.length;
    s.addTable(rows, { x, y: y + 0.32, w, colW: [firstW, ...cols.map(() => cw)], ...TBL, fontSize, rowH: 0.22, margin: 0.02 });
  }
  confTable("letters", 0.4, 0.95, 4.9, 1.45, 9);
  confTable("imdb", 5.55, 0.95, 4.05, 1.25, 9);
  confTable("news", 0.4, 3.45, 9.2, 1.85, 8);
  s.addText("Grün = Diagonale (richtig zugeordnet). Makro-F1 = ungewichtetes Mittel über alle Goldklassen; Klassen ohne eigenen Cluster haben F1 0.",
    { isTextBox: true, x: 5.55, y: 2.15, w: 4.05, h: 0.9, fontSize: 10, color: MUTED, margin: 0, valign: "top" });
  source(s, "Eigene Berechnung (results/reports/); DBSCAN auf TF-IDF + SVD 50, Regel ≤ 50 %, MinPts = 10; Mehrheitszuordnung, Format nach Langer (2025).");
}
{
  const s = content("A3 · Parameter und Laufzeit",
    "Nur bei Rückfragen zu Parametern oder Laufzeit zeigen (Selvi).");
  const env = D.environment || {};
  const sumT = (c, rep, m) => D.runtime.filter((r) => r.corpus === c && r.representation === rep && r.method === m).reduce((a, r) => a + r.runtime_s, 0);
  const rows = [[HDR("Korpus"), HDR("Raum"), HDR("DBSCAN s"), HDR("OPTICS s"), HDR("HDBSCAN s")]];
  ["letters", "news", "imdb"].forEach((c) => ["tfidf", "tfidf_svd50", "emb", "emb_pca50"].forEach((rep) => {
    if (!has(c, rep)) return;
    rows.push([CNAME[c], { tfidf: "TF-IDF", tfidf_svd50: "SVD 50", emb: "e5", emb_pca50: "e5+PCA" }[rep], fmt(sumT(c, rep, "dbscan"), 0), fmt(sumT(c, rep, "optics"), 0), fmt(sumT(c, rep, "hdbscan"), 0)]);
  }));
  s.addTable(rows, { x: 0.5, y: 1.1, w: 5.6, colW: [1.5, 1.1, 1.0, 1.0, 1.0], ...TBL, fontSize: 10.5, rowH: 0.3 });
  card(s, 6.35, 1.1, 3.15, 4.9, "Einstellungen", `DBSCAN: MinPts 5/10/20; ε per Knick oder Regel ≤ 50 %\nOPTICS: MinPts 10; ξ 0,03/0,05/0,1\nHDBSCAN: min_cluster_size 50\nK-Means: k-means++, 10 Starts, 5 Seeds\nTF-IDF: 1–2-Gramme, min_df 5, max_df 0,5\nUmgebung: Python ${env.python || "–"}, scikit-learn ${env["scikit-learn"] || "–"}` + (D.embedding_run ? `\nEmbeddings: Python ${D.embedding_run.python}, torch ${D.embedding_run.torch.split("+")[0]}, sentence-transformers ${D.embedding_run["sentence-transformers"]}, CPU` : ""), { bodySize: 11 });
  source(s, "results/summary.csv, results/environment/; Laufzeiten ohne Distanzmatrix und Repräsentation, Richtwerte (TF-IDF- und Embedding-Lauf gleichzeitig).");
}

// Sprechernotizen: der Text aus docs/MANUSKRIPT.md, damit Folien und Manuskript wortgleich sind
function manuscriptNotes() {
  const file = path.join(__dirname, "..", "..", "docs", "MANUSKRIPT.md");
  if (!fs.existsSync(file)) return {};
  const notes = {};
  const parts = fs.readFileSync(file, "utf-8").split(/^## /m).slice(1);
  for (const part of parts) {
    const m = part.match(/^Folie (\d+) · .*? \((\w+), (\d+:\d+)\)\n([\s\S]*)$/);
    if (!m) continue;
    const text = m[4].trim().replace(/\/\//g, " ").replace(/ \/ /g, " ").replace(/\*\*/g, "").replace(/▶/g, "Übergabe:").replace(/\s+/g, " ");
    notes[Number(m[1])] = `${m[2].toUpperCase()} (${m[3]}). ${text}`;
  }
  return notes;
}

(async () => {
  const notes = manuscriptNotes();
  SLIDES.forEach((sl, i) => {
    if (!notes[i + 1]) return;
    sl._slideObjects = sl._slideObjects.filter((o) => o._type !== "notes");
    sl.addNotes(notes[i + 1]);
  });
  // pptxgenjs schreibt leere Ordnereinträge in das ZIP; manche Cloud-Dienste lehnen solche Dateien ab
  const zip = await JSZip.loadAsync(await pres.write({ outputType: "nodebuffer" }));
  Object.keys(zip.files).filter((n) => zip.files[n].dir).forEach((n) => delete zip.files[n]); // remove() würde auch den Inhalt des Ordners löschen
  fs.writeFileSync(OUT, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
  console.log("geschrieben:", OUT);
})();
