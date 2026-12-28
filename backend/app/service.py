"""Consultar y crear reservas. Aquí se decide; el agente de voz solo pregunta."""

import secrets
from dataclasses import dataclass
from datetime import date, datetime, timedelta

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from . import rules
from .models import DiningTable, Reservation

# Sin 0/O ni 1/I, para que el código se entienda al dictarlo.
CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


@dataclass(frozen=True)
class Rejected:
    reason: str
    alternatives: list[datetime]


def _tables_for(db: Session, party_size: int) -> list[DiningTable]:
    """De la mesa más chica a la más grande, para no ocupar una de 6 con 2 personas."""
    query = (
        select(DiningTable)
        .where(DiningTable.capacity >= party_size)
        .order_by(DiningTable.capacity, DiningTable.id)
    )
    return list(db.scalars(query))


def _reservations_on(db: Session, day: date) -> list[Reservation]:
    start = rules.local(day, datetime.min.time())
    query = (
        select(Reservation)
        .options(joinedload(Reservation.table))
        .where(
            Reservation.status == "confirmed",
            Reservation.starts_at < start + timedelta(days=1),
            Reservation.ends_at > start,
        )
        .order_by(Reservation.starts_at, Reservation.table_id)
    )
    return list(db.scalars(query))


def _free_tables(
    tables: list[DiningTable], booked: list[Reservation], start: datetime
) -> list[DiningTable]:
    end = start + rules.DURATION
    busy = {r.table_id for r in booked if r.starts_at < end and r.ends_at > start}
    return [t for t in tables if t.id not in busy]


def alternatives(
    db: Session, start: datetime, party_size: int, current: datetime, limit: int = 3
) -> list[datetime]:
    """Los horarios libres más cercanos del mismo día."""
    if party_size > rules.MAX_PARTY:
        return []
    tables, booked = _tables_for(db, party_size), _reservations_on(db, start.date())
    free = [
        slot
        for slot in rules.day_slots(start.date())
        if rules.check_request(slot, party_size, current) is None
        and _free_tables(tables, booked, slot)
    ]
    return sorted(sorted(free, key=lambda slot: abs(slot - start))[:limit])


def check(db: Session, start: datetime, party_size: int, current: datetime) -> Rejected | None:
    """None significa que hay lugar."""
    reason = rules.check_request(start, party_size, current)
    if reason is None:
        tables, booked = _tables_for(db, party_size), _reservations_on(db, start.date())
        if _free_tables(tables, booked, start):
            return None
        reason = "fully_booked"
    if reason in ("party_too_large", "too_far_ahead"):
        return Rejected(reason, [])
    return Rejected(reason, alternatives(db, start, party_size, current))


def create(
    db: Session,
    *,
    start: datetime,
    party_size: int,
    customer_name: str,
    phone: str,
    notes: str,
    current: datetime,
) -> Reservation | Rejected:
    # Si el agente repite la llamada, se devuelve la reserva que ya existe.
    existing = db.scalar(
        select(Reservation).where(
            Reservation.phone == phone,
            Reservation.starts_at == start,
            Reservation.party_size == party_size,
            Reservation.status == "confirmed",
        )
    )
    if existing:
        return existing

    rejected = check(db, start, party_size, current)
    if rejected:
        return rejected

    booked = _reservations_on(db, start.date())
    for table in _free_tables(_tables_for(db, party_size), booked, start):
        reservation = Reservation(
            code="".join(secrets.choice(CODE_ALPHABET) for _ in range(6)),
            table_id=table.id,
            customer_name=customer_name,
            phone=phone,
            party_size=party_size,
            starts_at=start,
            ends_at=start + rules.DURATION,
            notes=notes,
        )
        try:
            # Si alguien ganó esta mesa hace un instante, PostgreSQL rechaza la
            # inserción y probamos con la siguiente.
            with db.begin_nested():
                db.add(reservation)
        except IntegrityError:
            continue
        db.commit()
        return reservation

    db.rollback()
    return Rejected("fully_booked", alternatives(db, start, party_size, current))


def calendar(db: Session, day: date) -> tuple[list[DiningTable], list[Reservation]]:
    tables = list(db.scalars(select(DiningTable).order_by(DiningTable.id)))
    return tables, _reservations_on(db, day)


def daily_counts(db: Session, first: date, days: int) -> dict[date, int]:
    local_day = func.date(func.timezone(rules.TZ.key, Reservation.starts_at))
    start = rules.local(first, datetime.min.time())
    end = rules.local(first + timedelta(days=days), datetime.min.time())
    query = (
        select(local_day, func.count())
        .where(
            Reservation.status == "confirmed",
            Reservation.starts_at >= start,
            Reservation.starts_at < end,
        )
        .group_by(local_day)
    )
    return {day: count for day, count in db.execute(query)}
