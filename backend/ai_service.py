"""
Generative AI layer for MboaAgri (modular, Bedrock-compatible).

Design rules
------------
* All numbers come from application code (cost_engine.py / farm facts below).
  The model only EXPLAINS them and flags missing information.
* Estimates are never presented as guaranteed yields, profits or market prices.
* No API keys are hard-coded. For AWS Bedrock the standard AWS credential chain
  is used (IAM role in production, `aws configure` / env vars locally).
* A deterministic "mock" provider is always available, so the application is
  fully usable and testable without any external credentials.

Environment variables
---------------------
AI_PROVIDER       mock (default) | bedrock
AWS_REGION        e.g. eu-west-1               (bedrock only)
BEDROCK_MODEL_ID  e.g. anthropic.claude-3-haiku-20240307-v1:0  (bedrock only)
AI_MAX_TOKENS     default 1500
"""

import json
import logging
import os
import re
from typing import Any, Dict, List, Protocol

logger = logging.getLogger("mboaagri.ai")

LANGS = ("en", "fr")


def norm_lang(lang: str | None) -> str:
    return "fr" if (lang or "").lower().startswith("fr") else "en"


def fmt_xaf(value: float, lang: str) -> str:
    n = f"{round(value):,}"
    return (n.replace(",", "\u202f") if lang == "fr" else n) + " XAF"


# ---------------------------------------------------------------------------
# Localised static text (used by the mock provider and for code-owned sections)
# ---------------------------------------------------------------------------
CROP_NAMES = {
    "maize": {"en": "maize", "fr": "maïs"},
    "beans": {"en": "beans", "fr": "haricots"},
    "tomatoes": {"en": "tomatoes", "fr": "tomates"},
}

CATEGORY_LABELS = {
    "land_preparation": {"en": "Land preparation", "fr": "Préparation du terrain"},
    "seeds": {"en": "Seeds / seedlings", "fr": "Semences / plants"},
    "fertiliser": {"en": "Fertiliser", "fr": "Engrais"},
    "crop_protection": {"en": "Crop protection", "fr": "Protection des cultures"},
    "labour": {"en": "Labour", "fr": "Main-d'œuvre"},
    "irrigation_water": {"en": "Irrigation / water", "fr": "Irrigation / eau"},
    "transport_post_harvest": {"en": "Transport & post-harvest", "fr": "Transport et post-récolte"},
    "packaging_storage": {"en": "Packaging & storage", "fr": "Emballage et stockage"},
}

