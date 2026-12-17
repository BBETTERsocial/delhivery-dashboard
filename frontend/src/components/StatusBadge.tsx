const STATUS_STYLES: { match: RegExp; className: string }[] = [
  {
    match: /delivered|dto/i,
    className: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  },
  {
    match: /ofd|out for delivery/i,
    className: "bg-sky-50 text-sky-700 ring-sky-200",
  },
  {
    match: /in transit|dispatched|manifest|picked|pending pickup/i,
    className: "bg-amber-50 text-amber-800 ring-amber-200",
  },
  {
    match: /rto|returned|undelivered|failed|cancel/i,
    className: "bg-red-50 text-red-700 ring-red-200",
  },
  {
    match: /pending|open|created/i,
    className: "bg-slate-100 text-slate-700 ring-slate-200",
  },
];

function styleForStatus(status: string): string {
  for (const entry of STATUS_STYLES) {
    if (entry.match.test(status)) return entry.className;
  }
  return "bg-slate-100 text-slate-700 ring-slate-200";
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex max-w-full items-center truncate rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${styleForStatus(status)}`}
      title={status}
    >
      {status}
    </span>
  );
}
