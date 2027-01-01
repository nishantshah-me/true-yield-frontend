"use client";

import * as React from "react";

import { formatINR } from "@/lib/finance-math";
import { cn } from "@/lib/utils";

export interface NetWorthAssetRow {
  category: string;
  amount: number;
  share_pct: number;
  included_types: string[];
}

export interface NetWorthBarCardProps {
  assets: NetWorthAssetRow[];
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
  totalInvested: number;
  className?: string;
}

interface SegmentSpec {
  id: string;
  label: string;
  amount: number;
  sharePct: number;
  color: string;
  sublabel: string;
}

interface MetricCell {
  id: string;
  label: string;
  dotColor?: string;
  value: string;
  footnote: string;
  footnoteTone?: "muted" | "negative" | "positive";
  valueClassName?: string;
}

const SEGMENT_COLORS = {
  liquid: "#087454",
  fixed: "#4e74a6",
  other: "#d99530",
} as const;

function findBucket(rows: NetWorthAssetRow[], matcher: (category: string) => boolean): NetWorthAssetRow {
  return (
    rows.find((r) => matcher(r.category.toLowerCase())) ?? {
      category: "",
      amount: 0,
      share_pct: 0,
      included_types: [],
    }
  );
}

export function NetWorthBarCard({
  assets,
  totalAssets,
  totalLiabilities,
  netWorth,
  totalInvested,
  className,
}: NetWorthBarCardProps) {
  const liquidBucket = findBucket(assets, (c) => c.includes("liquid"));
  const fixedBucket = findBucket(assets, (c) => c.includes("fixed") || c.includes("large"));
  const otherBucket = findBucket(
    assets,
    (c) => c.includes("polic") || c.includes("other")
  );

  const segments: SegmentSpec[] = [
    {
      id: "liquid",
      label: "Liquid assets",
      amount: liquidBucket.amount,
      sharePct: totalAssets > 0 ? (liquidBucket.amount / totalAssets) * 100 : 0,
      color: SEGMENT_COLORS.liquid,
      sublabel:
        liquidBucket.amount > 0
          ? `${((liquidBucket.amount / Math.max(totalAssets, 1)) * 100).toFixed(0)}% of assets`
          : "None recorded",
    },
    {
      id: "fixed",
      label: "Fixed assets",
      amount: fixedBucket.amount,
      sharePct: totalAssets > 0 ? (fixedBucket.amount / totalAssets) * 100 : 0,
      color: SEGMENT_COLORS.fixed,
      sublabel:
        fixedBucket.amount > 0
          ? `${((fixedBucket.amount / Math.max(totalAssets, 1)) * 100).toFixed(0)}% of assets`
          : "None recorded",
    },
    {
      id: "other",
      label: "Policies & other",
      amount: otherBucket.amount,
      sharePct: totalAssets > 0 ? (otherBucket.amount / totalAssets) * 100 : 0,
      color: SEGMENT_COLORS.other,
      sublabel:
        otherBucket.amount > 0
          ? `${((otherBucket.amount / Math.max(totalAssets, 1)) * 100).toFixed(0)}% of assets`
          : "None recorded",
    },
  ];

  const visibleSegments = segments.filter((s) => s.amount > 0);
  const debtRatioPct = totalAssets > 0 ? (totalLiabilities / totalAssets) * 100 : 0;
  const equityOwnedPct = totalAssets > 0 ? (netWorth / totalAssets) * 100 : 0;
  const markerPct =
    totalAssets > 0 ? Math.min(100, Math.max(0, (netWorth / totalAssets) * 100)) : 0;
  const markerLabelRight = markerPct < 24;

  const netWorthFootnote =
    totalAssets <= 0
      ? "Assets − liabilities"
      : netWorth < 0
        ? `${formatINR(Math.abs(netWorth), true)} net deficit`
        : totalLiabilities <= 0
          ? "100% debt-free"
          : `${equityOwnedPct.toFixed(0)}% equity owned`;

  const metrics: MetricCell[] = [
    ...segments.map((seg) => ({
      id: seg.id,
      label: seg.label,
      dotColor: seg.color,
      value: formatINR(seg.amount, true),
      footnote: seg.sublabel,
      footnoteTone: "muted" as const,
    })),
    {
      id: "total-assets",
      label: "Total assets",
      value: formatINR(totalAssets, true),
      footnote: totalInvested > 0 ? `Cost ${formatINR(totalInvested, true)}` : "All balance sheet assets",
      footnoteTone: "muted",
    },
    {
      id: "liabilities",
      label: "Liabilities",
      value: formatINR(totalLiabilities, true),
      footnote:
        totalLiabilities > 0
          ? `${debtRatioPct.toFixed(1)}% of assets`
          : "No active debt",
      footnoteTone: totalLiabilities > 0 ? "negative" : "positive",
    },
    {
      id: "net-worth",
      label: "Net worth",
      value: formatINR(netWorth, true),
      footnote: netWorthFootnote,
      footnoteTone: netWorth < 0 ? "negative" : totalLiabilities <= 0 && totalAssets > 0 ? "positive" : "muted",
      valueClassName: netWorth < 0 ? "text-[#c93b3b] dark:text-rose-400" : undefined,
    },
  ];

  return (
    <div
      data-slot="net-worth-bar-card"
      aria-label="Net worth breakdown"
      className={cn(
        "rounded-2xl border border-black/[0.06] bg-card px-6 py-6 text-card-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03),0_6px_16px_-8px_rgba(0,0,0,0.08)] dark:border-border dark:shadow-none",
        className
      )}
    >
      {/* Segmented Bar + Dashed Net Worth Marker */}
      <div className="relative pt-6 pb-2.5">
        <div className="flex h-12 w-full items-stretch gap-1.5 sm:h-14">
          {visibleSegments.length === 0 ? (
            <div className="h-full w-full rounded-xl bg-[#edf0ee] dark:bg-muted/60" />
          ) : (
            visibleSegments.map((seg) => (
              <div
                key={seg.id}
                title={`${seg.label}: ${formatINR(seg.amount)} (${seg.sharePct.toFixed(1)}%)`}
                className="h-full rounded-xl transition-all duration-300 hover:opacity-90"
                style={{
                  width: `${Math.max(2, seg.sharePct)}%`,
                  backgroundColor: seg.color,
                }}
              />
            ))
          )}
        </div>

        {totalAssets > 0 && (
          <div
            className="pointer-events-none absolute top-0 bottom-0 border-l-[1.5px] border-dashed border-[#4b5056] dark:border-zinc-400"
            style={{ left: `${markerPct}%` }}
            aria-hidden="true"
          >
            <span
              className={cn(
                "absolute top-0 whitespace-nowrap font-mono text-[12px] font-normal tabular-nums text-[#3f444a] dark:text-zinc-300",
                markerLabelRight ? "left-2" : "right-2"
              )}
            >
              Net worth {formatINR(netWorth, true)}
            </span>
          </div>
        )}
      </div>

      {/* 6-Column Summary Metrics */}
      <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:grid-cols-6">
        {metrics.map((metric) => (
          <div key={metric.id} className="min-w-0 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[13px] text-[#555a60] dark:text-muted-foreground">
              {metric.dotColor && (
                <span
                  aria-hidden="true"
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: metric.dotColor }}
                />
              )}
              <span className="truncate">{metric.label}</span>
            </div>
            <p
              className={cn(
                "truncate font-mono text-[20px] font-normal leading-tight tracking-[-0.02em] text-[#111315] tabular-nums xl:text-[22px] dark:text-foreground",
                metric.valueClassName
              )}
            >
              {metric.value}
            </p>
            <p
              className={cn(
                "truncate text-[12px] leading-snug",
                metric.footnoteTone === "negative"
                  ? "text-[#c93b3b] dark:text-rose-400"
                  : metric.footnoteTone === "positive"
                    ? "text-[#0f7a53] dark:text-emerald-400"
                    : "text-[#666b71] dark:text-muted-foreground"
              )}
            >
              {metric.footnote}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
