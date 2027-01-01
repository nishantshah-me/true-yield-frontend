"use client";

import * as React from "react";
import { ChevronDown, ChevronRight, Download, RotateCcw } from "lucide-react";
import { LabelList, Pie, PieChart, Bar, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from "recharts";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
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
import { formatINR } from "@/lib/finance-math";

type LoanPresetKey = "home" | "personal" | "car";
type TenureUnit = "yr" | "mo";
type ScheduleMode = "calendar" | "financial";

interface LoanPreset {
  key: LoanPresetKey;
  label: string;
  amount: number;
  minAmount: number;
  maxAmount: number;
  stepAmount: number;
  amountTicks: { value: number; label: string }[];
  rate: number;
  minRate: number;
  maxRate: number;
  stepRate: number;
  rateTicks: number[];
  tenureYears: number;
  maxYears: number;
  yearTicks: number[];
}

const LOAN_PRESETS: Record<LoanPresetKey, LoanPreset> = {
  home: {
    key: "home",
    label: "Home Loan",
    amount: 5000000,
    minAmount: 100000,
    maxAmount: 20000000,
    stepAmount: 50000,
    amountTicks: [
      { value: 0, label: "0" },
      { value: 2500000, label: "25L" },
      { value: 5000000, label: "50L" },
      { value: 7500000, label: "75L" },
      { value: 10000000, label: "100L" },
      { value: 12500000, label: "125L" },
      { value: 15000000, label: "150L" },
      { value: 17500000, label: "175L" },
      { value: 20000000, label: "200L" },
    ],
    rate: 8.5,
    minRate: 5,
    maxRate: 20,
    stepRate: 0.05,
    rateTicks: [5, 7.5, 10, 12.5, 15, 17.5, 20],
    tenureYears: 20,
    maxYears: 30,
    yearTicks: [0, 5, 10, 15, 20, 25, 30],
  },
  personal: {
    key: "personal",
    label: "Personal Loan",
    amount: 500000,
    minAmount: 50000,
    maxAmount: 5000000,
    stepAmount: 25000,
    amountTicks: [
      { value: 0, label: "0" },
      { value: 1000000, label: "10L" },
      { value: 2000000, label: "20L" },
      { value: 3000000, label: "30L" },
      { value: 4000000, label: "40L" },
      { value: 5000000, label: "50L" },
    ],
    rate: 11.0,
    minRate: 5,
    maxRate: 25,
    stepRate: 0.05,
    rateTicks: [5, 10, 15, 20, 25],
    tenureYears: 3,
    maxYears: 5,
    yearTicks: [0, 1, 2, 3, 4, 5],
  },
  car: {
    key: "car",
    label: "Car Loan",
    amount: 1000000,
    minAmount: 50000,
    maxAmount: 3000000,
    stepAmount: 25000,
    amountTicks: [
      { value: 0, label: "0" },
      { value: 500000, label: "5L" },
      { value: 1000000, label: "10L" },
      { value: 1500000, label: "15L" },
      { value: 2000000, label: "20L" },
      { value: 2500000, label: "25L" },
      { value: 3000000, label: "30L" },
    ],
    rate: 9.0,
    minRate: 5,
    maxRate: 20,
    stepRate: 0.05,
    rateTicks: [5, 7.5, 10, 12.5, 15, 17.5, 20],
    tenureYears: 5,
    maxYears: 7,
    yearTicks: [0, 1, 2, 3, 4, 5, 6, 7],
  },
};

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const pieChartConfig = {
  value: { label: "Amount" },
  principal: { label: "Principal Loan Amount", color: "#5f8f4e" },
  interest: { label: "Total Interest", color: "#c87c24" },
} satisfies ChartConfig;

const barChartConfig = {
  principal: { label: "Principal", color: "#5f8f4e" },
  interest: { label: "Interest", color: "#c87c24" },
  balance: { label: "Balance", color: "#a63d34" },
} satisfies ChartConfig;

interface MonthRow {
  monthIndex: number;
  label: string;
  year: number;
  month: number;
  principal: number;
  interest: number;
  totalPayment: number;
  balance: number;
  paidToDatePct: number;
}

interface YearGroup {
  key: string;
  label: string;
  principal: number;
  interest: number;
  totalPayment: number;
  balance: number;
  paidToDatePct: number;
  months: MonthRow[];
}

function calculateEmiSchedule(
  principal: number,
  annualRatePct: number,
  totalMonths: number,
  startMonth: number,
  startYear: number,
  scheduleMode: ScheduleMode
) {
  const safeP = Math.max(0, principal);
  const safeN = Math.max(0, Math.round(totalMonths));
  const safeR = Math.max(0, annualRatePct) / 1200;

  if (safeP <= 0 || safeN <= 0) {
    return {
      emi: 0,
      totalInterest: 0,
      totalPayment: 0,
      years: [] as YearGroup[],
    };
  }

  const emi =
    safeR === 0
      ? safeP / safeN
      : (safeP * safeR * Math.pow(1 + safeR, safeN)) / (Math.pow(1 + safeR, safeN) - 1);

  let balance = safeP;
  let cumulativePrincipal = 0;
  let totalInterest = 0;
  const yearMap = new Map<string, YearGroup>();

  for (let i = 0; i < safeN; i++) {
    const absoluteMonth = startMonth + i;
    const year = startYear + Math.floor(absoluteMonth / 12);
    const month = ((absoluteMonth % 12) + 12) % 12;

    const interest = balance * safeR;
    let principalPaid = emi - interest;
    if (i === safeN - 1 || principalPaid > balance) {
      principalPaid = balance;
    }
    const payment = principalPaid + interest;
    balance = Math.max(0, balance - principalPaid);
    cumulativePrincipal += principalPaid;
    totalInterest += interest;

    const paidToDatePct = safeP > 0 ? Math.min(100, (cumulativePrincipal / safeP) * 100) : 0;

    const monthRow: MonthRow = {
      monthIndex: i + 1,
      label: MONTH_NAMES[month],
      year,
      month,
      principal: principalPaid,
      interest,
      totalPayment: payment,
      balance,
      paidToDatePct,
    };

    const groupKey =
      scheduleMode === "financial"
        ? month >= 3
          ? `FY ${year}-${String(year + 1).slice(-2)}`
          : `FY ${year - 1}-${String(year).slice(-2)}`
        : String(year);

    const existing = yearMap.get(groupKey);
    if (existing) {
      existing.principal += principalPaid;
      existing.interest += interest;
      existing.totalPayment += payment;
      existing.balance = balance;
      existing.paidToDatePct = paidToDatePct;
      existing.months.push(monthRow);
    } else {
      yearMap.set(groupKey, {
        key: groupKey,
        label: groupKey,
        principal: principalPaid,
        interest,
        totalPayment: payment,
        balance,
        paidToDatePct,
        months: [monthRow],
      });
    }
  }

  return {
    emi,
    totalInterest,
    totalPayment: safeP + totalInterest,
    years: Array.from(yearMap.values()),
  };
}

function formatAxisCompact(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1e7) return `₹${(value / 1e7).toFixed(1)}Cr`;
  if (abs >= 1e5) return `₹${(value / 1e5).toFixed(0)}L`;
  if (abs >= 1e3) return `₹${(value / 1e3).toFixed(0)}k`;
  return `₹${Math.round(value)}`;
}

