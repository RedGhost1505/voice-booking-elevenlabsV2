"""Reglas del restaurante. Funciones puras: sin base de datos ni red."""

from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

TZ = ZoneInfo("America/Mexico_City")
OPENS = time(8, 0)
CLOSES = time(18, 0)
DURATION = timedelta(minutes=90)
SLOT_MINUTES = 15
MAX_PARTY = 6
MAX_DAYS_AHEAD = 60

DAYS = ("lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo")
MONTHS = (
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
)  # fmt: skip


def now() -> datetime:
    return datetime.now(TZ)


def local(day: date, at: time) -> datetime:
    return datetime.combine(day, at, tzinfo=TZ)


def last_seating(day: date) -> datetime:
    return local(day, CLOSES) - DURATION


def day_slots(day: date) -> list[datetime]:
    slots, current = [], local(day, OPENS)
    while current <= last_seating(day):
        slots.append(current)
        current += timedelta(minutes=SLOT_MINUTES)
    return slots


def check_request(start: datetime, party_size: int, current: datetime) -> str | None:
    """Devuelve el motivo del rechazo, o None si la solicitud es válida."""
    if party_size > MAX_PARTY:
        return "party_too_large"
    if start <= current:
        return "in_the_past"
    if start.date() > current.date() + timedelta(days=MAX_DAYS_AHEAD):
        return "too_far_ahead"
    if start < local(start.date(), OPENS) or start > last_seating(start.date()):
        return "outside_hours"
    if start.minute % SLOT_MINUTES or start.second or start.microsecond:
        return "invalid_slot"
    return None


def spoken(moment: datetime) -> str:
    """Fecha y hora que el agente puede leer tal cual."""
    m = moment.astimezone(TZ)
    return f"{DAYS[m.weekday()]} {m.day} de {MONTHS[m.month - 1]} de {m.year}, {m:%H:%M}"
