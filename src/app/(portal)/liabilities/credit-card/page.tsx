"use client";

import {
  LiabilityCategoryLedger,
  type LiabilityTypeOption,
} from "@/components/liability-category-ledger";

const CREDIT_CARD_TYPES: LiabilityTypeOption[] = [
  {
    value: "Credit Card",
    label: "Credit Card",
    defaultLender: "HDFC Bank",
    defaultRatePct: 36.0,
    defaultMonths: 12,
    defaultTaxDeductible: false,
    placeholder: "e.g., HDFC Infinia Revolving Balance, ICICI Amazon Pay Card",
  },
];

export default function CreditCardPage() {
  return (
    <LiabilityCategoryLedger
      eyebrow="Liabilities · Revolving Debt"
      title="Credit Card"
      description="Track outstanding credit card balances, revolving dues, and EMI conversions carrying high interest drag."
      tableTitle="Credit Card Balances"
      tableDescription="High-cost unsecured revolving balances prioritized first in your debt payoff waterfall."
      addLabel="Add Credit Card"
      emptyTitle="No credit card dues recorded"
      emptyDescription="Add any revolving credit card balances or card EMIs here to factor them into your net worth and payoff priority."
      loanTypes={CREDIT_CARD_TYPES}
    />
  );
}
