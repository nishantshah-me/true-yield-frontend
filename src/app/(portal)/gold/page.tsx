"use client";

import * as React from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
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
import { api, type GoldHolding, type GoldResponse, type GoldType } from "@/lib/api";
import { formatINR, formatPct } from "@/lib/finance-math";

const GOLD_TYPES: GoldType[] = [
  "Gold SGB",
  "Physical Gold",
  "Jewellery",
  "Gold ETF",
  "Gold Mutual Fund",
  "Digital Gold",
  "Other",
];

const FILTER_CATEGORIES: ("All" | GoldType)[] = ["All", ...GOLD_TYPES];

const PURITY_OPTIONS = ["24K (999)", "22K (916)", "18K (750)", "14K (585)", "999.9 Fine", "NA"];

const TYPE_COLORS: Record<GoldType, string> = {
  "Gold SGB": "#ca9b4b",
  "Physical Gold": "#a87e34",
  Jewellery: "#d6b575",
  "Gold ETF": "#4f786d",
  "Gold Mutual Fund": "#6d967c",
  "Digital Gold": "#92b578",
  Other: "#8c938c",
};

function defaultPurityForType(type: GoldType): string {
  if (type === "Jewellery") return "22K (916)";
  if (type === "Gold ETF" || type === "Gold Mutual Fund") return "NA";
  return "24K (999)";
}

function getBucketLabel(type: GoldType): string {
  if (
    type === "Gold SGB" ||
    type === "Gold ETF" ||
    type === "Gold Mutual Fund" ||
    type === "Digital Gold"
  ) {
    return "Liquid assets";
  }
  return "Policies & other assets";
}

interface GoldFormState {
  name: string;
  gold_type: GoldType;
  purity: string;
  weight_grams: string;
  invested_amount: string;
  current_value: string;
  purchase_date: string;
  notes: string;
}

const EMPTY_FORM: GoldFormState = {
  name: "",
  gold_type: "Gold SGB",
  purity: "24K (999)",
  weight_grams: "",
  invested_amount: "",
  current_value: "",
  purchase_date: "",
  notes: "",
};

function formatGrams(grams: number): string {
  if (!grams || grams <= 0) return "—";
  return `${grams.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} g`;
}

