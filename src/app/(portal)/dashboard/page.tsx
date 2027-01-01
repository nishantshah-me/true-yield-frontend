"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Printer,
  ShieldAlert,
  Star,
  TrendingUp,
} from "lucide-react";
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

export default function DashboardPage() {
  const [data, setData] = React.useState<DashboardSummary | null>(null);
  const [reportData, setReportData] = React.useState<DashboardSummary | null>(null);
  const [reportOpen, setReportOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    api
      .getDashboardSummary()
      .then(setData)
      .catch((err) => toast.error(err instanceof Error ? err.message : "Failed to load dashboard"))
      .finally(() => setLoading(false));
  }, []);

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
    return <div className="py-12 text-center text-sm text-muted-foreground">Loading ROI Command...</div>;
  }
  if (!data) {
    return <div className="py-12 text-center text-sm text-destructive">Unable to load dashboard data.</div>;
  }

  const maxXirr = Math.max(
    data.client.equity_hurdle_pct + 4,
    ...data.asset_class_bars.map((b) => b.net_xirr_pct)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            {data.client.client_code} · {data.client.city}
          </p>
          <h1 className="text-2xl font-bold tracking-tight">
            Client ROI Command — {data.client.full_name}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            FD Floor: <span className="font-mono">{data.client.fd_benchmark_pct}%</span> · Equity
            Hurdle: <span className="font-mono">{data.client.equity_hurdle_pct}%</span> · Tax Slab:{" "}
            <span className="font-mono">{data.client.tax_bracket_pct}%</span>
          </p>
        </div>
        <Button type="button" onClick={openReport}>
          <FileText className="size-4" />
          Export PDF Client Report
        </Button>
      </div>

      {/* KPIStripGrid cols={4} */}
      <div
        data-blueprint="<KPIStripGrid cols={4}/>"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <Card className="py-4">
          <CardContent className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">Total Net Worth</p>
            <p className="font-mono text-2xl font-bold tabular-nums">
              {formatINR(data.kpis.net_worth, true)}
            </p>
            <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
              Assets {formatINR(data.kpis.total_assets, true)} · Debt{" "}
              {formatINR(data.kpis.total_debt, true)}
            </p>
          </CardContent>
        </Card>

        <Card className="py-4">
          <CardContent className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">Portfolio Net XIRR</p>
            <p className="font-mono text-2xl font-bold tabular-nums text-emerald-700">
              {formatPct(data.kpis.portfolio_net_xirr_pct)}
            </p>
            <p className="font-mono text-[11px] text-emerald-700 tabular-nums">
              +{data.kpis.fd_spread_bps} bps above FD floor
            </p>
          </CardContent>
        </Card>

        <Card className="py-4">
          <CardContent className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">TrueYield Star Rating</p>
            <div className="flex items-center gap-2">
              <p className="font-mono text-2xl font-bold tabular-nums">
                {data.kpis.trueyield_star_rating.toFixed(1)}
              </p>
              <div className="flex text-[#ca9b4b]">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star
                    key={i}
                    className={`size-4 ${
                      i <= Math.round(data.kpis.trueyield_star_rating) ? "fill-[#ca9b4b]" : "opacity-25"
                    }`}
                  />
                ))}
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground">Capital-weighted post-expense XIRR</p>
          </CardContent>
        </Card>

        <Card className="py-4">
          <CardContent className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">Interest Savings Potential</p>
            <p className="font-mono text-2xl font-bold tabular-nums text-[#c35b3f]">
              {formatINR(data.kpis.annual_debt_savings_potential, true)}/yr
            </p>
            <p className="text-[11px] text-muted-foreground">
              {data.kpis.active_alerts_count} action items ·{" "}
              {data.kpis.kill_switch_active
                ? "Kill-Switch ON"
                : `${data.kpis.live_algo_count} Algos LIVE`}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Asset Class XIRR Bars */}
        <Card className="lg:col-span-7">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Asset Class Net XIRR vs FD Benchmark</CardTitle>
            <CardDescription>
              Capital-weighted post-cost returns benchmarked against {data.client.fd_benchmark_pct}% FD
              floor and {data.client.equity_hurdle_pct}% equity hurdle.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.asset_class_bars.map((bar) => {
              const width = Math.max(5, Math.min(100, (bar.net_xirr_pct / maxXirr) * 100));
              const fdLinePct = Math.min(100, (data.client.fd_benchmark_pct / maxXirr) * 100);
              return (
                <div key={bar.asset_class} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">
                      {bar.asset_class}{" "}
                      <span className="font-mono text-muted-foreground tabular-nums">
                        ({bar.allocation_pct}% · {formatINR(bar.current_value, true)})
                      </span>
                    </span>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={bar.passed_fd ? "outline" : "destructive"}
                        className="text-[10px]"
                      >
                        {bar.passed_fd ? "PASS FD" : "FAIL FD"}
                      </Badge>
                      <span className="font-mono font-bold tabular-nums w-14 text-right">
                        {formatPct(bar.net_xirr_pct)}
                      </span>
                    </div>
                  </div>
                  <div className="relative h-5 w-full overflow-hidden rounded-md bg-secondary">
                    <div
                      className={`h-full rounded-md ${
                        bar.passed_fd ? "bg-[#263e36]" : "bg-[#c35b3f]"
                      }`}
                      style={{ width: `${width}%` }}
                    />
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-[#ca9b4b]"
                      style={{ left: `${fdLinePct}%` }}
                      title={`FD Floor ${data.client.fd_benchmark_pct}%`}
                    />
                  </div>
                </div>
              );
            })}
            <p className="text-[11px] text-muted-foreground">
              Amber vertical marker indicates the {data.client.fd_benchmark_pct}% safe Bank FD floor.
            </p>
          </CardContent>
        </Card>

        {/* ActionableAlertsPanel */}
        <Card data-blueprint="<ActionableAlertsPanel/>" className="lg:col-span-5">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldAlert className="size-4 text-[#c35b3f]" />
              Actionable Recalibration Alerts
            </CardTitle>
            <CardDescription>Auto-detected from FD tests, fees, debt, and DCF triggers.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {data.alerts.map((alert, idx) => (
              <Link
                key={`${alert.category}-${idx}`}
                href={alert.href}
                className="block rounded-lg border p-3 transition-colors hover:bg-accent/60"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {alert.severity === "critical" ? (
                      <AlertTriangle className="size-3.5 text-[#c35b3f]" />
                    ) : alert.severity === "positive" ? (
                      <CheckCircle2 className="size-3.5 text-emerald-700" />
                    ) : (
                      <TrendingUp className="size-3.5 text-[#ca9b4b]" />
                    )}
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {alert.category}
                    </span>
                  </div>
                  <ArrowRight className="size-3.5 text-muted-foreground" />
                </div>
                <p className="mt-1 text-sm font-semibold">{alert.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{alert.detail}</p>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Conviction Highlights */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">Value Investing Conviction Watchlist</CardTitle>
              <CardDescription>
                Multi-horizon intrinsic value snapshots synced from Module 1.
              </CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/value-investing">Open Dossiers</Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Company</TableHead>
                <TableHead className="text-right">CMP</TableHead>
                <TableHead className="text-right">IV₀ (Today)</TableHead>
                <TableHead className="text-right">Margin of Safety</TableHead>
                <TableHead className="text-right">3Y Target</TableHead>
                <TableHead className="text-right">5Y Target</TableHead>
                <TableHead className="text-center">Credibility</TableHead>
                <TableHead>Signal</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="font-mono text-xs tabular-nums">
              {data.conviction_highlights.map((h) => (
                <TableRow key={h.id}>
                  <TableCell className="font-sans">
                    <div className="font-semibold">{h.ticker}</div>
                    <div className="text-[11px] text-muted-foreground">{h.company_name}</div>
                  </TableCell>
                  <TableCell className="text-right">{formatINR(h.current_price)}</TableCell>
                  <TableCell className="text-right">{formatINR(h.intrinsic_value_today)}</TableCell>
                  <TableCell
                    className={`text-right font-semibold ${
                      h.margin_of_safety_pct >= 0 ? "text-emerald-700" : "text-[#c35b3f]"
                    }`}
                  >
                    {formatPct(h.margin_of_safety_pct, 1, true)}
                  </TableCell>
                  <TableCell className="text-right">{formatINR(h.target_price_3y)}</TableCell>
                  <TableCell className="text-right">{formatINR(h.target_price_5y)}</TableCell>
                  <TableCell className="text-center">{h.credibility_score.toFixed(1)} / 10</TableCell>
                  <TableCell className="font-sans">
                    <Badge
                      variant={h.signal === "5-Star Strong Buy" ? "default" : "secondary"}
                      className="text-[10px]"
                    >
                      {h.signal}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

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
            <div className="rounded-lg border bg-secondary/40 p-3 flex justify-between">
              <div>
                <p className="font-bold text-sm">{reportData.client.full_name}</p>
                <p className="text-muted-foreground">{reportData.client.client_code} · {reportData.client.city}</p>
              </div>
              <div className="text-right font-mono tabular-nums">
                <p className="font-bold">Net Worth: {formatINR(reportData.kpis.net_worth, true)}</p>
                <p className="text-emerald-700">XIRR: {formatPct(reportData.kpis.portfolio_net_xirr_pct)}</p>
              </div>
            </div>

            <div>
              <p className="font-semibold mb-1.5">Advisor Mandate Notes</p>
              <p className="rounded border p-2.5 text-muted-foreground leading-relaxed">
                {reportData.client.advisor_notes}
              </p>
            </div>

            {reportData.report_findings.length > 0 && (
              <div>
                <p className="font-semibold mb-1.5">Included FD Litmus Findings</p>
                <div className="space-y-1.5">
                  {reportData.report_findings.map((f) => (
                    <div key={f.id} className="rounded border p-2 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-medium">{f.product_name}</p>
                        {f.advisor_note && (
                          <p className="text-[11px] text-muted-foreground">{f.advisor_note}</p>
                        )}
                      </div>
                      <Badge variant={f.passed ? "outline" : "destructive"} className="text-[10px]">
                        {formatPct(f.product_xirr_pct)} · {f.passed ? "PASS" : "FAIL"}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {reportData.holdings && (
              <div>
                <p className="font-semibold mb-1.5">Holdings Audit Summary ({reportData.holdings.length})</p>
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
                          <TableCell className="text-right">{formatINR(h.current_value, true)}</TableCell>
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
