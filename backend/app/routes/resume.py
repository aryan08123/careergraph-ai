import logging

from flask import Blueprint, jsonify, request

from app.services.pdf_service import PDFError, extract_text

resume_bp = Blueprint("resume", __name__)
logger = logging.getLogger(__name__)


@resume_bp.post("/resume/upload")
def upload_resume():
    file = request.files.get("resume")
    if file is None or not file.filename:
        return jsonify({"error": "Please choose a PDF file."}), 400
    if not file.filename.lower().endswith(".pdf"):
        return jsonify({"error": "Only PDF files are allowed."}), 415

    try:
        result = extract_text(file.read())
    except PDFError as error:
        return jsonify({"error": str(error)}), 422

    # Log only the page count, never the resume's contents
    logger.info("Resume read: %s page(s)", result["pages"])
    return jsonify(result), 200