RISKS = {
    "rainfall_variability": {
        "en": ("Rainfall variability", "Irregular or delayed rains can reduce germination and yields. Plan planting dates around the local rainy season and consider water-saving practices."),
        "fr": ("Variabilité des pluies", "Des pluies irrégulières ou tardives peuvent réduire la germination et les rendements. Planifiez les dates de semis selon la saison des pluies locale et envisagez des pratiques d'économie d'eau."),
    },
    "fall_armyworm": {
        "en": ("Fall armyworm", "Fall armyworm is a known pest of maize in the region. Budget for regular scouting and approved crop-protection measures."),
        "fr": ("Chenille légionnaire d'automne", "La chenille légionnaire d'automne est un ravageur connu du maïs dans la région. Prévoyez un suivi régulier et des mesures de protection homologuées."),
    },
    "input_price_volatility": {
        "en": ("Input price changes", "Fertiliser and seed prices can change between planning and purchase, which may move the real cost away from this estimate."),
        "fr": ("Variation du prix des intrants", "Les prix des engrais et des semences peuvent changer entre la planification et l'achat, et éloigner le coût réel de cette estimation."),
    },
    "post_harvest_losses": {
        "en": ("Post-harvest losses", "Poor drying, storage or handling can cause losses after harvest. Plan storage and transport before planting."),
        "fr": ("Pertes post-récolte", "Un séchage, un stockage ou une manutention inadéquats peuvent causer des pertes après la récolte. Planifiez le stockage et le transport avant le semis."),
    },
    "price_volatility": {
        "en": ("Selling-price uncertainty", "Selling prices vary by season and location and are not predicted here. Confirm prices with local buyers before committing funds."),
        "fr": ("Incertitude sur les prix de vente", "Les prix de vente varient selon la saison et le lieu et ne sont pas prédits ici. Confirmez les prix auprès d'acheteurs locaux avant d'engager des fonds."),
    },
    "pests_diseases_beans": {
        "en": ("Pests and diseases", "Beans can be affected by pests and fungal diseases, especially in humid conditions. Plan scouting and appropriate protection."),
        "fr": ("Ravageurs et maladies", "Les haricots peuvent être touchés par des ravageurs et des maladies fongiques, surtout en conditions humides. Prévoyez un suivi et une protection adaptés."),
    },
    "seed_quality": {
        "en": ("Seed quality", "Low-quality or untreated seed can lower germination and yield. Buy from a trusted supplier."),
        "fr": ("Qualité des semences", "Des semences de mauvaise qualité ou non traitées peuvent réduire la germination et le rendement. Achetez auprès d'un fournisseur de confiance."),
    },
    "blight_wilt": {
        "en": ("Blight and wilt diseases", "Tomatoes are vulnerable to blight and bacterial wilt, particularly in wet weather. Crop protection and good drainage are important."),
        "fr": ("Mildiou et flétrissement", "Les tomates sont vulnérables au mildiou et au flétrissement bactérien, surtout par temps humide. La protection des cultures et un bon drainage sont importants."),
    },
    "perishability": {
        "en": ("Perishability", "Fresh tomatoes spoil quickly. Harvest, packaging and transport must be arranged in advance to limit losses."),
        "fr": ("Périssabilité", "Les tomates fraîches se détériorent rapidement. La récolte, l'emballage et le transport doivent être organisés à l'avance pour limiter les pertes."),
    },
    "water_supply": {
        "en": ("Water supply", "Tomatoes need reliable water. Check water availability and the cost of irrigation equipment."),
        "fr": ("Approvisionnement en eau", "Les tomates ont besoin d'une eau fiable. Vérifiez la disponibilité de l'eau et le coût du matériel d'irrigation."),
    },
    "labour_intensity": {
        "en": ("Labour intensity", "Tomato production needs a lot of labour (staking, spraying, harvesting). Confirm that enough workers are available."),
        "fr": ("Besoin élevé en main-d'œuvre", "La production de tomates demande beaucoup de main-d'œuvre (tuteurage, traitements, récolte). Vérifiez que suffisamment de travailleurs sont disponibles."),
    },
    "transport_access": {
        "en": ("Transport and market access", "Road conditions and distance to markets affect cost and freshness. Confirm transport before planting."),
        "fr": ("Transport et accès au marché", "L'état des routes et la distance aux marchés influencent le coût et la fraîcheur. Confirmez le transport avant de planter."),
    },
}

