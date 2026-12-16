export function Navbar() {
  return (
    <header className="flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 lg:px-6">
      <div className="flex items-center gap-3">
        <span className="text-lg font-semibold tracking-tight text-[#e42527]">
          delhivery
        </span>
        <span className="hidden text-sm text-slate-500 sm:inline">
          One Logistics Command Center
        </span>
      </div>
      <div className="text-sm text-slate-500">Internal Ops</div>
    </header>
  );
}
