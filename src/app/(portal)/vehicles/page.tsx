"use client";

import * as React from "react";
import { Car, Pencil, PieChart, Plus, ShieldAlert, Trash2, TrendingDown } from "lucide-react";
import { toast } from "sonner";

import { AccountLinkSelect, LinkedAccountBadge } from "@/components/account-link-select";
import { FamilyMemberBadge, FamilyMemberSelect } from "@/components/family-member-select";
import {
  EMERALD_BAR_RAMP,
  HorizontalBarChartCard,
} from "@/components/horizontal-bar-chart-card";
import { KpiCard } from "@/components/kpi-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  api,
  type VehicleHolding,
  type VehiclesResponse,
  type VehicleType,
} from "@/lib/api";
import { formatINR, formatPct } from "@/lib/finance-math";

const VEHICLE_TYPES: VehicleType[] = [
  "Car",
  "Two-Wheeler",
  "Electric Vehicle",
  "Commercial Vehicle",
  "Other",
];

const FILTER_CATEGORIES = ["All", ...VEHICLE_TYPES] as const;

interface VehicleFormState {
  name: string;
  vehicle_type: VehicleType;
  make_model: string;
  registration_no: string;
  purchase_year: string;
  invested_amount: number;
  current_value: number;
  insurance_expiry: string;
  notes: string;
  account_id: number | null;
  family_member_id: number | null;
}

const DEFAULT_FORM: VehicleFormState = {
  name: "",
  vehicle_type: "Car",
  make_model: "",
  registration_no: "",
  purchase_year: String(new Date().getFullYear()),
  invested_amount: 0,
  current_value: 0,
  insurance_expiry: "",
  notes: "",
  account_id: null,
  family_member_id: null,
};

type InsuranceStatus = "none" | "expired" | "soon" | "active";

function getInsuranceStatus(expiry: string | null): { status: InsuranceStatus; label: string } {
  if (!expiry) return { status: "none", label: "—" };
  const expDate = new Date(`${expiry}T00:00:00`);
  if (Number.isNaN(expDate.getTime())) return { status: "none", label: expiry };
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return { status: "expired", label: `${expiry} (Expired)` };
  if (diffDays <= 30) return { status: "soon", label: `${expiry} (${diffDays}d left)` };
  return { status: "active", label: expiry };
}

