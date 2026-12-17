import logging

from flask import Flask
from flask_cors import CORS

from app.config import Config
from app.routes.health import health_bp


def create_app():
    logging.basicConfig(level=logging.INFO)

    app = Flask(__name__)
    app.config.from_object(Config)
    CORS(app, resources={r"/api/*": {"origins": Config.FRONTEND_ORIGIN}})
    app.register_blueprint(health_bp, url_prefix="/api")
    return app

