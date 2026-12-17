const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export function getApiUrl(path = ""): string {
  const base = API_URL.replace(/\/$/, "");
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${base}${normalized}`;
}

export async function apiFetch<T = unknown>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(getApiUrl(path), {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `API ${response.status}: ${detail || response.statusText}`,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export type HealthResponse = {
  status: string;
  database: string;
  redis: string;
};

export type Shipment = {
  id: number;
  awb: string;
  status: string;
  status_type: string | null;
  origin: string | null;
  destination: string | null;
  consignee_name: string | null;
  last_scan_at: string | null;
  last_location: string | null;
  updated_at: string;
};

export type ShipmentListResponse = {
  items: Shipment[];
  total: number;
  limit: number;
  offset: number;
};

export type ScanEvent = {
  id: number;
  awb: string;
  status: string;
  scan_timestamp: string;
  location: string | null;
  instructions: string | null;
  status_type: string | null;
};

export type ShipmentHistory = {
  awb: string;
  status: string | null;
  events: ScanEvent[];
};

export type SyncTriggerResult = {
  synced: number;
  inserted_events: number;
  skipped_duplicates: number;
  errors: string[];
};

export function fetchHealth(): Promise<HealthResponse> {
  return apiFetch<HealthResponse>("/api/healthz");
}

export function fetchShipments(params?: {
  search?: string;
  status?: string;
  limit?: number;
  offset?: number;
}): Promise<ShipmentListResponse> {
  const query = new URLSearchParams();
  if (params?.search) query.set("search", params.search);
  if (params?.status) query.set("status", params.status);
  if (params?.limit != null) query.set("limit", String(params.limit));
  if (params?.offset != null) query.set("offset", String(params.offset));
  const qs = query.toString();
  return apiFetch<ShipmentListResponse>(
    `/api/v1/shipments${qs ? `?${qs}` : ""}`,
  );
}

export function fetchShipmentHistory(awb: string): Promise<ShipmentHistory> {
  return apiFetch<ShipmentHistory>(
    `/api/v1/shipments/${encodeURIComponent(awb)}/history`,
  );
}

export function triggerSync(): Promise<SyncTriggerResult> {
  return apiFetch<SyncTriggerResult>("/api/v1/sync/trigger", { method: "POST" });
}