PROCUREMENT = {
    "certified_seed": {"en": "Source certified or good-quality seed from a trusted supplier and request a written quote.", "fr": "Se procurer des semences certifiées ou de bonne qualité auprès d'un fournisseur fiable et demander un devis écrit."},
    "npk_urea": {"en": "Obtain quotes for NPK and urea (or locally recommended fertiliser) and confirm delivery dates.", "fr": "Obtenir des devis pour le NPK et l'urée (ou l'engrais recommandé localement) et confirmer les dates de livraison."},
    "herbicide_pesticide": {"en": "List the herbicides, fungicides and insecticides needed and check they are approved for use; plan protective equipment.", "fr": "Lister les herbicides, fongicides et insecticides nécessaires, vérifier qu'ils sont homologués et prévoir l'équipement de protection."},
    "labour_arrangement": {"en": "Arrange labour for land preparation, planting, weeding and harvest and agree rates in advance.", "fr": "Organiser la main-d'œuvre pour la préparation du terrain, le semis, le désherbage et la récolte et convenir des tarifs à l'avance."},
    "sacks_storage": {"en": "Prepare drying space, sacks and storage for the harvest.", "fr": "Préparer l'espace de séchage, les sacs et le stockage pour la récolte."},
    "transport_arrangement": {"en": "Identify transport options and a target market or buyer before harvest.", "fr": "Identifier les options de transport et un marché ou acheteur cible avant la récolte."},
    "irrigation_equipment": {"en": "Check irrigation equipment (pump, pipes or drip kit) and the water source.", "fr": "Vérifier le matériel d'irrigation (pompe, tuyaux ou kit goutte-à-goutte) et la source d'eau."},
    "stakes_support": {"en": "Buy stakes or trellis materials to support the plants.", "fr": "Acheter des tuteurs ou du matériel de palissage pour soutenir les plants."},
    "crates_packaging": {"en": "Arrange crates or ventilated packaging to protect fresh tomatoes during transport.", "fr": "Prévoir des caisses ou emballages ventilés pour protéger les tomates fraîches pendant le transport."},
}

MISSING = {
    "locality": {"en": "The exact locality or village of the land has not been provided.", "fr": "La localité ou le village exact du terrain n'a pas été renseigné."},
    "land_tenure": {"en": "Land tenure (owned or leased) is unknown; this affects cost and risk.", "fr": "Le statut foncier (propriété ou location) est inconnu ; cela influence le coût et le risque."},
    "soil_tested": {"en": "It is not known whether the soil has been tested; fertiliser needs may differ.", "fr": "On ne sait pas si le sol a été analysé ; les besoins en engrais peuvent différer."},
    "irrigation": {"en": "Irrigation availability is unknown; water costs may be understated.", "fr": "La disponibilité de l'irrigation est inconnue ; les coûts de l'eau peuvent être sous-estimés."},
    "has_buyer": {"en": "No confirmed buyer or market has been identified.", "fr": "Aucun acheteur ou marché confirmé n'a été identifié."},
    "expected_price": {"en": "No expected selling price was provided, so no break-even volume can be calculated.", "fr": "Aucun prix de vente prévu n'a été fourni ; le volume d'équilibre ne peut donc pas être calculé."},
    "planting_month": {"en": "The planned planting month has not been provided.", "fr": "Le mois de semis prévu n'a pas été renseigné."},
}

DISCLAIMER = {
    "en": "This is an AI-assisted draft based on indicative planning assumptions. Figures are estimates, not guarantees of yield, profit or market prices. Validate all costs with local suppliers and seek professional advice before investing.",
    "fr": "Ceci est un brouillon assisté par IA fondé sur des hypothèses de planification indicatives. Les chiffres sont des estimations et non des garanties de rendement, de profit ou de prix de marché. Validez tous les coûts auprès de fournisseurs locaux et demandez un avis professionnel avant d'investir.",
}


def missing_texts(keys: List[str], lang: str) -> List[Dict[str, str]]:
    return [{"key": k, "text": MISSING[k][lang]} for k in keys if k in MISSING]


# ---------------------------------------------------------------------------
# Provider interface
# ---------------------------------------------------------------------------
class AIProvider(Protocol):
    name: str

    def investment_draft(self, plan: Dict[str, Any], calc: Dict[str, Any], lang: str) -> Dict[str, Any]: ...
    def farm_summary(self, facts: Dict[str, Any], lang: str) -> Dict[str, Any]: ...


