import React from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Church,
  Layers,
  UserCheck,
  HeartHandshake,
  ShieldCheck,
  LogOut,
  CalendarDays,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getUser, removeToken } from "@/lib/auth";
import { api } from "@/lib/api";

const logoUrl = new URL("../../../logo-httlvn.png", import.meta.url).href;

const navItems = [
  { to: "/", label: "Tổng quan", icon: LayoutDashboard },
  { to: "/hoi-thanh", label: "Hội Thánh", icon: Church },
  // { to: "/departments", label: "Ban ngành", icon: Layers },
  { to: "/giao-pham", label: "Giáo phẩm", icon: UserCheck },
  { to: "/muc-vu", label: "Mục vụ", icon: HeartHandshake },
  { to: "/calendar", label: "Lịch", icon: CalendarDays },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isFormRoute = pathname.startsWith("/de-nghi-chinh-sua/") || pathname === "/muc-vu/bo-sung-thong-tin";
  const user = getUser();
  const visibleNavItems = user?.role === "admin" ? [...navItems, { to: "/admin/edit-requests" as const, label: "Duyệt chỉnh sửa", icon: ShieldCheck }] : navItems;

  // Login page renders without the app shell layout
  if (pathname === "/login") {
    return <>{children}</>;
  }

  const handleLogout = async () => {
    try {
      await api.api.auth.logout.$post();
    } catch {
      // ignore
    }
    removeToken();
    window.location.href = "/login";
  };

  return (
    <div className="min-h-dvh flex flex-col md:flex-row bg-slate-50 text-slate-900">
      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-slate-200/80 bg-white px-4 py-6 z-20">
        <div className="flex items-center gap-3 px-2.5 mb-6">
          <img src={logoUrl} alt="HTTLVN" width={40} height={40} className="h-10 w-10 shrink-0 object-contain" />
          <div>
            <p className="font-bold text-xs tracking-tight text-slate-900 leading-tight">
              Ban Đại diện Tin Lành TP. HCM
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.to || (item.to === "/muc-vu" && pathname.startsWith("/muc-vu/"));
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium transition-colors active:scale-[0.97]",
                  active
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
          {user && (
            <div className="pt-4 border-t border-slate-200 mt-5">
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                Đăng xuất
              </button>
            </div>
          )}
        </nav>
      </aside>

      {/* Main Workspace */}
      <main className={`${isFormRoute ? "h-fit w-full min-w-0 flex-none self-start overflow-x-hidden pb-0" : "min-w-0 flex-1 pb-28 md:pb-12"} md:pl-64`}>
        <div className={isFormRoute ? "w-full" : "mx-auto max-w-5xl px-4 py-6 md:px-8 md:py-8"}>
          {children}
        </div>
      </main>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav className={`fixed bottom-0 inset-x-0 z-30 ${isFormRoute ? "hidden" : "flex"} md:hidden items-center justify-around border-t border-slate-200/80 bg-white/95 backdrop-blur-md min-h-[4.5rem] pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]`}>
        {visibleNavItems.filter((item) => item.to !== "/admin/edit-requests").map((item) => {
          const Icon = item.icon;
          const active = pathname === item.to || (item.to === "/muc-vu" && pathname.startsWith("/muc-vu/"));
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "flex flex-1 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-0.5 py-1 text-[11px] leading-tight font-medium transition-transform active:scale-95",
                active
                  ? "text-indigo-600"
                  : "text-slate-400 hover:text-slate-600",
              )}
            >
              <Icon className={cn("h-5 w-5 shrink-0", active && "stroke-[2.3]")} />
              <span className="whitespace-nowrap">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
