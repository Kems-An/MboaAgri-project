import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { API } from "../../api";
import { useI18n } from "../../i18n";
import { COMMON_CROPS, REGIONS, formatDate, formatNumber, formatXAF } from "../../lib/format";
import type { CropRecord, Farm, FarmActivity, InventoryItem, Listing, User } from "../../types";
import { Badge, Button, StatusBadge, useErrorText, useToast } from "../ui";
import { ResourceManager, num, str, type FieldDef } from "../ui/ResourceManager";

interface PageProps { user: User; farms: Farm[]; refreshFarms: () => void }

const CROP_LIST = COMMON_CROPS as readonly string[];

/** crop select + optional free text when "other" is chosen */
function cropForm(value?: string | null) {
  if (!value) return { crop: "", crop_other: "" };
  return CROP_LIST.includes(value) ? { crop: value, crop_other: "" } : { crop: "other", crop_other: value };
}
const cropBody = (f: Record<string, string>) => (f.crop === "other" ? (f.crop_other || "").trim() : f.crop);

function useFarmOptions(farms: Farm[], user: User) {
  return useMemo(() => farms.map((f) => ({
    value: String(f.id),
    label: f.owner_id !== user.id && f.owner_name ? `${f.name} — ${f.owner_name}` : `${f.name} (${f.region})`,
  })), [farms, user.id]);
}

function useCropFields(t: (k: string) => string) {
  return (required = true): FieldDef[] => [
    {
      name: "crop", label: t("field.crop"), type: "select", required,
      options: COMMON_CROPS.map((c) => ({ value: c, label: t(`crop.${c}`) })),
    },
    { name: "crop_other", label: t("field.crop_other"), type: "text", required: true, visible: (f) => f.crop === "other" },
  ];
}

/* ------------------------------------------------------------------ Farms */
export const FarmsPage: React.FC<PageProps> = ({ user, refreshFarms }) => {
  const { t, lang, label } = useI18n();
  const fields: FieldDef[] = [
    { name: "name", label: t("field.farm_name"), type: "text", required: true },
    { name: "region", label: t("field.region"), type: "select", required: true, options: REGIONS.map((r) => ({ value: r, label: label("region", r) })) },
    { name: "locality", label: t("field.locality"), type: "text" },
    { name: "size_hectares", label: t("field.size_ha"), type: "number", required: true, min: 0.01 },
    { name: "soil_type", label: t("field.soil_type"), type: "text" },
    { name: "water_source", label: t("field.water_source"), type: "text" },
    { name: "notes", label: t("field.notes"), type: "textarea" },
  ];
  return (
    <ResourceManager<Farm>
      title={t("nav.farms")} subtitle={t("farms.subtitle")} addLabel={t("farms.add")}
      emptyTitle={t("farms.empty")} emptyText={t("farms.empty_hint")}
      load={API.farms} save={API.saveFarm} remove={API.deleteFarm} onChanged={refreshFarms}
      deleteMessage={t("farms.delete_confirm")}
      fields={fields}
      searchText={(f) => `${f.name} ${f.region} ${f.locality || ""} ${f.owner_name || ""}`}
      toForm={(r) => ({
        name: r?.name ?? "", region: r?.region ?? "", locality: r?.locality ?? "", size_hectares: r ? String(r.size_hectares) : "",
        soil_type: r?.soil_type ?? "", water_source: r?.water_source ?? "", notes: r?.notes ?? "",
      })}
      toBody={(f) => ({
        name: f.name.trim(), region: f.region, locality: str(f.locality), size_hectares: num(f.size_hectares),
        soil_type: str(f.soil_type), water_source: str(f.water_source), notes: str(f.notes),
      })}
      columns={[
        { header: t("field.farm_name"), cell: (r) => <span className="font-semibold">{r.name}</span> },
        { header: t("field.region"), cell: (r) => label("region", r.region) },
        { header: t("field.locality"), cell: (r) => r.locality || "—" },
        { header: t("field.size_ha"), cell: (r) => `${formatNumber(r.size_hectares, lang, 2)} ha` },
        { header: t("field.soil_type"), cell: (r) => r.soil_type || "—", mobileHidden: true },
        ...(user.role === "COOPERATIVE" ? [{ header: t("field.owner"), cell: (r: Farm) => (r.owner_id === user.id ? t("common.you") : r.owner_name || "—") }] : []),
      ]}
    />
  );
};

