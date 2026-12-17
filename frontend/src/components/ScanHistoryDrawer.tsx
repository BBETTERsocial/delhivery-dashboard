"use client";

import { useEffect, useState } from "react";

import {
  fetchShipmentHistory,
  type ScanEvent,
  type ShipmentHistory,
} from "@/lib/api";

type ScanHistoryDrawerProps = {
  awb: string | null;
  onClose: () => void;
};

function formatTimestamp(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

function Timeline({ events }: { events: ScanEvent[] }) {
  if (events.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        No scan events recorded for this AWB yet.
      </p>
    );
  }

  return (
    <ol className="relative space-y-6 border-l border-slate-200 pl-6">
      {events.map((event) => (
        <li key={event.id} className="relative">
          <span className="absolute -left-[1.65rem] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-[#e42527] shadow" />
          <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-medium text-slate-900">{event.status}</p>
              <time className="text-xs text-slate-500">
                {formatTimestamp(event.scan_timestamp)}
              </time>
            </div>
            {event.location ? (
              <p className="mt-1 text-sm text-slate-600">{event.location}</p>
            ) : null}
            {event.instructions ? (
              <p className="mt-1 text-xs text-slate-500">{event.instructions}</p>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

export function ScanHistoryDrawer({ awb, onClose }: ScanHistoryDrawerProps) {
  const open = Boolean(awb);
  const [history, setHistory] = useState<ShipmentHistory | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!awb) {
      setHistory(null);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchShipmentHistory(awb)
      .then((data) => {
        if (!cancelled) setHistory(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setHistory(null);
          setError(err instanceof Error ? err.message : "Failed to load history");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [awb]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close timeline drawer"
        className="absolute inset-0 bg-slate-900/40"
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="scan-history-title"
        className="relative flex h-full w-full max-w-md flex-col bg-slate-50 shadow-2xl"
      >
        <header className="flex items-start justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Scan history
            </p>
            <h2
              id="scan-history-title"
              className="mt-1 text-lg font-semibold text-slate-900"
            >
              {awb}
            </h2>
            {history?.status ? (
              <p className="mt-1 text-sm text-slate-600">
                Current status: {history.status}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-200 px-2 py-1 text-sm text-slate-600 hover:bg-slate-50"
          >
            Close
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {loading ? (
            <p className="text-sm text-slate-500">Loading timeline…</p>
          ) : null}
          {error ? (
            <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          ) : null}
          {!loading && !error && history ? (
            <Timeline events={history.events} />
          ) : null}
        </div>
      </aside>
    </div>
  );
}
