import React, { useState } from "react";
import { Copy } from "lucide-react";
import { API } from "../../api";
import { useI18n } from "../../i18n";
import { REGIONS } from "../../lib/format";
import type { User } from "../../types";
import { Alert, Badge, Button, Card, Field, Input, PageHeader, Select, useErrorText, useToast } from "../ui";

export const AccountPage: React.FC<{ user: User; onUpdated: (u: User) => void }> = ({ user, onUpdated }) => {
  const { t, label, setLang, lang } = useI18n();
  const toast = useToast();
  const errText = useErrorText();
  const [p, setP] = useState({ full_name: user.full_name, phone: user.phone || "", region: user.region || "", organisation: user.organisation || "" });
  const [pErr, setPErr] = useState("");
  const [saving, setSaving] = useState(false);
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwErr, setPwErr] = useState("");
  const [pwBusy, setPwBusy] = useState(false);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setPErr("");
    if (p.full_name.trim().length < 2) { setPErr(t("err.required")); return; }
    setSaving(true);
    try {
      const u = await API.updateMe({ full_name: p.full_name.trim(), phone: p.phone.trim() || null, region: p.region || null, organisation: p.organisation.trim() || null, preferred_language: lang });
      onUpdated(u);
      toast.push("success", t("common.saved"));
    } catch (err) { setPErr(errText(err)); } finally { setSaving(false); }
  };

  const changePw = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwErr("");
    if (!pw.current || !pw.next) { setPwErr(t("err.required")); return; }
    if (pw.next !== pw.confirm) { setPwErr(t("err.password_mismatch")); return; }
    setPwBusy(true);
    try {
      await API.changePassword(pw.current, pw.next);
      setPw({ current: "", next: "", confirm: "" });
      toast.push("success", t("account.password_changed"));
    } catch (err) { setPwErr(errText(err)); } finally { setPwBusy(false); }
  };

  return (
    <div className="max-w-3xl">
      <PageHeader title={t("nav.account")} subtitle={user.email} actions={<Badge tone="green">{label("role", user.role)}</Badge>} />
      {user.cooperative_code && (
        <Card className="mb-5 bg-brand-50/60 border-brand-200">
          <p className="font-bold text-ink-950">{t("coop.code_title")}</p>
          <div className="mt-2 flex items-center gap-2">
            <span className="rounded-xl bg-white border border-brand-200 px-4 py-2 font-mono font-bold tracking-wider">{user.cooperative_code}</span>
            <Button variant="outline" size="sm" onClick={() => navigator.clipboard?.writeText(user.cooperative_code || "").then(() => toast.push("success", t("common.copied")))}><Copy className="w-4 h-4" />{t("common.copy")}</Button>
          </div>
        </Card>
      )}
      <Card className="mb-5">
        <h2 className="font-bold text-ink-950 mb-3">{t("account.profile")}</h2>
        {pErr && <Alert tone="error" className="mb-3">{pErr}</Alert>}
        <form onSubmit={saveProfile} noValidate className="grid sm:grid-cols-2 gap-4">
          <Field label={t("field.full_name")} required>{(id) => <Input id={id} value={p.full_name} onChange={(e) => setP({ ...p, full_name: e.target.value })} />}</Field>
          <Field label={t("field.phone")}>{(id) => <Input id={id} value={p.phone} onChange={(e) => setP({ ...p, phone: e.target.value })} placeholder="+237 6XX XXX XXX" />}</Field>
          <Field label={t("field.region")}>{(id) => <Select id={id} value={p.region} onChange={(e) => setP({ ...p, region: e.target.value })}><option value="">—</option>{REGIONS.map((r) => <option key={r} value={r}>{label("region", r)}</option>)}</Select>}</Field>
          {user.role !== "ADMIN" && <Field label={t("field.organisation")}>{(id) => <Input id={id} value={p.organisation} onChange={(e) => setP({ ...p, organisation: e.target.value })} />}</Field>}
          <Field label={t("account.language")} className="sm:col-span-2">{(id) => (
            <Select id={id} value={lang} onChange={(e) => setLang(e.target.value as "en" | "fr")}><option value="en">English</option><option value="fr">Français</option></Select>)}</Field>
          <div className="sm:col-span-2 flex justify-end"><Button type="submit" loading={saving}>{t("common.save")}</Button></div>
        </form>
      </Card>
      <Card>
        <h2 className="font-bold text-ink-950 mb-3">{t("account.change_password")}</h2>
        {pwErr && <Alert tone="error" className="mb-3">{pwErr}</Alert>}
        <form onSubmit={changePw} noValidate className="grid sm:grid-cols-3 gap-4">
          <Field label={t("account.current_password")}>{(id) => <Input id={id} type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />}</Field>
          <Field label={t("account.new_password")} hint={t("auth.password_hint")}>{(id) => <Input id={id} type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />}</Field>
          <Field label={t("account.confirm_password")}>{(id) => <Input id={id} type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />}</Field>
          <div className="sm:col-span-3 flex justify-end"><Button type="submit" variant="secondary" loading={pwBusy}>{t("account.change_password")}</Button></div>
        </form>
      </Card>
    </div>
  );
};
