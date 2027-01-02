"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  Database,
  Globe,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { api, type SectorMasterItem, type StockMasterItem } from "@/lib/api";
import {
  formatStockPrice,
  formatStockScale,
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

const DEFAULT_MASTER_FORM = {
  ticker: "",
  company_name: "",
  sector: "Technology",
  country: "USA",
  exchange: "NASDAQ",
  currency: "USD",
  scale_unit: "M",
  current_price: 200,
  diluted_shares_cr: 1500,
  base_revenue_cr: 50000,
  revenue_growth_pct: 14,
  ebitda_margin_pct: 28,
  fcff_conversion_pct: 70,
  pat_margin_pct: 20,
  net_cash_cr: 5000,
  wacc_pct: 9.5,
  terminal_growth_pct: 4.0,
  exit_pe_multiple: 26,
  debt_to_equity: 0.2,
  roce_pct: 24,
  roe_pct: 22,
  pe_ratio: 26,
  ev_to_ebitda: 18,
  ev_cr: 300000,
  maint_capex_cr: 2000,
  thesis_summary: "",
  key_risks: "",
};

export default function StocksMasterPage() {
  const router = useRouter();
  const [items, setItems] = React.useState<StockMasterItem[]>([]);
  const [sectors, setSectors] = React.useState<SectorMasterItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [countryFilter, setCountryFilter] = React.useState<"All" | "India" | "USA" | "Other">("All");
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const PAGE_SIZE = 50;
  const [addOpen, setAddOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [syncingEod, setSyncingEod] = React.useState(false);
  const [form, setForm] = React.useState(DEFAULT_MASTER_FORM);

  // Assign to Client modal state
  const [assignItem, setAssignItem] = React.useState<StockMasterItem | null>(null);
  const [assignStatus, setAssignStatus] = React.useState<"Invested" | "Watchlist">("Watchlist");
  const [assignShares, setAssignShares] = React.useState(10);
  const [assigning, setAssigning] = React.useState(false);

  const loadMaster = React.useCallback(async () => {
    try {
      const [list, sectorList] = await Promise.all([
        api.listStockMaster(),
        api.listSectorMaster().catch(() => []),
      ]);
      setItems(list);
      setSectors(sectorList);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load Stocks Master");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadMaster();
  }, [loadMaster]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (countryFilter === "India" && item.country !== "India") return false;
      if (countryFilter === "USA" && item.country !== "USA") return false;
      if (countryFilter === "Other" && (item.country === "India" || item.country === "USA")) {
        return false;
      }
      if (q) {
        const hay = `${item.ticker} ${item.company_name} ${item.sector} ${item.country} ${item.exchange}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, countryFilter, search]);

  React.useEffect(() => {
    setPage(1);
  }, [countryFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = React.useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage]
  );

  const handlePresetChange = (presetLabel: string) => {
    const preset = MARKET_PRESETS.find((p) => p.label === presetLabel);
    if (!preset) return;
    setForm((prev) => ({
      ...prev,
      country: preset.country,
      exchange: preset.exchange,
      currency: preset.currency,
      scale_unit: preset.scale_unit,
    }));
  };

  const handleCreateMaster = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.ticker.trim() || !form.company_name.trim()) return;
    setSaving(true);
    try {
      const marketCap = form.current_price * form.diluted_shares_cr;
      await api.createStockMaster({
        ...form,
        ticker: form.ticker.trim().toUpperCase(),
        company_name: form.company_name.trim(),
        ev_cr: Math.max(Math.round(marketCap), 1),
        pe_ratio: form.exit_pe_multiple,
      });
      toast.success(`Saved ${form.ticker.trim().toUpperCase()} (${form.country}) to Stocks Master`);
      setAddOpen(false);
      setForm(DEFAULT_MASTER_FORM);
      await loadMaster();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save to Stocks Master");
    } finally {
      setSaving(false);
    }
  };

  const handleSyncEod = async () => {
    setSyncingEod(true);
    try {
      const res = await api.syncStockMasterEod();
      toast.success(
        `EOD Sync (${res.trade_date ?? "latest"}): updated ${res.master_prices_updated.toLocaleString("en-IN")} prices` +
          (res.new_listings_added > 0 ? ` · +${res.new_listings_added} new listings` : "")
      );
      await loadMaster();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to sync NSE/BSE EOD prices");
    } finally {
      setSyncingEod(false);
    }
  };

  const handleDeleteMaster = async (item: StockMasterItem) => {
    try {
      await api.deleteStockMaster(item.id);
      setItems((prev) => prev.filter((x) => x.id !== item.id));
      toast.success(`Removed ${item.ticker} from Stocks Master`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove stock");
    }
  };

  const handleAssignToClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignItem) return;
    setAssigning(true);
    try {
      const created = await api.createThesis({
        ticker: assignItem.ticker,
        company_name: assignItem.company_name,
        sector: assignItem.sector,
        country: assignItem.country,
        exchange: assignItem.exchange,
        currency: assignItem.currency,
        scale_unit: assignItem.scale_unit,
        status: assignStatus,
        shares_owned: assignStatus === "Invested" ? assignShares : 0,
        in_circle_of_competence: true,
        current_price: assignItem.current_price,
        diluted_shares_cr: assignItem.diluted_shares_cr,
        base_revenue_cr: assignItem.base_revenue_cr,
        revenue_growth_pct: assignItem.revenue_growth_pct,
        ebitda_margin_pct: assignItem.ebitda_margin_pct,
        fcff_conversion_pct: assignItem.fcff_conversion_pct,
        pat_margin_pct: assignItem.pat_margin_pct,
        net_cash_cr: assignItem.net_cash_cr,
        wacc_pct: assignItem.wacc_pct,
        terminal_growth_pct: assignItem.terminal_growth_pct,
        exit_pe_multiple: assignItem.exit_pe_multiple,
        debt_to_equity: assignItem.debt_to_equity,
        roce_pct: assignItem.roce_pct,
        roe_pct: assignItem.roe_pct,
        pe_ratio: assignItem.pe_ratio,
        ev_to_ebitda: assignItem.ev_to_ebitda,
        ev_cr: assignItem.ev_cr,
        maint_capex_cr: assignItem.maint_capex_cr,
        thesis_summary: assignItem.thesis_summary,
        key_risks: assignItem.key_risks,
      });
      toast.success(`Added ${assignItem.ticker} to client ${assignStatus}`);
      setAssignItem(null);
      router.push(`/value-investing?id=${created.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to assign stock to client");
    } finally {
      setAssigning(false);
    }
  };

  const sym = getCurrencySymbol(form.currency);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Others · Shared Multi-Country Catalog
          </p>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Database className="size-6 text-primary" />
            Stocks Master
          </h1>
          <p className="text-sm text-muted-foreground">
            Shared master list of Indian (₹ / Cr) and International / USA ($ / M &amp; B) stocks.
            Any stock added to a client&apos;s portfolio or watchlist is automatically saved here
            for one-click reuse across clients.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => void handleSyncEod()}
            disabled={syncingEod}
          >
            <RefreshCw className={`size-4 ${syncingEod ? "animate-spin" : ""}`} />
            {syncingEod ? "Syncing EOD..." : "Sync NSE/BSE EOD"}
          </Button>
          <Button type="button" onClick={() => setAddOpen(true)}>
            <Plus className="size-4" />
            Add to Stocks Master
          </Button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(["All", "India", "USA", "Other"] as const).map((pill) => (
            <button
              key={pill}
              type="button"
              onClick={() => setCountryFilter(pill)}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                countryFilter === pill
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:bg-accent"
              }`}
            >
              {pill}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search ticker, company, exchange..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8 pl-8 text-xs"
          />
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Master Equity Directory ({filtered.length})</CardTitle>
          <CardDescription>
            Click &ldquo;Add to Client&rdquo; to assign any stock to the active client without
            re-entering fundamentals.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              Loading Stocks Master...
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No stocks found in Stocks Master for the current filter.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Stock</TableHead>
                  <TableHead>Market</TableHead>
                  <TableHead className="text-right">CMP</TableHead>
                  <TableHead className="text-right">Market Cap</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                  <TableHead className="text-right">ROCE / ROE</TableHead>
                  <TableHead className="text-right">Growth / EBITDA</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="font-mono text-xs tabular-nums">
                {paginated.map((item) => {
                  const mcap = item.current_price * item.diluted_shares_cr;
                  return (
                    <TableRow key={item.id}>
                      <TableCell className="font-sans">
                        <div className="font-semibold">{item.company_name}</div>
                        <div className="text-[11px] text-muted-foreground">
                          <span className="font-mono font-medium text-foreground/80">
                            {item.ticker}
                          </span>{" "}
                          · {item.sector}
                        </div>
                      </TableCell>
                      <TableCell className="font-sans">
                        <div className="flex items-center gap-1.5">
                          <Badge variant="outline" className="text-[10px]">
                            <Globe className="size-2.5 mr-1" />
                            {item.country} · {item.exchange}
                          </Badge>
                          <Badge variant="secondary" className="text-[10px] font-mono">
                            {item.currency} ({item.scale_unit})
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {formatStockPrice(item.current_price, item.currency)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatStockScale(mcap, item.currency, item.scale_unit)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatStockScale(item.base_revenue_cr, item.currency, item.scale_unit)}
                      </TableCell>
                      <TableCell className="text-right">
                        {item.roce_pct.toFixed(1)}% / {item.roe_pct.toFixed(1)}%
                      </TableCell>
                      <TableCell className="text-right">
                        {item.revenue_growth_pct.toFixed(1)}% / {item.ebitda_margin_pct.toFixed(1)}%
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 px-2.5 text-xs"
                            onClick={() => {
                              setAssignItem(item);
                              setAssignStatus("Watchlist");
                              setAssignShares(10);
                            }}
                          >
                            <Briefcase className="size-3" />
                            Add to Client
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="size-7"
                            onClick={() => void handleDeleteMaster(item)}
                            aria-label={`Delete ${item.ticker}`}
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
          {filtered.length > PAGE_SIZE && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-xs text-muted-foreground">
              <span>
                Showing {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filtered.length)} of{" "}
                {filtered.length.toLocaleString("en-IN")} stocks
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 px-2.5 text-xs"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <span className="font-mono tabular-nums">
                  Page {safePage} / {totalPages}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 px-2.5 text-xs"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add to Stocks Master Sheet */}
      <Sheet open={addOpen} onOpenChange={setAddOpen}>
        <SheetContent side="right" className="w-full overflow-y-auto p-6 gap-0 sm:max-w-xl">
          <SheetHeader className="p-0 pb-4 pr-6">
            <SheetTitle>Add Stock to Master List</SheetTitle>
            <SheetDescription>
              Supports India (₹ / Cr) and International / USA ($ / M &amp; B).
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleCreateMaster} className="space-y-3">
            <div className="space-y-1">
              <Label>Country, Currency &amp; Scale Preset</Label>
              <select
                value={
                  MARKET_PRESETS.find(
                    (p) =>
                      p.country === form.country &&
                      p.exchange === form.exchange &&
                      p.currency === form.currency
                  )?.label ?? MARKET_PRESETS[2].label
                }
                onChange={(e) => handlePresetChange(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-xs"
              >
                {MARKET_PRESETS.map((p) => (
                  <option key={p.label} value={p.label}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="m-ticker">Ticker</Label>
                <Input
                  id="m-ticker"
                  required
                  placeholder="e.g., AAPL"
                  value={form.ticker}
                  onChange={(e) => setForm({ ...form, ticker: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="m-company">Company Name</Label>
                <Input
                  id="m-company"
                  required
                  placeholder="e.g., Apple Inc."
                  value={form.company_name}
                  onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="m-sector">Sector</Label>
                <Input
                  id="m-sector"
                  list="master-sector-datalist"
                  value={form.sector}
                  onChange={(e) => setForm({ ...form, sector: e.target.value })}
                />
                <datalist id="master-sector-datalist">
                  {sectors.map((sec) => (
                    <option key={sec.id} value={sec.name} />
                  ))}
                </datalist>
              </div>
              <div className="space-y-1">
                <Label htmlFor="m-currency">Currency</Label>
                <select
                  id="m-currency"
                  value={form.currency}
                  onChange={(e) => setForm({ ...form, currency: e.target.value })}
                  className="h-9 w-full rounded-md border border-input bg-card px-2 text-xs"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="EUR">EUR (€)</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="m-scale">Scale Unit</Label>
                <select
                  id="m-scale"
                  value={form.scale_unit}
                  onChange={(e) => setForm({ ...form, scale_unit: e.target.value })}
                  className="h-9 w-full rounded-md border border-input bg-card px-2 text-xs"
                >
                  <option value="Cr">Crores (Cr)</option>
                  <option value="M">Millions (M)</option>
                  <option value="B">Billions (B)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="m-cmp">Price ({sym})</Label>
                <Input
                  id="m-cmp"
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
                <Label htmlFor="m-shares">Shares ({form.scale_unit})</Label>
                <Input
                  id="m-shares"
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
                <Label htmlFor="m-rev">
                  Revenue ({sym} {form.scale_unit})
                </Label>
                <Input
                  id="m-rev"
                  type="number"
                  min={0.01}
                  step="0.1"
                  required
                  className="font-mono"
                  value={form.base_revenue_cr}
                  onChange={(e) => setForm({ ...form, base_revenue_cr: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="space-y-1">
                <Label>Rev Growth %</Label>
                <Input
                  type="number"
                  step="0.5"
                  className="font-mono"
                  value={form.revenue_growth_pct}
                  onChange={(e) => setForm({ ...form, revenue_growth_pct: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-1">
                <Label>EBITDA %</Label>
                <Input
                  type="number"
                  step="0.5"
                  className="font-mono"
                  value={form.ebitda_margin_pct}
                  onChange={(e) => setForm({ ...form, ebitda_margin_pct: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-1">
                <Label>WACC %</Label>
                <Input
                  type="number"
                  step="0.25"
                  className="font-mono"
                  value={form.wacc_pct}
                  onChange={(e) => setForm({ ...form, wacc_pct: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-1">
                <Label>Exit P/E</Label>
                <Input
                  type="number"
                  step="0.5"
                  className="font-mono"
                  value={form.exit_pe_multiple}
                  onChange={(e) => setForm({ ...form, exit_pe_multiple: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label>Business Thesis</Label>
              <Textarea
                rows={2}
                value={form.thesis_summary}
                onChange={(e) => setForm({ ...form, thesis_summary: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <Label>Key Risks</Label>
              <Input
                value={form.key_risks}
                onChange={(e) => setForm({ ...form, key_risks: e.target.value })}
              />
            </div>

            <SheetFooter className="mt-6 flex-row justify-end gap-2 p-0">
              <Button type="button" variant="ghost" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save to Stocks Master"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      {/* Assign Master Stock to Active Client Sheet */}
      <Sheet open={assignItem !== null} onOpenChange={(open) => !open && setAssignItem(null)}>
        <SheetContent side="right" className="w-full p-6 sm:max-w-md">
          <SheetHeader className="p-0 pb-4">
            <SheetTitle>
              Add {assignItem?.ticker} to Active Client
            </SheetTitle>
            <SheetDescription>
              All fundamentals ({assignItem?.currency} / {assignItem?.scale_unit}) are pre-filled
              from Stocks Master.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleAssignToClient} className="space-y-4">
            <div className="grid grid-cols-2 gap-2 rounded-lg border bg-muted/40 p-1">
              <button
                type="button"
                onClick={() => setAssignStatus("Invested")}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold ${
                  assignStatus === "Invested"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground"
                }`}
              >
                In Portfolio
              </button>
              <button
                type="button"
                onClick={() => setAssignStatus("Watchlist")}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold ${
                  assignStatus === "Watchlist"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground"
                }`}
              >
                Watchlist
              </button>
            </div>

            {assignStatus === "Invested" && (
              <div className="space-y-1">
                <Label htmlFor="assign-shares">Shares Owned</Label>
                <Input
                  id="assign-shares"
                  type="number"
                  min={1}
                  step="any"
                  className="font-mono"
                  value={assignShares}
                  onChange={(e) => setAssignShares(Number(e.target.value))}
                />
              </div>
            )}

            <SheetFooter className="flex-row justify-end gap-2 p-0">
              <Button type="button" variant="ghost" onClick={() => setAssignItem(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={assigning}>
                {assigning ? "Adding..." : `Add ${assignItem?.ticker}`}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
