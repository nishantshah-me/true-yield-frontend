"use client";

import * as React from "react";
import { PieChart as PieChartIcon } from "lucide-react";
import { LabelList, Pie, PieChart } from "recharts";

import {
  EMERALD_BAR_RAMP,
  HorizontalBarRows,
  type HorizontalBarItem,
} from "@/components/horizontal-bar-chart-card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Switch } from "@/components/ui/switch";
import type { DashboardSummary } from "@/lib/api";
import { formatINR } from "@/lib/finance-math";

type AllocationKey =
  | "realEstate"
  | "stocks"
  | "mutualFunds"
  | "bonds"
  | "gold"
  | "vehicles"
  | "cash"
  | "other";

interface AllocationSlice {
  category: AllocationKey;
  label: string;
  amount: number;
  pct: number;
  fill: string;
  href: string;
  includedTypes: string[];
}

const chartConfig = {
  amount: {
    label: "Value",
  },
  realEstate: {
    label: "Real Estate",
    color: "#2f5d50",
  },
  mutualFunds: {
    label: "Mutual Funds",
    color: "#4f786d",
  },
  stocks: {
    label: "Stocks",
    color: "#5f8f4e",
  },
  bonds: {
    label: "Bonds",
    color: "#6b5b95",
  },
  gold: {
    label: "Gold",
    color: "#b8892a",
  },
  vehicles: {
    label: "Vehicles",
    color: "#6d7d74",
  },
  cash: {
    label: "Cash",
    color: "#4e7094",
  },
  other: {
    label: "Others",
    color: "#7f6858",
  },
} satisfies ChartConfig;

const REAL_ESTATE_CLASSES = new Set([
  "Real Estate",
  "Property",
  "Commercial Real Estate",
  "Fixed Asset",
]);
const STOCK_CLASSES = new Set(["Equity", "Stocks", "Direct Equity"]);
const MUTUAL_FUND_CLASSES = new Set(["Mutual Fund", "ETF", "Debt Fund"]);
const BOND_CLASSES = new Set(["Bond", "Bonds", "Government Bond", "Corporate Bond"]);
const GOLD_CLASSES = new Set([
  "SGB",
  "Gold SGB",
  "Physical Gold",
  "Jewellery",
  "Gold ETF",
  "Gold Mutual Fund",
  "Digital Gold",
]);
const CASH_CLASSES = new Set(["Cash", "Fixed Deposit", "FD", "Liquid Fund"]);

const CATEGORY_META: Record<AllocationKey, { label: string; href: string }> = {
  realEstate: { label: "Real Estate", href: "/properties" },
  mutualFunds: { label: "Mutual Funds", href: "/mutual-funds" },
  stocks: { label: "Stocks", href: "/stocks" },
  bonds: { label: "Bonds", href: "/bonds" },
  gold: { label: "Gold", href: "/gold" },
  vehicles: { label: "Vehicles", href: "/vehicles" },
  cash: { label: "Cash", href: "/cash" },
  other: { label: "Others", href: "/others" },
};

function classifyAsset(assetClass: string): AllocationKey {
  if (REAL_ESTATE_CLASSES.has(assetClass)) return "realEstate";
  if (STOCK_CLASSES.has(assetClass)) return "stocks";
  if (MUTUAL_FUND_CLASSES.has(assetClass)) return "mutualFunds";
  if (BOND_CLASSES.has(assetClass)) return "bonds";
  if (GOLD_CLASSES.has(assetClass)) return "gold";
  if (assetClass === "Vehicles") return "vehicles";
  if (CASH_CLASSES.has(assetClass)) return "cash";
  return "other";
}

interface AssetAllocationChartProps {
  data: DashboardSummary;
}

