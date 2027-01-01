"use client";

import * as React from "react";
import { Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { api, type PortfolioResponse } from "@/lib/api";
import { formatINR, formatPct } from "@/lib/finance-math";

const CATEGORIES = [
  "All",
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
];

export default function PortfolioPage() {
  const [data, setData] = React.useState<PortfolioResponse | null>(null);
  const [category, setCategory] = React.useState("All");
  const [addOpen, setAddOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    name: "",
    asset_class: "Mutual Fund",
    source: "CAMS / MFCentral",
    plan_type: "Direct",
    invested_amount: 500000,
    current_value: 625000,
    expense_ratio_pct: 0.65,
    gross_xirr_pct: 15.2,
    net_xirr_pct: 14.55,
    holding_years: 2.0,
    notes: "",
  });

  const loadHoldings = React.useCallback(async (cat: string) => {
    try {
      const res = await api.listHoldings(cat);
      setData(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load holdings");
    }
  }, []);

  React.useEffect(() => {
    void loadHoldings(category);
  }, [category, loadHoldings]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createHolding(form);
      toast.success("Holding added and rated by net XIRR");
      setAddOpen(false);
      void loadHoldings(category);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Add failed");
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.deleteHolding(id);
      toast.success("Holding removed");
      void loadHoldings(category);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Module 3 · Multi-Asset Ledger &amp; 5-Star Rating Engine
          </p>
          <h1 className="text-2xl font-bold tracking-tight">Portfolio XIRR &amp; Policy Audit</h1>
          <p className="text-sm text-muted-foreground">
            Every holding is scored strictly 1–5★ on net post-expense XIRR against your configured
            benchmark rate—never external marketing ratings.
          </p>
        </div>
        <Button type="button" onClick={() => setAddOpen(true)}>
          <Plus className="size-4" />
          Add Holding
        </Button>
      </div>

      {data && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Card className="py-4">
            <CardContent className="space-y-1">
              <p className="text-xs text-muted-foreground">Filtered Corpus</p>
              <p className="font-mono text-xl font-bold tabular-nums">
                {formatINR(data.summary.total_current_value, true)}
              </p>
              <p className="font-mono text-[11px] text-muted-foreground">
                Invested {formatINR(data.summary.total_invested, true)}
              </p>
            </CardContent>
          </Card>
          <Card className="py-4">
            <CardContent className="space-y-1">
              <p className="text-xs text-muted-foreground">Weighted Net XIRR</p>
              <p className="font-mono text-xl font-bold tabular-nums text-emerald-700">
                {formatPct(data.summary.weighted_net_xirr_pct)}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Benchmark: {data.benchmark_pct ?? data.equity_hurdle_pct}%
              </p>
            </CardContent>
          </Card>
          <Card className="py-4">
            <CardContent className="space-y-1">
              <p className="text-xs text-muted-foreground">Annual Expense Drag</p>
              <p className="font-mono text-xl font-bold tabular-nums text-[#c35b3f]">
                {formatINR(data.summary.total_annual_fee_drag, true)}/yr
              </p>
              <p className="text-[11px] text-muted-foreground">Across regular plans &amp; fees</p>
            </CardContent>
          </Card>
          <Card className="py-4">
            <CardContent className="space-y-1">
              <p className="text-xs text-muted-foreground">Below Benchmark</p>
              <p className="font-mono text-xl font-bold tabular-nums text-[#c35b3f]">
                {data.summary.below_benchmark_count ?? data.summary.failing_fd_count}
              </p>
              <p className="text-[11px] text-muted-foreground">Flagged for exit review</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              category === cat
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-accent"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* PortfolioXIRRDataTable */}
      <Card data-blueprint="<PortfolioXIRRDataTable/>">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Holdings &amp; Policies Ledger</CardTitle>
          <CardDescription>
            Sources: Zerodha Kite, CDSL CAS, CAMS / MFCentral, Policy Audit &amp; Manual Ledger.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Asset / Policy</TableHead>
                <TableHead>Class / Source</TableHead>
                <TableHead className="text-right">Value</TableHead>
                <TableHead className="text-right">Fee Drag</TableHead>
                <TableHead className="text-right">Net XIRR</TableHead>
                <TableHead>Rating</TableHead>
                <TableHead>Benchmark</TableHead>
                <TableHead>Action Flag</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody className="font-mono text-xs tabular-nums">
              {data?.holdings.map((h) => (
                <TableRow key={h.id}>
                  <TableCell className="font-sans">
                    <div className="font-semibold">{h.name}</div>
                    <div className="text-[11px] text-muted-foreground">{h.plan_type} Plan</div>
                  </TableCell>
                  <TableCell className="font-sans">
                    <div className="text-xs font-medium">{h.asset_class}</div>
                    <div className="text-[11px] text-muted-foreground">{h.source}</div>
                  </TableCell>
                  <TableCell className="text-right">{formatINR(h.current_value, true)}</TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    {formatPct(h.expense_ratio_pct)}
                  </TableCell>
                  <TableCell
                    className={`text-right font-bold ${
                      h.passed_benchmark ? "text-emerald-700" : "text-[#c35b3f]"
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
                    <Badge
                      variant={h.passed_benchmark ? "outline" : "destructive"}
                      className={`text-[10px] ${
                        h.passed_benchmark ? "border-emerald-700/40 text-emerald-700" : ""
                      }`}
                    >
                      {h.passed_benchmark ? "PASS" : "FAIL"}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-sans">
                    {h.exit_flag !== "None" ? (
                      <Badge
                        variant="secondary"
                        className="text-[10px] border-[#c35b3f]/40 text-[#c35b3f]"
                      >
                        {h.exit_flag}
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground text-[11px]">Retain</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={() => handleDelete(h.id)}
                    >
                      <Trash2 className="size-3.5 text-muted-foreground" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogHeader>
          <DialogTitle>Add Portfolio Holding / Policy</DialogTitle>
          <DialogDescription>
            Automatically checks against your configured benchmark and computes 1–5★ TrueYield rating.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleAdd} className="space-y-3">
          <div className="space-y-1">
            <Label>Name</Label>
            <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Asset Class</Label>
              <select
                className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
                value={form.asset_class}
                onChange={(e) => setForm({ ...form, asset_class: e.target.value })}
              >
                {CATEGORIES.slice(1).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label>Plan Type</Label>
              <select
                className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
                value={form.plan_type}
                onChange={(e) => setForm({ ...form, plan_type: e.target.value })}
              >
                <option value="Direct">Direct</option>
                <option value="Regular">Regular</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Invested (₹)</Label>
              <Input
                type="number"
                className="font-mono"
                value={form.invested_amount}
                onChange={(e) => setForm({ ...form, invested_amount: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1">
              <Label>Current Value (₹)</Label>
              <Input
                type="number"
                className="font-mono"
                value={form.current_value}
                onChange={(e) => setForm({ ...form, current_value: Number(e.target.value) })}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label>Expense %</Label>
              <Input
                type="number"
                step="0.05"
                className="font-mono"
                value={form.expense_ratio_pct}
                onChange={(e) => setForm({ ...form, expense_ratio_pct: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1">
              <Label>Gross XIRR %</Label>
              <Input
                type="number"
                step="0.1"
                className="font-mono"
                value={form.gross_xirr_pct}
                onChange={(e) => setForm({ ...form, gross_xirr_pct: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1">
              <Label>Net XIRR %</Label>
              <Input
                type="number"
                step="0.1"
                className="font-mono"
                value={form.net_xirr_pct}
                onChange={(e) => setForm({ ...form, net_xirr_pct: Number(e.target.value) })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit">Add &amp; Rate Holding</Button>
          </DialogFooter>
        </form>
      </Dialog>
    </div>
  );
}
