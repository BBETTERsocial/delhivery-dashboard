from datetime import datetime

from pydantic import BaseModel, ConfigDict


class ShipmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    awb: str
    status: str
    status_type: str | None = None
    origin: str | None = None
    destination: str | None = None
    consignee_name: str | None = None
    last_scan_at: datetime | None = None
    last_location: str | None = None
    updated_at: datetime


class ShipmentListOut(BaseModel):
    items: list[ShipmentOut]
    total: int
    limit: int
    offset: int


class SyncTriggerOut(BaseModel):
    synced: int
    inserted_events: int
    skipped_duplicates: int
    errors: list[str] = []
