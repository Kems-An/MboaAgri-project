import type { LucideIcon } from "lucide-react";
import {
  ClipboardList, FilePlus2, FileText, Inbox, LayoutDashboard, Package, Settings, ShoppingBasket, Sparkles, Sprout,
  Store, Tractor, UserCog, Users, Database,
} from "lucide-react";
import type { UserRole } from "../../types";

export interface NavItem { id: string; labelKey: string; icon: LucideIcon }

const overview: NavItem = { id: "overview", labelKey: "nav.overview", icon: LayoutDashboard };
const account: NavItem = { id: "account", labelKey: "nav.account", icon: Settings };

const producerCommon: NavItem[] = [
  { id: "farms", labelKey: "nav.farms", icon: Tractor },
  { id: "crops", labelKey: "nav.crops", icon: Sprout },
  { id: "activities", labelKey: "nav.activities", icon: ClipboardList },
  { id: "inventory", labelKey: "nav.inventory", icon: Package },
  { id: "listings", labelKey: "nav.listings", icon: ShoppingBasket },
  { id: "enquiries", labelKey: "nav.enquiries", icon: Inbox },
  { id: "ai_summary", labelKey: "nav.ai_summary", icon: Sparkles },
];

/** Single source of truth for frontend route access: a role can only open the tabs listed here. */
export const NAV: Record<UserRole, NavItem[]> = {
  INVESTOR: [overview, { id: "plan_new", labelKey: "nav.plan_new", icon: FilePlus2 }, { id: "plans", labelKey: "nav.plans", icon: FileText }, account],
  FARMER: [overview, ...producerCommon, { id: "cooperatives", labelKey: "nav.cooperatives", icon: Users }, account],
  COOPERATIVE: [overview, { id: "members", labelKey: "nav.members", icon: Users }, ...producerCommon, account],
  BUYER: [overview, { id: "marketplace", labelKey: "nav.marketplace", icon: Store }, { id: "my_enquiries", labelKey: "nav.my_enquiries", icon: Inbox }, account],
  ADMIN: [overview, { id: "users", labelKey: "nav.users", icon: UserCog }, { id: "records", labelKey: "nav.records", icon: Database }, account],
};

export const isAllowedTab = (role: UserRole, tab: string) => NAV[role].some((n) => n.id === tab);
