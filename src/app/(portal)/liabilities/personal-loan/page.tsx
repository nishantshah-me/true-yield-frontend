"use client";

import {
  LiabilityCategoryLedger,
  type LiabilityTypeOption,
} from "@/components/liability-category-ledger";

const PERSONAL_LOAN_TYPES: LiabilityTypeOption[] = [
  {
    value: "Personal Loan",
    label: "Personal Loan",
    defaultLender: "ICICI Bank",
    defaultRatePct: 12.5,
    defaultMonths: 36,
    defaultTaxDeductible: false,
    placeholder: "e.g., Unsecured Personal Line, Travel / Medical Loan",
  },
];

export default function PersonalLoanPage() {
  return (
    <LiabilityCategoryLedger
      eyebrow="Liabilities · Loan · Personal"
      title="Personal Loan"
      description="Track unsecured personal loans and credit lines that carry elevated non-deductible borrowing rates."
      tableTitle="Personal Loans"
      tableDescription="Unsecured consumer credit ranked by effective after-tax interest rate."
      addLabel="Add Personal Loan"
      emptyTitle="No personal loans recorded"
      emptyDescription="Add any unsecured personal loan or overdraft line here to model payoff savings."
      loanTypes={PERSONAL_LOAN_TYPES}
    />
  );
}
