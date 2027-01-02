"use client";

import * as React from "react";
import Link from "next/link";
import { User, Users } from "lucide-react";

import { Label } from "@/components/ui/label";
import { api, type FamilyMemberRecord, type FamilyMemberSummary } from "@/lib/api";

export function FamilyMemberBadge({
  member,
  className = "",
}: {
  member?: FamilyMemberSummary | null;
  className?: string;
}) {
  if (!member) return null;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border border-primary/25 bg-primary/5 px-1.5 py-0.5 text-[10px] font-medium text-primary ${className}`}
      title={`${member.full_name} (${member.relationship})`}
    >
      <User className="size-2.5 shrink-0" />
      <span className="truncate max-w-[140px]">
        {member.full_name} · {member.relationship}
      </span>
    </span>
  );
}

interface FamilyMemberSelectProps {
  id?: string;
  label?: string;
  value: number | null;
  onChange: (memberId: number | null, member?: FamilyMemberSummary | null) => void;
  helperText?: string;
}

export function FamilyMemberSelect({
  id = "family-member",
  label = "Family Member / Owner",
  value,
  onChange,
  helperText,
}: FamilyMemberSelectProps) {
  const [members, setMembers] = React.useState<FamilyMemberRecord[]>([]);
  const [loaded, setLoaded] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    api
      .listFamilyMembers()
      .then((rows) => {
        if (active) setMembers(rows);
      })
      .catch(() => {
        // Leave empty gracefully if offline or unavailable
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id} className="flex items-center gap-1.5">
          <Users className="size-3.5 text-muted-foreground" />
          {label}
        </Label>
        <Link
          href="/settings?tab=family"
          className="text-[11px] font-medium text-primary hover:underline"
        >
          {members.length === 0 ? "+ Add member in Config" : "Manage family"}
        </Link>
      </div>
      <select
        id={id}
        className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
        value={value === null ? "" : String(value)}
        onChange={(e) => {
          const raw = e.target.value;
          if (!raw) {
            onChange(null, null);
            return;
          }
          const numId = Number(raw);
          const found = members.find((m) => m.id === numId) ?? null;
          onChange(
            numId,
            found ? { id: found.id, full_name: found.full_name, relationship: found.relationship } : null
          );
        }}
      >
        <option value="">Self (Primary Client)</option>
        {members.map((member) => (
          <option key={member.id} value={member.id}>
            {member.full_name} ({member.relationship})
          </option>
        ))}
      </select>
      {helperText && (
        <p className="text-[11px] text-muted-foreground">
          {helperText}
          {loaded && members.length === 0 ? " Add family members under Config → Family Members." : ""}
        </p>
      )}
    </div>
  );
}
