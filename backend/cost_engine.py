"""
Deterministic, application-side cost calculations for MboaAgri investment plans.

IMPORTANT: every figure in an investment plan is computed HERE, by code.
Generative AI only explains these figures; it never produces or alters them.

The unit costs below are *indicative planning assumptions* in Central African
CFA francs (XAF) per hectare. They are NOT market prices, NOT quotes and NOT
guarantees. They must be validated against local supplier quotes before any
purchase decision. Administrators/developers can tune them in this file (or
override them with a JSON file referenced by COST_ASSUMPTIONS_FILE).
"""

import json
import os
from typing import Any, Dict, List, Optional

CURRENCY = "XAF"
CONTINGENCY_RATE = 0.10

SUPPORTED_CROPS = ("maize", "beans", "tomatoes")

REGIONS = (
    "Adamawa", "Centre", "East", "Far North", "Littoral",
    "North", "Northwest", "West", "South", "Southwest",
)

# Regions where transport / post-harvest handling is assumed to cost more.
REMOTE_REGIONS = ("Adamawa", "East", "Far North", "North")
REMOTE_TRANSPORT_MULTIPLIER = 1.15

# Category keys (also used as translation keys on the frontend and in AI text).
CATEGORIES = (
    "land_preparation",
    "seeds",
    "fertiliser",
    "crop_protection",
    "labour",
    "irrigation_water",
    "transport_post_harvest",
    "packaging_storage",
)

# Indicative cost per hectare (XAF). Irrigation for maize/beans is added only when
# the investor states irrigation is available ("yes").
_DEFAULT_ASSUMPTIONS: Dict[str, Dict[str, float]] = {
    "maize": {
        "land_preparation": 60_000,
        "seeds": 45_000,
        "fertiliser": 150_000,
        "crop_protection": 40_000,
        "labour": 140_000,
        "irrigation_water": 0,
        "transport_post_harvest": 50_000,
        "packaging_storage": 25_000,
    },
    "beans": {
        "land_preparation": 50_000,
        "seeds": 90_000,
        "fertiliser": 60_000,
        "crop_protection": 40_000,
        "labour": 120_000,
        "irrigation_water": 0,
        "transport_post_harvest": 30_000,
        "packaging_storage": 20_000,
    },
    "tomatoes": {
        "land_preparation": 100_000,
        "seeds": 250_000,
        "fertiliser": 450_000,
        "crop_protection": 400_000,
        "labour": 600_000,
        "irrigation_water": 150_000,
        "transport_post_harvest": 150_000,
        "packaging_storage": 100_000,
    },
}
_IRRIGATION_ADD_ON_IF_YES = {"maize": 40_000, "beans": 40_000, "tomatoes": 0}


def _load_assumptions() -> Dict[str, Dict[str, float]]:
    path = os.getenv("COST_ASSUMPTIONS_FILE")
    if path and os.path.isfile(path):
        try:
            with open(path, "r", encoding="utf-8") as fh:
                data = json.load(fh)
            merged = {c: dict(v) for c, v in _DEFAULT_ASSUMPTIONS.items()}
            for crop, items in data.items():
                if crop in merged and isinstance(items, dict):
                    for k, v in items.items():
                        if k in CATEGORIES and isinstance(v, (int, float)) and v >= 0:
                            merged[crop][k] = float(v)
            return merged
        except Exception:
            pass
    return _DEFAULT_ASSUMPTIONS


ASSUMPTIONS = _load_assumptions()

# Qualitative agronomic risk registry (keys only). The AI layer explains these;
# it is not asked to invent additional statistics.
RISK_REGISTRY: Dict[str, List[str]] = {
    "maize": ["rainfall_variability", "fall_armyworm", "input_price_volatility", "post_harvest_losses", "price_volatility"],
    "beans": ["rainfall_variability", "pests_diseases_beans", "seed_quality", "post_harvest_losses", "price_volatility"],
    "tomatoes": ["blight_wilt", "perishability", "price_volatility", "water_supply", "labour_intensity", "transport_access"],
}

PROCUREMENT_REGISTRY: Dict[str, List[str]] = {
    "maize": ["certified_seed", "npk_urea", "herbicide_pesticide", "labour_arrangement", "sacks_storage", "transport_arrangement"],
    "beans": ["certified_seed", "npk_urea", "herbicide_pesticide", "labour_arrangement", "sacks_storage", "transport_arrangement"],
    "tomatoes": ["certified_seed", "npk_urea", "herbicide_pesticide", "irrigation_equipment", "stakes_support", "crates_packaging", "labour_arrangement", "transport_arrangement"],
}


