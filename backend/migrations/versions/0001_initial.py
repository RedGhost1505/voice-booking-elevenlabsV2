"""Mesas y reservas, con la restricción que impide reservas dobles."""

import sqlalchemy as sa
from alembic import op

revision = "0001"
down_revision = None

CAPACITIES = [2, 2, 2, 2, 4, 4, 4, 4, 6, 6]


def upgrade() -> None:
    tables = op.create_table(
        "dining_tables",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("name", sa.String(20), nullable=False, unique=True),
        sa.Column("capacity", sa.SmallInteger, nullable=False),
    )
    op.create_table(
        "reservations",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("code", sa.String(6), nullable=False, unique=True),
        sa.Column("table_id", sa.Integer, sa.ForeignKey("dining_tables.id"), nullable=False),
        sa.Column("customer_name", sa.String(80), nullable=False),
        sa.Column("phone", sa.String(20), nullable=False),
        sa.Column("party_size", sa.SmallInteger, nullable=False),
        sa.Column("starts_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("ends_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("notes", sa.Text, nullable=False, server_default=""),
        sa.Column("status", sa.String(12), nullable=False, server_default="confirmed"),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
        ),
        sa.CheckConstraint("party_size > 0", name="party_size_positive"),
        sa.CheckConstraint("ends_at > starts_at", name="ends_after_start"),
        sa.CheckConstraint("status IN ('confirmed', 'cancelled')", name="valid_status"),
    )
    # Dos reservas confirmadas no pueden compartir mesa si sus horarios se cruzan.
    op.execute("CREATE EXTENSION IF NOT EXISTS btree_gist")
    op.execute(
        """
        ALTER TABLE reservations ADD CONSTRAINT no_double_booking
        EXCLUDE USING gist (table_id WITH =, tstzrange(starts_at, ends_at) WITH &&)
        WHERE (status = 'confirmed')
        """
    )
    op.bulk_insert(
        tables,
        [{"id": n, "name": f"Mesa {n}", "capacity": c} for n, c in enumerate(CAPACITIES, 1)],
    )


def downgrade() -> None:
    op.drop_table("reservations")
    op.drop_table("dining_tables")
