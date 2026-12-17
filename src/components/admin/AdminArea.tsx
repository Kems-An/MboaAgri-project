import React, { useCallback, useEffect, useState } from "react";
import { Ban, CheckCircle2, FileText, Inbox, Plus, Search, ShoppingBasket, Tractor, Users } from "lucide-react";
import { API } from "../../api";
import { useI18n } from "../../i18n";
import { formatDate, formatNumber, formatXAF, REGIONS } from "../../lib/format";
import type { DashboardSummary, User } from "../../types";
import {
  Alert, Badge, Button, Card, ConfirmDialog, DataTable, EmptyState, Field, Input, Modal, PageHeader, Select, Spinner, StatCard,
  StatusBadge, useErrorText, useToast, type Column,
} from "../ui";

const ROLES = ["INVESTOR", "FARMER", "COOPERATIVE", "BUYER", "ADMIN"];

/* ---------------------------------------------------------------- overview */
const AdminOverview: React.FC<{ user: User; onNavigate: (tab: string) => void }> = ({ user, onNavigate }) => {
  const { t, label } = useI18n();
  const [s, setS] = useState<DashboardSummary | null>(null);
  useEffect(() => { API.adminStats().then(setS).catch(() => setS({})); }, []);
  if (!s) return <Spinner label={t("common.loading")} />;
  return (
    <div>
      <PageHeader title={t("overview.welcome", { name: user.full_name.split(" ")[0] })} subtitle={t("overview.admin_subtitle")} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <StatCard icon={<Users className="w-5 h-5" />} label={t("nav.users")} value={s.users ?? 0} onClick={() => onNavigate("users")} />
        <StatCard icon={<Ban className="w-5 h-5" />} label={t("admin.suspended")} value={s.suspended_users ?? 0} tone={s.suspended_users ? "red" : "green"} onClick={() => onNavigate("users")} />
        <StatCard icon={<Tractor className="w-5 h-5" />} label={t("nav.farms")} value={s.farms ?? 0} tone="blue" onClick={() => onNavigate("records")} />
        <StatCard icon={<ShoppingBasket className="w-5 h-5" />} label={t("admin.listings_active", { n: s.active_listings ?? 0 })} value={s.listings ?? 0} onClick={() => onNavigate("records")} />
        <StatCard icon={<Inbox className="w-5 h-5" />} label={t("nav.enquiries")} value={s.enquiries ?? 0} tone="amber" onClick={() => onNavigate("records")} />
        <StatCard icon={<FileText className="w-5 h-5" />} label={t("nav.plans")} value={s.plans ?? 0} tone="amber" onClick={() => onNavigate("records")} />
      </div>
      <Card>
        <h2 className="font-bold text-ink-950 mb-3">{t("admin.users_by_role")}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {ROLES.map((r) => (
            <div key={r} className="rounded-xl bg-surface-50 border border-surface-200 px-3 py-2.5">
              <div className="text-2xl font-extrabold text-ink-950">{s.users_by_role?.[r] ?? 0}</div>
              <div className="text-xs font-semibold text-ink-500 uppercase tracking-wide">{label("role", r)}</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

/* ------------------------------------------------------------------- users */
const UsersPage: React.FC<{ me: User }> = ({ me }) => {
  const { t, lang, label } = useI18n();
  const toast = useToast();
  const errText = useErrorText();
  const [rows, setRows] = useState<User[] | null>(null);
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<{ user: User; status: string } | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ full_name: "", email: "", password: "", role: "FARMER", region: "" });
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    API.adminUsers({ q: q.trim() || undefined, role: role || undefined, status: status || undefined })
      .then((r) => { setRows(r); setError(""); }).catch((e) => { setError(errText(e)); setRows([]); });
  }, [q, role, status]); // eslint-disable-line
  useEffect(() => { const h = setTimeout(load, 250); return () => clearTimeout(h); }, [load]);

  const change = async (u: User, body: { role?: string; status?: string }) => {
    try { await API.adminUpdateUser(u.id, body); toast.push("success", t("common.saved")); load(); } catch (e) { toast.push("error", errText(e)); load(); }
  };

  const create = async () => {
    setFormError("");
    if (!form.full_name.trim() || !form.email.trim() || !form.password) { setFormError(t("err.required")); return; }
    setSaving(true);
    try {
      await API.adminCreateUser({ ...form, region: form.region || undefined });
      toast.push("success", t("common.saved"));
      setCreating(false);
      setForm({ full_name: "", email: "", password: "", role: "FARMER", region: "" });
      load();
    } catch (e) { setFormError(errText(e)); } finally { setSaving(false); }
  };

  return (
    <div>
      <PageHeader title={t("nav.users")} subtitle={t("admin.users_subtitle")} actions={<Button onClick={() => { setFormError(""); setCreating(true); }}><Plus className="w-4 h-4" />{t("admin.create_user")}</Button>} />
      <Card className="mb-4">
        <div className="grid sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-500" aria-hidden="true" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("admin.search_users")} aria-label={t("common.search")} className="pl-9" />
          </div>
          <Select value={role} onChange={(e) => setRole(e.target.value)} aria-label={t("field.role")}><option value="">{t("admin.all_roles")}</option>{ROLES.map((r) => <option key={r} value={r}>{label("role", r)}</option>)}</Select>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label={t("field.status")}><option value="">{t("common.all_statuses")}</option>{["ACTIVE", "SUSPENDED"].map((s) => <option key={s} value={s}>{label("status", s)}</option>)}</Select>
        </div>
      </Card>
      {error && <Alert tone="error" className="mb-4">{error}</Alert>}
      {rows === null ? <Spinner label={t("common.loading")} /> : rows.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-surface-200"><EmptyState title={t("common.no_results")} /></div>
      ) : (
        <DataTable rows={rows} rowKey={(r) => r.id}
          columns={[
            { header: t("field.full_name"), cell: (r) => <div><span className="font-semibold">{r.full_name}</span>{r.id === me.id && <span className="ml-2"><Badge tone="blue">{t("common.you")}</Badge></span>}<div className="text-xs text-ink-500">{r.email}</div></div> },
            { header: t("field.role"), cell: (r) => (
              <Select value={r.role} disabled={r.id === me.id} aria-label={`${t("field.role")} – ${r.full_name}`} className="py-1.5 w-44" onChange={(e) => change(r, { role: e.target.value })}>
                {ROLES.map((x) => <option key={x} value={x}>{label("role", x)}</option>)}
              </Select>) },
            { header: t("field.region"), cell: (r) => (r.region ? label("region", r.region) : "—"), mobileHidden: true },
            { header: t("admin.joined"), cell: (r) => formatDate(r.created_at, lang), mobileHidden: true },
            { header: t("field.status"), cell: (r) => <StatusBadge status={r.status} /> },
          ]}
          actions={(r) => r.id === me.id ? null : r.status === "ACTIVE"
            ? <Button size="sm" variant="outline" className="text-red-600" onClick={() => setConfirm({ user: r, status: "SUSPENDED" })}><Ban className="w-3.5 h-3.5" />{t("admin.suspend")}</Button>
            : <Button size="sm" variant="secondary" onClick={() => change(r, { status: "ACTIVE" })}><CheckCircle2 className="w-3.5 h-3.5" />{t("admin.activate")}</Button>}
        />
      )}
      <ConfirmDialog open={!!confirm} title={t("admin.suspend")} message={t("admin.suspend_confirm", { name: confirm?.user.full_name || "" })} onCancel={() => setConfirm(null)}
        onConfirm={() => { if (confirm) change(confirm.user, { status: confirm.status }); setConfirm(null); }} />
      <Modal open={creating} title={t("admin.create_user")} onClose={() => setCreating(false)}
        footer={<><Button variant="outline" onClick={() => setCreating(false)}>{t("common.cancel")}</Button><Button onClick={create} loading={saving}>{t("common.save")}</Button></>}>
        {formError && <Alert tone="error" className="mb-3">{formError}</Alert>}
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label={t("field.full_name")} required>{(id) => <Input id={id} value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />}</Field>
          <Field label={t("field.email")} required>{(id) => <Input id={id} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />}</Field>
          <Field label={t("field.password")} required hint={t("auth.password_hint")}>{(id) => <Input id={id} type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />}</Field>
          <Field label={t("field.role")} required>{(id) => <Select id={id} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{ROLES.map((x) => <option key={x} value={x}>{label("role", x)}</option>)}</Select>}</Field>
          <Field label={t("field.region")}>{(id) => <Select id={id} value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })}><option value="">—</option>{REGIONS.map((r) => <option key={r} value={r}>{label("region", r)}</option>)}</Select>}</Field>
        </div>
        {form.role === "ADMIN" && <Alert tone="warning" className="mt-3">{t("admin.admin_warning")}</Alert>}
      </Modal>
    </div>
  );
};