export default function VehiclesPage() {
  const [data, setData] = React.useState<VehiclesResponse | null>(null);
  const [allCounts, setAllCounts] = React.useState<Map<string, number>>(new Map());
  const [selectedType, setSelectedType] = React.useState<string>("All");
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<number | null>(null);
  const [form, setForm] = React.useState<VehicleFormState>(DEFAULT_FORM);

  const loadVehicles = React.useCallback(async (typeFilter: string) => {
    try {
      const res = await api.listVehicles(typeFilter);
      setData(res);
      const map = new Map<string, number>();
      let total = 0;
      for (const row of res.summary.by_type) {
        map.set(row.vehicle_type, row.count);
        total += row.count;
      }
      map.set("All", total);
      setAllCounts(map);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load vehicles");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadVehicles(selectedType);
  }, [loadVehicles, selectedType]);

  const expiringOrExpiredCount = React.useMemo(() => {
    if (!data) return 0;
    return data.holdings.filter((v) => {
      const st = getInsuranceStatus(v.insurance_expiry).status;
      return st === "expired" || st === "soon";
    }).length;
  }, [data]);

  const openAddDialog = () => {
    setEditingId(null);
    setForm({
      ...DEFAULT_FORM,
      vehicle_type: selectedType !== "All" ? (selectedType as VehicleType) : "Car",
    });
    setSheetOpen(true);
  };

  const openEditDialog = (item: VehicleHolding) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      vehicle_type: item.vehicle_type,
      make_model: item.make_model,
      registration_no: item.registration_no,
      purchase_year: item.purchase_year !== null ? String(item.purchase_year) : "",
      invested_amount: item.invested_amount,
      current_value: item.current_value,
      insurance_expiry: item.insurance_expiry ?? "",
      notes: item.notes,
      account_id: item.account_id ?? null,
      family_member_id: item.family_member_id ?? null,
    });
    setSheetOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Please enter a vehicle name.");
      return;
    }
    if (form.current_value < 0) {
      toast.error("Current value cannot be negative.");
      return;
    }
    const parsedYear = form.purchase_year.trim() ? Number(form.purchase_year.trim()) : null;
    if (parsedYear !== null && (Number.isNaN(parsedYear) || parsedYear < 1950 || parsedYear > 2100)) {
      toast.error("Please enter a valid purchase year (1950–2100).");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        vehicle_type: form.vehicle_type,
        make_model: form.make_model.trim(),
        registration_no: form.registration_no.trim().toUpperCase(),
        purchase_year: parsedYear,
        invested_amount: Number(form.invested_amount) || 0,
        current_value: Number(form.current_value) || 0,
        insurance_expiry: form.insurance_expiry.trim() || null,
        notes: form.notes.trim(),
        account_id: form.account_id,
        family_member_id: form.family_member_id,
      };
      if (editingId !== null) {
        await api.updateVehicle(editingId, payload);
        toast.success("Vehicle updated");
      } else {
        await api.createVehicle(payload);
        toast.success("Vehicle added to your balance sheet");
      }
      setSheetOpen(false);
      await loadVehicles(selectedType);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save vehicle");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.deleteVehicle(id);
      toast.success("Vehicle removed");
      await loadVehicles(selectedType);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete vehicle");
    }
  };

  const previewDiff = (Number(form.current_value) || 0) - (Number(form.invested_amount) || 0);
  const previewDiffPct =
    form.invested_amount > 0 ? (previewDiff / form.invested_amount) * 100 : 0;

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-muted-foreground">
        Loading vehicles ledger...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Module 8 · Personal Tangible Assets
          </p>
          <h1 className="text-2xl font-bold tracking-tight">Vehicles</h1>
          <p className="text-sm text-muted-foreground">
            Track cars, two-wheelers, EVs, and commercial vehicles along with resale value,
            depreciation, and insurance renewal dates. All estimated values roll directly into
            Total Assets and Net Worth.
          </p>
        </div>
        <Button type="button" onClick={openAddDialog}>
          <Plus className="size-4" />
          Add Vehicle
        </Button>
      </div>

      {/* KPI Summary Cards */}
      {data && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label={selectedType === "All" ? "Total Vehicle Value" : `${selectedType} Value`}
            icon={<Car />}
            value={formatINR(data.summary.total_current_value, true)}
            badge={
              data.summary.total_invested > 0
                ? {
                    text: formatPct(Math.abs(data.summary.gain_pct), 1),
                    tone: data.summary.total_gain >= 0 ? "positive" : "negative",
                    direction: data.summary.total_gain >= 0 ? "up" : "down",
                  }
                : undefined
            }
            subtitle={
              data.summary.total_invested > 0
                ? `Compared to ${formatINR(data.summary.total_invested, true)} cost`
                : "No purchase cost recorded"
            }
          />
          <KpiCard
            label="Total Depreciation"
            icon={<TrendingDown />}
            value={formatINR(data.summary.total_depreciation, true)}
            badge={
              data.summary.total_invested > 0
                ? {
                    text: formatPct(data.summary.depreciation_pct, 1),
                    tone: data.summary.total_depreciation > 0 ? "warning" : "positive",
                  }
                : undefined
            }
            subtitle="Purchase price minus resale value"
          />
          <KpiCard
            label="Insurance Alerts"
            icon={<ShieldAlert />}
            value={expiringOrExpiredCount}
            badge={
              expiringOrExpiredCount > 0
                ? { text: "Renew soon", tone: "negative" }
                : { text: "Active", tone: "positive" }
            }
            subtitle={`${data.summary.total_count} ${
              data.summary.total_count === 1 ? "vehicle" : "vehicles"
            } tracked`}
          />
          <KpiCard
            label="Share of Total Assets"
            icon={<PieChart />}
            value={formatPct(data.summary.share_of_total_assets_pct)}
            subtitle={`Of ${formatINR(data.summary.total_assets_all, true)} total assets`}
          />
        </div>
      )}

      {/* Breakdown across Vehicle Types */}
      {data && data.summary.by_type.length > 0 && (
        <HorizontalBarChartCard
          icon={<PieChart />}
          title="Vehicle Allocation Breakdown"
          subtitle="Resale value distribution by vehicle category (click any row to filter)"
          palette={EMERALD_BAR_RAMP}
          scale="max"
          items={data.summary.by_type.map((row) => ({
            id: row.vehicle_type,
            label: row.vehicle_type,
            sublabel: `${row.count} ${row.count === 1 ? "vehicle" : "vehicles"}`,
            value: row.current_value,
            valueText: formatINR(row.current_value, true),
            pctText: `${row.share_pct.toFixed(0)}%`,
            title: `${row.vehicle_type}: ${formatINR(row.current_value, true)} (${row.share_pct}%)`,
            onClick: () =>
              setSelectedType(selectedType === row.vehicle_type ? "All" : row.vehicle_type),
          }))}
          footerLabel="Total recorded vehicles"
          footerValue={`${formatINR(data.summary.all_vehicles_value, true)} · ${
            data.summary.by_type.length
          } ${data.summary.by_type.length === 1 ? "category" : "categories"}`}
        />
      )}

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {FILTER_CATEGORIES.map((cat) => {
          const count = allCounts.get(cat) ?? 0;
          const active = selectedType === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedType(cat)}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:bg-accent"
              }`}
            >
              {cat}
              {count > 0 && (
                <span
                  className={`ml-1.5 font-mono text-[10px] ${
                    active ? "text-primary-foreground/80" : "text-muted-foreground"
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Vehicles Ledger Table */}
      <Card className="shadow-xs">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Vehicles Ledger</CardTitle>
          <CardDescription>
            {data?.holdings.length ?? 0}{" "}
            {(data?.holdings.length ?? 0) === 1 ? "vehicle" : "vehicles"} shown. Update resale/IDV
            values periodically to keep your Net Worth realistic.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!data || data.holdings.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed py-12 text-center">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  {selectedType === "All"
                    ? "No vehicles recorded yet"
                    : `No ${selectedType} vehicles yet`}
                </p>
                <p className="max-w-md text-xs text-muted-foreground">
                  Add cars, two-wheelers, EVs, or commercial vehicles with purchase price, resale
                  value, and insurance renewal date.
                </p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={openAddDialog}>
                <Plus className="size-3.5" />
                Add Vehicle
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Vehicle</TableHead>
                  <TableHead>Type / Year</TableHead>
                  <TableHead className="text-right">Purchase Cost</TableHead>
                  <TableHead className="text-right">Resale Value</TableHead>
                  <TableHead className="text-right">Depreciation</TableHead>
                  <TableHead>Insurance Expiry</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody className="font-mono text-xs tabular-nums">
                {data.holdings.map((item) => {
                  const ins = getInsuranceStatus(item.insurance_expiry);
                  return (
                    <TableRow key={item.id}>
                      <TableCell className="font-sans">
                        <div className="font-semibold text-foreground">{item.name}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {[item.make_model, item.registration_no].filter(Boolean).join(" · ") ||
                            "—"}
                        </div>
                        <div className="flex flex-wrap items-center gap-1">
                          {item.account && <LinkedAccountBadge account={item.account} className="mt-1" />}
                          <FamilyMemberBadge member={item.family_member} className="mt-1" />
                        </div>
                        {item.notes && (
                          <div className="max-w-[260px] truncate text-[11px] text-muted-foreground">
                            {item.notes}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="font-sans">
                        <div className="text-xs font-medium">{item.vehicle_type}</div>
                        <div className="font-mono text-[11px] text-muted-foreground">
                          {item.purchase_year ?? "—"}
                        </div>
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {item.invested_amount > 0 ? formatINR(item.invested_amount, true) : "—"}
                      </TableCell>
                      <TableCell className="text-right font-semibold text-foreground">
                        {formatINR(item.current_value, true)}
                      </TableCell>
                      <TableCell
                        className={`text-right font-semibold ${
                          item.invested_amount <= 0
                            ? "text-muted-foreground"
                            : item.unrealized_gain >= 0
                              ? "text-[#0f7a53] dark:text-emerald-400"
                              : "text-[#c93b3b] dark:text-rose-400"
                        }`}
                      >
                        {item.invested_amount > 0 ? (
                          <div>
                            <div>
                              {item.unrealized_gain >= 0 ? "+" : ""}
                              {formatINR(item.unrealized_gain, true)}
                            </div>
                            <div className="text-[10px] font-normal opacity-80">
                              {item.gain_pct >= 0 ? "+" : ""}
                              {formatPct(item.gain_pct, 1)}
                            </div>
                          </div>
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell>
                        {ins.status === "expired" ? (
                          <Badge
                            variant="outline"
                            className="border-rose-500/30 bg-[#fcebec] font-mono text-[10px] text-[#c93b3b] dark:bg-rose-950/60 dark:text-rose-400"
                          >
                            {ins.label}
                          </Badge>
                        ) : ins.status === "soon" ? (
                          <Badge
                            variant="outline"
                            className="border-amber-500/30 bg-[#fdf3e1] font-mono text-[10px] text-[#a36a14] dark:bg-amber-950/60 dark:text-amber-300"
                          >
                            {ins.label}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">{ins.label}</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            onClick={() => openEditDialog(item)}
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
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Add / Edit Vehicle Sheet */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="w-full gap-0 overflow-y-auto p-6 sm:max-w-lg">
          <SheetHeader className="p-0 pb-4 pr-6">
            <SheetTitle>{editingId !== null ? `Edit ${form.name}` : "Add Vehicle"}</SheetTitle>
            <SheetDescription>
              Automatically updates your Dashboard Total Assets, Asset Allocation, and Net Worth.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1">
              <Label htmlFor="veh-name">Vehicle Name</Label>
              <Input
                id="veh-name"
                required
                placeholder="e.g., Honda City ZX, Royal Enfield Classic"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="veh-type">Vehicle Type</Label>
                <select
                  id="veh-type"
                  className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
                  value={form.vehicle_type}
                  onChange={(e) =>
                    setForm({ ...form, vehicle_type: e.target.value as VehicleType })
                  }
                >
                  {VEHICLE_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="veh-year">Purchase Year</Label>
                <Input
                  id="veh-year"
                  type="number"
                  min={1950}
                  max={2100}
                  className="font-mono"
                  placeholder="2023"
                  value={form.purchase_year}
                  onChange={(e) => setForm({ ...form, purchase_year: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="veh-make">Make / Model</Label>
                <Input
                  id="veh-make"
                  placeholder="e.g., Honda City Petrol CVT"
                  value={form.make_model}
                  onChange={(e) => setForm({ ...form, make_model: e.target.value })}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="veh-reg">Registration No.</Label>
                <Input
                  id="veh-reg"
                  className="font-mono uppercase"
                  placeholder="MH 01 AB 1234"
                  value={form.registration_no}
                  onChange={(e) => setForm({ ...form, registration_no: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="veh-cost">Purchase Cost (₹)</Label>
                <Input
                  id="veh-cost"
                  type="number"
                  min={0}
                  className="font-mono"
                  value={form.invested_amount}
                  onChange={(e) => setForm({ ...form, invested_amount: Number(e.target.value) })}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="veh-value">Estimated Resale Value (₹)</Label>
                <Input
                  id="veh-value"
                  type="number"
                  min={0}
                  required
                  className="font-mono"
                  value={form.current_value}
                  onChange={(e) => setForm({ ...form, current_value: Number(e.target.value) })}
                />
              </div>
            </div>

            {form.invested_amount > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f3f5f4] px-3.5 py-2.5 text-xs dark:bg-muted/50">
                <span className="text-[#666b71] dark:text-muted-foreground">
                  Value change vs purchase cost
                </span>
                <span
                  className={`font-mono font-medium tabular-nums ${
                    previewDiff >= 0
                      ? "text-[#0f7a53] dark:text-emerald-400"
                      : "text-[#c93b3b] dark:text-rose-400"
                  }`}
                >
                  {previewDiff >= 0 ? "+" : ""}
                  {formatINR(previewDiff, true)} ({previewDiffPct >= 0 ? "+" : ""}
                  {formatPct(previewDiffPct, 1)})
                </span>
              </div>
            )}

            <div className="space-y-1">
              <Label htmlFor="veh-insurance">Insurance Expiry (optional)</Label>
              <Input
                id="veh-insurance"
                type="date"
                value={form.insurance_expiry}
                onChange={(e) => setForm({ ...form, insurance_expiry: e.target.value })}
              />
            </div>

            <AccountLinkSelect
              id="veh-account"
              value={form.account_id}
              onChange={(accountId) => setForm({ ...form, account_id: accountId })}
              preferredTypes={["Saving", "Current", "Loan Account", "Insurance Policy", "Other"]}
            />

            <FamilyMemberSelect
              id="veh-family-member"
              value={form.family_member_id}
              onChange={(memberId) => setForm({ ...form, family_member_id: memberId })}
            />

            <div className="space-y-1">
              <Label htmlFor="veh-notes">Notes (optional)</Label>
              <Input
                id="veh-notes"
                placeholder="Insurer, PUC expiry, service history, or odometer notes"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>

            <SheetFooter className="mt-6 flex-row justify-end gap-2 p-0">
              <Button type="button" variant="ghost" onClick={() => setSheetOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : editingId !== null ? "Save Changes" : "Add Vehicle"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
