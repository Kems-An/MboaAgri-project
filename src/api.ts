import type {
  ActivityType, CropRecord, DashboardSummary, Enquiry, Farm, FarmActivity, FarmSummary, InventoryItem,
  InvestmentPlan, Language, Listing, Member, Membership, PlanDraft, PlanInput, User,
} from "./types";

// Local dev: empty string -> relative /api paths, proxied to the FastAPI backend by server.ts.
// Production without a reverse proxy: set VITE_API_BASE_URL=https://your-api-host
const API_BASE = ((import.meta as any).env?.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") ?? "";
const TOKEN_KEY = "mboaagri_token";

export const AuthStorage = {
  get(): string | null {
    try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
  },
  set(token: string) {
    try { localStorage.setItem(TOKEN_KEY, token); } catch { /* ignore */ }
  },
  clear() {
    try { localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
  },
};

export class ApiError extends Error {
  status: number;
  code: string;
  errors: { field: string; message: string }[];
  constructor(status: number, code: string, message: string, errors: { field: string; message: string }[] = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(fn: (() => void) | null) { onUnauthorized = fn; }

async function request<T>(method: string, path: string, body?: unknown, auth = true): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = AuthStorage.get();
  if (auth && token) headers["Authorization"] = `Bearer ${token}`;
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError(0, "network_error", "Cannot reach the server.");
  }
  if (res.status === 204) return undefined as T;
  let data: any = null;
  try { data = await res.json(); } catch { /* non-JSON */ }
  if (!res.ok) {
    const code = data?.code || (res.status >= 500 ? "server_error" : "error");
    if (res.status === 401 && auth && code !== "invalid_credentials") onUnauthorized?.();
    throw new ApiError(res.status, code, typeof data?.detail === "string" ? data.detail : "Request failed", data?.errors || []);
  }
  return data as T;
}

const qs = (params: Record<string, string | number | undefined | null>) => {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== "") p.set(k, String(v)); });
  const s = p.toString();
  return s ? `?${s}` : "";
};

export interface RegisterPayload {
  full_name: string; email: string; password: string; role: "INVESTOR" | "FARMER" | "COOPERATIVE" | "BUYER";
  phone?: string; region?: string; organisation?: string; preferred_language: Language;
}
export interface MarketFilters { q?: string; crop?: string; region?: string; min_price?: string; max_price?: string; min_quantity?: string; sort?: string }

