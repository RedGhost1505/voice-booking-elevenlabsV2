"""Endpoints que llama ElevenLabs durante la conversación.

Un "no hay lugar" responde 200 con ok=false: no es un error técnico, es
información que el agente tiene que leer y explicar.
"""

import hmac
from datetime import date, datetime, time

from flask import Blueprint, abort, current_app, jsonify, request
from pydantic import BaseModel, ConfigDict, Field, ValidationError, field_validator

from . import rules, service

bp = Blueprint("agent_tools", __name__, url_prefix="/api/agent/tools")

MESSAGES = {
    "party_too_large": f"Solo se reservan mesas de hasta {rules.MAX_PARTY} personas.",
    "in_the_past": "Esa hora ya pasó.",
    "too_far_ahead": f"Solo se reserva con hasta {rules.MAX_DAYS_AHEAD} días de anticipación.",
    "outside_hours": (
        "Fuera de horario. Abrimos todos los días de 08:00 a 18:00 y "
        "la última reserva es a las 16:30."
    ),
    "invalid_slot": "Las reservas empiezan cada 15 minutos.",
    "fully_booked": "No hay mesas disponibles a esa hora.",
}


class SlotRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    date: date
    time: time
    party_size: int = Field(ge=1, le=100)

    @property
    def start(self) -> datetime:
        return rules.local(self.date, self.time.replace(tzinfo=None))


class ReservationRequest(SlotRequest):
    customer_name: str = Field(min_length=2, max_length=80)
    phone: str
    notes: str = Field(default="", max_length=300)

    @field_validator("phone")
    @classmethod
    def normalize_phone(cls, value: str) -> str:
        digits = "".join(c for c in value if c.isdigit())
        if not 10 <= len(digits) <= 15:
            raise ValueError("el teléfono debe tener entre 10 y 15 dígitos")
        return "+" + digits


@bp.before_request
def require_secret() -> None:
    expected = current_app.config["APP"].agent_tool_secret
    received = request.headers.get("X-Agent-Secret", "")
    # Sin secreto configurado no entra nadie.
    if not expected or not hmac.compare_digest(received.encode(), expected.encode()):
        abort(401)


@bp.errorhandler(ValidationError)
def invalid_data(error: ValidationError):
    fields = sorted({str(e["loc"][0]) for e in error.errors() if e["loc"]})
    return jsonify(
        ok=False,
        reason="invalid_data",
        fields=fields,
        message="Faltan datos o no son válidos: " + ", ".join(fields),
    )


def _rejected(result: service.Rejected):
    return jsonify(
        ok=False,
        reason=result.reason,
        message=MESSAGES[result.reason],
        alternatives=[f"{slot:%H:%M}" for slot in result.alternatives],
    )


@bp.post("/check-availability")
def check_availability():
    data = SlotRequest.model_validate(request.get_json(silent=True) or {})
    with current_app.config["SESSION"]() as db:
        rejected = service.check(db, data.start, data.party_size, rules.now())
    if rejected:
        return _rejected(rejected)
    return jsonify(ok=True, when=rules.spoken(data.start), party_size=data.party_size)


@bp.post("/create-reservation")
def create_reservation():
    data = ReservationRequest.model_validate(request.get_json(silent=True) or {})
    with current_app.config["SESSION"]() as db:
        result = service.create(
            db,
            start=data.start,
            party_size=data.party_size,
            customer_name=data.customer_name,
            phone=data.phone,
            notes=data.notes,
            current=rules.now(),
        )
        if isinstance(result, service.Rejected):
            return _rejected(result)
        return jsonify(
            ok=True,
            code=result.code,
            code_spelled=" ".join(result.code),
            when=rules.spoken(result.starts_at),
            party_size=result.party_size,
            table=result.table.name,
        )
