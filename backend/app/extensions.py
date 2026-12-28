from flask_limiter import Limiter
from flask_limiter.util import get_remote_address

# Memoria local: suficiente con un solo proceso de gunicorn (ver Dockerfile).
limiter = Limiter(get_remote_address, storage_uri="memory://")
