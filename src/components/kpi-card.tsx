import * as React from "react";

import { cn } from "@/lib/utils";

export type KpiTrendTone = "positive" | "negative" | "warning" | "neutral";
export type KpiTrendDirection = "up" | "down" | "none";
export type KpiAccent = "emerald" | "blue" | "rose" | "amber" | "violet";

export interface KpiCardBadge {
  text: string;
  tone?: KpiTrendTone;
  direction?: KpiTrendDirection;
}

export interface KpiCardProps {
  label: string;
  value: React.ReactNode;
  icon: React.ReactNode;
  accent?: KpiAccent;
  badge?: KpiCardBadge;
  subtitle?: React.ReactNode;
  footerAction?: React.ReactNode;
  valueClassName?: string;
  className?: string;
}

const ACCENT_CARD_CLASSES: Record<KpiAccent, string> = {
  emerald:
    "border-t-2 border-t-emerald-500 bg-gradient-to-br from-emerald-50/60 via-card to-card dark:from-emerald-950/25 dark:via-card dark:to-card",
  blue:
    "border-t-2 border-t-blue-500 bg-gradient-to-br from-blue-50/60 via-card to-card dark:from-blue-950/25 dark:via-card dark:to-card",
  rose:
    "border-t-2 border-t-rose-500 bg-gradient-to-br from-rose-50/60 via-card to-card dark:from-rose-950/25 dark:via-card dark:to-card",
  amber:
    "border-t-2 border-t-amber-500 bg-gradient-to-br from-amber-50/60 via-card to-card dark:from-amber-950/25 dark:via-card dark:to-card",
  violet:
    "border-t-2 border-t-violet-500 bg-gradient-to-br from-violet-50/60 via-card to-card dark:from-violet-950/25 dark:via-card dark:to-card",
};

const ACCENT_ICON_CLASSES: Record<KpiAccent, string> = {
  emerald: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300",
  blue: "bg-blue-100 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300",
  rose: "bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300",
  amber: "bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300",
  violet: "bg-violet-100 text-violet-700 dark:bg-violet-950/80 dark:text-violet-300",
};

const TONE_CLASSES: Record<KpiTrendTone, string> = {
  positive:
    "bg-[#e8f5ee] text-[#0f7a53] dark:bg-emerald-950/60 dark:text-emerald-400",
  negative:
    "bg-[#fcebec] text-[#c93b3b] dark:bg-rose-950/60 dark:text-rose-400",
  warning:
    "bg-[#fdf3e1] text-[#a36a14] dark:bg-amber-950/60 dark:text-amber-300",
  neutral: "bg-muted text-muted-foreground",
};

function TrendTriangle({ direction }: { direction: "up" | "down" }) {
  return (
    <svg
      viewBox="0 0 8 8"
      className="size-2 shrink-0 fill-current"
      aria-hidden="true"
    >
      {direction === "up" ? (
        <path d="M4 1.2L7.3 6.8H0.7L4 1.2Z" />
      ) : (
        <path d="M4 6.8L0.7 1.2H7.3L4 6.8Z" />
      )}
    </svg>
  );
}

export function KpiCard({
  label,
  value,
  icon,
  accent = "emerald",
  badge,
  subtitle,
  footerAction,
  valueClassName,
  className,
}: KpiCardProps) {
  const tone = badge?.tone ?? "neutral";
  const direction = badge?.direction ?? "none";

  return (
    <div
      data-slot="kpi-card"
      className={cn(
        "flex h-full flex-col justify-between gap-5 rounded-2xl border border-border/80 px-5 py-5 text-card-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03),0_6px_16px_-8px_rgba(0,0,0,0.08)] dark:shadow-none",
        ACCENT_CARD_CLASSES[accent],
        className
      )}
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-xl [&_svg]:size-[18px] [&_svg]:stroke-[1.9]",
            ACCENT_ICON_CLASSES[accent]
          )}
        >
          {icon}
        </span>
        <span className="truncate text-[14px] font-medium text-[#555a60] dark:text-muted-foreground">
          {label}
        </span>
      </div>

      <div className="space-y-2.5">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1.5">
          <p
            className={cn(
              "font-mono text-2xl font-normal leading-none tracking-[-0.03em] text-[#111315] tabular-nums xl:text-[26px] dark:text-foreground",
              valueClassName
            )}
          >
            {value}
          </p>
          {badge && (
            <span
              className={cn(
                "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 font-mono text-[11px] font-medium leading-4 tabular-nums",
                TONE_CLASSES[tone]
              )}
            >
              {direction !== "none" && <TrendTriangle direction={direction} />}
              {badge.text}
            </span>
          )}
        </div>

        {(subtitle || footerAction) && (
          <div className="flex items-center justify-between gap-2 text-[12.5px] leading-snug text-[#666b71] dark:text-muted-foreground">
            <span className="truncate">{subtitle}</span>
            {footerAction && <span className="shrink-0">{footerAction}</span>}
          </div>
        )}
      </div>
    </div>
  );
}