export const API = {
  // auth
  register: (b: RegisterPayload) => request<{ access_token: string; user: User }>("POST", "/api/auth/register", b, false),
  login: (email: string, password: string) => request<{ access_token: string; user: User }>("POST", "/api/auth/login", { email, password }, false),
  me: () => request<User>("GET", "/api/auth/me"),
  updateMe: (b: Partial<Pick<User, "full_name" | "phone" | "region" | "organisation" | "preferred_language">>) => request<User>("PATCH", "/api/auth/me", b),
  changePassword: (current_password: string, new_password: string) => request<{ ok: boolean }>("POST", "/api/auth/change-password", { current_password, new_password }),
  summary: () => request<DashboardSummary>("GET", "/api/dashboard/summary"),
  health: () => request<{ status: string; ai_provider: string; database: string }>("GET", "/api/health", undefined, false),

  // farms & records
  farms: () => request<Farm[]>("GET", "/api/farms"),
  saveFarm: (id: number | null, b: any) => id ? request<Farm>("PUT", `/api/farms/${id}`, b) : request<Farm>("POST", "/api/farms", b),
  deleteFarm: (id: number) => request<void>("DELETE", `/api/farms/${id}`),
  crops: () => request<CropRecord[]>("GET", "/api/crops"),
  saveCrop: (id: number | null, b: any) => id ? request<CropRecord>("PUT", `/api/crops/${id}`, b) : request<CropRecord>("POST", "/api/crops", b),
  deleteCrop: (id: number) => request<void>("DELETE", `/api/crops/${id}`),
  activities: () => request<FarmActivity[]>("GET", "/api/activities"),
  saveActivity: (id: number | null, b: any) => id ? request<FarmActivity>("PUT", `/api/activities/${id}`, b) : request<FarmActivity>("POST", "/api/activities", b),
  deleteActivity: (id: number) => request<void>("DELETE", `/api/activities/${id}`),
  inventory: () => request<InventoryItem[]>("GET", "/api/inventory"),
  saveInventory: (id: number | null, b: any) => id ? request<InventoryItem>("PUT", `/api/inventory/${id}`, b) : request<InventoryItem>("POST", "/api/inventory", b),
  deleteInventory: (id: number) => request<void>("DELETE", `/api/inventory/${id}`),

  // listings & enquiries (producer side)
  myListings: () => request<Listing[]>("GET", "/api/listings/mine"),
  saveListing: (id: number | null, b: any) => id ? request<Listing>("PUT", `/api/listings/${id}`, b) : request<Listing>("POST", "/api/listings", b),
  deleteListing: (id: number) => request<void>("DELETE", `/api/listings/${id}`),
  receivedEnquiries: () => request<Enquiry[]>("GET", "/api/enquiries/received"),
  respondEnquiry: (id: number, b: { status?: string; seller_response?: string }) => request<Enquiry>("PATCH", `/api/enquiries/${id}`, b),
  farmSummary: (language: Language, farm_id?: number) => request<FarmSummary>("POST", "/api/ai/farm-summary", { language, farm_id: farm_id || null }),

  // cooperatives
  coopMembers: () => request<Member[]>("GET", "/api/cooperative/members"),
  removeMember: (id: number) => request<void>("DELETE", `/api/cooperative/members/${id}`),
  myCooperatives: () => request<Membership[]>("GET", "/api/farmer/cooperatives"),
  joinCooperative: (code: string) => request<{ id: number }>("POST", "/api/farmer/cooperatives/join", { code }),
  leaveCooperative: (id: number) => request<void>("DELETE", `/api/farmer/cooperatives/${id}`),

  // marketplace (buyer)
  marketFilters: () => request<{ crops: string[]; regions: string[] }>("GET", "/api/marketplace/filters"),
  marketListings: (f: MarketFilters) => request<Listing[]>("GET", `/api/marketplace/listings${qs(f as any)}`),
  marketListing: (id: number) => request<Listing>("GET", `/api/marketplace/listings/${id}`),
  createEnquiry: (listingId: number, b: { quantity_kg: number; message?: string; buyer_contact?: string }) =>
    request<Enquiry>("POST", `/api/marketplace/listings/${listingId}/enquiries`, b),
  myEnquiries: () => request<Enquiry[]>("GET", "/api/enquiries/mine"),
  closeEnquiry: (id: number) => request<Enquiry>("POST", `/api/enquiries/${id}/close`),

  // investment
  draftPlan: (b: PlanInput) => request<PlanDraft>("POST", "/api/investment/draft", b),
  plans: () => request<InvestmentPlan[]>("GET", "/api/investment/plans"),
  savePlan: (id: number | null, b: PlanInput) => id ? request<InvestmentPlan>("PUT", `/api/investment/plans/${id}`, b) : request<InvestmentPlan>("POST", "/api/investment/plans", b),
  regeneratePlan: (id: number, language: Language) => request<InvestmentPlan>("POST", `/api/investment/plans/${id}/generate`, { language }),
  deletePlan: (id: number) => request<void>("DELETE", `/api/investment/plans/${id}`),

  // admin
  adminStats: () => request<DashboardSummary>("GET", "/api/admin/stats"),
  adminUsers: (f: { q?: string; role?: string; status?: string }) => request<User[]>("GET", `/api/admin/users${qs(f)}`),
  adminCreateUser: (b: any) => request<User>("POST", "/api/admin/users", b),
  adminUpdateUser: (id: number, b: { role?: string; status?: string }) => request<User>("PATCH", `/api/admin/users/${id}`, b),
  adminRecords: (kind: string) => request<any[]>("GET", `/api/admin/records/${kind}`),
  adminListingStatus: (id: number, status: string) => request<Listing>("PATCH", `/api/admin/listings/${id}`, { status }),
  adminDeleteRecord: (kind: string, id: number) => request<void>("DELETE", `/api/admin/records/${kind}/${id}`),
};

export type { ActivityType };
