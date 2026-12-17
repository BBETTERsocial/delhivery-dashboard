"""shipments and shipment_scan_events

Revision ID: 20251217_0001
Revises:
Create Date: 2025-12-17

"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "20251217_0001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "shipments",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("awb", sa.String(length=64), nullable=False),
        sa.Column("status", sa.String(length=128), nullable=False),
        sa.Column("status_type", sa.String(length=64), nullable=True),
        sa.Column("origin", sa.String(length=255), nullable=True),
        sa.Column("destination", sa.String(length=255), nullable=True),
        sa.Column("consignee_name", sa.String(length=255), nullable=True),
        sa.Column("last_scan_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("last_location", sa.String(length=255), nullable=True),
        sa.Column("remarks", sa.Text(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("awb"),
    )
    op.create_index("ix_shipments_awb", "shipments", ["awb"], unique=False)

    op.create_table(
        "shipment_scan_events",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("awb", sa.String(length=64), nullable=False),
        sa.Column("status", sa.String(length=128), nullable=False),
        sa.Column("scan_timestamp", sa.DateTime(timezone=True), nullable=False),
        sa.Column("location", sa.String(length=255), nullable=True),
        sa.Column("instructions", sa.Text(), nullable=True),
        sa.Column("status_type", sa.String(length=64), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "awb",
            "status",
            "scan_timestamp",
            name="uq_shipment_scan_events_awb_status_ts",
        ),
    )
    op.create_index(
        "ix_shipment_scan_events_awb",
        "shipment_scan_events",
        ["awb"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_shipment_scan_events_awb", table_name="shipment_scan_events")
    op.drop_table("shipment_scan_events")
    op.drop_index("ix_shipments_awb", table_name="shipments")
    op.drop_table("shipments")