def _norm_choice(value: Optional[str]) -> str:
    v = (value or "unknown").strip().lower()
    return v if v in ("yes", "no", "unknown", "owned", "leased") else "unknown"


def compute_missing_information(inputs: Dict[str, Any]) -> List[str]:
    """Return keys for information the investor has not supplied yet."""
    missing: List[str] = []
    if not (inputs.get("locality") or "").strip():
        missing.append("locality")
    if _norm_choice(inputs.get("land_tenure")) == "unknown":
        missing.append("land_tenure")
    if _norm_choice(inputs.get("soil_tested")) == "unknown":
        missing.append("soil_tested")
    if _norm_choice(inputs.get("irrigation")) == "unknown":
        missing.append("irrigation")
    if _norm_choice(inputs.get("has_buyer")) == "unknown":
        missing.append("has_buyer")
    if not inputs.get("expected_price_xaf_per_kg"):
        missing.append("expected_price")
    if not inputs.get("planting_month"):
        missing.append("planting_month")
    return missing


def calculate_plan(inputs: Dict[str, Any]) -> Dict[str, Any]:
    """
    Compute the indicative cost figures for a plan.

    Required inputs: crop, region, land_size_ha, budget_xaf
    Optional: irrigation, expected_price_xaf_per_kg (investor-supplied)
    """
    crop = str(inputs["crop"]).lower()
    if crop not in ASSUMPTIONS:
        raise ValueError(f"Unsupported crop: {crop}")
    land = float(inputs["land_size_ha"])
    budget = float(inputs["budget_xaf"])
    region = inputs.get("region")
    irrigation = _norm_choice(inputs.get("irrigation"))

    per_ha = dict(ASSUMPTIONS[crop])
    if irrigation == "yes":
        per_ha["irrigation_water"] = per_ha.get("irrigation_water", 0) + _IRRIGATION_ADD_ON_IF_YES[crop]
    if region in REMOTE_REGIONS:
        per_ha["transport_post_harvest"] = round(per_ha["transport_post_harvest"] * REMOTE_TRANSPORT_MULTIPLIER)

    items = []
    subtotal = 0.0
    for key in CATEGORIES:
        unit = float(per_ha.get(key, 0))
        total = round(unit * land)
        subtotal += total
        items.append({"key": key, "per_ha": round(unit), "total": total})

    subtotal = round(subtotal)
    contingency = round(subtotal * CONTINGENCY_RATE)
    total_cost = subtotal + contingency
    cost_per_ha = round(total_cost / land) if land > 0 else 0

    for it in items:
        it["share_pct"] = round(100.0 * it["total"] / total_cost, 1) if total_cost else 0.0

    difference = round(budget - total_cost)
    coverage_pct = round(100.0 * budget / total_cost, 1) if total_cost else 0.0
    affordable_ha = round(budget / cost_per_ha, 2) if cost_per_ha else 0.0

    result: Dict[str, Any] = {
        "currency": CURRENCY,
        "indicative": True,
        "crop": crop,
        "region": region,
        "land_size_ha": land,
        "budget_xaf": round(budget),
        "irrigation": irrigation,
        "items": items,
        "subtotal_xaf": subtotal,
        "contingency_rate": CONTINGENCY_RATE,
        "contingency_xaf": contingency,
        "total_cost_xaf": total_cost,
        "cost_per_ha_xaf": cost_per_ha,
        "budget_difference_xaf": difference,      # >0 surplus, <0 shortfall
        "budget_status": "sufficient" if difference >= 0 else "shortfall",
        "budget_coverage_pct": coverage_pct,
        "affordable_land_ha": affordable_ha,
        "remote_region_adjustment": region in REMOTE_REGIONS,
        "break_even": None,
    }

    price = inputs.get("expected_price_xaf_per_kg")
    if price and float(price) > 0 and total_cost > 0:
        be_kg = total_cost / float(price)
        result["break_even"] = {
            "price_xaf_per_kg": round(float(price), 2),
            "price_source": "investor_supplied",
            "total_kg": round(be_kg),
            "kg_per_ha": round(be_kg / land) if land > 0 else 0,
        }

    result["risk_keys"] = RISK_REGISTRY[crop]
    result["procurement_keys"] = PROCUREMENT_REGISTRY[crop]
    result["missing_information"] = compute_missing_information(inputs)
    return result
