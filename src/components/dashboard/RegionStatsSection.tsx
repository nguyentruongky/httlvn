import {
  RegionStatCard,
  type RegionBreakdownItem,
} from "@/components/dashboard/RegionStatCard";
import type { ZoneInteractions } from "@/components/dashboard/zones";

export function RegionStatsSection({
  regions,
  activeZone,
  onHoverZone,
  onToggleZone,
}: { regions: RegionBreakdownItem[] } & ZoneInteractions) {
  return (
    <section aria-label="Thống kê theo khu vực" className="space-y-3.5">
      <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
        Thống kê theo khu vực
      </h2>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {regions.map((region) => (
          <RegionStatCard
            key={region.code}
            region={region}
            activeZone={activeZone}
            onHoverZone={onHoverZone}
            onToggleZone={onToggleZone}
          />
        ))}
      </div>
    </section>
  );
}
