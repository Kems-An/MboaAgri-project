import React, { useCallback, useEffect, useState } from "react";
import { Inbox, MapPin, Search, ShoppingBasket, SlidersHorizontal, Store } from "lucide-react";
import { API, type MarketFilters } from "../../api";
import { useI18n } from "../../i18n";
import { formatDate, formatNumber, formatXAF, REGIONS } from "../../lib/format";
import type { DashboardSummary, Enquiry, Listing, User } from "../../types";
import {
  Alert, Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select, Spinner, StatCard, StatusBadge, Textarea,
  useErrorText, useToast,
} from "../ui";

/* ---------------------------------------------------------------- Overview */
const BuyerOverview: React.FC<{ user: User; onNavigate: (t: string) => void }> = ({ user, onNavigate }) => {
  const { t } = useI18n();
  const [s, setS] = useState<DashboardSummary | null>(null);
  useEffect(() => { API.summary().then(setS).catch(() => setS({})); }, []);
  if (!s) return <Spinner label={t("common.loading")} />;
  return (
    <div>
      <PageHeader title={t("overview.welcome", { name: user.full_name.split(" ")[0] })} subtitle={t("overview.buyer_subtitle")} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <StatCard icon={<Store className="w-5 h-5" />} label={t("overview.active_listings")} value={s.active_listings ?? 0} onClick={() => onNavigate("marketplace")} />
        <StatCard icon={<Inbox className="w-5 h-5" />} label={t("overview.my_enquiries")} value={s.enquiries ?? 0} tone="blue" onClick={() => onNavigate("my_enquiries")} />
        <StatCard icon={<ShoppingBasket className="w-5 h-5" />} label={t("overview.open_enquiries")} value={s.open_enquiries ?? 0} tone="amber" onClick={() => onNavigate("my_enquiries")} />
        <StatCard icon={<Inbox className="w-5 h-5" />} label={t("overview.responded")} value={s.responded_enquiries ?? 0} onClick={() => onNavigate("my_enquiries")} />
      </div>
      <Card className="bg-brand-50/60 border-brand-200">
        <p className="font-bold text-ink-950">{t("buyer.how_title")}</p>
        <p className="text-sm text-ink-700 mt-1">{t("buyer.how_text")}</p>
        <Button className="mt-3" onClick={() => onNavigate("marketplace")}>{t("nav.marketplace")}</Button>
      </Card>
    </div>
  );
};

/* ------------------------------------------------------------- Marketplace */
const emptyFilters = { q: "", crop: "", region: "", min_price: "", max_price: "", min_quantity: "", sort: "newest" };

