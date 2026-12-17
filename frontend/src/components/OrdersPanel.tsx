"use client";

import { useCallback, useEffect, useState } from "react";

import { ScanHistoryDrawer } from "@/components/ScanHistoryDrawer";
import { StatusBadge } from "@/components/StatusBadge";
import {
  fetchShipments,
  triggerSync,
  type Shipment,
  type SyncTriggerResult,
} from "@/lib/api";

const PAGE_SIZE = 20;

const STATUS_FILTERS = [
  { value: "", label: "All statuses" },
  { value: "Delivered", label: "Delivered" },
  { value: "In Transit", label: "In Transit" },
  { value: "Pending", label: "Pending" },
  { value: "OFD", label: "Out for Delivery" },
  { value: "RTO", label: "RTO" },
] as const;

function formatTimestamp(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export function OrdersPanel() {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<SyncTriggerResult | null>(null);
  const [selectedAwb, setSelectedAwb] = useState<string | null>(null);

  const loadShipments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchShipments({
        search: search || undefined,
        status: status || undefined,
        limit: PAGE_SIZE,
        offset: page * PAGE_SIZE,
      });
      setShipments(data.items);
      setTotal(data.total);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load shipments");
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    void loadShipments();
  }, [loadShipments]);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      setPage(0);
      setSearch(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(handle);
  }, [searchInput]);

  const onSync = async () => {
    setSyncing(true);
    setSyncResult(null);
    try {
      const result = await triggerSync();
      setSyncResult(result);
      if (page === 0) {
        await loadShipments();
      } else {
        setPage(0);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setSyncing(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const canPrev = page > 0;
  const canNext = (page + 1) * PAGE_SIZE < total;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Orders
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Live shipments snapshot with search, status filters, and sync.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void onSync()}
          disabled={syncing}
          className="rounded-md bg-[#e42527] px-4 py-2 text-sm font-medium text-white hover:bg-[#c61f21] disabled:opacity-60"
        >
          {syncing ? "Syncing…" : "Sync Now"}
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          type="search"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Search AWB, consignee, destination…"
          className="min-w-[220px] flex-1 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none ring-[#e42527] placeholder:text-slate-400 focus:ring-2"
        />
        <select
          value={status}
          onChange={(event) => {
            setPage(0);
            setStatus(event.target.value);
          }}
          className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none ring-[#e42527] focus:ring-2"
        >
          {STATUS_FILTERS.map((option) => (
            <option key={option.label} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {syncResult ? (
        <p className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600">
          Synced {syncResult.synced} shipment(s) · inserted{" "}
          {syncResult.inserted_events} event(s) · skipped{" "}
          {syncResult.skipped_duplicates} duplicate(s)
          {syncResult.errors.length
            ? ` · errors: ${syncResult.errors.join("; ")}`
            : ""}
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm text-slate-500">Loading shipments…</p>
      ) : null}
      {error ? (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      {!loading && !error && shipments.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          No shipments match these filters. Set{" "}
          <code>DELHIVERY_TRACK_AWBS</code> and click Sync Now, or clear search.
        </div>
      ) : null}

      {shipments.length > 0 ? (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">AWB</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Destination</th>
                <th className="px-4 py-3 font-medium">Last scan</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {shipments.map((shipment) => (
                <tr key={shipment.id} className="border-t border-slate-100">
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {shipment.awb}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={shipment.status} />
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {shipment.destination ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {formatTimestamp(shipment.last_scan_at)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedAwb(shipment.awb)}
                      className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Timeline
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {!loading && total > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
          <p>
            Showing {page * PAGE_SIZE + 1}–
            {Math.min((page + 1) * PAGE_SIZE, total)} of {total}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!canPrev}
              onClick={() => setPage((current) => Math.max(0, current - 1))}
              className="rounded-md border border-slate-200 bg-white px-3 py-1.5 disabled:opacity-40"
            >
              Previous
            </button>
            <span>
              Page {page + 1} / {totalPages}
            </span>
            <button
              type="button"
              disabled={!canNext}
              onClick={() => setPage((current) => current + 1)}
              className="rounded-md border border-slate-200 bg-white px-3 py-1.5 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      ) : null}

      <ScanHistoryDrawer
        awb={selectedAwb}
        onClose={() => setSelectedAwb(null)}
      />
    </div>
  );
}
