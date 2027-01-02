"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Briefcase,
  Eye,
  Plus,
  ScanSearch,
  Search,
  ShieldCheck,
  Target,
  Trash2,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { api, type EquityThesisData, type SectorMasterItem, type StockMasterItem } from "@/lib/api";
import {
  formatPct,
  formatStockPrice,
  getCurrencySymbol,
} from "@/lib/finance-math";

const MARKET_PRESETS = [
  { label: "India · NSE (₹ / Cr)", country: "India", exchange: "NSE", currency: "INR", scale_unit: "Cr" },
  { label: "India · BSE (₹ / Cr)", country: "India", exchange: "BSE", currency: "INR", scale_unit: "Cr" },
  { label: "USA · NASDAQ ($ / M)", country: "USA", exchange: "NASDAQ", currency: "USD", scale_unit: "M" },
  { label: "USA · NYSE ($ / M)", country: "USA", exchange: "NYSE", currency: "USD", scale_unit: "M" },
  { label: "UK · LSE (£ / M)", country: "UK", exchange: "LSE", currency: "GBP", scale_unit: "M" },
  { label: "EU · EUR (€ / M)", country: "EU", exchange: "EURONEXT", currency: "EUR", scale_unit: "M" },
];

type StatusFilter = "All" | "Invested" | "Watchlist";
type ValuationFilter = "All" | "Undervalued" | "Fair Value" | "Overvalued";
type CircleFilter = "All" | "In Circle" | "Outside Circle";

const DEFAULT_FORM = {
  ticker: "",
  company_name: "",
  sector: "Industrials",
  country: "India",
  exchange: "NSE",
  currency: "INR",
  scale_unit: "Cr",
  status: "Invested" as "Invested" | "Watchlist",
  shares_owned: 100,
  in_circle_of_competence: true,
  current_price: 500,
  diluted_shares_cr: 50,
  base_revenue_cr: 10000,
  revenue_growth_pct: 14,
  ebitda_margin_pct: 22,
  wacc_pct: 11.5,
  exit_pe_multiple: 25,
  thesis_summary: "",
  key_risks: "",
  account_id: null as number | null,
  family_member_id: null as number | null,
};

