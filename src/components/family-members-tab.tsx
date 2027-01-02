"use client";

import * as React from "react";
import { Mail, Pencil, Phone, Plus, Save, Shield, Trash2, Users } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import {
  api,
  type FamilyMemberRecord,
  type FamilyRelationship,
} from "@/lib/api";

const RELATIONSHIPS: FamilyRelationship[] = [
  "Spouse",
  "Child",
  "Parent",
  "Sibling",
  "HUF",
  "Other",
];

interface MemberFormState {
  full_name: string;
  relationship: FamilyRelationship;
  email: string;
  phone: string;
  pan_masked: string;
  tax_bracket_pct: string;
  notes: string;
}

const EMPTY_FORM: MemberFormState = {
  full_name: "",
  relationship: "Spouse",
  email: "",
  phone: "",
  pan_masked: "",
  tax_bracket_pct: "30",
  notes: "",
};

export function FamilyMembersTab() {
  const [members, setMembers] = React.useState<FamilyMemberRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [editingMember, setEditingMember] = React.useState<FamilyMemberRecord | null>(null);
  const [form, setForm] = React.useState<MemberFormState>(EMPTY_FORM);
  const [saving, setSaving] = React.useState(false);

  const loadMembers = React.useCallback(async () => {
    try {
      const rows = await api.listFamilyMembers();
      setMembers(rows);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load family members");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  const openCreate = () => {
    setEditingMember(null);
    setForm(EMPTY_FORM);
    setSheetOpen(true);
  };

  const openEdit = (member: FamilyMemberRecord) => {
    setEditingMember(member);
    setForm({
      full_name: member.full_name,
      relationship: member.relationship,
      email: member.email ?? "",
      phone: member.phone ?? "",
      pan_masked: member.pan_masked ?? "",
      tax_bracket_pct: String(member.tax_bracket_pct ?? 30),
      notes: member.notes ?? "",
    });
    setSheetOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.full_name.trim()) {
      toast.error("Full name is required.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        full_name: form.full_name.trim(),
        relationship: form.relationship,
        email: form.email.trim(),
        phone: form.phone.trim(),
        pan_masked: form.pan_masked.trim().toUpperCase(),
        tax_bracket_pct: Number(form.tax_bracket_pct) || 0,
        notes: form.notes.trim(),
      };
      if (editingMember) {
        const updated = await api.updateFamilyMember(editingMember.id, payload);
        setMembers((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
        toast.success(`Updated ${updated.full_name}`);
      } else {
        const created = await api.createFamilyMember(payload);
        setMembers((prev) => [...prev, created]);
        toast.success(`Added ${created.full_name} to family members`);
      }
      setSheetOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save family member");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (member: FamilyMemberRecord) => {
    try {
      await api.deleteFamilyMember(member.id);
      setMembers((prev) => prev.filter((m) => m.id !== member.id));
      toast.success(`Removed ${member.full_name}. Linked items remain assigned to Self.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete family member");
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="size-4 text-primary" />
              Family Members
            </CardTitle>
            <CardDescription>
              Add household members here so you can tag linked accounts, investments, assets, and
              liabilities to them.
            </CardDescription>
          </div>
          <Button type="button" size="sm" onClick={openCreate}>
            <Plus className="size-4" />
            Add Family Member
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading family members...</p>
          ) : members.length === 0 ? (
            <div className="rounded-xl border border-dashed p-8 text-center space-y-2">
              <Users className="mx-auto size-8 text-muted-foreground/60" />
              <p className="text-sm font-medium text-foreground">No family members added yet</p>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Add spouse, children, parents, or an HUF entity to track who owns each bank
                account, investment, property, vehicle, or loan.
              </p>
              <div className="pt-2">
                <Button type="button" size="sm" variant="outline" onClick={openCreate}>
                  <Plus className="size-4" />
                  Add First Family Member
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {members.map((member) => {
                const totalLinked =
                  member.linked_accounts_count +
                  member.linked_assets_count +
                  member.linked_liabilities_count;
                return (
                  <div
                    key={member.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border bg-card p-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-semibold text-foreground truncate">
                              {member.full_name}
                            </p>
                            <Badge variant="secondary" className="text-[10px]">
                              {member.relationship}
                            </Badge>
                          </div>
                          <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                            Tax slab: {member.tax_bracket_pct}%
                            {member.pan_masked ? ` · PAN: ${member.pan_masked}` : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="size-8"
                            onClick={() => openEdit(member)}
                            aria-label={`Edit ${member.full_name}`}
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="size-8 text-destructive hover:text-destructive"
                            onClick={() => handleDelete(member)}
                            aria-label={`Delete ${member.full_name}`}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </div>

                      {(member.email || member.phone) && (
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          {member.email && (
                            <span className="inline-flex items-center gap-1">
                              <Mail className="size-3" />
                              {member.email}
                            </span>
                          )}
                          {member.phone && (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="size-3" />
                              {member.phone}
                            </span>
                          )}
                        </div>
                      )}

                      {member.notes && (
                        <p className="text-xs text-muted-foreground line-clamp-2">{member.notes}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t pt-2.5 text-[11px] text-muted-foreground">
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {member.linked_accounts_count} accounts
                      </Badge>
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {member.linked_assets_count} assets/investments
                      </Badge>
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {member.linked_liabilities_count} liabilities
                      </Badge>
                      {totalLinked === 0 && (
                        <span className="ml-auto text-[10px] italic">Not linked yet</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="w-full overflow-y-auto p-6 gap-0 sm:max-w-md">
          <SheetHeader className="p-0 pb-4 pr-6">
            <SheetTitle>
              {editingMember ? `Edit ${editingMember.full_name}` : "Add Family Member"}
            </SheetTitle>
            <SheetDescription>
              Store household member details to assign accounts, investments, assets, and
              liabilities.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="fm-name">Full Name</Label>
              <Input
                id="fm-name"
                required
                placeholder="e.g. Ananya Sharma"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="fm-rel">Relationship</Label>
                <select
                  id="fm-rel"
                  className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
                  value={form.relationship}
                  onChange={(e) =>
                    setForm({ ...form, relationship: e.target.value as FamilyRelationship })
                  }
                >
                  {RELATIONSHIPS.map((rel) => (
                    <option key={rel} value={rel}>
                      {rel}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="fm-tax">Tax Slab (%)</Label>
                <Input
                  id="fm-tax"
                  type="number"
                  min={0}
                  max={45}
                  step="0.5"
                  value={form.tax_bracket_pct}
                  onChange={(e) => setForm({ ...form, tax_bracket_pct: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="fm-email">Email</Label>
                <Input
                  id="fm-email"
                  type="email"
                  placeholder="Optional"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="fm-phone">Phone</Label>
                <Input
                  id="fm-phone"
                  type="tel"
                  placeholder="Optional"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="fm-pan" className="flex items-center gap-1.5">
                <Shield className="size-3.5 text-muted-foreground" />
                Masked PAN / Tax ID
              </Label>
              <Input
                id="fm-pan"
                placeholder="e.g. ABCDE****F (optional)"
                value={form.pan_masked}
                onChange={(e) => setForm({ ...form, pan_masked: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="fm-notes">Notes</Label>
              <Textarea
                id="fm-notes"
                rows={3}
                placeholder="e.g. Joint holder on HDFC demat, minor PPF guardian, etc."
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>

            <SheetFooter className="mt-6 flex-row justify-end gap-2 p-0">
              <Button type="button" variant="ghost" onClick={() => setSheetOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                <Save className="size-4" />
                {saving ? "Saving..." : editingMember ? "Save Changes" : "Add Member"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