export function EmiCalculator() {
  const now = React.useMemo(() => new Date(), []);
  const [presetKey, setPresetKey] = React.useState<LoanPresetKey>("home");
  const preset = LOAN_PRESETS[presetKey];

  const [amount, setAmount] = React.useState<number>(LOAN_PRESETS.home.amount);
  const [rate, setRate] = React.useState<number>(LOAN_PRESETS.home.rate);
  const [tenureUnit, setTenureUnit] = React.useState<TenureUnit>("yr");
  const [tenureValue, setTenureValue] = React.useState<number>(LOAN_PRESETS.home.tenureYears);
  const [startMonth, setStartMonth] = React.useState<number>(now.getMonth());
  const [startYear, setStartYear] = React.useState<number>(now.getFullYear());
  const [scheduleMode, setScheduleMode] = React.useState<ScheduleMode>("calendar");
  const [expandedYears, setExpandedYears] = React.useState<Set<string>>(() => new Set());

  const totalMonths = tenureUnit === "yr" ? Math.round(tenureValue * 12) : Math.round(tenureValue);

  const result = React.useMemo(
    () => calculateEmiSchedule(amount, rate, totalMonths, startMonth, startYear, scheduleMode),
    [amount, rate, totalMonths, startMonth, startYear, scheduleMode]
  );

  const applyPreset = (key: LoanPresetKey) => {
    const p = LOAN_PRESETS[key];
    setPresetKey(key);
    setAmount(p.amount);
    setRate(p.rate);
    setTenureUnit("yr");
    setTenureValue(p.tenureYears);
    setExpandedYears(new Set());
  };

  const handleUnitToggle = (nextUnit: TenureUnit) => {
    if (nextUnit === tenureUnit) return;
    if (nextUnit === "mo") {
      setTenureValue(Math.max(1, Math.round(tenureValue * 12)));
    } else {
      setTenureValue(Math.max(0.5, Number((tenureValue / 12).toFixed(1))));
    }
    setTenureUnit(nextUnit);
  };

  const toggleYear = (key: string) => {
    setExpandedYears((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const expandAll = () => {
    if (expandedYears.size === result.years.length) {
      setExpandedYears(new Set());
    } else {
      setExpandedYears(new Set(result.years.map((y) => y.key)));
    }
  };

  const handleDownloadCsv = () => {
    const header = ["Period", "Principal (INR)", "Interest (INR)", "Total Payment (INR)", "Balance (INR)", "Loan Paid To Date (%)"];
    const rows: string[] = [header.join(",")];
    for (const yr of result.years) {
      for (const m of yr.months) {
        rows.push(
          [
            `${m.label} ${m.year}`,
            Math.round(m.principal),
            Math.round(m.interest),
            Math.round(m.totalPayment),
            Math.round(m.balance),
            m.paidToDatePct.toFixed(2),
          ].join(",")
        );
      }
    }
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `emi-schedule-${presetKey}-${amount}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const principalPct = result.totalPayment > 0 ? (amount / result.totalPayment) * 100 : 0;
  const interestPct =
    result.totalPayment > 0 ? (result.totalInterest / result.totalPayment) * 100 : 0;

  const pieData = [
    {
      name: "principal",
      label: "Principal Loan Amount",
      value: Math.round(amount),
      pct: Number(principalPct.toFixed(1)),
      fill: "var(--color-principal)",
    },
    {
      name: "interest",
      label: "Total Interest",
      value: Math.round(result.totalInterest),
      pct: Number(interestPct.toFixed(1)),
      fill: "var(--color-interest)",
    },
  ].filter((d) => d.value > 0);

  const barData = result.years.map((yr) => ({
    year: yr.label,
    principal: Math.round(yr.principal),
    interest: Math.round(yr.interest),
    balance: Math.round(yr.balance),
  }));

  const maxTenure = tenureUnit === "yr" ? preset.maxYears : preset.maxYears * 12;
  const tenureStep = tenureUnit === "yr" ? 0.5 : 1;

  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-6 pb-8">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
            Tools &amp; Config · Repayment Planner
          </p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">EMI Calculator</h1>
          <p className="text-sm text-muted-foreground">
            Instant monthly EMI, principal vs interest breakup, balance curve, and expandable
            amortization schedule for Home, Personal, and Car loans.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => applyPreset(presetKey)}>
          <RotateCcw className="size-3.5" />
          Reset Defaults
        </Button>
      </div>

      {/* Loan Type Tabs (Home / Personal / Car) */}
      <div className="inline-flex flex-wrap gap-1 rounded-xl border bg-muted/40 p-1">
        {(Object.keys(LOAN_PRESETS) as LoanPresetKey[]).map((key) => {
          const item = LOAN_PRESETS[key];
          const active = presetKey === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => applyPreset(key)}
              className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                active
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Core Calculator Inputs + Summary & Pie Breakup */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Sliders & Numeric Inputs */}
        <Card className="lg:col-span-7 shadow-xs">
          <CardContent className="space-y-7 pt-6">
            {/* Loan Amount */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Label htmlFor="emi-amount" className="text-sm font-semibold">
                  {preset.label} Amount
                </Label>
                <div className="flex items-center">
                  <Input
                    id="emi-amount"
                    type="number"
                    min={preset.minAmount}
                    max={preset.maxAmount * 5}
                    step={preset.stepAmount}
                    value={amount}
                    onChange={(e) => setAmount(Math.max(0, Number(e.target.value)))}
                    className="h-9 w-40 rounded-r-none border-r-0 text-right font-mono text-sm font-semibold tabular-nums"
                  />
                  <span className="flex h-9 items-center rounded-r-md border border-input bg-muted px-3 text-sm font-medium text-muted-foreground">
                    ₹
                  </span>
                </div>
              </div>
              <Slider
                value={Math.min(amount, preset.maxAmount)}
                min={0}
                max={preset.maxAmount}
                step={preset.stepAmount}
                onChange={setAmount}
              />
              <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
                {preset.amountTicks.map((tick) => (
                  <button
                    key={tick.value}
                    type="button"
                    onClick={() => setAmount(tick.value)}
                    className="cursor-pointer hover:text-foreground"
                  >
                    {tick.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Interest Rate */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Label htmlFor="emi-rate" className="text-sm font-semibold">
                  Interest Rate
                </Label>
                <div className="flex items-center">
                  <Input
                    id="emi-rate"
                    type="number"
                    min={0}
                    max={45}
                    step={0.05}
                    value={rate}
                    onChange={(e) => setRate(Math.max(0, Math.min(45, Number(e.target.value))))}
                    className="h-9 w-28 rounded-r-none border-r-0 text-right font-mono text-sm font-semibold tabular-nums"
                  />
                  <span className="flex h-9 items-center rounded-r-md border border-input bg-muted px-3 text-sm font-medium text-muted-foreground">
                    %
                  </span>
                </div>
              </div>
              <Slider
                value={Math.min(Math.max(rate, preset.minRate), preset.maxRate)}
                min={preset.minRate}
                max={preset.maxRate}
                step={preset.stepRate}
                onChange={setRate}
              />
              <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
                {preset.rateTicks.map((tick) => (
                  <button
                    key={tick}
                    type="button"
                    onClick={() => setRate(tick)}
                    className="cursor-pointer hover:text-foreground"
                  >
                    {tick}
                  </button>
                ))}
              </div>
            </div>

            {/* Loan Tenure */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Label htmlFor="emi-tenure" className="text-sm font-semibold">
                  Loan Tenure
                </Label>
                <div className="flex items-center">
                  <Input
                    id="emi-tenure"
                    type="number"
                    min={tenureUnit === "yr" ? 0.5 : 1}
                    max={tenureUnit === "yr" ? 40 : 480}
                    step={tenureStep}
                    value={tenureValue}
                    onChange={(e) => setTenureValue(Math.max(0, Number(e.target.value)))}
                    className="h-9 w-24 rounded-r-none border-r-0 text-right font-mono text-sm font-semibold tabular-nums"
                  />
                  <div className="inline-flex h-9 overflow-hidden rounded-r-md border border-input">
                    <button
                      type="button"
                      onClick={() => handleUnitToggle("yr")}
                      className={`cursor-pointer px-3 text-xs font-semibold transition-colors ${
                        tenureUnit === "yr"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Yr
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUnitToggle("mo")}
                      className={`cursor-pointer border-l border-input px-3 text-xs font-semibold transition-colors ${
                        tenureUnit === "mo"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Mo
                    </button>
                  </div>
                </div>
              </div>
              <Slider
                value={Math.min(tenureValue, maxTenure)}
                min={0}
                max={maxTenure}
                step={tenureStep}
                onChange={(v) => setTenureValue(Math.max(tenureStep, v))}
              />
              <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
                {preset.yearTicks.map((yrTick) => {
                  const display = tenureUnit === "yr" ? yrTick : yrTick * 12;
                  return (
                    <button
                      key={yrTick}
                      type="button"
                      onClick={() => {
                        if (display > 0) setTenureValue(display);
                      }}
                      className="cursor-pointer hover:text-foreground"
                    >
                      {display}
                    </button>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Right: Results Summary + Break-up Pie Chart */}
        <Card className="flex flex-col gap-0 overflow-hidden py-0 lg:col-span-5 shadow-xs">
          <CardHeader className="border-b bg-muted/20 px-6 py-4">
            <CardTitle className="text-base font-semibold">Break-up of Total Payment</CardTitle>
            <CardDescription className="text-xs">
              Principal vs cumulative interest over {totalMonths} monthly EMIs
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-1 flex-col justify-between gap-4 p-6">
            {/* Key numeric readouts */}
            <div className="divide-y rounded-lg border bg-muted/15 text-center">
              <div className="px-4 py-3.5">
                <p className="text-xs font-medium text-muted-foreground">Loan EMI</p>
                <p className="mt-0.5 font-mono text-2xl font-bold tracking-tight tabular-nums text-foreground">
                  {formatINR(Math.round(result.emi))}
                </p>
              </div>
              <div className="grid grid-cols-2 divide-x">
                <div className="px-3 py-3">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Total Interest Payable
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-[#c87c24]">
                    {formatINR(Math.round(result.totalInterest))}
                  </p>
                </div>
                <div className="px-3 py-3">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Total Payment (P + I)
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-foreground">
                    {formatINR(Math.round(result.totalPayment))}
                  </p>
                </div>
              </div>
            </div>

            {/* Pie Chart */}
            <ChartContainer
              config={pieChartConfig}
              className="mx-auto aspect-square max-h-[220px] w-full [&_.recharts-text]:fill-white"
            >
              <PieChart>
                <ChartTooltip
                  cursor={false}
                  content={
                    <ChartTooltipContent
                      nameKey="name"
                      hideLabel
                      formatter={(value, _name, item) => {
                        const row = item.payload as
                          | { label: string; pct: number; fill: string }
                          | undefined;
                        const num = typeof value === "number" ? value : Number(value ?? 0);
                        return (
                          <div className="flex min-w-[180px] flex-col gap-1">
                            <div className="flex items-center justify-between gap-4">
                              <span className="flex items-center gap-1.5 font-medium text-foreground">
                                <span
                                  className="inline-block size-2.5 rounded-[2px]"
                                  style={{ backgroundColor: row?.fill }}
                                />
                                {row?.label}
                              </span>
                              <span className="font-mono font-semibold tabular-nums">
                                {row?.pct.toFixed(1)}%
                              </span>
                            </div>
                            <span className="font-mono text-[11px] text-muted-foreground">
                              {formatINR(num)}
                            </span>
                          </div>
                        );
                      }}
                    />
                  }
                />
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  outerRadius="85%"
                  strokeWidth={2}
                  stroke="var(--card)"
                >
                  <LabelList
                    dataKey="pct"
                    className="fill-white font-semibold"
                    stroke="none"
                    fontSize={12}
                    formatter={(val) => {
                      const pct = typeof val === "number" ? val : Number(val ?? 0);
                      return pct >= 5 ? `${pct.toFixed(1)}%` : "";
                    }}
                  />
                </Pie>
                <ChartLegend content={<ChartLegendContent nameKey="name" />} />
              </PieChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

      {/* Start Date + Year-wise Bar/Line Chart */}
      <Card className="overflow-hidden py-0 shadow-xs">
        <CardHeader className="flex flex-col gap-3 border-b bg-muted/20 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base font-semibold">
              Payment Schedule &amp; Balance Curve
            </CardTitle>
            <CardDescription className="text-xs">
              Yearly principal &amp; interest breakdown overlaid with remaining loan balance
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-muted-foreground">Start:</span>
              <select
                aria-label="Start month"
                className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                value={startMonth}
                onChange={(e) => setStartMonth(Number(e.target.value))}
              >
                {MONTH_NAMES.map((m, idx) => (
                  <option key={m} value={idx}>
                    {m}
                  </option>
                ))}
              </select>
              <Input
                aria-label="Start year"
                type="number"
                min={2000}
                max={2100}
                className="h-8 w-20 font-mono text-xs"
                value={startYear}
                onChange={(e) => setStartYear(Number(e.target.value) || now.getFullYear())}
              />
            </div>
            <div className="inline-flex h-8 overflow-hidden rounded-md border border-input">
              <button
                type="button"
                onClick={() => setScheduleMode("calendar")}
                className={`cursor-pointer px-2.5 text-xs font-medium transition-colors ${
                  scheduleMode === "calendar"
                    ? "bg-primary text-primary-foreground"
                    : "bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                Calendar Yr
              </button>
              <button
                type="button"
                onClick={() => setScheduleMode("financial")}
                className={`cursor-pointer border-l border-input px-2.5 text-xs font-medium transition-colors ${
                  scheduleMode === "financial"
                    ? "bg-primary text-primary-foreground"
                    : "bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                Financial Yr
              </button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-6">
          <ChartContainer config={barChartConfig} className="h-[320px] w-full">
            <ComposedChart data={barData} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="year"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                fontSize={11}
              />
              <YAxis
                yAxisId="left"
                tickFormatter={formatAxisCompact}
                tickLine={false}
                axisLine={false}
                width={58}
                fontSize={11}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                tickFormatter={formatAxisCompact}
                tickLine={false}
                axisLine={false}
                width={58}
                fontSize={11}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(value, name) => {
                      const num = typeof value === "number" ? value : Number(value ?? 0);
                      const label =
                        name === "principal"
                          ? "Principal"
                          : name === "interest"
                            ? "Interest"
                            : "Balance";
                      const color =
                        name === "principal"
                          ? "#5f8f4e"
                          : name === "interest"
                            ? "#c87c24"
                            : "#a63d34";
                      return (
                        <div className="flex w-full min-w-[160px] items-center justify-between gap-4">
                          <span className="flex items-center gap-1.5 text-muted-foreground">
                            <span
                              className="inline-block size-2 rounded-[2px]"
                              style={{ backgroundColor: color }}
                            />
                            {label}
                          </span>
                          <span className="font-mono font-semibold tabular-nums text-foreground">
                            {formatINR(num)}
                          </span>
                        </div>
                      );
                    }}
                  />
                }
              />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar
                yAxisId="left"
                dataKey="principal"
                stackId="payment"
                fill="var(--color-principal)"
                radius={[0, 0, 2, 2]}
                maxBarSize={36}
              />
              <Bar
                yAxisId="left"
                dataKey="interest"
                stackId="payment"
                fill="var(--color-interest)"
                radius={[3, 3, 0, 0]}
                maxBarSize={36}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="balance"
                stroke="var(--color-balance)"
                strokeWidth={2.5}
                dot={{ r: 3, fill: "var(--color-balance)" }}
                activeDot={{ r: 5 }}
              />
            </ComposedChart>
          </ChartContainer>
        </CardContent>
      </Card>

      {/* Expandable Year-by-Year → Month-by-Month Amortization Schedule */}
      <Card className="overflow-hidden py-0 shadow-xs">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b bg-muted/20 px-6 py-4">
          <div>
            <CardTitle className="text-base font-semibold">Amortization Schedule</CardTitle>
            <CardDescription className="text-xs">
              Click any year row to expand its month-by-month repayment schedule
            </CardDescription>
          </div>
          <div className="flex items-center gap-2 no-print">
            <Button type="button" variant="outline" size="sm" onClick={expandAll}>
              {expandedYears.size === result.years.length && result.years.length > 0
                ? "Collapse All"
                : "Expand All"}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={handleDownloadCsv}>
              <Download className="size-3.5" />
              CSV
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/35">
                  <TableHead className="pl-6">Year</TableHead>
                  <TableHead className="text-right">Principal (A)</TableHead>
                  <TableHead className="text-right">Interest (B)</TableHead>
                  <TableHead className="text-right">Total Payment (A + B)</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                  <TableHead className="pr-6 text-right">Loan Paid To Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="font-mono text-xs tabular-nums">
                {result.years.map((yr) => {
                  const isOpen = expandedYears.has(yr.key);
                  return (
                    <React.Fragment key={yr.key}>
                      <TableRow
                        onClick={() => toggleYear(yr.key)}
                        className="cursor-pointer font-semibold transition-colors hover:bg-muted/50"
                      >
                        <TableCell className="pl-6 font-sans">
                          <span className="inline-flex items-center gap-2">
                            {isOpen ? (
                              <ChevronDown className="size-3.5 text-muted-foreground" />
                            ) : (
                              <ChevronRight className="size-3.5 text-muted-foreground" />
                            )}
                            {yr.label}
                          </span>
                        </TableCell>
                        <TableCell className="text-right text-[#49753c] dark:text-[#86be73]">
                          {formatINR(Math.round(yr.principal))}
                        </TableCell>
                        <TableCell className="text-right text-[#b06d1f] dark:text-[#e6a455]">
                          {formatINR(Math.round(yr.interest))}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatINR(Math.round(yr.totalPayment))}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatINR(Math.round(yr.balance))}
                        </TableCell>
                        <TableCell className="pr-6 text-right">
                          {yr.paidToDatePct.toFixed(2)}%
                        </TableCell>
                      </TableRow>
                      {isOpen &&
                        yr.months.map((m) => (
                          <TableRow
                            key={`${yr.key}-${m.monthIndex}`}
                            className="bg-muted/20 text-[11px] font-normal text-muted-foreground"
                          >
                            <TableCell className="pl-12 font-sans text-foreground">
                              {m.label} {m.year}
                            </TableCell>
                            <TableCell className="text-right">
                              {formatINR(Math.round(m.principal))}
                            </TableCell>
                            <TableCell className="text-right">
                              {formatINR(Math.round(m.interest))}
                            </TableCell>
                            <TableCell className="text-right">
                              {formatINR(Math.round(m.totalPayment))}
                            </TableCell>
                            <TableCell className="text-right">
                              {formatINR(Math.round(m.balance))}
                            </TableCell>
                            <TableCell className="pr-6 text-right">
                              {m.paidToDatePct.toFixed(2)}%
                            </TableCell>
                          </TableRow>
                        ))}
                    </React.Fragment>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
