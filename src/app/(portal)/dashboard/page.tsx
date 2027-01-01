"use client";

import * as React from "react";
import Link from "next/link";
import { FileText, Printer } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api, type DashboardSummary } from "@/lib/api";
import { formatINR, formatPct } from "@/lib/finance-math";

interface BalanceSheetRow {
  category: string;
  amount: number;
  share_pct: number;
  included_types: string[];
}

const ASSET_COLORS = ["#92b578", "#4f786d", "#7ea065"];
const LIABILITY_COLORS = ["#92b578", "#4f786d"];

function formatRupeeSpaced(value: number): string {
  const abs = Math.round(Math.abs(value));
  const formatted = abs.toLocaleString("en-IN");
  return value < 0 ? `-₹ ${formatted}` : `₹ ${formatted}`;
}

function computeNiceAxis(maxValue: number, segments = 4): { max: number; ticks: number[] } {
  if (!Number.isFinite(maxValue) || maxValue <= 0) {
    const fallbackStep = 25000;
    return {
      max: fallbackStep * segments,
      ticks: Array.from({ length: segments + 1 }, (_, i) => i * fallbackStep),
    };
  }
  const rawStep = maxValue / segments;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const normalized = rawStep / magnitude;
  const candidates = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8, 10];
  const niceNorm = candidates.find((c) => c >= normalized) ?? 10;
  const step = niceNorm * magnitude;
  return {
    max: step * segments,
    ticks: Array.from({ length: segments + 1 }, (_, i) => Math.round(i * step)),
  };
}

function deriveFallbackBalanceSheet(data: DashboardSummary) {
  const fixedClasses = new Set(["Real Estate", "Property", "Commercial Real Estate", "Fixed Asset"]);
  const liquidClasses = new Set([
    "Equity",
    "Mutual Fund",
    "SGB",
    "ETF",
    "Bond",
    "Debt Fund",
    "Cash",
    "Fixed Deposit",
    "FD",
  ]);
  const buckets = [
    { category: "Large and fixed assets", amount: 0, types: new Set<string>() },
    { category: "Liquid assets", amount: 0, types: new Set<string>() },
    { category: "Policies & other assets", amount: 0, types: new Set<string>() },
  ];
  for (const bar of data.asset_class_bars) {
    const target = fixedClasses.has(bar.asset_class)
      ? buckets[0]
      : liquidClasses.has(bar.asset_class)
        ? buckets[1]
        : buckets[2];
    target.amount += bar.current_value;
    target.types.add(bar.asset_class);
  }
  const totalAssets = data.kpis.total_assets;
  const totalLiabilities = data.kpis.total_debt;

  return {
    assets: buckets.map((b) => ({
      category: b.category,
      amount: b.amount,
      share_pct: totalAssets > 0 ? Number(((b.amount / totalAssets) * 100).toFixed(1)) : 0,
      included_types: Array.from(b.types).sort(),
    })),
    liabilities: [
      {
        category: "Long-term liabilities",
        amount: totalLiabilities,
        share_pct: totalLiabilities > 0 ? 100 : 0,
        included_types: [] as string[],
      },
      {
        category: "Short-term liabilities",
        amount: 0,
        share_pct: 0,
        included_types: [] as string[],
      },
    ],
    total_assets: totalAssets,
    total_liabilities: totalLiabilities,
    net_worth: data.kpis.net_worth,
  };
}

interface StackedBarChartProps {
  rows: BalanceSheetRow[];
  total: number;
  colors: string[];
  href: string;
}

