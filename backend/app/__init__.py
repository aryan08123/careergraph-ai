import logging
from pathlib import Path

from flask import Flask, abort, jsonify, request, send_from_directory
from flask_cors import CORS
from werkzeug.exceptions import NotFound

from app.config import Config
from app.db import init_db
from app.routes.health import health_bp
from app.routes.history import history_bp
from app.routes.interview import interview_bp
from app.routes.job import job_bp
from app.routes.match import match_bp
from app.routes.resume import resume_bp
from app.routes.roadmap import roadmap_bp

ONE_YEAR = 31536000

# Everything comes from our own origin. 'unsafe-inline' is needed for style only, because the charts
# set inline styles. There are no inline scripts.
CSP = (
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
    "img-src 'self' data:; font-src 'self' data:; connect-src 'self'; object-src 'none'; "
    "base-uri 'self'; frame-ancestors 'none'; form-action 'self'"
)


def register_frontend(app) -> bool:
    """Serve the built React app. Unknown paths get index.html, so refreshing /results works."""
    dist = Path(app.config["FRONTEND_DIST"])
    if not (dist / "index.html").is_file():
        app.logger.info("No frontend build at %s: running as an API only", dist)
        return False

    @app.get("/", defaults={"path": ""})
    @app.get("/<path:path>")
    def frontend(path):
        if path == "api" or path.startswith("api/"):
            abort(404)

        if path:
            try:
                response = send_from_directory(dist, path, max_age=3600)
                if path.startswith("assets/"):  # file names contain a content hash, so they never change
                    response.headers["Cache-Control"] = f"public, max-age={ONE_YEAR}, immutable"
                return response
            except NotFound:
                if "." in path.rsplit("/", 1)[-1]:  # a missing file, not a page route
                    raise

        response = send_from_directory(dist, "index.html")
        response.headers["Cache-Control"] = "no-cache"
        return response

    return True


def create_app(test_config=None):
    logging.basicConfig(level=logging.INFO)

    app = Flask(__name__)
    app.config.from_object(Config)
    if test_config:
        app.config.update(test_config)

    init_db(app)
    CORS(
        app,
        resources={r"/api/*": {"origins": Config.FRONTEND_ORIGIN}},
        allow_headers=["Content-Type", "X-Client-Id"],
        methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    )
    app.register_blueprint(health_bp, url_prefix="/api")
    app.register_blueprint(resume_bp, url_prefix="/api")
    app.register_blueprint(job_bp, url_prefix="/api")
    app.register_blueprint(match_bp, url_prefix="/api")
    app.register_blueprint(roadmap_bp, url_prefix="/api")
    app.register_blueprint(interview_bp, url_prefix="/api")
    app.register_blueprint(history_bp, url_prefix="/api")

    serves_frontend = register_frontend(app)

    @app.errorhandler(404)
    def not_found(error):
        if request.path.startswith("/api/"):
            return jsonify({"error": "Not found."}), 404
        return error

    @app.errorhandler(405)
    def wrong_method(error):
        if request.path.startswith("/api/"):
            return jsonify({"error": "That method is not allowed here."}), 405
        return error

    @app.errorhandler(413)
    def file_too_large(_error):
        return jsonify({"error": "The file is larger than 5 MB."}), 413

    @app.errorhandler(500)
    def server_error(error):
        if request.path.startswith("/api/"):
            return jsonify({"error": "Something went wrong on the server."}), 500
        return error

    @app.after_request
    def add_security_headers(response):
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "no-referrer")
        if serves_frontend:
            response.headers.setdefault("Content-Security-Policy", CSP)
        return response

    return app
