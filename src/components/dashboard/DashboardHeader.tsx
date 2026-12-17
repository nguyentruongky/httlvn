export function DashboardHeader() {
  return (
    <header className="space-y-2">
      <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-tight break-words sm:text-2xl">
        Tổng quan Hội Thánh khu vực TP.HCM
      </h1>
      <p className="text-sm text-slate-500 leading-relaxed break-words max-w-2xl">
        Thống kê các Hội Thánh thuộc khu vực I–VI, bao gồm cơ sở tại Đồng Nai và
        Tây Ninh
      </p>
      <div className="pt-0.5">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Cập nhật: 11/2026
        </span>
      </div>
    </header>
  );
}