export function AssetAllocationChart({ data }: AssetAllocationChartProps) {
  const surplusCash = Math.max(0, data.client.surplus_cash ?? 0);
  const [includeSurplusCash, setIncludeSurplusCash] = React.useState(surplusCash > 0);
  const [activeCategory, setActiveCategory] = React.useState<AllocationKey | null>(null);

  const { slices, totalValue, heldCashValue } = React.useMemo(() => {
    const buckets: Record<AllocationKey, { amount: number; types: Set<string> }> = {
      realEstate: { amount: 0, types: new Set() },
      mutualFunds: { amount: 0, types: new Set() },
      stocks: { amount: 0, types: new Set() },
      bonds: { amount: 0, types: new Set() },
      gold: { amount: 0, types: new Set() },
      vehicles: { amount: 0, types: new Set() },
      cash: { amount: 0, types: new Set() },
      other: { amount: 0, types: new Set() },
    };

    for (const bar of data.asset_class_bars) {
      if (bar.current_value <= 0) continue;
      const key = classifyAsset(bar.asset_class);
      buckets[key].amount += bar.current_value;
      buckets[key].types.add(bar.asset_class);
    }

    const cashFromHoldings = buckets.cash.amount;
    if (includeSurplusCash && surplusCash > 0) {
      buckets.cash.amount += surplusCash;
      buckets.cash.types.add("Surplus Cash");
    }

    const total = (Object.keys(buckets) as AllocationKey[]).reduce(
      (sum, key) => sum + buckets[key].amount,
      0
    );

    const built: AllocationSlice[] = (Object.keys(buckets) as AllocationKey[])
      .map((key) => {
        const amount = buckets[key].amount;
        return {
          category: key,
          label: CATEGORY_META[key].label,
          amount,
          pct: total > 0 ? Number(((amount / total) * 100).toFixed(1)) : 0,
          fill: `var(--color-${key})`,
          href: CATEGORY_META[key].href,
          includedTypes: Array.from(buckets[key].types).sort(),
        };
      })
      .filter((s) => s.amount > 0)
      .sort((a, b) => {
        if (a.category === "other") return 1;
        if (b.category === "other") return -1;
        return b.amount - a.amount;
      });

    return { slices: built, totalValue: total, heldCashValue: cashFromHoldings };
  }, [data.asset_class_bars, includeSurplusCash, surplusCash]);

  const topSlice = React.useMemo(
    () =>
      slices.reduce<AllocationSlice | undefined>(
        (best, s) => (!best || s.amount > best.amount ? s : best),
        undefined
      ),
    [slices]
  );
  const liquidShare = React.useMemo(() => {
    const liquidKeys = new Set<AllocationKey>(["stocks", "mutualFunds", "bonds", "gold", "cash"]);
    return slices
      .filter((s) => liquidKeys.has(s.category))
      .reduce((sum, s) => sum + s.pct, 0);
  }, [slices]);

  const barItems = React.useMemo<HorizontalBarItem[]>(
    () =>
      slices.map((slice) => ({
        id: slice.category,
        label: slice.label,
        sublabel: slice.includedTypes.length > 0 ? slice.includedTypes.join(", ") : undefined,
        value: slice.amount,
        valueText: formatINR(slice.amount, true),
        pctText: `${slice.pct.toFixed(0)}%`,
        href: slice.href,
        title: `${slice.label}: ${formatINR(slice.amount)} (${slice.pct.toFixed(1)}%)`,
      })),
    [slices]
  );

  const sliceColors = React.useMemo(() => {
    const map: Partial<Record<AllocationKey, string>> = {};
    slices.forEach((slice, idx) => {
      const mappedIdx =
        slices.length <= 1
          ? EMERALD_BAR_RAMP.length - 1
          : Math.round((idx / (slices.length - 1)) * (EMERALD_BAR_RAMP.length - 1));
      map[slice.category] = EMERALD_BAR_RAMP[mappedIdx];
    });
    return map;
  }, [slices]);

  return (
    <div
      data-slot="asset-allocation-chart"
      className="flex h-full flex-col justify-between gap-5 rounded-2xl border border-black/[0.06] bg-card p-6 text-card-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03),0_6px_16px_-8px_rgba(0,0,0,0.08)] dark:border-border dark:shadow-none"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <span
            aria-hidden="true"
            className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e9f5ef] text-[#0f7a53] dark:bg-emerald-950/60 dark:text-emerald-400"
          >
            <PieChartIcon className="size-[18px] stroke-[1.9]" />
          </span>
          <div className="min-w-0 space-y-0.5">
            <h3 className="text-[16px] font-semibold tracking-tight text-[#111315] dark:text-foreground">
              Asset Allocation Mix
            </h3>
            <p className="text-[12.5px] leading-snug text-[#666b71] dark:text-muted-foreground">
              Share across stocks, mutual funds, bonds, gold, real estate, cash &amp; others (PPF,
              NPS)
            </p>
          </div>
        </div>

        {surplusCash > 0 && (
          <label
            htmlFor="toggle-surplus-cash"
            className="flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-black/[0.06] bg-[#f4f6f5] px-3 py-1.5 text-[11.5px] font-medium text-[#555a60] transition-colors hover:text-[#111315] dark:border-border dark:bg-muted/50 dark:text-muted-foreground dark:hover:text-foreground no-print"
          >
            <span className="whitespace-nowrap">Surplus cash</span>
            <Switch
              id="toggle-surplus-cash"
              checked={includeSurplusCash}
              onCheckedChange={setIncludeSurplusCash}
            />
          </label>
        )}
      </div>

      {/* Body */}
      <div className="grid flex-1 grid-cols-1 items-center gap-6 md:grid-cols-12">
        {slices.length === 0 ? (
          <div className="col-span-12 rounded-xl bg-[#f4f6f5] py-12 text-center text-sm text-[#666b71] dark:bg-muted/40 dark:text-muted-foreground">
            No asset holdings recorded yet. Add an asset to see your allocation mix.
          </div>
        ) : (
          <>
            {/* Pie Chart with LabelList */}
            <div className="md:col-span-5">
              <ChartContainer
                config={chartConfig}
                className="mx-auto aspect-square max-h-[260px] w-full [&_.recharts-text]:fill-white"
              >
                <PieChart>
                  <ChartTooltip
                    cursor={false}
                    content={
                      <ChartTooltipContent
                        nameKey="category"
                        hideLabel
                        formatter={(value, _name, item) => {
                          const slice = item.payload as AllocationSlice | undefined;
                          const numVal = typeof value === "number" ? value : Number(value ?? 0);
                          const color = slice ? (sliceColors[slice.category] ?? slice.fill) : undefined;
                          return (
                            <div className="flex min-w-[180px] flex-col gap-1">
                              <div className="flex items-center justify-between gap-4">
                                <span className="flex items-center gap-1.5 font-medium text-foreground">
                                  <span
                                    className="inline-block size-2.5 shrink-0 rounded-[2px]"
                                    style={{ backgroundColor: color }}
                                  />
                                  {slice?.label}
                                </span>
                                <span className="font-mono font-semibold tabular-nums text-foreground">
                                  {slice?.pct.toFixed(1)}%
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-4 text-[11px] text-muted-foreground">
                                <span>{formatINR(numVal)}</span>
                                <span className="font-mono tabular-nums">
                                  {formatINR(numVal, true)}
                                </span>
                              </div>
                              {slice && slice.includedTypes.length > 0 && (
                                <div className="border-t pt-1 text-[10px] text-muted-foreground">
                                  {slice.includedTypes.join(" · ")}
                                </div>
                              )}
                            </div>
                          );
                        }}
                      />
                    }
                  />
                  <Pie
                    data={slices.map((s) => ({
                      ...s,
                      fill: sliceColors[s.category] ?? s.fill,
                    }))}
                    dataKey="amount"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    outerRadius="88%"
                    strokeWidth={2}
                    stroke="var(--card)"
                    onMouseEnter={(_, idx) => {
                      setActiveCategory(slices[idx]?.category ?? null);
                    }}
                    onMouseLeave={() => setActiveCategory(null)}
                  >
                    <LabelList
                      dataKey="pct"
                      className="fill-white font-semibold"
                      stroke="none"
                      fontSize={11}
                      formatter={(value) => {
                        const pct = typeof value === "number" ? value : Number(value ?? 0);
                        return pct >= 7 ? `${pct.toFixed(0)}%` : "";
                      }}
                    />
                  </Pie>
                </PieChart>
              </ChartContainer>
            </div>

            {/* Rounded Horizontal Bars */}
            <div className="md:col-span-7">
              <HorizontalBarRows
                items={barItems}
                scale="max"
                palette={EMERALD_BAR_RAMP}
                activeId={activeCategory}
                onItemHover={(id) => setActiveCategory(id as AllocationKey | null)}
              />
            </div>
          </>
        )}
      </div>

      {/* Footer summary pill */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f3f5f4] px-4 py-3 text-[13px] dark:bg-muted/50">
        <span className="text-[#666b71] dark:text-muted-foreground">
          {includeSurplusCash && surplusCash > 0
            ? `Total tracked (incl. ${formatINR(surplusCash, true)} surplus${
                heldCashValue > 0 ? ` + ${formatINR(heldCashValue, true)} cash` : ""
              })`
            : "Total tracked across balance sheet & gold"}
        </span>
        <span className="font-mono font-normal tabular-nums text-[#111315] dark:text-foreground">
          {formatINR(totalValue, true)}
          {topSlice ? ` · ${liquidShare.toFixed(0)}% liquid` : ""}
        </span>
      </div>
    </div>
  );
}
