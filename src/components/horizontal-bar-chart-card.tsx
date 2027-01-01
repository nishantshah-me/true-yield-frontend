"use client";

import * as React from "react";
import Link from "next/link";

import { cn } from "@/lib/utils";

/** Cohesive sage-to-emerald horizontal bar ramp matching the reference chart. */
export const EMERALD_BAR_RAMP = [
  "#a8c7b8",
  "#8db8a4",
  "#70a78f",
  "#56977b",
  "#3f8869",
  "#247958",
];

/** Subtle muted terracotta/rose ramp for liabilities & debt obligations. */
export const ROSE_BAR_RAMP = [
  "#cfa099",
  "#b87066",
  "#9c4f44",
  "#823e34",
];

export interface HorizontalBarItem {
  id: string;
  label: string;
  value: number;
  valueText: string;
  pctText?: string;
  sublabel?: string;
  color?: string;
  href?: string;
  onClick?: () => void;
  title?: string;
}

export interface HorizontalBarRowsProps {
  items: HorizontalBarItem[];
  scale?: "max" | "total";
  totalValue?: number;
  palette?: string[];
  activeId?: string | null;
  onItemHover?: (id: string | null) => void;
  labelWidthClassName?: string;
  barHeightClassName?: string;
  className?: string;
}

function getRampColor(idx: number, count: number, palette: string[]): string {
  if (palette.length === 0) return "#247958";
  if (count <= 1) return palette[palette.length - 1];
  const mappedIdx = Math.round((idx / (count - 1)) * (palette.length - 1));
  return palette[mappedIdx];
}

export function HorizontalBarRows({
  items,
  scale = "max",
  totalValue,
  palette = EMERALD_BAR_RAMP,
  activeId = null,
  onItemHover,
  labelWidthClassName = "w-[116px] sm:w-[136px]",
  barHeightClassName = "h-7",
  className,
}: HorizontalBarRowsProps) {
  const maxVal = React.useMemo(
    () => items.reduce((max, item) => Math.max(max, item.value), 0),
    [items]
  );
  const denominator =
    scale === "total"
      ? (totalValue ?? items.reduce((sum, item) => sum + Math.max(0, item.value), 0))
      : maxVal;

  return (
    <div className={cn("space-y-3", className)}>
      {items.map((item, idx) => {
        const rawPct = denominator > 0 ? (Math.max(0, item.value) / denominator) * 100 : 0;
        const barWidthPct = item.value > 0 ? Math.min(100, Math.max(4, rawPct)) : 0;
        const fill = item.color ?? getRampColor(idx, items.length, palette);
        const isActive = activeId === item.id;
        const isDimmed = activeId !== null && !isActive;

        const rowInner = (
          <>
            <div className={cn("min-w-0 shrink-0 pr-2", labelWidthClassName)}>
              <p className="truncate text-[13.5px] font-normal text-[#111315] dark:text-foreground">
                {item.label}
              </p>
              {item.sublabel && (
                <p className="truncate text-[11px] text-[#666b71] dark:text-muted-foreground">
                  {item.sublabel}
                </p>
              )}
            </div>

            <div
              className={cn(
                "relative flex-1 overflow-hidden rounded-[10px] bg-[#edf0ee] dark:bg-muted/70",
                barHeightClassName
              )}
            >
              {barWidthPct > 0 && (
                <div
                  className="h-full rounded-[10px] transition-all duration-300"
                  style={{
                    width: `${barWidthPct}%`,
                    backgroundColor: fill,
                  }}
                />
              )}
            </div>

            <div className="flex shrink-0 items-baseline justify-end gap-2 text-right font-mono tabular-nums">
              <span className="text-[13px] font-normal text-[#111315] dark:text-foreground">
                {item.valueText}
              </span>
              {item.pctText !== undefined && (
                <span className="w-[42px] text-right text-[12.5px] text-[#666b71] dark:text-muted-foreground">
                  {item.pctText}
                </span>
              )}
            </div>
          </>
        );

        const rowClasses = cn(
          "group flex w-full items-center gap-2.5 rounded-xl px-1.5 py-1 text-left transition-opacity duration-150 sm:gap-3",
          isDimmed ? "opacity-45" : "opacity-100",
          (item.href || item.onClick) &&
            "cursor-pointer hover:bg-black/[0.025] dark:hover:bg-white/[0.03]"
        );

        if (item.href) {
          return (
            <Link
              key={item.id}
              href={item.href}
              title={item.title}
              className={rowClasses}
              onMouseEnter={() => onItemHover?.(item.id)}
              onMouseLeave={() => onItemHover?.(null)}
            >
              {rowInner}
            </Link>
          );
        }

        if (item.onClick) {
          return (
            <button
              key={item.id}
              type="button"
              title={item.title}
              onClick={item.onClick}
              className={rowClasses}
              onMouseEnter={() => onItemHover?.(item.id)}
              onMouseLeave={() => onItemHover?.(null)}
            >
              {rowInner}
            </button>
          );
        }

        return (
          <div
            key={item.id}
            title={item.title}
            className={rowClasses}
            onMouseEnter={() => onItemHover?.(item.id)}
            onMouseLeave={() => onItemHover?.(null)}
          >
            {rowInner}
          </div>
        );
      })}
    </div>
  );
}

