import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-xl border border-slate-300/80 bg-white",
        className,
      )}
      {...props}
    />
  );
}
Card.displayName = "Card";

export function CardHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex flex-col space-y-1.5 sm:flex-row sm:items-center sm:justify-between gap-2",
        className,
      )}
      {...props}
    />
  );
}
CardHeader.displayName = "CardHeader";

export function CardTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn(
        "text-base font-bold tracking-tight text-slate-900",
        className,
      )}
      {...props}
    />
  );
}
CardTitle.displayName = "CardTitle";

export function CardDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn("text-sm text-slate-500 leading-snug", className)}
      {...props}
    />
  );
}
CardDescription.displayName = "CardDescription";

export function CardContent({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mt-2", className)} {...props} />;
}
CardContent.displayName = "CardContent";

export function CardFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("mt-4 flex flex-wrap items-center gap-2", className)}
      {...props}
    />
  );
}
CardFooter.displayName = "CardFooter";

export function CardStat({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-xl bg-slate-50 p-3 text-center", className)}
      {...props}
    />
  );
}
CardStat.displayName = "CardStat";

export function KpiCard({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm",
        className,
      )}
      {...props}
    />
  );
}
KpiCard.displayName = "KpiCard";
