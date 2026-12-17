import React, { useCallback, useEffect, useState } from "react";
import { API } from "../../api";
import type { Farm, User } from "../../types";
import { Spinner } from "../ui";
import { useI18n } from "../../i18n";
import { ActivitiesPage, CropsPage, FarmsPage, InventoryPage, ListingsPage } from "./ProducerPages";
import { AiSummaryPage, CoopMembersPage, FarmerCooperativesPage, ProducerEnquiries, ProducerOverview } from "./ProducerExtras";

/** Dashboard area shared by the Farmer and Cooperative roles (cooperatives see authorised member farms too). */
export const ProducerArea: React.FC<{ user: User; tab: string; onNavigate: (tab: string) => void }> = ({ user, tab, onNavigate }) => {
  const { t } = useI18n();
  const [farms, setFarms] = useState<Farm[] | null>(null);
  const refreshFarms = useCallback(() => { API.farms().then(setFarms).catch(() => setFarms([])); }, []);
  useEffect(() => { refreshFarms(); }, [refreshFarms]);

  if (farms === null) return <Spinner label={t("common.loading")} />;
  const props = { user, farms, refreshFarms };
  switch (tab) {
    case "farms": return <FarmsPage {...props} />;
    case "crops": return <CropsPage {...props} />;
    case "activities": return <ActivitiesPage {...props} />;
    case "inventory": return <InventoryPage {...props} />;
    case "listings": return <ListingsPage {...props} />;
    case "enquiries": return <ProducerEnquiries />;
    case "ai_summary": return <AiSummaryPage farms={farms} />;
    case "members": return user.role === "COOPERATIVE" ? <CoopMembersPage user={user} /> : <ProducerOverview user={user} onNavigate={onNavigate} />;
    case "cooperatives": return user.role === "FARMER" ? <FarmerCooperativesPage refreshFarms={refreshFarms} /> : <ProducerOverview user={user} onNavigate={onNavigate} />;
    default: return <ProducerOverview user={user} onNavigate={onNavigate} />;
  }
};
