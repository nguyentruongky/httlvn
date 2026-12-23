import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Church, Users, UserCheck } from "lucide-react";
import { api } from "@/lib/api";
import { LEADERSHIP_MEMBERS } from "@/shared/leadership";
import { HomeSearch } from "@/components/dashboard/HomeSearch";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { KpiStatCard } from "@/components/dashboard/KpiStatCard";
import { LeadershipPanel } from "@/components/dashboard/LeadershipPanel";
import { RegionStatsSection } from "@/components/dashboard/RegionStatsSection";
import { loadHomeDirectory } from "@/lib/home-directory-cache";

const DASHBOARD_CACHE_KEY = "httlvn:dashboard:v4";

function readDashboardCache() {
  if (typeof window === "undefined") return undefined;

  try {
    const cached = window.localStorage.getItem(DASHBOARD_CACHE_KEY);
    return cached ? JSON.parse(cached) : undefined;
  } catch {
    return undefined;
  }
}

export function DashboardPage() {
  const [searching, setSearching] = useState(false);
  const [dashboardReady, setDashboardReady] = useState(false);
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const res = await api.api.dashboard.$get();
      if (!res.ok) throw new Error("Failed to load dashboard");
      const body = await res.json();
      void loadHomeDirectory().catch(() => {});
      setDashboardReady(true);
      return body;
    },
    initialData: readDashboardCache,
    // Always refresh once the page mounts, while the cached snapshot keeps the
    // dashboard visible during the request.
    refetchOnMount: "always",
  });

  useEffect(() => {
    if (!data || typeof window === "undefined") return;

    try {
      window.localStorage.setItem(DASHBOARD_CACHE_KEY, JSON.stringify(data));
    } catch {
      // A full or restricted browser storage must not block the dashboard.
    }
  }, [data]);

  // Cross-highlight between board members and their zone cards. Hover is
  // desktop-only; a tap pins a zone on touch devices until the user taps away.
  const [hoveredZone, setHoveredZone] = useState<number | null>(null);
  const [pinnedZone, setPinnedZone] = useState<number | null>(null);
  const activeZone = hoveredZone ?? pinnedZone;

  useEffect(() => {
    const clearPinnedZone = () => setPinnedZone(null);
    document.addEventListener("click", clearPinnedZone);
    return () => document.removeEventListener("click", clearPinnedZone);
  }, []);

  const toggleZone = (zone: number) =>
    setPinnedZone((current) => (current === zone ? null : zone));

  const summary = data?.summary;
  const regions = data?.regionBreakdown ?? [];
  const leadershipMembers = LEADERSHIP_MEMBERS;

  return (
    <div className="font-inter space-y-6 sm:space-y-8">
      {!searching && <DashboardHeader />}
      <HomeSearch onSearchModeChange={setSearching} dashboardReady={dashboardReady} />
      {!searching && (<>

      {/* KPI Summary Row */}
      <section aria-label="Chỉ số tổng quan" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiStatCard
          label="Tổng cơ sở"
          icon={<Church className="h-5 w-5" />}
          value={isLoading ? "—" : (summary?.totalCongregations ?? 0)}
          description={`${summary?.chiHoiCount ?? 0} Chi hội · ${summary?.diemNhomCount ?? 0} Điểm nhóm · ${summary?.hoiNhanhCount ?? 0} Hội nhánh`}
        />

        <KpiStatCard
          label="Tổng số tín hữu"
          icon={<Users className="h-5 w-5" />}
          iconClassName="bg-emerald-50 text-emerald-600"
          value={
            isLoading
              ? "—"
              : summary?.totalMembers
                ? summary.totalMembers.toLocaleString("vi-VN")
                : "Chưa có dữ liệu"
          }
          description="Theo danh sách kiểm kê 2026"
        />

        <KpiStatCard
          label="Giáo phẩm"
          icon={<UserCheck className="h-5 w-5" />}
          iconClassName="bg-amber-50 text-amber-600"
          value={isLoading ? "—" : `${summary?.totalPastors ?? 0}`}
          description="được phân công tại các Hội Thánh trong khu vực"
        />
      </section>

      <LeadershipPanel
        members={leadershipMembers}
        activeZone={activeZone}
        onHoverZone={setHoveredZone}
        onToggleZone={toggleZone}
      />

      <RegionStatsSection
        regions={regions}
        activeZone={activeZone}
        onHoverZone={setHoveredZone}
        onToggleZone={toggleZone}
      />
      </>)}
    </div>
  );
}
