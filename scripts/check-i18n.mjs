// Verifies that every translation key used in the source exists, that EN/FR are in sync,
// and that no Devanagari (Hindi) characters exist anywhere in the project sources.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const walk = (d, out = []) => {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    if (["node_modules", "dist", ".git", "venv", "__pycache__", ".venv"].includes(f.name)) continue;
    const p = path.join(d, f.name);
    f.isDirectory() ? walk(p, out) : out.push(p);
  }
  return out;
};

const trSrc = fs.readFileSync(path.join(root, "src/i18n/translations.ts"), "utf8");
const enBlock = trSrc.split("export const fr")[0];
const frBlock = trSrc.split("export const fr")[1];
const keysOf = (s) => new Set([...s.matchAll(/"([a-zA-Z0-9_]+\.[^"]+)":/g)].map((m) => m[1]));
const en = keysOf(enBlock), fr = keysOf(frBlock);

let problems = 0;
for (const k of en) if (!fr.has(k)) { console.error("Missing in FR:", k); problems++; }
for (const k of fr) if (!en.has(k)) { console.error("Missing in EN:", k); problems++; }

const files = walk(path.join(root, "src")).filter((f) => /\.(tsx?|ts)$/.test(f) && !f.endsWith("translations.ts"));
const used = new Set();
for (const f of files) {
  const s = fs.readFileSync(f, "utf8");
  for (const m of s.matchAll(/\bt\(\s*"([a-zA-Z0-9_.]+)"/g)) used.add(m[1]);
  for (const m of s.matchAll(/labelKey:\s*"([a-zA-Z0-9_.]+)"/g)) used.add(m[1]);
}
for (const k of used) if (!en.has(k)) { console.error("Used but not defined:", k); problems++; }

// dynamic prefixes: make sure the families exist
const families = {
  "crop.": ["maize", "beans", "tomatoes", "cassava", "plantain", "groundnuts", "cocoa", "coffee", "yams", "rice", "other"],
  "region.": ["Adamawa", "Centre", "East", "Far North", "Littoral", "North", "Northwest", "West", "South", "Southwest"],
  "status.": ["ACTIVE", "SUSPENDED", "PLANNED", "GROWING", "HARVESTED", "DONE", "DRAFT", "CLOSED", "NEW", "RESPONDED", "SAVED"],
  "role.": ["INVESTOR", "FARMER", "COOPERATIVE", "BUYER", "ADMIN"], "role_desc.": ["INVESTOR", "FARMER", "COOPERATIVE", "BUYER", "ADMIN"],
  "activity.": ["LAND_PREPARATION", "PLANTING", "WEEDING", "HARVESTING", "OTHER"], "inventory.": ["INPUT", "PRODUCE"],
  "unit.": ["kg", "g", "bags", "litres", "units", "plants"], "choice.": ["yes", "no", "unknown"], "tenure.": ["owned", "leased", "unknown"],
  "sort.": ["newest", "price_asc", "price_desc", "quantity_desc"], "month.": Array.from({ length: 12 }, (_, i) => String(i + 1)),
  "cat.": ["land_preparation", "seeds", "fertiliser", "crop_protection", "labour", "irrigation_water", "transport_post_harvest", "packaging_storage"],
  "admin.rec_": ["farms", "listings", "enquiries", "plans"], "plan.status_": ["sufficient", "shortfall"],
  "landing.step": ["1_title", "1_text", "2_title", "2_text", "3_title", "3_text"],
  "err.": ["not_authenticated", "invalid_token", "account_suspended", "forbidden_role", "forbidden", "not_found", "invalid_credentials", "email_taken", "weak_password",
    "wrong_password", "too_many_attempts", "network_error", "server_error", "validation_error", "cannot_modify_self", "last_admin", "listing_suspended",
    "quantity_exceeds_available", "invalid_cooperative_code", "already_member", "harvest_before_planting", "crop_not_on_farm", "error", "generic"],
};
for (const [p, vals] of Object.entries(families)) for (const v of vals) if (!en.has(p + v)) { console.error("Missing family key:", p + v); problems++; }

// Hindi / Devanagari scan across the whole project (excluding dependencies)
const DEV = /[\u0900-\u097F]/;
const HINDI_WORD = /\b(hindi|kisansetu|kisan setu|mandi|rupee|rupees|inr)\b/i;
for (const f of walk(root)) {
  if (/\.(png|jpg|ico|woff2?|db|pyc|lock)$/.test(f) || f.endsWith("package-lock.json") || f.endsWith("check-i18n.mjs")) continue;
  let s;
  try { s = fs.readFileSync(f, "utf8"); } catch { continue; }
  if (DEV.test(s)) { console.error("Devanagari text found in", path.relative(root, f)); problems++; }
  if (HINDI_WORD.test(s) && !f.endsWith("README.md")) { console.error("Legacy KisanSetu/Hindi reference in", path.relative(root, f)); problems++; }
}

if (problems) { console.error(`\n${problems} problem(s) found.`); process.exit(1); }
console.log(`i18n OK: ${en.size} keys in EN and FR, ${used.size} static keys verified, no Hindi/Devanagari text found.`);