const Marketplace: React.FC<{ user: User }> = ({ user }) => {
  const { t, lang, label } = useI18n();
  const toast = useToast();
  const errText = useErrorText();
  const [filters, setFilters] = useState<MarketFilters & typeof emptyFilters>(emptyFilters);
  const [applied, setApplied] = useState<MarketFilters>({ sort: "newest" });
  const [crops, setCrops] = useState<string[]>([]);
  const [rows, setRows] = useState<Listing[] | null>(null);
  const [error, setError] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [detail, setDetail] = useState<Listing | null>(null);
  const [form, setForm] = useState({ quantity: "", message: "", contact: user.phone || "" });
  const [formErr, setFormErr] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => { API.marketFilters().then((f) => setCrops(f.crops)).catch(() => undefined); }, []);
  const load = useCallback(() => {
    setRows(null);
    API.marketListings(applied).then((r) => { setRows(r); setError(""); }).catch((e) => { setError(errText(e)); setRows([]); });
  }, [applied]); // eslint-disable-line
  useEffect(() => { load(); }, [load]);

  const apply = (e?: React.FormEvent) => { e?.preventDefault(); setApplied({ ...filters }); };
  const reset = () => { setFilters(emptyFilters); setApplied({ sort: "newest" }); };
  const set = (k: keyof typeof emptyFilters) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setFilters((f) => ({ ...f, [k]: e.target.value }));

  const open = (l: Listing) => { setDetail(l); setForm({ quantity: "", message: "", contact: user.phone || "" }); setFormErr(""); };
  const send = async () => {
    if (!detail) return;
    const q = Number(form.quantity);
    if (!form.quantity || Number.isNaN(q) || q <= 0) { setFormErr(t("err.invalid_quantity")); return; }
    if (q > detail.quantity_kg) { setFormErr(t("err.quantity_exceeds_available")); return; }
    setSending(true);
    setFormErr("");
    try {
      await API.createEnquiry(detail.id, { quantity_kg: q, message: form.message.trim() || undefined, buyer_contact: form.contact.trim() || undefined });
      toast.push("success", t("buyer.enquiry_sent"));
      setDetail(null);
    } catch (e) { setFormErr(errText(e)); } finally { setSending(false); }
  };

  return (
    <div>
      <PageHeader title={t("nav.marketplace")} subtitle={t("buyer.marketplace_subtitle")} />
      <Card className="mb-5">
        <form onSubmit={apply} className="space-y-3" noValidate>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-500" aria-hidden="true" />
              <Input value={filters.q} onChange={set("q")} placeholder={t("buyer.search_placeholder")} aria-label={t("common.search")} className="pl-9" />
            </div>
            <Button type="submit"><Search className="w-4 h-4 sm:hidden" /><span className="hidden sm:inline">{t("common.search")}</span></Button>
            <Button variant="outline" onClick={() => setShowFilters((v) => !v)} aria-expanded={showFilters}><SlidersHorizontal className="w-4 h-4" /><span className="hidden sm:inline">{t("buyer.filters")}</span></Button>
          </div>
          {showFilters && (
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 pt-2">
              <Field label={t("field.crop")}>{(id) => (
                <Select id={id} value={filters.crop} onChange={set("crop")}><option value="">{t("common.all")}</option>{crops.map((c) => <option key={c} value={c}>{label("crop", c)}</option>)}</Select>)}</Field>
              <Field label={t("field.region")}>{(id) => (
                <Select id={id} value={filters.region} onChange={set("region")}><option value="">{t("common.all")}</option>{REGIONS.map((r) => <option key={r} value={r}>{label("region", r)}</option>)}</Select>)}</Field>
              <Field label={t("buyer.min_price")}>{(id) => <Input id={id} type="number" min={0} value={filters.min_price} onChange={set("min_price")} />}</Field>
              <Field label={t("buyer.max_price")}>{(id) => <Input id={id} type="number" min={0} value={filters.max_price} onChange={set("max_price")} />}</Field>
              <Field label={t("buyer.min_quantity")}>{(id) => <Input id={id} type="number" min={0} value={filters.min_quantity} onChange={set("min_quantity")} />}</Field>
              <Field label={t("buyer.sort")}>{(id) => (
                <Select id={id} value={filters.sort} onChange={set("sort")}>
                  {["newest", "price_asc", "price_desc", "quantity_desc"].map((s) => <option key={s} value={s}>{t(`sort.${s}`)}</option>)}
                </Select>)}</Field>
              <div className="col-span-2 lg:col-span-6 flex gap-2 justify-end">
                <Button variant="ghost" onClick={reset}>{t("common.reset")}</Button>
                <Button type="submit" variant="secondary">{t("buyer.apply_filters")}</Button>
              </div>
            </div>
          )}
        </form>
      </Card>

      {error && <Alert tone="error" className="mb-4">{error}</Alert>}
      {rows === null ? <Spinner label={t("common.loading")} /> : rows.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-surface-200"><EmptyState icon={<Store className="w-6 h-6" />} title={t("buyer.no_listings")} text={t("buyer.no_listings_hint")} /></div>
      ) : (
        <>
          <p className="text-sm text-ink-500 mb-3">{t("buyer.results_count", { count: rows.length })}</p>
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {rows.map((l) => (
              <Card key={l.id} className="flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <Badge tone="green">{label("crop", l.crop)}</Badge>
                  <span className="text-xs text-ink-500">{formatDate(l.created_at, lang)}</span>
                </div>
                <h3 className="mt-2 font-bold text-ink-950 leading-snug">{l.title}</h3>
                <p className="text-xs text-ink-500 mt-1 flex items-center gap-1"><MapPin className="w-3.5 h-3.5" aria-hidden="true" />{[l.locality, l.region ? label("region", l.region) : ""].filter(Boolean).join(", ")}</p>
                <p className="text-xs text-ink-500 mt-0.5">{l.seller_name}</p>
                <div className="mt-3 flex items-end justify-between">
                  <div>
                    <div className="text-xl font-extrabold text-brand-700">{formatXAF(l.asking_price_xaf_per_kg, lang)}<span className="text-xs font-semibold text-ink-500"> / kg</span></div>
                    <div className="text-xs text-ink-500">{t("buyer.asking_price")}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-ink-950">{formatNumber(l.quantity_kg, lang)} kg</div>
                    <div className="text-xs text-ink-500">{t("buyer.available")}</div>
                  </div>
                </div>
                <Button variant="secondary" className="mt-4" onClick={() => open(l)}>{t("buyer.view_details")}</Button>
              </Card>
            ))}
          </div>
        </>
      )}

      <Modal open={!!detail} title={detail?.title || ""} onClose={() => setDetail(null)} wide
        footer={<>
          <Button variant="outline" onClick={() => setDetail(null)}>{t("common.cancel")}</Button>
          <Button onClick={send} loading={sending}>{t("buyer.send_enquiry")}</Button>
        </>}>
        {detail && (
          <div className="space-y-4">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              {[
                [t("field.crop"), label("crop", detail.crop)],
                [t("buyer.seller"), detail.seller_name],
                [t("field.region"), [detail.locality, detail.region ? label("region", detail.region) : ""].filter(Boolean).join(", ") || "—"],
                [t("buyer.available"), `${formatNumber(detail.quantity_kg, lang)} kg`],
                [t("buyer.asking_price"), `${formatXAF(detail.asking_price_xaf_per_kg, lang)} / kg`],
                [t("field.available_from"), formatDate(detail.available_from, lang)],
                [t("field.quality_notes"), detail.quality_notes || "—"],
              ].map(([k, v]) => (
                <div key={String(k)}><dt className="text-xs font-bold uppercase tracking-wide text-ink-500">{k}</dt><dd className="font-medium text-ink-950">{v}</dd></div>
              ))}
            </dl>
            {detail.description && <p className="text-sm text-ink-700 whitespace-pre-wrap">{detail.description}</p>}
            <Alert tone="info">{t("buyer.price_note")}</Alert>
            <h3 className="font-bold text-ink-950 pt-1">{t("buyer.enquiry_title")}</h3>
            {formErr && <Alert tone="error">{formErr}</Alert>}
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label={t("field.quantity_kg")} required>{(id) => <Input id={id} type="number" min={0} value={form.quantity} onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))} />}</Field>
              <Field label={t("field.contact")}>{(id) => <Input id={id} value={form.contact} onChange={(e) => setForm((f) => ({ ...f, contact: e.target.value }))} />}</Field>
              <Field label={t("field.message")} className="sm:col-span-2">{(id) => <Textarea id={id} value={form.message} onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))} placeholder={t("buyer.message_placeholder")} />}</Field>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

