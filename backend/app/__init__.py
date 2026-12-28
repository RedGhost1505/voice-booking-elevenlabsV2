from pathlib import Path

from flask import Flask, jsonify, send_from_directory
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from werkzeug.middleware.proxy_fix import ProxyFix

from . import agent_tools, public_api
from .config import Config
from .extensions import limiter

STATIC = Path(__file__).resolve().parent.parent / "static"


def create_app(config: Config | None = None) -> Flask:
    app = Flask(__name__, static_folder=None)
    config = config or Config.from_env()
    engine = create_engine(config.database_url, pool_pre_ping=True)
    app.config["APP"] = config
    app.config["SESSION"] = sessionmaker(engine, expire_on_commit=False)
    # Render pone un proxy delante; sin esto todas las visitas tendrían la misma IP.
    app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1)
    limiter.init_app(app)
    app.register_blueprint(public_api.bp)
    app.register_blueprint(agent_tools.bp)

    @app.errorhandler(429)
    def too_many(_error):
        return jsonify(error="Se alcanzó el límite de llamadas de la demo. Intenta más tarde."), 429

    @app.get("/")
    @app.get("/<path:path>")
    def frontend(path: str = "index.html"):
        if path.startswith("api/"):
            return jsonify(error="No encontrado"), 404
        target = path if (STATIC / path).is_file() else "index.html"
        return send_from_directory(STATIC, target)

    return app
