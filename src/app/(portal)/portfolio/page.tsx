"use client";

import * as React from "react";
import { AlertTriangle, Gauge, Percent, Plus, Star, Trash2, Wallet } from "lucide-react";
import { toast } from "sonner";

import { AccountLinkSelect, LinkedAccountBadge } from "@/components/account-link-select";
import { FamilyMemberBadge, FamilyMemberSelect } from "@/components/family-member-select";
import { KpiCard } from "@/components/kpi-card";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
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
    account_id: null as number | null,
    family_member_id: null as number | null,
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

      {data && (() => {
        const corpusGain = data.summary.total_current_value - data.summary.total_invested;
        const corpusGainPct =
          data.summary.total_invested > 0
            ? (corpusGain / data.summary.total_invested) * 100
            : 0;
        const benchmarkPct = data.benchmark_pct ?? data.equity_hurdle_pct;
        const spreadBps = Math.round((data.summary.weighted_net_xirr_pct - benchmarkPct) * 100);
        const dragPct =
          data.summary.total_current_value > 0
            ? (data.summary.total_annual_fee_drag / data.summary.total_current_value) * 100
            : 0;
        const belowCount = data.summary.below_benchmark_count ?? data.summary.failing_fd_count;

        return (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Filtered Corpus"
              icon={<Wallet />}
              value={formatINR(data.summary.total_current_value, true)}
              badge={
                data.summary.total_invested > 0
                  ? {
                      text: formatPct(Math.abs(corpusGainPct), 1),
                      tone: corpusGain >= 0 ? "positive" : "negative",
                      direction: corpusGain >= 0 ? "up" : "down",
                    }
                  : undefined
              }
              subtitle={`Compared to ${formatINR(data.summary.total_invested, true)} invested`}
            />
            <KpiCard
              label="Weighted Net XIRR"
              icon={<Gauge />}
              value={formatPct(data.summary.weighted_net_xirr_pct)}
              badge={
                data.summary.total_current_value > 0
                  ? {
                      text: `${Math.abs(spreadBps)} bps`,
                      tone: spreadBps >= 0 ? "positive" : "negative",
                      direction: spreadBps >= 0 ? "up" : "down",
                    }
                  : undefined
              }
              subtitle={`Compared to ${formatPct(benchmarkPct, 1)} benchmark`}
            />
            <KpiCard
              label="Annual Expense Drag"
              icon={<Percent />}
              value={formatINR(data.summary.total_annual_fee_drag, true)}
              badge={
                data.summary.total_current_value > 0
                  ? {
                      text: formatPct(dragPct, 2),
                      tone: dragPct > 0 ? "negative" : "neutral",
                    }
                  : undefined
              }
              subtitle="Across regular plans & fees"
            />
            <KpiCard
              label="Below Benchmark"
              icon={<AlertTriangle />}
              value={belowCount}
              badge={
                belowCount > 0
                  ? { text: "Review", tone: "negative" }
                  : { text: "Clear", tone: "positive" }
              }
              subtitle="Flagged for exit review"
            />
          </div>
        );
      })()}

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
                    <div className="flex flex-wrap items-center gap-1">
                      {h.account && <LinkedAccountBadge account={h.account} className="mt-1" />}
                      <FamilyMemberBadge member={h.family_member} className="mt-1" />
                    </div>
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

      <Sheet open={addOpen} onOpenChange={setAddOpen}>
        <SheetContent side="right" className="w-full overflow-y-auto p-6 gap-0 sm:max-w-lg">
          <SheetHeader className="p-0 pb-4 pr-6">
            <SheetTitle>Add Portfolio Holding / Policy</SheetTitle>
            <SheetDescription>
              Automatically checks against your configured benchmark and computes 1–5★ TrueYield rating.
            </SheetDescription>
          </SheetHeader>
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
          <AccountLinkSelect
            id="portfolio-account"
            value={form.account_id}
            onChange={(accountId) => setForm({ ...form, account_id: accountId })}
          />
          <FamilyMemberSelect
            id="portfolio-family-member"
            value={form.family_member_id}
            onChange={(memberId) => setForm({ ...form, family_member_id: memberId })}
          />
          <SheetFooter className="mt-6 flex-row justify-end gap-2 p-0">
            <Button type="button" variant="ghost" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit">Add &amp; Rate Holding</Button>
          </SheetFooter>
        </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
