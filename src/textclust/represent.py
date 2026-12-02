"""Textrepräsentationen: TF-IDF (dünn besetzt), TF-IDF + SVD (LSA) und Sentence-Embeddings."""

from __future__ import annotations

import hashlib
import logging
from pathlib import Path

import numpy as np
from scipy import sparse
from sklearn.decomposition import PCA, TruncatedSVD
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.preprocessing import normalize

log = logging.getLogger(__name__)


def tfidf(texts: list[str], min_df: int = 5, max_df: float = 0.5, ngram_max: int = 2,
          max_features: int | None = 50_000) -> tuple[sparse.csr_matrix, TfidfVectorizer]:
    vectorizer = TfidfVectorizer(
        lowercase=True,
        ngram_range=(1, ngram_max),
        min_df=min_df,
        max_df=max_df,
        max_features=max_features,
        sublinear_tf=True,
        norm="l2",
        # Tokens aller Schriftsysteme behalten; das Muster verwirft nur Wörter aus einem Zeichen
        token_pattern=r"(?u)\b\w\w+\b",
    )
    X = vectorizer.fit_transform(texts)
    # Zeilen ohne verbleibenden Term werden zum Nullvektor; dort ist die Kosinusdistanz nicht definiert
    n_empty = int((X.getnnz(axis=1) == 0).sum())
    if n_empty:
        log.warning("%d Texte haben nach dem Filtern keinen TF-IDF-Term", n_empty)
    return X.tocsr(), vectorizer


def reduce(X, n_components: int, seed: int) -> np.ndarray:
    """SVD für dünn besetzte Eingaben (LSA), PCA für dichte Eingaben; die Ausgabe ist L2-normiert."""
    if sparse.issparse(X):
        model = TruncatedSVD(n_components=n_components, random_state=seed)
    else:
        model = PCA(n_components=n_components, random_state=seed)
    Z = model.fit_transform(X)
    explained = float(np.sum(model.explained_variance_ratio_))
    log.info("auf %d Dimensionen reduziert, erklärte Varianz %.3f", n_components, explained)
    return normalize(Z)


def cache_key(texts: list[str], model_name: str) -> str:
    h = hashlib.sha256(model_name.encode())
    for t in texts:
        h.update(t.encode("utf-8"))
        h.update(b"\0")
    return h.hexdigest()[:16]


def embed(texts: list[str], model_name: str, cache_dir: str | Path, prefix: str = "",
          batch_size: int = 64, max_seq_length: int = 512, device: str | None = None) -> np.ndarray:
    """Sentence-Embeddings mit einem Cache auf der Festplatte, Schlüssel sind Modell und exakte Eingabetexte."""
    cache_dir = Path(cache_dir)
    cache_dir.mkdir(parents=True, exist_ok=True)
    path = cache_dir / f"{model_name.replace('/', '__')}_{cache_key(texts, model_name)}.npy"
    if path.exists():
        log.info("lade gespeicherte Embeddings %s", path.name)
        return np.load(path)

    from sentence_transformers import SentenceTransformer  # optionale Abhängigkeit

    model = SentenceTransformer(model_name, device=device)
    model.max_seq_length = max_seq_length
    E = model.encode([prefix + t for t in texts], batch_size=batch_size, show_progress_bar=True,
                     normalize_embeddings=True, convert_to_numpy=True)
    np.save(path, E.astype(np.float32))
    return E


def load_cached_embeddings(texts: list[str], model_name: str, cache_dir: str | Path) -> np.ndarray | None:
    path = Path(cache_dir) / f"{model_name.replace('/', '__')}_{cache_key(texts, model_name)}.npy"
    return np.load(path) if path.exists() else None
