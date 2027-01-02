"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  CreditCard,
  Pencil,
  Percent,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { AccountLinkSelect, LinkedAccountBadge } from "@/components/account-link-select";
import { FamilyMemberBadge, FamilyMemberSelect } from "@/components/family-member-select";
import { KpiCard } from "@/components/kpi-card";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api, type DebtResponse, type DebtWaterfallItem } from "@/lib/api";
import { formatINR, formatPct } from "@/lib/finance-math";

export interface LiabilityTypeOption {
  value: string;
  label: string;
  defaultLender: string;
  defaultRatePct: number;
  defaultMonths: number;
  defaultTaxDeductible: boolean;
  placeholder: string;
}

interface LiabilityCategoryLedgerProps {
  eyebrow: string;
  title: string;
  description: string;
  tableTitle: string;
  tableDescription: string;
  addLabel: string;
  emptyTitle: string;
  emptyDescription: string;
  loanTypes: LiabilityTypeOption[];
}

export function LiabilityCategoryLedger({
  eyebrow,
  title,
  description,
  tableTitle,
  tableDescription,
  addLabel,
  emptyTitle,
  emptyDescription,
  loanTypes,
}: LiabilityCategoryLedgerProps) {
  const [data, setData] = React.useState<DebtResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<number | null>(null);
  const [saving, setSaving] = React.useState(false);

  const defaultOpt = loanTypes[0];
  const makeInitialForm = React.useCallback(
    (opt: LiabilityTypeOption) => ({
      name: "",
      lender: opt.defaultLender,
      loan_type: opt.value,
      outstanding_principal: opt.value === "Credit Card" ? 50000 : 500000,
      nominal_rate_pct: opt.defaultRatePct,
      monthly_emi: opt.value === "Credit Card" ? 10000 : 15000,
      remaining_months: opt.defaultMonths,
      tax_deductible: opt.defaultTaxDeductible,
      notes: "",
      account_id: null as number | null,
      family_member_id: null as number | null,
    }),
    []
  );

  const [form, setForm] = React.useState(() => makeInitialForm(defaultOpt));
  const typeValues = React.useMemo(() => loanTypes.map((t) => t.value), [loanTypes]);

  const loadData = React.useCallback(async () => {
    try {
      const res = await api.listLiabilitiesByTypes(typeValues);
      setData(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load liabilities");
    } finally {
      setLoading(false);
    }
  }, [typeValues]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const items: DebtWaterfallItem[] = data?.waterfall ?? [];
  const totalOutstanding = items.reduce((sum, li) => sum + li.outstanding_principal, 0);
  const totalEmi = items.reduce((sum, li) => sum + li.monthly_emi, 0);
  const weightedEffectiveRate =
    totalOutstanding > 0
      ? items.reduce(
          (sum, li) => sum + li.outstanding_principal * li.effective_after_tax_rate_pct,
          0
        ) / totalOutstanding
      : 0;
  const closeNowCount = items.filter((li) => li.recommendation === "Close Immediately").length;
  const hurdlePct = data?.equity_hurdle_pct ?? 14;
  const costVsHurdlePct = weightedEffectiveRate - hurdlePct;

  const openAdd = () => {
    setEditingId(null);
    setForm(makeInitialForm(defaultOpt));
    setDialogOpen(true);
  };

  const openEdit = (item: DebtWaterfallItem) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      lender: item.lender,
      loan_type: item.loan_type,
      outstanding_principal: item.outstanding_principal,
      nominal_rate_pct: item.nominal_rate_pct,
      monthly_emi: item.monthly_emi,
      remaining_months: item.remaining_months,
      tax_deductible: item.tax_deductible,
      notes: item.notes,
      account_id: item.account_id ?? null,
      family_member_id: item.family_member_id ?? null,
    });
    setDialogOpen(true);
  };

  const handleTypeChange = (value: string) => {
    const opt = loanTypes.find((t) => t.value === value);
    if (!opt) return;
    setForm((prev) => ({
      ...prev,
      loan_type: opt.value,
      lender: prev.lender || opt.defaultLender,
      nominal_rate_pct: opt.defaultRatePct,
      remaining_months: opt.defaultMonths,
      tax_deductible: opt.defaultTaxDeductible,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (form.outstanding_principal <= 0) {
      toast.error("Outstanding balance must be greater than zero.");
      return;
    }
    setSaving(true);
    try {
      if (editingId !== null) {
        await api.updateLiability(editingId, {
          outstanding_principal: form.outstanding_principal,
          nominal_rate_pct: form.nominal_rate_pct,
          monthly_emi: form.monthly_emi,
          remaining_months: form.remaining_months,
          tax_deductible: form.tax_deductible,
          notes: form.notes.trim(),
          account_id: form.account_id,
          family_member_id: form.family_member_id,
        });
        toast.success("Liability updated");
      } else {
        await api.createLiability({
          ...form,
          name: form.name.trim(),
          lender: form.lender.trim() || defaultOpt.defaultLender,
          notes: form.notes.trim(),
          account_id: form.account_id,
          family_member_id: form.family_member_id,
        });
        toast.success("Liability added to balance sheet");
      }
      setDialogOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save liability");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.deleteLiability(id);
      toast.success("Liability removed");
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete liability");
    }
  };

  const activeOpt = loanTypes.find((t) => t.value === form.loan_type) ?? defaultOpt;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-44" />
            <Skeleton className="h-7 w-56" />
          </div>
          <Skeleton className="h-9 w-36" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[146px] rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            {eyebrow}
          </p>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/calculator?tab=debt">
              Debt Waterfall
              <ArrowUpRight className="size-3.5" />
            </Link>
          </Button>
          <Button type="button" onClick={openAdd}>
            <Plus className="size-4" />
            {addLabel}
          </Button>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Outstanding Balance"
          icon={<CreditCard />}
          value={formatINR(totalOutstanding, true)}
          badge={{
            text: `${items.length} ${items.length === 1 ? "account" : "accounts"}`,
            tone: "neutral",
          }}
          subtitle="Total remaining principal"
        />

        <KpiCard
          label="Monthly EMI / Due"
          icon={<CalendarClock />}
          value={formatINR(totalEmi, true)}
          subtitle={`${formatINR(totalEmi * 12, true)} annual outflow`}
        />

        <KpiCard
          label="Effective Cost"
          icon={<Percent />}
          value={formatPct(weightedEffectiveRate)}
          badge={
            totalOutstanding > 0
              ? {
                  text: formatPct(Math.abs(costVsHurdlePct), 1),
                  tone: costVsHurdlePct > 0 ? "negative" : "positive",
                  direction: costVsHurdlePct > 0 ? "up" : "down",
                }
              : undefined
          }
          subtitle={`Post-tax at ${data?.tax_bracket_pct ?? 30}% tax slab`}
        />

        <KpiCard
          label="Close Priority"
          icon={<AlertTriangle />}
          value={closeNowCount}
          badge={
            closeNowCount > 0
              ? { text: "Action", tone: "negative" }
              : { text: "Clear", tone: "positive" }
          }
          subtitle={`Flagged above ${hurdlePct}% hurdle`}
        />
      </div>

      {/* Liabilities Ledger */}
      <Card className="shadow-xs">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{tableTitle}</CardTitle>
          <CardDescription>{tableDescription}</CardDescription>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed py-12 text-center">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">{emptyTitle}</p>
                <p className="max-w-md text-xs text-muted-foreground">{emptyDescription}</p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={openAdd}>
                <Plus className="size-3.5" />
                {addLabel}
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Account / Loan</TableHead>
                  <TableHead>Lender / Type</TableHead>
                  <TableHead className="text-right">Outstanding</TableHead>
                  <TableHead className="text-right">Nominal</TableHead>
                  <TableHead className="text-right">Post-Tax</TableHead>
                  <TableHead className="text-right">EMI / Mo</TableHead>
                  <TableHead className="text-right">Tenure Left</TableHead>
                  <TableHead>Signal</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody className="font-mono text-xs tabular-nums">
                {items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-sans">
                      <div className="font-semibold">{item.name}</div>
                      {item.tax_deductible && (
                        <Badge variant="outline" className="mt-0.5 text-[10px]">
                          Tax Deductible
                        </Badge>
                      )}
                      {item.account && <LinkedAccountBadge account={item.account} className="mt-1 ml-1" />}
                      <FamilyMemberBadge member={item.family_member} className="mt-1 ml-1" />
                      {item.notes && (
                        <div className="mt-0.5 max-w-[260px] truncate text-[11px] text-muted-foreground">
                          {item.notes}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-sans">
                      <div className="text-xs font-medium">{item.lender}</div>
                      <div className="text-[11px] text-muted-foreground">{item.loan_type}</div>
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatINR(item.outstanding_principal, true)}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {formatPct(item.nominal_rate_pct)}
                    </TableCell>
                    <TableCell className="text-right font-bold text-[#c35b3f]">
                      {formatPct(item.effective_after_tax_rate_pct)}
                    </TableCell>
                    <TableCell className="text-right">{formatINR(item.monthly_emi)}</TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {item.remaining_months} mo
                    </TableCell>
                    <TableCell className="font-sans">
                      <Badge
                        variant={
                          item.recommendation === "Close Immediately" ? "destructive" : "outline"
                        }
                        className="text-[10px]"
                      >
                        {item.recommendation}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() => openEdit(item)}
                          aria-label={`Edit ${item.name}`}
                        >
                          <Pencil className="size-3.5 text-muted-foreground" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() => handleDelete(item.id)}
                          aria-label={`Delete ${item.name}`}
                        >
                          <Trash2 className="size-3.5 text-muted-foreground" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Add / Edit Sheet */}
      <Sheet open={dialogOpen} onOpenChange={setDialogOpen}>
        <SheetContent side="right" className="w-full overflow-y-auto p-6 gap-0 sm:max-w-lg">
          <SheetHeader className="p-0 pb-4 pr-6">
            <SheetTitle>{editingId !== null ? `Edit ${form.name}` : addLabel}</SheetTitle>
            <SheetDescription>
              Changes automatically update your Balance Sheet, Debt Waterfall, and Net Worth.
            </SheetDescription>
          </SheetHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="liab-name">Name</Label>
            <Input
              id="liab-name"
              required
              disabled={editingId !== null}
              placeholder={activeOpt.placeholder}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="liab-type">Liability Type</Label>
              <select
                id="liab-type"
                disabled={editingId !== null}
                className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm disabled:opacity-60"
                value={form.loan_type}
                onChange={(e) => handleTypeChange(e.target.value)}
              >
                {loanTypes.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="liab-lender">Lender / Issuer</Label>
              <Input
                id="liab-lender"
                disabled={editingId !== null}
                value={form.lender}
                onChange={(e) => setForm({ ...form, lender: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="space-y-1">
              <Label htmlFor="liab-principal">Balance (₹)</Label>
              <Input
                id="liab-principal"
                type="number"
                min={1}
                required
                className="font-mono"
                value={form.outstanding_principal}
                onChange={(e) =>
                  setForm({ ...form, outstanding_principal: Number(e.target.value) })
                }
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="liab-rate">Rate (%)</Label>
              <Input
                id="liab-rate"
                type="number"
                step="0.05"
                min={0}
                max={45}
                className="font-mono"
                value={form.nominal_rate_pct}
                onChange={(e) => setForm({ ...form, nominal_rate_pct: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="liab-emi">EMI / Mo (₹)</Label>
              <Input
                id="liab-emi"
                type="number"
                min={0}
                className="font-mono"
                value={form.monthly_emi}
                onChange={(e) => setForm({ ...form, monthly_emi: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="liab-months">Months Left</Label>
              <Input
                id="liab-months"
                type="number"
                min={1}
                max={480}
                className="font-mono"
                value={form.remaining_months}
                onChange={(e) => setForm({ ...form, remaining_months: Number(e.target.value) })}
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 rounded-md border bg-muted/30 px-3 py-2 text-xs">
            <input
              type="checkbox"
              checked={form.tax_deductible}
              onChange={(e) => setForm({ ...form, tax_deductible: e.target.checked })}
              className="size-3.5 accent-primary"
            />
            <span className="font-medium">Interest is tax-deductible</span>
          </label>

          <AccountLinkSelect
            id="liab-account"
            label="Linked Loan / Bank Account"
            value={form.account_id}
            onChange={(accountId) => setForm({ ...form, account_id: accountId })}
            preferredTypes={
              form.loan_type === "Credit Card"
                ? ["Credit Card", "Saving", "Current"]
                : ["Loan Account", "Saving", "Current"]
            }
          />

          <FamilyMemberSelect
            id="liab-family-member"
            value={form.family_member_id}
            onChange={(memberId) => setForm({ ...form, family_member_id: memberId })}
          />

          <div className="space-y-1">
            <Label htmlFor="liab-notes">Notes (optional)</Label>
            <Input
              id="liab-notes"
              placeholder="Prepayment terms, reset date, or billing cycle notes"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>

          <SheetFooter className="mt-6 flex-row justify-end gap-2 p-0">
            <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : editingId !== null ? "Save Changes" : addLabel}
            </Button>
          </SheetFooter>
        </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
