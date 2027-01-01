"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  FileUp,
  FunctionSquare,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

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
import { formatINR, formatPct } from "@/lib/finance-math";

function StockDetailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const idParam = searchParams.get("id");
  const tickerParam = searchParams.get("ticker");

  const [theses, setTheses] = React.useState<EquityThesisData[]>([]);
  const [selectedId, setSelectedId] = React.useState<number | null>(null);
  const [loading, setLoading] = React.useState(true);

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

  React.useEffect(() => {
    if (!active) return;
    setRevGrowth(active.revenue_growth_pct);
    setEbitdaMargin(active.ebitda_margin_pct);
    setWacc(active.wacc_pct);
    setTerminalG(active.terminal_growth_pct);
    setExitPE(active.exit_pe_multiple);
    setSharesInput(String(active.shares_owned ?? 0));
  }, [active]);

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
      const text = await file.text();
      const updated = await api.uploadAnnualReport(active.id, {
        filename: file.name,
        doc_type: file.name.toLowerCase().includes("concall")
          ? "Earnings Call Transcript"
          : "Annual Report / XBRL",
        content_text: text.slice(0, 50000),
      });
      setTheses((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      toast.success(`Extracted forward guidance from ${file.name}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploadingDoc(false);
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <Link
            href="/stocks"
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            Back to Stocks
          </Link>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Stocks / {active.ticker} · Value Investing Detail
          </p>
          <h1 className="text-2xl font-bold tracking-tight">
            {active.company_name}{" "}
            <span className="font-mono text-lg font-normal text-muted-foreground">
              ({active.ticker})
            </span>
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {theses.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => handleSelectStock(t.id)}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                t.id === active.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card hover:bg-accent"
              }`}
            >
              {t.ticker}
            </button>
          ))}
        </div>
      </div>

      {/* CompanyConvictionBanner — Decision First (Undervalued/Buy vs Overvalued/Sell) */}
      <Card
        data-blueprint="<CompanyConvictionBanner/>"
        className={`border-2 bg-card overflow-hidden py-0 ${
          active.valuation.valuation_label === "Undervalued"
            ? "border-emerald-700/40"
            : active.valuation.valuation_label === "Overvalued"
              ? "border-[#c35b3f]/50"
              : "border-[#ca9b4b]/45"
        }`}
      >
        <div
          className={`flex flex-wrap items-center justify-between gap-3 px-6 py-4 ${
            active.valuation.valuation_label === "Undervalued"
              ? "bg-emerald-50/80 dark:bg-emerald-950/35"
              : active.valuation.valuation_label === "Overvalued"
                ? "bg-[#c35b3f]/10"
                : "bg-[#ca9b4b]/10"
          }`}
        >
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className={`text-xs font-bold ${
                  active.valuation.valuation_label === "Undervalued"
                    ? "border-transparent bg-emerald-700 text-white"
                    : active.valuation.valuation_label === "Overvalued"
                      ? "border-transparent bg-[#c35b3f] text-white"
                      : "border-[#ca9b4b]/60 bg-background text-[#8a6523] dark:text-[#e5c07b]"
                }`}
              >
                {active.valuation.signal}
              </Badge>
              <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                {formatPct(active.valuation.margin_of_safety_pct, 1, true)} vs Intrinsic Value
              </span>
            </div>
            <p className="text-sm font-medium text-foreground">
              {isInvested ? (
                active.valuation.valuation_label === "Undervalued" ? (
                  <>
                    You own{" "}
                    <span className="font-mono font-bold">
                      {(active.shares_owned ?? 0).toLocaleString("en-IN")} shares
                    </span>{" "}
                    of {active.ticker}. At today&apos;s price and business outlook, it is{" "}
                    <span className="font-semibold text-emerald-700">good to keep and add</span>.
                  </>
                ) : active.valuation.valuation_label === "Overvalued" ? (
                  <>
                    You own{" "}
                    <span className="font-mono font-bold">
                      {(active.shares_owned ?? 0).toLocaleString("en-IN")} shares
                    </span>{" "}
                    of {active.ticker}. At today&apos;s price, it trades above intrinsic value —{" "}
                    <span className="font-semibold text-[#c35b3f]">consider selling</span>.
                  </>
                ) : (
                  <>
                    You own{" "}
                    <span className="font-mono font-bold">
                      {(active.shares_owned ?? 0).toLocaleString("en-IN")} shares
                    </span>{" "}
                    of {active.ticker}. At today&apos;s price, it is fairly valued —{" "}
                    <span className="font-semibold">hold existing shares</span>.
                  </>
                )
              ) : active.valuation.valuation_label === "Undervalued" ? (
                <>
                  On your watchlist. At today&apos;s price and business outlook, {active.ticker} is{" "}
                  <span className="font-semibold text-emerald-700">undervalued — good to buy</span>.
                </>
              ) : active.valuation.valuation_label === "Overvalued" ? (
                <>
                  On your watchlist. {active.ticker} trades above intrinsic value —{" "}
                  <span className="font-semibold text-[#c35b3f]">overvalued, avoid buying</span>.
                </>
              ) : (
                <>
                  On your watchlist. {active.ticker} is fairly valued —{" "}
                  <span className="font-semibold">wait for a better margin of safety</span>.
                </>
              )}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Evaluated purely on today&apos;s price vs business intrinsic value &amp; future
              outlook — buying price ignored.
            </p>
          </div>

          <form onSubmit={handleSaveShares} className="flex flex-wrap items-center gap-2">
            <Label htmlFor="detail-shares-owned" className="text-xs font-medium whitespace-nowrap">
              Shares owned:
            </Label>
            <Input
              id="detail-shares-owned"
              type="number"
              min={0}
              step="any"
              className="h-8 w-28 bg-background font-mono text-xs"
              value={sharesInput}
              onChange={(e) => setSharesInput(e.target.value)}
            />
            <Button type="submit" size="sm" variant="outline" className="h-8" disabled={savingPosition}>
              {savingPosition ? "Saving..." : "Update"}
            </Button>
          </form>
        </div>

        <CardContent className="grid grid-cols-1 gap-5 py-5 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">{active.sector}</Badge>
              <button
                type="button"
                onClick={() => void handleToggleStatus()}
                className="cursor-pointer"
                title="Click to switch between Portfolio and Watchlist"
              >
                <Badge variant={isInvested ? "default" : "secondary"}>
                  {isInvested ? "In Portfolio" : "Watchlist"}
                </Badge>
              </button>
              <button
                type="button"
                onClick={() => void handleToggleCircle()}
                className="cursor-pointer"
                title="Click to toggle Circle of Competence"
              >
                <Badge
                  variant="outline"
                  className={
                    inCircle
                      ? "border-emerald-700/40 text-emerald-700"
                      : "text-muted-foreground"
                  }
                >
                  {inCircle ? "Circle of Competence" : "Outside Circle"}
                </Badge>
              </button>
            </div>
            <h2 className="text-xl font-bold">
              {active.company_name}{" "}
              <span className="font-mono text-base font-normal text-muted-foreground">
                ({active.ticker})
              </span>
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">{active.thesis_summary}</p>
            <p className="text-[11px] text-[#c35b3f]">
              <span className="font-semibold">Key Risks:</span> {active.key_risks}
            </p>
          </div>
          <div className="lg:col-span-7 grid grid-cols-2 gap-3 sm:grid-cols-4 font-mono tabular-nums">
            <div className="rounded-lg border bg-background p-3">
              <p className="font-sans text-[11px] text-muted-foreground">Margin of Safety</p>
              <p
                className={`text-lg font-bold ${
                  active.valuation.margin_of_safety_pct >= 5
                    ? "text-emerald-700"
                    : active.valuation.margin_of_safety_pct < -10
                      ? "text-[#c35b3f]"
                      : "text-foreground"
                }`}
              >
                {formatPct(active.valuation.margin_of_safety_pct, 1, true)}
              </p>
              <p className="font-sans text-[10px] text-muted-foreground">
                {active.valuation.valuation_label}
              </p>
            </div>
            <div className="rounded-lg border bg-background p-3">
              <p className="font-sans text-[11px] text-muted-foreground">CMP / IV₀ Today</p>
              <p className="text-base font-bold">{formatINR(active.current_price)}</p>
              <p className="text-xs text-primary">IV₀ {formatINR(active.valuation.intrinsic_value_today)}</p>
            </div>
            <div className="rounded-lg border bg-background p-3">
              <p className="font-sans text-[11px] text-muted-foreground">3Y Business Value</p>
              <p className="text-base font-bold">{formatINR(active.valuation.target_price_3y)}</p>
              <p className="text-xs text-emerald-700">
                {formatPct(active.valuation.implied_cagr_3y_pct, 1)} / yr
              </p>
            </div>
            <div className="rounded-lg border bg-background p-3">
              <p className="font-sans text-[11px] text-muted-foreground">5Y Business Value</p>
              <p className="text-base font-bold">{formatINR(active.valuation.target_price_5y)}</p>
              <p className="text-xs text-emerald-700">
                {formatPct(active.valuation.implied_cagr_5y_pct, 1)} / yr
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* DCFProjectionSliders */}
        <Card data-blueprint="<DCFProjectionSliders/>" className="lg:col-span-5">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">DCF &amp; Multi-Horizon Assumptions</CardTitle>
            <CardDescription>
              Adjust growth, margins, WACC, and exit P/E to stress-test T+0 / 3Y / 5Y values.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <Label>5-Yr Revenue Growth</Label>
                <span className="font-mono font-semibold">{revGrowth.toFixed(1)}%</span>
              </div>
              <Slider value={revGrowth} min={2} max={35} step={0.5} onChange={setRevGrowth} />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <Label>EBITDA Margin</Label>
                <span className="font-mono font-semibold">{ebitdaMargin.toFixed(1)}%</span>
              </div>
              <Slider value={ebitdaMargin} min={8} max={70} step={0.5} onChange={setEbitdaMargin} />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <Label>WACC (Discount Rate)</Label>
                <span className="font-mono font-semibold">{wacc.toFixed(1)}%</span>
              </div>
              <Slider value={wacc} min={8} max={18} step={0.25} onChange={setWacc} />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <Label>Terminal Growth</Label>
                <span className="font-mono font-semibold">{terminalG.toFixed(1)}%</span>
              </div>
              <Slider value={terminalG} min={2} max={7.5} step={0.25} onChange={setTerminalG} />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <Label>Exit P/E Multiple</Label>
                <span className="font-mono font-semibold">{exitPE.toFixed(1)}x</span>
              </div>
              <Slider value={exitPE} min={10} max={70} step={0.5} onChange={setExitPE} />
            </div>
            <Button type="button" className="w-full" onClick={handleRecalculateDCF} disabled={savingDcf}>
              <Save className="size-4" />
              {savingDcf ? "Recalculating..." : "Save & Recalculate Intrinsic Value"}
            </Button>

            {/* Standard Ratios strip */}
            <div className="grid grid-cols-5 gap-2 pt-2 text-center font-mono text-[11px] tabular-nums">
              <div className="rounded border p-1.5">
                <div className="font-sans text-[9px] text-muted-foreground">D/E</div>
                <div className="font-bold">{active.standard_ratios.debt_to_equity}</div>
              </div>
              <div className="rounded border p-1.5">
                <div className="font-sans text-[9px] text-muted-foreground">ROCE</div>
                <div className="font-bold">{active.standard_ratios.roce_pct}%</div>
              </div>
              <div className="rounded border p-1.5">
                <div className="font-sans text-[9px] text-muted-foreground">ROE</div>
                <div className="font-bold">{active.standard_ratios.roe_pct}%</div>
              </div>
              <div className="rounded border p-1.5">
                <div className="font-sans text-[9px] text-muted-foreground">P/E</div>
                <div className="font-bold">{active.standard_ratios.pe_ratio}</div>
              </div>
              <div className="rounded border p-1.5">
                <div className="font-sans text-[9px] text-muted-foreground">EV/EBITDA</div>
                <div className="font-bold">{active.standard_ratios.ev_to_ebitda}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 5-Yr Projections Table + AnnualReportDropzone */}
        <div className="lg:col-span-7 space-y-5">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">5-Year Financial Projections (₹ Cr)</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Year</TableHead>
                    <TableHead className="text-right">Revenue</TableHead>
                    <TableHead className="text-right">EBITDA</TableHead>
                    <TableHead className="text-right">FCFF</TableHead>
                    <TableHead className="text-right">EPS (₹)</TableHead>
                    <TableHead className="text-right">PV(FCFF)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="font-mono text-xs tabular-nums">
                  {active.valuation.projections.map((p) => (
                    <TableRow key={p.year}>
                      <TableCell>Year {p.year}</TableCell>
                      <TableCell className="text-right">{p.revenue_cr.toLocaleString("en-IN")}</TableCell>
                      <TableCell className="text-right">{p.ebitda_cr.toLocaleString("en-IN")}</TableCell>
                      <TableCell className="text-right">{p.fcff_cr.toLocaleString("en-IN")}</TableCell>
                      <TableCell className="text-right font-semibold">{p.eps.toFixed(2)}</TableCell>
                      <TableCell className="text-right text-primary">{p.pv_fcff_cr.toLocaleString("en-IN")}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card data-blueprint="<AnnualReportDropzone/>">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <FileUp className="size-4 text-primary" />
                Annual Report &amp; Concall Guidance Ingestion
              </CardTitle>
              <CardDescription>
                Upload PDF/XBRL/TXT disclosures to extract forward volume, capex, margin bands, and
                demerger timelines.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-muted/30 p-4 text-center transition-colors hover:border-primary/50">
                <FileUp className="size-5 text-muted-foreground mb-1" />
                <span className="text-xs font-medium">
                  {uploadingDoc ? "Extracting guidance..." : "Click to upload Annual Report / Transcript (.pdf, .xbrl, .txt)"}
                </span>
                <input
                  type="file"
                  accept=".pdf,.xbrl,.xml,.txt"
                  className="hidden"
                  onChange={(e) => handleDocUpload(e.target.files?.[0] ?? null)}
                />
              </label>

              {active.documents.slice(0, 2).map((doc) => (
                <div key={doc.id} className="rounded-lg border p-3 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{doc.filename}</span>
                    <Badge variant="secondary" className="text-[10px]">{doc.doc_type}</Badge>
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
        </div>
      </div>

      {/* ManagementAuditTable */}
      <Card data-blueprint="<ManagementAuditTable/>">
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
            <Badge className="font-mono text-sm">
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
                  <TableCell className="font-mono text-muted-foreground">{a.guided_value}</TableCell>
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
                  <TableCell className="text-right font-mono font-bold">{a.score.toFixed(1)}</TableCell>
                  <TableCell className="text-[11px] text-muted-foreground">{a.notes || a.source_doc}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <form onSubmit={handleAddAudit} className="grid grid-cols-2 gap-2 rounded-lg border bg-muted/30 p-3 md:grid-cols-7">
            <Input value={auditYear} onChange={(e) => setAuditYear(e.target.value)} placeholder="FY26" className="h-8 text-xs" />
            <Input value={auditMetric} onChange={(e) => setAuditMetric(e.target.value)} placeholder="Metric" className="h-8 text-xs" />
            <Input value={auditGuided} onChange={(e) => setAuditGuided(e.target.value)} placeholder="Guided" className="h-8 text-xs" />
            <Input value={auditActual} onChange={(e) => setAuditActual(e.target.value)} placeholder="Actual" className="h-8 text-xs" />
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

      {/* CustomRatioBuilder */}
      <Card data-blueprint="<CustomRatioBuilder/>">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <FunctionSquare className="size-4 text-primary" />
            Formula-Based Custom Ratio Builder
          </CardTitle>
          <CardDescription>
            Safe AST evaluator supporting variables:{" "}
            <span className="font-mono text-[11px]">
              FCFF, MaintCapex, EV, ROCE, ROE, PE, DE, EVEBITDA, Revenue, EBITDA, PAT, EPS, NetCash, Price, IV
            </span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {active.custom_ratios.map((r) => (
              <div
                key={r.id}
                className={`flex items-center justify-between rounded-lg border p-3 ${
                  r.passed ? "border-emerald-700/25 bg-emerald-50/40 dark:bg-emerald-950/20" : "border-[#c35b3f]/30 bg-[#c35b3f]/5"
                }`}
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    {r.passed ? (
                      <CheckCircle2 className="size-4 text-emerald-700" />
                    ) : (
                      <XCircle className="size-4 text-[#c35b3f]" />
                    )}
                    <span className="text-sm font-semibold">{r.name}</span>
                  </div>
                  <p className="font-mono text-[11px] text-muted-foreground">
                    {r.formula} ({r.operator} {r.threshold})
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-lg font-bold tabular-nums">
                    {r.value !== null ? r.value.toFixed(2) : "ERR"}
                  </span>
                  <Button type="button" size="icon" variant="ghost" onClick={() => handleDeleteRatio(r.id)}>
                    <Trash2 className="size-3.5 text-muted-foreground" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddRatio} className="grid grid-cols-1 gap-2 rounded-lg border bg-muted/30 p-3 md:grid-cols-12">
            <Input
              className="md:col-span-3 h-9 text-xs"
              placeholder="Ratio Name (e.g., Earnings Yield)"
              value={ratioName}
              onChange={(e) => setRatioName(e.target.value)}
              required
            />
            <Input
              className="md:col-span-4 h-9 font-mono text-xs"
              placeholder="e.g., ((FCFF - MaintCapex) / EV) * 100"
              value={ratioFormula}
              onChange={(e) => setRatioFormula(e.target.value)}
              required
            />
            <select
              className="md:col-span-2 h-9 rounded-md border border-input bg-card px-2 text-xs"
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
              className="md:col-span-1 h-9 font-mono text-xs"
              value={ratioThreshold}
              onChange={(e) => setRatioThreshold(Number(e.target.value))}
            />
            <Button type="submit" className="md:col-span-2 h-9" size="sm">
              <Plus className="size-3.5" /> Add Ratio
            </Button>
          </form>
        </CardContent>
      </Card>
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
