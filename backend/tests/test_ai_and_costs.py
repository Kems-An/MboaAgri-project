"""Tests for the cost engine and the modular AI layer (mock, Bedrock parsing and fallbacks)."""
import json

import ai_service
import cost_engine


def _calc(**kw):
    inputs = {"crop": "beans", "region": "North", "land_size_ha": 1, "budget_xaf": 300_000, "irrigation": "yes", **kw}
    return inputs, cost_engine.calculate_plan(inputs)


def test_cost_engine_numbers():
    _, c = _calc()
    # beans 410,000 base; +40,000 irrigation; transport 30,000 -> 34,500 in remote region (North)
    assert c["subtotal_xaf"] == 410_000 + 40_000 + 4_500
    assert c["total_cost_xaf"] == round(c["subtotal_xaf"] * 1.1)
    assert c["budget_status"] == "shortfall" and c["budget_difference_xaf"] < 0
    assert c["affordable_land_ha"] < 1
    assert c["remote_region_adjustment"] is True
    assert sum(i["total"] for i in c["items"]) == c["subtotal_xaf"]


def test_missing_information_flags():
    inputs, c = _calc()
    assert {"land_tenure", "soil_tested", "has_buyer", "expected_price", "planting_month", "locality"} <= set(c["missing_information"])
    assert "irrigation" not in c["missing_information"]
    inputs2, c2 = _calc(land_tenure="owned", soil_tested="yes", has_buyer="no", expected_price_xaf_per_kg=800, planting_month=3, locality="Buea")
    assert c2["missing_information"] == []


def test_mock_ai_never_changes_figures():
    inputs, c = _calc(land_size_ha=2, budget_xaf=2_000_000)
    ai_service.reset_provider_cache()
    out = ai_service.generate_investment_draft(inputs, c, "en")
    assert ai_service.fmt_xaf(c["total_cost_xaf"], "en") in out["budget_explanation"]
    assert "guarantee" in out["disclaimer"].lower()
    fr = ai_service.generate_investment_draft(inputs, c, "fr")
    assert "haricots" in fr["overview"] and "garantie" in fr["disclaimer"].lower()


def test_bedrock_provider_parses_json_and_adds_code_owned_sections(monkeypatch):
    class FakeClient:
        def converse(self, **kw):
            body = {"overview": "OV", "budget_explanation": "BE", "risk_summary": [{"title": "T", "detail": "D"}], "procurement_checklist": ["Buy seed"]}
            return {"output": {"message": {"content": [{"text": "```json\n" + json.dumps(body) + "\n```"}]}}}

    p = ai_service.BedrockProvider.__new__(ai_service.BedrockProvider)
    p.client, p.model_id, p.max_tokens = FakeClient(), "test-model", 100
    monkeypatch.setattr(ai_service, "_provider_cache", p)
    inputs, c = _calc()
    out = ai_service.generate_investment_draft(inputs, c, "en")
    assert out["provider"] == "bedrock" and out["overview"] == "OV"
    assert out["missing_information"] and out["disclaimer"]  # always added by code


def test_provider_failure_falls_back_to_mock(monkeypatch):
    class Boom:
        name = "bedrock"
        def investment_draft(self, *a): raise RuntimeError("no credentials")
        def farm_summary(self, *a): raise RuntimeError("no credentials")

    monkeypatch.setattr(ai_service, "_provider_cache", Boom())
    inputs, c = _calc()
    out = ai_service.generate_investment_draft(inputs, c, "en")
    assert out["provider"] == "mock-fallback" and out["budget_explanation"]


def test_bedrock_selected_without_config_uses_mock(monkeypatch):
    monkeypatch.setenv("AI_PROVIDER", "bedrock")
    monkeypatch.delenv("BEDROCK_MODEL_ID", raising=False)
    ai_service.reset_provider_cache()
    assert ai_service.get_provider().name == "mock"
    ai_service.reset_provider_cache()
