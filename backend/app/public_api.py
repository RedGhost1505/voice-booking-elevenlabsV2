"""Endpoints que usa la página. El calendario es público: muestra el
primer nombre, pero nunca el nombre completo, teléfonos, notas ni códigos."""

from datetime import date, timedelta

from elevenlabs import ElevenLabs
from flask import Blueprint, current_app, jsonify, request

from . import rules, service
from .extensions import limiter

bp = Blueprint("public_api", __name__, url_prefix="/api")


def first_name(full_name: str) -> str:
    return next(iter(full_name.split()), "")


@bp.get("/health")
def health():
    return jsonify(status="ok")


@bp.get("/calendar")
def calendar():
    today = rules.now().date()
    try:
        day = date.fromisoformat(request.args.get("date", today.isoformat()))
        week_start = day - timedelta(days=day.weekday())  # lunes
        week = [week_start + timedelta(days=n) for n in range(7)]
        with current_app.config["SESSION"]() as db:
            tables, reservations = service.calendar(db, day)
            counts = service.daily_counts(db, week_start, 7)
            body = {
                "today": today.isoformat(),
                "date": day.isoformat(),
                "opens": f"{rules.OPENS:%H:%M}",
                "closes": f"{rules.CLOSES:%H:%M}",
                "week": [{"date": d.isoformat(), "count": counts.get(d, 0)} for d in week],
                "tables": [{"id": t.id, "name": t.name, "capacity": t.capacity} for t in tables],
                "reservations": [
                    {
                        "id": r.id,
                        "table_id": r.table_id,
                        "name": first_name(r.customer_name),
                        "party_size": r.party_size,
                        "start": f"{r.starts_at.astimezone(rules.TZ):%H:%M}",
                        "end": f"{r.ends_at.astimezone(rules.TZ):%H:%M}",
                    }
                    for r in reservations
                ],
            }
    except (ValueError, OverflowError):
        return jsonify(error="Fecha inválida. Usa AAAA-MM-DD."), 400
    return jsonify(body)


@bp.post("/agent/session")
@limiter.limit(lambda: current_app.config["APP"].sessions_per_ip)
@limiter.limit(lambda: current_app.config["APP"].sessions_total, key_func=lambda: "all")
def agent_session():
    """Permiso temporal para hablar con el agente. La API key nunca sale de aquí."""
    config = current_app.config["APP"]
    if not config.elevenlabs_api_key or not config.elevenlabs_agent_id:
        return jsonify(error="El agente de voz todavía no está configurado."), 503
    try:
        client = ElevenLabs(api_key=config.elevenlabs_api_key, timeout=10)
        signed = client.conversational_ai.conversations.get_signed_url(
            agent_id=config.elevenlabs_agent_id
        )
    except Exception:
        current_app.logger.exception("ElevenLabs no entregó la URL firmada")
        return jsonify(error="No se pudo conectar con el agente. Intenta de nuevo."), 502
    return jsonify(signed_url=signed.signed_url, now=rules.spoken(rules.now()))
