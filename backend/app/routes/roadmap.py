import logging

from flask import Blueprint, current_app, jsonify, request

from app.routes.match import LIST_KEYS
from app.services.gemini_client import ParserError
from app.services.roadmap import build_roadmap

roadmap_bp = Blueprint("roadmap", __name__)
logger = logging.getLogger(__name__)

DEFAULT_HOURS = 8


@roadmap_bp.post("/roadmap/generate")
def generate():
    data = request.get_json(silent=True) or {}
    resume, job = data.get("resume"), data.get("job")
    hours = data.get("hours_per_week", DEFAULT_HOURS)

    if not isinstance(resume, dict) or not isinstance(job, dict) or not isinstance(job.get("requirements"), list):
        return jsonify({"error": "Please send both a parsed resume and a parsed job description."}), 400
    if isinstance(hours, bool) or not isinstance(hours, int) or not 1 <= hours <= 40:
        return jsonify({"error": "hours_per_week must be a whole number from 1 to 40."}), 400

    resume = {key: resume.get(key) or [] for key in LIST_KEYS}  # the name is deliberately not passed on
    try:
        roadmap = build_roadmap(
            resume, job, hours, current_app.config["GEMINI_API_KEY"], current_app.config["GEMINI_MODEL"]
        )
    except ParserError as error:
        return jsonify({"error": str(error)}), error.status
    except (KeyError, TypeError, AttributeError):
        logger.exception("Roadmap generation failed on malformed input")
        return jsonify({"error": "The resume or job data has an unexpected format."}), 400

    logger.info("Roadmap built: %d task(s)", len(roadmap["tasks"]))
    return jsonify({"roadmap": roadmap}), 200

