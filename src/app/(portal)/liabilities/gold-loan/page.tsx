"use client";

import {
  LiabilityCategoryLedger,
  type LiabilityTypeOption,
} from "@/components/liability-category-ledger";

const GOLD_LOAN_TYPES: LiabilityTypeOption[] = [
  {
    value: "Gold Loan",
    label: "Gold Loan",
    defaultLender: "Muthoot Finance",
    defaultRatePct: 9.0,
    defaultMonths: 12,
    defaultTaxDeductible: false,
    placeholder: "e.g., HDFC Overdraft Against Gold, Bank Gold Loan",
  },
];

export default function GoldLoanPage() {
  return (
    <LiabilityCategoryLedger
      eyebrow="Liabilities · Loan · Gold"
      title="Gold Loan"
      description="Track loans secured against physical gold jewellery, coins, or sovereign gold bonds."
      tableTitle="Gold Loans"
      tableDescription="Short-term gold-backed credit lines and bullet/EMI gold loans."
      addLabel="Add Gold Loan"
      emptyTitle="No gold loans recorded"
      emptyDescription="Add any gold-backed loan here to track collateralized borrowing cost and maturity."
      loanTypes={GOLD_LOAN_TYPES}
    />
  );
}