/* ------------------------------------------------------------------ Crops */
export const CropsPage: React.FC<PageProps> = ({ user, farms }) => {
  const { t, lang, label } = useI18n();
  const farmOptions = useFarmOptions(farms, user);
  const cropFields = useCropFields(t);
  const fields: FieldDef[] = [
    { name: "farm_id", label: t("field.farm"), type: "select", required: true, options: farmOptions },
    ...cropFields(),
    { name: "variety", label: t("field.variety"), type: "text" },
    { name: "area_hectares", label: t("field.area_ha"), type: "number", required: true, min: 0.01 },
    { name: "status", label: t("field.status"), type: "select", required: true, options: ["PLANNED", "GROWING", "HARVESTED"].map((s) => ({ value: s, label: label("status", s) })) },
    { name: "planting_date", label: t("field.planting_date"), type: "date" },
    { name: "expected_harvest_date", label: t("field.expected_harvest"), type: "date" },
    { name: "actual_harvest_date", label: t("field.actual_harvest"), type: "date", visible: (f) => f.status === "HARVESTED" },
    { name: "harvest_quantity_kg", label: t("field.harvest_qty"), type: "number", min: 0, visible: (f) => f.status === "HARVESTED" },
    { name: "notes", label: t("field.notes"), type: "textarea" },
  ];
  return (
    <ResourceManager<CropRecord>
      title={t("nav.crops")} subtitle={t("crops.subtitle")} addLabel={t("crops.add")}
      emptyTitle={t("crops.empty")} emptyText={t("crops.empty_hint")}
      blockedMessage={farms.length === 0 ? t("common.need_farm") : undefined}
      load={API.crops} save={API.saveCrop} remove={API.deleteCrop} reloadKey={farms.length}
      fields={fields}
      searchText={(c) => `${c.crop} ${c.variety || ""} ${c.farm_name || ""}`}
      toForm={(r) => ({
        farm_id: r ? String(r.farm_id) : farms.length === 1 ? String(farms[0].id) : "", ...cropForm(r?.crop), variety: r?.variety ?? "",
        area_hectares: r ? String(r.area_hectares) : "", status: r?.status ?? "PLANNED", planting_date: r?.planting_date ?? "",
        expected_harvest_date: r?.expected_harvest_date ?? "", actual_harvest_date: r?.actual_harvest_date ?? "",
        harvest_quantity_kg: r?.harvest_quantity_kg != null ? String(r.harvest_quantity_kg) : "", notes: r?.notes ?? "",
      })}
      toBody={(f) => ({
        farm_id: Number(f.farm_id), crop: cropBody(f), variety: str(f.variety), area_hectares: num(f.area_hectares), status: f.status,
        planting_date: str(f.planting_date), expected_harvest_date: str(f.expected_harvest_date),
        actual_harvest_date: f.status === "HARVESTED" ? str(f.actual_harvest_date) : null,
        harvest_quantity_kg: f.status === "HARVESTED" ? num(f.harvest_quantity_kg) : null, notes: str(f.notes),
      })}
      columns={[
        { header: t("field.crop"), cell: (r) => <span className="font-semibold">{label("crop", r.crop)}{r.variety ? ` · ${r.variety}` : ""}</span> },
        { header: t("field.farm"), cell: (r) => r.farm_name || "—" },
        { header: t("field.area_ha"), cell: (r) => `${formatNumber(r.area_hectares, lang, 2)} ha` },
        { header: t("field.planting_date"), cell: (r) => formatDate(r.planting_date, lang) },
        { header: t("field.expected_harvest"), cell: (r) => formatDate(r.expected_harvest_date, lang) },
        { header: t("field.harvest_qty"), cell: (r) => (r.harvest_quantity_kg != null ? `${formatNumber(r.harvest_quantity_kg, lang)} kg` : "—") },
        { header: t("field.status"), cell: (r) => <StatusBadge status={r.status} /> },
      ]}
    />
  );
};

