import logging

from flask import Blueprint, current_app, jsonify, request

from app.routes.match import LIST_KEYS
from app.services.gemini_client import ParserError
from app.services.interview import build_interview

interview_bp = Blueprint("interview", __name__)
logger = logging.getLogger(__name__)


@interview_bp.post("/interview/generate")
def generate():
    data = request.get_json(silent=True) or {}
    resume, job = data.get("resume"), data.get("job")

    if not isinstance(resume, dict) or not isinstance(job, dict) or not isinstance(job.get("requirements"), list):
        return jsonify({"error": "Please send both a parsed resume and a parsed job description."}), 400

    resume = {key: resume.get(key) or [] for key in LIST_KEYS}  # the name is deliberately not passed on
    try:
        result = build_interview(
            resume, job, current_app.config["GEMINI_API_KEY"], current_app.config["GEMINI_MODEL"]
        )
    except ParserError as error:
        return jsonify({"error": str(error)}), error.status
    except (KeyError, TypeError, AttributeError):
        logger.exception("Interview generation failed on malformed input")
        return jsonify({"error": "The resume or job data has an unexpected format."}), 400

    logger.info("Interview questions built: %d", len(result["questions"]))
    return jsonify({"interview": result}), 200
