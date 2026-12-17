from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.scan_event import ShipmentScanEvent
from app.models.shipment import Shipment
from app.schemas.scan_event import ScanEventOut, ShipmentHistoryOut
from app.schemas.shipment import ShipmentOut

router = APIRouter(prefix="/api/v1", tags=["shipments"])


@router.get("/shipments", response_model=list[ShipmentOut])
def list_shipments(
    status: str | None = Query(default=None),
    search: str | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> list[Shipment]:
    stmt = select(Shipment).order_by(Shipment.updated_at.desc())
    if status:
        stmt = stmt.where(Shipment.status.ilike(status))
    if search:
        pattern = f"%{search}%"
        stmt = stmt.where(
            (Shipment.awb.ilike(pattern))
            | (Shipment.consignee_name.ilike(pattern))
            | (Shipment.destination.ilike(pattern))
        )
    stmt = stmt.offset(offset).limit(limit)
    return list(db.scalars(stmt).all())


@router.get("/shipments/{awb}/history", response_model=ShipmentHistoryOut)
def shipment_history(awb: str, db: Session = Depends(get_db)) -> ShipmentHistoryOut:
    shipment = db.scalar(select(Shipment).where(Shipment.awb == awb))
    events = list(
        db.scalars(
            select(ShipmentScanEvent)
            .where(ShipmentScanEvent.awb == awb)
            .order_by(ShipmentScanEvent.scan_timestamp.asc())
        ).all()
    )
    if shipment is None and not events:
        raise HTTPException(status_code=404, detail=f"No history for AWB {awb}")

    return ShipmentHistoryOut(
        awb=awb,
        status=shipment.status if shipment else None,
        events=[ScanEventOut.model_validate(event) for event in events],
    )
