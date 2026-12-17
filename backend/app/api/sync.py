from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.shipment import SyncTriggerOut
from app.services.poller import run_tracking_sync

router = APIRouter(prefix="/api/v1", tags=["sync"])


@router.post("/sync/trigger", response_model=SyncTriggerOut)
def trigger_sync(db: Session = Depends(get_db)) -> SyncTriggerOut:
    return run_tracking_sync(db)
