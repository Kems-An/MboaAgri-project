import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle, ClipboardList, Copy, Inbox, Layers, MapPin, Package, ShoppingBasket, Sparkles, Sprout, Tractor, Users,
} from "lucide-react";
import { API } from "../../api";
import { useI18n } from "../../i18n";
import { formatDate, formatNumber } from "../../lib/format";
import type { DashboardSummary, Enquiry, Farm, FarmSummary, Member, Membership, User } from "../../types";
import {
  Alert, Badge, Button, Card, ConfirmDialog, DataTable, EmptyState, Field, Input, Modal, PageHeader, Select, Spinner,
  StatCard, StatusBadge, Textarea, useErrorText, useToast,
} from "../ui";

/* --------------------------------------------------------------- Overview */
export const ProducerOverview: React.FC<{ user: User; onNavigate: (tab: string) => void }> = ({ user, onNavigate }) => {
  const { t } = useI18n();
  const errText = useErrorText();
  const [s, setS] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { API.summary().then(setS).catch((e) => setError(errText(e))); }, []); // eslint-disable-line

  if (error) return <Alert tone="error">{error}</Alert>;
  if (!s) return <Spinner label={t("common.loading")} />;
  const isCoop = user.role === "COOPERATIVE";
  return (
    <div>
      <PageHeader title={t("overview.welcome", { name: user.full_name.split(" ")[0] })} subtitle={t(isCoop ? "overview.coop_subtitle" : "overview.farmer_subtitle")} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <StatCard icon={<Tractor className="w-5 h-5" />} label={t("nav.farms")} value={s.farms} onClick={() => onNavigate("farms")} />
        <StatCard icon={<Sprout className="w-5 h-5" />} label={t("overview.growing_crops")} value={s.growing_crops} onClick={() => onNavigate("crops")} />
        <StatCard icon={<ClipboardList className="w-5 h-5" />} label={t("overview.planned_activities")} value={s.planned_activities} tone="blue" onClick={() => onNavigate("activities")} />
        <StatCard icon={<AlertTriangle className="w-5 h-5" />} label={t("overview.overdue")} value={s.overdue_activities} tone={s.overdue_activities ? "red" : "green"} onClick={() => onNavigate("activities")} />
        <StatCard icon={<Package className="w-5 h-5" />} label={t("nav.inventory")} value={s.inventory_items} onClick={() => onNavigate("inventory")} />
        <StatCard icon={<ShoppingBasket className="w-5 h-5" />} label={t("overview.active_listings")} value={s.active_listings} onClick={() => onNavigate("listings")} />
        <StatCard icon={<Inbox className="w-5 h-5" />} label={t("overview.new_enquiries")} value={s.new_enquiries} tone={s.new_enquiries ? "amber" : "green"} onClick={() => onNavigate("enquiries")} />
        {isCoop
          ? <StatCard icon={<Users className="w-5 h-5" />} label={t("overview.members")} value={s.members} tone="blue" onClick={() => onNavigate("members")} />
          : <StatCard icon={<Layers className="w-5 h-5" />} label={t("overview.hectares")} value={formatNumber(s.hectares, "en", 2)} tone="blue" />}
      </div>

      {s.farms === 0 && (
        <Card className="mb-6 bg-brand-50/60 border-brand-200">
          <p className="font-bold text-ink-950">{t("overview.get_started")}</p>
          <p className="text-sm text-ink-700 mt-1">{t("overview.get_started_text")}</p>
          <Button className="mt-3" onClick={() => onNavigate("farms")}>{t("farms.add")}</Button>
        </Card>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <div className="flex items-center gap-2 font-bold text-ink-950"><Sparkles className="w-4 h-4 text-brand-600" />{t("nav.ai_summary")}</div>
          <p className="text-sm text-ink-500 mt-1">{t("ai.summary_blurb")}</p>
          <Button className="mt-3" variant="secondary" onClick={() => onNavigate("ai_summary")}>{t("ai.generate")}</Button>
        </Card>
        {isCoop ? (
          <Card>
            <div className="flex items-center gap-2 font-bold text-ink-950"><Users className="w-4 h-4 text-brand-600" />{t("coop.code_title")}</div>
            <p className="text-sm text-ink-500 mt-1">{t("coop.code_text")}</p>
            <div className="mt-3 inline-flex items-center rounded-xl bg-surface-100 border border-surface-200 px-3 py-2 font-mono font-bold tracking-wider">{user.cooperative_code}</div>
          </Card>
        ) : (
          <Card>
            <div className="flex items-center gap-2 font-bold text-ink-950"><Users className="w-4 h-4 text-brand-600" />{t("nav.cooperatives")}</div>
            <p className="text-sm text-ink-500 mt-1">{t("farmer_coop.blurb")}</p>
            <Button className="mt-3" variant="secondary" onClick={() => onNavigate("cooperatives")}>{t("farmer_coop.join_title")}</Button>
          </Card>
        )}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------- Enquiries */
export const ProducerEnquiries: React.FC = () => {
  const { t, lang, label } = useI18n();
  const toast = useToast();
  const errText = useErrorText();
  const [rows, setRows] = useState<Enquiry[] | null>(null);
  const [filter, setFilter] = useState("");
  const [active, setActive] = useState<Enquiry | null>(null);
  const [response, setResponse] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(() => API.receivedEnquiries().then(setRows).catch((e) => { setError(errText(e)); setRows([]); }), []); // eslint-disable-line
  useEffect(() => { load(); }, [load]);

  const act = async (e: Enquiry, body: { status?: string; seller_response?: string }) => {
    setSaving(true);
    try {
      await API.respondEnquiry(e.id, body);
      toast.push("success", t("common.saved"));
      setActive(null);
      await load();
    } catch (err) { toast.push("error", errText(err)); } finally { setSaving(false); }
  };

  const shown = (rows || []).filter((r) => !filter || r.status === filter);
  return (
    <div>
      <PageHeader title={t("nav.enquiries")} subtitle={t("enquiries.producer_subtitle")}
        actions={
          <Select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label={t("field.status")} className="w-44">
            <option value="">{t("common.all_statuses")}</option>
            {["NEW", "RESPONDED", "CLOSED"].map((s) => <option key={s} value={s}>{label("status", s)}</option>)}
          </Select>
        } />
      {error && <Alert tone="error" className="mb-4">{error}</Alert>}
      {rows === null ? <Spinner label={t("common.loading")} /> : shown.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-surface-200"><EmptyState icon={<Inbox className="w-6 h-6" />} title={t("enquiries.empty_producer")} text={t("enquiries.empty_producer_hint")} /></div>
      ) : (
        <div className="space-y-3">
          {shown.map((e) => (
            <Card key={e.id}>
              <div className="flex flex-wrap justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold text-ink-950">{e.listing_title}</p>
                  <p className="text-xs text-ink-500">{label("crop", e.crop)} · {e.farm_name} · {formatDate(e.created_at, lang)}</p>
                </div>
                <StatusBadge status={e.status} />
              </div>
              <div className="mt-3 grid sm:grid-cols-3 gap-3 text-sm">
                <div><span className="text-ink-500 font-semibold">{t("enquiries.buyer")}: </span>{e.buyer_name}</div>
                <div><span className="text-ink-500 font-semibold">{t("field.contact")}: </span>{e.buyer_contact || "—"}</div>
                <div><span className="text-ink-500 font-semibold">{t("field.quantity_kg")}: </span>{formatNumber(e.quantity_kg, lang)} kg</div>
              </div>
              {e.message && <p className="mt-3 text-sm bg-surface-50 rounded-xl border border-surface-200 px-3 py-2 whitespace-pre-wrap">{e.message}</p>}
              {e.seller_response && (
                <p className="mt-2 text-sm bg-brand-50 rounded-xl border border-brand-200 px-3 py-2 whitespace-pre-wrap"><span className="font-semibold">{t("enquiries.your_response")}: </span>{e.seller_response}</p>
              )}
              <div className="mt-3 flex flex-wrap gap-2 justify-end">
                {e.status !== "CLOSED" && <Button size="sm" onClick={() => { setActive(e); setResponse(e.seller_response || ""); }}>{t("enquiries.respond")}</Button>}
                {e.status !== "CLOSED" && <Button size="sm" variant="outline" onClick={() => act(e, { status: "CLOSED" })}>{t("enquiries.close")}</Button>}
                {e.status === "CLOSED" && <Button size="sm" variant="outline" onClick={() => act(e, { status: "NEW" })}>{t("enquiries.reopen")}</Button>}
              </div>
            </Card>
          ))}
        </div>
      )}
      <Modal open={!!active} title={t("enquiries.respond")} onClose={() => setActive(null)}
        footer={<>
          <Button variant="outline" onClick={() => setActive(null)}>{t("common.cancel")}</Button>
          <Button loading={saving} disabled={!response.trim()} onClick={() => active && act(active, { seller_response: response.trim(), status: "RESPONDED" })}>{t("enquiries.send_response")}</Button>
        </>}>
        <Field label={t("enquiries.your_response")} required>{(id) => <Textarea id={id} rows={5} value={response} onChange={(e) => setResponse(e.target.value)} />}</Field>
      </Modal>
    </div>
  );
};

/* -------------------------------------------------------------- AI summary */
export const AiSummaryPage: React.FC<{ farms: Farm[] }> = ({ farms }) => {
  const { t, lang } = useI18n();
  const errText = useErrorText();
  const [farmId, setFarmId] = useState("");
  const [result, setResult] = useState<FarmSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const generate = async () => {
    setLoading(true);
    setError("");
    try {
      setResult(await API.farmSummary(lang, farmId ? Number(farmId) : undefined));
    } catch (e) { setError(errText(e)); } finally { setLoading(false); }
  };

  return (
    <div>
      <PageHeader title={t("nav.ai_summary")} subtitle={t("ai.summary_subtitle")} />
      <Card className="mb-5">
        <div className="flex flex-wrap items-end gap-3">
          <Field label={t("field.farm")} className="w-full sm:w-72">
            {(id) => (
              <Select id={id} value={farmId} onChange={(e) => setFarmId(e.target.value)}>
                <option value="">{t("ai.all_farms")}</option>
                {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </Select>
            )}
          </Field>
          <Button onClick={generate} loading={loading}><Sparkles className="w-4 h-4" />{t("ai.generate")}</Button>
        </div>
      </Card>
      {error && <Alert tone="error" className="mb-4">{error}</Alert>}
      {result && (
        <Card>
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="font-display font-bold text-lg text-ink-950">{t("ai.summary_title")}</h2>
            <Badge tone="blue">{t("ai.generated_by", { provider: result.provider })}</Badge>
          </div>
          <p className="text-sm text-ink-950 leading-relaxed">{result.summary}</p>
          {result.highlights.length > 0 && (
            <div className="mt-4">
              <h3 className="text-xs font-bold uppercase tracking-wide text-ink-500 mb-1.5">{t("ai.highlights")}</h3>
              <ul className="list-disc pl-5 space-y-1 text-sm">{result.highlights.map((h, i) => <li key={i}>{h}</li>)}</ul>
            </div>
          )}
          <div className="mt-4">
            <h3 className="text-xs font-bold uppercase tracking-wide text-ink-500 mb-1.5">{t("ai.attention")}</h3>
            <ul className="space-y-1.5 text-sm">{result.attention.map((h, i) => (
              <li key={i} className="flex gap-2"><AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" aria-hidden="true" /><span>{h}</span></li>
            ))}</ul>
          </div>
          <p className="mt-4 text-xs text-ink-500">{result.disclaimer}</p>
        </Card>
      )}
    </div>
  );
};

/* ---------------------------------------------------- Cooperative members -- */
export const CoopMembersPage: React.FC<{ user: User }> = ({ user }) => {
  const { t, lang } = useI18n();
  const toast = useToast();
  const errText = useErrorText();
  const [rows, setRows] = useState<Member[] | null>(null);
  const [remove, setRemove] = useState<Member | null>(null);
  const load = useCallback(() => API.coopMembers().then(setRows).catch(() => setRows([])), []);
  useEffect(() => { load(); }, [load]);

  const copy = async () => {
    try { await navigator.clipboard.writeText(user.cooperative_code || ""); toast.push("success", t("common.copied")); } catch { /* clipboard unavailable */ }
  };
  return (
    <div>
      <PageHeader title={t("nav.members")} subtitle={t("coop.members_subtitle")} />
      <Card className="mb-5 bg-brand-50/60 border-brand-200">
        <p className="font-bold text-ink-950">{t("coop.code_title")}</p>
        <p className="text-sm text-ink-700 mt-1">{t("coop.code_text")}</p>
        <div className="mt-3 flex items-center gap-2">
          <div className="rounded-xl bg-white border border-brand-200 px-4 py-2.5 font-mono text-lg font-bold tracking-wider">{user.cooperative_code}</div>
          <Button variant="outline" onClick={copy}><Copy className="w-4 h-4" />{t("common.copy")}</Button>
        </div>
      </Card>
      {rows === null ? <Spinner label={t("common.loading")} /> : rows.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-surface-200"><EmptyState icon={<Users className="w-6 h-6" />} title={t("coop.no_members")} text={t("coop.no_members_hint")} /></div>
      ) : (
        <DataTable rows={rows} rowKey={(r) => r.id}
          columns={[
            { header: t("field.full_name"), cell: (r) => <span className="font-semibold">{r.farmer_name}</span> },
            { header: t("field.region"), cell: (r) => r.region || "—" },
            { header: t("field.phone"), cell: (r) => r.phone || "—" },
            { header: t("nav.farms"), cell: (r) => r.farms },
            { header: t("coop.joined"), cell: (r) => formatDate(r.joined_at, lang) },
          ]}
          actions={(r) => <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-50" onClick={() => setRemove(r)}>{t("coop.remove_member")}</Button>} />
      )}
      <ConfirmDialog open={!!remove} title={t("coop.remove_member")} message={t("coop.remove_confirm")} onCancel={() => setRemove(null)}
        onConfirm={async () => { if (!remove) return; try { await API.removeMember(remove.id); toast.push("success", t("common.saved")); setRemove(null); load(); } catch (e) { toast.push("error", errText(e)); setRemove(null); } }} />
    </div>
  );
};

/* ------------------------------------------- Farmer: authorise cooperative -- */
export const FarmerCooperativesPage: React.FC<{ refreshFarms: () => void }> = () => {
  const { t, lang } = useI18n();
  const toast = useToast();
  const errText = useErrorText();
  const [rows, setRows] = useState<Membership[] | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [leave, setLeave] = useState<Membership | null>(null);
  const load = useCallback(() => API.myCooperatives().then(setRows).catch(() => setRows([])), []);
  useEffect(() => { load(); }, [load]);

  const join = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!code.trim()) { setError(t("err.required")); return; }
    setBusy(true);
    try {
      await API.joinCooperative(code.trim());
      toast.push("success", t("farmer_coop.joined"));
      setCode("");
      load();
    } catch (err) { setError(errText(err)); } finally { setBusy(false); }
  };
  return (
    <div>
      <PageHeader title={t("nav.cooperatives")} subtitle={t("farmer_coop.subtitle")} />
      <Card className="mb-5">
        <h2 className="font-bold text-ink-950">{t("farmer_coop.join_title")}</h2>
        <p className="text-sm text-ink-500 mt-1 mb-3">{t("farmer_coop.join_text")}</p>
        {error && <Alert tone="error" className="mb-3">{error}</Alert>}
        <form onSubmit={join} className="flex flex-wrap items-end gap-3" noValidate>
          <Field label={t("farmer_coop.code")} className="w-full sm:w-64">{(id) => <Input id={id} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="COOP-XXXXXX" autoComplete="off" />}</Field>
          <Button type="submit" loading={busy}><MapPin className="w-4 h-4" />{t("farmer_coop.join")}</Button>
        </form>
      </Card>
      <h2 className="font-bold text-ink-950 mb-2">{t("farmer_coop.my_coops")}</h2>
      {rows === null ? <Spinner label={t("common.loading")} /> : rows.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-surface-200"><EmptyState title={t("farmer_coop.none")} /></div>
      ) : (
        <DataTable rows={rows} rowKey={(r) => r.id}
          columns={[
            { header: t("farmer_coop.coop"), cell: (r) => <span className="font-semibold">{r.cooperative_name}</span> },
            { header: t("field.region"), cell: (r) => r.region || "—" },
            { header: t("coop.joined"), cell: (r) => formatDate(r.joined_at, lang) },
          ]}
          actions={(r) => <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-50" onClick={() => setLeave(r)}>{t("farmer_coop.revoke")}</Button>} />
      )}
      <ConfirmDialog open={!!leave} title={t("farmer_coop.revoke")} message={t("farmer_coop.revoke_confirm")} onCancel={() => setLeave(null)}
        onConfirm={async () => { if (!leave) return; try { await API.leaveCooperative(leave.id); toast.push("success", t("common.saved")); setLeave(null); load(); } catch (e) { toast.push("error", errText(e)); setLeave(null); } }} />
    </div>
  );
};
