from flask import Blueprint, current_app, jsonify, request

from app.services.pdf_service import PDFError, extract_text
from app.services.resume_parser import ParserError, parse_resume

resume_bp = Blueprint("resume", __name__)


@resume_bp.post("/resume/upload")
def upload_resume():
    file = request.files.get("resume")
    if file is None or not file.filename:
        return jsonify({"error": "Please choose a PDF file."}), 400
    if not file.filename.lower().endswith(".pdf"):
        return jsonify({"error": "Only PDF files are allowed."}), 415

    try:
        result = extract_text(file.read())
        resume = parse_resume(
            result["text"],
            current_app.config["GEMINI_API_KEY"],
            current_app.config["GEMINI_MODEL"],
        )
    except PDFError as error:
        return jsonify({"error": str(error)}), 422
    except ParserError as error:
        return jsonify({"error": str(error)}), error.status

    return jsonify({"pages": result["pages"], "resume": resume}), 200
