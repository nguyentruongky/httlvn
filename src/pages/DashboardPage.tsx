import React, { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  Church,
  Users,
  MapPin,
  Layers,
  ArrowUpRight,
  Database,
  HardDrive,
  Shield,
  Map,
  UserIcon,
  UserCog,
} from "lucide-react";
import { api } from "@/lib/api";
import { Card, CardStat } from "@/components/ui/card";

const DASHBOARD_CACHE_KEY = "httlvn:dashboard:v1";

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
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const res = await api.api.dashboard.$get();
      if (!res.ok) throw new Error("Failed to load dashboard");
      return res.json();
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

  const summary = data?.summary;
  const regions = data?.regionBreakdown ?? [];
  const levels = data?.governanceLevels ?? [];
  const leadershipMembers = data?.leadershipMembers ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-tight">
            Tổng quan Hội Thánh khu vực TP.HCM
          </h1>
          <p className="text-sm text-slate-500 mt-1 leading-snug">
            Thống kê hợp nhất sau sáp nhập địa giới hành chính 2026 (Khu vực I –
            VI)
          </p>
        </div>

        {data && (
          <div className="inline-flex items-center gap-1.5 self-start rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm">
            {data.mode === "postgres" ? (
              <>
                <Database className="h-3.5 w-3.5 text-emerald-600" />
                <span>PostgreSQL Live</span>
              </>
            ) : (
              <>
                <HardDrive className="h-3.5 w-3.5 text-indigo-600" />
                <span>172 Cơ Sở Đã Nạp Sẵn</span>
              </>
            )}
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-4">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Tổng cơ sở</span>
            <Church className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2.5 text-xl font-bold text-slate-900 leading-tight">
            {isLoading ? "—" : (summary?.totalCongregations ?? 0)}
          </p>
          <p className="mt-1 text-base text-slate-500 leading-snug">
            {summary?.chiHoiCount ?? 0} Chi hội · {summary?.diemNhomCount ?? 0}{" "}
            Điểm nhóm · {summary?.hoiNhanhCount ?? 0} Hội nhánh
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Tổng số tín hữu</span>
            <Users className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2.5 text-xl font-bold text-slate-900 leading-tight">
            {isLoading
              ? "—"
              : (summary?.totalMembers ?? 0).toLocaleString("vi-VN")}
          </p>
          <p className="mt-1 text-base text-emerald-700 font-medium leading-snug">
            Theo danh sách kiểm kê 2026
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Tự lập / Tự dưỡng</span>
            <Shield className="h-4 w-4 text-sky-600" />
          </div>
          <p className="mt-2.5 text-xl font-bold text-slate-900 leading-tight">
            {isLoading
              ? "—"
              : `${summary?.tuLapCount ?? 0} / ${summary?.tuDuongCount ?? 0}`}
          </p>
          <p className="mt-1 text-base text-slate-500 leading-snug">
            {summary?.chinhThucCount ?? 0} Chính thức ·{" "}
            {summary?.noiBoCount ?? 0} Nội bộ
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Giáo phẩm</span>
            <UserCog className="h-4 w-4 text-violet-600" />
          </div>
          <p className="mt-2.5 text-xl font-bold text-slate-900 leading-tight">
            {isLoading ? "—" : `${summary?.totalPastors ?? 0}`}
          </p>
          <p className="mt-1 text-base text-slate-500 leading-snug">
            {summary?.totalDepartments ?? 8} Mục sư trí sự và quả phụ Mục
            sư/Truyền đạo
          </p>
        </Card>
      </div>

      {leadershipMembers.length > 0 && (
        <Card className="p-4">
          <div className="mb-3 flex items-center gap-2">
            <UserCog className="h-4 w-4 text-indigo-600" />
            <h2 className="text-sm font-semibold text-slate-900 leading-tight">
              Ban Đại diện Tin Lành TP.HCM
            </h2>
          </div>
          <div className="space-y-2">
            {leadershipMembers.map((member: any) => (
              <p
                key={member.id ?? `${member.role}-${member.name}`}
                className="text-sm leading-snug text-slate-700"
              >
                <strong className="font-bold text-slate-900">
                  {member.role}:
                </strong>{" "}
                {member.name}
                {member.responsibilities && (
                  <span className="text-slate-500">
                    {" — "}
                    {member.responsibilities}
                  </span>
                )}
              </p>
            ))}
          </div>
        </Card>
      )}

      {/* 6 Administrative Zones (Khu vực I - VI) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 leading-tight">
            Thống kê theo khu vực
          </h2>
          <Link
            to="/churches"
            className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            <span>Danh sách Hội Thánh</span>
          </Link>
        </div>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {regions.map((reg) => (
            <Card
              key={reg.code}
              className="flex h-full flex-col p-4 hover:border-indigo-300/60 transition-colors"
            >
              <div className="min-h-22">
                <h3 className="text-sm font-bold text-slate-900 leading-tight">
                  {reg.name}
                </h3>
                <p className="mt-1.5 h-10 overflow-hidden text-sm text-slate-500 leading-5">
                  {reg.areaDescription}
                </p>
              </div>

              <div className="grid grid-cols-3 border-y border-slate-100 py-3 text-center">
                <div>
                  <p className="text-base font-bold text-slate-900 leading-none">
                    {reg.chiHoiCount}
                  </p>
                  <p className="mt-1.5 text-xs text-slate-500 leading-none">
                    Chi hội
                  </p>
                </div>
                <div className="border-l border-slate-100">
                  <p className="text-base font-bold text-slate-900 leading-none">
                    {reg.diemNhomCount + reg.hoiNhanhCount}
                  </p>
                  <p className="mt-1.5 text-xs text-slate-500 leading-none">
                    ĐN & HN
                  </p>
                </div>
                <div className="border-l border-slate-100">
                  <p className="text-base font-bold text-indigo-600 leading-none">
                    {reg.memberCount.toLocaleString("vi-VN")}
                  </p>
                  <p className="mt-1.5 text-xs text-slate-500 leading-none">
                    Tín hữu
                  </p>
                </div>
              </div>

              {reg.coordinatorName && (
                <div className="mt-auto flex items-start gap-2 pt-3">
                  <UserCog className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <p className="min-w-0 text-xs leading-snug text-slate-500">
                    <strong className="font-semibold text-slate-800">
                      {reg.coordinatorName}
                    </strong>
                  </p>
                </div>
              )}
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
