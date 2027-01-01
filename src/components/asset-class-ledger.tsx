"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";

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
import { api, type PortfolioHolding, type PortfolioResponse } from "@/lib/api";
import { formatINR, formatPct } from "@/lib/finance-math";

export interface AssetClassOption {
  value: string;
  label: string;
  defaultSource: string;
  defaultPlanType?: "Direct" | "Regular";
  defaultExpenseRatioPct?: number;
  defaultReturnPct?: number;
  placeholder?: string;
}

interface AssetClassLedgerProps {
  eyebrow: string;
  title: string;
  description: string;
  tableTitle: string;
  tableDescription: string;
  addLabel: string;
  emptyTitle: string;
  emptyDescription: string;
  classes: AssetClassOption[];
  showFilterPills?: boolean;
  showSubBreakdown?: boolean;
  showPlanTypeBadge?: boolean;
  showSurplusCashBanner?: boolean;
}

export function AssetClassLedger({
  eyebrow,
  title,
  description,
  tableTitle,
  tableDescription,
  addLabel,
  emptyTitle,
  emptyDescription,
  classes,
  showFilterPills = false,
  showSubBreakdown = false,
  showPlanTypeBadge = true,
  showSurplusCashBanner = false,
}: AssetClassLedgerProps) {
  const [data, setData] = React.useState<PortfolioResponse | null>(null);
  const [surplusCash, setSurplusCash] = React.useState<number | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [selectedFilter, setSelectedFilter] = React.useState<string>("All");
  const [addOpen, setAddOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const defaultOpt = classes[0];
  const makeInitialForm = React.useCallback(
    (opt: AssetClassOption) => ({
      name: "",
      asset_class: opt.value,
      source: opt.defaultSource,
      plan_type: (opt.defaultPlanType ?? "Direct") as "Direct" | "Regular",
      invested_amount: 100000,
      current_value: 100000,
      expense_ratio_pct: opt.defaultExpenseRatioPct ?? 0,
      gross_xirr_pct: opt.defaultReturnPct ?? 7.5,
      net_xirr_pct: Math.max(
        0,
        Number(((opt.defaultReturnPct ?? 7.5) - (opt.defaultExpenseRatioPct ?? 0)).toFixed(2))
      ),
      holding_years: 2.0,
      notes: "",
    }),
    []
  );

  const [form, setForm] = React.useState(() => makeInitialForm(defaultOpt));

  const classValues = React.useMemo(() => classes.map((c) => c.value), [classes]);

  const loadHoldings = React.useCallback(async () => {
    try {
      const [res, cfg] = await Promise.all([
        api.listHoldingsByClasses(classValues),
        showSurplusCashBanner ? api.getClientConfig().catch(() => null) : Promise.resolve(null),
      ]);
      setData(res);
      if (cfg) {
        setSurplusCash(cfg.surplus_cash);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load holdings");
    } finally {
      setLoading(false);
    }
  }, [classValues, showSurplusCashBanner]);

  React.useEffect(() => {
    void loadHoldings();
  }, [loadHoldings]);

  const visibleHoldings: PortfolioHolding[] = React.useMemo(() => {
    if (!data) return [];
    if (selectedFilter === "All") return data.holdings;
    return data.holdings.filter((h) => h.asset_class === selectedFilter);
  }, [data, selectedFilter]);

  const subTotals = React.useMemo(() => {
    if (!data) return [];
    return classes.map((opt) => {
      const items = data.holdings.filter((h) => h.asset_class === opt.value);
      const totalValue = items.reduce((sum, h) => sum + h.current_value, 0);
      return {
        ...opt,
        count: items.length,
        totalValue,
      };
    });
  }, [classes, data]);

  const visibleValue = visibleHoldings.reduce((sum, h) => sum + h.current_value, 0);
  const visibleInvested = visibleHoldings.reduce((sum, h) => sum + h.invested_amount, 0);
  const visibleGain = visibleValue - visibleInvested;
  const visibleWeightedXirr =
    visibleValue > 0
      ? visibleHoldings.reduce((sum, h) => sum + h.current_value * h.net_xirr_pct, 0) / visibleValue
      : 0;
  const visibleFeeDrag = visibleHoldings.reduce((sum, h) => sum + h.annual_fee_drag, 0);

  const openAddDialog = (presetClass?: string) => {
    const opt = classes.find((c) => c.value === presetClass) ?? defaultOpt;
    setForm(makeInitialForm(opt));
    setAddOpen(true);
  };

  const handleClassChange = (value: string) => {
    const opt = classes.find((c) => c.value === value);
    if (!opt) return;
    setForm((prev) => ({
      ...prev,
      asset_class: opt.value,
      source: opt.defaultSource,
      plan_type: opt.defaultPlanType ?? "Direct",
      expense_ratio_pct: opt.defaultExpenseRatioPct ?? 0,
      gross_xirr_pct: opt.defaultReturnPct ?? prev.gross_xirr_pct,
      net_xirr_pct: Number(
        ((opt.defaultReturnPct ?? prev.gross_xirr_pct) - (opt.defaultExpenseRatioPct ?? 0)).toFixed(
          2
        )
      ),
    }));
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (form.invested_amount <= 0) {
      toast.error("Invested amount must be greater than zero.");
      return;
    }
    if (form.current_value < 0) {
      toast.error("Current value cannot be negative.");
      return;
    }
    setSaving(true);
    try {
      await api.createHolding({
        ...form,
        name: form.name.trim(),
        source: form.source.trim() || defaultOpt.defaultSource,
        notes: form.notes.trim(),
      });
      toast.success(`${form.asset_class} holding added`);
      setAddOpen(false);
      await loadHoldings();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add holding");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.deleteHolding(id);
      toast.success("Holding removed");
      await loadHoldings();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove holding");
    }
  };

  const activeOption = classes.find((c) => c.value === form.asset_class) ?? defaultOpt;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-44" />
            <Skeleton className="h-7 w-56" />
          </div>
          <Skeleton className="h-9 w-32" />
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            {eyebrow}
          </p>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        <Button type="button" onClick={() => openAddDialog(selectedFilter !== "All" ? selectedFilter : undefined)}>
          <Plus className="size-4" />
          {addLabel}
        </Button>
      </div>

      {showSurplusCashBanner && surplusCash !== null && (
        <Card className="border-primary/20 bg-muted/25 py-4 shadow-xs">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 px-6">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Unallocated Surplus Cash (Config &amp; Benchmark)
              </p>
              <p className="text-xs text-muted-foreground">
                Used in debt waterfall simulation and optionally included in your Dashboard pie
                chart Cash %.
              </p>
            </div>
            <div className="flex items-center gap-4">
              <p className="font-mono text-xl font-bold tabular-nums text-foreground">
                {formatINR(surplusCash, true)}
              </p>
              <Button asChild variant="outline" size="sm" className="text-xs">
                <Link href="/settings">
                  Update
                  <ArrowUpRight className="size-3.5" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="py-4 shadow-xs">
          <CardContent className="space-y-1">
            <p className="text-xs text-muted-foreground">Current Value</p>
            <p className="font-mono text-xl font-bold tabular-nums">
              {formatINR(visibleValue, true)}
            </p>
            <p className="font-mono text-[11px] text-muted-foreground">
              {visibleHoldings.length} {visibleHoldings.length === 1 ? "holding" : "holdings"}
            </p>
          </CardContent>
        </Card>

        <Card className="py-4 shadow-xs">
          <CardContent className="space-y-1">
            <p className="text-xs text-muted-foreground">Invested Cost</p>
            <p className="font-mono text-xl font-bold tabular-nums">
              {formatINR(visibleInvested, true)}
            </p>
            <p
              className={`font-mono text-[11px] tabular-nums ${
                visibleGain >= 0 ? "text-emerald-700 dark:text-emerald-400" : "text-destructive"
              }`}
            >
              {visibleGain >= 0 ? "+" : ""}
              {formatINR(visibleGain, true)} gain
            </p>
          </CardContent>
        </Card>

        <Card className="py-4 shadow-xs">
          <CardContent className="space-y-1">
            <p className="text-xs text-muted-foreground">Weighted Net XIRR</p>
            <p className="font-mono text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
              {formatPct(visibleWeightedXirr)}
            </p>
            <p className="text-[11px] text-muted-foreground">
              FD floor: {formatPct(data?.fd_benchmark_pct ?? 7.0, 1)}
            </p>
          </CardContent>
        </Card>

        <Card className="py-4 shadow-xs">
          <CardContent className="space-y-1">
            <p className="text-xs text-muted-foreground">Annual Expense Drag</p>
            <p className="font-mono text-xl font-bold tabular-nums text-[#c35b3f]">
              {formatINR(visibleFeeDrag, true)}/yr
            </p>
            <p className="text-[11px] text-muted-foreground">
              Benchmark: {formatPct(data?.benchmark_pct ?? data?.equity_hurdle_pct ?? 14.0, 1)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Optional sub-category breakdown cards (e.g., PPF, NPS, Insurance Policy, Other) */}
      {showSubBreakdown && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {subTotals.map((sub) => (
            <button
              key={sub.value}
              type="button"
              onClick={() =>
                setSelectedFilter((prev) => (prev === sub.value ? "All" : sub.value))
              }
              className={`cursor-pointer rounded-xl border p-4 text-left transition-colors ${
                selectedFilter === sub.value
                  ? "border-primary bg-primary/5"
                  : "bg-card hover:bg-muted/40"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-foreground">{sub.label}</p>
                <span className="font-mono text-[10px] text-muted-foreground">
                  {sub.count}
                </span>
              </div>
              <p className="mt-1.5 font-mono text-lg font-bold tabular-nums text-foreground">
                {formatINR(sub.totalValue, true)}
              </p>
            </button>
          ))}
        </div>
      )}

      {/* Optional filter pills */}
      {showFilterPills && classes.length > 1 && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedFilter("All")}
            className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              selectedFilter === "All"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-accent"
            }`}
          >
            All
          </button>
          {classes.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setSelectedFilter(opt.value)}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                selectedFilter === opt.value
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:bg-accent"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}

      {/* Holdings Table */}
      <Card className="shadow-xs">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{tableTitle}</CardTitle>
          <CardDescription>{tableDescription}</CardDescription>
        </CardHeader>
        <CardContent>
          {visibleHoldings.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed py-12 text-center">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">{emptyTitle}</p>
                <p className="max-w-md text-xs text-muted-foreground">{emptyDescription}</p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  openAddDialog(selectedFilter !== "All" ? selectedFilter : undefined)
                }
              >
                <Plus className="size-3.5" />
                {addLabel}
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Category / Source</TableHead>
                  <TableHead className="text-right">Invested</TableHead>
                  <TableHead className="text-right">Value</TableHead>
                  <TableHead className="text-right">Expense</TableHead>
                  <TableHead className="text-right">Net XIRR</TableHead>
                  <TableHead>Rating</TableHead>
                  <TableHead>Action Flag</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody className="font-mono text-xs tabular-nums">
                {visibleHoldings.map((h) => (
                  <TableRow key={h.id}>
                    <TableCell className="font-sans">
                      <div className="font-semibold">{h.name}</div>
                      {showPlanTypeBadge && (
                        <div className="text-[11px] text-muted-foreground">{h.plan_type} Plan</div>
                      )}
                      {h.notes && (
                        <div className="max-w-[260px] truncate text-[11px] text-muted-foreground">
                          {h.notes}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-sans">
                      <div className="text-xs font-medium">{h.asset_class}</div>
                      <div className="text-[11px] text-muted-foreground">{h.source}</div>
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {formatINR(h.invested_amount, true)}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatINR(h.current_value, true)}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {formatPct(h.expense_ratio_pct)}
                    </TableCell>
                    <TableCell
                      className={`text-right font-bold ${
                        h.passed_benchmark
                          ? "text-emerald-700 dark:text-emerald-400"
                          : h.passed_fd
                            ? "text-foreground"
                            : "text-[#c35b3f]"
                      }`}
                    >
                      {formatPct(h.net_xirr_pct)}
                    </TableCell>
                    <TableCell>
                      <div className="flex text-[#ca9b4b]">
                        {[1, 2, 3, 4, 5].map((i) => (
                          <Star
                            key={i}
                            className={`size-3.5 ${
                              i <= h.stars ? "fill-[#ca9b4b]" : "opacity-20"
                            }`}
                          />
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="font-sans">
                      {h.exit_flag !== "None" ? (
                        <Badge
                          variant="secondary"
                          className="border-[#c35b3f]/40 text-[10px] text-[#c35b3f]"
                        >
                          {h.exit_flag}
                        </Badge>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">Retain</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => handleDelete(h.id)}
                        aria-label={`Delete ${h.name}`}
                      >
                        <Trash2 className="size-3.5 text-muted-foreground" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Add Holding Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogHeader>
          <DialogTitle>{addLabel}</DialogTitle>
          <DialogDescription>
            Automatically reflects on your Balance Sheet, Asset Allocation chart, and Net Worth.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleAdd} className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="ledger-name">Name</Label>
            <Input
              id="ledger-name"
              required
              placeholder={activeOption.placeholder ?? "Enter holding name"}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="ledger-class">Category</Label>
              <select
                id="ledger-class"
                className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
                value={form.asset_class}
                onChange={(e) => handleClassChange(e.target.value)}
              >
                {classes.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="ledger-source">Source / Account</Label>
              <Input
                id="ledger-source"
                value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="ledger-invested">Invested (₹)</Label>
              <Input
                id="ledger-invested"
                type="number"
                min={1}
                required
                className="font-mono"
                value={form.invested_amount}
                onChange={(e) => setForm({ ...form, invested_amount: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ledger-value">Current Value (₹)</Label>
              <Input
                id="ledger-value"
                type="number"
                min={0}
                required
                className="font-mono"
                value={form.current_value}
                onChange={(e) => setForm({ ...form, current_value: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label htmlFor="ledger-expense">Expense %</Label>
              <Input
                id="ledger-expense"
                type="number"
                step="0.05"
                min={0}
                max={10}
                className="font-mono"
                value={form.expense_ratio_pct}
                onChange={(e) => setForm({ ...form, expense_ratio_pct: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ledger-gross">Gross XIRR %</Label>
              <Input
                id="ledger-gross"
                type="number"
                step="0.1"
                className="font-mono"
                value={form.gross_xirr_pct}
                onChange={(e) => setForm({ ...form, gross_xirr_pct: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ledger-net">Net XIRR %</Label>
              <Input
                id="ledger-net"
                type="number"
                step="0.1"
                className="font-mono"
                value={form.net_xirr_pct}
                onChange={(e) => setForm({ ...form, net_xirr_pct: Number(e.target.value) })}
              />
            </div>
          </div>

          {showPlanTypeBadge && (
            <div className="space-y-1">
              <Label htmlFor="ledger-plan">Plan Type</Label>
              <select
                id="ledger-plan"
                className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
                value={form.plan_type}
                onChange={(e) =>
                  setForm({ ...form, plan_type: e.target.value as "Direct" | "Regular" })
                }
              >
                <option value="Direct">Direct</option>
                <option value="Regular">Regular</option>
              </select>
            </div>
          )}

          <div className="space-y-1">
            <Label htmlFor="ledger-notes">Notes (optional)</Label>
            <Input
              id="ledger-notes"
              placeholder="Optional maturity date, lock-in, or advisory note"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Adding..." : addLabel}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </div>
  );
}
