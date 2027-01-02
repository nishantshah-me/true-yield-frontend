"use client";

import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ShieldCheck,
  XCircle,
} from "lucide-react";

import { LinkedAccountBadge } from "@/components/account-link-select";
import { FamilyMemberBadge } from "@/components/family-member-select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { EquityThesisData } from "@/lib/api";
import { formatPct, formatStockPrice, formatStockScale } from "@/lib/finance-math";

export function KeyFundamentalsGridCard({ stock }: { stock: EquityThesisData }) {
  const [expanded, setExpanded] = React.useState(false);
  const currency = stock.currency ?? "INR";
  const scaleUnit = stock.scale_unit ?? "Cr";
  const marketCapCr = Math.round(stock.current_price * stock.diluted_shares_cr);

  const primaryMetrics = [
    { label: "Market Cap", value: formatStockScale(marketCapCr, currency, scaleUnit) },
    { label: "Current Price", value: formatStockPrice(stock.current_price, currency) },
    { label: "Intrinsic Value (IV₀)", value: formatStockPrice(stock.valuation.intrinsic_value_today, currency) },
    { label: "Stock P/E", value: `${stock.standard_ratios.pe_ratio.toFixed(1)}x` },
    { label: "Exit P/E (5Y)", value: `${stock.exit_pe_multiple.toFixed(1)}x` },
    { label: "Implied 5Y CAGR", value: formatPct(stock.valuation.implied_cagr_5y_pct, 1) },
    { label: "ROCE", value: `${stock.standard_ratios.roce_pct.toFixed(1)}%` },
    { label: "ROE", value: `${stock.standard_ratios.roe_pct.toFixed(1)}%` },
    { label: "Debt to Equity", value: stock.standard_ratios.debt_to_equity.toFixed(2) },
    { label: "Base Revenue", value: formatStockScale(stock.base_revenue_cr, currency, scaleUnit) },
    { label: "EBITDA Margin", value: `${stock.ebitda_margin_pct.toFixed(1)}%` },
    { label: "PAT Margin", value: `${stock.pat_margin_pct.toFixed(1)}%` },
  ];

  const extraMetrics = [
    { label: "EV / EBITDA", value: `${stock.standard_ratios.ev_to_ebitda.toFixed(1)}x` },
    { label: "Net Cash", value: formatStockScale(stock.net_cash_cr, currency, scaleUnit) },
    { label: "Maint. Capex", value: formatStockScale(stock.standard_ratios.maint_capex_cr, currency, scaleUnit) },
    { label: "Diluted Shares", value: `${stock.diluted_shares_cr.toLocaleString(currency === "INR" ? "en-IN" : "en-US")} ${scaleUnit}` },
    { label: "WACC", value: `${stock.wacc_pct.toFixed(2)}%` },
    { label: "Terminal Growth", value: `${stock.terminal_growth_pct.toFixed(2)}%` },
  ];

  const visibleMetrics = expanded ? [...primaryMetrics, ...extraMetrics] : primaryMetrics;

  return (
    <Card className="lg:col-span-7">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Key Fundamentals &amp; Valuation Ratios</CardTitle>
          <span className="text-[11px] text-muted-foreground">
            Consolidated · {currency} ({scaleUnit})
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-3">
          {visibleMetrics.map((m) => (
            <div
              key={m.label}
              className="flex items-center justify-between border-b border-border/60 py-2 text-xs"
            >
              <span className="text-muted-foreground">{m.label}</span>
              <span className="font-mono font-semibold tabular-nums text-foreground">
                {m.value}
              </span>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          {expanded ? (
            <>
              Show Less <ChevronUp className="size-3.5" />
            </>
          ) : (
            <>
              View More Ratios <ChevronDown className="size-3.5" />
            </>
          )}
        </button>
      </CardContent>
    </Card>
  );
}

export function AboutThesisCard({ stock }: { stock: EquityThesisData }) {
  const [tab, setTab] = React.useState<"thesis" | "risks">("thesis");

  const thesisBullets = React.useMemo(() => {
    const raw = stock.thesis_summary?.trim();
    if (!raw) {
      return [
        `${stock.company_name} operates in the ${stock.sector} sector with a ${stock.ebitda_margin_pct}% EBITDA margin profile.`,
        `DCF model implies a ${formatPct(stock.valuation.implied_cagr_5y_pct, 1)} 5-year annualised return at ${stock.wacc_pct}% WACC.`,
      ];
    }
    return raw
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }, [stock]);

  const riskBullets = React.useMemo(() => {
    const raw = stock.key_risks?.trim();
    if (!raw) return ["No explicit key risks documented yet."];
    return raw
      .split(/[,;•\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }, [stock.key_risks]);

  return (
    <Card className="lg:col-span-5 flex flex-col justify-between">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border bg-muted/40 p-0.5">
            <button
              type="button"
              onClick={() => setTab("thesis")}
              className={`cursor-pointer rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                tab === "thesis"
                  ? "bg-background text-foreground shadow-xs font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Business Thesis
            </button>
            <button
              type="button"
              onClick={() => setTab("risks")}
              className={`cursor-pointer rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                tab === "risks"
                  ? "bg-background text-foreground shadow-xs font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Key Risks
            </button>
          </div>
          <Badge variant="outline" className="font-mono text-[11px]">
            Mgmt {stock.credibility_score.toFixed(1)}/10
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 flex-1">
        {tab === "thesis" ? (
          <ul className="space-y-2 text-xs text-muted-foreground leading-relaxed">
            {thesisBullets.map((b, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="space-y-2 text-xs text-[#c35b3f] leading-relaxed">
            {riskBullets.map((r, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#c35b3f]" />
                <span>{r}</span>
              </li>
            ))}
          </ul>
        )}

        {(stock.account || stock.family_member) && (
          <div className="flex flex-wrap items-center gap-1.5 border-t pt-2.5">
            {stock.account && <LinkedAccountBadge account={stock.account} />}
            <FamilyMemberBadge member={stock.family_member} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function EssentialsScorecard({ stock }: { stock: EquityThesisData }) {
  const mos = stock.valuation.margin_of_safety_pct;
  const roce = stock.standard_ratios.roce_pct;
  const roe = stock.standard_ratios.roe_pct;
  const de = stock.standard_ratios.debt_to_equity;
  const cred = stock.credibility_score;

  const checks = [
    {
      title: "Valuation Check",
      status: mos >= 5 ? "pass" : mos >= -10 ? "warn" : "fail",
      summary:
        mos >= 5
          ? `Trading at ${formatPct(mos, 1, true)} discount to IV₀`
          : mos >= -10
            ? `Near fair value (${formatPct(mos, 1, true)} MoS)`
            : `Overvalued by ${Math.abs(mos).toFixed(1)}% vs IV₀`,
    },
    {
      title: "Capital Efficiency",
      status: roce >= 15 && roe >= 15 ? "pass" : roce >= 10 ? "warn" : "fail",
      summary: `ROCE ${roce.toFixed(1)}% · ROE ${roe.toFixed(1)}%`,
    },
    {
      title: "Balance Sheet",
      status: de <= 0.5 ? "pass" : de <= 1.0 ? "warn" : "fail",
      summary: `D/E ${de.toFixed(2)} · Net Cash ${formatStockScale(stock.net_cash_cr, stock.currency ?? "INR", stock.scale_unit ?? "Cr")}`,
    },
    {
      title: "Management Trust",
      status: cred >= 7.5 ? "pass" : cred >= 6 ? "warn" : "fail",
      summary: `Credibility ${cred.toFixed(1)}/10 across ${stock.audits.length} audit(s)`,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {checks.map((c) => (
        <div
          key={c.title}
          className="flex items-center gap-3 rounded-xl border bg-card p-3.5 shadow-2xs"
        >
          <div
            className={`flex size-10 shrink-0 items-center justify-center rounded-full border-2 ${
              c.status === "pass"
                ? "border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                : c.status === "warn"
                  ? "border-amber-500 bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                  : "border-[#c35b3f] bg-[#c35b3f]/10 text-[#c35b3f]"
            }`}
          >
            {c.status === "pass" ? (
              <CheckCircle2 className="size-5" />
            ) : c.status === "warn" ? (
              <AlertCircle className="size-5" />
            ) : (
              <XCircle className="size-5" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-foreground">{c.title}</p>
            <p className="text-[11px] text-muted-foreground truncate" title={c.summary}>
              {c.summary}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

export function PeerComparisonTable({
  active,
  allStocks,
  onSelectStock,
}: {
  active: EquityThesisData;
  allStocks: EquityThesisData[];
  onSelectStock: (id: number) => void;
}) {
  const sortedPeers = React.useMemo(() => {
    return [...allStocks].sort((a, b) => {
      if (a.id === active.id) return -1;
      if (b.id === active.id) return 1;
      const aSameSector = a.sector.toLowerCase() === active.sector.toLowerCase() ? 0 : 1;
      const bSameSector = b.sector.toLowerCase() === active.sector.toLowerCase() ? 0 : 1;
      if (aSameSector !== bSameSector) return aSameSector - bSameSector;
      return b.valuation.margin_of_safety_pct - a.valuation.margin_of_safety_pct;
    });
  }, [allStocks, active]);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Peer &amp; Watchlist Comparison</CardTitle>
        <CardDescription>
          Compare {active.ticker} against other tracked businesses on valuation, capital efficiency,
          and 5Y outlook
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Company</TableHead>
              <TableHead className="text-right">CMP</TableHead>
              <TableHead className="text-right">IV₀</TableHead>
              <TableHead className="text-right">MoS %</TableHead>
              <TableHead className="text-right">P/E</TableHead>
              <TableHead className="text-right">ROCE %</TableHead>
              <TableHead className="text-right">ROE %</TableHead>
              <TableHead className="text-right">5Y CAGR</TableHead>
              <TableHead className="text-right">Verdict</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="font-mono text-xs tabular-nums">
            {sortedPeers.map((s) => {
              const isCurrent = s.id === active.id;
              return (
                <TableRow
                  key={s.id}
                  onClick={() => onSelectStock(s.id)}
                  className={`cursor-pointer ${isCurrent ? "bg-muted/60 font-semibold" : "hover:bg-muted/30"}`}
                >
                  <TableCell className="font-sans">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold">{s.company_name}</span>
                      {isCurrent && (
                        <Badge variant="outline" className="text-[9px] px-1.5 py-0">
                          Current
                        </Badge>
                      )}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      {s.ticker} · {s.sector}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">{formatStockPrice(s.current_price, s.currency)}</TableCell>
                  <TableCell className="text-right">
                    {formatStockPrice(s.valuation.intrinsic_value_today, s.currency)}
                  </TableCell>
                  <TableCell
                    className={`text-right font-semibold ${
                      s.valuation.margin_of_safety_pct >= 5
                        ? "text-emerald-700"
                        : s.valuation.margin_of_safety_pct < -10
                          ? "text-[#c35b3f]"
                          : ""
                    }`}
                  >
                    {formatPct(s.valuation.margin_of_safety_pct, 1, true)}
                  </TableCell>
                  <TableCell className="text-right">{s.standard_ratios.pe_ratio.toFixed(1)}</TableCell>
                  <TableCell className="text-right">{s.standard_ratios.roce_pct.toFixed(1)}%</TableCell>
                  <TableCell className="text-right">{s.standard_ratios.roe_pct.toFixed(1)}%</TableCell>
                  <TableCell className="text-right">
                    {formatPct(s.valuation.implied_cagr_5y_pct, 1)}
                  </TableCell>
                  <TableCell className="text-right font-sans">
                    <Badge
                      variant="outline"
                      className={`text-[10px] ${
                        s.valuation.valuation_label === "Undervalued"
                          ? "border-emerald-700/40 text-emerald-700"
                          : s.valuation.valuation_label === "Overvalued"
                            ? "border-[#c35b3f]/50 text-[#c35b3f]"
                            : "border-[#ca9b4b]/50 text-[#8a6523]"
                      }`}
                    >
                      {s.valuation.action}
                    </Badge>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

export function StockFaqsAccordion({ stock }: { stock: EquityThesisData }) {
  const [openIdx, setOpenIdx] = React.useState<number | null>(0);

  const currency = stock.currency ?? "INR";
  const scaleUnit = stock.scale_unit ?? "Cr";
  const faqs = [
    {
      q: `Is ${stock.company_name} (${stock.ticker}) undervalued at ${formatStockPrice(stock.current_price, currency)}?`,
      a: `Based on your DCF assumptions (${stock.revenue_growth_pct}% 5Y revenue growth, ${stock.ebitda_margin_pct}% EBITDA margin, ${stock.wacc_pct}% WACC), the intrinsic value today (IV₀) is ${formatStockPrice(stock.valuation.intrinsic_value_today, currency)}. That gives a Margin of Safety of ${formatPct(stock.valuation.margin_of_safety_pct, 1, true)} — Verdict: ${stock.valuation.signal}.`,
    },
    {
      q: `What is the 3-Year and 5-Year business value outlook for ${stock.ticker}?`,
      a: `Projected 3Y business value is ${formatStockPrice(stock.valuation.target_price_3y, currency)} (${formatPct(stock.valuation.implied_cagr_3y_pct, 1)}/yr) and 5Y business value is ${formatStockPrice(stock.valuation.target_price_5y, currency)} (${formatPct(stock.valuation.implied_cagr_5y_pct, 1)}/yr) assuming a ${stock.exit_pe_multiple}x exit P/E multiple.`,
    },
    {
      q: `How strong is ${stock.ticker}'s balance sheet and capital efficiency?`,
      a: `${stock.ticker} reports ROCE of ${stock.standard_ratios.roce_pct.toFixed(1)}%, ROE of ${stock.standard_ratios.roe_pct.toFixed(1)}%, Debt-to-Equity of ${stock.standard_ratios.debt_to_equity.toFixed(2)}, and Net Cash of ${formatStockScale(stock.net_cash_cr, currency, scaleUnit)}.`,
    },
    {
      q: `What are the primary thesis risks to monitor?`,
      a: stock.key_risks || "No specific key risks logged yet. Update the thesis risks to track downside catalysts.",
    },
  ];

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">FAQs on {stock.company_name}</CardTitle>
      </CardHeader>
      <CardContent className="divide-y">
        {faqs.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={idx} className="py-2.5">
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="flex w-full cursor-pointer items-center justify-between gap-2 text-left text-xs font-semibold text-foreground hover:text-primary"
              >
                <span>{item.q}</span>
                {isOpen ? (
                  <ChevronUp className="size-4 shrink-0 text-muted-foreground" />
                ) : (
                  <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                )}
              </button>
              {isOpen && (
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">{item.a}</p>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

export function SimilarCompaniesStrip({
  active,
  allStocks,
  onSelectStock,
}: {
  active: EquityThesisData;
  allStocks: EquityThesisData[];
  onSelectStock: (id: number) => void;
}) {
  const others = allStocks.filter((s) => s.id !== active.id);
  if (others.length === 0) return null;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Similar &amp; Tracked Companies</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {others.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectStock(s.id)}
              className="flex cursor-pointer items-center justify-between rounded-xl border bg-card p-3 text-left transition-colors hover:bg-accent/50"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold truncate">{s.company_name}</span>
                  {(s.in_circle_of_competence ?? true) && (
                    <ShieldCheck className="size-3.5 shrink-0 text-emerald-700" />
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {s.ticker} · {s.sector} · {formatStockPrice(s.current_price, s.currency)}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`font-mono text-xs font-semibold ${
                    s.valuation.margin_of_safety_pct >= 5
                      ? "text-emerald-700"
                      : s.valuation.margin_of_safety_pct < -10
                        ? "text-[#c35b3f]"
                        : "text-foreground"
                  }`}
                >
                  {formatPct(s.valuation.margin_of_safety_pct, 1, true)}
                </span>
                <ChevronRight className="size-4 text-muted-foreground" />
              </div>
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
