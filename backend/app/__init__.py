import logging

from flask import Flask, request
from flask_cors import CORS

from config import Config
from .db import init_app, init_db
from .routes.analytics import analytics_bp
from .routes.auth import auth_bp
from .routes.budgets import budgets_bp
from .routes.chat import chat_bp
from .routes.contact import contact_bp
from .routes.expenses import expenses_bp
from .routes.health import health_bp
from .routes.predict import predict_bp
from app.routes.reports import reports_bp
from .routes.user import user_bp


def print_registered_routes(app):
    print("\n===== REGISTERED ROUTES =====")
    for rule in sorted(app.url_map.iter_rules(), key=lambda item: item.rule):
        methods = ",".join(sorted(rule.methods - {"HEAD", "OPTIONS"}))
        print(f"{rule.rule:35s} {methods:20s} -> {rule.endpoint}")
    print("================================\n")


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    app.logger.setLevel(logging.INFO)

    CORS(app, resources={r"/api/*": {"origins": "*"}})

    @app.before_request
    def log_request():
        if request.path.startswith("/api/"):
            app.logger.info("Incoming request: %s %s", request.method, request.path)

    init_app(app)
    with app.app_context():
        init_db()

    app.register_blueprint(health_bp, url_prefix="/api")
    app.register_blueprint(expenses_bp, url_prefix="/api")
    app.register_blueprint(predict_bp, url_prefix="/api")
    app.register_blueprint(analytics_bp, url_prefix="/api")
    app.register_blueprint(auth_bp, url_prefix="/api")
    app.register_blueprint(budgets_bp, url_prefix="/api")
    app.register_blueprint(user_bp, url_prefix="/api")
    app.register_blueprint(contact_bp, url_prefix="/api")
    app.register_blueprint(chat_bp, url_prefix="/api")
    app.register_blueprint(reports_bp, url_prefix="/api")

    print_registered_routes(app)

    return app
