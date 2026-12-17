import React, { useCallback, useEffect, useState } from "react";
import { API, AuthStorage, setUnauthorizedHandler } from "./api";
import { I18nProvider, useI18n } from "./i18n";
import type { PublicRole, User } from "./types";
import { ToastProvider, Spinner } from "./components/ui";
import { LandingPage } from "./components/landing/LandingPage";
import { AuthPage } from "./components/auth/AuthPage";
import { AppShell } from "./components/layout/AppShell";
import { isAllowedTab } from "./components/layout/nav";
import { AccountPage } from "./components/account/AccountPage";
import { InvestorArea } from "./components/investor/InvestorArea";
import { ProducerArea } from "./components/producer/ProducerArea";
import { BuyerArea } from "./components/buyer/BuyerArea";
import { AdminArea } from "./components/admin/AdminArea";

type View = "home" | "login" | "register";
const PUBLIC_ROLES: PublicRole[] = ["INVESTOR", "FARMER", "COOPERATIVE", "BUYER"];

interface Route { view: View; tab: string; role?: PublicRole }

function readRoute(): Route {
  const p = new URLSearchParams(window.location.search);
  const view = p.get("view");
  const role = p.get("role")?.toUpperCase() as PublicRole | undefined;
  return {
    view: view === "login" || view === "register" ? view : "home",
    tab: p.get("tab") || "overview",
    role: role && PUBLIC_ROLES.includes(role) ? role : undefined,
  };
}

function writeRoute(r: Partial<Route>, replace = false) {
  const p = new URLSearchParams();
  if (r.view && r.view !== "home") p.set("view", r.view);
  if (r.role) p.set("role", r.role);
  if (r.tab && r.tab !== "overview") p.set("tab", r.tab);
  const url = `${window.location.pathname}${p.toString() ? `?${p}` : ""}`;
  (replace ? window.history.replaceState : window.history.pushState).call(window.history, null, "", url);
}

const Root: React.FC = () => {
  const { t, setLang } = useI18n();
  const [user, setUser] = useState<User | null>(null);
  const [booting, setBooting] = useState(true);
  const [route, setRoute] = useState<Route>(readRoute);

  const applyPreferredLanguage = useCallback((u: User) => {
    // The user's saved preference only applies when they have not made an explicit choice in this browser.
    try { if (!localStorage.getItem("mboaagri_lang")) setLang(u.preferred_language); } catch { /* ignore */ }
  }, [setLang]);

  const logout = useCallback(() => {
    AuthStorage.clear();
    setUser(null);
    writeRoute({ view: "home" });
    setRoute({ view: "home", tab: "overview" });
  }, []);

  useEffect(() => { setUnauthorizedHandler(() => logout()); return () => setUnauthorizedHandler(null); }, [logout]);

  useEffect(() => {
    const onPop = () => setRoute(readRoute());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (!AuthStorage.get()) { setBooting(false); return; }
    API.me().then((u) => { setUser(u); applyPreferredLanguage(u); }).catch(() => AuthStorage.clear()).finally(() => setBooting(false));
  }, [applyPreferredLanguage]);

  const go = (r: Partial<Route>) => {
    const next: Route = { view: r.view ?? "home", tab: r.tab ?? "overview", role: r.role };
    writeRoute(next);
    setRoute(next);
    window.scrollTo({ top: 0 });
  };

  const onAuthenticated = (u: User) => {
    setUser(u);
    applyPreferredLanguage(u);
    writeRoute({ view: "home", tab: "overview" }, true);
    setRoute({ view: "home", tab: "overview" });
  };

  if (booting) return <div className="min-h-screen flex items-center justify-center"><Spinner label={t("common.loading")} /></div>;

  /* ------------------------------------------------------------ public */
  if (!user) {
    if (route.view === "login" || route.view === "register" || route.tab !== "overview") {
      const mode = route.view === "register" ? "register" : "login";
      return <AuthPage key={mode} mode={mode} initialRole={route.role} onAuthenticated={onAuthenticated}
        onSwitch={(m) => go({ view: m })} onBack={() => go({ view: "home" })} />;
    }
    return <LandingPage onLogin={() => go({ view: "login" })} onRegister={(role) => go({ view: "register", role: role as PublicRole | undefined })} />;
  }

  /* ------------------------------------------------------ authenticated */
  // Frontend route guard: unknown or forbidden tabs fall back to the overview of the user's own role.
  const tab = isAllowedTab(user.role, route.tab) ? route.tab : "overview";
  const navigate = (next: string) => go({ tab: next });

  let content: React.ReactNode;
  if (tab === "account") content = <AccountPage user={user} onUpdated={setUser} />;
  else if (user.role === "INVESTOR") content = <InvestorArea user={user} tab={tab} onNavigate={navigate} />;
  else if (user.role === "FARMER" || user.role === "COOPERATIVE") content = <ProducerArea user={user} tab={tab} onNavigate={navigate} />;
  else if (user.role === "BUYER") content = <BuyerArea user={user} tab={tab} onNavigate={navigate} />;
  else content = <AdminArea user={user} tab={tab} onNavigate={navigate} />;

  return <AppShell user={user} tab={tab} onNavigate={navigate} onLogout={logout}>{content}</AppShell>;
};

export default function App() {
  return (
    <I18nProvider>
      <ToastProvider>
        <Root />
      </ToastProvider>
    </I18nProvider>
  );
}