export default function GoldPage() {
  const [data, setData] = React.useState<GoldResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [selectedType, setSelectedType] = React.useState<"All" | GoldType>("All");

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<number | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [form, setForm] = React.useState<GoldFormState>(EMPTY_FORM);

  const loadHoldings = React.useCallback(async (typeFilter: "All" | GoldType) => {
    try {
      const res = await api.listGoldHoldings(typeFilter);
      setData(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load gold holdings");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadHoldings(selectedType);
  }, [selectedType, loadHoldings]);

  const openAddDialog = () => {
    setEditingId(null);
    const initialType: GoldType = selectedType === "All" ? "Gold SGB" : selectedType;
    setForm({
      ...EMPTY_FORM,
      gold_type: initialType,
      purity: defaultPurityForType(initialType),
    });
    setDialogOpen(true);
  };

  const openEditDialog = (item: GoldHolding) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      gold_type: item.gold_type,
      purity: item.purity,
      weight_grams: item.weight_grams > 0 ? String(item.weight_grams) : "",
      invested_amount: item.invested_amount > 0 ? String(item.invested_amount) : "",
      current_value: String(item.current_value),
      purchase_date: item.purchase_date ?? "",
      notes: item.notes ?? "",
    });
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    if (!trimmedName) {
      toast.error("Please enter a name for the gold holding.");
      return;
    }
    const weight = form.weight_grams === "" ? 0 : Number(form.weight_grams);
    const invested = form.invested_amount === "" ? 0 : Number(form.invested_amount);
    const current = Number(form.current_value);

    if (!Number.isFinite(weight) || weight < 0) {
      toast.error("Weight must be zero or positive.");
      return;
    }
    if (!Number.isFinite(invested) || invested < 0) {
      toast.error("Invested amount must be zero or positive.");
      return;
    }
    if (!Number.isFinite(current) || current < 0 || form.current_value === "") {
      toast.error("Please enter a valid current value.");
      return;
    }

    const payload = {
      name: trimmedName,
      gold_type: form.gold_type,
      purity: form.purity.trim() || "NA",
      weight_grams: weight,
      invested_amount: invested,
      current_value: current,
      purchase_date: form.purchase_date ? form.purchase_date : null,
      notes: form.notes.trim(),
    };

    setSaving(true);
    try {
      if (editingId !== null) {
        await api.updateGoldHolding(editingId, payload);
        toast.success("Gold holding updated");
      } else {
        await api.createGoldHolding(payload);
        toast.success("Gold holding added to total assets");
      }
      setDialogOpen(false);
      await loadHoldings(selectedType);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save gold holding");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: GoldHolding) => {
    try {
      await api.deleteGoldHolding(item.id);
      toast.success(`Removed "${item.name}"`);
      await loadHoldings(selectedType);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete gold holding");
    }
  };

  const countsByType = React.useMemo(() => {
    const map = new Map<string, number>();
    let total = 0;
    for (const row of data?.summary.by_type ?? []) {
      map.set(row.gold_type, row.count);
      total += row.count;
    }
    map.set("All", total);
    return map;
  }, [data]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Module 6 · Total Asset Recording
          </p>
          <h1 className="text-2xl font-bold tracking-tight">Gold Holdings</h1>
          <p className="text-sm text-muted-foreground">
            Record Gold SGBs, physical gold, jewellery, Gold ETFs, and other gold holdings. All
            recorded values roll directly into your Total Assets and Net Worth balance sheet.
          </p>
        </div>
        <Button type="button" onClick={openAddDialog}>
          <Plus className="size-4" />
          Add Gold Holding
        </Button>
      </div>

      {/* KPI Summary Cards */}
      {data && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Card className="py-4">
            <CardContent className="space-y-1">
              <p className="text-xs text-muted-foreground">
                {selectedType === "All" ? "Total Gold Value" : `${selectedType} Value`}
              </p>
              <p className="font-mono text-xl font-bold tabular-nums">
                {formatINR(data.summary.total_current_value, true)}
              </p>
              <p className="font-mono text-[11px] text-muted-foreground">
                Cost {formatINR(data.summary.total_invested, true)}
              </p>
            </CardContent>
          </Card>
          <Card className="py-4">
            <CardContent className="space-y-1">
              <p className="text-xs text-muted-foreground">Recorded Weight</p>
              <p className="font-mono text-xl font-bold tabular-nums">
                {formatGrams(data.summary.total_weight_grams)}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {data.summary.total_count} {data.summary.total_count === 1 ? "entry" : "entries"}
              </p>
            </CardContent>
          </Card>
          <Card className="py-4">
            <CardContent className="space-y-1">
              <p className="text-xs text-muted-foreground">Unrealized Gain / Loss</p>
              <p
                className={`font-mono text-xl font-bold tabular-nums ${
                  data.summary.total_gain >= 0 ? "text-emerald-700" : "text-[#c35b3f]"
                }`}
              >
                {data.summary.total_gain >= 0 ? "+" : ""}
                {formatINR(data.summary.total_gain, true)}
              </p>
              <p className="font-mono text-[11px] text-muted-foreground">
                {data.summary.total_invested > 0
                  ? `${data.summary.gain_pct >= 0 ? "+" : ""}${formatPct(data.summary.gain_pct)}`
                  : "No cost basis recorded"}
              </p>
            </CardContent>
          </Card>
          <Card className="py-4">
            <CardContent className="space-y-1">
              <p className="text-xs text-muted-foreground">Share of Total Assets</p>
              <p className="font-mono text-xl font-bold tabular-nums text-[#a87e34]">
                {formatPct(data.summary.share_of_total_assets_pct)}
              </p>
              <p className="font-mono text-[11px] text-muted-foreground">
                of {formatINR(data.summary.total_assets_all, true)}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Breakdown Bar across all Gold Types */}
      {data && data.summary.by_type.length > 0 && (
        <Card className="py-4">
          <CardHeader className="pb-2 pt-0">
            <CardTitle className="text-sm">Gold Allocation Breakdown</CardTitle>
            <CardDescription className="text-xs">
              Distribution across all recorded gold categories (total{" "}
              {formatINR(data.summary.all_gold_value, true)})
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pb-0">
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
              {data.summary.by_type.map((row) => (
                <button
                  key={row.gold_type}
                  type="button"
                  title={`${row.gold_type}: ${formatINR(row.current_value, true)} (${row.share_pct}%)`}
                  onClick={() =>
                    setSelectedType(selectedType === row.gold_type ? "All" : row.gold_type)
                  }
                  className="h-full cursor-pointer transition-opacity hover:opacity-85"
                  style={{
                    width: `${row.share_pct}%`,
                    backgroundColor: TYPE_COLORS[row.gold_type] ?? "#8c938c",
                  }}
                />
              ))}
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs">
              {data.summary.by_type.map((row) => (
                <button
                  key={row.gold_type}
                  type="button"
                  onClick={() =>
                    setSelectedType(selectedType === row.gold_type ? "All" : row.gold_type)
                  }
                  className={`flex cursor-pointer items-center gap-2 transition-opacity ${
                    selectedType !== "All" && selectedType !== row.gold_type
                      ? "opacity-45"
                      : "opacity-100"
                  }`}
                >
                  <span
                    className="inline-block size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: TYPE_COLORS[row.gold_type] ?? "#8c938c" }}
                  />
                  <span className="font-medium">{row.gold_type}</span>
                  <span className="font-mono tabular-nums text-muted-foreground">
                    {formatINR(row.current_value, true)} ({row.share_pct}%)
                  </span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {FILTER_CATEGORIES.map((cat) => {
          const count = countsByType.get(cat) ?? 0;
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

      {/* Ledger Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Gold Assets Ledger</CardTitle>
          <CardDescription>
            Gold SGB, ETF, Mutual Fund &amp; Digital Gold count under Liquid assets; Physical Gold,
            Jewellery &amp; Other count under Policies &amp; other assets on your balance sheet.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              Loading gold holdings...
            </div>
          ) : !data || data.holdings.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed py-12 text-center">
              <p className="text-sm font-medium">
                {selectedType === "All"
                  ? "No gold holdings recorded yet"
                  : `No ${selectedType} holdings recorded`}
              </p>
              <p className="max-w-sm text-xs text-muted-foreground">
                Add your Gold SGBs, physical coins/bars, jewellery, or Gold ETFs to include them in
                your Total Assets calculation.
              </p>
              <Button type="button" size="sm" onClick={openAddDialog}>
                <Plus className="size-3.5" />
                Add Gold Holding
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Asset Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Purity</TableHead>
                  <TableHead className="text-right">Weight</TableHead>
                  <TableHead className="text-right">Invested</TableHead>
                  <TableHead className="text-right">Current Value</TableHead>
                  <TableHead className="text-right">Gain / Loss</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="font-mono text-xs tabular-nums">
                {data.holdings.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-sans">
                      <div className="font-semibold">{item.name}</div>
                      {item.purchase_date && (
                        <div className="text-[11px] text-muted-foreground">
                          Purchased {item.purchase_date}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-sans">
                      <Badge variant="outline" className="text-[10px] font-medium">
                        <span
                          className="mr-1.5 inline-block size-2 rounded-full"
                          style={{ backgroundColor: TYPE_COLORS[item.gold_type] ?? "#8c938c" }}
                        />
                        {item.gold_type}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-sans text-xs text-muted-foreground">
                      {item.purity || "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div>{formatGrams(item.weight_grams)}</div>
                      {item.value_per_gram !== null && (
                        <div className="text-[10px] text-muted-foreground">
                          ₹{Math.round(item.value_per_gram).toLocaleString("en-IN")}/g
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {item.invested_amount > 0 ? formatINR(item.invested_amount, true) : "—"}
                    </TableCell>
                    <TableCell className="text-right font-bold">
                      {formatINR(item.current_value, true)}
                    </TableCell>
                    <TableCell className="text-right">
                      {item.invested_amount > 0 ? (
                        <div
                          className={
                            item.unrealized_gain >= 0 ? "text-emerald-700" : "text-[#c35b3f]"
                          }
                        >
                          <div className="font-semibold">
                            {item.unrealized_gain >= 0 ? "+" : ""}
                            {formatINR(item.unrealized_gain, true)}
                          </div>
                          <div className="text-[10px]">
                            {item.gain_pct >= 0 ? "+" : ""}
                            {formatPct(item.gain_pct)}
                          </div>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell
                      className="max-w-[200px] truncate font-sans text-[11px] text-muted-foreground"
                      title={item.notes || undefined}
                    >
                      {item.notes || "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={`Edit ${item.name}`}
                          onClick={() => openEditDialog(item)}
                        >
                          <Pencil className="size-3.5 text-muted-foreground" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={`Delete ${item.name}`}
                          onClick={() => handleDelete(item)}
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

      {/* Add / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogHeader>
          <DialogTitle>{editingId !== null ? "Edit Gold Holding" : "Add Gold Holding"}</DialogTitle>
          <DialogDescription>
            Record details for Total Assets tracking. Balance sheet bucket:{" "}
            <span className="font-medium text-foreground">{getBucketLabel(form.gold_type)}</span>.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="gold-name">Asset Name</Label>
            <Input
              id="gold-name"
              required
              placeholder="e.g., RBI SGB 2029-VI, 24K Gold Coins, Wedding Necklace, Gold BeES"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="gold-type">Gold Type</Label>
              <select
                id="gold-type"
                className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
                value={form.gold_type}
                onChange={(e) => {
                  const nextType = e.target.value as GoldType;
                  setForm({
                    ...form,
                    gold_type: nextType,
                    purity:
                      editingId === null ? defaultPurityForType(nextType) : form.purity,
                  });
                }}
              >
                {GOLD_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="gold-purity">Purity</Label>
              <select
                id="gold-purity"
                className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
                value={PURITY_OPTIONS.includes(form.purity) ? form.purity : "24K (999)"}
                onChange={(e) => setForm({ ...form, purity: e.target.value })}
              >
                {PURITY_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="gold-weight">Weight (grams, optional)</Label>
              <Input
                id="gold-weight"
                type="number"
                step="0.01"
                min="0"
                placeholder="e.g., 50"
                className="font-mono"
                value={form.weight_grams}
                onChange={(e) => setForm({ ...form, weight_grams: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="gold-date">Purchase Date (optional)</Label>
              <Input
                id="gold-date"
                type="date"
                value={form.purchase_date}
                onChange={(e) => setForm({ ...form, purchase_date: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="gold-invested">Invested / Cost (₹)</Label>
              <Input
                id="gold-invested"
                type="number"
                step="1"
                min="0"
                placeholder="0 if gifted/inherited"
                className="font-mono"
                value={form.invested_amount}
                onChange={(e) => setForm({ ...form, invested_amount: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="gold-current">Current Value (₹)</Label>
              <Input
                id="gold-current"
                type="number"
                step="1"
                min="0"
                required
                placeholder="e.g., 420000"
                className="font-mono"
                value={form.current_value}
                onChange={(e) => setForm({ ...form, current_value: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="gold-notes">Notes (optional)</Label>
            <Input
              id="gold-notes"
              placeholder="Locker location, folio/ISIN, maturity date, making charges..."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : editingId !== null ? "Save Changes" : "Add Gold Holding"}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </div>
  );
}
