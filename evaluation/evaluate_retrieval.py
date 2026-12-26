import json
import statistics
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.rag.index import ResourceIndex  # noqa: E402
from app.rag.ingest import load_resources  # noqa: E402

QUESTIONS = Path(__file__).with_name("test_questions.json")
RESULTS = Path(__file__).with_name("evaluation_results.md")
KS = (1, 3, 5)

resources = load_resources()
known_ids = {item["id"] for item in resources}
data = json.loads(QUESTIONS.read_text(encoding="utf-8"))

for question in data["answerable"]:
    unknown = set(question["relevant"]) - known_ids
    if unknown:
        sys.exit(f"Test question '{question['query']}' uses unknown resource ids: {unknown}")

index = ResourceIndex(resources)
hit = {k: [] for k in KS}
recall = {k: [] for k in KS}
reciprocal_ranks, first_scores, misses = [], [], []

for question in data["answerable"]:
    relevant = set(question["relevant"])
    ranked = index.search(question["query"], k=len(resources), min_score=-1.0)  # rank everything
    ids = [item["id"] for item in ranked]

    for k in KS:
        found = relevant & set(ids[:k])
        hit[k].append(1 if found else 0)
        recall[k].append(len(found) / len(relevant))

    rank = next((position for position, item_id in enumerate(ids, start=1) if item_id in relevant), None)
    reciprocal_ranks.append(1 / rank if rank else 0)
    if rank:
        first_scores.append(ranked[rank - 1]["score"])
    if rank is None or rank > 3:
        misses.append((question["query"], rank, ids[:3]))

off_topic = [index.search(query, k=1, min_score=-1.0)[0]["score"] for query in data["unanswerable"]]

n = len(data["answerable"])
lines = [
    "# Retrieval evaluation",
    "",
    f"- Knowledge base size: {len(resources)} resources",
    f"- Answerable test questions: {n}; off-topic questions: {len(off_topic)}",
    "- Embedding model: sentence-transformers/all-MiniLM-L6-v2",
    "",
    "| k | Hit@k (any relevant in top k) | Recall@k (share of relevant found) |",
    "|---|---|---|",
]
for k in KS:
    lines.append(f"| {k} | {sum(hit[k]) / n:.2f} | {statistics.mean(recall[k]):.2f} |")
lines += [
    "",
    f"- MRR: {statistics.mean(reciprocal_ranks):.3f}",
    f"- Lowest similarity of a first relevant result: {min(first_scores):.3f} "
    f"(median {statistics.median(first_scores):.3f})",
    f"- Highest similarity of an off-topic query: {max(off_topic):.3f}",
]
if min(first_scores) > max(off_topic):
    lines.append(f"- The groups are separated. A threshold near {(min(first_scores) + max(off_topic)) / 2:.2f} splits them.")
else:
    lines.append("- The groups overlap, so any threshold is a trade-off between missed matches and false matches.")

if misses:
    lines += ["", "## Questions where no relevant resource was in the top 3", ""]
    for query, rank, top in misses:
        lines.append(f"- '{query}': first relevant rank {rank}; top 3 were {top}")

lines += [
    "",
    "Caveat: the questions were written by the same person who wrote the knowledge base, "
    "so these numbers are probably optimistic.",
]

report = "\n".join(lines)
print(report)
RESULTS.write_text(report + "\n", encoding="utf-8")

