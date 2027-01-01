"use client";

import { AssetClassLedger, type AssetClassOption } from "@/components/asset-class-ledger";

const CASH_CLASSES: AssetClassOption[] = [
  {
    value: "Cash",
    label: "Cash",
    defaultSource: "Bank Account",
    defaultExpenseRatioPct: 0,
    defaultReturnPct: 3.5,
    placeholder: "e.g., HDFC Savings Account, Emergency Cash Reserve",
  },
  {
    value: "Fixed Deposit",
    label: "Fixed Deposit",
    defaultSource: "Bank FD",
    defaultExpenseRatioPct: 0,
    defaultReturnPct: 7.0,
    placeholder: "e.g., SBI 1-Year Fixed Deposit, ICICI Sweep FD",
  },
];

export default function CashPage() {
  return (
    <AssetClassLedger
      eyebrow="Liquidity & Cash Reserves"
      title="Cash & Fixed Deposits"
      description="Track bank balances, emergency cash reserves, and fixed deposits alongside your unallocated surplus cash."
      tableTitle="Cash & FD Ledger"
      tableDescription="Liquid cash balances and fixed deposit positions included in your Balance Sheet."
      addLabel="Add Cash / FD"
      emptyTitle="No cash or fixed deposit entries yet"
      emptyDescription="Record savings accounts, sweep-in cash, or bank FDs here to track total liquidity on your dashboard and pie chart."
      classes={CASH_CLASSES}
      showFilterPills
      showSubBreakdown
      showPlanTypeBadge={false}
      showSurplusCashBanner
    />
  );
}
