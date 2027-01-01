"use client";

import { AssetClassLedger, type AssetClassOption } from "@/components/asset-class-ledger";

const OTHER_CLASSES: AssetClassOption[] = [
  {
    value: "PPF",
    label: "PPF",
    defaultSource: "SBI / Post Office PPF",
    defaultExpenseRatioPct: 0,
    defaultReturnPct: 7.1,
    placeholder: "e.g., SBI Public Provident Fund Account",
  },
  {
    value: "NPS",
    label: "NPS",
    defaultSource: "CRA / Protean",
    defaultExpenseRatioPct: 0.09,
    defaultReturnPct: 10.5,
    placeholder: "e.g., NPS Tier-I (Active Choice E/C/G)",
  },
  {
    value: "Insurance Policy",
    label: "Insurance Policy",
    defaultSource: "Policy Audit",
    defaultExpenseRatioPct: 1.8,
    defaultReturnPct: 5.5,
    placeholder: "e.g., LIC Jeevan Anand Endowment",
  },
  {
    value: "Other",
    label: "Other",
    defaultSource: "Manual Ledger",
    defaultExpenseRatioPct: 0,
    defaultReturnPct: 8.0,
    placeholder: "e.g., EPF, Sukanya Samriddhi, ESOPs, Alternative Asset",
  },
];

export default function OthersPage() {
  return (
    <AssetClassLedger
      eyebrow="Retirement, Policies & Miscellaneous"
      title="Others"
      description="Track PPF, NPS, endowment/insurance policies, and other miscellaneous assets in one place."
      tableTitle="PPF, NPS & Other Assets"
      tableDescription="Long-term retirement corpuses, policies, and alternative holdings rolled into Others on your dashboard."
      addLabel="Add Other Asset"
      emptyTitle="No PPF, NPS, or other holdings yet"
      emptyDescription="Add your PPF account, NPS Tier-I/II corpus, insurance policies, or miscellaneous assets to complete your net worth."
      classes={OTHER_CLASSES}
      showFilterPills
      showSubBreakdown
      showPlanTypeBadge={false}
    />
  );
}
