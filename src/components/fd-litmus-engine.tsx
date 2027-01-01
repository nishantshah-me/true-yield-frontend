"use client";

import * as React from "react";
import {
  AlertTriangle,
  BookmarkPlus,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Landmark,
  Percent,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api, type FDPreset } from "@/lib/api";
import {
  evaluateFDLitmusLoan,
  evaluateFDLitmusPolicy,
  formatINR,
  formatPct,
  type FDLitmusResult,
  type FDLoanInput,
  type FDPolicyInput,
} from "@/lib/finance-math";

const DEFAULT_PRESETS: FDPreset[] = [
  {
    id: "lic-endowment",
    label: "LIC Endowment (20 Yr)",
    tag: "Insurance Pitch",
    payload: {
      mode: "policy",
      product_name: "Traditional LIC Endowment (₹1L/yr × 20 Yrs)",
      outflow_amount: 100000,
      outflow_frequency: "annual",
      payment_term_years: 20,
      total_tenure_years: 20,
      interim_cashback_amount: 0,
      final_maturity_amount: 3600000,
      fd_rate_pct: 7.0,
      apply_tax_slab: false,
      tax_slab_pct: 30.0,
    },
  },
  {
    id: "guaranteed-income",
    label: "Guaranteed Income Plan",
    tag: "Bank RM Pitch",
    payload: {
      mode: "policy",
      product_name: "Guaranteed Income Plan (10 Pay / 20 Term)",
      outflow_amount: 250000,
      outflow_frequency: "annual",
      payment_term_years: 10,
      total_tenure_years: 20,
      interim_cashback_amount: 180000,
      interim_cashback_start_year: 11,
      final_maturity_amount: 3200000,
      fd_rate_pct: 7.0,
      apply_tax_slab: false,
      tax_slab_pct: 30.0,
    },
  },
  {
    id: "ulip-wealth",
    label: "Bank ULIP (10 Yr Monthly)",
    tag: "ULIP Pitch",
    payload: {
      mode: "policy",
      product_name: "Private Wealth ULIP (₹20k/mo × 10 Yrs)",
      outflow_amount: 20000,
      outflow_frequency: "monthly",
      payment_term_years: 10,
      total_tenure_years: 15,
      interim_cashback_amount: 0,
      final_maturity_amount: 4950000,
      fd_rate_pct: 7.0,
      apply_tax_slab: false,
      tax_slab_pct: 30.0,
    },
  },
  {
    id: "auto-loan-audit",
    label: "Auto Loan EMI Audit",
    tag: "Loan Mode",
    payload: {
      mode: "loan",
      product_name: "5-Year Consumer Auto Loan + 1.5% Fee",
      loan_principal: 1500000,
      monthly_emi: 31870,
      tenure_months: 60,
      processing_fee: 22500,
      fd_rate_pct: 7.0,
      apply_tax_slab: false,
      tax_slab_pct: 30.0,
    },
  },
];

interface FDLitmusEngineProps {
  portalMode?: boolean;
  onFindingSaved?: () => void;
}

