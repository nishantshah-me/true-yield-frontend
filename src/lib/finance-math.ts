/**
 * TrueYield OS Core Quantitative Calculation Engine (lib/finance-math.ts)
 * Mirrors backend/app/core/finance_math.py for instant deterministic client feedback.
 * 1. Exact Irregular Cash-Flow XIRR (Newton-Raphson Solver + bisection fallback)
 * 2. Bank FD Benchmark Compounding (with optional post-30% tax slab toggle)
 * 3. Multi-Horizon Intrinsic Equity Value (T+0, Year 3, Year 5 DCF & Exit P/E)
 * 4. Pre-EMI Construction Drag & Mumbai Real Estate Leveraged vs Unleveraged XIRR
 * 5. Indian Currency & Tabular Numeric Formatters
 */

export interface CashFlowPoint {
  date: Date;
  amount: number; // negative = outflow, positive = inflow
  label?: string;
}

const DAYS_PER_YEAR = 365.25;

export function addMonths(base: Date, months: number): Date {
  const d = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate()));
  const total = d.getUTCMonth() + months;
  const year = d.getUTCFullYear() + Math.floor(total / 12);
  const month = ((total % 12) + 12) % 12;
  const maxDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(base.getUTCDate(), maxDay)));
}

function npv(rate: number, cfs: CashFlowPoint[], t0: Date): number {
  let sum = 0;
  const base = 1 + rate;
  if (base <= 0) return Number.POSITIVE_INFINITY;
  for (const cf of cfs) {
    const years = (cf.date.getTime() - t0.getTime()) / (86400000 * DAYS_PER_YEAR);
    sum += cf.amount / Math.pow(base, years);
  }
  return sum;
}

function dnpv(rate: number, cfs: CashFlowPoint[], t0: Date): number {
  let sum = 0;
  const base = 1 + rate;
  if (base <= 0) return Number.NaN;
  for (const cf of cfs) {
    const years = (cf.date.getTime() - t0.getTime()) / (86400000 * DAYS_PER_YEAR);
    if (years === 0) continue;
    sum -= (years * cf.amount) / Math.pow(base, years + 1);
  }
  return sum;
}

export function calculateXirr(cfs: CashFlowPoint[], guess = 0.08): number | null {
  const filtered = cfs.filter((c) => Math.abs(c.amount) > 1e-9);
  if (filtered.length < 2) return null;
  const hasPos = filtered.some((c) => c.amount > 0);
  const hasNeg = filtered.some((c) => c.amount < 0);
  if (!hasPos || !hasNeg) return null;

  const sorted = [...filtered].sort((a, b) => a.date.getTime() - b.date.getTime());
  const t0 = sorted[0].date;

  let rate = guess;
  for (let i = 0; i < 120; i++) {
    if (rate <= -0.999) rate = -0.5;
    const f = npv(rate, sorted, t0);
    if (!Number.isFinite(f)) break;
    if (Math.abs(f) < 1e-9) return rate;
    const df = dnpv(rate, sorted, t0);
    if (!Number.isFinite(df) || Math.abs(df) < 1e-12) break;
    let next = rate - f / df;
    if (next <= -0.999 || next > 100) {
      next = (rate + Math.max(-0.99, Math.min(10, next))) / 2;
    }
    if (Math.abs(next - rate) < 1e-9) return next;
    rate = next;
  }

  let low = -0.95;
  let high = 5.0;
  let fLow = npv(low, sorted, t0);
  let fHigh = npv(high, sorted, t0);
  for (let i = 0; i < 6 && fLow * fHigh > 0; i++) {
    high *= 2;
    fHigh = npv(high, sorted, t0);
  }
  if (fLow * fHigh > 0) return null;
  for (let i = 0; i < 200; i++) {
    const mid = (low + high) / 2;
    const fMid = npv(mid, sorted, t0);
    if (Math.abs(fMid) < 1e-9 || high - low < 1e-9) return mid;
    if (fLow * fMid <= 0) {
      high = mid;
      fHigh = fMid;
    } else {
      low = mid;
      fLow = fMid;
    }
  }
  return (low + high) / 2;
}

export interface FDScheduleRow {
  year: number;
  date: string;
  product_outflow: number;
  product_inflow: number;
  cumulative_outflow: number;
  cumulative_inflow: number;
  fd_corpus: number;
}

export interface FDLitmusResult {
  mode: "policy" | "loan";
  product_name: string;
  product_xirr_pct: number;
  effective_fd_rate_pct: number;
  nominal_fd_rate_pct: number;
  apply_tax_slab: boolean;
  tax_slab_pct: number;
  passed: boolean;
  verdict: "PASSED FD TEST" | "FAILED FD LITMUS TEST";
  total_outflow: number;
  total_inflow: number;
  net_gain: number;
  fd_equivalent_value: number;
  wealth_gap_vs_fd: number;
  spread_bps: number;
  schedule: FDScheduleRow[];
  summary: string;
}

