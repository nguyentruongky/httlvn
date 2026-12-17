import { User } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  zoneNumberFromCode,
  type ZoneInteractions,
} from "@/components/dashboard/zones";

export type RegionBreakdownItem = {
  code: string;
  name: string;
  areaDescription: string;
  chiHoiCount: number;
  diemNhomCount: number;
  hoiNhanhCount: number;
  memberCount: number;
  coordinatorName: string | null;
};

export function RegionStatCard({
  region,
  activeZone,
  onHoverZone,
  onToggleZone,
}: { region: RegionBreakdownItem } & ZoneInteractions) {
  const zoneNumber = zoneNumberFromCode(region.code);
  const highlighted = zoneNumber !== null && activeZone === zoneNumber;
  const hasMemberCount = region.memberCount > 0;

  return (
    <div
      onMouseEnter={zoneNumber !== null ? () => onHoverZone(zoneNumber) : undefined}
      onMouseLeave={zoneNumber !== null ? () => onHoverZone(null) : undefined}
      onClick={
        zoneNumber !== null
          ? (event) => {
              event.stopPropagation();
              onToggleZone(zoneNumber);
            }
          : undefined
      }
      className={cn(
        "flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-200 sm:p-5",
        zoneNumber !== null && "cursor-pointer",
        highlighted &&
          "-translate-y-0.5 border-indigo-400 bg-indigo-50/40 shadow-md ring-2 ring-indigo-500/15",
      )}
    >
      <div>
        <h3 className="mb-2.5 min-w-0 text-base font-bold text-slate-900 break-words">
          {region.name}
        </h3>

        <p
          className="line-clamp-2 min-h-10 text-xs leading-relaxed text-slate-500 sm:text-sm"
          title={region.areaDescription}
        >
          {region.areaDescription}
        </p>

        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4 text-center">
          <div className="min-w-0 rounded-xl bg-slate-50 p-2">
            <div className="text-base font-bold text-slate-900 tabular-nums sm:text-lg">
              {region.chiHoiCount}
            </div>
            <div className="mt-0.5 text-xs font-medium text-slate-500">
              Chi hội
            </div>
          </div>
          <div className="min-w-0 rounded-xl bg-slate-50 p-2">
            <div className="text-base font-bold text-slate-900 tabular-nums sm:text-lg">
              {region.diemNhomCount + region.hoiNhanhCount}
            </div>
            <div className="mt-0.5 text-xs font-medium text-slate-500">
              ĐN & HN
            </div>
          </div>
          <div
            className={cn(
              "min-w-0 rounded-xl p-2",
              hasMemberCount ? "bg-indigo-50/70" : "bg-slate-50",
            )}
          >
            <div
              className={cn(
                "text-base font-bold tabular-nums sm:text-lg",
                hasMemberCount ? "text-indigo-600" : "text-slate-400",
              )}
            >
              {hasMemberCount ? region.memberCount.toLocaleString("vi-VN") : "—"}
            </div>
            <div
              className={cn(
                "mt-0.5 text-xs font-medium",
                hasMemberCount ? "text-indigo-600/80" : "text-slate-400",
              )}
            >
              Tín hữu
            </div>
          </div>
        </div>
      </div>

      {region.coordinatorName && (
        <div className="mt-4 flex min-w-0 items-center gap-2.5 border-t border-slate-100 pt-3">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600">
            <User className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0 text-xs font-semibold leading-snug text-slate-800 break-words">
            {region.coordinatorName}
          </div>
        </div>
      )}
    </div>
  );
}
