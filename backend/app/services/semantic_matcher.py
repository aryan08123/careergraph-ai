import numpy as np

from app.services.embeddings import embed

DEFAULT_THRESHOLD = 0.20  # a starting guess; calibrate_similarity.py helps us choose a real value
MIN_CHUNK_WORDS = 4


def build_chunks(resume: dict) -> list[dict]:
    """Sentence-like pieces of the resume that can serve as evidence."""
    chunks = []
    for project in resume["projects"]:
        chunks.append({
            "source": "project",
            "title": project["name"],
            "text": f"{project['name']}: {project['description']}",
        })
    for job in resume["experience"]:
        chunks.append({
            "source": "experience",
            "title": f"{job['title']}, {job['organization']}",
            "text": f"{job['title']}: {job['description']}",
        })
    for item in resume["achievements"]:
        chunks.append({"source": "achievement", "title": "Achievement", "text": item})
    for certification in resume["certifications"]:
        chunks.append({"source": "certification", "title": certification, "text": certification})

    return [chunk for chunk in chunks if len(chunk["text"].split()) >= MIN_CHUNK_WORDS]


class SemanticIndex:
    def __init__(self, chunks: list[dict], embed_fn=embed):
        self.chunks = chunks
        self.embed_fn = embed_fn
        # The resume is embedded once and reused for every requirement
        self.vectors = embed_fn([chunk["text"] for chunk in chunks]) if chunks else None

    def best_match(self, requirement: str, threshold: float = DEFAULT_THRESHOLD) -> dict | None:
        if self.vectors is None:
            return None

        query = self.embed_fn([requirement])[0]
        scores = self.vectors @ query
        best = int(np.argmax(scores))
        if scores[best] < threshold:
            return None

        chunk = self.chunks[best]
        return {
            "source": chunk["source"],
            "title": chunk["title"],
            "snippet": chunk["text"][:200],
            "similarity": round(float(scores[best]), 3),
        }


    