export interface FDPolicyInput {
  mode: "policy";
  product_name: string;
  outflow_amount: number;
  outflow_frequency: "annual" | "monthly";
  payment_term_years: number;
  total_tenure_years: number;
  interim_cashback_amount: number;
  interim_cashback_start_year?: number | null;
  final_maturity_amount: number;
  fd_rate_pct: number;
  apply_tax_slab: boolean;
  tax_slab_pct: number;
}

export interface FDLoanInput {
  mode: "loan";
  product_name: string;
  loan_principal: number;
  monthly_emi: number;
  tenure_months: number;
  processing_fee: number;
  fd_rate_pct: number;
  apply_tax_slab: boolean;
  tax_slab_pct: number;
}

export function evaluateFDLitmusPolicy(input: FDPolicyInput): FDLitmusResult {
  const t0 = new Date(Date.UTC(2025, 0, 1));
  const effAnnual = input.apply_tax_slab
    ? (input.fd_rate_pct / 100) * (1 - input.tax_slab_pct / 100)
    : input.fd_rate_pct / 100;
  const effMonthly = Math.pow(1 + effAnnual, 1 / 12) - 1;

  const cfs: CashFlowPoint[] = [];
  const schedule: FDScheduleRow[] = [];
  let fdCorpus = 0;
  let totalOut = 0;
  let totalIn = 0;
  const startCb = input.interim_cashback_start_year ?? input.payment_term_years + 1;

  if (input.outflow_frequency === "monthly") {
    const totalM = input.total_tenure_years * 12;
    const payM = input.payment_term_years * 12;
    for (let m = 0; m <= totalM; m++) {
      const dt = addMonths(t0, m);
      if (m > 0) fdCorpus *= 1 + effMonthly;
      const out = m < payM ? input.outflow_amount : 0;
      let inflow = 0;
      if (input.interim_cashback_amount > 0 && m > 0 && m % 12 === 0 && m < totalM) {
        if (m / 12 >= startCb) inflow += input.interim_cashback_amount;
      }
      if (m === totalM) inflow += input.final_maturity_amount;
      if (out > 0) {
        cfs.push({ date: dt, amount: -out });
        fdCorpus += out;
        totalOut += out;
      }
      if (inflow > 0) {
        cfs.push({ date: dt, amount: inflow });
        fdCorpus -= inflow;
        totalIn += inflow;
      }
      if (m % 12 === 0) {
        schedule.push({
          year: m / 12,
          date: dt.toISOString().slice(0, 10),
          product_outflow: m < payM ? input.outflow_amount * 12 : 0,
          product_inflow: inflow,
          cumulative_outflow: totalOut,
          cumulative_inflow: totalIn,
          fd_corpus: Math.round(fdCorpus),
        });
      }
    }
  } else {
    for (let y = 0; y <= input.total_tenure_years; y++) {
      const dt = addMonths(t0, y * 12);
      if (y > 0) fdCorpus *= 1 + effAnnual;
      const out = y < input.payment_term_years ? input.outflow_amount : 0;
      let inflow = 0;
      if (input.interim_cashback_amount > 0 && y > 0 && y < input.total_tenure_years && y >= startCb) {
        inflow += input.interim_cashback_amount;
      }
      if (y === input.total_tenure_years) inflow += input.final_maturity_amount;
      if (out > 0) {
        cfs.push({ date: dt, amount: -out });
        totalOut += out;
      }
      if (inflow > 0) {
        cfs.push({ date: dt, amount: inflow });
        totalIn += inflow;
      }
      fdCorpus = fdCorpus + out - inflow;
      schedule.push({
        year: y,
        date: dt.toISOString().slice(0, 10),
        product_outflow: out,
        product_inflow: inflow,
        cumulative_outflow: totalOut,
        cumulative_inflow: totalIn,
        fd_corpus: Math.round(fdCorpus),
      });
    }
  }

  const xirr = calculateXirr(cfs);
  const xirrPct = xirr !== null ? Number((xirr * 100).toFixed(2)) : 0;
  const effFdPct = Number((effAnnual * 100).toFixed(2));
  const wealthGap = Math.round(-fdCorpus);
  const passed = xirrPct >= effFdPct;

  return {
    mode: "policy",
    product_name: input.product_name,
    product_xirr_pct: xirrPct,
    effective_fd_rate_pct: effFdPct,
    nominal_fd_rate_pct: input.fd_rate_pct,
    apply_tax_slab: input.apply_tax_slab,
    tax_slab_pct: input.tax_slab_pct,
    passed,
    verdict: passed ? "PASSED FD TEST" : "FAILED FD LITMUS TEST",
    total_outflow: Math.round(totalOut),
    total_inflow: Math.round(totalIn),
    net_gain: Math.round(totalIn - totalOut),
    fd_equivalent_value: Math.round(input.final_maturity_amount + fdCorpus),
    wealth_gap_vs_fd: wealthGap,
    spread_bps: Math.round((xirrPct - effFdPct) * 100),
    schedule,
    summary: `${input.product_name} delivers ${xirrPct.toFixed(2)}% XIRR vs ${effFdPct.toFixed(2)}% ${input.apply_tax_slab ? "post-tax " : ""}Bank FD benchmark. ${wealthGap >= 0 ? `Generates ${formatINR(Math.abs(wealthGap))} more wealth than a Bank FD.` : `Destroys ${formatINR(Math.abs(wealthGap))} in opportunity wealth vs a Bank FD.`}`,
  };
}

