import logging

from flask import Flask, jsonify
from flask_cors import CORS

from app.config import Config
from app.routes.health import health_bp
from app.routes.interview import interview_bp
from app.routes.job import job_bp
from app.routes.match import match_bp
from app.routes.resume import resume_bp
from app.routes.roadmap import roadmap_bp


def create_app():
    logging.basicConfig(level=logging.INFO)

    app = Flask(__name__)
    app.config.from_object(Config)
    CORS(app, resources={r"/api/*": {"origins": Config.FRONTEND_ORIGIN}})
    app.register_blueprint(health_bp, url_prefix="/api")
    app.register_blueprint(resume_bp, url_prefix="/api")
    app.register_blueprint(job_bp, url_prefix="/api")
    app.register_blueprint(match_bp, url_prefix="/api")
    app.register_blueprint(roadmap_bp, url_prefix="/api")
    app.register_blueprint(interview_bp, url_prefix="/api")

    @app.errorhandler(413)
    def file_too_large(_error):
        return jsonify({"error": "The file is larger than 5 MB."}), 413

    return app