/* ------------------------------------------------------------- Activities */
export const ActivitiesPage: React.FC<PageProps> = ({ user, farms }) => {
  const { t, lang, label } = useI18n();
  const toast = useToast();
  const errText = useErrorText();
  const farmOptions = useFarmOptions(farms, user);
  const [crops, setCrops] = useState<CropRecord[]>([]);
  useEffect(() => { API.crops().then(setCrops).catch(() => setCrops([])); }, [farms.length]);

  const fields: FieldDef[] = [
    { name: "farm_id", label: t("field.farm"), type: "select", required: true, options: farmOptions },
    { name: "crop_id", label: t("field.crop_record"), type: "select", options: crops.map((c) => ({ value: String(c.id), label: `${label("crop", c.crop)} — ${c.farm_name}` })), hint: t("activities.crop_hint") },
    { name: "activity_type", label: t("field.activity_type"), type: "select", required: true, options: ["LAND_PREPARATION", "PLANTING", "WEEDING", "HARVESTING", "OTHER"].map((a) => ({ value: a, label: label("activity", a) })) },
    { name: "activity_date", label: t("field.date"), type: "date", required: true },
    { name: "status", label: t("field.status"), type: "select", required: true, options: ["PLANNED", "DONE"].map((s) => ({ value: s, label: label("status", s) })) },
    { name: "quantity_kg", label: t("field.harvest_qty"), type: "number", min: 0, visible: (f) => f.activity_type === "HARVESTING", hint: t("activities.harvest_hint") },
    { name: "cost_xaf", label: t("field.cost_xaf"), type: "number", min: 0 },
    { name: "notes", label: t("field.notes"), type: "textarea" },
  ];
  const today = new Date().toISOString().slice(0, 10);
  return (
    <ResourceManager<FarmActivity>
      title={t("nav.activities")} subtitle={t("activities.subtitle")} addLabel={t("activities.add")}
      emptyTitle={t("activities.empty")} emptyText={t("activities.empty_hint")}
      blockedMessage={farms.length === 0 ? t("common.need_farm") : undefined}
      load={API.activities} save={API.saveActivity} remove={API.deleteActivity} reloadKey={`${farms.length}-${crops.length}`}
      fields={fields}
      searchText={(a) => `${a.activity_type} ${a.crop_name || ""} ${a.farm_name || ""} ${a.notes || ""}`}
      toForm={(r) => ({
        farm_id: r ? String(r.farm_id) : farms.length === 1 ? String(farms[0].id) : "", crop_id: r?.crop_id != null ? String(r.crop_id) : "",
        activity_type: r?.activity_type ?? "LAND_PREPARATION", activity_date: r?.activity_date ?? today, status: r?.status ?? "PLANNED",
        quantity_kg: r?.quantity_kg != null ? String(r.quantity_kg) : "", cost_xaf: r?.cost_xaf != null ? String(r.cost_xaf) : "", notes: r?.notes ?? "",
      })}
      toBody={(f) => ({
        farm_id: Number(f.farm_id), crop_id: f.crop_id ? Number(f.crop_id) : null, activity_type: f.activity_type,
        activity_date: f.activity_date, status: f.status, quantity_kg: f.activity_type === "HARVESTING" ? num(f.quantity_kg) : null,
        cost_xaf: num(f.cost_xaf), notes: str(f.notes),
      })}
      extraRowActions={(r, reload) => r.status === "PLANNED" ? (
        <Button size="sm" variant="secondary" onClick={async () => {
          try {
            await API.saveActivity(r.id, {
              farm_id: r.farm_id, crop_id: r.crop_id ?? null, activity_type: r.activity_type, activity_date: r.activity_date,
              status: "DONE", quantity_kg: r.quantity_kg ?? null, cost_xaf: r.cost_xaf ?? null, notes: r.notes ?? null,
            });
            toast.push("success", t("common.saved"));
            reload();
          } catch (e) { toast.push("error", errText(e)); }
        }}><CheckCircle2 className="w-3.5 h-3.5" /><span className="hidden lg:inline">{t("activities.mark_done")}</span></Button>
      ) : null}
      columns={[
        { header: t("field.activity_type"), cell: (r) => <span className="font-semibold">{label("activity", r.activity_type)}</span> },
        { header: t("field.date"), cell: (r) => (
          <span>{formatDate(r.activity_date, lang)}{r.status === "PLANNED" && r.activity_date < today && <span className="ml-2"><Badge tone="red">{t("activities.overdue")}</Badge></span>}</span>
        ) },
        { header: t("field.farm"), cell: (r) => r.farm_name || "—" },
        { header: t("field.crop"), cell: (r) => (r.crop_name ? label("crop", r.crop_name) : "—") },
        { header: t("field.harvest_qty"), cell: (r) => (r.quantity_kg != null ? `${formatNumber(r.quantity_kg, lang)} kg` : "—"), mobileHidden: true },
        { header: t("field.status"), cell: (r) => <StatusBadge status={r.status} /> },
      ]}
    />
  );
};

