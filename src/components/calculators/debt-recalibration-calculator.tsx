"use client";

import * as React from "react";
import { ArrowDownRight, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { api, type DebtResponse } from "@/lib/api";
import { formatINR, formatPct } from "@/lib/finance-math";

export function DebtRecalibrationCalculator() {
  const [data, setData] = React.useState<DebtResponse | null>(null);
  const [surplusCash, setSurplusCash] = React.useState(2000000);
  const [taxBracket, setTaxBracket] = React.useState(30);
  const [addOpen, setAddOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    name: "",
    lender: "HDFC Bank",
    loan_type: "Auto Loan",
    outstanding_principal: 800000,
    nominal_rate_pct: 10.0,
    monthly_emi: 22000,
    remaining_months: 42,
    tax_deductible: false,
  });

  const loadInitial = React.useCallback(async () => {
    try {
      const res = await api.listLiabilities();
      setData(res);
      setSurplusCash(res.default_surplus_cash ?? res.surplus_cash);
      setTaxBracket(res.tax_bracket_pct);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load liabilities");
    }
  }, []);

  React.useEffect(() => {
    void loadInitial();
  }, [loadInitial]);

  const simulate = React.useCallback(async (cash: number, tax: number) => {
    try {
      const res = await api.simulateDebtWaterfall({
        surplus_cash: cash,
        tax_bracket_pct: tax,
      });
      setData(res);
    } catch {
      // ignore rapid slider errors
    }
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createLiability(form);
      toast.success("Liability added to recalibration waterfall");
      setAddOpen(false);
      void loadInitial();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add liability");
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.deleteLiability(id);
      toast.success("Liability removed");
      void loadInitial();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Module 4 · After-Tax Cost Comparison
          </p>
          <h2 className="text-xl font-bold tracking-tight">Debt &amp; Liability Recalibration</h2>
          <p className="text-sm text-muted-foreground">
            Ranks every loan by effective after-tax rate rₑff = r × (1 − Tax Bracket) to deploy
            surplus liquidity optimally.
          </p>
        </div>
        <Button type="button" onClick={() => setAddOpen(true)}>
          <Plus className="size-4" />
          Add Liability
        </Button>
      </div>

      {/* DebtPrepaymentSimulator */}
      <Card data-blueprint="<DebtPrepaymentSimulator/>" className="border-2 border-primary/25">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Surplus Liquidity Prepayment Simulator</CardTitle>
          <CardDescription>
            Drag the slider to simulate how surplus cash cascades from highest after-tax cost debt
            downward while retaining low-cost deductible home loans.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <Label>Available Surplus Cash</Label>
                <span className="font-mono text-sm font-bold text-primary">
                  {formatINR(surplusCash, true)}
                </span>
              </div>
              <Slider
                value={surplusCash}
                min={0}
                max={6000000}
                step={50000}
                onChange={(v) => {
                  setSurplusCash(v);
                  void simulate(v, taxBracket);
                }}
              />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <Label>Effective Marginal Tax Slab</Label>
                <span className="font-mono text-sm font-bold">{taxBracket}%</span>
              </div>
              <Slider
                value={taxBracket}
                min={0}
                max={42}
                step={1}
                onChange={(v) => {
                  setTaxBracket(v);
                  void simulate(surplusCash, v);
                }}
              />
            </div>
          </div>

          {data && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 font-mono tabular-nums">
              <div className="rounded-lg border bg-background p-3">
                <p className="font-sans text-[11px] text-muted-foreground">Allocated to Debt</p>
                <p className="text-xl font-bold">{formatINR(data.allocated_to_debt, true)}</p>
              </div>
              <div className="rounded-lg border bg-background p-3">
                <p className="font-sans text-[11px] text-muted-foreground">Left for Equity</p>
                <p className="text-xl font-bold text-emerald-700">
                  {formatINR(data.remaining_for_equity, true)}
                </p>
              </div>
              <div className="rounded-lg border bg-background p-3">
                <p className="font-sans text-[11px] text-muted-foreground">Annual Interest Saved</p>
                <p className="text-xl font-bold text-[#c35b3f]">
                  {formatINR(data.total_annual_interest_saved, true)}/yr
                </p>
              </div>
              <div className="rounded-lg border bg-background p-3">
                <p className="font-sans text-[11px] text-muted-foreground">Monthly EMI Freed</p>
                <p className="text-xl font-bold text-emerald-700">
                  {formatINR(data.monthly_emi_freed)}/mo
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Prioritized Prepayment Waterfall Cards */}
      <div className="space-y-3">
        {data?.waterfall.map((item, idx) => (
          <Card
            key={item.id}
            className={`py-4 border-l-4 ${
              item.recommendation === "Close Immediately"
                ? "border-l-[#c35b3f]"
                : item.recommendation === "Retain & Invest Surplus"
                  ? "border-l-emerald-700"
                  : "border-l-[#ca9b4b]"
            }`}
          >
            <CardContent className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex size-5 items-center justify-center rounded-full bg-secondary font-mono text-[11px] font-bold">
                    #{idx + 1}
                  </span>
                  <h3 className="text-base font-bold">{item.name}</h3>
                  <Badge variant="outline" className="text-[10px]">
                    {item.loan_type} · {item.lender}
                  </Badge>
                  {item.tax_deductible && (
                    <Badge variant="secondary" className="text-[10px]">Tax-Deductible</Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">{item.notes}</p>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 font-mono text-xs tabular-nums items-center">
                <div>
                  <span className="font-sans text-[10px] text-muted-foreground">Nominal → After-Tax</span>
                  <p className="font-bold">
                    {formatPct(item.nominal_rate_pct)} →{" "}
                    <span className="text-primary">{formatPct(item.effective_after_tax_rate_pct)}</span>
                  </p>
                </div>
                <div>
                  <span className="font-sans text-[10px] text-muted-foreground">Balance</span>
                  <p className="font-bold">{formatINR(item.outstanding_principal, true)}</p>
                  <p className="text-[10px] text-muted-foreground">EMI {formatINR(item.monthly_emi)}</p>
                </div>
                <div>
                  <span className="font-sans text-[10px] text-muted-foreground">Prepay Action</span>
                  <p className="font-bold text-[#c35b3f] flex items-center gap-1">
                    {item.recommended_prepayment > 0 && <ArrowDownRight className="size-3.5" />}
                    {formatINR(item.recommended_prepayment, true)}
                  </p>
                  <p className="text-[10px] text-emerald-700">
                    Saves {formatINR(item.annual_after_tax_interest_saved, true)}/yr
                  </p>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <Badge
                    variant={
                      item.recommendation === "Close Immediately"
                        ? "destructive"
                        : item.recommendation === "Retain & Invest Surplus"
                          ? "default"
                          : "secondary"
                    }
                    className="text-[10px] font-sans whitespace-nowrap"
                  >
                    {item.recommendation}
                  </Badge>
                  <Button type="button" size="icon" variant="ghost" onClick={() => handleDelete(item.id)}>
                    <Trash2 className="size-3.5 text-muted-foreground" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Sheet open={addOpen} onOpenChange={setAddOpen}>
        <SheetContent side="right" className="w-full overflow-y-auto p-6 gap-0 sm:max-w-lg">
          <SheetHeader className="p-0 pb-4 pr-6">
            <SheetTitle>Add Liability</SheetTitle>
          </SheetHeader>
        <form onSubmit={handleAdd} className="space-y-3">
          <div className="space-y-1">
            <Label>Loan Name</Label>
            <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Type</Label>
              <select
                className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
                value={form.loan_type}
                onChange={(e) => {
                  const loanType = e.target.value;
                  setForm({
                    ...form,
                    loan_type: loanType,
                    tax_deductible: loanType === "Home Loan" || loanType === "Commercial Mortgage",
                  });
                }}
              >
                <option>Auto Loan</option>
                <option>Personal Loan</option>
                <option>Home Loan</option>
                <option>Commercial Mortgage</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label>Lender</Label>
              <Input value={form.lender} onChange={(e) => setForm({ ...form, lender: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label>Principal (₹)</Label>
              <Input type="number" className="font-mono" value={form.outstanding_principal} onChange={(e) => setForm({ ...form, outstanding_principal: Number(e.target.value) })} />
            </div>
            <div className="space-y-1">
              <Label>Rate (%)</Label>
              <Input type="number" step="0.1" className="font-mono" value={form.nominal_rate_pct} onChange={(e) => setForm({ ...form, nominal_rate_pct: Number(e.target.value) })} />
            </div>
            <div className="space-y-1">
              <Label>EMI (₹)</Label>
              <Input type="number" className="font-mono" value={form.monthly_emi} onChange={(e) => setForm({ ...form, monthly_emi: Number(e.target.value) })} />
            </div>
          </div>
          <SheetFooter className="mt-6 flex-row justify-end gap-2 p-0">
            <Button type="button" variant="ghost" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit">Add Liability</Button>
          </SheetFooter>
        </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