# ---------------------------------------------------------------------------
# Mock provider (deterministic, no credentials needed)
# ---------------------------------------------------------------------------
class MockProvider:
    name = "mock"

    def investment_draft(self, plan: Dict[str, Any], calc: Dict[str, Any], lang: str) -> Dict[str, Any]:
        crop = CROP_NAMES[calc["crop"]][lang]
        total = fmt_xaf(calc["total_cost_xaf"], lang)
        budget = fmt_xaf(calc["budget_xaf"], lang)
        diff = fmt_xaf(abs(calc["budget_difference_xaf"]), lang)
        per_ha = fmt_xaf(calc["cost_per_ha_xaf"], lang)
        land = calc["land_size_ha"]
        region = plan.get("region") or ""

        if lang == "fr":
            overview = (
                f"Brouillon de plan d'investissement pour {land} ha de {crop} en région {region}. "
                f"Le coût total indicatif calculé est de {total} (environ {per_ha} par hectare), pour un budget disponible de {budget}."
            )
            if calc["budget_status"] == "sufficient":
                bexp = (
                    f"Le budget disponible ({budget}) couvre le coût indicatif calculé ({total}) avec une marge d'environ {diff}, "
                    f"soit {calc['budget_coverage_pct']} % du coût estimé. Cette marge peut servir de réserve supplémentaire, car les prix réels peuvent varier."
                )
            else:
                bexp = (
                    f"Le budget disponible ({budget}) est inférieur au coût indicatif calculé ({total}) d'environ {diff}. "
                    f"Avec ce budget, la surface couverte serait d'environ {calc['affordable_land_ha']} ha au lieu de {land} ha, "
                    f"ou il faudrait réduire certains postes ou chercher un financement complémentaire."
                )
            top = sorted(calc["items"], key=lambda i: i["total"], reverse=True)[:3]
            bexp += " Les principaux postes sont : " + ", ".join(
                f"{CATEGORY_LABELS[i['key']]['fr'].lower()} ({fmt_xaf(i['total'], 'fr')}, {i['share_pct']} %)" for i in top
            ) + f". Une réserve pour imprévus de {int(calc['contingency_rate']*100)} % ({fmt_xaf(calc['contingency_xaf'], 'fr')}) est incluse."
            if calc.get("break_even"):
                be = calc["break_even"]
                bexp += (
                    f" Au prix de vente que vous avez indiqué ({fmt_xaf(be['price_xaf_per_kg'], 'fr')}/kg), il faudrait vendre environ "
                    f"{be['total_kg']:,} kg ({be['kg_per_ha']:,} kg/ha) pour couvrir ces coûts ; ce n'est pas une prévision de rendement.".replace(",", "\u202f")
                )
        else:
            overview = (
                f"Draft investment plan for {land} ha of {crop} in the {region} region. "
                f"The calculated indicative total cost is {total} (about {per_ha} per hectare) against an available budget of {budget}."
            )
            if calc["budget_status"] == "sufficient":
                bexp = (
                    f"The available budget ({budget}) covers the calculated indicative cost ({total}) with a margin of about {diff}, "
                    f"i.e. {calc['budget_coverage_pct']}% of the estimated cost. This margin can act as an extra reserve because real prices may vary."
                )
            else:
                bexp = (
                    f"The available budget ({budget}) is about {diff} below the calculated indicative cost ({total}). "
                    f"With this budget the area covered would be roughly {calc['affordable_land_ha']} ha instead of {land} ha, "
                    f"or some cost lines would need to be reduced or extra funding found."
                )
            top = sorted(calc["items"], key=lambda i: i["total"], reverse=True)[:3]
            bexp += " The largest cost lines are: " + ", ".join(
                f"{CATEGORY_LABELS[i['key']]['en'].lower()} ({fmt_xaf(i['total'], 'en')}, {i['share_pct']}%)" for i in top
            ) + f". A {int(calc['contingency_rate']*100)}% contingency ({fmt_xaf(calc['contingency_xaf'], 'en')}) is included."
            if calc.get("break_even"):
                be = calc["break_even"]
                bexp += (
                    f" At the selling price you entered ({fmt_xaf(be['price_xaf_per_kg'], 'en')}/kg), you would need to sell about "
                    f"{be['total_kg']:,} kg ({be['kg_per_ha']:,} kg/ha) to cover these costs; this is not a yield forecast."
                )

        return {
            "overview": overview,
            "budget_explanation": bexp,
            "risk_summary": [{"key": k, "title": RISKS[k][lang][0], "detail": RISKS[k][lang][1]} for k in calc["risk_keys"]],
            "procurement_checklist": [{"key": k, "text": PROCUREMENT[k][lang]} for k in calc["procurement_keys"]],
        }

    def farm_summary(self, facts: Dict[str, Any], lang: str) -> Dict[str, Any]:
        return _farm_summary_from_facts(facts, lang)


