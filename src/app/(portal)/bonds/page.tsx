"use client";

import { AssetClassLedger, type AssetClassOption } from "@/components/asset-class-ledger";

const BOND_CLASSES: AssetClassOption[] = [
  {
    value: "Bond",
    label: "Bond",
    defaultSource: "NSE / BSE Bond",
    defaultExpenseRatioPct: 0,
    defaultReturnPct: 7.5,
    placeholder: "e.g., RBI Floating Rate Bond, NHAI Tax-Free Bond, HDFC NCD",
  },
];

export default function BondsPage() {
  return (
    <AssetClassLedger
      eyebrow="Fixed Income & Sovereign Debt"
      title="Bonds"
      description="Track government securities, RBI floating-rate bonds, tax-free bonds, and corporate NCDs."
      tableTitle="Bonds Ledger"
      tableDescription="Fixed-income bond holdings benchmarked against your FD floor and post-tax hurdle."
      addLabel="Add Bond"
      emptyTitle="No bond holdings recorded yet"
      emptyDescription="Add government bonds, RBI floating-rate savings bonds, tax-free bonds, or corporate debentures to track fixed income allocation."
      classes={BOND_CLASSES}
      showPlanTypeBadge={false}
    />
  );
}
