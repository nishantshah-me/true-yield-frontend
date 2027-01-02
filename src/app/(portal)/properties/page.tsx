"use client";

import * as React from "react";
import { Banknote, Building2, Pencil, Percent, PieChart, Plus, Trash2 } from "lucide-react";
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
  type OccupancyStatus,
  type PropertiesResponse,
  type PropertyHolding,
  type PropertyType,
} from "@/lib/api";
import { formatINR, formatPct } from "@/lib/finance-math";

const PROPERTY_TYPES: PropertyType[] = [
  "Residential",
  "Commercial",
  "Plot / Land",
  "REIT / Fractional",
  "Other",
];

const OCCUPANCY_STATUSES: OccupancyStatus[] = ["Rented", "Self-Occupied", "Vacant"];

const FILTER_CATEGORIES = ["All", ...PROPERTY_TYPES] as const;

const OCCUPANCY_BADGE_CLASS: Record<OccupancyStatus, string> = {
  Rented:
    "border-emerald-600/30 bg-[#e8f5ee] text-[#0f7a53] dark:border-emerald-500/30 dark:bg-emerald-950/60 dark:text-emerald-400",
  "Self-Occupied":
    "border-sky-600/30 bg-sky-50 text-sky-800 dark:border-sky-500/30 dark:bg-sky-950/50 dark:text-sky-300",
  Vacant:
    "border-amber-600/30 bg-[#fdf3e1] text-[#a36a14] dark:border-amber-500/30 dark:bg-amber-950/60 dark:text-amber-300",
};

interface PropertyFormState {
  name: string;
  property_type: PropertyType;
  location: string;
  area_sqft: number;
  invested_amount: number;
  current_value: number;
  monthly_rent: number;
  occupancy_status: OccupancyStatus;
  tenant_name: string;
  purchase_date: string;
  notes: string;
  account_id: number | null;
  family_member_id: number | null;
}

const DEFAULT_FORM: PropertyFormState = {
  name: "",
  property_type: "Residential",
  location: "Mumbai",
  area_sqft: 0,
  invested_amount: 0,
  current_value: 0,
  monthly_rent: 0,
  occupancy_status: "Rented",
  tenant_name: "",
  purchase_date: "",
  notes: "",
  account_id: null,
  family_member_id: null,
};

function formatSqft(sqft: number): string {
  if (sqft <= 0) return "—";
  return `${Math.round(sqft).toLocaleString("en-IN")} sq.ft.`;
}