# ---------------------------------------------------------------------------
# AWS Bedrock provider
# ---------------------------------------------------------------------------
class BedrockProvider:
    name = "bedrock"

    def __init__(self) -> None:
        import boto3  # imported lazily so the app runs without boto3 in mock mode

        self.model_id = os.getenv("BEDROCK_MODEL_ID", "").strip()
        if not self.model_id:
            raise RuntimeError("BEDROCK_MODEL_ID is not set")
        region = os.getenv("AWS_REGION") or os.getenv("AWS_DEFAULT_REGION")
        self.client = boto3.client("bedrock-runtime", region_name=region)
        self.max_tokens = int(os.getenv("AI_MAX_TOKENS", "1500"))

    SYSTEM = (
        "You are the writing assistant of MboaAgri, an agricultural platform for Cameroon. "
        "You are given pre-computed facts. NEVER calculate, change or invent figures: only use numbers present in the facts. "
        "NEVER promise or predict yields, profits or market prices; describe all figures as indicative estimates. "
        "Do not add statistics that are not in the facts. Be concise, practical and neutral. "
        "Answer with a single valid JSON object and nothing else (no markdown fences)."
    )

    def _ask(self, user_prompt: str) -> Dict[str, Any]:
        resp = self.client.converse(
            modelId=self.model_id,
            system=[{"text": self.SYSTEM}],
            messages=[{"role": "user", "content": [{"text": user_prompt}]}],
            inferenceConfig={"maxTokens": self.max_tokens, "temperature": 0.2},
        )
        text = "".join(part.get("text", "") for part in resp["output"]["message"]["content"])
        text = re.sub(r"^```(?:json)?|```$", "", text.strip(), flags=re.MULTILINE).strip()
        return json.loads(text)

    def investment_draft(self, plan: Dict[str, Any], calc: Dict[str, Any], lang: str) -> Dict[str, Any]:
        language = "French" if lang == "fr" else "English"
        facts = {
            "crop": calc["crop"], "region": plan.get("region"), "locality": plan.get("locality"),
            "land_size_ha": calc["land_size_ha"], "budget_xaf": calc["budget_xaf"],
            "total_cost_xaf": calc["total_cost_xaf"], "cost_per_ha_xaf": calc["cost_per_ha_xaf"],
            "budget_difference_xaf": calc["budget_difference_xaf"], "budget_status": calc["budget_status"],
            "budget_coverage_pct": calc["budget_coverage_pct"], "affordable_land_ha": calc["affordable_land_ha"],
            "contingency_xaf": calc["contingency_xaf"], "cost_lines": calc["items"], "break_even": calc.get("break_even"),
            "reference_risk_keys": calc["risk_keys"], "reference_procurement_keys": calc["procurement_keys"],
            "missing_information_keys": calc["missing_information"],
        }
        prompt = (
            f"Write in {language}. Using ONLY these facts, return JSON with keys: "
            '"overview" (2-3 sentences), "budget_explanation" (a short paragraph explaining the calculated budget, surplus/shortfall and the biggest cost lines), '
            '"risk_summary" (array of {"title","detail"} covering the reference risks), '
            '"procurement_checklist" (array of short action strings covering the reference procurement items).\n\n'
            f"FACTS:\n{json.dumps(facts, ensure_ascii=False)}"
        )
        data = self._ask(prompt)
        return {
            "overview": str(data["overview"]),
            "budget_explanation": str(data["budget_explanation"]),
            "risk_summary": [{"key": f"ai_{i}", "title": str(r.get("title", "")), "detail": str(r.get("detail", ""))} for i, r in enumerate(data["risk_summary"])],
            "procurement_checklist": [{"key": f"ai_{i}", "text": str(t if isinstance(t, str) else t.get("text", ""))} for i, t in enumerate(data["procurement_checklist"])],
        }

    def farm_summary(self, facts: Dict[str, Any], lang: str) -> Dict[str, Any]:
        language = "French" if lang == "fr" else "English"
        prompt = (
            f"Write in {language}. Using ONLY these facts about the user's authorised farm records, return JSON with keys: "
            '"summary" (one short paragraph), "highlights" (array of short strings), "attention" (array of short strings about overdue work, '
            'missing records or low stock, based only on the facts).\n\n'
            f"FACTS:\n{json.dumps(facts, ensure_ascii=False, default=str)}"
        )
        data = self._ask(prompt)
        return {
            "summary": str(data["summary"]),
            "highlights": [str(x) for x in data.get("highlights", [])],
            "attention": [str(x) for x in data.get("attention", [])],
        }


