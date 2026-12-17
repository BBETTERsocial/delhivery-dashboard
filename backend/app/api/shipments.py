from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.scan_event import ShipmentScanEvent
from app.models.shipment import Shipment
from app.schemas.scan_event import ScanEventOut, ShipmentHistoryOut
from app.schemas.shipment import ShipmentListOut, ShipmentOut

router = APIRouter(prefix="/api/v1", tags=["shipments"])


def _shipments_filters(status: str | None, search: str | None):
    filters = []
    if status:
        filters.append(Shipment.status.ilike(f"%{status}%"))
    if search:
        pattern = f"%{search}%"
        filters.append(
            or_(
                Shipment.awb.ilike(pattern),
                Shipment.consignee_name.ilike(pattern),
                Shipment.destination.ilike(pattern),
                Shipment.origin.ilike(pattern),
            )
        )
    return filters


@router.get("/shipments", response_model=ShipmentListOut)
def list_shipments(
    status: str | None = Query(default=None),
    search: str | None = Query(default=None),
    limit: int = Query(default=20, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> ShipmentListOut:
    filters = _shipments_filters(status, search)

    count_stmt = select(func.count()).select_from(Shipment)
    list_stmt = select(Shipment).order_by(Shipment.updated_at.desc())
    for clause in filters:
        count_stmt = count_stmt.where(clause)
        list_stmt = list_stmt.where(clause)

    total = int(db.scalar(count_stmt) or 0)
    items = list(db.scalars(list_stmt.offset(offset).limit(limit)).all())

    return ShipmentListOut(
        items=[ShipmentOut.model_validate(item) for item in items],
        total=total,
        limit=limit,
        offset=offset,
    )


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
