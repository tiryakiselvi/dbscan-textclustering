"""Clustering-Verfahren und die Heuristiken für die Parameter von DBSCAN.

Alle dichtebasierten Verfahren arbeiten auf einer vorab berechneten Kosinus-
Distanzmatrix D. Bei n = 10.000 braucht die Matrix etwa 0,8 GB (float64). Das ist
günstiger, als für jeden Punkt des ε-Sweeps die Nachbarschaften neu zu berechnen,
und DBSCAN, HDBSCAN und der Silhouette Score verwenden so exakt dieselben Distanzen.
"""

from __future__ import annotations

import time
import warnings
from dataclasses import dataclass

import numpy as np
from sklearn.cluster import DBSCAN, HDBSCAN, OPTICS, KMeans, cluster_optics_xi
from sklearn.metrics.pairwise import cosine_distances


@dataclass
class ClusterResult:
    method: str
    labels: np.ndarray
    params: dict
    runtime_s: float
    extra: dict | None = None


def distance_matrix(X) -> np.ndarray:
    D = cosine_distances(X)
    np.clip(D, 0.0, 2.0, out=D)  # Rundungsfehler können winzige negative Werte erzeugen
    np.fill_diagonal(D, 0.0)
    return D


def k_distances(D: np.ndarray, k: int) -> np.ndarray:
    """Sortierte Distanz jedes Punktes zu seinem k-ten Nachbarn, der Punkt selbst mitgezählt.

    Das entspricht DBSCAN in scikit-learn, wo min_samples den Punkt selbst einschließt.
    Mit k = min_samples ist ein Punkt also genau dann Kernpunkt, wenn seine k-Distanz <= ε ist.
    """
    kth = np.partition(D, k - 1, axis=1)[:, k - 1]
    return np.sort(kth)


def knee(values: np.ndarray) -> float:
    """Knick einer sortierten, steigenden Kurve: der Punkt, der am weitesten unter der Sehne
    zwischen erstem und letztem Punkt liegt (die geometrische Idee hinter Kneedle)."""
    y = np.asarray(values, dtype=float)
    x = np.linspace(0.0, 1.0, len(y))
    span = y[-1] - y[0]
    if span <= 0:
        return float(y[-1])
    gap = x - (y - y[0]) / span
    return float(y[int(np.argmax(gap))])


def eps_grid(kdist: np.ndarray, n: int = 30, low: float = 5, high: float = 95) -> np.ndarray:
    lo, hi = np.percentile(kdist, [low, high])
    return np.unique(np.linspace(lo, hi, n))


def run_dbscan(D: np.ndarray, eps: float, min_samples: int) -> ClusterResult:
    start = time.perf_counter()
    model = DBSCAN(eps=eps, min_samples=min_samples, metric="precomputed")
    labels = model.fit_predict(D)
    return ClusterResult("dbscan", labels, {"eps": float(eps), "min_samples": min_samples},
                         time.perf_counter() - start, {"n_core": int(len(model.core_sample_indices_))})


def run_optics(X, min_samples: int, xis: list[float],
               min_cluster_size: float | int | None = None) -> list[ClusterResult]:
    """OPTICS einmal anpassen und danach für mehrere ξ-Werte Cluster aus derselben Ordnung extrahieren.

    OPTICS bekommt die Merkmalsmatrix, nicht D: Mit metric="precomputed" prüft scikit-learn
    bei jeder einzelnen Nachbarschaftsanfrage die ganze n x n-Matrix erneut, dadurch wird die
    Anpassung praktisch kubisch. Die Kosinus-Distanzen auf X sind dieselben.
    """
    start = time.perf_counter()
    model = OPTICS(min_samples=min_samples, metric="cosine", algorithm="brute", cluster_method="xi",
                   xi=xis[0], min_cluster_size=min_cluster_size)
    model.fit(X)
    fit_time = time.perf_counter() - start

    results = []
    for xi in xis:
        t0 = time.perf_counter()
        labels, _ = cluster_optics_xi(
            reachability=model.reachability_, predecessor=model.predecessor_,
            ordering=model.ordering_, min_samples=min_samples, xi=xi,
            min_cluster_size=min_cluster_size,
        )
        results.append(ClusterResult(
            "optics", labels,
            {"min_samples": min_samples, "xi": xi, "min_cluster_size": min_cluster_size},
            fit_time + (time.perf_counter() - t0),
            {"reachability_ordered": model.reachability_[model.ordering_], "ordering": model.ordering_},
        ))
    return results


def run_hdbscan(D: np.ndarray, min_cluster_size: int, min_samples: int) -> ClusterResult:
    """HDBSCAN (Campello et al. 2013; McInnes et al. 2017): kein ε, Cluster aus der Dichtehierarchie."""
    start = time.perf_counter()
    model = HDBSCAN(min_cluster_size=min_cluster_size, min_samples=min_samples, metric="precomputed")
    with warnings.catch_warnings():  # neuere scikit-learn-Versionen warnen wegen des Standardwerts von `copy`
        warnings.simplefilter("ignore", FutureWarning)
        labels = model.fit_predict(D.copy())  # scikit-learn kann eine vorab berechnete Matrix direkt verändern
    return ClusterResult("hdbscan", labels, {"min_cluster_size": min_cluster_size, "min_samples": min_samples},
                         time.perf_counter() - start)


def run_kmeans(X, k: int, seed: int, n_init: int = 10) -> ClusterResult:
    """Vergleichsverfahren. k = Zahl der Goldklassen ist ein „Oracle-k“ und wird auch so berichtet."""
    start = time.perf_counter()
    model = KMeans(n_clusters=k, init="k-means++", n_init=n_init, random_state=seed)
    labels = model.fit_predict(X)
    return ClusterResult("kmeans", labels, {"k": k, "seed": seed, "n_init": n_init},
                         time.perf_counter() - start, {"inertia": float(model.inertia_)})