/* -------------------------------------------------------------- Inventory */
const UNITS = ["kg", "g", "bags", "litres", "units", "plants"];

export const InventoryPage: React.FC<PageProps> = ({ user, farms }) => {
  const { t, lang, label } = useI18n();
  const farmOptions = useFarmOptions(farms, user);
  const fields: FieldDef[] = [
    { name: "farm_id", label: t("field.farm"), type: "select", required: true, options: farmOptions },
    { name: "item_type", label: t("field.item_type"), type: "select", required: true, options: ["INPUT", "PRODUCE"].map((s) => ({ value: s, label: label("inventory", s) })) },
    { name: "name", label: t("field.item_name"), type: "text", required: true, placeholder: t("inventory.name_placeholder") },
    { name: "quantity", label: t("field.quantity"), type: "number", required: true, min: 0 },
    { name: "unit", label: t("field.unit"), type: "select", required: true, options: UNITS.map((u) => ({ value: u, label: label("unit", u) })) },
    { name: "notes", label: t("field.notes"), type: "textarea" },
  ];
  return (
    <ResourceManager<InventoryItem>
      title={t("nav.inventory")} subtitle={t("inventory.subtitle")} addLabel={t("inventory.add")}
      emptyTitle={t("inventory.empty")} emptyText={t("inventory.empty_hint")}
      blockedMessage={farms.length === 0 ? t("common.need_farm") : undefined}
      load={API.inventory} save={API.saveInventory} remove={API.deleteInventory} reloadKey={farms.length}
      fields={fields}
      searchText={(i) => `${i.name} ${i.farm_name || ""} ${i.item_type}`}
      toForm={(r) => ({
        farm_id: r ? String(r.farm_id) : farms.length === 1 ? String(farms[0].id) : "", item_type: r?.item_type ?? "INPUT", name: r?.name ?? "",
        quantity: r ? String(r.quantity) : "", unit: r?.unit ?? "kg", notes: r?.notes ?? "",
      })}
      toBody={(f) => ({ farm_id: Number(f.farm_id), item_type: f.item_type, name: f.name.trim(), quantity: num(f.quantity), unit: f.unit, notes: str(f.notes) })}
      columns={[
        { header: t("field.item_name"), cell: (r) => <span className="font-semibold">{r.name}</span> },
        { header: t("field.item_type"), cell: (r) => <Badge tone={r.item_type === "INPUT" ? "blue" : "green"}>{label("inventory", r.item_type)}</Badge> },
        { header: t("field.quantity"), cell: (r) => (
          <span>{formatNumber(r.quantity, lang, 2)} {label("unit", r.unit)}{r.quantity <= 0 && <span className="ml-2"><Badge tone="red">{t("inventory.out_of_stock")}</Badge></span>}</span>
        ) },
        { header: t("field.farm"), cell: (r) => r.farm_name || "—" },
        { header: t("field.updated"), cell: (r) => formatDate(r.updated_at, lang), mobileHidden: true },
      ]}
    />
  );
};