# ---------------------------------------------------------------------------
# Farm summary from code-computed facts (also the mock implementation)
# ---------------------------------------------------------------------------
def _farm_summary_from_facts(f: Dict[str, Any], lang: str) -> Dict[str, Any]:
    fr = lang == "fr"
    highlights: List[str] = []
    attention: List[str] = []

    if f["farm_count"] == 0:
        return {
            "summary": "Aucune exploitation n'est encore enregistrée dans vos dossiers autorisés." if fr else "No farms are registered in your authorised records yet.",
            "highlights": [],
            "attention": ["Enregistrez une exploitation pour commencer le suivi." if fr else "Register a farm to start tracking."],
        }

    summary = (
        f"Vos dossiers autorisés comptent {f['farm_count']} exploitation(s) ({f['total_hectares']} ha), {f['crop_count']} culture(s) "
        f"et {f['activity_count']} activité(s) enregistrée(s)."
        if fr else
        f"Your authorised records include {f['farm_count']} farm(s) ({f['total_hectares']} ha), {f['crop_count']} crop record(s) "
        f"and {f['activity_count']} recorded activit{'y' if f['activity_count'] == 1 else 'ies'}."
    )

    if f["crops_by_status"]:
        parts = ", ".join(f"{k}: {v}" for k, v in f["crops_by_status"].items())
        highlights.append(("Cultures par statut — " if fr else "Crops by status — ") + parts)
    if f["harvest_total_kg"]:
        highlights.append(
            f"Quantité totale récoltée enregistrée : {f['harvest_total_kg']:,.0f} kg.".replace(",", "\u202f") if fr
            else f"Total recorded harvest quantity: {f['harvest_total_kg']:,.0f} kg."
        )
    if f["activities_done"] or f["activities_planned"]:
        highlights.append(
            f"Activités : {f['activities_done']} réalisée(s), {f['activities_planned']} prévue(s)." if fr
            else f"Activities: {f['activities_done']} done, {f['activities_planned']} planned."
        )
    if f["inventory_items"]:
        highlights.append(
            f"Inventaire : {f['inventory_items']} article(s) (intrants : {f['inputs_count']}, produits : {f['produce_count']})." if fr
            else f"Inventory: {f['inventory_items']} item(s) (inputs: {f['inputs_count']}, produce: {f['produce_count']})."
        )
    if f["active_listings"]:
        highlights.append(f"Annonces actives sur le marché : {f['active_listings']}." if fr else f"Active marketplace listings: {f['active_listings']}.")

    if f["overdue_activities"]:
        attention.append(
            f"{f['overdue_activities']} activité(s) prévue(s) dont la date est dépassée." if fr
            else f"{f['overdue_activities']} planned activit{'y is' if f['overdue_activities'] == 1 else 'ies are'} past due."
        )
    if f["crops_without_planting_date"]:
        attention.append(
            f"{f['crops_without_planting_date']} culture(s) sans date de semis." if fr
            else f"{f['crops_without_planting_date']} crop record(s) have no planting date."
        )
    if f["harvested_without_quantity"]:
        attention.append(
            f"{f['harvested_without_quantity']} culture(s) récoltée(s) sans quantité enregistrée." if fr
            else f"{f['harvested_without_quantity']} harvested crop(s) have no recorded quantity."
        )
    if f["empty_stock_items"]:
        attention.append(
            f"{f['empty_stock_items']} article(s) d'inventaire à quantité nulle : " + ", ".join(f["empty_stock_names"][:5]) + "." if fr
            else f"{f['empty_stock_items']} inventory item(s) at zero quantity: " + ", ".join(f["empty_stock_names"][:5]) + "."
        )
    if f["farms_without_crops"]:
        attention.append(
            f"{f['farms_without_crops']} exploitation(s) sans culture enregistrée." if fr
            else f"{f['farms_without_crops']} farm(s) have no crop records."
        )
    if f["new_enquiries"]:
        attention.append(
            f"{f['new_enquiries']} demande(s) d'acheteur en attente de réponse." if fr
            else f"{f['new_enquiries']} buyer enquir{'y is' if f['new_enquiries'] == 1 else 'ies are'} awaiting a response."
        )
    if not attention:
        attention.append("Aucun point d'attention détecté dans les données actuelles." if fr else "No attention points detected in the current records.")

    return {"summary": summary, "highlights": highlights, "attention": attention}


