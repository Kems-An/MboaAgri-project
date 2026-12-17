export type Language = "en" | "fr";
export type UserRole = "INVESTOR" | "FARMER" | "COOPERATIVE" | "BUYER" | "ADMIN";
export type PublicRole = Exclude<UserRole, "ADMIN">;

export interface User {
  id: number;
  full_name: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  status: "ACTIVE" | "SUSPENDED";
  region?: string | null;
  organisation?: string | null;
  preferred_language: Language;
  cooperative_code?: string | null;
  created_at?: string | null;
  last_login_at?: string | null;
}

export interface Farm {
  id: number;
  owner_id: number;
  owner_name?: string | null;
  name: string;
  region: string;
  locality?: string | null;
  size_hectares: number;
  soil_type?: string | null;
  water_source?: string | null;
  notes?: string | null;
}

export type CropStatus = "PLANNED" | "GROWING" | "HARVESTED";
export interface CropRecord {
  id: number;
  farm_id: number;
  farm_name?: string | null;
  crop: string;
  variety?: string | null;
  area_hectares: number;
  planting_date?: string | null;
  expected_harvest_date?: string | null;
  actual_harvest_date?: string | null;
  harvest_quantity_kg?: number | null;
  status: CropStatus;
  notes?: string | null;
}

export type ActivityType = "LAND_PREPARATION" | "PLANTING" | "WEEDING" | "HARVESTING" | "OTHER";
export interface FarmActivity {
  id: number;
  farm_id: number;
  farm_name?: string | null;
  crop_id?: number | null;
  crop_name?: string | null;
  activity_type: ActivityType;
  activity_date: string;
  status: "PLANNED" | "DONE";
  quantity_kg?: number | null;
  cost_xaf?: number | null;
  notes?: string | null;
}

export interface InventoryItem {
  id: number;
  farm_id: number;
  farm_name?: string | null;
  item_type: "INPUT" | "PRODUCE";
  name: string;
  quantity: number;
  unit: string;
  notes?: string | null;
  updated_at?: string | null;
}

export type ListingStatus = "DRAFT" | "ACTIVE" | "CLOSED" | "SUSPENDED";
export interface Listing {
  id: number;
  farm_id: number;
  farm_name?: string | null;
  seller_name?: string | null;
  region?: string | null;
  locality?: string | null;
  crop: string;
  title: string;
  description?: string | null;
  quantity_kg: number;
  asking_price_xaf_per_kg: number;
  quality_notes?: string | null;
  available_from?: string | null;
  status: ListingStatus;
  enquiry_count?: number | null;
  created_at?: string | null;
}

export type EnquiryStatus = "NEW" | "RESPONDED" | "CLOSED";
export interface Enquiry {
  id: number;
  listing_id: number;
  listing_title?: string | null;
  crop?: string | null;
  farm_name?: string | null;
  seller_name?: string | null;
  buyer_id: number;
  buyer_name?: string | null;
  buyer_contact?: string | null;
  quantity_kg: number;
  message?: string | null;
  status: EnquiryStatus;
  seller_response?: string | null;
  created_at?: string | null;
}

export interface PlanInput {
  title?: string;
  crop: "maize" | "beans" | "tomatoes";
  region: string;
  locality?: string;
  land_size_ha: number;
  budget_xaf: number;
  irrigation: "yes" | "no" | "unknown";
  land_tenure: "owned" | "leased" | "unknown";
  soil_tested: "yes" | "no" | "unknown";
  has_buyer: "yes" | "no" | "unknown";
  expected_price_xaf_per_kg?: number | null;
  planting_month?: number | null;
  notes?: string;
  language: Language;
}

export interface CostItem { key: string; per_ha: number; total: number; share_pct: number }
export interface PlanCalculation {
  currency: string;
  crop: string;
  land_size_ha: number;
  budget_xaf: number;
  items: CostItem[];
  subtotal_xaf: number;
  contingency_rate: number;
  contingency_xaf: number;
  total_cost_xaf: number;
  cost_per_ha_xaf: number;
  budget_difference_xaf: number;
  budget_status: "sufficient" | "shortfall";
  budget_coverage_pct: number;
  affordable_land_ha: number;
  remote_region_adjustment: boolean;
  break_even: null | { price_xaf_per_kg: number; price_source: string; total_kg: number; kg_per_ha: number };
  missing_information: string[];
}
export interface PlanAiContent {
  overview: string;
  budget_explanation: string;
  risk_summary: { key: string; title: string; detail: string }[];
  procurement_checklist: { key: string; text: string }[];
  missing_information: { key: string; text: string }[];
  disclaimer: string;
  provider: string;
  language: Language;
}
export interface InvestmentPlan extends Omit<PlanInput, "title"> {
  id: number;
  title: string;
  status: string;
  calculation?: PlanCalculation | null;
  ai_content?: PlanAiContent | null;
  ai_provider?: string | null;
  created_at?: string;
  updated_at?: string;
}
export interface PlanDraft { calculation: PlanCalculation; ai_content: PlanAiContent; title: string }

export interface FarmSummary {
  summary: string;
  highlights: string[];
  attention: string[];
  provider: string;
  disclaimer: string;
}

export interface Member { id: number; farmer_id: number; farmer_name: string; region?: string | null; phone?: string | null; joined_at?: string; farms: number }
export interface Membership { id: number; cooperative_id: number; cooperative_name: string; region?: string | null; joined_at?: string }

export type DashboardSummary = Record<string, any>;
