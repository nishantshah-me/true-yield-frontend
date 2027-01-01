"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  CreditCard,
  FileText,
  Landmark,
  Plus,
  Printer,
  ShieldAlert,
  Sparkles,
  Star,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

import { AssetAllocationChart } from "@/components/asset-allocation-chart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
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

const ASSET_BAR_COLORS = ["#2f5d50", "#5f8f4e", "#b8892a"];
const LIABILITY_BAR_COLORS = ["#9c4f44", "#c98474"];

function formatRupeeSpaced(value: number): string {
  const abs = Math.round(Math.abs(value));
  const formatted = abs.toLocaleString("en-IN");
  return value < 0 ? `-₹ ${formatted}` : `₹ ${formatted}`;
}

function deriveFallbackBalanceSheet(data: DashboardSummary) {
  const fixedClasses = new Set(["Real Estate", "Property", "Commercial Real Estate", "Fixed Asset"]);
  const liquidClasses = new Set([
    "Equity",
    "Mutual Fund",
    "SGB",
    "Gold SGB",
    "Gold ETF",
    "Gold Mutual Fund",
    "Digital Gold",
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

const ASSET_CLASSES = [
  "Equity",
  "Mutual Fund",
  "Bond",
  "Cash",
  "Fixed Deposit",
  "SGB",
  "Real Estate",
  "PPF",
  "NPS",
  "Insurance Policy",
  "Other",
] as const;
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
  if (
    assetClass === "Equity" ||
    assetClass === "Mutual Fund" ||
    assetClass === "Bond" ||
    assetClass === "SGB" ||
    assetClass === "Cash" ||
    assetClass === "Fixed Deposit"
  ) {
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

interface BalanceSheetCardProps {
  title: string;
  subtitle: string;
  totalLabel: string;
  totalValue: number;
  rows: BalanceSheetRow[];
  colors: string[];
  href: string;
  addLabel: string;
  onAdd: () => void;
  icon: React.ReactNode;
}

function BalanceSheetCard({
  title,
  subtitle,
  totalLabel,
  totalValue,
  rows,
  colors,
  href,
  addLabel,
  onAdd,
  icon,
}: BalanceSheetCardProps) {
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);

  return (
    <Card className="flex h-full flex-col gap-0 overflow-hidden py-0 shadow-xs">
      <CardHeader className="flex flex-row items-start justify-between gap-3 border-b bg-muted/20 px-6 py-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            {icon}
            <CardTitle className="text-base font-semibold tracking-tight">{title}</CardTitle>
          </div>
          <CardDescription className="text-xs">{subtitle}</CardDescription>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 shrink-0 px-2.5 text-xs no-print"
          onClick={onAdd}
        >
          <Plus className="size-3.5" />
          {addLabel}
        </Button>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-5 p-6">
        {/* Segmented proportional bar */}
        <div className="space-y-2">
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
            {rows.map((row, idx) => {
              const pct = totalValue > 0 ? Math.max(0, (row.amount / totalValue) * 100) : 0;
              if (pct <= 0) return null;
              const dimmed = hoveredIdx !== null && hoveredIdx !== idx;
              return (
                <Link
                  key={row.category}
                  href={href}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  title={`${row.category}: ${formatINR(row.amount)} (${row.share_pct}%)`}
                  className="h-full transition-all duration-150 first:rounded-l-full last:rounded-r-full"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: colors[idx % colors.length],
                    opacity: dimmed ? 0.35 : 1,
                  }}
                />
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-muted-foreground">
            {rows.map((row, idx) => (
              <span
                key={row.category}
                className="flex items-center gap-1.5 cursor-default"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                <span
                  className="inline-block size-2 rounded-full"
                  style={{ backgroundColor: colors[idx % colors.length] }}
                />
                <span className="truncate">{row.category}</span>
                <span className="font-mono font-medium tabular-nums text-foreground">
                  {row.share_pct.toFixed(1)}%
                </span>
              </span>
            ))}
          </div>
        </div>

        {/* Clean breakdown rows */}
        <div className="divide-y rounded-lg border">
          {rows.map((row, idx) => {
            const isHovered = hoveredIdx === idx;
            return (
              <Link
                key={row.category}
                href={href}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className={`flex items-center justify-between gap-4 px-4 py-3 text-sm transition-colors ${
                  isHovered ? "bg-muted/60" : "hover:bg-muted/40"
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="size-2.5 shrink-0 rounded-[2px]"
                    style={{ backgroundColor: colors[idx % colors.length] }}
                  />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{row.category}</p>
                    {row.included_types.length > 0 && (
                      <p className="truncate text-[11px] text-muted-foreground">
                        {row.included_types.join(", ")}
                      </p>
                    )}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-mono font-semibold tabular-nums text-foreground">
                    {formatRupeeSpaced(row.amount)}
                  </p>
                  <p className="font-mono text-[11px] tabular-nums text-muted-foreground">
                    {row.share_pct.toFixed(1)}% share
                  </p>
                </div>
              </Link>
            );
          })}
          <div className="flex items-center justify-between bg-muted/35 px-4 py-3 text-sm font-semibold text-foreground">
            <span>{totalLabel}</span>
            <span className="font-mono tabular-nums">{formatRupeeSpaced(totalValue)}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function DashboardSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-6 py-2">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-36" />
          <Skeleton className="h-7 w-64" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 w-28" />
          <Skeleton className="h-9 w-36" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Skeleton className="h-[420px] rounded-xl lg:col-span-7" />
        <Skeleton className="h-[420px] rounded-xl lg:col-span-5" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Skeleton className="h-[300px] rounded-xl" />
        <Skeleton className="h-[300px] rounded-xl" />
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
    return <DashboardSkeleton />;
  }

  if (!data) {
    return (
      <div className="py-16 text-center text-sm text-destructive">
        Unable to load dashboard data.
      </div>
    );
  }

  const sheet = data.balance_sheet ?? deriveFallbackBalanceSheet(data);
  const totalGain = data.kpis.total_assets - data.kpis.total_invested;
  const gainPct =
    data.kpis.total_invested > 0 ? (totalGain / data.kpis.total_invested) * 100 : 0;
  const debtToAssetsPct =
    sheet.total_assets > 0 ? (sheet.total_liabilities / sheet.total_assets) * 100 : 0;
  const criticalCount = data.alerts.filter((a) => a.severity === "critical").length;

  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
            Private Advisory Overview
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {data.client.full_name}
            </h1>
            <Badge variant="outline" className="font-mono text-[10px] font-medium">
              {data.client.client_code}
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span>{data.client.city}</span>
            <span>·</span>
            <span>{data.client.risk_profile}</span>
            <span>·</span>
            <span>{data.client.tax_bracket_pct}% Tax Slab</span>
            <span>·</span>
            <span>Benchmark {formatPct(data.client.benchmark_pct, 1)}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <Button type="button" variant="outline" size="sm" onClick={() => setAssetOpen(true)}>
            <Plus className="size-3.5" />
            Add Asset
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setLiabilityOpen(true)}
          >
            <Plus className="size-3.5" />
            Add Liability
          </Button>
          <Button type="button" size="sm" onClick={openReport}>
            <FileText className="size-3.5" />
            Export Report
          </Button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <section
        aria-label="Key Portfolio Metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {/* Net Worth */}
        <Card className="relative gap-3 overflow-hidden border-primary/20 bg-gradient-to-br from-card to-muted/40 py-5 shadow-xs">
          <div className="absolute inset-x-0 top-0 h-1 bg-[#2f5d50]" />
          <CardContent className="space-y-1.5 px-5">
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span>Net Worth</span>
              <Wallet className="size-4 text-[#2f5d50]" />
            </div>
            <p
              className={`font-mono text-2xl font-bold tracking-tight tabular-nums ${
                sheet.net_worth < 0 ? "text-destructive" : "text-foreground"
              }`}
            >
              {formatINR(sheet.net_worth, true)}
            </p>
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span className="font-mono tabular-nums">{formatINR(sheet.net_worth)}</span>
              <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] tabular-nums">
                {debtToAssetsPct.toFixed(1)}% Debt
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Total Assets */}
        <Card className="gap-3 py-5 shadow-xs">
          <CardContent className="space-y-1.5 px-5">
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span>Total Assets</span>
              <Landmark className="size-4 text-[#5f8f4e]" />
            </div>
            <p className="font-mono text-2xl font-bold tracking-tight tabular-nums text-foreground">
              {formatINR(sheet.total_assets, true)}
            </p>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground">
                Cost {formatINR(data.kpis.total_invested, true)}
              </span>
              <span
                className={`font-mono font-medium tabular-nums ${
                  totalGain >= 0
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-destructive"
                }`}
              >
                {totalGain >= 0 ? "+" : ""}
                {formatINR(totalGain, true)} ({formatPct(gainPct, 1, true)})
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Total Liabilities */}
        <Card className="gap-3 py-5 shadow-xs">
          <CardContent className="space-y-1.5 px-5">
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span>Total Liabilities</span>
              <CreditCard className="size-4 text-[#9c4f44]" />
            </div>
            <p className="font-mono text-2xl font-bold tracking-tight tabular-nums text-foreground">
              {formatINR(sheet.total_liabilities, true)}
            </p>
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>
                {data.kpis.annual_debt_savings_potential > 0
                  ? `Save ${formatINR(data.kpis.annual_debt_savings_potential, true)}/yr`
                  : "Debt waterfall clear"}
              </span>
              <Link
                href="/calculator?tab=debt"
                className="inline-flex items-center gap-0.5 font-medium text-foreground hover:underline"
              >
                Optimize
                <ArrowUpRight className="size-3" />
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Portfolio Net XIRR */}
        <Card className="gap-3 py-5 shadow-xs">
          <CardContent className="space-y-1.5 px-5">
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span>Portfolio Net XIRR</span>
              <TrendingUp className="size-4 text-[#b8892a]" />
            </div>
            <div className="flex items-baseline gap-2">
              <p className="font-mono text-2xl font-bold tracking-tight tabular-nums text-foreground">
                {formatPct(data.kpis.portfolio_net_xirr_pct)}
              </p>
              <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                <Star className="size-2.5 fill-current" />
                {data.kpis.trueyield_star_rating.toFixed(1)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground">
                vs {formatPct(data.client.fd_benchmark_pct, 1)} FD floor
              </span>
              <span
                className={`font-mono font-medium tabular-nums ${
                  data.kpis.fd_spread_bps >= 0
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-destructive"
                }`}
              >
                {data.kpis.fd_spread_bps >= 0 ? "+" : ""}
                {Math.round(data.kpis.fd_spread_bps)} bps
              </span>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Primary Visual Row: Allocation Pie Chart + Action Alerts */}
      <section
        aria-label="Asset Allocation and Alerts"
        className="grid grid-cols-1 gap-6 lg:grid-cols-12"
      >
        <div className="lg:col-span-7">
          <AssetAllocationChart data={data} />
        </div>

        <div className="lg:col-span-5">
          <Card className="flex h-full flex-col gap-0 overflow-hidden py-0 shadow-xs">
            <CardHeader className="flex flex-row items-start justify-between gap-3 border-b bg-muted/20 px-6 py-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="size-4 text-muted-foreground" />
                  <CardTitle className="text-base font-semibold tracking-tight">
                    Actionable Alerts
                  </CardTitle>
                </div>
                <CardDescription className="text-xs">
                  Threshold flags across XIRR, fees, debt &amp; buy signals
                </CardDescription>
              </div>
              <Badge
                variant={criticalCount > 0 ? "destructive" : "outline"}
                className="font-mono text-[10px] tabular-nums"
              >
                {data.alerts.length} {data.alerts.length === 1 ? "alert" : "alerts"}
              </Badge>
            </CardHeader>

            <CardContent className="flex-1 overflow-y-auto p-4 sm:p-5 max-h-[380px]">
              {data.alerts.length === 0 ? (
                <div className="flex h-full min-h-[200px] flex-col items-center justify-center gap-2 text-center">
                  <CheckCircle2 className="size-8 text-emerald-600" />
                  <p className="text-sm font-medium text-foreground">All clear</p>
                  <p className="max-w-xs text-xs text-muted-foreground">
                    Every holding meets your benchmark floor with no urgent debt or fee flags.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {data.alerts.map((alert, idx) => {
                    const isCritical = alert.severity === "critical";
                    const isWarning = alert.severity === "warning";
                    return (
                      <Link
                        key={`${alert.category}-${idx}`}
                        href={alert.href}
                        className="group block rounded-lg border bg-card p-3 transition-colors hover:border-border hover:bg-muted/40"
                      >
                        <div className="flex items-start gap-2.5">
                          <div
                            className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md ${
                              isCritical
                                ? "bg-destructive/12 text-destructive"
                                : isWarning
                                  ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                  : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            }`}
                          >
                            {isCritical || isWarning ? (
                              <AlertTriangle className="size-3.5" />
                            ) : (
                              <Sparkles className="size-3.5" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                {alert.category}
                              </span>
                              <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                            </div>
                            <p className="text-xs font-semibold leading-snug text-foreground">
                              {alert.title}
                            </p>
                            <p className="text-[11px] leading-relaxed text-muted-foreground">
                              {alert.detail}
                            </p>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Personal Balance Sheet */}
      <section aria-label="Personal Balance Sheet" className="space-y-4">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <BalanceSheetCard
            title="Assets"
            subtitle="Grouped by liquidity & balance sheet classification"
            totalLabel="Total Assets"
            totalValue={sheet.total_assets}
            rows={sheet.assets}
            colors={ASSET_BAR_COLORS}
            href="/portfolio"
            addLabel="Add"
            onAdd={() => setAssetOpen(true)}
            icon={<Landmark className="size-4 text-[#2f5d50]" />}
          />

          <BalanceSheetCard
            title="Liabilities"
            subtitle="Long-term vs short-term debt obligations"
            totalLabel="Total Liabilities"
            totalValue={sheet.total_liabilities}
            rows={sheet.liabilities}
            colors={LIABILITY_BAR_COLORS}
            href="/calculator?tab=debt"
            addLabel="Add"
            onAdd={() => setLiabilityOpen(true)}
            icon={<CreditCard className="size-4 text-[#9c4f44]" />}
          />
        </div>

        {/* Net Worth Equation Strip */}
        <Card className="border-primary/15 bg-muted/30 py-4 shadow-xs">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 px-6">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="font-medium text-muted-foreground">Assets</span>
              <span className="font-mono font-semibold tabular-nums text-foreground">
                {formatRupeeSpaced(sheet.total_assets)}
              </span>
              <span className="text-muted-foreground">−</span>
              <span className="font-medium text-muted-foreground">Liabilities</span>
              <span className="font-mono font-semibold tabular-nums text-foreground">
                {formatRupeeSpaced(sheet.total_liabilities)}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-muted-foreground">Total Net Worth</span>
              <span
                className={`font-mono text-xl font-bold tabular-nums sm:text-2xl ${
                  sheet.net_worth < 0 ? "text-destructive" : "text-foreground"
                }`}
              >
                {formatRupeeSpaced(sheet.net_worth)}
              </span>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Conviction Equity Highlights */}
      {data.conviction_highlights.length > 0 && (
        <section aria-label="Equity Valuation Highlights" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-foreground">
                High-Conviction Equity Radar
              </h2>
              <p className="text-xs text-muted-foreground">
                DCF intrinsic value vs current market price across tracked theses
              </p>
            </div>
            <Button asChild variant="ghost" size="sm" className="text-xs no-print">
              <Link href="/stocks">
                View all stocks
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.conviction_highlights.map((stock) => {
              const mosPositive = stock.margin_of_safety_pct >= 0;
              return (
                <Link
                  key={stock.id}
                  href={`/value-investing?id=${stock.id}`}
                  className="group block"
                >
                  <Card className="h-full gap-3 py-4 shadow-xs transition-all group-hover:border-primary/30 group-hover:shadow-sm">
                    <CardContent className="space-y-3 px-5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-mono text-sm font-bold tracking-tight text-foreground">
                            {stock.ticker}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {stock.company_name}
                          </p>
                        </div>
                        <Badge
                          variant={mosPositive ? "outline" : "secondary"}
                          className={`shrink-0 font-mono text-[10px] ${
                            stock.margin_of_safety_pct >= 20
                              ? "border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                              : ""
                          }`}
                        >
                          {stock.signal}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-3 gap-2 rounded-lg bg-muted/35 p-2.5 text-[11px]">
                        <div>
                          <p className="text-muted-foreground">CMP</p>
                          <p className="font-mono font-semibold tabular-nums text-foreground">
                            ₹{stock.current_price.toLocaleString("en-IN")}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">IV₀</p>
                          <p className="font-mono font-semibold tabular-nums text-foreground">
                            ₹{Math.round(stock.intrinsic_value_today).toLocaleString("en-IN")}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-muted-foreground">MoS</p>
                          <p
                            className={`font-mono font-semibold tabular-nums ${
                              mosPositive
                                ? "text-emerald-700 dark:text-emerald-400"
                                : "text-destructive"
                            }`}
                          >
                            {formatPct(stock.margin_of_safety_pct, 1, true)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>
                          3Y Target:{" "}
                          <span className="font-mono font-medium text-foreground">
                            ₹{Math.round(stock.target_price_3y).toLocaleString("en-IN")}
                          </span>
                        </span>
                        <span>
                          Credibility:{" "}
                          <span className="font-mono font-medium text-foreground">
                            {stock.credibility_score.toFixed(1)}/10
                          </span>
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Add Asset Manually Modal */}
      <Dialog open={assetOpen} onOpenChange={setAssetOpen}>
        <DialogHeader>
          <DialogTitle>Add Asset</DialogTitle>
          <DialogDescription>
            Manually add an asset to update your balance sheet, allocation chart, and net worth.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleAddAsset} className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="dash-asset-name">Asset Name</Label>
            <Input
              id="dash-asset-name"
              required
              placeholder="e.g., HDFC Bank Shares, Savings Account Cash, Mumbai Flat"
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

            {reportData.gold_holdings && reportData.gold_holdings.length > 0 && (
              <div>
                <p className="mb-1.5 font-semibold">
                  Gold Holdings ({reportData.gold_holdings.length})
                </p>
                <div className="max-h-36 overflow-y-auto rounded border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Asset</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead className="text-right">Weight (g)</TableHead>
                        <TableHead className="text-right">Value</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="font-mono text-[11px] tabular-nums">
                      {reportData.gold_holdings.map((g, i) => (
                        <TableRow key={i}>
                          <TableCell className="font-sans">{g.name}</TableCell>
                          <TableCell className="font-sans">{g.gold_type}</TableCell>
                          <TableCell className="text-right">
                            {g.weight_grams > 0 ? g.weight_grams.toFixed(2) : "—"}
                          </TableCell>
                          <TableCell className="text-right">
                            {formatINR(g.current_value, true)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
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
