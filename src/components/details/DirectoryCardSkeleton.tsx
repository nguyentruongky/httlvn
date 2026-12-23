export function DirectoryCardSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="space-y-3" aria-label="Đang tải danh sách">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="h-11 w-11 shrink-0 animate-pulse rounded-xl bg-slate-200" />
            <div className="min-w-0 flex-1 space-y-3">
              <div className="h-4 w-3/5 animate-pulse rounded bg-slate-200" />
              <div className="h-3 w-4/5 animate-pulse rounded bg-slate-100" />
              <div className="h-3 w-2/5 animate-pulse rounded bg-slate-100" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
