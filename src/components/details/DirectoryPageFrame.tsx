import type { ReactNode } from "react";

/** Shared spacing and heading used by the church and pastor directories. */
export function DirectoryPageFrame({
  title,
  subtitle,
  children,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-slate-500 mt-1 leading-snug">{subtitle}</p>
        )}
      </div>
      {children}
    </div>
  );
}

export function DirectoryEmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
      <p className="text-xs font-medium text-slate-900">{title}</p>
      <p className="text-sm text-slate-500 mt-1 leading-snug">{description}</p>
    </div>
  );
}
