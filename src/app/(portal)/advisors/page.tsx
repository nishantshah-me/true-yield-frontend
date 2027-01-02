"use client";

import * as React from "react";
import { Lock, Pencil, Plus, Save, Search, ShieldCheck, Trash2 } from "lucide-react";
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
import { api, type AdvisorSummary } from "@/lib/api";

interface AdvisorFormState {
  full_name: string;
  email: string;
  password: string;
  is_active: boolean;
}

const EMPTY_FORM: AdvisorFormState = {
  full_name: "",
  email: "",
  password: "",
  is_active: true,
};

export default function AdvisorsPage() {
  const { user, refreshUser } = useAuth();
  const [advisors, setAdvisors] = React.useState<AdvisorSummary[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [editingAdvisor, setEditingAdvisor] = React.useState<AdvisorSummary | null>(null);
  const [form, setForm] = React.useState<AdvisorFormState>(EMPTY_FORM);
  const [saving, setSaving] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<AdvisorSummary | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const loadAdvisors = React.useCallback(async () => {
    try {
      const rows = await api.listAdvisors();
      setAdvisors(rows);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load advisors");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (user?.role === "advisor") {
      void loadAdvisors();
    } else {
      setLoading(false);
    }
  }, [user?.role, loadAdvisors]);

  if (user?.role !== "advisor") {
    return (
      <Card className="mx-auto max-w-lg">
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <Lock className="size-8 text-muted-foreground" />
          <h1 className="text-lg font-semibold">Advisor Access Only</h1>
          <p className="text-sm text-muted-foreground">
            Advisor management is restricted to advisor accounts.
          </p>
        </CardContent>
      </Card>
    );
  }

  const filtered = advisors.filter((a) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return a.full_name.toLowerCase().includes(q) || a.email.toLowerCase().includes(q);
  });

  const activeCount = advisors.filter((a) => a.is_active).length;

  const openCreate = () => {
    setEditingAdvisor(null);
    setForm(EMPTY_FORM);
    setSheetOpen(true);
  };

  const openEdit = (advisor: AdvisorSummary) => {
    setEditingAdvisor(advisor);
    setForm({
      full_name: advisor.full_name,
      email: advisor.email,
      password: "",
      is_active: advisor.is_active,
    });
    setSheetOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingAdvisor) {
        const updated = await api.updateAdvisor(editingAdvisor.id, {
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          is_active: form.is_active,
          ...(form.password.trim() ? { new_password: form.password.trim() } : {}),
        });
        setAdvisors((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
        if (updated.id === user.id) {
          await refreshUser();
        }
        toast.success(`Updated advisor ${updated.full_name}`);
      } else {
        const created = await api.createAdvisor({
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          password: form.password,
        });
        setAdvisors((prev) => [...prev, created]);
        toast.success(`Added advisor ${created.full_name}`);
      }
      setSheetOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save advisor");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteAdvisor(deleteTarget.id);
      setAdvisors((prev) => prev.filter((a) => a.id !== deleteTarget.id));
      toast.success(`Deleted advisor ${deleteTarget.full_name}`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete advisor");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <ShieldCheck className="size-6 text-primary" />
            Advisors
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage advisor accounts. Each advisor signs in to manage their own provisioned clients.
          </p>
        </div>
        <Button type="button" onClick={openCreate}>
          <Plus className="size-4" />
          Add Advisor
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Advisors</CardDescription>
            <CardTitle className="font-mono text-2xl">{advisors.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active Advisors</CardDescription>
            <CardTitle className="font-mono text-2xl text-emerald-700 dark:text-emerald-400">
              {activeCount}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">Advisor Directory</CardTitle>
            <CardDescription>
              Create new advisors, update credentials, or toggle account access.
            </CardDescription>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
            <Input
              placeholder="Search name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8"
            />
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading advisors...</p>
          ) : filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
              No advisors match your search.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Advisor</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Clients Owned</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((advisor) => {
                    const isSelf = advisor.id === user.id;
                    return (
                      <TableRow key={advisor.id}>
                        <TableCell className="font-semibold">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span>{advisor.full_name}</span>
                            {advisor.is_cio && (
                              <Badge
                                variant="default"
                                className="text-[10px]"
                                title="Chief Investing Officer (Main Advisor)"
                              >
                                CIO · Chief Investing Officer
                              </Badge>
                            )}
                            {isSelf && (
                              <Badge variant="outline" className="text-[10px]">
                                You
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {advisor.email}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="font-mono text-xs">
                            {advisor.client_count}{" "}
                            {advisor.client_count === 1 ? "client" : "clients"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={advisor.is_active ? "secondary" : "destructive"}>
                            {advisor.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="size-8"
                              onClick={() => openEdit(advisor)}
                              aria-label={`Edit ${advisor.full_name}`}
                            >
                              <Pencil className="size-3.5" />
                            </Button>
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="size-8 text-destructive hover:text-destructive"
                              disabled={isSelf || advisor.is_cio}
                              onClick={() => setDeleteTarget(advisor)}
                              aria-label={`Delete ${advisor.full_name}`}
                              title={
                                advisor.is_cio
                                  ? "CIO (Chief Investing Officer) cannot be deleted"
                                  : isSelf
                                    ? "Cannot delete your own account"
                                    : "Delete advisor"
                              }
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

      {/* Create / Edit Advisor Sheet */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="w-full overflow-y-auto p-6 gap-0 sm:max-w-md">
          <SheetHeader className="p-0 pb-4 pr-6">
            <SheetTitle>
              {editingAdvisor ? `Edit ${editingAdvisor.full_name}` : "Add New Advisor"}
            </SheetTitle>
            <SheetDescription>
              {editingAdvisor
                ? "Update advisor profile, password, or active status."
                : "Create a new advisor account with its own isolated client roster."}
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="adv-name">Full Name</Label>
              <Input
                id="adv-name"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="adv-email">Email</Label>
              <Input
                id="adv-email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="adv-password">
                {editingAdvisor
                  ? "Reset Password (leave blank to keep current)"
                  : "Initial Password (min 8 chars)"}
              </Label>
              <Input
                id="adv-password"
                type="password"
                minLength={editingAdvisor && !form.password ? undefined : 8}
                required={!editingAdvisor}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>

            {editingAdvisor && (
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <Label htmlFor="adv-active" className="text-sm font-medium">
                    Account Active
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {editingAdvisor.is_cio
                      ? "CIO (Chief Investing Officer) account cannot be blocked."
                      : "Deactivating blocks advisor sign-in."}
                  </p>
                </div>
                <Switch
                  id="adv-active"
                  checked={form.is_active}
                  disabled={editingAdvisor.id === user.id || editingAdvisor.is_cio}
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
                {saving ? "Saving..." : editingAdvisor ? "Save Changes" : "Create Advisor"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      {/* Delete Confirmation Dialog */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogHeader>
          <DialogTitle>Delete Advisor Account?</DialogTitle>
          <DialogDescription>
            This deletes <strong>{deleteTarget?.full_name}</strong> ({deleteTarget?.email}). Any
            clients provisioned by this advisor will be unassigned.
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
            {deleting ? "Deleting..." : "Delete Advisor"}
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}
