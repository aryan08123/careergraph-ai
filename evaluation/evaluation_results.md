# Retrieval evaluation

- Knowledge base size: 48 resources
- Answerable test questions: 29; off-topic questions: 4
- Embedding model: sentence-transformers/all-MiniLM-L6-v2

| k | Hit@k (any relevant in top k) | Recall@k (share of relevant found) |
|---|---|---|
| 1 | 1.00 | 0.79 |
| 3 | 1.00 | 0.98 |
| 5 | 1.00 | 0.99 |

- MRR: 1.000
- Lowest similarity of a first relevant result: 0.420 (median 0.539)
- Highest similarity of an off-topic query: 0.256
- The groups are separated. A threshold near 0.34 splits them.

Caveat: the questions were written by the same person who wrote the knowledge base, so these numbers are probably optimistic.
