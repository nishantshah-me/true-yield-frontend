"use client";

import * as React from "react";
import Link from "next/link";
import { Landmark, Link2 } from "lucide-react";

import { Label } from "@/components/ui/label";
import { api, type AccountSummary, type AccountType } from "@/lib/api";

export function formatAccountOptionLabel(account: AccountSummary): string {
  const num = account.masked_number ? ` ${account.masked_number}` : "";
  const inst = account.institution ? ` · ${account.institution}` : "";
  return `${account.label}${num} (${account.account_type}${inst})`;
}

export function LinkedAccountBadge({
  account,
  className = "",
}: {
  account?: AccountSummary | null;
  className?: string;
}) {
  if (!account) return null;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border bg-muted/40 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground ${className}`}
      title={`${account.label} (${account.account_type})`}
    >
      <Link2 className="size-2.5 shrink-0" />
      <span className="truncate max-w-[160px]">
        {account.label}
        {account.masked_number ? ` ${account.masked_number}` : ""}
      </span>
    </span>
  );
}

interface AccountLinkSelectProps {
  id?: string;
  label?: string;
  value: number | null;
  onChange: (accountId: number | null, account?: AccountSummary | null) => void;
  preferredTypes?: AccountType[];
  helperText?: string;
}

export function AccountLinkSelect({
  id = "linked-account",
  label = "Linked Account",
  value,
  onChange,
  preferredTypes = [],
  helperText,
}: AccountLinkSelectProps) {
  const [accounts, setAccounts] = React.useState<AccountSummary[]>([]);
  const [loaded, setLoaded] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    api
      .listAccountOptions()
      .then((rows) => {
        if (active) setAccounts(rows);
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

  const { recommended, others } = React.useMemo(() => {
    if (preferredTypes.length === 0) {
      return { recommended: accounts, others: [] as AccountSummary[] };
    }
    const prefSet = new Set(preferredTypes);
    const rec: AccountSummary[] = [];
    const rest: AccountSummary[] = [];
    for (const acc of accounts) {
      if (prefSet.has(acc.account_type)) {
        rec.push(acc);
      } else {
        rest.push(acc);
      }
    }
    return { recommended: rec, others: rest };
  }, [accounts, preferredTypes]);

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id} className="flex items-center gap-1.5">
          <Landmark className="size-3.5 text-muted-foreground" />
          {label}
        </Label>
        <Link
          href="/settings?tab=accounts"
          className="text-[11px] font-medium text-primary hover:underline"
        >
          {accounts.length === 0 ? "+ Add account in Config" : "Manage accounts"}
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
          const found = accounts.find((a) => a.id === numId) ?? null;
          onChange(numId, found);
        }}
      >
        <option value="">
          {loaded && accounts.length === 0
            ? "No accounts saved yet (Config → Accounts & Vault)"
            : "Unlinked (no account selected)"}
        </option>
        {preferredTypes.length > 0 && recommended.length > 0 && (
          <optgroup label="Recommended Accounts">
            {recommended.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {formatAccountOptionLabel(acc)}
              </option>
            ))}
          </optgroup>
        )}
        {preferredTypes.length > 0 && others.length > 0 && (
          <optgroup label="Other Accounts">
            {others.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {formatAccountOptionLabel(acc)}
              </option>
            ))}
          </optgroup>
        )}
        {preferredTypes.length === 0 &&
          recommended.map((acc) => (
            <option key={acc.id} value={acc.id}>
              {formatAccountOptionLabel(acc)}
            </option>
          ))}
      </select>
      {helperText && <p className="text-[11px] text-muted-foreground">{helperText}</p>}
    </div>
  );
}
