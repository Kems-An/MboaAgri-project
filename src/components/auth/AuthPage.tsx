import React, { useState } from "react";
import { ArrowLeft, Eye, EyeOff, ShoppingBasket, Sprout, Users, Wallet } from "lucide-react";
import { API, AuthStorage } from "../../api";
import { useI18n } from "../../i18n";
import { REGIONS } from "../../lib/format";
import type { PublicRole, User } from "../../types";
import { Alert, Button, Field, Input, Select, fieldErrors, useErrorText } from "../ui";
import { LanguageSwitcher, Logo } from "../layout/Brand";

interface Props {
  mode: "login" | "register";
  initialRole?: PublicRole;
  onSwitch: (mode: "login" | "register") => void;
  onAuthenticated: (user: User) => void;
  onBack: () => void;
}

const ROLE_OPTIONS: { role: PublicRole; icon: React.ElementType }[] = [
  { role: "INVESTOR", icon: Wallet },
  { role: "FARMER", icon: Sprout },
  { role: "COOPERATIVE", icon: Users },
  { role: "BUYER", icon: ShoppingBasket },
];

export const AuthPage: React.FC<Props> = ({ mode, initialRole, onSwitch, onAuthenticated, onBack }) => {
  const { t, lang, label } = useI18n();
  const errText = useErrorText();
  const [role, setRole] = useState<PublicRole>(initialRole || "FARMER");
  const [f, setF] = useState({ full_name: "", email: "", phone: "", region: "", organisation: "", password: "", confirm: "" });
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((s) => ({ ...s, [k]: e.target.value }));

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim());
    if (!emailOk) e.email = t("err.invalid_email");
    if (!f.password) e.password = t("err.required");
    if (mode === "register") {
      if (f.full_name.trim().length < 2) e.full_name = t("err.required");
      if (f.password && (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password))) e.password = t("err.weak_password");
      if (f.confirm !== f.password) e.confirm = t("err.password_mismatch");
      if (f.phone.trim() && !/^[+\d][\d\s\-()]{7,}$/.test(f.phone.trim())) e.phone = t("err.invalid_phone");
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setError("");
    if (!validate()) return;
    setBusy(true);
    try {
      const res = mode === "login"
        ? await API.login(f.email.trim(), f.password)
        : await API.register({
            full_name: f.full_name.trim(), email: f.email.trim(), password: f.password, role,
            phone: f.phone.trim() || undefined, region: f.region || undefined, organisation: f.organisation.trim() || undefined, preferred_language: lang,
          });
      AuthStorage.set(res.access_token);
      onAuthenticated(res.user);
    } catch (e) {
      const fe = fieldErrors(e);
      const m: Record<string, string> = {};
      Object.keys(fe).forEach((k) => (m[k] = t("err.invalid_field")));
      setErrors(m);
      setError(errText(e));
    } finally { setBusy(false); }
  };

  const orgLabel = role === "COOPERATIVE" ? t("auth.coop_name") : role === "BUYER" ? t("auth.business_name") : role === "INVESTOR" ? t("auth.company_name") : t("field.organisation");

  return (
    <div className="min-h-screen bg-earth-50 flex flex-col">
      <header className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-5 flex items-center justify-between">
        <button onClick={onBack} className="inline-flex items-center gap-2 text-sm font-semibold text-ink-700 hover:text-brand-700 cursor-pointer"><ArrowLeft className="w-4 h-4" aria-hidden="true" />{t("common.back_home")}</button>
        <LanguageSwitcher />
      </header>
      <main className="flex-1 flex items-start sm:items-center justify-center px-4 pb-10">
        <div className={`w-full ${mode === "register" ? "max-w-2xl" : "max-w-md"} bg-white rounded-3xl border border-surface-200 shadow-sm p-6 sm:p-8`}>
          <Logo className="mb-5" />
          <h1 className="font-display text-2xl font-extrabold text-ink-950">{mode === "login" ? t("auth.login_title") : t("auth.register_title")}</h1>
          <p className="text-sm text-ink-500 mt-1 mb-5">{mode === "login" ? t("auth.login_subtitle") : t("auth.register_subtitle")}</p>
          {error && <Alert tone="error" className="mb-4">{error}</Alert>}

          <form onSubmit={submit} noValidate className="space-y-4">
            {mode === "register" && (
              <fieldset>
                <legend className="text-xs font-bold text-ink-950 uppercase tracking-wide mb-2">{t("auth.choose_role")}</legend>
                <div className="grid grid-cols-2 gap-2.5">
                  {ROLE_OPTIONS.map(({ role: r, icon: Icon }) => (
                    <label key={r} className={`cursor-pointer rounded-2xl border p-3 transition-colors ${role === r ? "border-brand-600 bg-brand-50 ring-2 ring-brand-200" : "border-surface-200 hover:border-brand-500"}`}>
                      <input type="radio" name="role" value={r} checked={role === r} onChange={() => setRole(r)} className="sr-only" />
                      <Icon className={`w-5 h-5 ${role === r ? "text-brand-600" : "text-ink-500"}`} aria-hidden="true" />
                      <div className="font-bold text-sm mt-1.5">{t(`role.${r}`)}</div>
                      <div className="text-xs text-ink-500 leading-snug mt-0.5 hidden sm:block">{t(`role_desc.${r}`)}</div>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {mode === "register" && (
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label={t("field.full_name")} required error={errors.full_name}>{(id) => <Input id={id} autoComplete="name" value={f.full_name} onChange={set("full_name")} />}</Field>
                <Field label={orgLabel} error={errors.organisation}>{(id) => <Input id={id} autoComplete="organization" value={f.organisation} onChange={set("organisation")} />}</Field>
                <Field label={t("field.phone")} error={errors.phone}>{(id) => <Input id={id} type="tel" autoComplete="tel" placeholder="+237 6XX XXX XXX" value={f.phone} onChange={set("phone")} />}</Field>
                <Field label={t("field.region")} error={errors.region}>{(id) => (
                  <Select id={id} value={f.region} onChange={set("region")}><option value="">{t("common.select")}</option>{REGIONS.map((r) => <option key={r} value={r}>{label("region", r)}</option>)}</Select>)}</Field>
              </div>
            )}

            <Field label={t("field.email")} required error={errors.email}>{(id) => <Input id={id} type="email" autoComplete="email" value={f.email} onChange={set("email")} />}</Field>
            <div className={mode === "register" ? "grid sm:grid-cols-2 gap-4" : ""}>
              <Field label={t("field.password")} required error={errors.password} hint={mode === "register" ? t("auth.password_hint") : undefined}>{(id) => (
                <div className="relative">
                  <Input id={id} type={show ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} value={f.password} onChange={set("password")} className="pr-10" />
                  <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? t("auth.hide_password") : t("auth.show_password")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-500 hover:text-ink-950 cursor-pointer">
                    {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>)}</Field>
              {mode === "register" && <Field label={t("account.confirm_password")} required error={errors.confirm}>{(id) => <Input id={id} type={show ? "text" : "password"} autoComplete="new-password" value={f.confirm} onChange={set("confirm")} />}</Field>}
            </div>
            <Button type="submit" size="lg" className="w-full" loading={busy}>{mode === "login" ? t("auth.login") : t("auth.create_account")}</Button>
          </form>

          <p className="text-sm text-ink-700 text-center mt-5">
            {mode === "login" ? t("auth.no_account") : t("auth.have_account")}{" "}
            <button onClick={() => onSwitch(mode === "login" ? "register" : "login")} className="font-bold text-brand-600 hover:text-brand-700 cursor-pointer">
              {mode === "login" ? t("auth.register") : t("auth.login")}
            </button>
          </p>
          {mode === "register" && <p className="text-xs text-ink-500 text-center mt-3">{t("auth.admin_note")}</p>}
        </div>
      </main>
    </div>
  );
};
