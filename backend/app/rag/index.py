from functools import lru_cache

import faiss
import numpy as np

from app.rag.ingest import build_chunks, load_resources
from app.services.embeddings import embed

DEFAULT_MIN_SCORE = 0.34  # placeholder: we choose the real value from evaluation data


class ResourceIndex:
    def __init__(self, resources: list[dict], embed_fn=embed):
        self.resources = resources
        self.chunks = build_chunks(resources)
        self.embed_fn = embed_fn

        vectors = np.ascontiguousarray(embed_fn([chunk["text"] for chunk in self.chunks]), dtype="float32")
        # Inner product on unit-length vectors equals cosine similarity
        self.index = faiss.IndexFlatIP(vectors.shape[1])
        self.index.add(vectors)

    def search(self, query: str, k: int = 5, min_score: float = DEFAULT_MIN_SCORE) -> list[dict]:
        vector = np.ascontiguousarray(self.embed_fn([query]), dtype="float32")
        scores, positions = self.index.search(vector, min(k, len(self.chunks)))

        results = []
        for score, position in zip(scores[0], positions[0]):
            if position == -1 or score < min_score:
                continue
            results.append({**self.resources[position], "score": round(float(score), 3)})
        return results


@lru_cache(maxsize=1)
def get_index() -> ResourceIndex:
    return ResourceIndex(load_resources())

