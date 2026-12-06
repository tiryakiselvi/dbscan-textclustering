"""Interne und externe Evaluation mit ausdrücklicher Behandlung des DBSCAN-Rauschens (Label -1).

Für jedes Ergebnis werden zwei Sichten berichtet:

* ``all``:       alle Texte, Rauschen zählt als eine zusätzliche Gruppe „-1“
* ``clustered``: nur Texte, die einem Cluster zugeordnet sind, dazu die Abdeckung

Für Rauschpunkte ist der Silhouette Score nicht definiert. scikit-learn weiß davon
nichts: Gibt man die Labels -1 unverändert weiter, wird Rauschen stillschweigend
wie ein eigener Cluster behandelt.
"""

from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn import metrics

NOISE = -1


def _silhouette(D: np.ndarray, labels: np.ndarray, sample_size: int | None, seed: int) -> float:
    n_labels = len(np.unique(labels))
    if n_labels < 2 or n_labels > len(labels) - 1:
        return float("nan")
    return float(metrics.silhouette_score(D, labels, metric="precomputed",
                                          sample_size=sample_size, random_state=seed))


def internal(D: np.ndarray, labels: np.ndarray, sample_size: int | None = None, seed: int = 0) -> dict:
    """Interne Maße auf der vorab berechneten Kosinus-Distanzmatrix D."""
    mask = labels != NOISE
    clusters = labels[mask]
    sizes = np.bincount(clusters) if mask.any() else np.array([], dtype=int)
    sizes = sizes[sizes > 0]
    return {
        "n_clusters": int(len(sizes)),
        "noise_ratio": float(1.0 - mask.mean()),
        "largest_cluster_share": float(sizes.max() / len(labels)) if len(sizes) else 0.0,
        "silhouette_clustered": _silhouette(D[np.ix_(mask, mask)], clusters, sample_size, seed),
        "silhouette_all": _silhouette(D, labels, sample_size, seed),
    }


def gold_silhouette(D: np.ndarray, y_true: np.ndarray, sample_size: int | None = None, seed: int = 0) -> float:
    """Silhouette der Goldklassen: die Goldlabels als Clustering, über alle Texte (es gibt kein Rauschen).

    Der Wert zeigt, wie kompakt und getrennt die echten Klassen im Merkmalsraum liegen,
    und ist damit der Vergleichsmaßstab für die Silhouette der gefundenen Cluster.
    """
    return _silhouette(D, np.asarray(y_true), sample_size, seed)


def _external(y_true: np.ndarray, y_pred: np.ndarray) -> dict:
    h, c, v = metrics.homogeneity_completeness_v_measure(y_true, y_pred)
    return {
        "ari": float(metrics.adjusted_rand_score(y_true, y_pred)),
        "ami": float(metrics.adjusted_mutual_info_score(y_true, y_pred)),
        "homogeneity": float(h),
        "completeness": float(c),
        "v_measure": float(v),
    }


def external(y_true: np.ndarray, labels: np.ndarray) -> dict:
    mask = labels != NOISE
    out = {f"{k}_all": val for k, val in _external(y_true, labels).items()}
    if mask.sum() >= 2:
        out.update({f"{k}_clustered": val for k, val in _external(y_true[mask], labels[mask]).items()})
    else:
        out.update({f"{k}_clustered": float("nan") for k in ("ari", "ami", "homogeneity", "completeness", "v_measure")})
    out["coverage"] = float(mask.mean())
    return out


def contingency(y_true: np.ndarray, labels: np.ndarray) -> pd.DataFrame:
    """Tabelle Cluster x Klasse (Zeilen: Cluster einschließlich Rauschen, Spalten: Goldklassen)."""
    table = pd.crosstab(pd.Series(labels, name="cluster"), pd.Series(y_true, name="class"))
    return table.rename(index={NOISE: "Rauschen"})


def majority_mapping(y_true: np.ndarray, labels: np.ndarray) -> tuple[np.ndarray, dict]:
    """Jeden Cluster seiner häufigsten Goldklasse zuordnen; Rauschen bleibt „RAUSCHEN“.

    Nur eine anschauliche Ergänzung, damit sich das Ergebnis im Format eines
    Klassifikationsberichts lesen lässt; mehrere Cluster können dieselbe Klasse bekommen.
    """
    mapping = {}
    for c in np.unique(labels):
        if c == NOISE:
            continue
        values, counts = np.unique(y_true[labels == c], return_counts=True)
        mapping[int(c)] = str(values[np.argmax(counts)])
    y_pred = np.array([mapping.get(int(c), "RAUSCHEN") for c in labels])
    return y_pred, mapping


def classification_view(y_true: np.ndarray, labels: np.ndarray) -> dict:
    """Klassifikationsbericht und Konfusionsmatrix nach Mehrheitszuordnung (Format der Seminaranforderung)."""
    y_pred, mapping = majority_mapping(y_true, labels)
    classes = sorted(set(y_true))
    text = metrics.classification_report(y_true, y_pred, labels=classes, zero_division=0, digits=3)
    noise = int((labels == NOISE).sum())
    accuracy = float((y_pred == y_true).mean())
    header = (f"Mehrheitszuordnung: {len(mapping)} Cluster -> {len(set(mapping.values()))} Klassen; "
              f"{noise} Rauschpunkte als 'RAUSCHEN' vorhergesagt (zählen als Fehler).\n"
              f"Accuracy über alle {len(y_true)} Texte: {accuracy:.3f}\n\n")
    confusion = pd.crosstab(pd.Series(y_true, name="gold"), pd.Series(y_pred, name="vorhergesagt"))
    return {"mapping": mapping, "text": header + text, "confusion": confusion, "accuracy": accuracy}