export function evaluateFDLitmusLoan(input: FDLoanInput): FDLitmusResult {
  const t0 = new Date(Date.UTC(2025, 0, 1));
  const netDisbursed = Math.max(1, input.loan_principal - input.processing_fee);
  const effFdPct = Number(
    (input.apply_tax_slab ? input.fd_rate_pct * (1 - input.tax_slab_pct / 100) : input.fd_rate_pct).toFixed(2)
  );
  const cfs: CashFlowPoint[] = [{ date: t0, amount: netDisbursed }];
  const schedule: FDScheduleRow[] = [];
  let totalPaid = input.processing_fee;

  for (let m = 1; m <= input.tenure_months; m++) {
    const dt = addMonths(t0, m);
    cfs.push({ date: dt, amount: -input.monthly_emi });
    totalPaid += input.monthly_emi;
    if (m % 12 === 0 || m === input.tenure_months) {
      schedule.push({
        year: Number((m / 12).toFixed(1)),
        date: dt.toISOString().slice(0, 10),
        product_outflow: input.monthly_emi * (m % 12 === 0 ? 12 : m % 12),
        product_inflow: 0,
        cumulative_outflow: Math.round(totalPaid),
        cumulative_inflow: Math.round(netDisbursed),
        fd_corpus: Math.round(input.loan_principal * Math.pow(1 + effFdPct / 100, m / 12)),
      });
    }
  }

  const xirr = calculateXirr(cfs, 0.1);
  const effCost = xirr !== null ? Number((xirr * 100).toFixed(2)) : 0;
  const passed = effCost <= effFdPct;
  const fdEq = Math.round(
    input.loan_principal * Math.pow(1 + effFdPct / 100, input.tenure_months / 12)
  );

  return {
    mode: "loan",
    product_name: input.product_name,
    product_xirr_pct: effCost,
    effective_fd_rate_pct: effFdPct,
    nominal_fd_rate_pct: input.fd_rate_pct,
    apply_tax_slab: input.apply_tax_slab,
    tax_slab_pct: input.tax_slab_pct,
    passed,
    verdict: passed ? "PASSED FD TEST" : "FAILED FD LITMUS TEST",
    total_outflow: Math.round(totalPaid),
    total_inflow: Math.round(netDisbursed),
    net_gain: Math.round(input.loan_principal - totalPaid),
    fd_equivalent_value: fdEq,
    wealth_gap_vs_fd: Math.round(fdEq - totalPaid),
    spread_bps: Math.round((effFdPct - effCost) * 100),
    schedule,
    summary: `${input.product_name} carries an effective cost of ${effCost.toFixed(2)}% XIRR (incl. ${formatINR(input.processing_fee)} upfront fee) vs ${effFdPct.toFixed(2)}% FD rate.`,
  };
}

export function formatINR(value: number, compact = false): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (compact) {
    if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
    if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
    if (abs >= 1e3) return `${sign}₹${(abs / 1e3).toFixed(1)} k`;
  }
  return `${sign}₹${Math.round(abs).toLocaleString("en-IN")}`;
}

export function getCurrencySymbol(currency = "INR"): string {
  switch (currency.toUpperCase()) {
    case "USD":
      return "$";
    case "GBP":
      return "£";
    case "EUR":
      return "€";
    default:
      return "₹";
  }
}

export function formatStockPrice(value: number, currency = "INR"): string {
  const sym = getCurrencySymbol(currency);
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  const isIntl = currency.toUpperCase() !== "INR";
  const locale = isIntl ? "en-US" : "en-IN";
  const formatted = abs.toLocaleString(locale, {
    minimumFractionDigits: isIntl ? 2 : abs < 1000 ? 2 : 0,
    maximumFractionDigits: 2,
  });
  return `${sign}${sym}${formatted}`;
}

export function formatStockScale(
  value: number,
  currency = "INR",
  scaleUnit = "Cr"
): string {
  const sym = getCurrencySymbol(currency);
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (scaleUnit === "B") {
    return `${sign}${sym}${abs.toLocaleString("en-US", { maximumFractionDigits: 2 })} B`;
  }
  if (scaleUnit === "M") {
    if (abs >= 1000) {
      return `${sign}${sym}${(abs / 1000).toLocaleString("en-US", { maximumFractionDigits: 2 })} B`;
    }
    return `${sign}${sym}${abs.toLocaleString("en-US", { maximumFractionDigits: 1 })} M`;
  }
  return `${sign}${sym}${Math.round(abs).toLocaleString("en-IN")} Cr`;
}

export function formatPct(value: number, decimals = 2, showSign = false): string {
  const prefix = showSign && value > 0 ? "+" : "";
  return `${prefix}${value.toFixed(decimals)}%`;
}
