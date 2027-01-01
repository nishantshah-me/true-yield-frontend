"use client";

import {
  LiabilityCategoryLedger,
  type LiabilityTypeOption,
} from "@/components/liability-category-ledger";

const CAR_LOAN_TYPES: LiabilityTypeOption[] = [
  {
    value: "Auto Loan",
    label: "Car / Auto Loan",
    defaultLender: "HDFC Bank",
    defaultRatePct: 9.5,
    defaultMonths: 36,
    defaultTaxDeductible: false,
    placeholder: "e.g., BMW X3 Auto Loan, Honda City Car Loan",
  },
];

export default function CarLoanPage() {
  return (
    <LiabilityCategoryLedger
      eyebrow="Liabilities · Loan · Car"
      title="Car Loan"
      description="Track vehicle and auto loans, remaining tenure, and non-deductible consumer interest cost."
      tableTitle="Car / Auto Loans"
      tableDescription="Vehicle loans evaluated against your surplus cash and opportunity cost."
      addLabel="Add Car Loan"
      emptyTitle="No car loans recorded"
      emptyDescription="Add your vehicle or auto loan here to track monthly EMI outflow and prepayment priority."
      loanTypes={CAR_LOAN_TYPES}
    />
  );
}