/* ----------------------------------------------------------------- records */
type Kind = "farms" | "listings" | "enquiries" | "plans";
const RecordsPage: React.FC = () => {
  const { t, lang, label } = useI18n();
  const toast = useToast();
  const errText = useErrorText();
  const [kind, setKind] = useState<Kind>("farms");
  const [rows, setRows] = useState<any[] | null>(null);
  const [error, setError] = useState("");
  const [del, setDel] = useState<any | null>(null);

  const load = useCallback(() => {
    setRows(null);
    API.adminRecords(kind).then((r) => { setRows(r); setError(""); }).catch((e) => { setError(errText(e)); setRows([]); });
  }, [kind]); // eslint-disable-line
  useEffect(() => { load(); }, [load]);

  const cols: Record<Kind, Column<any>[]> = {
    farms: [
      { header: t("field.farm_name"), cell: (r) => <span className="font-semibold">{r.name}</span> },
      { header: t("field.owner"), cell: (r) => r.owner_name },
      { header: t("field.region"), cell: (r) => label("region", r.region) },
      { header: t("field.size_ha"), cell: (r) => `${formatNumber(r.size_hectares, lang, 2)} ha` },
      { header: t("nav.crops"), cell: (r) => r.crop_count },
      { header: t("nav.listings"), cell: (r) => r.listing_count },
    ],
    listings: [
      { header: t("field.listing_title"), cell: (r) => <span className="font-semibold">{r.title}</span> },
      { header: t("buyer.seller"), cell: (r) => r.seller_name },
      { header: t("field.crop"), cell: (r) => label("crop", r.crop) },
      { header: t("field.quantity_kg"), cell: (r) => `${formatNumber(r.quantity_kg, lang)} kg` },
      { header: t("field.asking_price"), cell: (r) => `${formatXAF(r.asking_price_xaf_per_kg, lang)}/kg` },
      { header: t("field.status"), cell: (r) => (
        <Select value={r.status} aria-label={t("field.status")} className="py-1.5 w-36" onChange={async (e) => {
          try { await API.adminListingStatus(r.id, e.target.value); toast.push("success", t("common.saved")); load(); } catch (err) { toast.push("error", errText(err)); }
        }}>{["ACTIVE", "DRAFT", "CLOSED", "SUSPENDED"].map((s) => <option key={s} value={s}>{label("status", s)}</option>)}</Select>) },
    ],
    enquiries: [
      { header: t("field.listing_title"), cell: (r) => <span className="font-semibold">{r.listing_title}</span> },
      { header: t("enquiries.buyer"), cell: (r) => r.buyer_name },
      { header: t("buyer.seller"), cell: (r) => r.seller_name },
      { header: t("field.quantity_kg"), cell: (r) => `${formatNumber(r.quantity_kg, lang)} kg` },
      { header: t("field.status"), cell: (r) => <StatusBadge status={r.status} /> },
      { header: t("field.date"), cell: (r) => formatDate(r.created_at, lang), mobileHidden: true },
    ],
    plans: [
      { header: t("plan.title_label"), cell: (r) => <span className="font-semibold">{r.title}</span> },
      { header: t("admin.investor"), cell: (r) => r.investor_name },
      { header: t("field.crop"), cell: (r) => label("crop", r.crop) },
      { header: t("field.region"), cell: (r) => label("region", r.region) },
      { header: t("field.size_ha"), cell: (r) => `${formatNumber(r.land_size_ha, lang, 2)} ha` },
      { header: t("plan.budget"), cell: (r) => formatXAF(r.budget_xaf, lang) },
    ],
  };

  return (
    <div>
      <PageHeader title={t("nav.records")} subtitle={t("admin.records_subtitle")} />
      <div className="flex flex-wrap gap-2 mb-4" role="tablist">
        {(["farms", "listings", "enquiries", "plans"] as Kind[]).map((k) => (
          <button key={k} role="tab" aria-selected={kind === k} onClick={() => setKind(k)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold border cursor-pointer transition-colors ${kind === k ? "bg-brand-600 text-white border-brand-700" : "bg-white text-ink-700 border-surface-200 hover:bg-surface-100"}`}>
            {t(`admin.rec_${k}`)}
          </button>
        ))}
      </div>
      {kind === "plans" && <Alert tone="info" className="mb-4">{t("admin.plans_privacy")}</Alert>}
      {error && <Alert tone="error" className="mb-4">{error}</Alert>}
      {rows === null ? <Spinner label={t("common.loading")} /> : rows.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-surface-200"><EmptyState title={t("common.no_results")} /></div>
      ) : (
        <DataTable rows={rows} columns={cols[kind]} rowKey={(r) => r.id}
          actions={kind === "plans" ? undefined : (r) => <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-50" onClick={() => setDel(r)}>{t("common.delete")}</Button>} />
      )}
      <ConfirmDialog open={!!del} title={t("common.delete")} message={t("admin.delete_record_confirm")} onCancel={() => setDel(null)}
        onConfirm={async () => { if (!del) return; try { await API.adminDeleteRecord(kind, del.id); toast.push("success", t("common.deleted")); setDel(null); load(); } catch (e) { toast.push("error", errText(e)); setDel(null); } }} />
    </div>
  );
};

export const AdminArea: React.FC<{ user: User; tab: string; onNavigate: (tab: string) => void }> = ({ user, tab, onNavigate }) => {
  if (tab === "users") return <UsersPage me={user} />;
  if (tab === "records") return <RecordsPage />;
  return <AdminOverview user={user} onNavigate={onNavigate} />;
};

