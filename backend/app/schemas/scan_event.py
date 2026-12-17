from datetime import datetime

from pydantic import BaseModel, ConfigDict


class ScanEventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    awb: str
    status: str
    scan_timestamp: datetime
    location: str | None = None
    instructions: str | None = None
    status_type: str | None = None


class ShipmentHistoryOut(BaseModel):
    awb: str
    status: str | None = None
    events: list[ScanEventOut]
