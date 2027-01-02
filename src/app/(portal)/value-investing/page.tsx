"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Download,
  Eye,
  FileUp,
  FunctionSquare,
  Plus,
  Save,
  ScanSearch,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import {
  OperationalMetricsTrendCard,
  StockBreakdownDonuts,
  StockPriceRangeAndStandoutCards,
  StockValuationChartCard,
} from "@/components/stock-detail/stock-charts";
import {
  AboutThesisCard,
  EssentialsScorecard,
  KeyFundamentalsGridCard,
  PeerComparisonTable,
  SimilarCompaniesStrip,
  StockFaqsAccordion,
} from "@/components/stock-detail/stock-sections";
import { StockScanPanel } from "@/components/stock-detail/stock-scan-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api, type EquityThesisData } from "@/lib/api";
import {
  formatPct,
  formatStockPrice,
  formatStockScale,
  getCurrencySymbol,
} from "@/lib/finance-math";

const SECTION_TABS = [
  { id: "overview", label: "Overview" },
  { id: "scan", label: "AI Scan" },
  { id: "valuation", label: "Price & Valuation" },
  { id: "financials", label: "Financials & DCF" },
  { id: "essentials", label: "Essentials & Ratios" },
  { id: "breakdown", label: "Breakdown" },
  { id: "metrics", label: "Operational Metrics" },
  { id: "peers", label: "Peers" },
  { id: "management", label: "Management" },
  { id: "documents", label: "Filings" },
  { id: "faqs", label: "FAQs" },
] as const;

function StockDetailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const idParam = searchParams.get("id");
  const tickerParam = searchParams.get("ticker");

  const [theses, setTheses] = React.useState<EquityThesisData[]>([]);
  const [selectedId, setSelectedId] = React.useState<number | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [activeTab, setActiveTab] = React.useState<string>("overview");
  const [financialView, setFinancialView] = React.useState<"statement" | "sliders">("statement");

  // DCF Slider local state
  const [revGrowth, setRevGrowth] = React.useState(15);
  const [ebitdaMargin, setEbitdaMargin] = React.useState(22);
  const [wacc, setWacc] = React.useState(11);
  const [terminalG, setTerminalG] = React.useState(5);
  const [exitPE, setExitPE] = React.useState(25);
  const [savingDcf, setSavingDcf] = React.useState(false);

  // Shares owned inline editor (no buying price tracked)
  const [sharesInput, setSharesInput] = React.useState("0");
  const [savingPosition, setSavingPosition] = React.useState(false);

  // Custom ratio form
  const [ratioName, setRatioName] = React.useState("");
  const [ratioFormula, setRatioFormula] = React.useState("((FCFF - MaintCapex) / EV) * 100");
  const [ratioOp, setRatioOp] = React.useState<"gt" | "gte" | "lt" | "lte">("gte");
  const [ratioThreshold, setRatioThreshold] = React.useState(2.5);

  // Management audit form
  const [auditYear, setAuditYear] = React.useState("FY26");
  const [auditMetric, setAuditMetric] = React.useState("Volume Growth");
  const [auditGuided, setAuditGuided] = React.useState("12% – 14%");
  const [auditActual, setAuditActual] = React.useState("13.2%");
  const [auditStatus, setAuditStatus] = React.useState<"Beat" | "Met" | "Missed">("Met");
  const [auditScore, setAuditScore] = React.useState(8.5);

  const [uploadingDoc, setUploadingDoc] = React.useState(false);
  const [uploadDocType, setUploadDocType] = React.useState("Annual Report");
  const [scanning, setScanning] = React.useState(false);

  const loadTheses = React.useCallback(async () => {
    try {
      const list = await api.listTheses();
      setTheses(list);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load stock details");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadTheses();
  }, [loadTheses]);

  React.useEffect(() => {
    if (theses.length === 0) return;
    if (idParam) {
      const parsed = Number(idParam);
      const match = theses.find((t) => t.id === parsed);
      if (match) {
        setSelectedId(match.id);
        return;
      }
    }
    if (tickerParam) {
      const match = theses.find((t) => t.ticker.toLowerCase() === tickerParam.toLowerCase());
      if (match) {
        setSelectedId(match.id);
        return;
      }
    }
    setSelectedId((prev) =>
      prev !== null && theses.some((t) => t.id === prev) ? prev : theses[0].id
    );
  }, [theses, idParam, tickerParam]);

  const handleSelectStock = (stockId: number) => {
    setSelectedId(stockId);
    router.replace(`/value-investing?id=${stockId}`, { scroll: false });
  };

  const active = React.useMemo(
    () => theses.find((t) => t.id === selectedId) ?? theses[0] ?? null,
    [theses, selectedId]
  );

  React.useEffect(() => {
    if (!active) return;
    setRevGrowth(active.revenue_growth_pct);
    setEbitdaMargin(active.ebitda_margin_pct);
    setWacc(active.wacc_pct);
    setTerminalG(active.terminal_growth_pct);
    setExitPE(active.exit_pe_multiple);
    setSharesInput(String(active.shares_owned ?? 0));
  }, [active]);

  const scrollToSection = (sectionId: string) => {
    setActiveTab(sectionId);
    const el = document.getElementById(`section-${sectionId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleToggleStatus = async () => {
    if (!active) return;
    const nextStatus = active.status === "Invested" ? "Watchlist" : "Invested";
    const nextShares =
      nextStatus === "Invested"
        ? active.shares_owned > 0
          ? active.shares_owned
          : 100
        : 0;
    try {
      const updated = await api.updateThesis(active.id, {
        status: nextStatus,
        shares_owned: nextShares,
      });
      setTheses((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      toast.success(
        updated.status === "Invested"
          ? `${updated.ticker} moved to Portfolio (${updated.shares_owned.toLocaleString("en-IN")} shares)`
          : `${updated.ticker} moved to Watchlist`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update status");
    }
  };

  const handleSaveShares = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active) return;
    const parsed = Number(sharesInput);
    if (!Number.isFinite(parsed) || parsed < 0) {
      toast.error("Enter a valid share count (0 or more).");
      return;
    }
    setSavingPosition(true);
    try {
      const updated = await api.updateThesis(active.id, {
        shares_owned: parsed,
        status: parsed > 0 ? "Invested" : "Watchlist",
      });
      setTheses((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      toast.success(
        parsed > 0
          ? `Updated position: ${parsed.toLocaleString("en-IN")} shares of ${updated.ticker}`
          : `${updated.ticker} moved to Watchlist`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update shares owned");
    } finally {
      setSavingPosition(false);
    }
  };

  const handleToggleCircle = async () => {
    if (!active) return;
    const nextCircle = !(active.in_circle_of_competence ?? true);
    try {
      const updated = await api.updateThesis(active.id, { in_circle_of_competence: nextCircle });
      setTheses((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      toast.success(
        nextCircle
          ? `${updated.ticker} marked within Circle of Competence`
          : `${updated.ticker} moved outside Circle of Competence`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update circle of competence");
    }
  };

  const handleRecalculateDCF = async () => {
    if (!active) return;
    setSavingDcf(true);
    try {
      const updated = await api.updateThesis(active.id, {
        revenue_growth_pct: revGrowth,
        ebitda_margin_pct: ebitdaMargin,
        wacc_pct: wacc,
        terminal_growth_pct: terminalG,
        exit_pe_multiple: exitPE,
      });
      setTheses((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      toast.success(`DCF & 3Y/5Y targets recalculated for ${updated.ticker}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    } finally {
      setSavingDcf(false);
    }
  };

  const handleAddRatio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || !ratioName.trim()) return;
    try {
      const updated = await api.addCustomRatio(active.id, {
        name: ratioName.trim(),
        formula: ratioFormula.trim(),
        operator: ratioOp,
        threshold: ratioThreshold,
      });
      setTheses((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setRatioName("");
      toast.success("Custom formula ratio added & evaluated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invalid ratio formula");
    }
  };

  const handleDeleteRatio = async (ratioId: number) => {
    if (!active) return;
    try {
      await api.deleteCustomRatio(active.id, ratioId);
      await loadTheses();
      toast.success("Ratio rule removed");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    }
  };

  const handleAddAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active) return;
    try {
      const updated = await api.addManagementAudit(active.id, {
        fiscal_year: auditYear,
        metric_name: auditMetric,
        guided_value: auditGuided,
        actual_value: auditActual,
        status: auditStatus,
        score: auditScore,
        source_doc: "Manual Advisor Audit",
        notes: "",
      });
      setTheses((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      toast.success("Management credibility entry logged");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to log audit");
    }
  };

  const handleDocUpload = async (file: File | null) => {
    if (!file || !active) return;
    setUploadingDoc(true);
    try {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = "";
      const chunkSize = 0x8000;
      for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
      }
      const contentBase64 = btoa(binary);
      const updated = await api.uploadAnnualReport(active.id, {
        filename: file.name,
        doc_type: uploadDocType,
        content_base64: contentBase64,
        content_type: file.type || "application/octet-stream",
      });
      setTheses((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      toast.success(`Stored ${file.name} and extracted forward guidance`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleDeleteDoc = async (docId: number) => {
    if (!active) return;
    try {
      await api.deleteAnnualReport(active.id, docId);
      await loadTheses();
      toast.success("Filing removed");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove filing");
    }
  };

  const handleRunScan = async () => {
    if (!active) return;
    setScanning(true);
    try {
      const updated = await api.scanStock(active.id);
      setTheses((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      toast.success(`AI Checklist Scan completed for ${updated.ticker}`);
      scrollToSection("scan");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Scan failed");
    } finally {
      setScanning(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-muted-foreground">
        Loading Stock Detail...
      </div>
    );
  }
  if (!active) {
    return (
      <div className="py-12 text-center space-y-3">
        <p className="text-sm text-muted-foreground">No stocks available yet.</p>
        <Button asChild size="sm" variant="outline">
          <Link href="/stocks">
            <ArrowLeft className="size-3.5" />
            Go to Stocks
          </Link>
        </Button>
      </div>
    );
  }

  const isInvested = active.status === "Invested";
  const inCircle = active.in_circle_of_competence ?? true;
  const currency = active.currency ?? "INR";
  const scaleUnit = active.scale_unit ?? "Cr";
  const sym = getCurrencySymbol(currency);
  const marketCapCr = Math.round(active.current_price * active.diluted_shares_cr);
  const verdictLabel = active.valuation.valuation_label;

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb + Stock Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/stocks"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          Back to Stocks
        </Link>

        <div className="flex flex-wrap gap-1.5">
          {theses.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => handleSelectStock(t.id)}
              className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                t.id === active.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              {t.ticker}
            </button>
          ))}
        </div>
      </div>

      {/* Stock Header Card — Screener / MarketsMojo Style */}
      <Card className="overflow-hidden">
        <CardContent className="p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="outline" className="text-[10px] font-mono">
                  {active.exchange ?? "NSE"}: {active.ticker}
                </Badge>
                <Badge variant="outline" className="text-[10px]">
                  {active.country ?? "India"} · {currency} ({scaleUnit})
                </Badge>
                <Badge variant="secondary" className="text-[10px]">
                  {active.sector}
                </Badge>
                <button
                  type="button"
                  onClick={() => void handleToggleCircle()}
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
                    {inCircle ? "Circle of Competence" : "Outside Circle"}
                  </Badge>
                </button>
              </div>

              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {active.company_name}
              </h1>

              <div className="flex flex-wrap items-baseline gap-3">
                <span className="font-mono text-3xl font-bold tabular-nums">
                  {formatStockPrice(active.current_price, currency)}
                </span>
                <Badge
                  variant="outline"
                  className={`text-xs font-bold ${
                    verdictLabel === "Undervalued"
                      ? "border-transparent bg-emerald-700 text-white"
                      : verdictLabel === "Overvalued"
                        ? "border-transparent bg-[#c35b3f] text-white"
                        : "border-[#ca9b4b]/60 bg-[#ca9b4b]/15 text-[#8a6523] dark:text-[#e5c07b]"
                  }`}
                >
                  {active.valuation.signal}
                </Badge>
                <span
                  className={`font-mono text-xs font-semibold tabular-nums ${
                    active.valuation.margin_of_safety_pct >= 5
                      ? "text-emerald-700"
                      : active.valuation.margin_of_safety_pct < -10
                        ? "text-[#c35b3f]"
                        : "text-muted-foreground"
                  }`}
                >
                  {formatPct(active.valuation.margin_of_safety_pct, 1, true)} MoS vs IV₀
                </span>
              </div>
            </div>

            {/* Right Actions: Portfolio Toggle + Shares Owned Editor */}
            <div className="flex flex-col items-start gap-2.5 sm:items-end">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void handleRunScan()}
                  disabled={scanning}
                >
                  <ScanSearch className="size-3.5" />
                  {scanning ? "Scanning..." : "Scan Stock"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void handleToggleStatus()}
                  className={
                    isInvested
                      ? "bg-amber-500 text-slate-950 hover:bg-amber-400 font-semibold"
                      : ""
                  }
                  variant={isInvested ? "default" : "outline"}
                >
                  {isInvested ? (
                    <>
                      <Briefcase className="size-3.5" />
                      In Portfolio ({(active.shares_owned ?? 0).toLocaleString("en-IN")} sh)
                    </>
                  ) : (
                    <>
                      <Eye className="size-3.5" />
                      On Watchlist · Add to Portfolio
                    </>
                  )}
                </Button>
              </div>

              <form onSubmit={handleSaveShares} className="flex items-center gap-1.5">
                <Label htmlFor="detail-shares-owned" className="text-[11px] text-muted-foreground">
                  Shares:
                </Label>
                <Input
                  id="detail-shares-owned"
                  type="number"
                  min={0}
                  step="any"
                  className="h-7 w-24 font-mono text-xs"
                  value={sharesInput}
                  onChange={(e) => setSharesInput(e.target.value)}
                />
                <Button
                  type="submit"
                  size="sm"
                  variant="outline"
                  className="h-7 px-2.5 text-xs"
                  disabled={savingPosition}
                >
                  {savingPosition ? "..." : "Update"}
                </Button>
              </form>
            </div>
          </div>

          {/* Headline Summary Strip */}
          <div className="grid grid-cols-2 gap-3 border-t pt-4 sm:grid-cols-4 font-mono tabular-nums">
            <div>
              <p className="font-sans text-[11px] text-muted-foreground">Market Cap</p>
              <p className="text-sm font-bold">
                {formatStockScale(marketCapCr, currency, scaleUnit)}
              </p>
            </div>
            <div>
              <p className="font-sans text-[11px] text-muted-foreground">Intrinsic Value (IV₀)</p>
              <p className="text-sm font-bold text-primary">
                {formatStockPrice(active.valuation.intrinsic_value_today, currency)}
              </p>
            </div>
            <div>
              <p className="font-sans text-[11px] text-muted-foreground">3Y Business Value</p>
              <p className="text-sm font-bold">
                {formatStockPrice(active.valuation.target_price_3y, currency)}{" "}
                <span className="text-[11px] font-normal text-emerald-700">
                  ({formatPct(active.valuation.implied_cagr_3y_pct, 1)}/yr)
                </span>
              </p>
            </div>
            <div>
              <p className="font-sans text-[11px] text-muted-foreground">5Y Business Value</p>
              <p className="text-sm font-bold">
                {formatStockPrice(active.valuation.target_price_5y, currency)}{" "}
                <span className="text-[11px] font-normal text-emerald-700">
                  ({formatPct(active.valuation.implied_cagr_5y_pct, 1)}/yr)
                </span>
              </p>
            </div>
          </div>

          {/* Anchor Section Navigation */}
          <div className="flex items-center gap-1 overflow-x-auto border-t pt-3 pb-0.5">
            {SECTION_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => scrollToSection(tab.id)}
                className={`cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  activeTab === tab.id
                    ? "bg-secondary text-foreground font-semibold"
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Section 1: Overview — Key Ratios Grid + Business Thesis */}
      <section id="section-overview" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <KeyFundamentalsGridCard stock={active} />
        <AboutThesisCard stock={active} />
      </section>

      {/* Section 1B: AI Stock Analysis Scan & Advisor Checklist */}
      <section id="section-scan">
        <StockScanPanel stock={active} scanning={scanning} onRunScan={() => void handleRunScan()} />
      </section>

      {/* Section 2: Price & Valuation Chart + Valuation Range & Standout Bar */}
      <section id="section-valuation" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <StockValuationChartCard stock={active} />
        <StockPriceRangeAndStandoutCards stock={active} />
      </section>

      {/* Section 3: Financials & 5-Year DCF Projections + Sliders */}
      <section id="section-financials">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">Financials &amp; 5-Year DCF Projections</CardTitle>
                <CardDescription>
                  Consolidated projections ({sym} {scaleUnit}) and interactive DCF assumptions
                </CardDescription>
              </div>
              <div className="flex items-center gap-1.5 rounded-lg border bg-muted/40 p-0.5">
                <button
                  type="button"
                  onClick={() => setFinancialView("statement")}
                  className={`cursor-pointer rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                    financialView === "statement"
                      ? "bg-background text-foreground shadow-xs font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Statement View
                </button>
                <button
                  type="button"
                  onClick={() => setFinancialView("sliders")}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                    financialView === "sliders"
                      ? "bg-background text-foreground shadow-xs font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <SlidersHorizontal className="size-3" />
                  Edit DCF Sliders
                </button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            {financialView === "statement" ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Metric ({sym} {scaleUnit})</TableHead>
                    <TableHead className="text-right">Base</TableHead>
                    {active.valuation.projections.map((p) => (
                      <TableHead key={p.year} className="text-right">
                        Year {p.year}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody className="font-mono text-xs tabular-nums">
                  <TableRow>
                    <TableCell className="font-sans font-medium">Revenue</TableCell>
                    <TableCell className="text-right">
                      {active.base_revenue_cr.toLocaleString("en-IN")}
                    </TableCell>
                    {active.valuation.projections.map((p) => (
                      <TableCell key={p.year} className="text-right">
                        {p.revenue_cr.toLocaleString("en-IN")}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-sans font-medium">EBITDA</TableCell>
                    <TableCell className="text-right">
                      {Math.round(
                        (active.base_revenue_cr * active.ebitda_margin_pct) / 100
                      ).toLocaleString("en-IN")}
                    </TableCell>
                    {active.valuation.projections.map((p) => (
                      <TableCell key={p.year} className="text-right">
                        {p.ebitda_cr.toLocaleString("en-IN")}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-sans font-medium">Net Profit (PAT)</TableCell>
                    <TableCell className="text-right">
                      {Math.round(
                        (active.base_revenue_cr * active.pat_margin_pct) / 100
                      ).toLocaleString("en-IN")}
                    </TableCell>
                    {active.valuation.projections.map((p) => (
                      <TableCell key={p.year} className="text-right">
                        {p.pat_cr.toLocaleString("en-IN")}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-sans font-medium">Free Cash Flow (FCFF)</TableCell>
                    <TableCell className="text-right">—</TableCell>
                    {active.valuation.projections.map((p) => (
                      <TableCell key={p.year} className="text-right">
                        {p.fcff_cr.toLocaleString("en-IN")}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-sans font-medium">EPS ({sym})</TableCell>
                    <TableCell className="text-right">—</TableCell>
                    {active.valuation.projections.map((p) => (
                      <TableCell key={p.year} className="text-right font-semibold">
                        {p.eps.toFixed(2)}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow className="bg-muted/30">
                    <TableCell className="font-sans font-semibold">Discounted PV (FCFF)</TableCell>
                    <TableCell className="text-right">—</TableCell>
                    {active.valuation.projections.map((p) => (
                      <TableCell key={p.year} className="text-right font-semibold text-primary">
                        {p.pv_fcff_cr.toLocaleString("en-IN")}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableBody>
              </Table>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1.5 rounded-lg border p-3">
                  <div className="flex justify-between text-xs">
                    <Label>5-Yr Revenue Growth</Label>
                    <span className="font-mono font-semibold">{revGrowth.toFixed(1)}%</span>
                  </div>
                  <Slider value={revGrowth} min={2} max={35} step={0.5} onChange={setRevGrowth} />
                </div>
                <div className="space-y-1.5 rounded-lg border p-3">
                  <div className="flex justify-between text-xs">
                    <Label>EBITDA Margin</Label>
                    <span className="font-mono font-semibold">{ebitdaMargin.toFixed(1)}%</span>
                  </div>
                  <Slider
                    value={ebitdaMargin}
                    min={8}
                    max={70}
                    step={0.5}
                    onChange={setEbitdaMargin}
                  />
                </div>
                <div className="space-y-1.5 rounded-lg border p-3">
                  <div className="flex justify-between text-xs">
                    <Label>WACC (Discount Rate)</Label>
                    <span className="font-mono font-semibold">{wacc.toFixed(2)}%</span>
                  </div>
                  <Slider value={wacc} min={8} max={18} step={0.25} onChange={setWacc} />
                </div>
                <div className="space-y-1.5 rounded-lg border p-3">
                  <div className="flex justify-between text-xs">
                    <Label>Terminal Growth</Label>
                    <span className="font-mono font-semibold">{terminalG.toFixed(2)}%</span>
                  </div>
                  <Slider value={terminalG} min={2} max={7.5} step={0.25} onChange={setTerminalG} />
                </div>
                <div className="space-y-1.5 rounded-lg border p-3">
                  <div className="flex justify-between text-xs">
                    <Label>Exit P/E Multiple</Label>
                    <span className="font-mono font-semibold">{exitPE.toFixed(1)}x</span>
                  </div>
                  <Slider value={exitPE} min={10} max={70} step={0.5} onChange={setExitPE} />
                </div>
                <div className="flex items-end">
                  <Button
                    type="button"
                    className="w-full"
                    onClick={handleRecalculateDCF}
                    disabled={savingDcf}
                  >
                    <Save className="size-4" />
                    {savingDcf ? "Recalculating..." : "Save & Recalculate IV₀"}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      {/* Section 4: Essentials Scorecard & Custom Ratio Rules */}
      <section id="section-essentials" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Essentials &amp; Custom Formula Checks</h2>
          <Badge variant="outline" className="text-[11px]">
            4 Core Checks + {active.custom_ratios.length} Custom Rules
          </Badge>
        </div>

        <EssentialsScorecard stock={active} />

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <FunctionSquare className="size-4 text-primary" />
              Custom Ratio Rules
            </CardTitle>
            <CardDescription className="text-xs">
              Variables:{" "}
              <span className="font-mono text-[11px]">
                FCFF, MaintCapex, EV, ROCE, ROE, PE, DE, EVEBITDA, Revenue, EBITDA, PAT, EPS,
                NetCash, Price, IV
              </span>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {active.custom_ratios.length > 0 && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {active.custom_ratios.map((r) => (
                  <div
                    key={r.id}
                    className={`flex items-center justify-between rounded-lg border p-3 ${
                      r.passed
                        ? "border-emerald-700/25 bg-emerald-50/40 dark:bg-emerald-950/20"
                        : "border-[#c35b3f]/30 bg-[#c35b3f]/5"
                    }`}
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-1.5">
                        {r.passed ? (
                          <CheckCircle2 className="size-4 shrink-0 text-emerald-700" />
                        ) : (
                          <XCircle className="size-4 shrink-0 text-[#c35b3f]" />
                        )}
                        <span className="text-xs font-semibold truncate">{r.name}</span>
                      </div>
                      <p className="font-mono text-[11px] text-muted-foreground truncate">
                        {r.formula} ({r.operator} {r.threshold})
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-base font-bold tabular-nums">
                        {r.value !== null ? r.value.toFixed(2) : "ERR"}
                      </span>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-7"
                        onClick={() => handleDeleteRatio(r.id)}
                      >
                        <Trash2 className="size-3.5 text-muted-foreground" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={handleAddRatio}
              className="grid grid-cols-1 gap-2 rounded-lg border bg-muted/30 p-3 md:grid-cols-12"
            >
              <Input
                className="md:col-span-3 h-8 text-xs"
                placeholder="Ratio Name (e.g., Earnings Yield)"
                value={ratioName}
                onChange={(e) => setRatioName(e.target.value)}
                required
              />
              <Input
                className="md:col-span-4 h-8 font-mono text-xs"
                placeholder="e.g., ((FCFF - MaintCapex) / EV) * 100"
                value={ratioFormula}
                onChange={(e) => setRatioFormula(e.target.value)}
                required
              />
              <select
                className="md:col-span-2 h-8 rounded-md border border-input bg-card px-2 text-xs"
                value={ratioOp}
                onChange={(e) => setRatioOp(e.target.value as "gt" | "gte" | "lt" | "lte")}
              >
                <option value="gte">≥ (gte)</option>
                <option value="gt">&gt; (gt)</option>
                <option value="lte">≤ (lte)</option>
                <option value="lt">&lt; (lt)</option>
              </select>
              <Input
                type="number"
                step="0.1"
                className="md:col-span-1 h-8 font-mono text-xs"
                value={ratioThreshold}
                onChange={(e) => setRatioThreshold(Number(e.target.value))}
              />
              <Button type="submit" className="md:col-span-2 h-8" size="sm">
                <Plus className="size-3.5" /> Add Ratio
              </Button>
            </form>
          </CardContent>
        </Card>
      </section>

      {/* Section 5: 4 Donut Charts Breakdown */}
      <section id="section-breakdown" className="space-y-3">
        <h2 className="text-base font-semibold">Valuation &amp; Capital Structure Breakdown</h2>
        <StockBreakdownDonuts stock={active} allStocks={theses} />
      </section>

      {/* Section 6: Operational Metrics Trend */}
      <section id="section-metrics">
        <OperationalMetricsTrendCard stock={active} />
      </section>

      {/* Section 7: Peer Comparison */}
      <section id="section-peers">
        <PeerComparisonTable
          active={active}
          allStocks={theses}
          onSelectStock={handleSelectStock}
        />
      </section>

      {/* Section 8: Management Execution Audits */}
      <section id="section-management">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <ShieldCheck className="size-4 text-primary" />
                  Management Execution &amp; Credibility Scorecard
                </CardTitle>
                <CardDescription>
                  Audits historical guidance vs subsequent audited results.
                </CardDescription>
              </div>
              <Badge className="font-mono text-xs">
                Credibility Score: {active.credibility_score.toFixed(1)} / 10
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>FY</TableHead>
                  <TableHead>Metric</TableHead>
                  <TableHead>Guided</TableHead>
                  <TableHead>Actual</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Score</TableHead>
                  <TableHead>Source / Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="text-xs">
                {active.audits.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-mono font-semibold">{a.fiscal_year}</TableCell>
                    <TableCell className="font-medium">{a.metric_name}</TableCell>
                    <TableCell className="font-mono text-muted-foreground">
                      {a.guided_value}
                    </TableCell>
                    <TableCell className="font-mono font-semibold">{a.actual_value}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          a.status === "Beat"
                            ? "default"
                            : a.status === "Missed"
                              ? "destructive"
                              : "secondary"
                        }
                        className="text-[10px]"
                      >
                        {a.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold">
                      {a.score.toFixed(1)}
                    </TableCell>
                    <TableCell className="text-[11px] text-muted-foreground">
                      {a.notes || a.source_doc}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <form
              onSubmit={handleAddAudit}
              className="grid grid-cols-2 gap-2 rounded-lg border bg-muted/30 p-3 md:grid-cols-7"
            >
              <Input
                value={auditYear}
                onChange={(e) => setAuditYear(e.target.value)}
                placeholder="FY26"
                className="h-8 text-xs"
              />
              <Input
                value={auditMetric}
                onChange={(e) => setAuditMetric(e.target.value)}
                placeholder="Metric"
                className="h-8 text-xs"
              />
              <Input
                value={auditGuided}
                onChange={(e) => setAuditGuided(e.target.value)}
                placeholder="Guided"
                className="h-8 text-xs"
              />
              <Input
                value={auditActual}
                onChange={(e) => setAuditActual(e.target.value)}
                placeholder="Actual"
                className="h-8 text-xs"
              />
              <select
                value={auditStatus}
                onChange={(e) => setAuditStatus(e.target.value as "Beat" | "Met" | "Missed")}
                className="h-8 rounded-md border border-input bg-card px-2 text-xs"
              >
                <option value="Beat">Beat</option>
                <option value="Met">Met</option>
                <option value="Missed">Missed</option>
              </select>
              <Input
                type="number"
                step="0.5"
                min={0}
                max={10}
                value={auditScore}
                onChange={(e) => setAuditScore(Number(e.target.value))}
                className="h-8 font-mono text-xs"
              />
              <Button type="submit" size="sm" className="h-8">
                <Plus className="size-3.5" /> Add Audit
              </Button>
            </form>
          </CardContent>
        </Card>
      </section>

      {/* Section 9: Annual Report & Concall Filings */}
      <section id="section-documents">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <FileUp className="size-4 text-primary" />
                  Company Filings &amp; Annual Reports (RustFS S3)
                </CardTitle>
                <CardDescription>
                  Upload Annual Reports, Earnings Call Transcripts, or Exchange Filings (.pdf,
                  .xbrl, .xml, .txt, .csv) for AI Scan analysis and S3 storage.
                </CardDescription>
              </div>
              <select
                value={uploadDocType}
                onChange={(e) => setUploadDocType(e.target.value)}
                className="h-8 rounded-md border border-input bg-card px-2.5 text-xs"
              >
                <option value="Annual Report">Annual Report</option>
                <option value="Earnings Call Transcript">Earnings Call Transcript</option>
                <option value="Investor Presentation">Investor Presentation</option>
                <option value="Exchange Filing">Exchange Filing (BSE/NSE)</option>
              </select>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-muted/30 p-4 text-center transition-colors hover:border-primary/50">
              <FileUp className="size-5 text-muted-foreground mb-1" />
              <span className="text-xs font-medium">
                {uploadingDoc
                  ? "Uploading to RustFS & extracting guidance..."
                  : `Click to upload ${uploadDocType} (.pdf, .xbrl, .xml, .txt, .csv)`}
              </span>
              <input
                type="file"
                accept=".pdf,.xbrl,.xml,.txt,.csv,.md"
                className="hidden"
                onChange={(e) => handleDocUpload(e.target.files?.[0] ?? null)}
              />
            </label>

            {active.documents.map((doc) => (
              <div key={doc.id} className="rounded-lg border p-3 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{doc.filename}</span>
                    <Badge variant="secondary" className="text-[10px]">
                      {doc.doc_type}
                    </Badge>
                    <Badge variant="outline" className="text-[10px] font-mono">
                      {doc.storage_backend === "rustfs" ? "RustFS S3" : "Local Storage"} ·{" "}
                      {(doc.file_size_bytes / 1024).toFixed(1)} KB
                    </Badge>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button asChild size="sm" variant="ghost" className="h-7 px-2 text-xs">
                      <a
                        href={api.getAnnualReportDownloadUrl(active.id, doc.id)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Download className="size-3.5" />
                        Download
                      </a>
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-7"
                      onClick={() => void handleDeleteDoc(doc.id)}
                      aria-label={`Delete ${doc.filename}`}
                    >
                      <Trash2 className="size-3.5 text-muted-foreground" />
                    </Button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-muted-foreground">
                  {Object.entries(doc.extracted_guidance).map(([k, v]) => (
                    <div key={k} className="rounded bg-secondary/50 px-2 py-1">
                      <span className="font-semibold text-foreground capitalize">
                        {k.replace(/_/g, " ")}:
                      </span>{" "}
                      {v}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      {/* Section 10: FAQs & Similar Companies */}
      <section id="section-faqs" className="space-y-5">
        <StockFaqsAccordion stock={active} />
        <SimilarCompaniesStrip
          active={active}
          allStocks={theses}
          onSelectStock={handleSelectStock}
        />
      </section>
    </div>
  );
}

export default function ValueInvestingPage() {
  return (
    <React.Suspense
      fallback={
        <div className="py-12 text-center text-sm text-muted-foreground">
          Loading Stock Detail...
        </div>
      }
    >
      <StockDetailContent />
    </React.Suspense>
  );
}