function StackedBarChart({ rows, total, colors, href }: StackedBarChartProps) {
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);
  const { max, ticks } = React.useMemo(() => computeNiceAxis(total, 4), [total]);
  const hoveredRow = hoveredIdx !== null ? rows[hoveredIdx] : null;

  return (
    <div className="w-full pt-2">
      {/* Legend */}
      <div className="mb-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[13px] text-foreground">
        {rows.map((row, idx) => (
          <div
            key={row.category}
            className="flex items-center gap-2 cursor-default"
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <span
              className="inline-block size-3.5 shrink-0"
              style={{ backgroundColor: colors[idx % colors.length] }}
            />
            <span className="leading-none">{row.category}</span>
          </div>
        ))}
      </div>

      {/* Plot area */}
      <div className="relative px-6 sm:px-8">
        <div className="relative h-28 w-full">
          {/* Vertical gridlines (major ticks) */}
          {ticks.map((tick, i) => {
            const pct = (i / (ticks.length - 1)) * 100;
            return (
              <div
                key={tick}
                className="pointer-events-none absolute top-0 bottom-0"
                style={{ left: `${pct}%` }}
              >
                <div
                  className={
                    i === 0
                      ? "h-full w-[2px] -translate-x-px bg-[#222823] dark:bg-foreground"
                      : "h-full w-px bg-[#b8bdb5] dark:bg-border"
                  }
                />
              </div>
            );
          })}

          {/* Minor midpoint ticks (above and below the bar) */}
          {ticks.slice(0, -1).map((tick, i) => {
            const midPct = ((i + 0.5) / (ticks.length - 1)) * 100;
            return (
              <React.Fragment key={`mid-${tick}`}>
                <div
                  className="pointer-events-none absolute top-0 h-4 w-px bg-[#222823]/75 dark:bg-foreground/60"
                  style={{ left: `${midPct}%` }}
                />
                <div
                  className="pointer-events-none absolute bottom-0 h-4 w-px bg-[#222823]/75 dark:bg-foreground/60"
                  style={{ left: `${midPct}%` }}
                />
              </React.Fragment>
            );
          })}

          {/* Horizontal stacked bar */}
          <Link
            href={href}
            className="absolute inset-y-4 left-0 right-0 flex items-stretch overflow-visible"
            aria-label={`View breakdown in ${href}`}
          >
            {rows.map((row, idx) => {
              const widthPct = max > 0 ? Math.max(0, (row.amount / max) * 100) : 0;
              if (widthPct <= 0) return null;
              const isDimmed = hoveredIdx !== null && hoveredIdx !== idx;
              return (
                <div
                  key={row.category}
                  className="relative h-full transition-opacity duration-150"
                  style={{
                    width: `${widthPct}%`,
                    backgroundColor: colors[idx % colors.length],
                    opacity: isDimmed ? 0.45 : 1,
                  }}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              );
            })}
          </Link>

          {/* Subtle hover readout */}
          {hoveredRow && (
            <div className="pointer-events-none absolute -top-10 left-1/2 z-10 w-max max-w-[min(90vw,360px)] -translate-x-1/2 rounded border border-[#c9cfc4] bg-card px-2.5 py-1 text-center text-xs shadow-sm dark:border-border">
              <span className="font-medium">{hoveredRow.category}:</span>{" "}
              <span className="font-mono tabular-nums font-semibold">
                {formatRupeeSpaced(hoveredRow.amount)}
              </span>{" "}
              <span className="text-muted-foreground">({hoveredRow.share_pct}%)</span>
              {hoveredRow.included_types.length > 0 && (
                <span className="text-muted-foreground">
                  {" "}
                  · {hoveredRow.included_types.join(", ")}
                </span>
              )}
            </div>
          )}
        </div>

        {/* X-axis tick labels */}
        <div className="relative mt-2.5 h-5 w-full">
          {ticks.map((tick, i) => {
            const pct = (i / (ticks.length - 1)) * 100;
            return (
              <span
                key={`label-${tick}`}
                className="absolute top-0 -translate-x-1/2 whitespace-nowrap text-center text-[10px] sm:text-[11px] xl:text-xs font-normal text-foreground tabular-nums"
                style={{ left: `${pct}%` }}
              >
                {formatRupeeSpaced(tick)}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface BalanceSheetTableProps {
  title: string;
  headerLeft: string;
  headerRight: string;
  totalLabel: string;
  totalValue: number;
  rows: BalanceSheetRow[];
  href: string;
}

function BalanceSheetTable({
  title,
  headerLeft,
  headerRight,
  totalLabel,
  totalValue,
  rows,
  href,
}: BalanceSheetTableProps) {
  return (
    <div className="w-full">
      <h2 className="mb-4 text-center text-lg font-medium tracking-tight text-foreground">
        {title}
      </h2>
      <div className="overflow-hidden border border-[#c8cec4] dark:border-border">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-[#92b578] text-[#111815] dark:bg-[#4e6f3d] dark:text-[#f2f6ef]">
              <th className="px-3.5 py-2.5 text-left font-semibold">{headerLeft}</th>
              <th className="px-3.5 py-2.5 text-right font-semibold">{headerRight}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => {
              const subtitle = row.included_types.length > 0 ? row.included_types.join(", ") : "";
              return (
                <tr
                  key={row.category}
                  className={
                    idx % 2 === 0
                      ? "bg-[#e7e8e4] dark:bg-muted/60"
                      : "bg-white dark:bg-card"
                  }
                >
                  <td
                    className="border-t border-r border-[#cfd4cb] px-3.5 py-2.5 font-medium text-foreground dark:border-border"
                    title={subtitle || undefined}
                  >
                    <Link href={href} className="block hover:underline underline-offset-2">
                      {row.category}
                    </Link>
                  </td>
                  <td className="border-t border-[#cfd4cb] px-3.5 py-2.5 text-right tabular-nums text-foreground dark:border-border">
                    {formatRupeeSpaced(row.amount)}
                  </td>
                </tr>
              );
            })}
            <tr className="bg-white font-semibold text-foreground dark:bg-card">
              <td className="border-t border-r border-[#cfd4cb] px-3.5 py-2.5 text-right dark:border-border">
                {totalLabel}
              </td>
              <td className="border-t border-[#cfd4cb] px-3.5 py-2.5 text-right tabular-nums dark:border-border">
                {formatRupeeSpaced(totalValue)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = React.useState<DashboardSummary | null>(null);
  const [reportData, setReportData] = React.useState<DashboardSummary | null>(null);
  const [reportOpen, setReportOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    api
      .getDashboardSummary()
      .then(setData)
      .catch((err) => toast.error(err instanceof Error ? err.message : "Failed to load dashboard"))
      .finally(() => setLoading(false));
  }, []);

  const openReport = async () => {
    try {
      const rep = await api.getClientReport();
      setReportData(rep);
      setReportOpen(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not generate report");
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-muted-foreground">
        Loading balance sheet...
      </div>
    );
  }
  if (!data) {
    return (
      <div className="py-16 text-center text-sm text-destructive">
        Unable to load dashboard data.
      </div>
    );
  }

  const sheet = data.balance_sheet ?? deriveFallbackBalanceSheet(data);

  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-6 py-2">
      {/* Minimal header */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="text-xs text-muted-foreground">
          <span className="font-medium text-foreground">{data.client.full_name}</span>
          {" · "}
          <span className="font-mono">{data.client.client_code}</span>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={openReport}>
          <FileText className="size-3.5" />
          Export PDF Report
        </Button>
      </div>

      {/* Main two-column balance sheet */}
      <section
        aria-label="Personal Balance Sheet"
        className="grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-0"
      >
        {/* Left: Total Assets */}
        <div className="flex flex-col justify-between gap-10 lg:border-r lg:border-[#c8c8be] lg:pr-10 dark:lg:border-border">
          <BalanceSheetTable
            title="Total Assets"
            headerLeft="Asset Category"
            headerRight="Asset Value"
            totalLabel="Total assets"
            totalValue={sheet.total_assets}
            rows={sheet.assets}
            href="/portfolio"
          />
          <StackedBarChart
            rows={sheet.assets}
            total={sheet.total_assets}
            colors={ASSET_COLORS}
            href="/portfolio"
          />
        </div>

        {/* Right: Total Liabilities */}
        <div className="flex flex-col justify-between gap-10 lg:pl-10">
          <BalanceSheetTable
            title="Total Liabilities"
            headerLeft="Debt Category"
            headerRight="Liabilities"
            totalLabel="Total liabilities"
            totalValue={sheet.total_liabilities}
            rows={sheet.liabilities}
            href="/debt"
          />
          <StackedBarChart
            rows={sheet.liabilities}
            total={sheet.total_liabilities}
            colors={LIABILITY_COLORS}
            href="/debt"
          />
        </div>
      </section>

      {/* Bottom Total Net Worth Strip */}
      <section
        aria-label="Total Net Worth"
        className="mt-10 border-t border-[#2d332e] border-b-[3px] border-b-[#2d332e] px-4 py-4 sm:px-6 dark:border-foreground/75 dark:border-b-foreground/90"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 sm:grid sm:grid-cols-3">
          <div className="hidden sm:block" />
          <p className="text-xl font-medium tracking-tight text-foreground sm:text-center sm:text-2xl">
            Total Net Worth:
          </p>
          <p
            className={`text-right text-xl font-medium tabular-nums sm:text-2xl ${
              sheet.net_worth < 0 ? "text-destructive" : "text-foreground"
            }`}
          >
            {formatRupeeSpaced(sheet.net_worth)}
          </p>
        </div>
      </section>

      {/* Printable Client Advisory Report Modal */}
      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogHeader>
          <DialogTitle>TrueYield OS — Client Advisory Report</DialogTitle>
          <DialogDescription>
            Consolidated post-cost, post-tax XIRR review ready to print or export as PDF.
          </DialogDescription>
        </DialogHeader>
        {reportData && (
          <div className="space-y-4 text-xs">
            <div className="flex justify-between rounded-lg border bg-secondary/40 p-3">
              <div>
                <p className="text-sm font-bold">{reportData.client.full_name}</p>
                <p className="text-muted-foreground">
                  {reportData.client.client_code} · {reportData.client.city}
                </p>
              </div>
              <div className="text-right font-mono tabular-nums">
                <p className="font-bold">Net Worth: {formatINR(reportData.kpis.net_worth, true)}</p>
                <p className="text-emerald-700">
                  XIRR: {formatPct(reportData.kpis.portfolio_net_xirr_pct)}
                </p>
              </div>
            </div>

            <div>
              <p className="mb-1.5 font-semibold">Advisor Mandate Notes</p>
              <p className="rounded border p-2.5 leading-relaxed text-muted-foreground">
                {reportData.client.advisor_notes}
              </p>
            </div>

            {reportData.report_findings.length > 0 && (
              <div>
                <p className="mb-1.5 font-semibold">Included FD Litmus Findings</p>
                <div className="space-y-1.5">
                  {reportData.report_findings.map((f) => (
                    <div
                      key={f.id}
                      className="flex items-center justify-between gap-2 rounded border p-2"
                    >
                      <div>
                        <p className="font-medium">{f.product_name}</p>
                        {f.advisor_note && (
                          <p className="text-[11px] text-muted-foreground">{f.advisor_note}</p>
                        )}
                      </div>
                      <Badge
                        variant={f.passed ? "outline" : "destructive"}
                        className="text-[10px]"
                      >
                        {formatPct(f.product_xirr_pct)} · {f.passed ? "PASS" : "FAIL"}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {reportData.holdings && (
              <div>
                <p className="mb-1.5 font-semibold">
                  Holdings Audit Summary ({reportData.holdings.length})
                </p>
                <div className="max-h-40 overflow-y-auto rounded border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Asset</TableHead>
                        <TableHead className="text-right">Value</TableHead>
                        <TableHead className="text-right">Net XIRR</TableHead>
                        <TableHead>Rating</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="font-mono text-[11px] tabular-nums">
                      {reportData.holdings.map((h, i) => (
                        <TableRow key={i}>
                          <TableCell className="font-sans">{h.name}</TableCell>
                          <TableCell className="text-right">
                            {formatINR(h.current_value, true)}
                          </TableCell>
                          <TableCell className="text-right">{formatPct(h.net_xirr_pct)}</TableCell>
                          <TableCell>{h.stars}★</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </div>
        )}
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => setReportOpen(false)}>
            Close
          </Button>
          <Button type="button" onClick={() => window.print()}>
            <Printer className="size-4" />
            Print / Save as PDF
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}