/* ------------------------------------------------------------ My enquiries */
const MyEnquiries: React.FC = () => {
  const { t, lang, label } = useI18n();
  const toast = useToast();
  const errText = useErrorText();
  const [rows, setRows] = useState<Enquiry[] | null>(null);
  const load = useCallback(() => API.myEnquiries().then(setRows).catch(() => setRows([])), []);
  useEffect(() => { load(); }, [load]);
  return (
    <div>
      <PageHeader title={t("nav.my_enquiries")} subtitle={t("buyer.enquiries_subtitle")} />
      {rows === null ? <Spinner label={t("common.loading")} /> : rows.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-surface-200"><EmptyState icon={<Inbox className="w-6 h-6" />} title={t("buyer.no_enquiries")} text={t("buyer.no_enquiries_hint")} /></div>
      ) : (
        <div className="space-y-3">
          {rows.map((e) => (
            <Card key={e.id}>
              <div className="flex flex-wrap justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold text-ink-950">{e.listing_title}</p>
                  <p className="text-xs text-ink-500">{label("crop", e.crop)} · {e.seller_name} · {formatDate(e.created_at, lang)}</p>
                </div>
                <StatusBadge status={e.status} />
              </div>
              <p className="mt-2 text-sm"><span className="text-ink-500 font-semibold">{t("field.quantity_kg")}: </span>{formatNumber(e.quantity_kg, lang)} kg</p>
              {e.message && <p className="mt-2 text-sm bg-surface-50 rounded-xl border border-surface-200 px-3 py-2 whitespace-pre-wrap">{e.message}</p>}
              {e.seller_response && <p className="mt-2 text-sm bg-brand-50 rounded-xl border border-brand-200 px-3 py-2 whitespace-pre-wrap"><span className="font-semibold">{t("buyer.seller_response")}: </span>{e.seller_response}</p>}
              {e.status !== "CLOSED" && (
                <div className="mt-3 flex justify-end">
                  <Button size="sm" variant="outline" onClick={async () => { try { await API.closeEnquiry(e.id); toast.push("success", t("common.saved")); load(); } catch (err) { toast.push("error", errText(err)); } }}>{t("enquiries.close")}</Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export const BuyerArea: React.FC<{ user: User; tab: string; onNavigate: (tab: string) => void }> = ({ user, tab, onNavigate }) => {
  if (tab === "marketplace") return <Marketplace user={user} />;
  if (tab === "my_enquiries") return <MyEnquiries />;
  return <BuyerOverview user={user} onNavigate={onNavigate} />;
};
