"use client";

import {
  LiabilityCategoryLedger,
  type LiabilityTypeOption,
} from "@/components/liability-category-ledger";

const HOME_LOAN_TYPES: LiabilityTypeOption[] = [
  {
    value: "Home Loan",
    label: "Home Loan",
    defaultLender: "SBI MaxGain",
    defaultRatePct: 8.6,
    defaultMonths: 180,
    defaultTaxDeductible: true,
    placeholder: "e.g., Bandra Residence Home Loan",
  },
  {
    value: "Commercial Mortgage",
    label: "Commercial Mortgage",
    defaultLender: "HDFC Bank",
    defaultRatePct: 9.25,
    defaultMonths: 120,
    defaultTaxDeductible: true,
    placeholder: "e.g., Andheri Office Mortgage",
  },
];

export default function HomeLoanPage() {
  return (
    <LiabilityCategoryLedger
      eyebrow="Liabilities · Housing & Mortgage"
      title="Home Loan"
      description="Track residential home loans and property mortgages with post-tax effective borrowing rates."
      tableTitle="Home Loan Ledger"
      tableDescription="Tax-deductible mortgages benchmarked against your equity hurdle rate."
      addLabel="Add Home Loan"
      emptyTitle="No home loans recorded"
      emptyDescription="Add your home loan or property mortgage to track EMI outflows, tax shield, and balance sheet impact."
      loanTypes={HOME_LOAN_TYPES}
    />
  );
}
