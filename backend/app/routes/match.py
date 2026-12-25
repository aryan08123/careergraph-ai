import logging

from flask import Blueprint, jsonify, request

from app.services.matching import analyze_match, build_index

match_bp = Blueprint("match", __name__)
logger = logging.getLogger(__name__)

LIST_KEYS = [
    "education", "projects", "experience", "achievements", "certifications",
    "technical_skills", "programming_languages", "frameworks", "tools",
]


@match_bp.post("/match/analyze")
def analyze():
    data = request.get_json(silent=True) or {}
    resume, job = data.get("resume"), data.get("job")

    if not isinstance(resume, dict) or not isinstance(job, dict) or not isinstance(job.get("requirements"), list):
        return jsonify({"error": "Please send both a parsed resume and a parsed job description."}), 400

    resume = {key: resume.get(key) or [] for key in LIST_KEYS}
    try:
        result = analyze_match(resume, job, build_index(resume))
    except (KeyError, TypeError, AttributeError):
        logger.exception("Match analysis failed on malformed input")
        return jsonify({"error": "The resume or job data has an unexpected format."}), 400

    logger.info("Matched %d requirements", len(result["matrix"]))
    return jsonify({"match": result}), 200