/* --------------------------------------------------------------- Listings */
export const ListingsPage: React.FC<PageProps> = ({ user, farms }) => {
  const { t, lang, label } = useI18n();
  const farmOptions = useFarmOptions(farms, user);
  const cropFields = useCropFields(t);
  const fields: FieldDef[] = [
    { name: "farm_id", label: t("field.farm"), type: "select", required: true, options: farmOptions },
    ...cropFields(),
    { name: "title", label: t("field.listing_title"), type: "text", required: true, full: true },
    { name: "quantity_kg", label: t("field.quantity_kg"), type: "number", required: true, min: 0.01 },
    { name: "asking_price_xaf_per_kg", label: t("field.asking_price"), type: "number", required: true, min: 0.01, hint: t("listings.price_hint") },
    { name: "quality_notes", label: t("field.quality_notes"), type: "text" },
    { name: "available_from", label: t("field.available_from"), type: "date" },
    { name: "status", label: t("field.status"), type: "select", required: true, options: ["ACTIVE", "DRAFT", "CLOSED"].map((s) => ({ value: s, label: label("status", s) })), hint: t("listings.status_hint") },
    { name: "description", label: t("field.description"), type: "textarea" },
  ];
  return (
    <ResourceManager<Listing>
      title={t("nav.listings")} subtitle={t("listings.subtitle")} addLabel={t("listings.add")}
      emptyTitle={t("listings.empty")} emptyText={t("listings.empty_hint")}
      blockedMessage={farms.length === 0 ? t("common.need_farm") : undefined}
      load={API.myListings} save={API.saveListing} remove={API.deleteListing} reloadKey={farms.length}
      canEdit={(l) => l.status !== "SUSPENDED"}
      fields={fields}
      searchText={(l) => `${l.title} ${l.crop} ${l.farm_name || ""}`}
      toForm={(r) => ({
        farm_id: r ? String(r.farm_id) : farms.length === 1 ? String(farms[0].id) : "", ...cropForm(r?.crop), title: r?.title ?? "",
        quantity_kg: r ? String(r.quantity_kg) : "", asking_price_xaf_per_kg: r ? String(r.asking_price_xaf_per_kg) : "",
        quality_notes: r?.quality_notes ?? "", available_from: r?.available_from ?? "", status: r?.status ?? "ACTIVE", description: r?.description ?? "",
      })}
      toBody={(f) => ({
        farm_id: Number(f.farm_id), crop: cropBody(f), title: f.title.trim(), quantity_kg: num(f.quantity_kg),
        asking_price_xaf_per_kg: num(f.asking_price_xaf_per_kg), quality_notes: str(f.quality_notes),
        available_from: str(f.available_from), status: f.status, description: str(f.description),
      })}
      columns={[
        { header: t("field.listing_title"), cell: (r) => <span className="font-semibold">{r.title}</span> },
        { header: t("field.crop"), cell: (r) => label("crop", r.crop) },
        { header: t("field.farm"), cell: (r) => r.farm_name || "—", mobileHidden: true },
        { header: t("field.quantity_kg"), cell: (r) => `${formatNumber(r.quantity_kg, lang)} kg` },
        { header: t("field.asking_price"), cell: (r) => `${formatXAF(r.asking_price_xaf_per_kg, lang)}/kg` },
        { header: t("nav.enquiries"), cell: (r) => r.enquiry_count ?? 0 },
        { header: t("field.status"), cell: (r) => <StatusBadge status={r.status} /> },
      ]}
    />
  );
};
