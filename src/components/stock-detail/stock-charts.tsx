"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { EquityThesisData } from "@/lib/api";
import {
  formatPct,
  formatStockPrice,
  formatStockScale,
  getCurrencySymbol,
} from "@/lib/finance-math";

type TrajectoryMetric = "price_iv" | "rev_pat" | "fcff";
type TimeHorizon = "1Y" | "3Y" | "5Y" | "ALL";

export function StockValuationChartCard({ stock }: { stock: EquityThesisData }) {
  const [metric, setMetric] = React.useState<TrajectoryMetric>("price_iv");
  const [horizon, setHorizon] = React.useState<TimeHorizon>("5Y");

  const isUndervalued = stock.valuation.valuation_label === "Undervalued";
  const isOvervalued = stock.valuation.valuation_label === "Overvalued";
  const currency = stock.currency ?? "INR";
  const scaleUnit = stock.scale_unit ?? "Cr";
  const sym = getCurrencySymbol(currency);
  const strokeColor = isUndervalued ? "#0f766e" : isOvervalued ? "#c35b3f" : "#b8892a";
  const fillId = `grad-${stock.id}-${metric}`;

  const chartData = React.useMemo(() => {
    const projs = stock.valuation.projections;
    const baseEps = projs[0]?.eps ? projs[0].eps / (1 + stock.revenue_growth_pct / 100) : 0;
    const t0 = {
      label: "Today",
      price: stock.current_price,
      iv: stock.valuation.intrinsic_value_today,
      revenue: stock.base_revenue_cr,
      pat: Math.round((stock.base_revenue_cr * stock.pat_margin_pct) / 100),
      fcff: Math.round(
        ((stock.base_revenue_cr * stock.ebitda_margin_pct) / 100) *
          (stock.fcff_conversion_pct / 100)
      ),
      eps: Number(baseEps.toFixed(2)),
    };

    const rows = [
      t0,
      ...projs.map((p) => {
        const impliedPrice = Number(
          (
            stock.current_price *
            Math.pow(1 + stock.valuation.implied_cagr_5y_pct / 100, p.year)
          ).toFixed(2)
        );
        const impliedIv = Number(
          (
            stock.valuation.intrinsic_value_today *
            Math.pow(
              stock.valuation.target_price_5y /
                Math.max(stock.valuation.intrinsic_value_today, 1),
              p.year / 5
            )
          ).toFixed(2)
        );
        return {
          label: `Yr ${p.year}`,
          price: impliedPrice,
          iv: impliedIv,
          revenue: p.revenue_cr,
          pat: p.pat_cr,
          fcff: p.fcff_cr,
          eps: p.eps,
        };
      }),
    ];

    if (horizon === "1Y") return rows.slice(0, 2);
    if (horizon === "3Y") return rows.slice(0, 4);
    return rows;
  }, [stock, horizon]);

  const primaryKey =
    metric === "price_iv" ? "iv" : metric === "rev_pat" ? "revenue" : "fcff";

  return (
    <Card className="lg:col-span-8">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(["1Y", "3Y", "5Y", "ALL"] as TimeHorizon[]).map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setHorizon(h)}
                className={`cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  horizon === h
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-card text-muted-foreground hover:bg-accent"
                }`}
              >
                {h}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg border bg-muted/40 p-0.5">
            {(
              [
                { id: "price_iv", label: "Value Trajectory" },
                { id: "rev_pat", label: "Revenue & PAT" },
                { id: "fcff", label: "Free Cash Flow" },
              ] as { id: TrajectoryMetric; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMetric(tab.id)}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  metric === tab.id
                    ? "bg-background text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        <CardDescription className="pt-1 text-xs">
          {metric === "price_iv"
            ? `Projected Intrinsic Value path vs Current Market Price (${formatStockPrice(stock.current_price, currency)})`
            : metric === "rev_pat"
              ? `5-Year projected Revenue and Profit After Tax (${sym} ${scaleUnit})`
              : `5-Year projected Free Cash Flow to Firm (${sym} ${scaleUnit})`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
              <defs>
                <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={strokeColor} stopOpacity={0.28} />
                  <stop offset="95%" stopColor={strokeColor} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
                width={56}
                tickFormatter={(v: number) =>
                  metric === "price_iv"
                    ? `${sym}${Math.round(v)}`
                    : v >= 1000
                      ? `${(v / 1000).toFixed(1)}k`
                      : String(v)
                }
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--card)",
                  borderColor: "var(--border)",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
                formatter={(value, name) => [
                  metric === "price_iv"
                    ? formatStockPrice(Number(value ?? 0), currency)
                    : formatStockScale(Number(value ?? 0), currency, scaleUnit),
                  name === "iv"
                    ? "Intrinsic Value"
                    : name === "revenue"
                      ? "Revenue"
                      : name === "pat"
                        ? "PAT"
                        : "FCFF",
                ]}
              />
              {metric === "price_iv" && (
                <ReferenceLine
                  y={stock.current_price}
                  stroke="#64748b"
                  strokeDasharray="4 4"
                  label={{
                    value: `CMP ${formatStockPrice(stock.current_price, currency)}`,
                    position: "insideTopLeft",
                    fill: "var(--muted-foreground)",
                    fontSize: 10,
                  }}
                />
              )}
              <Area
                type="monotone"
                dataKey={primaryKey}
                stroke={strokeColor}
                strokeWidth={2}
                fill={`url(#${fillId})`}
              />
              {metric === "rev_pat" && (
                <Area
                  type="monotone"
                  dataKey="pat"
                  stroke="#ca9b4b"
                  strokeWidth={2}
                  fill="none"
                />
              )}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

export function StockPriceRangeAndStandoutCards({ stock }: { stock: EquityThesisData }) {
  const currency = stock.currency ?? "INR";
  const cmp = stock.current_price;
  const iv0 = stock.valuation.intrinsic_value_today;
  const target5y = stock.valuation.target_price_5y;

  const lowBound = Math.min(cmp * 0.75, iv0 * 0.75);
  const highBound = Math.max(cmp * 1.15, target5y);
  const span = Math.max(highBound - lowBound, 1);
  const cmpPos = Math.min(100, Math.max(0, ((cmp - lowBound) / span) * 100));
  const ivPos = Math.min(100, Math.max(0, ((iv0 - lowBound) / span) * 100));

  const barData = [
    { name: "CMP", value: Math.round(cmp), fill: "#64748b" },
    { name: "IV₀", value: Math.round(iv0), fill: "#eab308" },
    { name: "3Y Val", value: Math.round(stock.valuation.target_price_3y), fill: "#ca9b4b" },
    { name: "5Y Val", value: Math.round(target5y), fill: "#0f766e" },
  ];

  return (
    <div className="lg:col-span-4 space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">Valuation Range</CardTitle>
          <CardDescription className="text-[11px]">
            Current Price vs Intrinsic Value (IV₀) &amp; 5Y Target
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between font-mono text-xs tabular-nums">
            <div>
              <div className="text-[10px] text-muted-foreground">Floor</div>
              <div className="font-semibold">{formatStockPrice(lowBound, currency)}</div>
            </div>
            <div className="text-center">
              <div className="text-[10px] text-muted-foreground">IV₀ Today</div>
              <div className="font-semibold text-primary">{formatStockPrice(iv0, currency)}</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] text-muted-foreground">5Y Value</div>
              <div className="font-semibold text-emerald-700">{formatStockPrice(target5y, currency)}</div>
            </div>
          </div>

          <div className="relative h-2.5 w-full rounded-full bg-gradient-to-r from-emerald-500 via-amber-400 to-rose-500">
            <div
              className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-foreground shadow"
              style={{ left: `${cmpPos}%` }}
              title={`CMP: ${formatStockPrice(cmp, currency)}`}
            />
            <div
              className="absolute top-1/2 h-4 w-0.5 -translate-x-1/2 -translate-y-1/2 bg-primary"
              style={{ left: `${ivPos}%` }}
              title={`IV₀: ${formatStockPrice(iv0, currency)}`}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>CMP: {formatStockPrice(cmp, currency)}</span>
            <span className="font-mono font-semibold text-foreground">
              MoS {formatPct(stock.valuation.margin_of_safety_pct, 1, true)}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">Where does {stock.ticker} stand?</CardTitle>
          <CardDescription className="text-[11px]">
            Price vs Intrinsic &amp; Multi-Year Horizon Targets
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[135px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis hide />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    borderRadius: "8px",
                    fontSize: "11px",
                  }}
                  formatter={(v) => [formatStockPrice(Number(v ?? 0), currency), "Value"]}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={32}>
                  {barData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

interface DonutDatum {
  name: string;
  value: number;
  color: string;
}

function DonutCard({
  title,
  subtitle,
  totalLabel,
  data,
  currency = "INR",
  scaleUnit = "Cr",
}: {
  title: string;
  subtitle: string;
  totalLabel: string;
  data: DonutDatum[];
  currency?: string;
  scaleUnit?: string;
}) {
  const total = data.reduce((acc, d) => acc + Math.max(0, d.value), 0);

  return (
    <Card>
      <CardHeader className="pb-1">
        <CardTitle className="text-sm font-semibold">{title}</CardTitle>
        <CardDescription className="text-[11px]">{subtitle}</CardDescription>
      </CardHeader>
      <CardContent className="pt-2">
        <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-12">
          <div className="h-[150px] sm:col-span-6">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.filter((d) => d.value > 0)}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={42}
                  outerRadius={64}
                  paddingAngle={2}
                >
                  {data
                    .filter((d) => d.value > 0)
                    .map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    borderRadius: "8px",
                    fontSize: "11px",
                  }}
                  formatter={(v) => [formatStockScale(Number(v ?? 0), currency, scaleUnit), ""]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2 sm:col-span-6">
            {data.map((d) => {
              const pct = total > 0 ? (Math.max(0, d.value) / total) * 100 : 0;
              return (
                <div key={d.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: d.color }}
                    />
                    <span className="truncate text-muted-foreground">{d.name}</span>
                  </div>
                  <span className="font-mono font-semibold tabular-nums">{pct.toFixed(1)}%</span>
                </div>
              );
            })}
            <div className="border-t pt-1.5 flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground">Total</span>
              <span className="font-mono font-bold tabular-nums">{totalLabel}</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function StockBreakdownDonuts({
  stock,
  allStocks,
}: {
  stock: EquityThesisData;
  allStocks: EquityThesisData[];
}) {
  const currency = stock.currency ?? "INR";
  const scaleUnit = stock.scale_unit ?? "Cr";
  const yr1 = stock.valuation.projections[0];
  const marketCapCr = Math.round(stock.current_price * stock.diluted_shares_cr);
  const netCashAbs = Math.abs(Math.round(stock.net_cash_cr));
  const evCr = Math.round(stock.valuation.enterprise_value_cr);

  const dcfData: DonutDatum[] = [
    { name: "PV of 5Y FCFF", value: Math.round(stock.valuation.pv_fcff_cr), color: "#0284c7" },
    {
      name: "PV Terminal Value",
      value: Math.round(stock.valuation.pv_terminal_ev_cr),
      color: "#eab308",
    },
    { name: "Net Cash", value: Math.max(0, Math.round(stock.net_cash_cr)), color: "#0f172a" },
  ];

  const revCr = yr1?.revenue_cr ?? stock.base_revenue_cr;
  const ebitdaCr = yr1?.ebitda_cr ?? (revCr * stock.ebitda_margin_pct) / 100;
  const patCr = yr1?.pat_cr ?? (revCr * stock.pat_margin_pct) / 100;
  const opCostCr = Math.max(0, Math.round(revCr - ebitdaCr));
  const deprTaxCr = Math.max(0, Math.round(ebitdaCr - patCr));

  const marginData: DonutDatum[] = [
    { name: "Operating Cost", value: opCostCr, color: "#0284c7" },
    { name: "Depr / Interest / Tax", value: deprTaxCr, color: "#eab308" },
    { name: "Net Profit (PAT)", value: Math.round(patCr), color: "#0f766e" },
  ];

  const capitalData: DonutDatum[] = [
    { name: "Market Cap", value: marketCapCr, color: "#0284c7" },
    {
      name: stock.net_cash_cr >= 0 ? "Net Cash" : "Net Debt",
      value: netCashAbs,
      color: stock.net_cash_cr >= 0 ? "#eab308" : "#dc2626",
    },
  ];

  const sameSectorPeers = allStocks.filter(
    (s) => s.id !== stock.id && s.sector.toLowerCase() === stock.sector.toLowerCase()
  );
  const peerMcapSum = sameSectorPeers.reduce(
    (acc, p) => acc + Math.round(p.current_price * p.diluted_shares_cr),
    0
  );

  const sectorShareData: DonutDatum[] = [
    { name: stock.ticker, value: marketCapCr, color: "#0284c7" },
    ...(peerMcapSum > 0
      ? [{ name: "Tracked Sector Peers", value: peerMcapSum, color: "#eab308" }]
      : [{ name: "DCF Implied EV", value: evCr, color: "#eab308" }]),
  ];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <DonutCard
        title="Intrinsic Value Composition (DCF)"
        subtitle="Present value of 5Y free cash flows vs terminal value"
        totalLabel={formatStockScale(evCr, currency, scaleUnit)}
        data={dcfData}
        currency={currency}
        scaleUnit={scaleUnit}
      />
      <DonutCard
        title="Revenue & Margin Structure (Yr 1)"
        subtitle="Cost absorption vs operating & net profit margins"
        totalLabel={formatStockScale(Math.round(revCr), currency, scaleUnit)}
        data={marginData}
        currency={currency}
        scaleUnit={scaleUnit}
      />
      <DonutCard
        title="Market Cap vs Net Cash / Debt"
        subtitle="Balance sheet cushion relative to equity value"
        totalLabel={formatStockScale(marketCapCr, currency, scaleUnit)}
        data={capitalData}
        currency={currency}
        scaleUnit={scaleUnit}
      />
      <DonutCard
        title={peerMcapSum > 0 ? "Tracked Sector Weight" : "Market Cap vs DCF Enterprise Value"}
        subtitle={
          peerMcapSum > 0
            ? `${stock.ticker} vs ${sameSectorPeers.length} tracked ${stock.sector} peer(s)`
            : "Current market value vs intrinsic enterprise value"
        }
        totalLabel={formatStockScale(marketCapSumOrTotal(marketCapCr, peerMcapSum, evCr), currency, scaleUnit)}
        data={sectorShareData}
        currency={currency}
        scaleUnit={scaleUnit}
      />
    </div>
  );
}

function marketCapSumOrTotal(mcap: number, peers: number, ev: number): number {
  return peers > 0 ? mcap + peers : mcap + ev;
}

type OpMetricKey = "revenue_cr" | "ebitda_cr" | "fcff_cr" | "eps";

export function OperationalMetricsTrendCard({ stock }: { stock: EquityThesisData }) {
  const [selectedMetric, setSelectedMetric] = React.useState<OpMetricKey>("revenue_cr");
  const currency = stock.currency ?? "INR";
  const scaleUnit = stock.scale_unit ?? "Cr";
  const sym = getCurrencySymbol(currency);

  const data = stock.valuation.projections.map((p) => ({
    name: `Year ${p.year}`,
    value: p[selectedMetric],
  }));

  const metricMeta: Record<OpMetricKey, { label: string; unit: string }> = {
    revenue_cr: { label: "Projected Revenue", unit: `${sym} ${scaleUnit}` },
    ebitda_cr: { label: "Projected EBITDA", unit: `${sym} ${scaleUnit}` },
    fcff_cr: { label: "Free Cash Flow (FCFF)", unit: `${sym} ${scaleUnit}` },
    eps: { label: "Earnings Per Share (EPS)", unit: sym },
  };

  const firstVal = data[0]?.value ?? 0;
  const lastVal = data[data.length - 1]?.value ?? 0;

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">Operational Metrics</CardTitle>
            <CardDescription>
              5-year trajectory driven by your DCF growth &amp; margin assumptions
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { key: "revenue_cr", label: "Revenue" },
                { key: "ebitda_cr", label: "EBITDA" },
                { key: "fcff_cr", label: "FCFF" },
                { key: "eps", label: "EPS" },
              ] as { key: OpMetricKey; label: string }[]
            ).map((pill) => (
              <button
                key={pill.key}
                type="button"
                onClick={() => setSelectedMetric(pill.key)}
                className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  selectedMetric === pill.key
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-card text-muted-foreground hover:bg-accent"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-center">
          <div className="h-[220px] lg:col-span-9">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 10, right: 16, left: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                  formatter={(v) => [
                    selectedMetric === "eps"
                      ? formatStockPrice(Number(v ?? 0), currency)
                      : formatStockScale(Number(v ?? 0), currency, scaleUnit),
                    metricMeta[selectedMetric].label,
                  ]}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="#0284c7"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "#0284c7" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2.5 rounded-lg border bg-muted/20 p-4 lg:col-span-3">
            <p className="text-xs font-semibold">{metricMeta[selectedMetric].label}</p>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Year 1</span>
                <span className="font-mono font-semibold">
                  {selectedMetric === "eps"
                    ? formatStockPrice(firstVal, currency)
                    : formatStockScale(firstVal, currency, scaleUnit)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Year 5</span>
                <span className="font-mono font-semibold text-emerald-700">
                  {selectedMetric === "eps"
                    ? formatStockPrice(lastVal, currency)
                    : formatStockScale(lastVal, currency, scaleUnit)}
                </span>
              </div>
              <div className="flex justify-between border-t pt-1.5">
                <span className="text-muted-foreground">Growth Rate</span>
                <span className="font-mono font-semibold">{stock.revenue_growth_pct}% / yr</span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
