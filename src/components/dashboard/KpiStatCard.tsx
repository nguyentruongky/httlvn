import * as React from "react";
import { cn } from "@/lib/utils";

export type KpiStatCardProps = {
  label: string;
  icon: React.ReactNode;
  value: React.ReactNode;
  description: React.ReactNode;
  iconClassName?: string;
};

export function KpiStatCard({
  label,
  icon,
  value,
  description,
  iconClassName,
}: KpiStatCardProps) {
  return (
    <div className="flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-slate-500">{label}</span>
          <div
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600",
              iconClassName,
            )}
          >
            {icon}
          </div>
        </div>
        <div className="mt-2">
          <span className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-3xl">
            {value}
          </span>
        </div>
      </div>
      <div className="mt-3.5 border-t border-slate-100 pt-3 text-xs text-slate-500 leading-snug sm:text-sm">
        {description}
      </div>
    </div>
  );
}
