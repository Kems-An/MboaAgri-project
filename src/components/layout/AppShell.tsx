import React, { useState } from "react";
import { LogOut, Menu, X } from "lucide-react";
import { useI18n } from "../../i18n";
import type { User } from "../../types";
import { Badge } from "../ui";
import { LanguageSwitcher, Logo } from "./Brand";
import { NAV } from "./nav";

export const AppShell: React.FC<{ user: User; tab: string; onNavigate: (tab: string) => void; onLogout: () => void; children: React.ReactNode }> = ({
  user, tab, onNavigate, onLogout, children,
}) => {
  const { t, label } = useI18n();
  const [open, setOpen] = useState(false);
  const items = NAV[user.role];
  const current = items.find((i) => i.id === tab) || items[0];

  const menu = (
    <nav aria-label={t("nav.main")} className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
      {items.map((it) => {
        const active = it.id === current.id;
        return (
          <button key={it.id} onClick={() => { onNavigate(it.id); setOpen(false); }} aria-current={active ? "page" : undefined}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer text-left ${
              active ? "bg-brand-600 text-white shadow-sm" : "text-ink-700 hover:bg-brand-50 hover:text-brand-700"}`}>
            <it.icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
            <span className="truncate">{t(it.labelKey)}</span>
          </button>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="border-t border-surface-200 p-4">
      <div className="flex items-center gap-3 mb-3 min-w-0">
        <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 font-bold flex items-center justify-center shrink-0" aria-hidden="true">{user.full_name.charAt(0).toUpperCase()}</div>
        <div className="min-w-0"><p className="text-sm font-bold text-ink-950 truncate">{user.full_name}</p><Badge tone="green">{label("role", user.role)}</Badge></div>
      </div>
      <button onClick={onLogout} className="w-full flex items-center justify-center gap-2 rounded-xl border border-surface-200 py-2 text-sm font-semibold text-ink-700 hover:bg-surface-100 cursor-pointer">
        <LogOut className="w-4 h-4" aria-hidden="true" />{t("auth.logout")}
      </button>
    </div>
  );

  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col bg-white border-r border-surface-200 z-30">
        <div className="px-5 py-5 border-b border-surface-200"><Logo /></div>
        {menu}{footer}
      </aside>

      {open && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-ink-950/50" onClick={() => setOpen(false)} aria-hidden="true" />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85%] flex flex-col bg-white shadow-2xl">
            <div className="px-5 py-4 border-b border-surface-200 flex items-center justify-between"><Logo />
              <button onClick={() => setOpen(false)} aria-label={t("common.close")} className="p-1.5 rounded-lg hover:bg-surface-100 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            {menu}{footer}
          </aside>
        </div>
      )}

      <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-surface-200">
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 h-16">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => setOpen(true)} aria-label={t("nav.menu")} className="lg:hidden p-2 rounded-xl hover:bg-surface-100 cursor-pointer"><Menu className="w-5 h-5" /></button>
            <div className="lg:hidden"><Logo /></div>
            <span className="hidden lg:block font-display font-bold text-ink-950 truncate">{t(current.labelKey)}</span>
          </div>
          <LanguageSwitcher />
        </div>
      </header>

      <main id="main" className="px-4 sm:px-6 py-6 max-w-7xl mx-auto">{children}</main>
    </div>
  );
};
