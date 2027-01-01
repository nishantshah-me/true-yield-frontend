"use client";

import { AssetClassLedger, type AssetClassOption } from "@/components/asset-class-ledger";

const MF_CLASSES: AssetClassOption[] = [
  {
    value: "Mutual Fund",
    label: "Mutual Fund",
    defaultSource: "CAMS / MFCentral",
    defaultPlanType: "Direct",
    defaultExpenseRatioPct: 0.6,
    defaultReturnPct: 14.5,
    placeholder: "e.g., Parag Parikh Flexi Cap Fund (Direct)",
  },
];

export default function MutualFundsPage() {
  return (
    <AssetClassLedger
      eyebrow="Managed Funds & Expense Audit"
      title="Mutual Funds"
      description="Monitor equity, hybrid, and debt mutual funds with net post-expense XIRR and Direct vs Regular drag tracking."
      tableTitle="Mutual Funds Ledger"
      tableDescription="Sources: CAMS / MFCentral, Zerodha Coin & Manual Ledger."
      addLabel="Add Mutual Fund"
      emptyTitle="No mutual funds recorded yet"
      emptyDescription="Add your Direct or Regular mutual fund folios to audit expense drag and compare net XIRR against your benchmark."
      classes={MF_CLASSES}
      showPlanTypeBadge
    />
  );
}