export default function PropertiesPage() {
  const [data, setData] = React.useState<PropertiesResponse | null>(null);
  const [allCounts, setAllCounts] = React.useState<Map<string, number>>(new Map());
  const [selectedType, setSelectedType] = React.useState<string>("All");
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<number | null>(null);
  const [form, setForm] = React.useState<PropertyFormState>(DEFAULT_FORM);

  const loadProperties = React.useCallback(async (typeFilter: string) => {
    try {
      const res = await api.listProperties(typeFilter);
      setData(res);
      const map = new Map<string, number>();
      let total = 0;
      for (const row of res.summary.by_type) {
        map.set(row.property_type, row.count);
        total += row.count;
      }
      map.set("All", total);
      setAllCounts(map);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load properties");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadProperties(selectedType);
  }, [loadProperties, selectedType]);

  const openAddDialog = () => {
    setEditingId(null);
    setForm({
      ...DEFAULT_FORM,
      property_type:
        selectedType !== "All" ? (selectedType as PropertyType) : "Residential",
    });
    setSheetOpen(true);
  };

  const openEditDialog = (item: PropertyHolding) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      property_type: item.property_type,
      location: item.location,
      area_sqft: item.area_sqft,
      invested_amount: item.invested_amount,
      current_value: item.current_value,
      monthly_rent: item.monthly_rent,
      occupancy_status: item.occupancy_status,
      tenant_name: item.tenant_name,
      purchase_date: item.purchase_date ?? "",
      notes: item.notes,
      account_id: item.account_id ?? null,
      family_member_id: item.family_member_id ?? null,
    });
    setSheetOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Please enter a property name.");
      return;
    }
    if (form.current_value < 0) {
      toast.error("Current value cannot be negative.");
      return;
    }
    if (form.monthly_rent < 0) {
      toast.error("Monthly rent cannot be negative.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        property_type: form.property_type,
        location: form.location.trim(),
        area_sqft: Number(form.area_sqft) || 0,
        invested_amount: Number(form.invested_amount) || 0,
        current_value: Number(form.current_value) || 0,
        monthly_rent: Number(form.monthly_rent) || 0,
        occupancy_status: form.occupancy_status,
        tenant_name: form.tenant_name.trim(),
        purchase_date: form.purchase_date.trim() || null,
        notes: form.notes.trim(),
        account_id: form.account_id,
        family_member_id: form.family_member_id,
      };
      if (editingId !== null) {
        await api.updateProperty(editingId, payload);
        toast.success("Property updated");
      } else {
        await api.createProperty(payload);
        toast.success("Property added to your balance sheet");
      }
      setSheetOpen(false);
      await loadProperties(selectedType);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save property");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.deleteProperty(id);
      toast.success("Property removed");
      await loadProperties(selectedType);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete property");
    }
  };

  const previewAnnualRent = Math.max(0, Number(form.monthly_rent) || 0) * 12;
  const previewYieldPct =
    form.current_value > 0 ? (previewAnnualRent / form.current_value) * 100 : 0;

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-muted-foreground">
        Loading properties &amp; rental income ledger...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Module 7 · Real Estate &amp; Rental Income
          </p>
          <h1 className="text-2xl font-bold tracking-tight">Properties</h1>
          <p className="text-sm text-muted-foreground">
            Track residential, commercial, land, and REIT properties along with monthly rental
            income and gross yield. All property values roll directly into Total Assets and Net
            Worth.
          </p>
        </div>
        <Button type="button" onClick={openAddDialog}>
          <Plus className="size-4" />
          Add Property
        </Button>
      </div>

      {/* KPI Summary Cards */}
      {data && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label={selectedType === "All" ? "Total Property Value" : `${selectedType} Value`}
            icon={<Building2 />}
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
            label="Monthly Rent Income"
            icon={<Banknote />}
            value={formatINR(data.summary.total_monthly_rent, true)}
            badge={{
              text: `${data.summary.rented_count} rented`,
              tone: data.summary.rented_count > 0 ? "positive" : "neutral",
            }}
            subtitle={`${formatINR(data.summary.total_annual_rent, true)} annual rent`}
          />
          <KpiCard
            label="Gross Rental Yield"
            icon={<Percent />}
            value={formatPct(data.summary.gross_rental_yield_pct)}
            badge={
              data.summary.total_current_value > 0
                ? {
                    text: `${Math.abs(
                      data.summary.gross_rental_yield_pct - data.fd_benchmark_pct
                    ).toFixed(1)}% vs FD`,
                    tone:
                      data.summary.gross_rental_yield_pct >= data.fd_benchmark_pct
                        ? "positive"
                        : "warning",
                    direction:
                      data.summary.gross_rental_yield_pct >= data.fd_benchmark_pct
                        ? "up"
                        : "down",
                  }
                : undefined
            }
            subtitle={`Annual rent ÷ current value`}
          />
          <KpiCard
            label="Share of Total Assets"
            icon={<PieChart />}
            value={formatPct(data.summary.share_of_total_assets_pct)}
            subtitle={`Of ${formatINR(data.summary.total_assets_all, true)} total assets`}
          />
        </div>
      )}

      {/* Breakdown across Property Types */}
      {data && data.summary.by_type.length > 0 && (
        <HorizontalBarChartCard
          icon={<PieChart />}
          title="Property Allocation Breakdown"
          subtitle="Distribution across recorded property categories (click any row to filter)"
          palette={EMERALD_BAR_RAMP}
          scale="max"
          items={data.summary.by_type.map((row) => ({
            id: row.property_type,
            label: row.property_type,
            sublabel:
              row.monthly_rent > 0
                ? `${formatINR(row.monthly_rent, true)}/mo rent`
                : `${row.count} ${row.count === 1 ? "property" : "properties"}`,
            value: row.current_value,
            valueText: formatINR(row.current_value, true),
            pctText: `${row.share_pct.toFixed(0)}%`,
            title: `${row.property_type}: ${formatINR(row.current_value, true)} (${row.share_pct}%)`,
            onClick: () =>
              setSelectedType(selectedType === row.property_type ? "All" : row.property_type),
          }))}
          footerLabel="Total recorded properties"
          footerValue={`${formatINR(data.summary.all_properties_value, true)} · ${formatINR(
            data.summary.total_monthly_rent,
            true
          )}/mo`}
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

      {/* Properties Ledger Table */}
      <Card className="shadow-xs">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Properties &amp; Rental Ledger</CardTitle>
          <CardDescription>
            {data?.holdings.length ?? 0}{" "}
            {(data?.holdings.length ?? 0) === 1 ? "property" : "properties"} shown. Edit values or
            monthly rent anytime to keep your Net Worth and rental yield up to date.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!data || data.holdings.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed py-12 text-center">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  {selectedType === "All"
                    ? "No properties recorded yet"
                    : `No ${selectedType} properties yet`}
                </p>
                <p className="max-w-md text-xs text-muted-foreground">
                  Add flats, commercial units, plots, or REIT holdings along with monthly rental
                  income to track capital appreciation and gross yield.
                </p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={openAddDialog}>
                <Plus className="size-3.5" />
                Add Property
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Property</TableHead>
                  <TableHead>Type / Status</TableHead>
                  <TableHead className="text-right">Cost</TableHead>
                  <TableHead className="text-right">Current Value</TableHead>
                  <TableHead className="text-right">Rent / Mo</TableHead>
                  <TableHead className="text-right">Gross Yield</TableHead>
                  <TableHead className="text-right">Gain / Loss</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody className="font-mono text-xs tabular-nums">
                {data.holdings.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-sans">
                      <div className="font-semibold text-foreground">{item.name}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {[item.location, item.area_sqft > 0 ? formatSqft(item.area_sqft) : ""]
                          .filter(Boolean)
                          .join(" · ") || "—"}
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
                      <div className="text-xs font-medium">{item.property_type}</div>
                      <Badge
                        variant="outline"
                        className={`mt-1 text-[10px] font-medium ${OCCUPANCY_BADGE_CLASS[item.occupancy_status]}`}
                      >
                        {item.occupancy_status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {item.invested_amount > 0 ? formatINR(item.invested_amount, true) : "—"}
                    </TableCell>
                    <TableCell className="text-right font-semibold text-foreground">
                      {formatINR(item.current_value, true)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="font-medium text-foreground">
                        {item.monthly_rent > 0 ? formatINR(item.monthly_rent) : "—"}
                      </div>
                      {item.tenant_name && (
                        <div className="font-sans text-[11px] text-muted-foreground">
                          {item.tenant_name}
                        </div>
                      )}
                    </TableCell>
                    <TableCell
                      className={`text-right font-semibold ${
                        item.gross_yield_pct >= (data.fd_benchmark_pct ?? 7)
                          ? "text-[#0f7a53] dark:text-emerald-400"
                          : "text-foreground"
                      }`}
                    >
                      {item.monthly_rent > 0 ? formatPct(item.gross_yield_pct) : "—"}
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
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Add / Edit Property Sheet */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="w-full gap-0 overflow-y-auto p-6 sm:max-w-lg">
          <SheetHeader className="p-0 pb-4 pr-6">
            <SheetTitle>{editingId !== null ? `Edit ${form.name}` : "Add Property"}</SheetTitle>
            <SheetDescription>
              Automatically updates your Dashboard Total Assets, Asset Allocation, and Net Worth.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1">
              <Label htmlFor="prop-name">Property Name</Label>
              <Input
                id="prop-name"
                required
                placeholder="e.g., Bandra West 2BHK, Andheri Office"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="prop-type">Property Type</Label>
                <select
                  id="prop-type"
                  className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
                  value={form.property_type}
                  onChange={(e) =>
                    setForm({ ...form, property_type: e.target.value as PropertyType })
                  }
                >
                  {PROPERTY_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="prop-occupancy">Occupancy Status</Label>
                <select
                  id="prop-occupancy"
                  className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
                  value={form.occupancy_status}
                  onChange={(e) =>
                    setForm({ ...form, occupancy_status: e.target.value as OccupancyStatus })
                  }
                >
                  {OCCUPANCY_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="prop-location">Location / City</Label>
                <Input
                  id="prop-location"
                  placeholder="e.g., Bandra West, Mumbai"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="prop-area">Area (sq.ft.)</Label>
                <Input
                  id="prop-area"
                  type="number"
                  min={0}
                  step="1"
                  className="font-mono"
                  value={form.area_sqft}
                  onChange={(e) => setForm({ ...form, area_sqft: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="prop-invested">Purchase Cost (₹)</Label>
                <Input
                  id="prop-invested"
                  type="number"
                  min={0}
                  className="font-mono"
                  value={form.invested_amount}
                  onChange={(e) => setForm({ ...form, invested_amount: Number(e.target.value) })}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="prop-value">Current Value (₹)</Label>
                <Input
                  id="prop-value"
                  type="number"
                  min={0}
                  required
                  className="font-mono"
                  value={form.current_value}
                  onChange={(e) => setForm({ ...form, current_value: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="prop-rent">Monthly Rent Income (₹)</Label>
                <Input
                  id="prop-rent"
                  type="number"
                  min={0}
                  className="font-mono"
                  value={form.monthly_rent}
                  onChange={(e) => setForm({ ...form, monthly_rent: Number(e.target.value) })}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="prop-tenant">Tenant Name (optional)</Label>
                <Input
                  id="prop-tenant"
                  placeholder="e.g., Acme Corp"
                  value={form.tenant_name}
                  onChange={(e) => setForm({ ...form, tenant_name: e.target.value })}
                />
              </div>
            </div>

            {/* Live Rental Income Preview */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f3f5f4] px-3.5 py-2.5 text-xs dark:bg-muted/50">
              <span className="text-[#666b71] dark:text-muted-foreground">
                Estimated annual rent
              </span>
              <span className="font-mono font-medium tabular-nums text-[#111315] dark:text-foreground">
                {formatINR(previewAnnualRent, true)}/yr · {formatPct(previewYieldPct)} gross yield
              </span>
            </div>

            <div className="space-y-1">
              <Label htmlFor="prop-date">Purchase Date (optional)</Label>
              <Input
                id="prop-date"
                type="date"
                value={form.purchase_date}
                onChange={(e) => setForm({ ...form, purchase_date: e.target.value })}
              />
            </div>

            <AccountLinkSelect
              id="prop-account"
              value={form.account_id}
              onChange={(accountId) => setForm({ ...form, account_id: accountId })}
              preferredTypes={["Saving", "Current", "Loan Account", "Other"]}
            />

            <FamilyMemberSelect
              id="prop-family-member"
              value={form.family_member_id}
              onChange={(memberId) => setForm({ ...form, family_member_id: memberId })}
            />

            <div className="space-y-1">
              <Label htmlFor="prop-notes">Notes (optional)</Label>
              <Input
                id="prop-notes"
                placeholder="Lease end date, maintenance, parking, or society notes"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>

            <SheetFooter className="mt-6 flex-row justify-end gap-2 p-0">
              <Button type="button" variant="ghost" onClick={() => setSheetOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : editingId !== null ? "Save Changes" : "Add Property"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
