import type {
  FDLitmusResult,
  FDLoanInput,
  FDPolicyInput,
} from "@/lib/finance-math";

export interface HelloResponse {
  message: string;
  service: string;
  version: string;
  timestamp: string;
}

export interface HealthResponse {
  status: "ok" | "unavailable";
  database: "ok" | "unavailable";
}

export async function fetchHello(_serverSide = false): Promise<HelloResponse> {
  void _serverSide;
  return apiRequest<HelloResponse>("/api/v1/hello");
}

export async function fetchHealth(_serverSide = false): Promise<HealthResponse> {
  void _serverSide;
  const res = await fetch(`${getApiBaseUrl()}/health`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (res.ok || res.status === 503) {
    return (await res.json()) as HealthResponse;
  }
  throw new Error(`Health API returned ${res.status}`);
}

export interface ClientProfile {
  id: number;
  user_id: number;
  client_code: string;
  phone: string;
  city: string;
  risk_profile: string;
  tax_bracket_pct: number;
  fd_benchmark_pct: number;
  equity_hurdle_pct: number;
  surplus_cash: number;
  notification_phone: string;
  notification_email: string;
  sms_notifications_enabled: boolean;
  email_notifications_enabled: boolean;
  advisor_notes: string;
}

export interface UserInfo {
  id: number;
  email: string;
  full_name: string;
  role: "advisor" | "client";
  client_profile: ClientProfile | null;
}

export interface ClientSummary {
  id: number;
  client_code: string;
  full_name: string;
  email: string;
  phone: string;
  city: string;
  risk_profile: string;
  tax_bracket_pct: number;
  fd_benchmark_pct: number;
  equity_hurdle_pct: number;
  is_active: boolean;
}

export interface AdvisorSummary {
  id: number;
  full_name: string;
  email: string;
  is_active: boolean;
  is_cio: boolean;
  client_count: number;
  created_at: string;
}

export interface FDPreset {
  id: string;
  label: string;
  tag: string;
  payload: FDPolicyInput | FDLoanInput;
}

export interface FDAuditFinding {
  id: number;
  client_id: number;
  mode: "policy" | "loan";
  product_name: string;
  inputs_json: Record<string, unknown>;
  product_xirr_pct: number;
  effective_fd_rate_pct: number;
  wealth_gap_vs_fd: number;
  passed: boolean;
  verdict: string;
  summary: string;
  advisor_note: string;
  include_in_report: boolean;
  created_at: string;
}

export interface DashboardSummary {
  generated_at: string;
  client: {
    id: number;
    client_code: string;
    full_name: string;
    email: string;
    city: string;
    risk_profile: string;
    tax_bracket_pct: number;
    fd_benchmark_pct: number;
    equity_hurdle_pct: number;
    benchmark_pct: number;
    surplus_cash?: number;
    advisor_notes: string;
  };
  kpis: {
    total_assets: number;
    total_invested: number;
    total_debt: number;
    net_worth: number;
    total_monthly_rent?: number;
    total_annual_rent?: number;
    portfolio_net_xirr_pct: number;
    fd_spread_bps: number;
    benchmark_spread_bps: number;
    trueyield_star_rating: number;
    active_alerts_count: number;
    annual_debt_savings_potential: number;
    live_algo_count: number;
    kill_switch_active: boolean;
  };
  asset_class_bars: {
    asset_class: string;
    current_value: number;
    invested_amount: number;
    allocation_pct: number;
    net_xirr_pct: number;
    passed_fd: boolean;
    passed_benchmark: boolean;
  }[];
  balance_sheet?: {
    assets: {
      category: string;
      amount: number;
      share_pct: number;
      included_types: string[];
    }[];
    liabilities: {
      category: string;
      amount: number;
      share_pct: number;
      included_types: string[];
    }[];
    total_assets: number;
    total_liabilities: number;
    net_worth: number;
  };
  alerts: {
    severity: "critical" | "warning" | "positive";
    category: string;
    title: string;
    detail: string;
    href: string;
  }[];
  conviction_highlights: {
    id: number;
    ticker: string;
    company_name: string;
    current_price: number;
    intrinsic_value_today: number;
    margin_of_safety_pct: number;
    target_price_3y: number;
    target_price_5y: number;
    signal: string;
    credibility_score: number;
  }[];
  report_findings: {
    id: number;
    product_name: string;
    mode: string;
    product_xirr_pct: number;
    effective_fd_rate_pct: number;
    wealth_gap_vs_fd: number;
    verdict: string;
    passed: boolean;
    advisor_note: string;
  }[];
  holdings?: {
    name: string;
    asset_class: string;
    plan_type: string;
    current_value: number;
    net_xirr_pct: number;
    exit_flag: string;
    stars: number;
  }[];
  gold_holdings?: {
    name: string;
    gold_type: string;
    purity: string;
    weight_grams: number;
    invested_amount: number;
    current_value: number;
  }[];
  liabilities?: {
    name: string;
    loan_type: string;
    outstanding_principal: number;
    nominal_rate_pct: number;
    tax_deductible: boolean;
    effective_after_tax_rate_pct: number;
  }[];
}

export type AccountType =
  | "Demat"
  | "Saving"
  | "Current"
  | "Fixed Deposit"
  | "PPF"
  | "NPS / Pension"
  | "LIC Policy"
  | "Insurance Policy"
  | "Mutual Fund Folio"
  | "Loan Account"
  | "Credit Card"
  | "EPF / PF"
  | "Other";

export type FamilyRelationship = "Spouse" | "Child" | "Parent" | "Sibling" | "HUF" | "Other";

export interface FamilyMemberSummary {
  id: number;
  full_name: string;
  relationship: FamilyRelationship;
}

export interface FamilyMemberRecord {
  id: number;
  client_id: number;
  full_name: string;
  relationship: FamilyRelationship;
  email: string;
  phone: string;
  pan_masked: string;
  tax_bracket_pct: number;
  notes: string;
  linked_accounts_count: number;
  linked_assets_count: number;
  linked_liabilities_count: number;
  created_at: string;
  updated_at: string;
}

export interface AccountSummary {
  id: number;
  label: string;
  account_type: AccountType;
  institution: string;
  masked_number: string;
  has_nominee: boolean;
}

export interface VaultStatus {
  initialized: boolean;
  vault_salt: string | null;
  vault_verifier: string | null;
  vault_verifier_iv: string | null;
  vault_kdf_iterations: number;
  account_count: number;
}

export interface AccountDocumentMeta {
  id: number;
  account_id: number;
  filename: string;
  mime_type: string;
  file_size_bytes: number;
  encryption_version: string;
  uploaded_at: string;
}

export interface AccountDocumentPayload extends AccountDocumentMeta {
  encrypted_data: string;
  data_iv: string;
}

export interface AccountRecord {
  id: number;
  label: string;
  account_type: AccountType;
  institution: string;
  holder_name: string;
  masked_number: string;
  portal_url: string;
  encrypted_payload: string;
  payload_iv: string;
  encryption_version: string;
  has_credentials: boolean;
  has_nominee: boolean;
  family_member_id?: number | null;
  family_member?: FamilyMemberSummary | null;
  linked_assets_count: number;
  linked_liabilities_count: number;
  linked_total_count: number;
  documents: AccountDocumentMeta[];
  created_at: string;
  updated_at: string;
}

export interface EquityThesisData {
  id: number;
  ticker: string;
  company_name: string;
  sector: string;
  country?: string;
  exchange?: string;
  currency?: string;
  scale_unit?: string;
  status: "Invested" | "Watchlist";
  shares_owned: number;
  purchase_price?: number | null;
  purchase_date?: string | null;
  amount_invested?: number | null;
  notes?: string;
  in_circle_of_competence: boolean;
  account_id?: number | null;
  account?: AccountSummary | null;
  family_member_id?: number | null;
  family_member?: FamilyMemberSummary | null;
  current_price: number;
  diluted_shares_cr: number;
  base_revenue_cr: number;
  revenue_growth_pct: number;
  ebitda_margin_pct: number;
  fcff_conversion_pct: number;
  pat_margin_pct: number;
  net_cash_cr: number;
  wacc_pct: number;
  terminal_growth_pct: number;
  exit_pe_multiple: number;
  standard_ratios: {
    debt_to_equity: number;
    roce_pct: number;
    roe_pct: number;
    pe_ratio: number;
    ev_to_ebitda: number;
    ev_cr: number;
    maint_capex_cr: number;
  };
  variables: Record<string, number>;
  thesis_summary: string;
  key_risks: string;
  credibility_score: number;
  valuation: {
    intrinsic_value_today: number;
    margin_of_safety_pct: number;
    target_price_3y: number;
    target_price_5y: number;
    implied_cagr_3y_pct: number;
    implied_cagr_5y_pct: number;
    pv_fcff_cr: number;
    terminal_ev_cr: number;
    pv_terminal_ev_cr: number;
    enterprise_value_cr: number;
    net_cash_per_share: number;
    valuation_label: "Undervalued" | "Fair Value" | "Overvalued";
    action: "Strong Buy" | "Buy" | "Hold" | "Sell";
    signal: string;
    projections: {
      year: number;
      revenue_cr: number;
      ebitda_cr: number;
      fcff_cr: number;
      pat_cr: number;
      eps: number;
      pv_fcff_cr: number;
    }[];
  };
  audits: {
    id: number;
    fiscal_year: string;
    metric_name: string;
    guided_value: string;
    actual_value: string;
    status: "Beat" | "Met" | "Missed";
    score: number;
    source_doc: string;
    notes: string;
  }[];
  custom_ratios: {
    id: number;
    name: string;
    formula: string;
    operator: string;
    threshold: number;
    description: string;
    value: number | null;
    passed: boolean;
    error: string | null;
  }[];
  documents: {
    id: number;
    filename: string;
    doc_type: string;
    file_size_bytes: number;
    storage_key?: string;
    storage_backend?: string;
    content_type?: string;
    extracted_guidance: Record<string, string>;
    uploaded_at: string;
  }[];
  scan_results?: StockScanResultItem[];
}

export interface StockChecklistQuestion {
  id: number;
  category: string;
  question: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface StockScanResultItem {
  id: number;
  question_id: number | null;
  category: string;
  question: string;
  answer: string;
  verdict: "Pass" | "Watch" | "Flag";
  confidence_pct: number;
  sources: string[];
  scanned_at: string;
}

export interface StockMasterItem {
  id: number;
  ticker: string;
  company_name: string;
  sector: string;
  country: string;
  exchange: string;
  currency: string;
  scale_unit: string;
  current_price: number;
  diluted_shares_cr: number;
  base_revenue_cr: number;
  revenue_growth_pct: number;
  ebitda_margin_pct: number;
  fcff_conversion_pct: number;
  pat_margin_pct: number;
  net_cash_cr: number;
  wacc_pct: number;
  terminal_growth_pct: number;
  exit_pe_multiple: number;
  debt_to_equity: number;
  roce_pct: number;
  roe_pct: number;
  pe_ratio: number;
  ev_to_ebitda: number;
  ev_cr: number;
  maint_capex_cr: number;
  thesis_summary: string;
  key_risks: string;
  updated_at: string;
}

export interface StockMasterSyncSummary {
  trade_date: string | null;
  nse_prices_loaded: number;
  bse_prices_loaded: number;
  new_listings_added: number;
  master_prices_updated: number;
  theses_prices_updated: number;
  total_indian_master: number;
  synced_at: string;
}

export interface SectorMasterItem {
  id: number;
  name: string;
  description: string;
  benchmark_pe: number;
  benchmark_roce_pct: number;
  benchmark_ebitda_margin_pct: number;
  stock_count: number;
  created_at: string;
}

export interface MilestoneItem {
  name: string;
  month: number;
  pct: number;
  funded_by: "self" | "loan";
}

export interface RealEstateEvaluation {
  property_name: string;
  agreement_value: number;
  stamp_duty_amount: number;
  registration_fee: number;
  gst_amount: number;
  statutory_total: number;
  all_in_cost: number;
  total_loan_drawn: number;
  total_pre_emi_drag: number;
  total_self_equity_invested: number;
  total_unleveraged_outflow: number;
  projected_value_at_possession: number;
  net_equity_at_possession: number;
  leveraged_xirr_pct: number;
  unleveraged_xirr_pct: number;
  post_possession_monthly_emi: number;
  gross_rental_yield_pct: number;
  passed_fd_test: boolean;
  fd_benchmark_pct: number;
  passed_benchmark: boolean;
  benchmark_pct: number;
  schedule: {
    name: string;
    month: number;
    date: string;
    pct: number;
    funded_by: string;
    demand_amount: number;
    statutory_amount: number;
    loan_drawn_tranche: number;
    cumulative_loan: number;
    gap_months: number;
    pre_emi_drag: number;
    self_cash_outflow: number;
  }[];
}

export interface RealEstateProject {
  id: number;
  property_name: string;
  location: string;
  agreement_value: number;
  stamp_duty_pct: number;
  registration_fee: number;
  gst_pct: number;
  loan_ltv_pct: number;
  loan_rate_pct: number;
  loan_tenure_years: number;
  construction_months: number;
  expected_appreciation_cagr_pct: number;
  expected_monthly_rent: number;
  milestones: MilestoneItem[];
  evaluation: RealEstateEvaluation;
}

export interface PortfolioHolding {
  id: number;
  name: string;
  asset_class: string;
  source: string;
  plan_type: string;
  invested_amount: number;
  current_value: number;
  unrealized_gain: number;
  expense_ratio_pct: number;
  annual_fee_drag: number;
  gross_xirr_pct: number;
  net_xirr_pct: number;
  holding_years: number;
  stars: number;
  passed_fd: boolean;
  fd_verdict: string;
  passed_benchmark: boolean;
  benchmark_pct: number;
  benchmark_verdict: string;
  exit_flag: string;
  notes: string;
  account_id?: number | null;
  account?: AccountSummary | null;
  family_member_id?: number | null;
  family_member?: FamilyMemberSummary | null;
}

export interface PortfolioResponse {
  fd_benchmark_pct: number;
  equity_hurdle_pct: number;
  benchmark_pct: number;
  summary: {
    total_invested: number;
    total_current_value: number;
    total_gain: number;
    weighted_net_xirr_pct: number;
    weighted_star_rating: number;
    total_annual_fee_drag: number;
    failing_fd_count: number;
    below_benchmark_count: number;
  };
  holdings: PortfolioHolding[];
}

export interface DebtWaterfallItem {
  id: number;
  name: string;
  lender: string;
  loan_type: string;
  outstanding_principal: number;
  nominal_rate_pct: number;
  effective_after_tax_rate_pct: number;
  monthly_emi: number;
  remaining_months: number;
  tax_deductible: boolean;
  recommended_prepayment: number;
  post_prepay_balance: number;
  annual_after_tax_interest_saved: number;
  recommendation: string;
  notes: string;
  account_id?: number | null;
  account?: AccountSummary | null;
  family_member_id?: number | null;
  family_member?: FamilyMemberSummary | null;
}

export interface DebtResponse {
  default_surplus_cash?: number;
  total_outstanding?: number;
  total_monthly_emi?: number;
  surplus_cash: number;
  allocated_to_debt: number;
  remaining_for_equity: number;
  total_annual_interest_saved: number;
  monthly_emi_freed: number;
  tax_bracket_pct: number;
  equity_hurdle_pct: number;
  waterfall: DebtWaterfallItem[];
}

export interface AlgoStrategy {
  id: number;
  name: string;
  strategy_type: "MOS_ACCUMULATION" | "COVERED_CALL" | "CASH_SECURED_PUT";
  ticker: string;
  broker: string;
  order_mode: "GTT" | "TWAP";
  intrinsic_value: number;
  current_price: number;
  margin_of_safety_pct: number;
  trigger_rule: string;
  trigger_price: number;
  allocated_capital: number;
  status: "LIVE" | "PAUSED";
  desired_status: "LIVE" | "PAUSED";
  estimated_yield_bps: number;
  notes: string;
  updated_at: string;
}

export interface AlgoResponse {
  kill_switch_active: boolean;
  last_toggled_reason: string;
  total_allocated_capital: number;
  live_count: number;
  strategies: AlgoStrategy[];
}

export type GoldType =
  | "Gold SGB"
  | "Physical Gold"
  | "Jewellery"
  | "Gold ETF"
  | "Gold Mutual Fund"
  | "Digital Gold"
  | "Other";

export interface GoldHolding {
  id: number;
  name: string;
  gold_type: GoldType;
  purity: string;
  weight_grams: number;
  invested_amount: number;
  current_value: number;
  unrealized_gain: number;
  gain_pct: number;
  value_per_gram: number | null;
  purchase_date: string | null;
  notes: string;
  account_id?: number | null;
  account?: AccountSummary | null;
  family_member_id?: number | null;
  family_member?: FamilyMemberSummary | null;
  updated_at: string;
}

export interface GoldTypeBreakdown {
  gold_type: GoldType;
  count: number;
  weight_grams: number;
  invested_amount: number;
  current_value: number;
  share_pct: number;
}

export interface GoldResponse {
  summary: {
    total_count: number;
    total_weight_grams: number;
    total_invested: number;
    total_current_value: number;
    total_gain: number;
    gain_pct: number;
    all_gold_value: number;
    total_assets_all: number;
    share_of_total_assets_pct: number;
    by_type: GoldTypeBreakdown[];
  };
  holdings: GoldHolding[];
}

export type PropertyType =
  | "Residential"
  | "Commercial"
  | "Plot / Land"
  | "REIT / Fractional"
  | "Other";

export type OccupancyStatus = "Rented" | "Self-Occupied" | "Vacant";

export interface PropertyHolding {
  id: number;
  name: string;
  property_type: PropertyType;
  location: string;
  area_sqft: number;
  invested_amount: number;
  current_value: number;
  unrealized_gain: number;
  gain_pct: number;
  monthly_rent: number;
  annual_rent: number;
  gross_yield_pct: number;
  occupancy_status: OccupancyStatus;
  tenant_name: string;
  purchase_date: string | null;
  notes: string;
  account_id?: number | null;
  account?: AccountSummary | null;
  family_member_id?: number | null;
  family_member?: FamilyMemberSummary | null;
  updated_at: string;
}

export interface PropertyTypeBreakdown {
  property_type: PropertyType;
  count: number;
  invested_amount: number;
  current_value: number;
  monthly_rent: number;
  annual_rent: number;
  share_pct: number;
}

export interface PropertiesResponse {
  fd_benchmark_pct: number;
  summary: {
    total_count: number;
    rented_count: number;
    total_invested: number;
    total_current_value: number;
    total_gain: number;
    gain_pct: number;
    total_monthly_rent: number;
    total_annual_rent: number;
    gross_rental_yield_pct: number;
    all_properties_value: number;
    total_assets_all: number;
    share_of_total_assets_pct: number;
    by_type: PropertyTypeBreakdown[];
  };
  holdings: PropertyHolding[];
}

export type VehicleType =
  | "Car"
  | "Two-Wheeler"
  | "Electric Vehicle"
  | "Commercial Vehicle"
  | "Other";

export interface VehicleHolding {
  id: number;
  name: string;
  vehicle_type: VehicleType;
  make_model: string;
  registration_no: string;
  purchase_year: number | null;
  invested_amount: number;
  current_value: number;
  unrealized_gain: number;
  gain_pct: number;
  depreciation: number;
  depreciation_pct: number;
  insurance_expiry: string | null;
  notes: string;
  account_id?: number | null;
  account?: AccountSummary | null;
  family_member_id?: number | null;
  family_member?: FamilyMemberSummary | null;
  updated_at: string;
}

export interface VehicleTypeBreakdown {
  vehicle_type: VehicleType;
  count: number;
  invested_amount: number;
  current_value: number;
  share_pct: number;
}

export interface VehiclesResponse {
  summary: {
    total_count: number;
    total_invested: number;
    total_current_value: number;
    total_gain: number;
    gain_pct: number;
    total_depreciation: number;
    depreciation_pct: number;
    all_vehicles_value: number;
    total_assets_all: number;
    share_of_total_assets_pct: number;
    by_type: VehicleTypeBreakdown[];
  };
  holdings: VehicleHolding[];
}

export const TOKEN_STORAGE_KEY = "trueyield_access_token";
export const ACTIVE_CLIENT_STORAGE_KEY = "trueyield_active_client_id";

export function getApiBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, "");
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token =
    typeof window !== "undefined" ? window.localStorage.getItem(TOKEN_STORAGE_KEY) : null;
  const activeClientId =
    typeof window !== "undefined" ? window.localStorage.getItem(ACTIVE_CLIENT_STORAGE_KEY) : null;
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (activeClientId && !headers.has("X-Client-Id")) {
    headers.set("X-Client-Id", activeClientId);
  }

  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    ...options,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  if (res.status === 204) {
    return undefined as T;
  }

  if (!res.ok) {
    let message = `API error (${res.status})`;
    try {
      const data = (await res.json()) as { detail?: string };
      if (data.detail) message = data.detail;
    } catch {
      // Ignore parse failure
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export const api = {
  // Public
  fetchHealth: () => apiRequest<HealthResponse>("/health"),
  getFDPresets: () => apiRequest<{ presets: FDPreset[] }>("/api/v1/fd-test/presets"),
  evaluateFD: (payload: FDPolicyInput | FDLoanInput) =>
    apiRequest<FDLitmusResult>("/api/v1/fd-test/evaluate", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // Auth (Offline onboarding only)
  login: (email: string, password: string) =>
    apiRequest<{ access_token: string; user: UserInfo }>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  logout: () => apiRequest<{ message: string }>("/api/v1/auth/logout", { method: "POST" }),
  me: () => apiRequest<UserInfo>("/api/v1/auth/me"),
  updateMe: (payload: {
    full_name?: string;
    email?: string;
    phone?: string;
    city?: string;
  }) =>
    apiRequest<UserInfo>("/api/v1/auth/me", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  resetPassword: (payload: { current_password: string; new_password: string }) =>
    apiRequest<{ message: string }>("/api/v1/auth/reset-password", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getClientConfig: () => apiRequest<ClientProfile>("/api/v1/auth/profile"),
  updateClientConfig: (payload: {
    equity_hurdle_pct?: number;
    tax_bracket_pct?: number;
    surplus_cash?: number;
    risk_profile?: string;
    notification_phone?: string;
    notification_email?: string;
    sms_notifications_enabled?: boolean;
    email_notifications_enabled?: boolean;
    advisor_notes?: string;
  }) =>
    apiRequest<ClientProfile>("/api/v1/auth/profile", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  listClients: () => apiRequest<ClientSummary[]>("/api/v1/auth/clients"),
  provisionClient: (payload: {
    email: string;
    full_name: string;
    password: string;
    phone?: string;
    city: string;
    risk_profile: string;
    tax_bracket_pct: number;
    fd_benchmark_pct: number;
    equity_hurdle_pct: number;
  }) =>
    apiRequest<ClientSummary>("/api/v1/auth/clients", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateClient: (
    clientId: number,
    payload: {
      full_name?: string;
      email?: string;
      phone?: string;
      city?: string;
      risk_profile?: string;
      tax_bracket_pct?: number;
      fd_benchmark_pct?: number;
      equity_hurdle_pct?: number;
      is_active?: boolean;
      new_password?: string;
    }
  ) =>
    apiRequest<ClientSummary>(`/api/v1/auth/clients/${clientId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteClient: (clientId: number) =>
    apiRequest<void>(`/api/v1/auth/clients/${clientId}`, { method: "DELETE" }),
  listAdvisors: () => apiRequest<AdvisorSummary[]>("/api/v1/auth/advisors"),
  createAdvisor: (payload: { full_name: string; email: string; password: string }) =>
    apiRequest<AdvisorSummary>("/api/v1/auth/advisors", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateAdvisor: (
    advisorId: number,
    payload: {
      full_name?: string;
      email?: string;
      is_active?: boolean;
      new_password?: string;
    }
  ) =>
    apiRequest<AdvisorSummary>(`/api/v1/auth/advisors/${advisorId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteAdvisor: (advisorId: number) =>
    apiRequest<void>(`/api/v1/auth/advisors/${advisorId}`, { method: "DELETE" }),

  // Findings (Scoped to client)
  listFindings: () => apiRequest<FDAuditFinding[]>("/api/v1/fd-test/findings"),
  saveFinding: (payload: {
    mode: "policy" | "loan";
    product_name: string;
    inputs_json: Record<string, unknown>;
    advisor_note?: string;
    include_in_report?: boolean;
  }) =>
    apiRequest<FDAuditFinding>("/api/v1/fd-test/findings", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateFinding: (id: number, payload: { advisor_note?: string; include_in_report?: boolean }) =>
    apiRequest<FDAuditFinding>(`/api/v1/fd-test/findings/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteFinding: (id: number) =>
    apiRequest<void>(`/api/v1/fd-test/findings/${id}`, { method: "DELETE" }),

  // Dashboard & Report
  getDashboardSummary: () => apiRequest<DashboardSummary>("/api/v1/dashboard/summary"),
  getClientReport: () => apiRequest<DashboardSummary>("/api/v1/dashboard/report"),

  // Module 1: Stocks & Value Investing Detail
  listTheses: () => apiRequest<EquityThesisData[]>("/api/v1/value-investing/theses"),
  getThesis: (id: number) => apiRequest<EquityThesisData>(`/api/v1/value-investing/theses/${id}`),
  createThesis: (payload: Record<string, unknown>) =>
    apiRequest<EquityThesisData>("/api/v1/value-investing/theses", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteThesis: (id: number) =>
    apiRequest<void>(`/api/v1/value-investing/theses/${id}`, { method: "DELETE" }),
  updateThesis: (id: number, payload: Partial<EquityThesisData>) =>
    apiRequest<EquityThesisData>(`/api/v1/value-investing/theses/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  addManagementAudit: (
    thesisId: number,
    payload: {
      fiscal_year: string;
      metric_name: string;
      guided_value: string;
      actual_value: string;
      status: "Beat" | "Met" | "Missed";
      score: number;
      source_doc: string;
      notes: string;
    }
  ) =>
    apiRequest<EquityThesisData>(`/api/v1/value-investing/theses/${thesisId}/audits`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  addCustomRatio: (
    thesisId: number,
    payload: {
      name: string;
      formula: string;
      operator: "gt" | "gte" | "lt" | "lte";
      threshold: number;
      description?: string;
    }
  ) =>
    apiRequest<EquityThesisData>(`/api/v1/value-investing/theses/${thesisId}/ratios`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteCustomRatio: (thesisId: number, ratioId: number) =>
    apiRequest<void>(`/api/v1/value-investing/theses/${thesisId}/ratios/${ratioId}`, {
      method: "DELETE",
    }),
  uploadAnnualReport: (
    thesisId: number,
    payload: {
      filename: string;
      doc_type: string;
      content_text?: string;
      content_base64?: string;
      content_type?: string;
    }
  ) =>
    apiRequest<EquityThesisData>(`/api/v1/value-investing/theses/${thesisId}/documents`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteAnnualReport: (thesisId: number, docId: number) =>
    apiRequest<void>(`/api/v1/value-investing/theses/${thesisId}/documents/${docId}`, {
      method: "DELETE",
    }),
  getAnnualReportDownloadUrl: (thesisId: number, docId: number) =>
    `${getApiBaseUrl()}/api/v1/value-investing/theses/${thesisId}/documents/${docId}/download`,
  listChecklistQuestions: () =>
    apiRequest<StockChecklistQuestion[]>("/api/v1/value-investing/checklist"),
  createChecklistQuestion: (payload: { category: string; question: string }) =>
    apiRequest<StockChecklistQuestion>("/api/v1/value-investing/checklist", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateChecklistQuestion: (
    id: number,
    payload: Partial<Pick<StockChecklistQuestion, "category" | "question" | "is_active">>
  ) =>
    apiRequest<StockChecklistQuestion>(`/api/v1/value-investing/checklist/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteChecklistQuestion: (id: number) =>
    apiRequest<void>(`/api/v1/value-investing/checklist/${id}`, {
      method: "DELETE",
    }),
  scanStock: (thesisId: number) =>
    apiRequest<EquityThesisData>(`/api/v1/value-investing/theses/${thesisId}/scan`, {
      method: "POST",
    }),
  listStockMaster: () => apiRequest<StockMasterItem[]>("/api/v1/value-investing/master"),
  createStockMaster: (payload: Omit<StockMasterItem, "id" | "updated_at">) =>
    apiRequest<StockMasterItem>("/api/v1/value-investing/master", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateStockMaster: (id: number, payload: Partial<StockMasterItem>) =>
    apiRequest<StockMasterItem>(`/api/v1/value-investing/master/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteStockMaster: (id: number) =>
    apiRequest<void>(`/api/v1/value-investing/master/${id}`, {
      method: "DELETE",
    }),
  syncStockMasterEod: () =>
    apiRequest<StockMasterSyncSummary>("/api/v1/value-investing/master/sync-eod", {
      method: "POST",
    }),
  listSectorMaster: () => apiRequest<SectorMasterItem[]>("/api/v1/value-investing/sectors"),
  createSectorMaster: (
    payload: Omit<SectorMasterItem, "id" | "stock_count" | "created_at">
  ) =>
    apiRequest<SectorMasterItem>("/api/v1/value-investing/sectors", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateSectorMaster: (id: number, payload: Partial<SectorMasterItem>) =>
    apiRequest<SectorMasterItem>(`/api/v1/value-investing/sectors/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteSectorMaster: (id: number) =>
    apiRequest<void>(`/api/v1/value-investing/sectors/${id}`, {
      method: "DELETE",
    }),

  // Module 2: Real Estate
  listProjects: () => apiRequest<RealEstateProject[]>("/api/v1/real-estate/projects"),
  evaluateRealEstate: (payload: Record<string, unknown>) =>
    apiRequest<RealEstateEvaluation>("/api/v1/real-estate/evaluate", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  saveRealEstateProject: (id: number | null, payload: Record<string, unknown>) =>
    apiRequest<RealEstateProject>(
      id ? `/api/v1/real-estate/projects/${id}` : "/api/v1/real-estate/projects",
      {
        method: id ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      }
    ),

  // Module 3: Portfolio
  listHoldings: (assetClass?: string) =>
    apiRequest<PortfolioResponse>(
      `/api/v1/portfolio/holdings${assetClass && assetClass !== "All" ? `?asset_class=${encodeURIComponent(assetClass)}` : ""}`
    ),
  listHoldingsByClasses: (assetClasses: string[]) =>
    apiRequest<PortfolioResponse>(
      `/api/v1/portfolio/holdings?asset_classes=${encodeURIComponent(assetClasses.join(","))}`
    ),
  createHolding: (payload: Record<string, unknown>) =>
    apiRequest<PortfolioHolding>("/api/v1/portfolio/holdings", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteHolding: (id: number) =>
    apiRequest<void>(`/api/v1/portfolio/holdings/${id}`, { method: "DELETE" }),

  // Module 4: Debt
  listLiabilities: () => apiRequest<DebtResponse>("/api/v1/debt/liabilities"),
  listLiabilitiesByTypes: (loanTypes: string[]) =>
    apiRequest<DebtResponse>(
      `/api/v1/debt/liabilities?loan_types=${encodeURIComponent(loanTypes.join(","))}`
    ),
  simulateDebtWaterfall: (payload: { surplus_cash: number; tax_bracket_pct?: number }) =>
    apiRequest<DebtResponse>("/api/v1/debt/waterfall", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  createLiability: (payload: Record<string, unknown>) =>
    apiRequest("/api/v1/debt/liabilities", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateLiability: (id: number, payload: Record<string, unknown>) =>
    apiRequest(`/api/v1/debt/liabilities/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteLiability: (id: number) =>
    apiRequest<void>(`/api/v1/debt/liabilities/${id}`, { method: "DELETE" }),

  // Module 5: Algo Trading
  listAlgoStrategies: () => apiRequest<AlgoResponse>("/api/v1/algo/strategies"),
  updateAlgoStrategy: (
    id: number,
    payload: { status?: "LIVE" | "PAUSED"; order_mode?: "GTT" | "TWAP"; trigger_price?: number }
  ) =>
    apiRequest<AlgoStrategy>(`/api/v1/algo/strategies/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  toggleKillSwitch: (active: boolean, reason: string) =>
    apiRequest<{ kill_switch_active: boolean; last_toggled_reason: string }>(
      "/api/v1/algo/kill-switch",
      {
        method: "POST",
        body: JSON.stringify({ active, reason }),
      }
    ),

  // Module 6: Gold Holdings
  listGoldHoldings: (goldType?: string) =>
    apiRequest<GoldResponse>(
      `/api/v1/gold/holdings${goldType && goldType !== "All" ? `?gold_type=${encodeURIComponent(goldType)}` : ""}`
    ),
  createGoldHolding: (payload: {
    name: string;
    gold_type: GoldType;
    purity: string;
    weight_grams: number;
    invested_amount: number;
    current_value: number;
    purchase_date?: string | null;
    notes?: string;
    account_id?: number | null;
  }) =>
    apiRequest<GoldHolding>("/api/v1/gold/holdings", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateGoldHolding: (
    id: number,
    payload: Partial<{
      name: string;
      gold_type: GoldType;
      purity: string;
      weight_grams: number;
      invested_amount: number;
      current_value: number;
      purchase_date: string | null;
      notes: string;
      account_id: number | null;
    }>
  ) =>
    apiRequest<GoldHolding>(`/api/v1/gold/holdings/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteGoldHolding: (id: number) =>
    apiRequest<void>(`/api/v1/gold/holdings/${id}`, { method: "DELETE" }),

  // Module 7: Property Holdings
  listProperties: (propertyType?: string) =>
    apiRequest<PropertiesResponse>(
      `/api/v1/properties/holdings${propertyType && propertyType !== "All" ? `?property_type=${encodeURIComponent(propertyType)}` : ""}`
    ),
  createProperty: (payload: {
    name: string;
    property_type: PropertyType;
    location: string;
    area_sqft: number;
    invested_amount: number;
    current_value: number;
    monthly_rent: number;
    occupancy_status: OccupancyStatus;
    tenant_name: string;
    purchase_date?: string | null;
    notes?: string;
    account_id?: number | null;
  }) =>
    apiRequest<PropertyHolding>("/api/v1/properties/holdings", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateProperty: (
    id: number,
    payload: Partial<{
      name: string;
      property_type: PropertyType;
      location: string;
      area_sqft: number;
      invested_amount: number;
      current_value: number;
      monthly_rent: number;
      occupancy_status: OccupancyStatus;
      tenant_name: string;
      purchase_date: string | null;
      notes: string;
      account_id: number | null;
    }>
  ) =>
    apiRequest<PropertyHolding>(`/api/v1/properties/holdings/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteProperty: (id: number) =>
    apiRequest<void>(`/api/v1/properties/holdings/${id}`, { method: "DELETE" }),

  // Module 8: Vehicle Holdings
  listVehicles: (vehicleType?: string) =>
    apiRequest<VehiclesResponse>(
      `/api/v1/vehicles/holdings${vehicleType && vehicleType !== "All" ? `?vehicle_type=${encodeURIComponent(vehicleType)}` : ""}`
    ),
  createVehicle: (payload: {
    name: string;
    vehicle_type: VehicleType;
    make_model: string;
    registration_no: string;
    purchase_year: number | null;
    invested_amount: number;
    current_value: number;
    insurance_expiry?: string | null;
    notes?: string;
    account_id?: number | null;
  }) =>
    apiRequest<VehicleHolding>("/api/v1/vehicles/holdings", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateVehicle: (
    id: number,
    payload: Partial<{
      name: string;
      vehicle_type: VehicleType;
      make_model: string;
      registration_no: string;
      purchase_year: number | null;
      invested_amount: number;
      current_value: number;
      insurance_expiry: string | null;
      notes: string;
      account_id: number | null;
    }>
  ) =>
    apiRequest<VehicleHolding>(`/api/v1/vehicles/holdings/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteVehicle: (id: number) =>
    apiRequest<void>(`/api/v1/vehicles/holdings/${id}`, { method: "DELETE" }),

  // Accounts & Encrypted Vault
  getVaultStatus: () => apiRequest<VaultStatus>("/api/v1/accounts/vault/status"),
  setupVault: (payload: {
    vault_salt: string;
    vault_verifier: string;
    vault_verifier_iv: string;
    vault_kdf_iterations: number;
  }) =>
    apiRequest<VaultStatus>("/api/v1/accounts/vault/setup", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  rotateVault: (payload: {
    vault_salt: string;
    vault_verifier: string;
    vault_verifier_iv: string;
    vault_kdf_iterations: number;
    accounts: {
      id: number;
      encrypted_payload: string;
      payload_iv: string;
      encryption_version: string;
    }[];
    documents: {
      id: number;
      account_id: number;
      encrypted_data: string;
      data_iv: string;
      encryption_version: string;
    }[];
  }) =>
    apiRequest<VaultStatus>("/api/v1/accounts/vault/rotate", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  listAccountOptions: () => apiRequest<AccountSummary[]>("/api/v1/accounts/options"),
  listAccounts: (accountType?: string) =>
    apiRequest<AccountRecord[]>(
      `/api/v1/accounts${accountType && accountType !== "All" ? `?account_type=${encodeURIComponent(accountType)}` : ""}`
    ),
  createAccount: (payload: {
    label: string;
    account_type: AccountType;
    institution: string;
    holder_name: string;
    masked_number: string;
    portal_url: string;
    encrypted_payload: string;
    payload_iv: string;
    encryption_version: string;
    has_credentials: boolean;
    has_nominee: boolean;
    family_member_id?: number | null;
  }) =>
    apiRequest<AccountRecord>("/api/v1/accounts", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateAccount: (
    id: number,
    payload: Partial<{
      label: string;
      account_type: AccountType;
      institution: string;
      holder_name: string;
      masked_number: string;
      portal_url: string;
      encrypted_payload: string;
      payload_iv: string;
      encryption_version: string;
      has_credentials: boolean;
      has_nominee: boolean;
      family_member_id: number | null;
    }>
  ) =>
    apiRequest<AccountRecord>(`/api/v1/accounts/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteAccount: (id: number) =>
    apiRequest<void>(`/api/v1/accounts/${id}`, { method: "DELETE" }),
  uploadAccountDocument: (
    accountId: number,
    payload: {
      filename: string;
      mime_type: string;
      file_size_bytes: number;
      encrypted_data: string;
      data_iv: string;
      encryption_version: string;
    }
  ) =>
    apiRequest<AccountDocumentMeta>(`/api/v1/accounts/${accountId}/documents`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  downloadAccountDocument: (accountId: number, docId: number) =>
    apiRequest<AccountDocumentPayload>(`/api/v1/accounts/${accountId}/documents/${docId}`),
  deleteAccountDocument: (accountId: number, docId: number) =>
    apiRequest<void>(`/api/v1/accounts/${accountId}/documents/${docId}`, {
      method: "DELETE",
    }),

  // Family Members
  listFamilyMembers: () => apiRequest<FamilyMemberRecord[]>("/api/v1/family-members"),
  createFamilyMember: (payload: {
    full_name: string;
    relationship: FamilyRelationship;
    email?: string;
    phone?: string;
    pan_masked?: string;
    tax_bracket_pct?: number;
    notes?: string;
  }) =>
    apiRequest<FamilyMemberRecord>("/api/v1/family-members", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateFamilyMember: (
    id: number,
    payload: Partial<{
      full_name: string;
      relationship: FamilyRelationship;
      email: string;
      phone: string;
      pan_masked: string;
      tax_bracket_pct: number;
      notes: string;
    }>
  ) =>
    apiRequest<FamilyMemberRecord>(`/api/v1/family-members/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteFamilyMember: (id: number) =>
    apiRequest<void>(`/api/v1/family-members/${id}`, { method: "DELETE" }),
};
