import logging
from functools import lru_cache

import numpy as np

logger = logging.getLogger(__name__)

MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"


@lru_cache(maxsize=1)
def _load_model():
    from sentence_transformers import SentenceTransformer

    logger.info("Loading embedding model %s", MODEL_NAME)
    return SentenceTransformer(MODEL_NAME)


def embed(texts: list[str]) -> np.ndarray:
    """Turn texts into unit-length vectors, so a dot product equals cosine similarity."""
    if not texts:
        return np.zeros((0, 0))
    return _load_model().encode(texts, normalize_embeddings=True, show_progress_bar=False)

