"""Initial schema — creates all VoltTwin tables.

Revision ID: 001
Revises: 
Create Date: 2024-01-01 00:00:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

# revision identifiers
revision: str = "001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ──────────────────────────────────────
    # user_profiles
    # ──────────────────────────────────────
    op.create_table(
        "user_profiles",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            server_default=sa.text("gen_random_uuid()"),
        ),
        sa.Column("full_name", sa.String(255), nullable=True),
        sa.Column("role", sa.String(50), nullable=False, server_default="ev_owner"),
        sa.Column("organization", sa.String(255), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )

    # ──────────────────────────────────────
    # vehicles
    # ──────────────────────────────────────
    op.create_table(
        "vehicles",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            server_default=sa.text("gen_random_uuid()"),
        ),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("user_profiles.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("make", sa.String(100), nullable=False),
        sa.Column("model", sa.String(100), nullable=False),
        sa.Column("year", sa.Integer(), nullable=True),
        sa.Column("vin", sa.String(50), nullable=True, unique=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )
    op.create_index("ix_vehicles_user_id", "vehicles", ["user_id"])

    # ──────────────────────────────────────
    # batteries
    # ──────────────────────────────────────
    op.create_table(
        "batteries",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            server_default=sa.text("gen_random_uuid()"),
        ),
        sa.Column(
            "vehicle_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("vehicles.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("chemistry", sa.String(20), nullable=False, server_default="NMC"),
        sa.Column("nominal_capacity_kwh", sa.Float(), nullable=False),
        sa.Column("manufacture_date", sa.DateTime(timezone=True), nullable=True),
        sa.Column("cycle_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("health_score", sa.Float(), nullable=False, server_default="100.0"),
        sa.Column("soh", sa.Float(), nullable=False, server_default="100.0"),
        sa.Column("soc", sa.Float(), nullable=False, server_default="80.0"),
        sa.Column("status", sa.String(30), nullable=False, server_default="normal"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )
    op.create_index("ix_batteries_vehicle_id", "batteries", ["vehicle_id"])

    # ──────────────────────────────────────
    # telemetry
    # ──────────────────────────────────────
    op.create_table(
        "telemetry",
        sa.Column("id", sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column(
            "battery_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("batteries.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("timestamp", sa.DateTime(timezone=True), nullable=False),
        sa.Column("voltage", sa.Float(), nullable=False),
        sa.Column("current", sa.Float(), nullable=False),
        sa.Column("temperature", sa.Float(), nullable=False),
        sa.Column("soc", sa.Float(), nullable=False),
        sa.Column("soh", sa.Float(), nullable=False),
        sa.Column("power_kw", sa.Float(), nullable=False),
        sa.Column("internal_resistance", sa.Float(), nullable=False),
        sa.Column("cycle_count", sa.Integer(), nullable=False, server_default="0"),
    )
    op.create_index("ix_telemetry_timestamp", "telemetry", ["timestamp"])
    op.create_index(
        "ix_telemetry_battery_id_timestamp",
        "telemetry",
        ["battery_id", "timestamp"],
    )

    # ──────────────────────────────────────
    # predictions
    # ──────────────────────────────────────
    op.create_table(
        "predictions",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            server_default=sa.text("gen_random_uuid()"),
        ),
        sa.Column(
            "battery_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("batteries.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "predicted_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.Column("predicted_soh_30d", sa.Float(), nullable=False),
        sa.Column("predicted_soh_90d", sa.Float(), nullable=False),
        sa.Column("predicted_soh_180d", sa.Float(), nullable=False),
        sa.Column("rul_days", sa.Integer(), nullable=False),
        sa.Column("confidence", sa.Float(), nullable=False),
        sa.Column("model_version", sa.String(20), nullable=False, server_default="v1.0"),
    )
    op.create_index("ix_predictions_battery_id", "predictions", ["battery_id"])

    # ──────────────────────────────────────
    # alerts
    # ──────────────────────────────────────
    op.create_table(
        "alerts",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            server_default=sa.text("gen_random_uuid()"),
        ),
        sa.Column(
            "battery_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("batteries.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("alert_type", sa.String(100), nullable=False),
        sa.Column("severity", sa.String(20), nullable=False, server_default="medium"),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("is_read", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )
    op.create_index("ix_alerts_battery_id", "alerts", ["battery_id"])
    op.create_index("ix_alerts_is_read", "alerts", ["is_read"])

    # ──────────────────────────────────────
    # simulations
    # ──────────────────────────────────────
    op.create_table(
        "simulations",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            server_default=sa.text("gen_random_uuid()"),
        ),
        sa.Column(
            "battery_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("batteries.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("user_profiles.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("scenario_type", sa.String(50), nullable=False),
        sa.Column("parameters", postgresql.JSON(), nullable=False),
        sa.Column("results", postgresql.JSON(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )
    op.create_index("ix_simulations_battery_id", "simulations", ["battery_id"])
    op.create_index("ix_simulations_user_id", "simulations", ["user_id"])


def downgrade() -> None:
    op.drop_table("simulations")
    op.drop_table("alerts")
    op.drop_table("predictions")
    op.drop_table("telemetry")
    op.drop_table("batteries")
    op.drop_table("vehicles")
    op.drop_table("user_profiles")
