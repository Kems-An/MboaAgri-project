// Headless end-to-end UI test (jsdom) for MboaAgri.
// Prerequisites: backend running with demo data (python seed_data.py) and the web server on UI_BASE_URL
// (default http://localhost:3000). Run with:  npm run test:ui
import { JSDOM } from "jsdom";
import { build } from "esbuild";
import fs from "node:fs";

const BASE = process.env.UI_BASE_URL || "http://localhost:3000";
const built = await build({
  entryPoints: [new URL("../src/main.tsx", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")],
  bundle: true, format: "iife", jsx: "automatic", loader: { ".css": "empty" }, write: false, logLevel: "warning",
  define: { "import.meta.env": '{"MODE":"test"}' },
});
const bundle = built.outputFiles[0].text;
const DEV = /[\u0900-\u097F]/;
let failures = 0, checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) { failures++; console.log("  ✗ FAIL:", msg); } else console.log("  ✓", msg); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function boot(path = "/", { token, lang } = {}) {
  const dom = new JSDOM(`<!doctype html><html><body><div id="root"></div></body></html>`, {
    url: BASE + path, runScripts: "outside-only", pretendToBeVisual: true,
    beforeParse(w) {
      w.fetch = (u, o) => fetch(new URL(u, BASE), o);
      w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {};
      if (token) w.localStorage.setItem("mboaagri_token", token);
      if (lang) w.localStorage.setItem("mboaagri_lang", lang);
      w.addEventListener("error", (e) => { console.log("  [window error]", e.message); });
    },
  });
  const errs = [];
  dom.window.console.error = (...a) => errs.push(a.map(String).join(" ").slice(0, 200));
  dom.window.eval(bundle);
  dom.errs = errs;
  return dom;
}
const text = (d) => d.window.document.body.textContent.replace(/\s+/g, " ");
async function waitFor(d, fn, label, ms = 8000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { const v = fn(d.window.document); if (v) return v; } catch {} await sleep(80); }
  throw new Error("Timeout waiting for: " + label + "\nPage text: " + text(d).slice(0, 400));
}
const byText = (doc, sel, re) => [...doc.querySelectorAll(sel)].find((e) => re.test(e.textContent.trim()));
function setVal(d, el, value) {
  const W = d.window;
  const proto = el.tagName === "SELECT" ? W.HTMLSelectElement.prototype : el.tagName === "TEXTAREA" ? W.HTMLTextAreaElement.prototype : W.HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value").set.call(el, value);
  el.dispatchEvent(new W.Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
}
const click = (d, el) => el.dispatchEvent(new d.window.MouseEvent("click", { bubbles: true, cancelable: true }));
const byLabel = (doc, re) => { const l = [...doc.querySelectorAll("label")].find((x) => re.test(x.textContent)); return l && (doc.ownerDocument || doc).getElementById(l.htmlFor); };
async function login(d, email, pw = "Demo1234") {
  const doc = d.window.document;
  click(d, await waitFor(d, (x) => byText(x, "button", /^Log in$/), "login button"));
  await waitFor(d, (x) => x.querySelector('input[type="email"]'), "login form");
  setVal(d, doc.querySelector('input[type="email"]'), email);
  setVal(d, byLabel(doc, /^Password/), pw);
  doc.querySelector("form").dispatchEvent(new d.window.Event("submit", { bubbles: true, cancelable: true }));
}

const ROLES = [
  ["admin@mboaagri.demo", "ADMIN", "Administrator"],
  ["investor@mboaagri.demo", "INVESTOR", "Investor"],
  ["farmer@mboaagri.demo", "FARMER", "Farmer"],
  ["coop@mboaagri.demo", "COOPERATIVE", "Cooperative"],
  ["buyer@mboaagri.demo", "BUYER", "Buyer"],
];

// ---------------------------------------------------------------- 1. landing + language
console.log("\n[1] Landing page and language switching");
{
  const d = await boot("/");
  await waitFor(d, (x) => x.body.textContent.includes("Invest, farm and trade smarter"), "EN hero");
  const t = text(d);
  ok(t.includes("MboaAgri") && !new RegExp("MboaAgri" + " AI").test(t), "landing shows MboaAgri");
  ok(/Investment planning & advisory/.test(t) && /Farm & cooperative management/.test(t) && /Produce marketplace/.test(t), "three services visible in English");
  ok(!!byText(d.window.document, "button", /^Log in$/) && !!byText(d.window.document, "button", /^Register$/), "login and register buttons present");
  ok(d.window.document.documentElement.lang === "en", "English is the default language");
  click(d, d.window.document.querySelector('button[title="Français"]'));
  await waitFor(d, (x) => x.body.textContent.includes("Investissez, cultivez"), "FR hero");
  ok(/Planification et conseil en investissement/.test(text(d)) && !DEV.test(text(d)), "French landing page, no Devanagari");
  ok(d.window.localStorage.getItem("mboaagri_lang") === "fr" && d.window.document.documentElement.lang === "fr", "language choice persisted");
  d.window.close();
}

// ---------------------------------------------------------------- 2. every role: login, every tab
const tokens = {};
for (const [email, role, roleLabel] of ROLES) {
  console.log(`\n[2] ${role}: login and visit every navigation tab`);
  const d = await boot("/", { lang: "en" });
  await login(d, email);
  await waitFor(d, (x) => x.querySelector("aside nav button"), `${role} dashboard`);
  const doc = d.window.document;
  tokens[role] = d.window.localStorage.getItem("mboaagri_token");
  ok(text(d).includes(roleLabel), `${role} dashboard shows role badge`);
  const navButtons = [...doc.querySelectorAll("aside nav button")].filter((b, i, a) => a.findIndex((x) => x.textContent === b.textContent) === i);
  const names = navButtons.map((b) => b.textContent.trim());
  console.log("  nav:", names.join(" | "));
  for (const name of names) {
    const btn = [...doc.querySelectorAll("aside nav button")].find((b) => b.textContent.trim() === name);
    click(d, btn);
    await sleep(900);
    const t = text(d);
    const hasErr = !!doc.querySelector('[role="alert"]') && /Something went wrong|Cannot reach|Server error/.test(t);
    ok(!hasErr && !/Something went wrong/.test(t) && !/Loading…/.test(t.replace(/Loading… *$/, "")) , `${name}: renders, no error`);
    ok(!DEV.test(t), `${name}: no Devanagari`);
  }
  ok(d.errs.length === 0, `no console errors (${d.errs.slice(0, 2).join(" // ")})`);
  d.window.close();
}

console.log("\n[2b] Saved language preference applies when no browser choice exists");
{
  const d = await boot("/");
  await login(d, "investor@mboaagri.demo");
  await waitFor(d, (x) => /Bienvenue, Jean-Pierre/.test(x.body.textContent), "preferred FR applied");
  ok(true, "investor with saved French preference gets a French dashboard");
  d.window.close();
}

// ---------------------------------------------------------------- 3. RBAC in the UI (route guard)
console.log("\n[3] Frontend route guard");
{
  const d = await boot("/?tab=users", { token: tokens.BUYER, lang: "en" });
  await waitFor(d, (x) => x.querySelector("aside nav button"), "buyer shell");
  await waitFor(d, (x) => /Welcome, Aminatou/.test(x.body.textContent), "buyer overview");
  ok(!/Platform records|Create user/.test(text(d)), "buyer opening ?tab=users falls back to own overview");
  d.window.close();
  const d2 = await boot("/?tab=farms", {});
  await waitFor(d2, (x) => x.querySelector('input[type="email"]'), "login redirect");
  ok(true, "anonymous user opening ?tab=farms is sent to login");
  d2.window.close();
}

// ---------------------------------------------------------------- 4. register an investor (FR) + plan flow
console.log("\n[4] Registration (French) + investment plan flow");
{
  const email = `ui.invest.${Date.now()}@example.com`;
  const d = await boot("/?view=register&role=INVESTOR", { lang: "fr" });
  const doc = d.window.document;
  await waitFor(d, (x) => x.querySelector('input[name="role"]'), "register form");
  ok(/Créez votre compte/.test(text(d)), "registration page in French");
  ok(doc.querySelectorAll('input[name="role"]').length === 4 && !/Administrateur/.test(doc.querySelector("fieldset").textContent), "only 4 public roles offered (no administrator)");
  ok(doc.querySelector('input[name="role"][value="INVESTOR"]').checked, "role preselected from landing link");
  setVal(d, byLabel(doc, /^Nom complet/), "Test Investisseur");
  setVal(d, doc.querySelector('input[type="email"]'), email);
  setVal(d, byLabel(doc, /^Mot de passe/), "Secret1234");
  setVal(d, byLabel(doc, /^Confirmer/), "Secret1234");
  doc.querySelector("form").dispatchEvent(new d.window.Event("submit", { bubbles: true, cancelable: true }));
  await waitFor(d, (x) => x.querySelector("aside nav button"), "investor dashboard after registration");
  await waitFor(d, (x) => /Bienvenue, Test/.test(x.body.textContent), "French welcome");
  ok(true, "registered and logged in, French dashboard");
  click(d, [...doc.querySelectorAll("aside nav button")].find((b) => /Nouveau plan/.test(b.textContent)));
  await waitFor(d, (x) => byLabel(x, /^Superficie du terrain/), "plan form");
  // validation: submit empty
  click(d, byText(doc, "button", /Calculer et générer/));
  await sleep(300);
  ok(/Ce champ est obligatoire/.test(text(d)), "client-side validation messages shown in French");
  setVal(d, byLabel(doc, /^Culture/), "tomatoes");
  setVal(d, byLabel(doc, /^Région/), "Littoral");
  setVal(d, byLabel(doc, /^Superficie du terrain/), "1.5");
  setVal(d, byLabel(doc, /^Budget disponible/), "4000000");
  click(d, byText(doc, "button", /Calculer et générer/));
  await waitFor(d, (x) => x.getElementById("plan-result"), "AI plan draft");
  const t = text(d);
  ok(/Estimation indicative/.test(t) && /Détail des coûts/.test(t) && /Liste d'achats/.test(t) && /Synthèse des risques/.test(t) && /Informations manquantes/.test(t), "draft shows indicative notice, costs, risks, procurement, missing info (French)");
  ok(/3\s?630\s?000|3[\s\u202f\u00a0]630[\s\u202f\u00a0]000/.test(t), "calculated total cost (3 630 000 XAF for 1.5 ha tomatoes) displayed");
  click(d, byText(doc, "button", /Enregistrer le plan/));
  await waitFor(d, (x) => /Mes plans d'investissement/.test(x.body.textContent) && /Tomates – 1.5 ha – Littoral/.test(x.body.textContent), "saved plans list");
  ok(true, "plan saved and visible in list");
  click(d, byText(doc, "button", /^Voir$/));
  await waitFor(d, (x) => /Retour aux plans/.test(x.body.textContent), "plan detail");
  ok(/Explication du budget/.test(text(d)), "saved plan detail opens");
  // switch language: AI content mismatch note
  click(d, doc.querySelector('button[title="English"]'));
  await sleep(300);
  ok(/written in FR/.test(text(d)), "language mismatch note shown after switching to English");
  d.window.close();
}

// ---------------------------------------------------------------- 5. farmer: farm CRUD via UI + AI summary
console.log("\n[5] Farmer: create farm/crop/listing in the UI, AI summary");
{
  const d = await boot("/?tab=farms", { token: tokens.FARMER, lang: "en" });
  const doc = d.window.document;
  await waitFor(d, (x) => /Ferme Tchoumi/.test(x.body.textContent), "farms list");
  ok(!/Ewane Plot|Coop Demonstration/.test(text(d)), "farmer sees only own farm (not other farmers' or coop's)");
  click(d, byText(doc, "button", /Add farm/));
  await waitFor(d, (x) => x.querySelector('[role="dialog"]'), "farm modal");
  const dlg = () => doc.querySelector('[role="dialog"]');
  setVal(d, dlg().querySelector('input[name="name"]'), "UI Test Farm");
  setVal(d, dlg().querySelector('select[name="region"]'), "West");
  setVal(d, dlg().querySelector('input[name="size_hectares"]'), "2.5");
  click(d, byText(dlg(), "button", /^Save$/));
  await waitFor(d, (x) => /UI Test Farm/.test(x.body.textContent) && !x.querySelector('[role="dialog"]'), "new farm in list");
  ok(true, "farm created through the UI");
  // activities tab shows overdue badge
  click(d, [...doc.querySelectorAll("aside nav button")].find((b) => /Farm activities/.test(b.textContent)));
  await waitFor(d, (x) => /Overdue/.test(x.body.textContent), "overdue badge");
  ok(true, "activities list shows overdue planned activity");
  // AI summary
  click(d, [...doc.querySelectorAll("aside nav button")].find((b) => /AI farm summary/.test(b.textContent)));
  await waitFor(d, (x) => byText(x, "button", /Generate summary/), "ai page");
  click(d, byText(doc, "button", /Generate summary/));
  await waitFor(d, (x) => /Records summary/.test(x.body.textContent), "ai result");
  ok(/farm\(s\)/.test(text(d)) && /Needs attention/.test(text(d)), "AI farm summary generated from records");
  d.window.close();
}

// ---------------------------------------------------------------- 6. buyer marketplace + enquiry; seller replies
console.log("\n[6] Buyer enquiry → producer response");
{
  const d = await boot("/?tab=marketplace", { token: tokens.BUYER, lang: "en" });
  const doc = d.window.document;
  await waitFor(d, (x) => /Dry beans/.test(x.body.textContent), "marketplace");
  ok(/Fresh tomatoes/.test(text(d)), "marketplace lists seeded produce");
  setVal(d, doc.querySelector('input[placeholder^="Search crop"]'), "beans");
  doc.querySelector("form").dispatchEvent(new d.window.Event("submit", { bubbles: true, cancelable: true }));
  await waitFor(d, (x) => !/Fresh tomatoes/.test(x.body.textContent) && /Dry beans/.test(x.body.textContent), "search filter applied");
  ok(true, "search filter narrows results");
  click(d, byText(doc, "button", /View details/));
  await waitFor(d, (x) => x.querySelector('[role="dialog"]'), "detail modal");
  const dlg = doc.querySelector('[role="dialog"]');
  ok(/not market prices/.test(dlg.textContent), "detail shows 'not market prices' notice");
  click(d, byText(dlg, "button", /Send enquiry/));
  await sleep(200);
  ok(/greater than zero/.test(dlg.textContent), "empty quantity rejected client-side");
  setVal(d, byLabel(dlg, /^Quantity \(kg\)/), "100");
  setVal(d, dlg.querySelector("textarea"), "UI test enquiry: can you deliver?");
  click(d, byText(dlg, "button", /Send enquiry/));
  await waitFor(d, (x) => /Enquiry sent to the seller/.test(x.body.textContent), "enquiry toast");
  click(d, [...doc.querySelectorAll("aside nav button")].find((b) => /My enquiries/.test(b.textContent)));
  await waitFor(d, (x) => /UI test enquiry/.test(x.body.textContent), "enquiry history");
  ok(true, "enquiry appears in buyer history");
  d.window.close();

  const s = await boot("/?tab=enquiries", { token: tokens.FARMER, lang: "en" });
  const sd = s.window.document;
  await waitFor(s, (x) => /UI test enquiry/.test(x.body.textContent), "seller enquiries");
  click(s, byText(sd, "button", /^Respond$/));
  await waitFor(s, (x) => x.querySelector("textarea"), "respond modal");
  setVal(s, sd.querySelector('[role="dialog"] textarea'), "Yes, delivery is possible.");
  click(s, byText(sd.querySelector('[role="dialog"]'), "button", /Send response/));
  await waitFor(s, (x) => /Yes, delivery is possible/.test(x.body.textContent), "response saved");
  ok(/Responded/.test(text(s)), "seller response saved, status Responded");
  s.window.close();
}

console.log(`\n${checks - failures}/${checks} UI checks passed`);
process.exit(failures ? 1 : 0);
