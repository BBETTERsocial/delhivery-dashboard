"use client";

import { useCallback, useEffect, useState } from "react";

import { ScanHistoryDrawer } from "@/components/ScanHistoryDrawer";
import {
  fetchShipments,
  triggerSync,
  type Shipment,
  type SyncTriggerResult,
} from "@/lib/api";

function formatTimestamp(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export function OrdersPanel() {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<SyncTriggerResult | null>(null);
  const [selectedAwb, setSelectedAwb] = useState<string | null>(null);

  const loadShipments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchShipments();
      setShipments(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load shipments");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadShipments();
  }, [loadShipments]);

  const onSync = async () => {
    setSyncing(true);
    setSyncResult(null);
    try {
      const result = await triggerSync();
      setSyncResult(result);
      await loadShipments();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Orders
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Open a shipment to view the append-only scan history timeline.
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
          No shipments yet. Set <code>DELHIVERY_TRACK_AWBS</code> and click Sync
          Now.
        </div>
      ) : null}

      {shipments.length > 0 ? (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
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
                  <td className="px-4 py-3 text-slate-700">{shipment.status}</td>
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

      <ScanHistoryDrawer
        awb={selectedAwb}
        onClose={() => setSelectedAwb(null)}
      />
    </div>
  );
}
