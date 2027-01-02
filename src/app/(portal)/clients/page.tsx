"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Lock,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth-provider";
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api, type ClientSummary } from "@/lib/api";

const RISK_PROFILES = ["Conservative", "Balanced Growth", "Aggressive Growth", "Capital Preservation"];

interface ClientFormState {
  full_name: string;
  email: string;
  password: string;
  phone: string;
  city: string;
  risk_profile: string;
  tax_bracket_pct: number;
  fd_benchmark_pct: number;
  equity_hurdle_pct: number;
  is_active: boolean;
}

const EMPTY_CLIENT_FORM: ClientFormState = {
  full_name: "",
  email: "",
  password: "",
  phone: "",
  city: "Mumbai",
  risk_profile: "Balanced Growth",
  tax_bracket_pct: 30,
  fd_benchmark_pct: 7.0,
  equity_hurdle_pct: 15.0,
  is_active: true,
};

export default function ClientsPage() {
  const { user, clients, activeClientId, setActiveClientId, refreshClients } = useAuth();
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [editingClient, setEditingClient] = React.useState<ClientSummary | null>(null);
  const [form, setForm] = React.useState<ClientFormState>(EMPTY_CLIENT_FORM);
  const [saving, setSaving] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<ClientSummary | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  if (user?.role !== "advisor") {
    return (
      <Card className="mx-auto max-w-lg">
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <Lock className="size-8 text-muted-foreground" />
          <h1 className="text-lg font-semibold">Advisor Access Only</h1>
          <p className="text-sm text-muted-foreground">
            Client directory management is restricted to advisor accounts.
          </p>
        </CardContent>
      </Card>
    );
  }

  const filteredClients = clients.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.full_name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.client_code.toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q)
    );
  });

  const activeCount = clients.filter((c) => c.is_active).length;

  const openCreate = () => {
    setEditingClient(null);
    setForm(EMPTY_CLIENT_FORM);
    setSheetOpen(true);
  };

  const openEdit = (client: ClientSummary) => {
    setEditingClient(client);
    setForm({
      full_name: client.full_name,
      email: client.email,
      password: "",
      phone: client.phone ?? "",
      city: client.city ?? "Mumbai",
      risk_profile: client.risk_profile ?? "Balanced Growth",
      tax_bracket_pct: client.tax_bracket_pct,
      fd_benchmark_pct: client.fd_benchmark_pct,
      equity_hurdle_pct: client.equity_hurdle_pct,
      is_active: client.is_active,
    });
    setSheetOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingClient) {
        await api.updateClient(editingClient.id, {
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          city: form.city.trim(),
          risk_profile: form.risk_profile,
          tax_bracket_pct: Number(form.tax_bracket_pct),
          fd_benchmark_pct: Number(form.fd_benchmark_pct),
          equity_hurdle_pct: Number(form.equity_hurdle_pct),
          is_active: form.is_active,
          ...(form.password.trim() ? { new_password: form.password.trim() } : {}),
        });
        toast.success(`Updated client ${form.full_name.trim()}`);
      } else {
        const created = await api.provisionClient({
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          password: form.password,
          phone: form.phone.trim(),
          city: form.city.trim(),
          risk_profile: form.risk_profile,
          tax_bracket_pct: Number(form.tax_bracket_pct),
          fd_benchmark_pct: Number(form.fd_benchmark_pct),
          equity_hurdle_pct: Number(form.equity_hurdle_pct),
        });
        setActiveClientId(created.id);
        toast.success(`Created client ${created.full_name}`);
      }
      await refreshClients();
      setSheetOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save client");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteClient(deleteTarget.id);
      toast.success(`Deleted client ${deleteTarget.full_name}`);
      setDeleteTarget(null);
      await refreshClients();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete client");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Users className="size-6 text-primary" />
            Clients
          </h1>
          <p className="text-sm text-muted-foreground">
            Create, edit, reset passwords, and manage all provisioned client workspaces.
          </p>
        </div>
        <Button type="button" onClick={openCreate}>
          <Plus className="size-4" />
          Add Client
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Clients</CardDescription>
            <CardTitle className="font-mono text-2xl">{clients.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active Accounts</CardDescription>
            <CardTitle className="font-mono text-2xl text-emerald-700 dark:text-emerald-400">
              {activeCount}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">Client Directory</CardTitle>
            <CardDescription>
              Switch active workspace or manage client profile, benchmarks, and credentials.
            </CardDescription>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
            <Input
              placeholder="Search name, email, code, city..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8"
            />
          </div>
        </CardHeader>
        <CardContent>
          {filteredClients.length === 0 ? (
            <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
              {clients.length === 0
                ? "No clients provisioned yet. Click Add Client to create one."
                : "No clients match your search."}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Client</TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead>City &amp; Contact</TableHead>
                    <TableHead>Risk &amp; Tax</TableHead>
                    <TableHead>Benchmarks</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredClients.map((client) => {
                    const isCurrent = client.id === activeClientId;
                    return (
                      <TableRow key={client.id}>
                        <TableCell>
                          <div className="font-semibold flex items-center gap-2">
                            <span>{client.full_name}</span>
                            {isCurrent && (
                              <Badge variant="default" className="text-[10px]">
                                Active View
                              </Badge>
                            )}
                          </div>
                          <div className="text-xs text-muted-foreground">{client.email}</div>
                        </TableCell>
                        <TableCell className="font-mono text-xs">{client.client_code}</TableCell>
                        <TableCell className="text-xs">
                          <div>{client.city || "—"}</div>
                          {client.phone && (
                            <div className="text-muted-foreground">{client.phone}</div>
                          )}
                        </TableCell>
                        <TableCell className="text-xs">
                          <div>{client.risk_profile}</div>
                          <div className="font-mono text-muted-foreground">
                            Tax {client.tax_bracket_pct}%
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          <div>FD {client.fd_benchmark_pct}%</div>
                          <div className="text-muted-foreground">
                            Equity {client.equity_hurdle_pct}%
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={client.is_active ? "secondary" : "destructive"}>
                            {client.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1">
                            {!isCurrent && (
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setActiveClientId(client.id);
                                  toast.success(`Switched to ${client.full_name}`);
                                  router.push("/dashboard");
                                }}
                                title="Open client dashboard"
                              >
                                <UserCheck className="size-3.5" />
                                <ArrowRight className="size-3" />
                              </Button>
                            )}
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="size-8"
                              onClick={() => openEdit(client)}
                              aria-label={`Edit ${client.full_name}`}
                            >
                              <Pencil className="size-3.5" />
                            </Button>
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="size-8 text-destructive hover:text-destructive"
                              onClick={() => setDeleteTarget(client)}
                              aria-label={`Delete ${client.full_name}`}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create / Edit Client Sheet */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="w-full overflow-y-auto p-6 gap-0 sm:max-w-lg">
          <SheetHeader className="p-0 pb-4 pr-6">
            <SheetTitle>
              {editingClient ? `Edit ${editingClient.full_name}` : "Add New Client"}
            </SheetTitle>
            <SheetDescription>
              {editingClient
                ? "Update client details, benchmarks, account status, or reset their password."
                : "Provision a private advisory workspace for a client."}
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="cl-name">Full Name</Label>
                <Input
                  id="cl-name"
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="cl-email">Email</Label>
                <Input
                  id="cl-email"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="cl-phone">Phone</Label>
                <Input
                  id="cl-phone"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="cl-city">City</Label>
                <Input
                  id="cl-city"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="cl-password">
                {editingClient ? "Reset Password (leave blank to keep current)" : "Initial Password (min 8 chars)"}
              </Label>
              <Input
                id="cl-password"
                type="password"
                minLength={editingClient && !form.password ? undefined : 8}
                required={!editingClient}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="cl-risk">Risk Profile</Label>
                <select
                  id="cl-risk"
                  className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
                  value={form.risk_profile}
                  onChange={(e) => setForm({ ...form, risk_profile: e.target.value })}
                >
                  {RISK_PROFILES.map((rp) => (
                    <option key={rp} value={rp}>
                      {rp}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="cl-tax">Tax Slab (%)</Label>
                <Input
                  id="cl-tax"
                  type="number"
                  min={0}
                  max={45}
                  step="0.5"
                  value={form.tax_bracket_pct}
                  onChange={(e) => setForm({ ...form, tax_bracket_pct: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="cl-fd">FD Benchmark (%)</Label>
                <Input
                  id="cl-fd"
                  type="number"
                  min={0}
                  max={20}
                  step="0.25"
                  value={form.fd_benchmark_pct}
                  onChange={(e) => setForm({ ...form, fd_benchmark_pct: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="cl-eq">Equity Benchmark (%)</Label>
                <Input
                  id="cl-eq"
                  type="number"
                  min={1}
                  max={50}
                  step="0.5"
                  value={form.equity_hurdle_pct}
                  onChange={(e) => setForm({ ...form, equity_hurdle_pct: Number(e.target.value) })}
                />
              </div>
            </div>

            {editingClient && (
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <Label htmlFor="cl-active" className="text-sm font-medium">
                    Account Active
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Deactivating blocks client sign-in without deleting their data.
                  </p>
                </div>
                <Switch
                  id="cl-active"
                  checked={form.is_active}
                  onCheckedChange={(checked) => setForm({ ...form, is_active: checked })}
                />
              </div>
            )}

            <SheetFooter className="mt-6 flex-row justify-end gap-2 p-0">
              <Button type="button" variant="ghost" onClick={() => setSheetOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                <Save className="size-4" />
                {saving ? "Saving..." : editingClient ? "Save Changes" : "Create Client"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      {/* Delete Confirmation Dialog */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogHeader>
          <DialogTitle>Delete Client Account?</DialogTitle>
          <DialogDescription>
            This permanently deletes <strong>{deleteTarget?.full_name}</strong> (
            {deleteTarget?.client_code}) and all their holdings, accounts, and liabilities. This
            action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="mt-4 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={deleting}
            onClick={handleConfirmDelete}
          >
            {deleting ? "Deleting..." : "Delete Client"}
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}
