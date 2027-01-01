"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, PieChart as PieChartIcon } from "lucide-react";
import { LabelList, Pie, PieChart } from "recharts";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
  realEstate: { label: "Real Estate", href: "/calculator?tab=real-estate" },
  mutualFunds: { label: "Mutual Funds", href: "/mutual-funds" },
  stocks: { label: "Stocks", href: "/stocks" },
  bonds: { label: "Bonds", href: "/bonds" },
  gold: { label: "Gold", href: "/gold" },
  cash: { label: "Cash", href: "/cash" },
  other: { label: "Others", href: "/others" },
};

function classifyAsset(assetClass: string): AllocationKey {
  if (REAL_ESTATE_CLASSES.has(assetClass)) return "realEstate";
  if (STOCK_CLASSES.has(assetClass)) return "stocks";
  if (MUTUAL_FUND_CLASSES.has(assetClass)) return "mutualFunds";
  if (BOND_CLASSES.has(assetClass)) return "bonds";
  if (GOLD_CLASSES.has(assetClass)) return "gold";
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

  return (
    <Card className="flex h-full flex-col gap-0 overflow-hidden py-0 shadow-xs">
      <CardHeader className="flex flex-row items-start justify-between gap-4 border-b bg-muted/20 px-6 py-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <PieChartIcon className="size-4 text-muted-foreground" />
            <CardTitle className="text-base font-semibold tracking-tight">
              Asset Allocation Mix
            </CardTitle>
          </div>
          <CardDescription className="text-xs">
            Share across stocks, mutual funds, bonds, gold, real estate, cash &amp; others (PPF,
            NPS)
          </CardDescription>
        </div>

        {surplusCash > 0 && (
          <label
            htmlFor="toggle-surplus-cash"
            className="flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border bg-background px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground no-print"
          >
            <span className="whitespace-nowrap">Surplus cash</span>
            <Switch
              id="toggle-surplus-cash"
              checked={includeSurplusCash}
              onCheckedChange={setIncludeSurplusCash}
            />
          </label>
        )}
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-center gap-6 p-6 md:grid md:grid-cols-12 md:items-center">
        {slices.length === 0 ? (
          <div className="col-span-12 py-12 text-center text-sm text-muted-foreground">
            No asset holdings recorded yet. Add an asset to see your allocation mix.
          </div>
        ) : (
          <>
            {/* Pie Chart with LabelList (shadcn pattern) */}
            <div className="md:col-span-6">
              <ChartContainer
                config={chartConfig}
                className="mx-auto aspect-square max-h-[280px] w-full [&_.recharts-text]:fill-white"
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
                          return (
                            <div className="flex min-w-[180px] flex-col gap-1">
                              <div className="flex items-center justify-between gap-4">
                                <span className="flex items-center gap-1.5 font-medium text-foreground">
                                  <span
                                    className="inline-block size-2.5 shrink-0 rounded-[2px]"
                                    style={{ backgroundColor: slice?.fill }}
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
                    data={slices}
                    dataKey="amount"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    outerRadius="86%"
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

            {/* Category Breakdown List */}
            <div className="space-y-2 md:col-span-6">
              {slices.map((slice) => {
                const isActive = activeCategory === slice.category;
                const isDimmed = activeCategory !== null && !isActive;
                return (
                  <Link
                    key={slice.category}
                    href={slice.href}
                    onMouseEnter={() => setActiveCategory(slice.category)}
                    onMouseLeave={() => setActiveCategory(null)}
                    className={`group flex flex-col gap-1.5 rounded-lg border px-3 py-2.5 transition-all ${
                      isActive
                        ? "border-border bg-muted/60 shadow-2xs"
                        : "border-transparent bg-muted/25 hover:border-border hover:bg-muted/50"
                    } ${isDimmed ? "opacity-60" : "opacity-100"}`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="size-3 shrink-0 rounded-[3px]"
                          style={{ backgroundColor: chartConfig[slice.category].color }}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <span className="truncate text-sm font-medium text-foreground">
                              {slice.label}
                            </span>
                            <ArrowUpRight className="size-3 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                          </div>
                          {slice.includedTypes.length > 0 && (
                            <p className="truncate text-[11px] text-muted-foreground">
                              {slice.includedTypes.join(", ")}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-mono text-sm font-semibold tabular-nums text-foreground">
                          {slice.pct.toFixed(1)}%
                        </p>
                        <p className="font-mono text-[11px] tabular-nums text-muted-foreground">
                          {formatINR(slice.amount, true)}
                        </p>
                      </div>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-border/60">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.min(100, Math.max(2, slice.pct))}%`,
                          backgroundColor: chartConfig[slice.category].color,
                        }}
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          </>
        )}
      </CardContent>

      <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t bg-muted/15 px-6 py-3 text-xs text-muted-foreground">
        <div>
          Total tracked:{" "}
          <span className="font-mono font-semibold text-foreground">
            {formatINR(totalValue, true)}
          </span>
          {includeSurplusCash && surplusCash > 0 ? (
            <span>
              {" "}
              (includes {formatINR(surplusCash, true)} surplus cash
              {heldCashValue > 0 ? ` + ${formatINR(heldCashValue, true)} cash holdings` : ""})
            </span>
          ) : (
            <span> (balance sheet holdings &amp; gold assets)</span>
          )}
        </div>
        {topSlice && (
          <div className="flex flex-wrap items-center gap-3 tabular-nums">
            <span>
              Largest:{" "}
              <span className="font-medium text-foreground">
                {topSlice.label} ({topSlice.pct.toFixed(1)}%)
              </span>
            </span>
            <span className="hidden h-3 w-px bg-border sm:inline-block" />
            <span>
              Liquid &amp; market:{" "}
              <span className="font-mono font-medium text-foreground">
                {liquidShare.toFixed(1)}%
              </span>
            </span>
          </div>
        )}
      </CardFooter>
    </Card>
  );
}
