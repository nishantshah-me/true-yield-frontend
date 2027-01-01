"use client";

import * as React from "react";
import Link from "next/link";
import { FileText, Plus, Printer } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

const ASSET_CLASSES = ["Equity", "Mutual Fund", "SGB", "Insurance Policy", "Real Estate"] as const;
const LOAN_TYPES = ["Home Loan", "Commercial Mortgage", "Auto Loan", "Personal Loan"] as const;

const DEFAULT_ASSET_FORM = {
  name: "",
  asset_class: "Equity" as (typeof ASSET_CLASSES)[number],
  plan_type: "Direct" as "Direct" | "Regular",
  source: "Manual Ledger",
  invested_amount: 100000,
  current_value: 100000,
  expense_ratio_pct: 0,
  gross_xirr_pct: 12,
  net_xirr_pct: 12,
  notes: "",
};

const DEFAULT_LIABILITY_FORM = {
  name: "",
  lender: "HDFC Bank",
  loan_type: "Auto Loan" as (typeof LOAN_TYPES)[number],
  outstanding_principal: 500000,
  nominal_rate_pct: 9.5,
  monthly_emi: 15000,
  remaining_months: 36,
  tax_deductible: false,
  notes: "",
};

function getAssetBucketLabel(assetClass: string): string {
  if (assetClass === "Real Estate") return "Large and fixed assets";
  if (assetClass === "Equity" || assetClass === "Mutual Fund" || assetClass === "SGB") {
    return "Liquid assets";
  }
  return "Policies & other assets";
}

function getLiabilityBucketLabel(loanType: string, remainingMonths: number): string {
  if (loanType === "Home Loan" || loanType === "Commercial Mortgage" || remainingMonths > 36) {
    return "Long-term liabilities";
  }
  return "Short-term liabilities";
}

interface BalanceSheetTableProps {
  title: string;
  headerLeft: string;
  headerRight: string;
  totalLabel: string;
  totalValue: number;
  rows: BalanceSheetRow[];
  href: string;
  addLabel: string;
  onAdd: () => void;
}

