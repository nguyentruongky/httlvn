import React from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Church,
  Layers,
  UserCheck,
  ShieldCheck,
  LogOut,
  CalendarDays,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getUser, removeToken } from "@/lib/auth";
import { api } from "@/lib/api";

const navItems = [
  { to: "/", label: "Tổng quan", icon: LayoutDashboard },
  { to: "/churches", label: "Hội Thánh", icon: Church },
  // { to: "/departments", label: "Ban ngành", icon: Layers },
  { to: "/giao-pham", label: "Giáo phẩm", icon: UserCheck },
  { to: "/calendar", label: "Lịch", icon: CalendarDays },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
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
          <div className="flex h-10 w-12 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
            <Church className="h-5 w-5" />
          </div>
          <div>
            <p className="font-bold text-xs tracking-tight text-slate-900 leading-tight">
              Ban Đại diện Tin Lành TP. HCM
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.to;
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

      {/* Mobile Compact Sticky Top Header */}
      <header className="sticky top-0 z-30 flex md:hidden items-center justify-between border-b border-slate-200/80 bg-white/90 backdrop-blur-md px-4 h-14 pt-safe">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <span className="font-bold text-sm tracking-tight">
            Ban Đại diện Tin Lành TP. HCM
          </span>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 md:pl-64 pb-24 md:pb-12">
        <div className="mx-auto max-w-5xl px-4 py-6 md:px-8 md:py-8">
          {children}
        </div>
      </main>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-30 flex md:hidden items-center justify-around border-t border-slate-200/80 bg-white/95 backdrop-blur-md h-16 pb-safe">
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "flex flex-1 min-w-0 flex-col items-center justify-center gap-1 min-h-11 rounded-xl px-1 py-1 text-xs font-medium transition-transform active:scale-95",
                active
                  ? "text-indigo-600"
                  : "text-slate-400 hover:text-slate-600",
              )}
            >
              <Icon className={cn("h-5 w-5", active && "stroke-[2.3]")} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
