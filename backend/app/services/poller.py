from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.scan_event import ShipmentScanEvent
from app.models.shipment import Shipment
from app.schemas.shipment import SyncTriggerOut
from app.services.delhivery_client import DelhiveryClient, ParsedShipment


def _awbs_to_sync(db: Session) -> list[str]:
    settings = get_settings()
    configured = [
        awb.strip()
        for awb in settings.delhivery_track_awbs.split(",")
        if awb.strip()
    ]
    existing = list(db.scalars(select(Shipment.awb)).all())
    merged = list(dict.fromkeys([*configured, *existing]))
    return merged


def _upsert_shipment(db: Session, parsed: ParsedShipment) -> None:
    stmt = (
        insert(Shipment)
        .values(
            awb=parsed.awb,
            status=parsed.status,
            status_type=parsed.status_type,
            origin=parsed.origin,
            destination=parsed.destination,
            consignee_name=parsed.consignee_name,
            last_scan_at=parsed.last_scan_at,
            last_location=parsed.last_location,
            remarks=parsed.remarks,
        )
        .on_conflict_do_update(
            index_elements=[Shipment.awb],
            set_={
                "status": parsed.status,
                "status_type": parsed.status_type,
                "origin": parsed.origin,
                "destination": parsed.destination,
                "consignee_name": parsed.consignee_name,
                "last_scan_at": parsed.last_scan_at,
                "last_location": parsed.last_location,
                "remarks": parsed.remarks,
            },
        )
    )
    db.execute(stmt)


def _append_scan_events(db: Session, parsed: ParsedShipment) -> tuple[int, int]:
    inserted = 0
    skipped = 0
    for scan in parsed.scans:
        stmt = (
            insert(ShipmentScanEvent)
            .values(
                awb=parsed.awb,
                status=scan.status,
                scan_timestamp=scan.scan_timestamp,
                location=scan.location,
                instructions=scan.instructions,
                status_type=scan.status_type,
            )
            .on_conflict_do_nothing(
                constraint="uq_shipment_scan_events_awb_status_ts",
            )
        )
        result = db.execute(stmt)
        if result.rowcount and result.rowcount > 0:
            inserted += 1
        else:
            skipped += 1
    return inserted, skipped


def run_tracking_sync(db: Session, client: DelhiveryClient | None = None) -> SyncTriggerOut:
    client = client or DelhiveryClient()
    awbs = _awbs_to_sync(db)
    if not awbs:
        return SyncTriggerOut(
            synced=0,
            inserted_events=0,
            skipped_duplicates=0,
            errors=["No AWBs configured. Set DELHIVERY_TRACK_AWBS or seed shipments."],
        )

    errors: list[str] = []
    synced = 0
    inserted_events = 0
    skipped_duplicates = 0

    # Delhivery allows up to 50 waybills per request.
    chunk_size = 50
    for i in range(0, len(awbs), chunk_size):
        chunk = awbs[i : i + chunk_size]
        try:
            parsed_list = client.track_waybills(chunk)
        except Exception as exc:  # noqa: BLE001 — collect per-batch errors for ops UI
            errors.append(f"{','.join(chunk)}: {exc}")
            continue

        for parsed in parsed_list:
            _upsert_shipment(db, parsed)
            added, skipped = _append_scan_events(db, parsed)
            inserted_events += added
            skipped_duplicates += skipped
            synced += 1

    db.commit()
    return SyncTriggerOut(
        synced=synced,
        inserted_events=inserted_events,
        skipped_duplicates=skipped_duplicates,
        errors=errors,
    )
