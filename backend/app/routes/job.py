from flask import Blueprint, current_app, jsonify, request

from app.services.gemini_client import ParserError
from app.services.job_parser import parse_job

job_bp = Blueprint("job", __name__)

MIN_LENGTH = 50
MAX_LENGTH = 15000


@job_bp.post("/job/analyze")
def analyze_job():
    data = request.get_json(silent=True) or {}
    text = data.get("job_description")

    if not isinstance(text, str) or len(text.strip()) < MIN_LENGTH:
        return jsonify({"error": f"Please paste a job description (at least {MIN_LENGTH} characters)."}), 400
    if len(text) > MAX_LENGTH:
        return jsonify({"error": f"The job description is longer than {MAX_LENGTH} characters."}), 413

    try:
        job = parse_job(text, current_app.config["GEMINI_API_KEY"], current_app.config["GEMINI_MODEL"])
    except ParserError as error:
        return jsonify({"error": str(error)}), error.status

    return jsonify({"job": job}), 200