export function FDLitmusEngine({ portalMode = false, onFindingSaved }: FDLitmusEngineProps) {
  const [presets, setPresets] = React.useState<FDPreset[]>(DEFAULT_PRESETS);
  const [activePresetId, setActivePresetId] = React.useState<string>("lic-endowment");
  const [mode, setMode] = React.useState<"policy" | "loan">("policy");

  // Policy inputs
  const [productName, setProductName] = React.useState(
    "Traditional LIC Endowment (₹1L/yr × 20 Yrs)"
  );
  const [outflowAmount, setOutflowAmount] = React.useState(100000);
  const [outflowFrequency, setOutflowFrequency] = React.useState<"annual" | "monthly">("annual");
  const [paymentTerm, setPaymentTerm] = React.useState(20);
  const [totalTenure, setTotalTenure] = React.useState(20);
  const [interimCashback, setInterimCashback] = React.useState(0);
  const [interimStartYear, setInterimStartYear] = React.useState(11);
  const [finalMaturity, setFinalMaturity] = React.useState(3600000);

  // Loan inputs
  const [loanPrincipal, setLoanPrincipal] = React.useState(1500000);
  const [monthlyEmi, setMonthlyEmi] = React.useState(31870);
  const [tenureMonths, setTenureMonths] = React.useState(60);
  const [processingFee, setProcessingFee] = React.useState(22500);

  // Benchmark controls
  const [fdRate, setFdRate] = React.useState(7.0);
  const [applyTaxSlab, setApplyTaxSlab] = React.useState(false);
  const [taxSlab, setTaxSlab] = React.useState(30.0);

  const [showSchedule, setShowSchedule] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [advisorNote, setAdvisorNote] = React.useState("");
  const [serverResult, setServerResult] = React.useState<FDLitmusResult | null>(null);
  const [verifying, setVerifying] = React.useState(false);

  React.useEffect(() => {
    api
      .getFDPresets()
      .then((res) => {
        if (res.presets?.length) setPresets(res.presets);
      })
      .catch(() => {
        // Fallback to local presets gracefully
      });
  }, []);

  const currentPayload: FDPolicyInput | FDLoanInput = React.useMemo(() => {
    if (mode === "loan") {
      return {
        mode: "loan",
        product_name: productName || "Loan Audit",
        loan_principal: Math.max(1000, loanPrincipal),
        monthly_emi: Math.max(1, monthlyEmi),
        tenure_months: Math.max(1, tenureMonths),
        processing_fee: Math.max(0, processingFee),
        fd_rate_pct: fdRate,
        apply_tax_slab: applyTaxSlab,
        tax_slab_pct: taxSlab,
      };
    }
    const safeTenure = Math.max(paymentTerm, totalTenure);
    return {
      mode: "policy",
      product_name: productName || "Investment Pitch",
      outflow_amount: Math.max(100, outflowAmount),
      outflow_frequency: outflowFrequency,
      payment_term_years: Math.max(1, paymentTerm),
      total_tenure_years: Math.max(1, safeTenure),
      interim_cashback_amount: Math.max(0, interimCashback),
      interim_cashback_start_year: interimStartYear,
      final_maturity_amount: Math.max(0, finalMaturity),
      fd_rate_pct: fdRate,
      apply_tax_slab: applyTaxSlab,
      tax_slab_pct: taxSlab,
    };
  }, [
    mode,
    productName,
    outflowAmount,
    outflowFrequency,
    paymentTerm,
    totalTenure,
    interimCashback,
    interimStartYear,
    finalMaturity,
    loanPrincipal,
    monthlyEmi,
    tenureMonths,
    processingFee,
    fdRate,
    applyTaxSlab,
    taxSlab,
  ]);

  // Deterministic live client-side calculation (zero latency)
  const localResult = React.useMemo(() => {
    return currentPayload.mode === "loan"
      ? evaluateFDLitmusLoan(currentPayload)
      : evaluateFDLitmusPolicy(currentPayload);
  }, [currentPayload]);

  const result = serverResult ?? localResult;

  // Reset server result whenever inputs change so display is always live & accurate
  React.useEffect(() => {
    setServerResult(null);
  }, [currentPayload]);

  const applyPreset = (preset: FDPreset) => {
    setActivePresetId(preset.id);
    const p = preset.payload;
    setMode(p.mode);
    setProductName(p.product_name);
    setFdRate(p.fd_rate_pct);
    setApplyTaxSlab(p.apply_tax_slab);
    setTaxSlab(p.tax_slab_pct);
    if (p.mode === "loan") {
      setLoanPrincipal(p.loan_principal);
      setMonthlyEmi(p.monthly_emi);
      setTenureMonths(p.tenure_months);
      setProcessingFee(p.processing_fee);
    } else {
      setOutflowAmount(p.outflow_amount);
      setOutflowFrequency(p.outflow_frequency);
      setPaymentTerm(p.payment_term_years);
      setTotalTenure(p.total_tenure_years);
      setInterimCashback(p.interim_cashback_amount);
      setInterimStartYear(p.interim_cashback_start_year ?? p.payment_term_years + 1);
      setFinalMaturity(p.final_maturity_amount);
    }
  };

  const handleServerVerify = async () => {
    setVerifying(true);
    try {
      const res = await api.evaluateFD(currentPayload);
      setServerResult(res);
      toast.success("Verified against TrueYield OS FastAPI Newton-Raphson engine");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Backend verification unavailable");
    } finally {
      setVerifying(false);
    }
  };

  const handleSaveToClientReport = async () => {
    setSaving(true);
    try {
      await api.saveFinding({
        mode: currentPayload.mode,
        product_name: currentPayload.product_name,
        inputs_json: currentPayload as unknown as Record<string, unknown>,
        advisor_note: advisorNote,
        include_in_report: true,
      });
      toast.success("Included finding in active Client Advisory Report");
      setAdvisorNote("");
      onFindingSaved?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save finding");
    } finally {
      setSaving(false);
    }
  };

  // SVG bar chart geometry comparing product XIRR vs FD rate
  const maxRate = Math.max(10, result.product_xirr_pct, result.effective_fd_rate_pct) * 1.15;
  const prodPctWidth = Math.max(4, Math.min(100, (result.product_xirr_pct / maxRate) * 100));
  const fdPctWidth = Math.max(4, Math.min(100, (result.effective_fd_rate_pct / maxRate) * 100));

  return (
    <div className="space-y-5">
      {/* PresetScenarioBar */}
      <div
        data-blueprint="<PresetScenarioBar/>"
        className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-3 shadow-xs"
      >
        <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <Sparkles className="size-3.5 text-[#ca9b4b]" />
          Sample Pitches:
        </span>
        {presets.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => applyPreset(preset)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
              activePresetId === preset.id
                ? "border-primary bg-primary text-primary-foreground shadow-xs"
                : "border-border bg-background text-foreground hover:bg-accent"
            }`}
          >
            {preset.label}
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] ${
                activePresetId === preset.id
                  ? "bg-white/20 text-white"
                  : "bg-secondary text-muted-foreground"
              }`}
            >
              {preset.tag}
            </span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* FDTestInputForm */}
        <Card data-blueprint="<FDTestInputForm/>" className="lg:col-span-5">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Calculator className="size-4 text-primary" />
                Universal Pitch Inputs
              </CardTitle>
              <div className="inline-flex rounded-md border bg-muted p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setMode("policy")}
                  className={`cursor-pointer rounded px-2.5 py-1 font-medium transition-colors ${
                    mode === "policy"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Policy / Pitch
                </button>
                <button
                  type="button"
                  onClick={() => setMode("loan")}
                  className={`cursor-pointer rounded px-2.5 py-1 font-medium transition-colors ${
                    mode === "loan"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Loan / EMI
                </button>
              </div>
            </div>
            <CardDescription>
              {mode === "policy"
                ? "Test endowment plans, ULIPs, guaranteed-income policies, or bonds."
                : "Audit true effective APR/XIRR of any consumer or home loan including fees."}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="fd-prod-name">Product / Policy Name</Label>
              <Input
                id="fd-prod-name"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
              />
            </div>

            {mode === "policy" ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="fd-outflow">
                      {outflowFrequency === "annual" ? "Annual" : "Monthly"} Outflow (₹)
                    </Label>
                    <Input
                      id="fd-outflow"
                      type="number"
                      className="font-mono tabular-nums"
                      value={outflowAmount}
                      onChange={(e) => setOutflowAmount(Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="fd-freq">Frequency</Label>
                    <select
                      id="fd-freq"
                      value={outflowFrequency}
                      onChange={(e) =>
                        setOutflowFrequency(e.target.value as "annual" | "monthly")
                      }
                      className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
                    >
                      <option value="annual">Annual</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="fd-pay-term">Payment Term (Yrs)</Label>
                    <Input
                      id="fd-pay-term"
                      type="number"
                      min={1}
                      max={40}
                      className="font-mono tabular-nums"
                      value={paymentTerm}
                      onChange={(e) => {
                        const v = Math.max(1, Number(e.target.value));
                        setPaymentTerm(v);
                        if (totalTenure < v) setTotalTenure(v);
                      }}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="fd-tenure">Lock-in / Tenure (Yrs)</Label>
                    <Input
                      id="fd-tenure"
                      type="number"
                      min={paymentTerm}
                      max={60}
                      className="font-mono tabular-nums"
                      value={totalTenure}
                      onChange={(e) => setTotalTenure(Math.max(paymentTerm, Number(e.target.value)))}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="fd-cashback">Interim Cash-Back / Yr (₹)</Label>
                    <Input
                      id="fd-cashback"
                      type="number"
                      min={0}
                      className="font-mono tabular-nums"
                      value={interimCashback}
                      onChange={(e) => setInterimCashback(Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="fd-cb-start">Cash-Back Starts (Yr)</Label>
                    <Input
                      id="fd-cb-start"
                      type="number"
                      min={1}
                      max={totalTenure}
                      disabled={interimCashback <= 0}
                      className="font-mono tabular-nums"
                      value={interimStartYear}
                      onChange={(e) => setInterimStartYear(Number(e.target.value))}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="fd-maturity">Claimed Final Maturity Payout (₹)</Label>
                  <Input
                    id="fd-maturity"
                    type="number"
                    min={0}
                    className="font-mono tabular-nums"
                    value={finalMaturity}
                    onChange={(e) => setFinalMaturity(Number(e.target.value))}
                  />
                </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="loan-principal">Loan Principal (₹)</Label>
                    <Input
                      id="loan-principal"
                      type="number"
                      className="font-mono tabular-nums"
                      value={loanPrincipal}
                      onChange={(e) => setLoanPrincipal(Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="loan-emi">Monthly EMI (₹)</Label>
                    <Input
                      id="loan-emi"
                      type="number"
                      className="font-mono tabular-nums"
                      value={monthlyEmi}
                      onChange={(e) => setMonthlyEmi(Number(e.target.value))}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="loan-months">Tenure (Months)</Label>
                    <Input
                      id="loan-months"
                      type="number"
                      min={1}
                      max={480}
                      className="font-mono tabular-nums"
                      value={tenureMonths}
                      onChange={(e) => setTenureMonths(Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="loan-fee">Upfront Processing Fee (₹)</Label>
                    <Input
                      id="loan-fee"
                      type="number"
                      min={0}
                      className="font-mono tabular-nums"
                      value={processingFee}
                      onChange={(e) => setProcessingFee(Number(e.target.value))}
                    />
                  </div>
                </div>
              </>
            )}

            {/* Bank FD Benchmark */}
            <div className="rounded-lg border bg-secondary/40 p-3 space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <Landmark className="size-3.5 text-primary" />
                  Bank FD Benchmark Simulation
                </span>
                <span className="font-mono text-xs font-semibold tabular-nums text-primary">
                  {result.effective_fd_rate_pct.toFixed(2)}% net p.a.
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="fd-rate">Gross FD Rate (%)</Label>
                  <Input
                    id="fd-rate"
                    type="number"
                    step="0.1"
                    min={0}
                    max={15}
                    className="h-8 font-mono text-xs tabular-nums"
                    value={fdRate}
                    onChange={(e) => setFdRate(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="fd-tax">Tax Slab (%)</Label>
                  <Input
                    id="fd-tax"
                    type="number"
                    step="1"
                    min={0}
                    max={42}
                    disabled={!applyTaxSlab}
                    className="h-8 font-mono text-xs tabular-nums"
                    value={taxSlab}
                    onChange={(e) => setTaxSlab(Number(e.target.value))}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between pt-0.5">
                <Label htmlFor="fd-tax-toggle" className="cursor-pointer text-xs text-muted-foreground">
                  Apply post-tax FD slab (e.g., 7.0% → 4.90% net)
                </Label>
                <Switch
                  id="fd-tax-toggle"
                  checked={applyTaxSlab}
                  onCheckedChange={setApplyTaxSlab}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleServerVerify}
                disabled={verifying}
              >
                <Percent className="size-3.5" />
                {verifying ? "Verifying..." : "Verify via Backend Engine"}
              </Button>
              {serverResult && (
                <Badge variant="outline" className="border-emerald-600/40 text-emerald-700 text-[10px]">
                  API Verified
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>

        {/* FDLitmusVerdictPanel */}
        <Card
          data-blueprint="<FDLitmusVerdictPanel/>"
          className={`lg:col-span-7 border-2 ${
            result.passed ? "border-emerald-700/35" : "border-[#c35b3f]/45"
          }`}
        >
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                  Litmus Test Verdict
                </p>
                <CardTitle className="mt-1 text-xl">{result.product_name}</CardTitle>
              </div>
              <div
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold tracking-wide ${
                  result.passed
                    ? "bg-emerald-700 text-white"
                    : "bg-[#c35b3f] text-white"
                }`}
              >
                {result.passed ? (
                  <CheckCircle2 className="size-4" />
                ) : (
                  <AlertTriangle className="size-4" />
                )}
                {result.verdict}
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            {/* Hero KPI Grid */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border bg-background p-3">
                <p className="text-[11px] font-medium text-muted-foreground">
                  {mode === "loan" ? "True Cost (XIRR)" : "Product XIRR"}
                </p>
                <p
                  className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
                    result.passed ? "text-emerald-700" : "text-[#c35b3f]"
                  }`}
                >
                  {formatPct(result.product_xirr_pct)}
                </p>
              </div>
              <div className="rounded-lg border bg-background p-3">
                <p className="text-[11px] font-medium text-muted-foreground">
                  {applyTaxSlab ? "Post-Tax FD Rate" : "Bank FD Rate"}
                </p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-foreground">
                  {formatPct(result.effective_fd_rate_pct)}
                </p>
              </div>
              <div className="rounded-lg border bg-background p-3">
                <p className="text-[11px] font-medium text-muted-foreground">Spread vs FD</p>
                <p
                  className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
                    result.spread_bps >= 0 ? "text-emerald-700" : "text-[#c35b3f]"
                  }`}
                >
                  {result.spread_bps > 0 ? "+" : ""}
                  {result.spread_bps} bps
                </p>
              </div>
              <div
                className={`rounded-lg border p-3 ${
                  result.wealth_gap_vs_fd >= 0
                    ? "border-emerald-700/25 bg-emerald-50/70 dark:bg-emerald-950/30"
                    : "border-[#c35b3f]/25 bg-[#c35b3f]/8"
                }`}
              >
                <p className="text-[11px] font-medium text-muted-foreground">
                  Wealth {result.wealth_gap_vs_fd >= 0 ? "Gained" : "Lost"} vs FD
                </p>
                <p
                  className={`mt-1 font-mono text-xl font-bold tabular-nums ${
                    result.wealth_gap_vs_fd >= 0 ? "text-emerald-800 dark:text-emerald-400" : "text-[#c35b3f]"
                  }`}
                >
                  {result.wealth_gap_vs_fd >= 0 ? "+" : ""}
                  {formatINR(result.wealth_gap_vs_fd, true)}
                </p>
              </div>
            </div>

            {/* Side-by-side comparison bars */}
            <div className="rounded-xl border bg-background p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                <span>Annualized Rate Comparison (Identical Cash-Flow Dates)</span>
                <span className="font-mono tabular-nums">Newton-Raphson Exact XIRR</span>
              </div>
              <div className="space-y-2.5">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-foreground">
                      {mode === "loan" ? "Effective Loan Cost (incl. fees)" : "Evaluated Product"}
                    </span>
                    <span className="font-mono font-bold tabular-nums">
                      {formatPct(result.product_xirr_pct)}
                    </span>
                  </div>
                  <div className="h-7 w-full overflow-hidden rounded-[10px] bg-[#edf0ee] dark:bg-muted/70">
                    <div
                      className={`h-full rounded-[10px] transition-all duration-300 ${
                        result.passed ? "bg-[#247958]" : "bg-[#c93b3b]"
                      }`}
                      style={{ width: `${prodPctWidth}%` }}
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-foreground">
                      Safe Bank FD ({applyTaxSlab ? `Post-${taxSlab}% Tax` : "Pre-Tax"})
                    </span>
                    <span className="font-mono font-bold tabular-nums">
                      {formatPct(result.effective_fd_rate_pct)}
                    </span>
                  </div>
                  <div className="h-7 w-full overflow-hidden rounded-[10px] bg-[#edf0ee] dark:bg-muted/70">
                    <div
                      className="h-full rounded-[10px] bg-[#8db8a4] transition-all duration-300"
                      style={{ width: `${fdPctWidth}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Plain-English Rupee Summary */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
              <div className="rounded-lg border p-3">
                <span className="text-muted-foreground">Total Cash Outflow</span>
                <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums">
                  {formatINR(result.total_outflow)}
                </p>
              </div>
              <div className="rounded-lg border p-3">
                <span className="text-muted-foreground">
                  {mode === "loan" ? "Net Loan Disbursed" : "Total Cash Inflow"}
                </span>
                <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums">
                  {formatINR(result.total_inflow)}
                </p>
              </div>
              <div className="rounded-lg border p-3">
                <span className="text-muted-foreground">FD-Equivalent Value</span>
                <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums">
                  {formatINR(result.fd_equivalent_value)}
                </p>
              </div>
            </div>

            <p className="rounded-lg bg-secondary/50 px-3.5 py-2.5 text-sm text-foreground leading-relaxed">
              {result.summary}
            </p>

            {/* Portal Save Action */}
            {portalMode && (
              <div className="rounded-lg border border-primary/25 bg-primary/5 p-3.5 space-y-2.5">
                <Label htmlFor="advisor-note-fd">Advisor Commentary (Optional)</Label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    id="advisor-note-fd"
                    placeholder="e.g., Make paid-up; redirect annual premium to Nifty 50 Direct Index"
                    value={advisorNote}
                    onChange={(e) => setAdvisorNote(e.target.value)}
                  />
                  <Button
                    type="button"
                    onClick={handleSaveToClientReport}
                    disabled={saving}
                    className="shrink-0"
                  >
                    <BookmarkPlus className="size-4" />
                    {saving ? "Saving..." : "Include Finding in Client Report"}
                  </Button>
                </div>
              </div>
            )}

            {/* Toggleable Cash-Flow Schedule */}
            <div>
              <button
                type="button"
                onClick={() => setShowSchedule((s) => !s)}
                className="flex w-full cursor-pointer items-center justify-between rounded-lg border bg-card px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-accent"
              >
                <span>Year-by-Year Bank FD vs Product Cash-Flow Schedule ({result.schedule.length} periods)</span>
                {showSchedule ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
              </button>
              {showSchedule && (
                <div className="mt-2 max-h-64 overflow-y-auto rounded-lg border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Year</TableHead>
                        <TableHead className="text-right">Outflow</TableHead>
                        <TableHead className="text-right">Inflow</TableHead>
                        <TableHead className="text-right">Cum. Out</TableHead>
                        <TableHead className="text-right">FD Corpus Gap</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="font-mono text-xs tabular-nums">
                      {result.schedule.map((row) => (
                        <TableRow key={`${row.year}-${row.date}`}>
                          <TableCell>Yr {row.year}</TableCell>
                          <TableCell className="text-right">{formatINR(row.product_outflow)}</TableCell>
                          <TableCell className="text-right">{formatINR(row.product_inflow)}</TableCell>
                          <TableCell className="text-right">{formatINR(row.cumulative_outflow)}</TableCell>
                          <TableCell
                            className={`text-right font-semibold ${
                              row.fd_corpus > 0 ? "text-[#c35b3f]" : "text-emerald-700"
                            }`}
                          >
                            {formatINR(row.fd_corpus)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
