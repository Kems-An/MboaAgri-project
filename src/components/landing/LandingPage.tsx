import React from "react";
import {
  ArrowRight, BarChart3, Handshake, Languages, LineChart, ShieldCheck, ShoppingBasket, Sprout, Store, Tractor, Users, Wallet,
} from "lucide-react";
import { useI18n } from "../../i18n";
import { Button } from "../ui";
import { LanguageSwitcher, Logo } from "../layout/Brand";

interface Props { onLogin: () => void; onRegister: (role?: string) => void }

export const LandingPage: React.FC<Props> = ({ onLogin, onRegister }) => {
  const { t } = useI18n();

  const services = [
    { icon: LineChart, title: t("landing.s1_title"), text: t("landing.s1_text") },
    { icon: Tractor, title: t("landing.s2_title"), text: t("landing.s2_text") },
    { icon: Store, title: t("landing.s3_title"), text: t("landing.s3_text") },
  ];
  const benefits = [
    { icon: BarChart3, title: t("landing.b1_title"), text: t("landing.b1_text") },
    { icon: ShieldCheck, title: t("landing.b2_title"), text: t("landing.b2_text") },
    { icon: Languages, title: t("landing.b3_title"), text: t("landing.b3_text") },
    { icon: Users, title: t("landing.b4_title"), text: t("landing.b4_text") },
  ];
  const roles = [
    { role: "INVESTOR", icon: Wallet },
    { role: "FARMER", icon: Sprout },
    { role: "COOPERATIVE", icon: Users },
    { role: "BUYER", icon: ShoppingBasket },
  ];

  return (
    <div className="min-h-screen bg-earth-50 text-ink-950">
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:px-3 focus:py-2 focus:rounded-lg">{t("common.skip_to_content")}</a>

      <section className="relative overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-brand-500 text-white">
        <div className="absolute inset-0 bg-dots-emerald opacity-10" aria-hidden="true" />
        <header className="relative max-w-6xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between gap-3">
          <Logo light />
          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSwitcher onDark />
            <button onClick={onLogin} className="hidden sm:inline-flex px-4 py-2 rounded-xl text-sm font-semibold text-white hover:bg-white/10 cursor-pointer">{t("auth.login")}</button>
            <button onClick={() => onRegister()} className="px-4 py-2 rounded-xl text-sm font-bold bg-white text-brand-700 hover:bg-brand-50 cursor-pointer">{t("auth.register")}</button>
          </div>
        </header>
        <div id="content" className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-20 sm:pt-16 sm:pb-28">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/15 border border-white/25 px-3 py-1 text-xs font-semibold mb-5"><Sprout className="w-3.5 h-3.5" aria-hidden="true" />{t("landing.badge")}</p>
          <h1 className="font-display text-4xl sm:text-6xl font-extrabold leading-[1.05] max-w-3xl">{t("landing.hero_title")}</h1>
          <p className="mt-5 text-lg text-white/90 max-w-2xl">{t("landing.hero_text")}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button onClick={() => onRegister()} className="inline-flex items-center gap-2 rounded-xl bg-white text-brand-700 font-bold px-6 py-3.5 hover:bg-brand-50 cursor-pointer">{t("landing.cta_register")}<ArrowRight className="w-4 h-4" aria-hidden="true" /></button>
            <button onClick={onLogin} className="inline-flex items-center gap-2 rounded-xl border border-white/50 text-white font-bold px-6 py-3.5 hover:bg-white/10 cursor-pointer">{t("auth.login")}</button>
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 -mt-10 relative">
        <div className="grid md:grid-cols-3 gap-4">
          {services.map((s) => (
            <div key={s.title} className="bg-white rounded-3xl border border-surface-200 shadow-sm p-6">
              <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mb-4"><s.icon className="w-6 h-6" aria-hidden="true" /></div>
              <h2 className="font-display font-bold text-lg">{s.title}</h2>
              <p className="text-sm text-ink-700 mt-2 leading-relaxed">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <h2 className="font-display text-3xl font-extrabold text-center">{t("landing.benefits_title")}</h2>
        <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {benefits.map((b) => (
            <div key={b.title} className="rounded-2xl bg-white border border-surface-200 p-5">
              <b.icon className="w-6 h-6 text-brand-600" aria-hidden="true" />
              <h3 className="font-bold mt-3">{b.title}</h3>
              <p className="text-sm text-ink-700 mt-1.5 leading-relaxed">{b.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-brand-50/70 border-y border-brand-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <h2 className="font-display text-3xl font-extrabold text-center">{t("landing.how_title")}</h2>
          <ol className="mt-8 grid md:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <li key={n} className="bg-white rounded-2xl border border-surface-200 p-5">
                <span className="w-9 h-9 rounded-full bg-brand-600 text-white font-extrabold flex items-center justify-center mb-3">{n}</span>
                <h3 className="font-bold">{t(`landing.step${n}_title`)}</h3>
                <p className="text-sm text-ink-700 mt-1.5 leading-relaxed">{t(`landing.step${n}_text`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <h2 className="font-display text-3xl font-extrabold text-center">{t("landing.roles_title")}</h2>
        <p className="text-center text-ink-700 mt-2">{t("landing.roles_text")}</p>
        <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {roles.map((r) => (
            <button key={r.role} onClick={() => onRegister(r.role)} className="text-left bg-white rounded-2xl border border-surface-200 p-5 hover:border-brand-500 hover:shadow-sm transition cursor-pointer">
              <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center mb-3"><r.icon className="w-5 h-5" aria-hidden="true" /></div>
              <h3 className="font-bold">{t(`role.${r.role}`)}</h3>
              <p className="text-sm text-ink-700 mt-1.5 leading-relaxed">{t(`role_desc.${r.role}`)}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-brand-600">{t("landing.join_as")}<ArrowRight className="w-3.5 h-3.5" aria-hidden="true" /></span>
            </button>
          ))}
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">
        <div className="rounded-3xl bg-gradient-to-br from-brand-700 to-brand-500 text-white p-8 sm:p-12 text-center">
          <Handshake className="w-10 h-10 mx-auto mb-3" aria-hidden="true" />
          <h2 className="font-display text-3xl font-extrabold">{t("landing.final_title")}</h2>
          <p className="mt-2 text-white/90 max-w-xl mx-auto">{t("landing.final_text")}</p>
          <div className="mt-6 flex flex-wrap gap-3 justify-center">
            <Button size="lg" className="!bg-white !text-brand-700 !border-white hover:!bg-brand-50" onClick={() => onRegister()}>{t("auth.register")}</Button>
            <Button size="lg" variant="ghost" className="!text-white border-white/50 hover:!bg-white/10" onClick={onLogin}>{t("auth.login")}</Button>
          </div>
        </div>
      </section>

      <footer className="border-t border-surface-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-3 text-sm text-ink-500">
          <Logo />
          <p>© {new Date().getFullYear()} MboaAgri · {t("landing.footer")}</p>
        </div>
      </footer>
    </div>
  );
};