function formatShares(shares: number): string {
  if (!Number.isFinite(shares) || shares <= 0) return "0";
  return Number.isInteger(shares)
    ? shares.toLocaleString("en-IN")
    : shares.toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

function getDecisionCue(stock: EquityThesisData): string {
  const isOwned = stock.status === "Invested";
  const label = stock.valuation.valuation_label;
  if (label === "Undervalued") {
    return isOwned ? "Good to keep & buy more" : "Good to buy";
  }
  if (label === "Fair Value") {
    return isOwned ? "Hold existing shares" : "Wait for margin of safety";
  }
  return isOwned ? "Consider selling / trimming" : "Overvalued — do not buy";
}

function getVerdictBadgeClass(label: string, action: string): string {
  if (label === "Undervalued") {
    return action === "Strong Buy"
      ? "border-transparent bg-emerald-700 text-white hover:bg-emerald-700"
      : "border-emerald-700/40 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300";
  }
  if (label === "Fair Value") {
    return "border-[#ca9b4b]/50 bg-[#ca9b4b]/10 text-[#8a6523] dark:text-[#e5c07b]";
  }
  return "border-transparent bg-[#c35b3f] text-white hover:bg-[#c35b3f]";
}

export default function StocksPage() {
  const router = useRouter();
  const [stocks, setStocks] = React.useState<EquityThesisData[]>([]);
  const [masterStocks, setMasterStocks] = React.useState<StockMasterItem[]>([]);
  const [sectorOptions, setSectorOptions] = React.useState<SectorMasterItem[]>([]);
  const [selectedMasterId, setSelectedMasterId] = React.useState<string>("");
  const [scanningId, setScanningId] = React.useState<number | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("All");
  const [valuationFilter, setValuationFilter] = React.useState<ValuationFilter>("All");
  const [circleFilter, setCircleFilter] = React.useState<CircleFilter>("All");
  const [search, setSearch] = React.useState("");
  const [addOpen, setAddOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [form, setForm] = React.useState(DEFAULT_FORM);

  const loadStocks = React.useCallback(async () => {
    try {
      const list = await api.listTheses();
      setStocks(list);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load stocks");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadStocks();
  }, [loadStocks]);

  const openAddModal = (mode: "Invested" | "Watchlist") => {
    setSelectedMasterId("");
    setForm({
      ...DEFAULT_FORM,
      status: mode,
      shares_owned: mode === "Invested" ? 100 : 0,
    });
    setAddOpen(true);
    void api.listStockMaster().then(setMasterStocks).catch(() => {});
    void api.listSectorMaster().then(setSectorOptions).catch(() => {});
  };

  const handlePickMaster = (masterIdStr: string) => {
    setSelectedMasterId(masterIdStr);
    const m = masterStocks.find((item) => String(item.id) === masterIdStr);
    if (!m) return;
    setForm((prev) => ({
      ...prev,
      ticker: m.ticker,
      company_name: m.company_name,
      sector: m.sector,
      country: m.country,
      exchange: m.exchange,
      currency: m.currency,
      scale_unit: m.scale_unit,
      current_price: m.current_price,
      diluted_shares_cr: m.diluted_shares_cr,
      base_revenue_cr: m.base_revenue_cr,
      revenue_growth_pct: m.revenue_growth_pct,
      ebitda_margin_pct: m.ebitda_margin_pct,
      wacc_pct: m.wacc_pct,
      exit_pe_multiple: m.exit_pe_multiple,
      thesis_summary: m.thesis_summary,
      key_risks: m.key_risks,
    }));
  };

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return stocks.filter((s) => {
      if (statusFilter !== "All" && (s.status ?? "Watchlist") !== statusFilter) return false;
      if (valuationFilter !== "All" && s.valuation.valuation_label !== valuationFilter) {
        return false;
      }
      const inCircle = s.in_circle_of_competence ?? true;
      if (circleFilter === "In Circle" && !inCircle) return false;
      if (circleFilter === "Outside Circle" && inCircle) return false;
      if (q) {
        const hay = `${s.ticker} ${s.company_name} ${s.sector} ${s.valuation.signal}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [stocks, statusFilter, valuationFilter, circleFilter, search]);

  const metrics = React.useMemo(() => {
    const undervalued = stocks.filter((s) => s.valuation.valuation_label === "Undervalued").length;
    const fairValue = stocks.filter((s) => s.valuation.valuation_label === "Fair Value").length;
    const overvalued = stocks.filter((s) => s.valuation.valuation_label === "Overvalued").length;
    const portfolio = stocks.filter((s) => s.status === "Invested").length;
    const watchlist = stocks.filter((s) => (s.status ?? "Watchlist") === "Watchlist").length;
    const inCircle = stocks.filter((s) => s.in_circle_of_competence ?? true).length;
    return { undervalued, fairValue, overvalued, portfolio, watchlist, inCircle };
  }, [stocks]);

  const handleToggleCircle = async (stock: EquityThesisData) => {
    const nextCircle = !(stock.in_circle_of_competence ?? true);
    try {
      const updated = await api.updateThesis(stock.id, { in_circle_of_competence: nextCircle });
      setStocks((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      toast.success(
        nextCircle
          ? `${updated.ticker} marked within Circle of Competence`
          : `${updated.ticker} moved outside Circle of Competence`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update circle of competence");
    }
  };

  const handleAddStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.ticker.trim() || !form.company_name.trim()) return;
    if (form.status === "Invested" && form.shares_owned <= 0) {
      toast.error("Enter how many shares you own (greater than 0).");
      return;
    }
    if (form.current_price <= 0 || form.diluted_shares_cr <= 0 || form.base_revenue_cr <= 0) {
      toast.error("Current price, diluted shares, and revenue must be greater than zero.");
      return;
    }
    setSaving(true);
    try {
      const marketCapCr = form.current_price * form.diluted_shares_cr;
      await api.createThesis({
        ticker: form.ticker.trim().toUpperCase(),
        company_name: form.company_name.trim(),
        sector: form.sector.trim() || "Industrials",
        country: form.country,
        exchange: form.exchange,
        currency: form.currency,
        scale_unit: form.scale_unit,
        status: form.status,
        shares_owned: form.status === "Invested" ? form.shares_owned : 0,
        in_circle_of_competence: form.in_circle_of_competence,
        current_price: form.current_price,
        diluted_shares_cr: form.diluted_shares_cr,
        base_revenue_cr: form.base_revenue_cr,
        revenue_growth_pct: form.revenue_growth_pct,
        ebitda_margin_pct: form.ebitda_margin_pct,
        wacc_pct: form.wacc_pct,
        exit_pe_multiple: form.exit_pe_multiple,
        ev_cr: Math.max(Math.round(marketCapCr), 1),
        pe_ratio: form.exit_pe_multiple,
        thesis_summary: form.thesis_summary.trim(),
        key_risks: form.key_risks.trim(),
        account_id: form.account_id,
        family_member_id: form.family_member_id,
      });
      toast.success(
        form.status === "Invested"
          ? `Added ${formatShares(form.shares_owned)} shares of ${form.ticker.trim().toUpperCase()} to Portfolio`
          : `Added ${form.ticker.trim().toUpperCase()} to Watchlist`
      );
      setAddOpen(false);
      setForm(DEFAULT_FORM);
      await loadStocks();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add stock");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (stock: EquityThesisData) => {
    try {
      await api.deleteThesis(stock.id);
      setStocks((prev) => prev.filter((item) => item.id !== stock.id));
      toast.success(`${stock.ticker} removed from Stocks`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove stock");
    }
  };

  const handleScanStock = async (stock: EquityThesisData) => {
    setScanningId(stock.id);
    try {
      await api.scanStock(stock.id);
      toast.success(`AI Checklist Scan completed for ${stock.ticker}`);
      router.push(`/value-investing?id=${stock.id}#section-scan`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to scan stock");
    } finally {
      setScanningId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Module 1 · Circle of Competence
          </p>
          <h1 className="text-2xl font-bold tracking-tight">Stocks</h1>
          <p className="text-sm text-muted-foreground">
            No buy-price or P&amp;L tracking. Track only what you own (shares) or watch, judged by
            one question: is the business undervalued (Buy), fairly valued (Hold), or overvalued
            (Sell) at today&apos;s price?
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => openAddModal("Invested")}>
            <Briefcase className="size-4" />
            Add to Portfolio
          </Button>
          <Button type="button" variant="outline" onClick={() => openAddModal("Watchlist")}>
            <Eye className="size-4" />
            Add to Watchlist
          </Button>
        </div>
      </div>

      {/* Valuation Verdict Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Undervalued — Buy"
          icon={<TrendingUp />}
          value={metrics.undervalued}
          badge={{ text: "Buy", tone: "positive" }}
          subtitle="Good to buy or keep"
        />
        <KpiCard
          label="Fair Value — Hold"
          icon={<Target />}
          value={metrics.fairValue}
          badge={{ text: "Hold", tone: "warning" }}
          subtitle="Hold owned / wait on watchlist"
        />
        <KpiCard
          label="Overvalued — Sell"
          icon={<TrendingDown />}
          value={metrics.overvalued}
          badge={{ text: "Sell", tone: "negative" }}
          subtitle="Consider selling / avoid"
        />
        <KpiCard
          label="Portfolio / Watchlist"
          icon={<Briefcase />}
          value={
            <>
              {metrics.portfolio} <span className="text-muted-foreground">/</span>{" "}
              {metrics.watchlist}
            </>
          }
          subtitle={`${metrics.inCircle} in Circle of Competence`}
        />
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(["All", "Invested", "Watchlist"] as StatusFilter[]).map((pill) => (
            <button
              key={pill}
              type="button"
              onClick={() => setStatusFilter(pill)}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === pill
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:bg-accent"
              }`}
            >
              {pill === "Invested" ? "In Portfolio" : pill}
            </button>
          ))}
          <span className="mx-1 hidden h-4 w-px bg-border sm:inline-block" />
          {(["All", "Undervalued", "Fair Value", "Overvalued"] as ValuationFilter[]).map((pill) => (
            <button
              key={pill}
              type="button"
              onClick={() => setValuationFilter(pill)}
              className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                valuationFilter === pill
                  ? "border-primary/60 bg-secondary text-foreground font-semibold"
                  : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              {pill === "All" ? "All Verdicts" : pill}
            </button>
          ))}
          <span className="mx-1 hidden h-4 w-px bg-border sm:inline-block" />
          <button
            type="button"
            onClick={() =>
              setCircleFilter((prev) => (prev === "In Circle" ? "All" : "In Circle"))
            }
            className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
              circleFilter === "In Circle"
                ? "border-emerald-700/50 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground"
            }`}
          >
            Circle Only
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search ticker, company, verdict..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8 pl-8 text-xs"
          />
        </div>
      </div>

      {/* Decision-First Stocks Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Buy / Hold / Sell Decisions</CardTitle>
          <CardDescription>
            Click any stock to inspect its business thesis, DCF assumptions, management execution,
            and custom ratios. Purchase price is intentionally ignored.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              Loading stocks...
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
              <p className="text-sm text-muted-foreground">
                {stocks.length === 0
                  ? "No stocks added yet. Add a stock you own or want to watch."
                  : "No stocks match your current filters."}
              </p>
              {stocks.length === 0 && (
                <div className="flex gap-2">
                  <Button type="button" size="sm" onClick={() => openAddModal("Invested")}>
                    <Plus className="size-3.5" />
                    Add to Portfolio
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => openAddModal("Watchlist")}
                  >
                    <Plus className="size-3.5" />
                    Add to Watchlist
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Stock</TableHead>
                  <TableHead>Valuation &amp; Verdict</TableHead>
                  <TableHead className="text-right">Margin of Safety</TableHead>
                  <TableHead>Position</TableHead>
                  <TableHead>Circle</TableHead>
                  <TableHead className="text-right">Business Outlook</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="font-mono text-xs tabular-nums">
                {filtered.map((s) => {
                  const isInvested = s.status === "Invested";
                  const inCircle = s.in_circle_of_competence ?? true;
                  const valLabel = s.valuation.valuation_label;
                  const valAction = s.valuation.action;
                  return (
                    <TableRow key={s.id}>
                      <TableCell className="font-sans">
                        <Link
                          href={`/value-investing?id=${s.id}`}
                          className="group block focus:outline-none"
                        >
                          <div className="font-semibold group-hover:text-primary group-hover:underline underline-offset-2">
                            {s.company_name}
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <span className="font-mono font-medium text-foreground/80">
                              {s.ticker}
                            </span>
                            <span>·</span>
                            <span>{s.sector}</span>
                            {(s.currency && s.currency !== "INR") && (
                              <Badge variant="outline" className="text-[9px] px-1 py-0 font-mono">
                                {s.country} · {s.currency}
                              </Badge>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1">
                            {s.account && <LinkedAccountBadge account={s.account} className="mt-1" />}
                            <FamilyMemberBadge member={s.family_member} className="mt-1" />
                          </div>
                        </Link>
                      </TableCell>
                      <TableCell className="font-sans">
                        <div className="space-y-1">
                          <Badge
                            variant="outline"
                            className={`text-[11px] font-semibold whitespace-nowrap ${getVerdictBadgeClass(valLabel, valAction)}`}
                          >
                            {s.valuation.signal}
                          </Badge>
                          <p className="text-[11px] text-muted-foreground">{getDecisionCue(s)}</p>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div
                          className={`text-sm font-bold ${
                            s.valuation.margin_of_safety_pct >= 5
                              ? "text-emerald-700"
                              : s.valuation.margin_of_safety_pct < -10
                                ? "text-[#c35b3f]"
                                : "text-foreground"
                          }`}
                        >
                          {formatPct(s.valuation.margin_of_safety_pct, 1, true)}
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          IV₀ {formatStockPrice(s.valuation.intrinsic_value_today, s.currency)} vs{" "}
                          {formatStockPrice(s.current_price, s.currency)}
                        </div>
                      </TableCell>
                      <TableCell className="font-sans">
                        {isInvested ? (
                          <div>
                            <div className="font-mono font-semibold text-foreground">
                              {formatShares(s.shares_owned ?? 0)} shares
                            </div>
                            <div className="text-[10px] text-emerald-700 font-medium">
                              In Portfolio
                            </div>
                          </div>
                        ) : (
                          <Badge variant="secondary" className="text-[10px]">
                            Watchlist
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="font-sans">
                        <button
                          type="button"
                          onClick={() => void handleToggleCircle(s)}
                          className="cursor-pointer"
                          title="Click to toggle Circle of Competence"
                        >
                          <Badge
                            variant="outline"
                            className={`text-[10px] ${
                              inCircle
                                ? "border-emerald-700/40 text-emerald-700"
                                : "text-muted-foreground"
                            }`}
                          >
                            {inCircle ? (
                              <span className="inline-flex items-center gap-1">
                                <ShieldCheck className="size-3" />
                                In Circle
                              </span>
                            ) : (
                              "Outside"
                            )}
                          </Badge>
                        </button>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="font-semibold text-foreground">
                          {formatPct(s.valuation.implied_cagr_5y_pct, 1)} / yr (5Y)
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          Mgmt {s.credibility_score.toFixed(1)}/10
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-xs"
                            disabled={scanningId === s.id}
                            onClick={() => void handleScanStock(s)}
                          >
                            <ScanSearch className="size-3" />
                            {scanningId === s.id ? "Scanning..." : "Scan"}
                          </Button>
                          <Button asChild size="sm" variant="ghost" className="h-7 px-2 text-xs">
                            <Link href={`/value-investing?id=${s.id}`}>
                              Detail
                              <ArrowRight className="size-3" />
                            </Link>
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="size-7"
                            aria-label={`Remove ${s.ticker}`}
                            onClick={() => void handleDelete(s)}
                          >
                            <Trash2 className="size-3.5 text-muted-foreground" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Add Stock Sheet — Portfolio or Watchlist, NO Buying Price */}
      <Sheet open={addOpen} onOpenChange={setAddOpen}>
        <SheetContent side="right" className="w-full overflow-y-auto p-6 gap-0 sm:max-w-xl">
          <SheetHeader className="p-0 pb-4 pr-6">
            <SheetTitle>
              {form.status === "Invested" ? "Add Stock to Portfolio" : "Add Stock to Watchlist"}
            </SheetTitle>
            <SheetDescription>
              No buying price required. We only check whether it makes sense to keep, buy, or sell
              based on today&apos;s price and the future of the business.
            </SheetDescription>
          </SheetHeader>
        <form onSubmit={handleAddStock} className="space-y-3">
          {masterStocks.length > 0 && (
            <div className="space-y-1 rounded-lg border bg-muted/30 p-2.5">
              <Label htmlFor="master-quickfill" className="text-[11px] font-semibold">
                Quick-Fill from Stocks Master (saves re-typing across clients)
              </Label>
              <select
                id="master-quickfill"
                value={selectedMasterId}
                onChange={(e) => handlePickMaster(e.target.value)}
                className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="">-- Select from Stocks Master or enter new below --</option>
                {masterStocks.map((m) => (
                  <option key={m.id} value={String(m.id)}>
                    {m.ticker} — {m.company_name} ({m.country} · {m.currency}/{m.scale_unit})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Two-way mode toggle */}
          <div className="grid grid-cols-2 gap-2 rounded-lg border bg-muted/40 p-1">
            <button
              type="button"
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  status: "Invested",
                  shares_owned: prev.shares_owned > 0 ? prev.shares_owned : 100,
                }))
              }
              className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                form.status === "Invested"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Already in Portfolio
            </button>
            <button
              type="button"
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  status: "Watchlist",
                  shares_owned: 0,
                }))
              }
              className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                form.status === "Watchlist"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Watchlist Only
            </button>
          </div>

          <div
            className={`grid gap-3 ${form.status === "Invested" ? "grid-cols-2" : "grid-cols-1"}`}
          >
            <div className="space-y-1">
              <Label htmlFor="stock-ticker">Ticker</Label>
              <Input
                id="stock-ticker"
                required
                placeholder="e.g., ITC"
                value={form.ticker}
                onChange={(e) => setForm({ ...form, ticker: e.target.value })}
              />
            </div>
            {form.status === "Invested" && (
              <div className="space-y-1">
                <Label htmlFor="stock-shares-owned">Shares Owned</Label>
                <Input
                  id="stock-shares-owned"
                  type="number"
                  min={1}
                  step="any"
                  required
                  placeholder="e.g., 1100"
                  className="font-mono"
                  value={form.shares_owned}
                  onChange={(e) => setForm({ ...form, shares_owned: Number(e.target.value) })}
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="stock-company">Company Name</Label>
              <Input
                id="stock-company"
                required
                placeholder="e.g., ITC Ltd"
                value={form.company_name}
                onChange={(e) => setForm({ ...form, company_name: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="stock-sector">Sector</Label>
              <Input
                id="stock-sector"
                list="stock-sector-datalist"
                placeholder="e.g., FMCG & Diversified"
                value={form.sector}
                onChange={(e) => setForm({ ...form, sector: e.target.value })}
              />
              <datalist id="stock-sector-datalist">
                {sectorOptions.map((sec) => (
                  <option key={sec.id} value={sec.name} />
                ))}
              </datalist>
            </div>
          </div>

          <AccountLinkSelect
            id="stock-account"
            label="Linked Demat Account"
            value={form.account_id}
            onChange={(accountId) => setForm({ ...form, account_id: accountId })}
            preferredTypes={["Demat"]}
          />

          <FamilyMemberSelect
            id="stock-family-member"
            value={form.family_member_id}
            onChange={(memberId) => setForm({ ...form, family_member_id: memberId })}
          />

          <label className="flex cursor-pointer items-center gap-2 rounded-md border bg-muted/30 px-3 py-2 text-xs">
            <input
              type="checkbox"
              checked={form.in_circle_of_competence}
              onChange={(e) => setForm({ ...form, in_circle_of_competence: e.target.checked })}
              className="size-3.5 accent-primary"
            />
            <span className="font-medium">Within our Circle of Competence</span>
          </label>

          <div className="space-y-1">
            <Label>Country, Currency &amp; Scale</Label>
            <select
              value={
                MARKET_PRESETS.find(
                  (p) =>
                    p.country === form.country &&
                    p.exchange === form.exchange &&
                    p.currency === form.currency
                )?.label ?? MARKET_PRESETS[0].label
              }
              onChange={(e) => {
                const p = MARKET_PRESETS.find((x) => x.label === e.target.value);
                if (p) {
                  setForm((prev) => ({
                    ...prev,
                    country: p.country,
                    exchange: p.exchange,
                    currency: p.currency,
                    scale_unit: p.scale_unit,
                  }));
                }
              }}
              className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-xs"
            >
              {MARKET_PRESETS.map((p) => (
                <option key={p.label} value={p.label}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-1">
            <p className="mb-2 text-[11px] font-medium text-muted-foreground">
              Business valuation inputs ({form.currency} · numbers in {form.scale_unit})
            </p>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="stock-cmp">
                  Current Price ({getCurrencySymbol(form.currency)})
                </Label>
                <Input
                  id="stock-cmp"
                  type="number"
                  min={0.01}
                  step="0.01"
                  required
                  className="font-mono"
                  value={form.current_price}
                  onChange={(e) => setForm({ ...form, current_price: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="stock-shares">Total Shares ({form.scale_unit})</Label>
                <Input
                  id="stock-shares"
                  type="number"
                  min={0.01}
                  step="0.01"
                  required
                  className="font-mono"
                  value={form.diluted_shares_cr}
                  onChange={(e) => setForm({ ...form, diluted_shares_cr: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="stock-revenue">
                  Revenue ({getCurrencySymbol(form.currency)} {form.scale_unit})
                </Label>
                <Input
                  id="stock-revenue"
                  type="number"
                  min={0.01}
                  step="1"
                  required
                  className="font-mono"
                  value={form.base_revenue_cr}
                  onChange={(e) => setForm({ ...form, base_revenue_cr: Number(e.target.value) })}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="space-y-1">
              <Label htmlFor="stock-growth">Rev Growth %</Label>
              <Input
                id="stock-growth"
                type="number"
                step="0.5"
                className="font-mono"
                value={form.revenue_growth_pct}
                onChange={(e) => setForm({ ...form, revenue_growth_pct: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="stock-margin">EBITDA %</Label>
              <Input
                id="stock-margin"
                type="number"
                step="0.5"
                className="font-mono"
                value={form.ebitda_margin_pct}
                onChange={(e) => setForm({ ...form, ebitda_margin_pct: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="stock-wacc">WACC %</Label>
              <Input
                id="stock-wacc"
                type="number"
                step="0.25"
                className="font-mono"
                value={form.wacc_pct}
                onChange={(e) => setForm({ ...form, wacc_pct: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="stock-pe">Exit P/E</Label>
              <Input
                id="stock-pe"
                type="number"
                step="0.5"
                className="font-mono"
                value={form.exit_pe_multiple}
                onChange={(e) => setForm({ ...form, exit_pe_multiple: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="stock-thesis">Why this business? (optional)</Label>
            <Textarea
              id="stock-thesis"
              rows={2}
              placeholder="Moat, durability, and future business outlook..."
              value={form.thesis_summary}
              onChange={(e) => setForm({ ...form, thesis_summary: e.target.value })}
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="stock-risks">Key Risks (optional)</Label>
            <Input
              id="stock-risks"
              placeholder="e.g., Regulatory risk, margin pressure"
              value={form.key_risks}
              onChange={(e) => setForm({ ...form, key_risks: e.target.value })}
            />
          </div>

          <SheetFooter className="mt-6 flex-row justify-end gap-2 p-0">
            <Button type="button" variant="ghost" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving
                ? "Adding..."
                : form.status === "Invested"
                  ? "Add to Portfolio"
                  : "Add to Watchlist"}
            </Button>
          </SheetFooter>
        </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
