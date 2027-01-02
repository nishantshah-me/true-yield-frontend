"use client";

import * as React from "react";
import { Layers, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";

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
import { Textarea } from "@/components/ui/textarea";
import { api, type SectorMasterItem } from "@/lib/api";

const DEFAULT_FORM = {
  name: "",
  description: "",
  benchmark_pe: 25,
  benchmark_roce_pct: 18,
  benchmark_ebitda_margin_pct: 20,
};

export default function SectorMasterPage() {
  const [sectors, setSectors] = React.useState<SectorMasterItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<number | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [form, setForm] = React.useState(DEFAULT_FORM);

  const loadSectors = React.useCallback(async () => {
    try {
      const list = await api.listSectorMaster();
      setSectors(list);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load Sector Master");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadSectors();
  }, [loadSectors]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sectors;
    return sectors.filter((s) =>
      `${s.name} ${s.description}`.toLowerCase().includes(q)
    );
  }, [sectors, search]);

  const openCreate = () => {
    setEditingId(null);
    setForm(DEFAULT_FORM);
    setSheetOpen(true);
  };

  const openEdit = (item: SectorMasterItem) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      description: item.description,
      benchmark_pe: item.benchmark_pe,
      benchmark_roce_pct: item.benchmark_roce_pct,
      benchmark_ebitda_margin_pct: item.benchmark_ebitda_margin_pct,
    });
    setSheetOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      if (editingId !== null) {
        await api.updateSectorMaster(editingId, {
          ...form,
          name: form.name.trim(),
        });
        toast.success(`Updated sector ${form.name.trim()}`);
      } else {
        await api.createSectorMaster({
          ...form,
          name: form.name.trim(),
        });
        toast.success(`Added sector ${form.name.trim()}`);
      }
      setSheetOpen(false);
      await loadSectors();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save sector");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: SectorMasterItem) => {
    try {
      await api.deleteSectorMaster(item.id);
      setSectors((prev) => prev.filter((s) => s.id !== item.id));
      toast.success(`Removed sector ${item.name}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove sector");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Others · Industry &amp; Benchmark Catalog
          </p>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Layers className="size-6 text-primary" />
            Sector Master
          </h1>
          <p className="text-sm text-muted-foreground">
            Centralized list of industry sectors and valuation benchmarks (P/E, ROCE %, EBITDA
            Margin %) used across Stocks and Stocks Master.
          </p>
        </div>
        <Button type="button" onClick={openCreate}>
          <Plus className="size-4" />
          Add Sector
        </Button>
      </div>

      <div className="flex items-center justify-end">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search sector..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8 pl-8 text-xs"
          />
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Master Sectors ({filtered.length})</CardTitle>
          <CardDescription>
            Standardized sectors auto-sync when new stocks are added and provide autocomplete
            suggestions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              Loading Sector Master...
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No sectors match your search.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sector</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Benchmark P/E</TableHead>
                  <TableHead className="text-right">Benchmark ROCE</TableHead>
                  <TableHead className="text-right">Benchmark EBITDA %</TableHead>
                  <TableHead className="text-right">Master Stocks</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="font-mono text-xs tabular-nums">
                {filtered.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-sans font-semibold">{s.name}</TableCell>
                    <TableCell className="font-sans text-muted-foreground max-w-xs truncate">
                      {s.description || "—"}
                    </TableCell>
                    <TableCell className="text-right">{s.benchmark_pe.toFixed(1)}x</TableCell>
                    <TableCell className="text-right">{s.benchmark_roce_pct.toFixed(1)}%</TableCell>
                    <TableCell className="text-right">
                      {s.benchmark_ebitda_margin_pct.toFixed(1)}%
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant="secondary" className="text-[10px]">
                        {s.stock_count}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="size-7"
                          onClick={() => openEdit(s)}
                          aria-label={`Edit ${s.name}`}
                        >
                          <Pencil className="size-3.5 text-muted-foreground" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="size-7"
                          onClick={() => void handleDelete(s)}
                          aria-label={`Delete ${s.name}`}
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

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="w-full p-6 sm:max-w-md">
          <SheetHeader className="p-0 pb-4">
            <SheetTitle>{editingId !== null ? "Edit Sector" : "Add Sector to Master"}</SheetTitle>
            <SheetDescription>
              Define sector name and quantitative peer benchmarks.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSave} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="sec-name">Sector Name</Label>
              <Input
                id="sec-name"
                required
                placeholder="e.g., Specialty Chemicals"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="sec-desc">Description</Label>
              <Textarea
                id="sec-desc"
                rows={2}
                placeholder="Key sub-industries, business characteristics..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="sec-pe">Bench P/E</Label>
                <Input
                  id="sec-pe"
                  type="number"
                  step="0.5"
                  min={1}
                  className="font-mono"
                  value={form.benchmark_pe}
                  onChange={(e) => setForm({ ...form, benchmark_pe: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="sec-roce">ROCE %</Label>
                <Input
                  id="sec-roce"
                  type="number"
                  step="0.5"
                  min={0}
                  className="font-mono"
                  value={form.benchmark_roce_pct}
                  onChange={(e) =>
                    setForm({ ...form, benchmark_roce_pct: Number(e.target.value) })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="sec-ebitda">EBITDA %</Label>
                <Input
                  id="sec-ebitda"
                  type="number"
                  step="0.5"
                  min={0}
                  className="font-mono"
                  value={form.benchmark_ebitda_margin_pct}
                  onChange={(e) =>
                    setForm({ ...form, benchmark_ebitda_margin_pct: Number(e.target.value) })
                  }
                />
              </div>
            </div>

            <SheetFooter className="mt-6 flex-row justify-end gap-2 p-0">
              <Button type="button" variant="ghost" onClick={() => setSheetOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : editingId !== null ? "Save Changes" : "Add Sector"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
