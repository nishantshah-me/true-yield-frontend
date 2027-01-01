"use client";

import * as React from "react";
import { Building2, RefreshCw, Save } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { api, type MilestoneItem, type RealEstateEvaluation } from "@/lib/api";
import { formatINR, formatPct } from "@/lib/finance-math";

const DEFAULT_MILESTONES: MilestoneItem[] = [
  { name: "Booking", month: 0, pct: 10, funded_by: "self" },
  { name: "Plinth", month: 10, pct: 15, funded_by: "self" },
  { name: "10th Slab", month: 22, pct: 20, funded_by: "loan" },
  { name: "22nd Slab", month: 36, pct: 25, funded_by: "loan" },
  { name: "MEP & Finishing", month: 48, pct: 20, funded_by: "loan" },
  { name: "OC / Possession", month: 60, pct: 10, funded_by: "loan" },
];

export default function RealEstatePage() {
  const [projectId, setProjectId] = React.useState<number | null>(null);
  const [propertyName, setPropertyName] = React.useState("Seaface Residences — 3BHK");
  const [location, setLocation] = React.useState("Worli / Lower Parel, Mumbai");
  const [agreementValue, setAgreementValue] = React.useState(35000000);
  const [stampDutyPct, setStampDutyPct] = React.useState(6.0);
  const [registrationFee, setRegistrationFee] = React.useState(30000);
  const [gstPct, setGstPct] = React.useState(5.0);
  const [loanLtvPct, setLoanLtvPct] = React.useState(75);
  const [loanRatePct, setLoanRatePct] = React.useState(8.75);
  const [constructionMonths, setConstructionMonths] = React.useState(60);
  const [appreciationPct, setAppreciationPct] = React.useState(8.5);
  const [monthlyRent, setMonthlyRent] = React.useState(135000);
  const [milestones, setMilestones] = React.useState<MilestoneItem[]>(DEFAULT_MILESTONES);
  const [evaluation, setEvaluation] = React.useState<RealEstateEvaluation | null>(null);
  const [saving, setSaving] = React.useState(false);

  const runEval = React.useCallback(async (override?: Partial<{ milestones: MilestoneItem[] }>) => {
    try {
      const ev = await api.evaluateRealEstate({
        property_name: propertyName,
        agreement_value: agreementValue,
        stamp_duty_pct: stampDutyPct,
        registration_fee: registrationFee,
        gst_pct: gstPct,
        loan_ltv_pct: loanLtvPct,
        loan_rate_pct: loanRatePct,
        loan_tenure_years: 20,
        construction_months: constructionMonths,
        expected_appreciation_cagr_pct: appreciationPct,
        expected_monthly_rent: monthlyRent,
        milestones: override?.milestones ?? milestones,
      });
      setEvaluation(ev);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Evaluation failed");
    }
  }, [
    propertyName,
    agreementValue,
    stampDutyPct,
    registrationFee,
    gstPct,
    loanLtvPct,
    loanRatePct,
    constructionMonths,
    appreciationPct,
    monthlyRent,
    milestones,
  ]);

  React.useEffect(() => {
    api
      .listProjects()
      .then((projects) => {
        if (projects.length > 0) {
          const p = projects[0];
          setProjectId(p.id);
          setPropertyName(p.property_name);
          setLocation(p.location);
          setAgreementValue(p.agreement_value);
          setStampDutyPct(p.stamp_duty_pct);
          setRegistrationFee(p.registration_fee);
          setGstPct(p.gst_pct);
          setLoanLtvPct(p.loan_ltv_pct);
          setLoanRatePct(p.loan_rate_pct);
          setConstructionMonths(p.construction_months);
          setAppreciationPct(p.expected_appreciation_cagr_pct);
          setMonthlyRent(p.expected_monthly_rent);
          setMilestones(p.milestones);
          setEvaluation(p.evaluation);
        }
      })
      .catch(() => {});
  }, []);

  const updateMilestone = (idx: number, patch: Partial<MilestoneItem>) => {
    setMilestones((prev) => prev.map((m, i) => (i === idx ? { ...m, ...patch } : m)));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const saved = await api.saveRealEstateProject(projectId, {
        property_name: propertyName,
        location,
        agreement_value: agreementValue,
        stamp_duty_pct: stampDutyPct,
        registration_fee: registrationFee,
        gst_pct: gstPct,
        loan_ltv_pct: loanLtvPct,
        loan_rate_pct: loanRatePct,
        loan_tenure_years: 20,
        construction_months: constructionMonths,
        expected_appreciation_cagr_pct: appreciationPct,
        expected_monthly_rent: monthlyRent,
        milestones,
      });
      setProjectId(saved.id);
      setEvaluation(saved.evaluation);
      toast.success("Real estate model saved to client file");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const totalPct = milestones.reduce((acc, m) => acc + Number(m.pct || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Module 2 · Irregular Cash-Flow &amp; Pre-EMI Drag
          </p>
          <h1 className="text-2xl font-bold tracking-tight">Mumbai Real Estate ROI Modeler</h1>
          <p className="text-sm text-muted-foreground">
            Models staggered 60-month construction milestones, Stamp Duty (6%), GST (5%), and
            tranche-by-tranche Pre-EMI interest drag.
          </p>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={() => runEval()}>
            <RefreshCw className="size-4" />
            Recalculate XIRR
          </Button>
          <Button type="button" onClick={handleSave} disabled={saving}>
            <Save className="size-4" />
            {saving ? "Saving..." : "Save Deal"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* PropertyDealParameters */}
        <Card data-blueprint="<PropertyDealParameters/>" className="lg:col-span-5">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Building2 className="size-4 text-primary" />
              Property &amp; Statutory Parameters
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <Label>Property Name</Label>
              <Input value={propertyName} onChange={(e) => setPropertyName(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Agreement Value (₹)</Label>
                <Input
                  type="number"
                  className="font-mono"
                  value={agreementValue}
                  onChange={(e) => setAgreementValue(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1">
                <Label>Location</Label>
                <Input value={location} onChange={(e) => setLocation(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label>Stamp Duty (%)</Label>
                <Input
                  type="number"
                  step="0.5"
                  className="font-mono"
                  value={stampDutyPct}
                  onChange={(e) => setStampDutyPct(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1">
                <Label>GST (%)</Label>
                <Input
                  type="number"
                  step="0.5"
                  className="font-mono"
                  value={gstPct}
                  onChange={(e) => setGstPct(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1">
                <Label>Registration (₹)</Label>
                <Input
                  type="number"
                  className="font-mono"
                  value={registrationFee}
                  onChange={(e) => setRegistrationFee(Number(e.target.value))}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label>Loan LTV (%)</Label>
                <Input
                  type="number"
                  className="font-mono"
                  value={loanLtvPct}
                  onChange={(e) => setLoanLtvPct(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1">
                <Label>Loan Rate (%)</Label>
                <Input
                  type="number"
                  step="0.1"
                  className="font-mono"
                  value={loanRatePct}
                  onChange={(e) => setLoanRatePct(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1">
                <Label>Build (Mos)</Label>
                <Input
                  type="number"
                  className="font-mono"
                  value={constructionMonths}
                  onChange={(e) => setConstructionMonths(Number(e.target.value))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Expected CAGR (%)</Label>
                <Input
                  type="number"
                  step="0.25"
                  className="font-mono"
                  value={appreciationPct}
                  onChange={(e) => setAppreciationPct(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1">
                <Label>Post-OC Monthly Rent (₹)</Label>
                <Input
                  type="number"
                  className="font-mono"
                  value={monthlyRent}
                  onChange={(e) => setMonthlyRent(Number(e.target.value))}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* RealEstateXIRRVerdict */}
        <Card data-blueprint="<RealEstateXIRRVerdict/>" className="lg:col-span-7 border-2 border-primary/25">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">Leveraged vs Unleveraged XIRR at Possession</CardTitle>
                <CardDescription>
                  Includes exact Pre-EMI interest paid on cumulative drawn tranches during construction.
                </CardDescription>
              </div>
              {evaluation && (
                <Badge
                  variant={evaluation.passed_benchmark ? "outline" : "destructive"}
                  className={evaluation.passed_benchmark ? "border-emerald-700/40 text-emerald-700" : ""}
                >
                  {evaluation.passed_benchmark
                    ? `BENCHMARK PASS (${evaluation.benchmark_pct}%)`
                    : `BELOW BENCHMARK (${evaluation.benchmark_pct}%)`}
                </Badge>
              )}
            </div>
          </CardHeader>
          {evaluation && (
            <CardContent className="space-y-4 font-mono tabular-nums">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-lg border bg-background p-3">
                  <p className="font-sans text-[11px] text-muted-foreground">Leveraged XIRR</p>
                  <p className="text-2xl font-bold text-emerald-700">
                    {formatPct(evaluation.leveraged_xirr_pct)}
                  </p>
                </div>
                <div className="rounded-lg border bg-background p-3">
                  <p className="font-sans text-[11px] text-muted-foreground">Unleveraged XIRR</p>
                  <p className="text-2xl font-bold">{formatPct(evaluation.unleveraged_xirr_pct)}</p>
                </div>
                <div className="rounded-lg border bg-[#c35b3f]/8 p-3">
                  <p className="font-sans text-[11px] text-muted-foreground">Pre-EMI Drag</p>
                  <p className="text-xl font-bold text-[#c35b3f]">
                    {formatINR(evaluation.total_pre_emi_drag, true)}
                  </p>
                </div>
                <div className="rounded-lg border bg-background p-3">
                  <p className="font-sans text-[11px] text-muted-foreground">Rental Yield</p>
                  <p className="text-2xl font-bold">{formatPct(evaluation.gross_rental_yield_pct)}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 text-xs">
                <div className="rounded border p-2.5">
                  <span className="font-sans text-muted-foreground">All-In Statutory Cost</span>
                  <p className="font-bold mt-0.5">{formatINR(evaluation.all_in_cost, true)}</p>
                  <p className="text-[10px] text-muted-foreground">
                    Stamp {formatINR(evaluation.stamp_duty_amount, true)} + GST{" "}
                    {formatINR(evaluation.gst_amount, true)}
                  </p>
                </div>
                <div className="rounded border p-2.5">
                  <span className="font-sans text-muted-foreground">Self Cash Out-of-Pocket</span>
                  <p className="font-bold mt-0.5">{formatINR(evaluation.total_self_equity_invested, true)}</p>
                  <p className="text-[10px] text-muted-foreground">
                    Loan Drawn: {formatINR(evaluation.total_loan_drawn, true)}
                  </p>
                </div>
                <div className="rounded border p-2.5">
                  <span className="font-sans text-muted-foreground">Post-OC Monthly EMI</span>
                  <p className="font-bold mt-0.5">{formatINR(evaluation.post_possession_monthly_emi)}</p>
                  <p className="text-[10px] text-muted-foreground">
                    Net Equity Yr5: {formatINR(evaluation.net_equity_at_possession, true)}
                  </p>
                </div>
              </div>
            </CardContent>
          )}
        </Card>
      </div>

      {/* Editable IrregularCashflowScheduleTable */}
      <Card data-blueprint="<IrregularCashflowScheduleTable/>">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">Construction-Linked Milestone Ledger</CardTitle>
              <CardDescription>
                Edit slab percentages, timing, or funding source and click Recalculate XIRR.
              </CardDescription>
            </div>
            <Badge variant={Math.abs(totalPct - 100) < 0.1 ? "outline" : "destructive"} className="font-mono">
              Total Allocation: {totalPct.toFixed(0)}%
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Milestone</TableHead>
                <TableHead>Month</TableHead>
                <TableHead>Slab %</TableHead>
                <TableHead>Funded By</TableHead>
                <TableHead className="text-right">Demand</TableHead>
                <TableHead className="text-right">Cum. Loan</TableHead>
                <TableHead className="text-right">Pre-EMI Drag</TableHead>
                <TableHead className="text-right">Self Outflow</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="font-mono text-xs tabular-nums">
              {milestones.map((m, idx) => {
                const row = evaluation?.schedule[idx];
                return (
                  <TableRow key={idx}>
                    <TableCell className="font-sans font-medium">
                      <Input
                        className="h-7 text-xs w-36"
                        value={m.name}
                        onChange={(e) => updateMilestone(idx, { name: e.target.value })}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        className="h-7 text-xs w-16 font-mono"
                        value={m.month}
                        onChange={(e) => updateMilestone(idx, { month: Number(e.target.value) })}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        className="h-7 text-xs w-16 font-mono"
                        value={m.pct}
                        onChange={(e) => updateMilestone(idx, { pct: Number(e.target.value) })}
                      />
                    </TableCell>
                    <TableCell>
                      <select
                        className="h-7 rounded-md border border-input bg-card px-2 text-xs font-sans"
                        value={m.funded_by}
                        onChange={(e) =>
                          updateMilestone(idx, { funded_by: e.target.value as "self" | "loan" })
                        }
                      >
                        <option value="self">Self</option>
                        <option value="loan">Loan</option>
                      </select>
                    </TableCell>
                    <TableCell className="text-right">{row ? formatINR(row.demand_amount, true) : "—"}</TableCell>
                    <TableCell className="text-right">{row ? formatINR(row.cumulative_loan, true) : "—"}</TableCell>
                    <TableCell className="text-right font-semibold text-[#c35b3f]">
                      {row ? formatINR(row.pre_emi_drag, true) : "—"}
                    </TableCell>
                    <TableCell className="text-right font-bold">
                      {row ? formatINR(row.self_cash_outflow, true) : "—"}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