# ---------------------------------------------------------------------------
# Public API used by the routes
# ---------------------------------------------------------------------------
_provider_cache: AIProvider | None = None


def get_provider() -> AIProvider:
    global _provider_cache
    if _provider_cache is not None:
        return _provider_cache
    wanted = os.getenv("AI_PROVIDER", "mock").strip().lower()
    if wanted == "bedrock":
        try:
            _provider_cache = BedrockProvider()
        except Exception as exc:  # missing boto3, region, model id or credentials
            logger.warning("Bedrock provider unavailable (%s); using mock provider.", exc)
            _provider_cache = MockProvider()
    else:
        _provider_cache = MockProvider()
    return _provider_cache


def reset_provider_cache() -> None:
    global _provider_cache
    _provider_cache = None


def generate_investment_draft(plan: Dict[str, Any], calc: Dict[str, Any], lang: str) -> Dict[str, Any]:
    """Return AI content for a plan. Code-owned parts (missing info, disclaimer) are always added here."""
    lang = norm_lang(lang)
    provider = get_provider()
    used = provider.name
    try:
        body = provider.investment_draft(plan, calc, lang)
    except Exception as exc:
        logger.warning("AI provider %s failed (%s); falling back to mock draft.", provider.name, exc)
        body = MockProvider().investment_draft(plan, calc, lang)
        used = "mock-fallback"
    body["missing_information"] = missing_texts(calc["missing_information"], lang)
    body["disclaimer"] = DISCLAIMER[lang]
    body["provider"] = used
    body["language"] = lang
    return body


def generate_farm_summary(facts: Dict[str, Any], lang: str) -> Dict[str, Any]:
    lang = norm_lang(lang)
    provider = get_provider()
    used = provider.name
    try:
        body = provider.farm_summary(facts, lang)
    except Exception as exc:
        logger.warning("AI provider %s failed (%s); falling back to mock summary.", provider.name, exc)
        body = _farm_summary_from_facts(facts, lang)
        used = "mock-fallback"
    body["provider"] = used
    body["language"] = lang
    body["disclaimer"] = (
        "Résumé généré à partir de vos enregistrements ; vérifiez les données avant toute décision." if lang == "fr"
        else "Summary generated from your records; verify the data before making decisions."
    )
    return body