function BalanceSheetTable({
  title,
  headerLeft,
  headerRight,
  totalLabel,
  totalValue,
  rows,
  href,
  addLabel,
  onAdd,
}: BalanceSheetTableProps) {
  return (
    <div className="w-full">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="hidden sm:block sm:w-32" />
        <h2 className="text-center text-lg font-medium tracking-tight text-foreground">
          {title}
        </h2>
        <div className="flex justify-end sm:w-32">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 px-2.5 text-xs no-print"
            onClick={onAdd}
          >
            <Plus className="size-3.5" />
            {addLabel}
          </Button>
        </div>
      </div>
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

  const [assetOpen, setAssetOpen] = React.useState(false);
  const [savingAsset, setSavingAsset] = React.useState(false);
  const [assetForm, setAssetForm] = React.useState(DEFAULT_ASSET_FORM);

  const [liabilityOpen, setLiabilityOpen] = React.useState(false);
  const [savingLiability, setSavingLiability] = React.useState(false);
  const [liabilityForm, setLiabilityForm] = React.useState(DEFAULT_LIABILITY_FORM);

  const loadDashboard = React.useCallback(async () => {
    try {
      const summary = await api.getDashboardSummary();
      setData(summary);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleAddAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetForm.name.trim()) return;
    if (assetForm.invested_amount <= 0) {
      toast.error("Invested amount must be greater than zero.");
      return;
    }
    if (assetForm.current_value < 0) {
      toast.error("Current value cannot be negative.");
      return;
    }
    setSavingAsset(true);
    try {
      await api.createHolding({
        ...assetForm,
        name: assetForm.name.trim(),
        notes: assetForm.notes.trim(),
      });
      toast.success("Asset added to balance sheet");
      setAssetOpen(false);
      setAssetForm(DEFAULT_ASSET_FORM);
      await loadDashboard();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add asset");
    } finally {
      setSavingAsset(false);
    }
  };

  const handleAddLiability = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!liabilityForm.name.trim()) return;
    if (liabilityForm.outstanding_principal <= 0) {
      toast.error("Outstanding principal must be greater than zero.");
      return;
    }
    setSavingLiability(true);
    try {
      await api.createLiability({
        ...liabilityForm,
        name: liabilityForm.name.trim(),
        lender: liabilityForm.lender.trim() || "HDFC Bank",
        notes: liabilityForm.notes.trim(),
      });
      toast.success("Liability added to balance sheet");
      setLiabilityOpen(false);
      setLiabilityForm(DEFAULT_LIABILITY_FORM);
      await loadDashboard();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add liability");
    } finally {
      setSavingLiability(false);
    }
  };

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
            addLabel="Add Asset"
            onAdd={() => setAssetOpen(true)}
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
            addLabel="Add Liability"
            onAdd={() => setLiabilityOpen(true)}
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

      {/* Add Asset Manually Modal */}
      <Dialog open={assetOpen} onOpenChange={setAssetOpen}>
        <DialogHeader>
          <DialogTitle>Add Asset</DialogTitle>
          <DialogDescription>
            Manually add an asset to update your balance sheet and net worth.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleAddAsset} className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="dash-asset-name">Asset Name</Label>
            <Input
              id="dash-asset-name"
              required
              placeholder="e.g., HDFC Bank Shares, Nifty 50 Index, Mumbai Flat"
              value={assetForm.name}
              onChange={(e) => setAssetForm({ ...assetForm, name: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="dash-asset-class">Asset Class</Label>
              <select
                id="dash-asset-class"
                className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
                value={assetForm.asset_class}
                onChange={(e) =>
                  setAssetForm({
                    ...assetForm,
                    asset_class: e.target.value as (typeof ASSET_CLASSES)[number],
                  })
                }
              >
                {ASSET_CLASSES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-muted-foreground">
                Bucket: {getAssetBucketLabel(assetForm.asset_class)}
              </p>
            </div>
            <div className="space-y-1">
              <Label htmlFor="dash-asset-plan">Plan Type</Label>
              <select
                id="dash-asset-plan"
                className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
                value={assetForm.plan_type}
                onChange={(e) =>
                  setAssetForm({
                    ...assetForm,
                    plan_type: e.target.value as "Direct" | "Regular",
                  })
                }
              >
                <option value="Direct">Direct</option>
                <option value="Regular">Regular</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="dash-asset-invested">Invested Amount (₹)</Label>
              <Input
                id="dash-asset-invested"
                type="number"
                min={1}
                required
                className="font-mono"
                value={assetForm.invested_amount}
                onChange={(e) =>
                  setAssetForm({ ...assetForm, invested_amount: Number(e.target.value) })
                }
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="dash-asset-value">Current Value (₹)</Label>
              <Input
                id="dash-asset-value"
                type="number"
                min={0}
                required
                className="font-mono"
                value={assetForm.current_value}
                onChange={(e) =>
                  setAssetForm({ ...assetForm, current_value: Number(e.target.value) })
                }
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label htmlFor="dash-asset-ter">Expense %</Label>
              <Input
                id="dash-asset-ter"
                type="number"
                step="0.05"
                min={0}
                max={10}
                className="font-mono"
                value={assetForm.expense_ratio_pct}
                onChange={(e) =>
                  setAssetForm({ ...assetForm, expense_ratio_pct: Number(e.target.value) })
                }
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="dash-asset-gross">Gross XIRR %</Label>
              <Input
                id="dash-asset-gross"
                type="number"
                step="0.1"
                className="font-mono"
                value={assetForm.gross_xirr_pct}
                onChange={(e) =>
                  setAssetForm({ ...assetForm, gross_xirr_pct: Number(e.target.value) })
                }
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="dash-asset-net">Net XIRR %</Label>
              <Input
                id="dash-asset-net"
                type="number"
                step="0.1"
                className="font-mono"
                value={assetForm.net_xirr_pct}
                onChange={(e) =>
                  setAssetForm({ ...assetForm, net_xirr_pct: Number(e.target.value) })
                }
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="dash-asset-notes">Notes (optional)</Label>
            <Input
              id="dash-asset-notes"
              placeholder="Optional context or account source"
              value={assetForm.notes}
              onChange={(e) => setAssetForm({ ...assetForm, notes: e.target.value })}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setAssetOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingAsset}>
              {savingAsset ? "Adding..." : "Add Asset"}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>

      {/* Add Liability Manually Modal */}
      <Dialog open={liabilityOpen} onOpenChange={setLiabilityOpen}>
        <DialogHeader>
          <DialogTitle>Add Liability</DialogTitle>
          <DialogDescription>
            Manually add a loan or liability to update your balance sheet and net worth.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleAddLiability} className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="dash-liab-name">Liability / Loan Name</Label>
            <Input
              id="dash-liab-name"
              required
              placeholder="e.g., Home Loan, Car Loan, Personal Loan"
              value={liabilityForm.name}
              onChange={(e) => setLiabilityForm({ ...liabilityForm, name: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="dash-liab-type">Loan Type</Label>
              <select
                id="dash-liab-type"
                className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
                value={liabilityForm.loan_type}
                onChange={(e) => {
                  const loanType = e.target.value as (typeof LOAN_TYPES)[number];
                  setLiabilityForm({
                    ...liabilityForm,
                    loan_type: loanType,
                    tax_deductible:
                      loanType === "Home Loan" || loanType === "Commercial Mortgage",
                  });
                }}
              >
                {LOAN_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-muted-foreground">
                Bucket:{" "}
                {getLiabilityBucketLabel(liabilityForm.loan_type, liabilityForm.remaining_months)}
              </p>
            </div>
            <div className="space-y-1">
              <Label htmlFor="dash-liab-lender">Lender</Label>
              <Input
                id="dash-liab-lender"
                value={liabilityForm.lender}
                onChange={(e) => setLiabilityForm({ ...liabilityForm, lender: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="space-y-1">
              <Label htmlFor="dash-liab-principal">Principal (₹)</Label>
              <Input
                id="dash-liab-principal"
                type="number"
                min={1}
                required
                className="font-mono"
                value={liabilityForm.outstanding_principal}
                onChange={(e) =>
                  setLiabilityForm({
                    ...liabilityForm,
                    outstanding_principal: Number(e.target.value),
                  })
                }
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="dash-liab-rate">Rate (%)</Label>
              <Input
                id="dash-liab-rate"
                type="number"
                step="0.1"
                min={0}
                max={45}
                className="font-mono"
                value={liabilityForm.nominal_rate_pct}
                onChange={(e) =>
                  setLiabilityForm({ ...liabilityForm, nominal_rate_pct: Number(e.target.value) })
                }
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="dash-liab-emi">EMI (₹)</Label>
              <Input
                id="dash-liab-emi"
                type="number"
                min={0}
                className="font-mono"
                value={liabilityForm.monthly_emi}
                onChange={(e) =>
                  setLiabilityForm({ ...liabilityForm, monthly_emi: Number(e.target.value) })
                }
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="dash-liab-months">Months Left</Label>
              <Input
                id="dash-liab-months"
                type="number"
                min={1}
                max={480}
                className="font-mono"
                value={liabilityForm.remaining_months}
                onChange={(e) =>
                  setLiabilityForm({ ...liabilityForm, remaining_months: Number(e.target.value) })
                }
              />
            </div>
          </div>
          <label className="flex cursor-pointer items-center gap-2 rounded-md border bg-muted/30 px-3 py-2 text-xs">
            <input
              type="checkbox"
              checked={liabilityForm.tax_deductible}
              onChange={(e) =>
                setLiabilityForm({ ...liabilityForm, tax_deductible: e.target.checked })
              }
              className="size-3.5 accent-primary"
            />
            <span className="font-medium">Interest is tax-deductible</span>
          </label>
          <div className="space-y-1">
            <Label htmlFor="dash-liab-notes">Notes (optional)</Label>
            <Input
              id="dash-liab-notes"
              placeholder="Optional prepayment or rate notes"
              value={liabilityForm.notes}
              onChange={(e) => setLiabilityForm({ ...liabilityForm, notes: e.target.value })}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setLiabilityOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingLiability}>
              {savingLiability ? "Adding..." : "Add Liability"}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>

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
