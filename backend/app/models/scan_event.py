from datetime import datetime

from sqlalchemy import DateTime, String, Text, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class ShipmentScanEvent(Base):
    __tablename__ = "shipment_scan_events"
    __table_args__ = (
        UniqueConstraint(
            "awb",
            "status",
            "scan_timestamp",
            name="uq_shipment_scan_events_awb_status_ts",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    awb: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    status: Mapped[str] = mapped_column(String(128), nullable=False)
    scan_timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    location: Mapped[str | None] = mapped_column(String(255), nullable=True)
    instructions: Mapped[str | None] = mapped_column(Text, nullable=True)
    status_type: Mapped[str | None] = mapped_column(String(64), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
