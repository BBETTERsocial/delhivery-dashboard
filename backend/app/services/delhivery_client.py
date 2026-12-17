from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from typing import Any

import httpx

from app.core.config import get_settings


@dataclass
class ParsedScan:
    status: str
    scan_timestamp: datetime
    location: str | None = None
    instructions: str | None = None
    status_type: str | None = None


@dataclass
class ParsedShipment:
    awb: str
    status: str
    status_type: str | None = None
    origin: str | None = None
    destination: str | None = None
    consignee_name: str | None = None
    last_scan_at: datetime | None = None
    last_location: str | None = None
    remarks: str | None = None
    scans: list[ParsedScan] = field(default_factory=list)


def _parse_datetime(value: Any) -> datetime | None:
    if value is None or value == "":
        return None
    if isinstance(value, datetime):
        return value
    text = str(value).strip()
    for fmt in (
        "%Y-%m-%dT%H:%M:%S.%f",
        "%Y-%m-%dT%H:%M:%S",
        "%Y-%m-%d %H:%M:%S.%f",
        "%Y-%m-%d %H:%M:%S",
    ):
        try:
            return datetime.strptime(text, fmt)
        except ValueError:
            continue
    try:
        return datetime.fromisoformat(text.replace("Z", "+00:00"))
    except ValueError:
        return None


def parse_shipment_payload(shipment: dict[str, Any], fallback_awb: str) -> ParsedShipment:
    status_block = shipment.get("Status") or {}
    scans_raw = shipment.get("Scans") or []
    parsed_scans: list[ParsedScan] = []

    for item in scans_raw:
        detail = item.get("ScanDetail") if isinstance(item, dict) else None
        if not isinstance(detail, dict):
            continue
        status = str(detail.get("Scan") or detail.get("Status") or "Unknown")
        ts = _parse_datetime(detail.get("ScanDateTime") or detail.get("StatusDateTime"))
        if ts is None:
            continue
        parsed_scans.append(
            ParsedScan(
                status=status,
                scan_timestamp=ts,
                location=detail.get("ScannedLocation") or detail.get("StatusLocation"),
                instructions=detail.get("Instructions") or detail.get("StatusCode"),
                status_type=detail.get("ScanType") or detail.get("StatusType"),
            )
        )

    parsed_scans.sort(key=lambda s: s.scan_timestamp)
    last = parsed_scans[-1] if parsed_scans else None

    return ParsedShipment(
        awb=str(shipment.get("AWB") or fallback_awb),
        status=str(status_block.get("Status") or (last.status if last else "Unknown")),
        status_type=status_block.get("StatusType") or status_block.get("StatusCode"),
        origin=shipment.get("Origin") or shipment.get("PickupLocation"),
        destination=shipment.get("Destination"),
        consignee_name=(shipment.get("Consignee") or {}).get("Name")
        if isinstance(shipment.get("Consignee"), dict)
        else shipment.get("ConsigneeName"),
        last_scan_at=_parse_datetime(status_block.get("StatusDateTime"))
        or (last.scan_timestamp if last else None),
        last_location=status_block.get("StatusLocation")
        or (last.location if last else None),
        remarks=status_block.get("Instructions"),
        scans=parsed_scans,
    )


class DelhiveryClient:
    def __init__(self) -> None:
        settings = get_settings()
        self.base_url = settings.delhivery_api_base_url.rstrip("/")
        self.token = settings.delhivery_api_token
        self.timeout = settings.delhivery_timeout_seconds

    def track_waybills(self, awbs: list[str]) -> list[ParsedShipment]:
        if not awbs:
            return []
        if not self.token:
            raise RuntimeError("DELHIVERY_API_TOKEN is not configured")

        params = {"waybill": ",".join(awbs)}
        headers = {
            "Authorization": f"Token {self.token}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        }
        url = f"{self.base_url}/api/v1/packages/json/"

        with httpx.Client(timeout=self.timeout) as client:
            response = client.get(url, params=params, headers=headers)
            response.raise_for_status()
            payload = response.json()

        results: list[ParsedShipment] = []
        for entry in payload.get("ShipmentData") or []:
            shipment = entry.get("Shipment") if isinstance(entry, dict) else None
            if not isinstance(shipment, dict):
                continue
            awb = str(shipment.get("AWB") or "")
            results.append(parse_shipment_payload(shipment, awb))
        return results
