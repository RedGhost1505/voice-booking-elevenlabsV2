FROM node:22-slim AS web
WORKDIR /web
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
WORKDIR /app
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/ ./
COPY --from=web /web/dist ./static
RUN useradd --no-create-home app
USER app
# Un solo proceso: los límites de llamadas se guardan en memoria.
CMD ["sh", "-c", "alembic upgrade head && exec gunicorn -w 1 --threads 8 -b 0.0.0.0:${PORT:-8000} 'app:create_app()'"]
