import logging

from flask import Blueprint, jsonify, request

from app.db import session_scope
from app.services import history

history_bp = Blueprint("history", __name__)
logger = logging.getLogger(__name__)


@history_bp.errorhandler(history.HistoryError)
def handle_history_error(error):
    return jsonify({"error": str(error)}), error.status


def owner():
    return history.parse_client_id(request.headers.get("X-Client-Id"))


def body():
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else {}


@history_bp.get("/history")
def list_analyses():
    client_id = owner()
    with session_scope() as session:
        rows = history.list_for(session, client_id)
        return jsonify({"analyses": [history.summary_of(row) for row in rows]}), 200


@history_bp.post("/history")
def save_analysis():
    client_id = owner()
    with session_scope() as session:
        row = history.create(session, client_id, body())
        logger.info("History: saved an analysis")
        return jsonify({"analysis": history.summary_of(row)}), 201


@history_bp.delete("/history")
def delete_everything():
    client_id = owner()
    with session_scope() as session:
        deleted = history.delete_all(session, client_id)
    logger.info("History: deleted %d analyses", deleted)
    return jsonify({"deleted": deleted}), 200


@history_bp.get("/history/<analysis_id>")
def open_analysis(analysis_id):
    client_id = owner()
    with session_scope() as session:
        row = history.find(session, client_id, analysis_id)
        return jsonify({"analysis": history.detail_of(row)}), 200


@history_bp.put("/history/<analysis_id>")
def update_analysis(analysis_id):
    client_id = owner()
    with session_scope() as session:
        row = history.update(session, client_id, analysis_id, body())
        return jsonify({"analysis": history.summary_of(row)}), 200


@history_bp.delete("/history/<analysis_id>")
def delete_analysis(analysis_id):
    client_id = owner()
    with session_scope() as session:
        history.delete_one(session, client_id, analysis_id)
    return "", 204