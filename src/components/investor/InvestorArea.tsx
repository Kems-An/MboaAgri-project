import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckSquare, Coins, FileText, Landmark, Pencil, Plus, RefreshCw, ShieldAlert, Sparkles, Sprout, Trash2, Wallet } from "lucide-react";
import { API } from "../../api";
import { useI18n } from "../../i18n";
import { formatDate, formatNumber, formatXAF, REGIONS } from "../../lib/format";
import type { DashboardSummary, InvestmentPlan, PlanAiContent, PlanCalculation, PlanInput, User } from "../../types";
import {
  Alert, Badge, Button, Card, ConfirmDialog, EmptyState, Field, Input, PageHeader, Select, Spinner, StatCard, Textarea,
  fieldErrors, useErrorText, useToast,
} from "../ui";

const CROPS: PlanInput["crop"][] = ["maize", "beans", "tomatoes"];

/* ------------------------------------------------------------ plan result */
export const PlanResult: React.FC<{ calc: PlanCalculation; ai: PlanAiContent }> = ({ calc, ai }) => {
  const { t, lang, label } = useI18n();
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const shortfall = calc.budget_status === "shortfall";
  const maxShare = Math.max(...calc.items.map((i) => i.share_pct), 1);
  const aiLangMismatch = ai.language !== lang;

  return (
    <div className="space-y-5">
      <Alert tone="warning"><span className="font-semibold">{t("plan.indicative_title")}</span> {t("plan.indicative_text")}</Alert>
      {aiLangMismatch && <Alert tone="info">{t("plan.ai_language_note", { lang: ai.language.toUpperCase() })}</Alert>}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard icon={<Coins className="w-5 h-5" />} label={t("plan.total_cost")} value={<span className="text-lg">{formatXAF(calc.total_cost_xaf, lang)}</span>} />
        <StatCard icon={<Wallet className="w-5 h-5" />} label={t("plan.budget")} value={<span className="text-lg">{formatXAF(calc.budget_xaf, lang)}</span>} tone="blue" />
        <StatCard icon={shortfall ? <AlertTriangle className="w-5 h-5" /> : <Landmark className="w-5 h-5" />}
          label={shortfall ? t("plan.shortfall") : t("plan.surplus")} value={<span className="text-lg">{formatXAF(Math.abs(calc.budget_difference_xaf), lang)}</span>} tone={shortfall ? "red" : "green"} />
        <StatCard icon={<Sprout className="w-5 h-5" />} label={t("plan.cost_per_ha")} value={<span className="text-lg">{formatXAF(calc.cost_per_ha_xaf, lang)}</span>} tone="amber" />
      </div>

      <Card>
        <h3 className="font-display font-bold text-ink-950 flex items-center gap-2"><Sparkles className="w-4 h-4 text-brand-600" />{t("plan.overview")}</h3>
        <p className="text-sm mt-2 leading-relaxed">{ai.overview}</p>
      </Card>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="font-display font-bold text-ink-950">{t("plan.cost_breakdown")}</h3>
          <Badge tone="gray">{t("plan.calculated_by_app")}</Badge>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-xs uppercase tracking-wide text-ink-500 text-left">
              <th className="py-2 pr-3 font-bold">{t("plan.category")}</th>
              <th className="py-2 pr-3 font-bold text-right">{t("plan.per_ha")}</th>
              <th className="py-2 pr-3 font-bold text-right">{t("plan.total")}</th>
              <th className="py-2 font-bold w-32 hidden sm:table-cell">{t("plan.share")}</th>
            </tr></thead>
            <tbody className="divide-y divide-surface-200">
              {calc.items.map((i) => (
                <tr key={i.key}>
                  <td className="py-2 pr-3 font-medium">{t(`cat.${i.key}`)}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{formatNumber(i.per_ha, lang)}</td>
                  <td className="py-2 pr-3 text-right tabular-nums font-semibold">{formatNumber(i.total, lang)}</td>
                  <td className="py-2 hidden sm:table-cell">
                    <div className="flex items-center gap-2"><div className="h-2 rounded-full bg-surface-100 flex-1"><div className="h-2 rounded-full bg-brand-500" style={{ width: `${(i.share_pct / maxShare) * 100}%` }} /></div><span className="text-xs text-ink-500 w-10 text-right">{i.share_pct}%</span></div>
                  </td>
                </tr>
              ))}
              <tr><td className="py-2 pr-3 font-semibold" colSpan={2}>{t("plan.subtotal")}</td><td className="py-2 pr-3 text-right tabular-nums font-semibold">{formatNumber(calc.subtotal_xaf, lang)}</td><td className="hidden sm:table-cell" /></tr>
              <tr><td className="py-2 pr-3" colSpan={2}>{t("plan.contingency", { pct: Math.round(calc.contingency_rate * 100) })}</td><td className="py-2 pr-3 text-right tabular-nums">{formatNumber(calc.contingency_xaf, lang)}</td><td className="hidden sm:table-cell" /></tr>
              <tr className="bg-brand-50"><td className="py-2 pr-3 font-bold" colSpan={2}>{t("plan.total_cost")} (XAF)</td><td className="py-2 pr-3 text-right tabular-nums font-extrabold">{formatNumber(calc.total_cost_xaf, lang)}</td><td className="hidden sm:table-cell" /></tr>
            </tbody>
          </table>
        </div>
        {calc.remote_region_adjustment && <p className="text-xs text-ink-500 mt-2">{t("plan.remote_note")}</p>}
        {shortfall && <p className="text-sm mt-3 text-red-700 font-medium">{t("plan.affordable_area", { ha: formatNumber(calc.affordable_land_ha, lang, 2) })}</p>}
        {calc.break_even && (
          <p className="text-sm mt-3 bg-surface-50 border border-surface-200 rounded-xl px-3 py-2">
            {t("plan.break_even", { kg: formatNumber(calc.break_even.total_kg, lang), kgha: formatNumber(calc.break_even.kg_per_ha, lang), price: formatXAF(calc.break_even.price_xaf_per_kg, lang) })}
          </p>
        )}
      </Card>

      <Card>
        <h3 className="font-display font-bold text-ink-950 flex items-center gap-2"><FileText className="w-4 h-4 text-brand-600" />{t("plan.budget_explanation")}</h3>
        <p className="text-sm mt-2 leading-relaxed">{ai.budget_explanation}</p>
      </Card>

      <div className="grid lg:grid-cols-2 gap-5">
        <Card>
          <h3 className="font-display font-bold text-ink-950 flex items-center gap-2"><ShieldAlert className="w-4 h-4 text-amber-600" />{t("plan.risk_summary")}</h3>
          <ul className="mt-3 space-y-3">
            {ai.risk_summary.map((r) => (
              <li key={r.key} className="text-sm"><p className="font-semibold text-ink-950">{r.title}</p><p className="text-ink-700">{r.detail}</p></li>
            ))}
          </ul>
        </Card>
        <Card>
          <h3 className="font-display font-bold text-ink-950 flex items-center gap-2"><CheckSquare className="w-4 h-4 text-brand-600" />{t("plan.procurement")}</h3>
          <ul className="mt-3 space-y-2">
            {ai.procurement_checklist.map((p) => (
              <li key={p.key}>
                <label className="flex gap-2.5 text-sm cursor-pointer items-start">
                  <input type="checkbox" className="mt-1 accent-brand-600 w-4 h-4" checked={!!checked[p.key]} onChange={(e) => setChecked((c) => ({ ...c, [p.key]: e.target.checked }))} />
                  <span className={checked[p.key] ? "line-through text-ink-500" : ""}>{p.text}</span>
                </label>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {ai.missing_information.length > 0 && (
        <Card className="border-amber-200 bg-amber-50/50">
          <h3 className="font-display font-bold text-ink-950 flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-amber-600" />{t("plan.missing_info")}</h3>
          <p className="text-xs text-ink-500 mt-1">{t("plan.missing_info_hint")}</p>
          <ul className="mt-2 list-disc pl-5 space-y-1 text-sm">{ai.missing_information.map((m) => <li key={m.key}>{m.text}</li>)}</ul>
        </Card>
      )}

      <p className="text-xs text-ink-500">{ai.disclaimer} <span className="whitespace-nowrap">({t("ai.generated_by", { provider: ai.provider })})</span></p>
    </div>
  );
};

/* ---------------------------------------------------------------- the form */
const blank = (lang: string): Record<string, string> => ({
  title: "", crop: "maize", region: "", locality: "", land_size_ha: "", budget_xaf: "", planting_month: "",
  irrigation: "unknown", land_tenure: "unknown", soil_tested: "unknown", has_buyer: "unknown", expected_price: "", notes: "",
});

const fromPlan = (p: InvestmentPlan): Record<string, string> => ({
  title: p.title, crop: p.crop, region: p.region, locality: p.locality ?? "", land_size_ha: String(p.land_size_ha), budget_xaf: String(p.budget_xaf),
  planting_month: p.planting_month ? String(p.planting_month) : "", irrigation: p.irrigation, land_tenure: p.land_tenure, soil_tested: p.soil_tested,
  has_buyer: p.has_buyer, expected_price: p.expected_price_xaf_per_kg ? String(p.expected_price_xaf_per_kg) : "", notes: p.notes ?? "",
});

const PlanFormPage: React.FC<{ editing: InvestmentPlan | null; onSaved: (p: InvestmentPlan) => void; onCancel: () => void }> = ({ editing, onSaved, onCancel }) => {
  const { t, lang, label } = useI18n();
  const toast = useToast();
  const errText = useErrorText();
  const [form, setForm] = useState<Record<string, string>>(() => (editing ? fromPlan(editing) : blank(lang)));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [drafting, setDrafting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<{ calculation: PlanCalculation; ai_content: PlanAiContent } | null>(
    editing && editing.calculation && editing.ai_content ? { calculation: editing.calculation, ai_content: editing.ai_content } : null,
  );
  const [stale, setStale] = useState(false);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (draft) setStale(true);
  };

  const body = (): PlanInput => ({
    title: form.title.trim() || undefined,
    crop: form.crop as PlanInput["crop"],
    region: form.region,
    locality: form.locality.trim() || undefined,
    land_size_ha: Number(form.land_size_ha),
    budget_xaf: Number(form.budget_xaf),
    irrigation: form.irrigation as PlanInput["irrigation"],
    land_tenure: form.land_tenure as PlanInput["land_tenure"],
    soil_tested: form.soil_tested as PlanInput["soil_tested"],
    has_buyer: form.has_buyer as PlanInput["has_buyer"],
    expected_price_xaf_per_kg: form.expected_price ? Number(form.expected_price) : null,
    planting_month: form.planting_month ? Number(form.planting_month) : null,
    notes: form.notes.trim() || undefined,
    language: lang,
  });

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!form.crop) e.crop = t("err.required");
    if (!form.region) e.region = t("err.required");
    const ha = Number(form.land_size_ha);
    if (!form.land_size_ha || Number.isNaN(ha) || ha <= 0) e.land_size_ha = t("err.positive_number");
    const b = Number(form.budget_xaf);
    if (!form.budget_xaf || Number.isNaN(b) || b <= 0) e.budget_xaf = t("err.positive_number");
    if (form.expected_price && (Number.isNaN(Number(form.expected_price)) || Number(form.expected_price) <= 0)) e.expected_price = t("err.positive_number");
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const generate = async () => {
    setFormError("");
    if (!validate()) return;
    setDrafting(true);
    try {
      const r = await API.draftPlan(body());
      setDraft({ calculation: r.calculation, ai_content: r.ai_content });
      setStale(false);
      setTimeout(() => document.getElementById("plan-result")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } catch (e) {
      const fe = fieldErrors(e);
      const m: Record<string, string> = {};
      Object.keys(fe).forEach((k) => (m[k === "land_size_ha" || k === "budget_xaf" ? k : k] = t("err.invalid_field")));
      setErrors(m);
      setFormError(errText(e));
    } finally { setDrafting(false); }
  };

  const save = async () => {
    setFormError("");
    if (!validate()) return;
    setSaving(true);
    try {
      const saved = await API.savePlan(editing ? editing.id : null, body());
      toast.push("success", t("plan.saved"));
      onSaved(saved);
    } catch (e) { setFormError(errText(e)); } finally { setSaving(false); }
  };

  const choice = (name: string, labelKey: string, values: string[], prefix = "choice") => (
    <Field label={t(labelKey)}>{(id) => (
      <Select id={id} value={form[name]} onChange={set(name)}>{values.map((v) => <option key={v} value={v}>{t(`${prefix}.${v}`)}</option>)}</Select>
    )}</Field>
  );

  return (
    <div>
      <PageHeader title={editing ? t("plan.edit_title") : t("nav.plan_new")} subtitle={t("plan.form_subtitle")} />
      <Card className="mb-6">
        {formError && <Alert tone="error" className="mb-4">{formError}</Alert>}
        <form onSubmit={(e) => { e.preventDefault(); generate(); }} noValidate className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Field label={t("plan.title_label")} className="sm:col-span-2 lg:col-span-3" hint={t("plan.title_hint")}>{(id) => <Input id={id} value={form.title} onChange={set("title")} maxLength={150} />}</Field>
          <Field label={t("field.crop")} required error={errors.crop}>{(id) => (
            <Select id={id} value={form.crop} onChange={set("crop")}>{CROPS.map((c) => <option key={c} value={c}>{t(`crop.${c}`)}</option>)}</Select>)}</Field>
          <Field label={t("field.region")} required error={errors.region}>{(id) => (
            <Select id={id} value={form.region} onChange={set("region")}><option value="">{t("common.select")}</option>{REGIONS.map((r) => <option key={r} value={r}>{label("region", r)}</option>)}</Select>)}</Field>
          <Field label={t("field.locality")}>{(id) => <Input id={id} value={form.locality} onChange={set("locality")} />}</Field>
          <Field label={t("plan.land_size")} required error={errors.land_size_ha}>{(id) => <Input id={id} type="number" min={0} step="any" inputMode="decimal" value={form.land_size_ha} onChange={set("land_size_ha")} />}</Field>
          <Field label={t("plan.budget_xaf")} required error={errors.budget_xaf}>{(id) => <Input id={id} type="number" min={0} step="any" inputMode="decimal" value={form.budget_xaf} onChange={set("budget_xaf")} />}</Field>
          <Field label={t("plan.planting_month")}>{(id) => (
            <Select id={id} value={form.planting_month} onChange={set("planting_month")}><option value="">—</option>{Array.from({ length: 12 }, (_, i) => i + 1).map((m) => <option key={m} value={m}>{t(`month.${m}`)}</option>)}</Select>)}</Field>
          {choice("irrigation", "plan.irrigation", ["unknown", "yes", "no"])}
          {choice("land_tenure", "plan.land_tenure", ["unknown", "owned", "leased"], "tenure")}
          {choice("soil_tested", "plan.soil_tested", ["unknown", "yes", "no"])}
          {choice("has_buyer", "plan.has_buyer", ["unknown", "yes", "no"])}
          <Field label={t("plan.expected_price")} hint={t("plan.expected_price_hint")} error={errors.expected_price}>{(id) => <Input id={id} type="number" min={0} step="any" inputMode="decimal" value={form.expected_price} onChange={set("expected_price")} />}</Field>
          <Field label={t("field.notes")} className="sm:col-span-2 lg:col-span-3">{(id) => <Textarea id={id} value={form.notes} onChange={set("notes")} />}</Field>
          <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap gap-2 justify-end pt-1">
            {editing && <Button variant="ghost" onClick={onCancel}>{t("common.cancel")}</Button>}
            <Button type="submit" variant="secondary" loading={drafting}><Sparkles className="w-4 h-4" />{t("plan.generate")}</Button>
            <Button onClick={save} loading={saving}>{editing ? t("plan.update") : t("plan.save")}</Button>
          </div>
        </form>
      </Card>

      {draft && (
        <div id="plan-result">
          {stale && <Alert tone="warning" className="mb-4">{t("plan.stale")}</Alert>}
          <PlanResult calc={draft.calculation} ai={draft.ai_content} />
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------- saved plans */
const PlansPage: React.FC<{ onNew: () => void; onEdit: (p: InvestmentPlan) => void; initialId?: number | null }> = ({ onNew, onEdit, initialId }) => {
  const { t, lang, label } = useI18n();
  const toast = useToast();
  const errText = useErrorText();
  const [plans, setPlans] = useState<InvestmentPlan[] | null>(null);
  const [openId, setOpenId] = useState<number | null>(initialId ?? null);
  const [del, setDel] = useState<InvestmentPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(() => API.plans().then(setPlans).catch((e) => { setError(errText(e)); setPlans([]); }), []); // eslint-disable-line
  useEffect(() => { load(); }, [load]);

  const open = useMemo(() => plans?.find((p) => p.id === openId) || null, [plans, openId]);

  const regenerate = async (p: InvestmentPlan) => {
    setBusy(true);
    try { await API.regeneratePlan(p.id, lang); toast.push("success", t("common.saved")); await load(); } catch (e) { toast.push("error", errText(e)); } finally { setBusy(false); }
  };

  if (open && open.calculation && open.ai_content) {
    return (
      <div>
        <button onClick={() => setOpenId(null)} className="text-sm font-semibold text-brand-600 hover:text-brand-700 mb-3 cursor-pointer">← {t("plan.back_to_plans")}</button>
        <PageHeader title={open.title} subtitle={`${t(`crop.${open.crop}`)} · ${label("region", open.region)} · ${formatNumber(open.land_size_ha, lang, 2)} ha · ${t("common.updated")} ${formatDate(open.updated_at, lang)}`}
          actions={<>
            <Button variant="outline" onClick={() => regenerate(open)} loading={busy}><RefreshCw className="w-4 h-4" />{t("plan.regenerate")}</Button>
            <Button variant="outline" onClick={() => onEdit(open)}><Pencil className="w-4 h-4" />{t("common.edit")}</Button>
            <Button variant="ghost" className="text-red-600 hover:bg-red-50" onClick={() => setDel(open)}><Trash2 className="w-4 h-4" /></Button>
          </>} />
        <PlanResult calc={open.calculation} ai={open.ai_content} />
        <ConfirmDialog open={!!del} title={t("common.delete")} message={t("plan.delete_confirm")} onCancel={() => setDel(null)}
          onConfirm={async () => { if (!del) return; try { await API.deletePlan(del.id); toast.push("success", t("common.deleted")); setDel(null); setOpenId(null); load(); } catch (e) { toast.push("error", errText(e)); setDel(null); } }} />
      </div>
    );
  }

  return (
    <div>
      <PageHeader title={t("nav.plans")} subtitle={t("plan.list_subtitle")} actions={<Button onClick={onNew}><Plus className="w-4 h-4" />{t("nav.plan_new")}</Button>} />
      {error && <Alert tone="error" className="mb-4">{error}</Alert>}
      {plans === null ? <Spinner label={t("common.loading")} /> : plans.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-surface-200"><EmptyState icon={<FileText className="w-6 h-6" />} title={t("plan.empty")} text={t("plan.empty_hint")} action={<Button onClick={onNew}>{t("nav.plan_new")}</Button>} /></div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {plans.map((p) => (
            <Card key={p.id} className="flex flex-col">
              <div className="flex items-start justify-between gap-2"><Badge tone="green">{t(`crop.${p.crop}`)}</Badge><span className="text-xs text-ink-500">{formatDate(p.updated_at, lang)}</span></div>
              <h3 className="mt-2 font-bold text-ink-950 leading-snug">{p.title}</h3>
              <p className="text-xs text-ink-500">{label("region", p.region)} · {formatNumber(p.land_size_ha, lang, 2)} ha</p>
              {p.calculation && (
                <dl className="mt-3 text-sm space-y-1">
                  <div className="flex justify-between"><dt className="text-ink-500">{t("plan.total_cost")}</dt><dd className="font-semibold">{formatXAF(p.calculation.total_cost_xaf, lang)}</dd></div>
                  <div className="flex justify-between"><dt className="text-ink-500">{t("plan.budget")}</dt><dd className="font-semibold">{formatXAF(p.budget_xaf, lang)}</dd></div>
                  <div className="flex justify-between"><dt className="text-ink-500">{t("plan.budget_status")}</dt><dd><Badge tone={p.calculation.budget_status === "sufficient" ? "green" : "red"}>{t(`plan.status_${p.calculation.budget_status}`)}</Badge></dd></div>
                </dl>
              )}
              <div className="mt-4 flex gap-2">
                <Button size="sm" variant="secondary" className="flex-1" onClick={() => setOpenId(p.id)}>{t("common.view")}</Button>
                <Button size="sm" variant="outline" onClick={() => onEdit(p)} aria-label={t("common.edit")}><Pencil className="w-3.5 h-3.5" /></Button>
                <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-50" onClick={() => setDel(p)} aria-label={t("common.delete")}><Trash2 className="w-3.5 h-3.5" /></Button>
              </div>
            </Card>
          ))}
        </div>
      )}
      <ConfirmDialog open={!!del} title={t("common.delete")} message={t("plan.delete_confirm")} onCancel={() => setDel(null)}
        onConfirm={async () => { if (!del) return; try { await API.deletePlan(del.id); toast.push("success", t("common.deleted")); setDel(null); load(); } catch (e) { toast.push("error", errText(e)); setDel(null); } }} />
    </div>
  );
};

/* ---------------------------------------------------------------- overview */
const InvestorOverview: React.FC<{ user: User; onNavigate: (tab: string) => void }> = ({ user, onNavigate }) => {
  const { t, lang } = useI18n();
  const [s, setS] = useState<DashboardSummary | null>(null);
  useEffect(() => { API.summary().then(setS).catch(() => setS({})); }, []);
  if (!s) return <Spinner label={t("common.loading")} />;
  return (
    <div>
      <PageHeader title={t("overview.welcome", { name: user.full_name.split(" ")[0] })} subtitle={t("overview.investor_subtitle")} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <StatCard icon={<FileText className="w-5 h-5" />} label={t("nav.plans")} value={s.plans ?? 0} onClick={() => onNavigate("plans")} />
        <StatCard icon={<Wallet className="w-5 h-5" />} label={t("overview.total_budget")} value={<span className="text-lg">{formatXAF(s.total_budget_xaf ?? 0, lang)}</span>} tone="blue" />
        <StatCard icon={<Sprout className="w-5 h-5" />} label={t("overview.hectares")} value={formatNumber(s.total_hectares ?? 0, lang, 2)} tone="amber" />
        <StatCard icon={<Sparkles className="w-5 h-5" />} label={t("overview.crops_planned")} value={Object.values(s.by_crop || {}).filter((n) => (n as number) > 0).length} />
      </div>
      <Card className="bg-brand-50/60 border-brand-200">
        <p className="font-bold text-ink-950">{t("investor.how_title")}</p>
        <ol className="list-decimal pl-5 mt-2 text-sm text-ink-700 space-y-1">
          <li>{t("investor.step1")}</li><li>{t("investor.step2")}</li><li>{t("investor.step3")}</li>
        </ol>
        <Button className="mt-4" onClick={() => onNavigate("plan_new")}><Plus className="w-4 h-4" />{t("nav.plan_new")}</Button>
      </Card>
    </div>
  );
};

/* -------------------------------------------------------------------- area */
export const InvestorArea: React.FC<{ user: User; tab: string; onNavigate: (tab: string) => void }> = ({ user, tab, onNavigate }) => {
  const [editing, setEditing] = useState<InvestmentPlan | null>(null);
  const goEdit = (p: InvestmentPlan) => { setEditing(p); onNavigate("plan_new"); };
  const goNew = () => { setEditing(null); onNavigate("plan_new"); };

  if (tab === "plan_new") {
    return <PlanFormPage key={editing?.id ?? "new"} editing={editing} onCancel={() => { setEditing(null); onNavigate("plans"); }}
      onSaved={() => { setEditing(null); onNavigate("plans"); }} />;
  }
  if (tab === "plans") return <PlansPage onNew={goNew} onEdit={goEdit} />;
  return <InvestorOverview user={user} onNavigate={(t) => (t === "plan_new" ? goNew() : onNavigate(t))} />;
};