export interface HorizontalBarChartCardProps {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  items: HorizontalBarItem[];
  emptyMessage?: string;
  scale?: "max" | "total";
  totalValue?: number;
  palette?: string[];
  footerLabel?: string;
  footerValue?: React.ReactNode;
  labelWidthClassName?: string;
  barHeightClassName?: string;
  className?: string;
}

export function HorizontalBarChartCard({
  icon,
  title,
  subtitle,
  action,
  items,
  emptyMessage = "No data available yet.",
  scale = "max",
  totalValue,
  palette = EMERALD_BAR_RAMP,
  footerLabel,
  footerValue,
  labelWidthClassName,
  barHeightClassName,
  className,
}: HorizontalBarChartCardProps) {
  const [hoveredId, setHoveredId] = React.useState<string | null>(null);

  return (
    <div
      data-slot="horizontal-bar-chart-card"
      className={cn(
        "flex h-full flex-col justify-between gap-5 rounded-2xl border border-black/[0.06] bg-card p-6 text-card-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03),0_6px_16px_-8px_rgba(0,0,0,0.08)] dark:border-border dark:shadow-none",
        className
      )}
    >
      <div className="space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <span
              aria-hidden="true"
              className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e9f5ef] text-[#0f7a53] dark:bg-emerald-950/60 dark:text-emerald-400 [&_svg]:size-[18px] [&_svg]:stroke-[1.9]"
            >
              {icon}
            </span>
            <div className="min-w-0 space-y-0.5">
              <h3 className="truncate text-[16px] font-semibold tracking-tight text-[#111315] dark:text-foreground">
                {title}
              </h3>
              {subtitle && (
                <p className="text-[12.5px] leading-snug text-[#666b71] dark:text-muted-foreground">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>

        {/* Rows */}
        {items.length === 0 ? (
          <div className="rounded-xl bg-[#f4f6f5] px-4 py-8 text-center text-sm text-[#666b71] dark:bg-muted/40 dark:text-muted-foreground">
            {emptyMessage}
          </div>
        ) : (
          <HorizontalBarRows
            items={items}
            scale={scale}
            totalValue={totalValue}
            palette={palette}
            activeId={hoveredId}
            onItemHover={setHoveredId}
            labelWidthClassName={labelWidthClassName}
            barHeightClassName={barHeightClassName}
          />
        )}
      </div>

      {/* Footer summary pill */}
      {(footerLabel || footerValue !== undefined) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f3f5f4] px-4 py-3 text-[13px] dark:bg-muted/50">
          <span className="text-[#666b71] dark:text-muted-foreground">{footerLabel}</span>
          <span className="font-mono font-normal tabular-nums text-[#111315] dark:text-foreground">
            {footerValue}
          </span>
        </div>
      )}
    </div>
  );
}
