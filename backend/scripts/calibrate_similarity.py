"""Prints similarity scores for hand-made pairs, so we choose the threshold from data."""
from app.services.embeddings import embed

# (requirement, resume sentence, should they match?)
PAIRS = [
    ("Machine Learning", "Built a resume classifier using TF-IDF and logistic regression to predict job roles", True),
    ("REST APIs", "Developed backend endpoints in Flask that return JSON to the React frontend", True),
    ("Data Analysis", "Cleaned and analysed a 50,000-row sales dataset to find monthly trends", True),
    ("Natural Language Processing", "Built a text classifier that extracts skills from resumes", True),
    ("Machine Learning", "Organised the college cultural fest and managed a team of 20 volunteers", False),
    ("Docker", "Designed posters and social media banners for the campus club", False),
    ("SQL", "Won first place in the inter-college badminton tournament", False),
    ("Kubernetes", "Built a resume classifier using TF-IDF and logistic regression to predict job roles", False),
    ("Python", "Developed a lost and found portal using Java and Spring Boot", False),
]

requirements = embed([pair[0] for pair in PAIRS])
sentences = embed([pair[1] for pair in PAIRS])

rows = []
for (requirement, sentence, should_match), a, b in zip(PAIRS, requirements, sentences):
    rows.append((float(a @ b), should_match, requirement, sentence))

for score, should_match, requirement, sentence in sorted(rows, reverse=True):
    label = "SHOULD match" if should_match else "should NOT  "
    print(f"{score:.3f}  {label}  {requirement}  <-  {sentence[:60]}")

    