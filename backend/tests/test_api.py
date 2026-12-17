from datetime import date, timedelta

from conftest import H, register


# ----------------------------------------------------------- auth & roles ---
def test_health(client):
    r = client.get("/api/health")
    assert r.status_code == 200 and r.json()["status"] == "ok"


def test_register_all_public_roles_and_login(client):
    for role in ("INVESTOR", "FARMER", "COOPERATIVE", "BUYER"):
        tok, user = register(client, role, f"{role.lower()}.login@t-test.com")
        assert user["role"] == role
        r = client.post("/api/auth/login", json={"email": f"{role.lower()}.login@t-test.com", "password": "Passw0rd123"})
        assert r.status_code == 200
        assert r.json()["user"]["role"] == role
        me = client.get("/api/auth/me", headers=H(r.json()["access_token"]))
        assert me.status_code == 200 and me.json()["role"] == role
    coop = client.post("/api/auth/login", json={"email": "cooperative.login@t-test.com", "password": "Passw0rd123"}).json()["user"]
    assert coop["cooperative_code"].startswith("COOP-")


def test_cannot_self_register_as_admin(client):
    r = client.post("/api/auth/register", json={"full_name": "Evil", "email": "evil@t-test.com", "password": "Passw0rd123", "role": "ADMIN"})
    assert r.status_code == 422
    r = client.post("/api/auth/register", json={"full_name": "Evil", "email": "evil2@t-test.com", "password": "Passw0rd123", "role": "buyer", "status": "ACTIVE"})
    assert r.status_code == 422  # lowercase role is not accepted either
    # extra fields such as role escalation on profile update are ignored
    tok, _ = register(client, "BUYER", "esc@t-test.com")
    client.patch("/api/auth/me", json={"role": "ADMIN", "full_name": "Still Buyer"}, headers=H(tok))
    assert client.get("/api/auth/me", headers=H(tok)).json()["role"] == "BUYER"
    assert client.get("/api/admin/users", headers=H(tok)).status_code == 403


def test_bootstrap_admin_login_and_duplicate_email_and_weak_password(client):
    r = client.post("/api/auth/login", json={"email": "root@mboaagri-test.com", "password": "RootPass123"})
    assert r.status_code == 200 and r.json()["user"]["role"] == "ADMIN"
    assert client.post("/api/auth/register", json={"full_name": "Dup", "email": "root@mboaagri-test.com", "password": "Passw0rd123", "role": "BUYER"}).status_code == 409
    r = client.post("/api/auth/register", json={"full_name": "Weak", "email": "weak@t-test.com", "password": "password", "role": "BUYER"})
    assert r.status_code == 422 and r.json()["code"] == "weak_password"


def test_bad_login_and_throttle(client):
    register(client, "BUYER", "thr@t-test.com")
    for _ in range(10):
        assert client.post("/api/auth/login", json={"email": "thr@t-test.com", "password": "wrong"}).status_code == 401
    r = client.post("/api/auth/login", json={"email": "thr@t-test.com", "password": "Passw0rd123"})
    assert r.status_code == 429


def test_requires_auth(client):
    assert client.get("/api/farms").status_code == 401
    assert client.get("/api/farms", headers={"Authorization": "Bearer nonsense"}).status_code == 401


def test_role_permissions_matrix(client):
    inv, _ = register(client, "INVESTOR", "m.inv@t-test.com")
    far, _ = register(client, "FARMER", "m.far@t-test.com")
    buy, _ = register(client, "BUYER", "m.buy@t-test.com")
    coo, _ = register(client, "COOPERATIVE", "m.coo@t-test.com")
    assert client.get("/api/farms", headers=H(inv)).status_code == 403
    assert client.get("/api/farms", headers=H(buy)).status_code == 403
    assert client.get("/api/investment/plans", headers=H(far)).status_code == 403
    assert client.get("/api/investment/plans", headers=H(buy)).status_code == 403
    assert client.get("/api/marketplace/listings", headers=H(far)).status_code == 403
    assert client.get("/api/marketplace/listings", headers=H(inv)).status_code == 403
    assert client.get("/api/farms", headers=H(coo)).status_code == 200
    assert client.get("/api/farms", headers=H(far)).status_code == 200
    assert client.get("/api/cooperative/members", headers=H(far)).status_code == 403
    assert client.get("/api/admin/stats", headers=H(coo)).status_code == 403
    for t in (inv, far, buy, coo):
        assert client.get("/api/admin/users", headers=H(t)).status_code == 403


# ------------------------------------------------------------- investment ---
PLAN = {"crop": "maize", "region": "West", "land_size_ha": 2, "budget_xaf": 2_000_000, "language": "en"}


def test_investment_calc_is_code_computed(client):
    tok, _ = register(client, "INVESTOR", "calc@t-test.com")
    r = client.post("/api/investment/draft", json=PLAN, headers=H(tok))
    assert r.status_code == 200
    calc = r.json()["calculation"]
    # maize reference: 510,000 / ha -> subtotal 1,020,000 + 10% contingency
    assert calc["subtotal_xaf"] == 1_020_000
    assert calc["contingency_xaf"] == 102_000
    assert calc["total_cost_xaf"] == 1_122_000
    assert calc["budget_status"] == "sufficient"
    assert calc["budget_difference_xaf"] == 878_000
    ai = r.json()["ai_content"]
    assert ai["budget_explanation"] and ai["risk_summary"] and ai["procurement_checklist"] and ai["missing_information"]
    assert "guarantee" in ai["disclaimer"].lower()
    assert ai["provider"] == "mock"


def test_investment_shortfall_and_french(client):
    tok, _ = register(client, "INVESTOR", "calcfr@t-test.com")
    body = {**PLAN, "crop": "tomatoes", "budget_xaf": 1_000_000, "language": "fr", "expected_price_xaf_per_kg": 300}
    r = client.post("/api/investment/draft", json=body, headers=H(tok)).json()
    assert r["calculation"]["budget_status"] == "shortfall"
    assert r["calculation"]["break_even"]["price_source"] == "investor_supplied"
    assert "tomates" in r["ai_content"]["overview"]
    assert r["ai_content"]["language"] == "fr"
    assert "expected_price" not in [m["key"] for m in r["ai_content"]["missing_information"]]


def test_plan_crud_and_privacy(client):
    a, _ = register(client, "INVESTOR", "plana@t-test.com")
    b, _ = register(client, "INVESTOR", "planb@t-test.com")
    r = client.post("/api/investment/plans", json=PLAN, headers=H(a))
    assert r.status_code == 201
    pid = r.json()["id"]
    assert client.get("/api/investment/plans", headers=H(a)).json()[0]["id"] == pid
    assert client.get(f"/api/investment/plans/{pid}", headers=H(b)).status_code == 404
    assert client.put(f"/api/investment/plans/{pid}", json=PLAN, headers=H(b)).status_code == 404
    assert client.delete(f"/api/investment/plans/{pid}", headers=H(b)).status_code == 404
    upd = client.put(f"/api/investment/plans/{pid}", json={**PLAN, "land_size_ha": 4, "title": "Big maize"}, headers=H(a))
    assert upd.status_code == 200 and upd.json()["calculation"]["total_cost_xaf"] == 2_244_000
    assert upd.json()["title"] == "Big maize"
    regen = client.post(f"/api/investment/plans/{pid}/generate", json={"language": "fr"}, headers=H(a))
    assert regen.status_code == 200 and regen.json()["ai_content"]["language"] == "fr"
    assert client.delete(f"/api/investment/plans/{pid}", headers=H(a)).status_code == 204


def test_investment_validation(client):
    tok, _ = register(client, "INVESTOR", "val@t-test.com")
    for bad in ({**PLAN, "crop": "cassava"}, {**PLAN, "land_size_ha": 0}, {**PLAN, "budget_xaf": -5}, {**PLAN, "region": "Atlantis"}):
        r = client.post("/api/investment/plans", json=bad, headers=H(tok))
        assert r.status_code == 422 and r.json()["code"] == "validation_error"


# ----------------------------------------------------- farms / crops etc. ---
def make_farm(client, tok, name="Farm A", region="West"):
    r = client.post("/api/farms", json={"name": name, "region": region, "size_hectares": 3, "locality": "Dschang"}, headers=H(tok))
    assert r.status_code == 201, r.text
    return r.json()


def test_farm_activity_inventory_flow(client):
    tok, _ = register(client, "FARMER", "flow@t-test.com")
    farm = make_farm(client, tok)
    crop = client.post("/api/crops", json={"farm_id": farm["id"], "crop": "Maize", "area_hectares": 1.5, "planting_date": str(date.today()), "status": "GROWING"}, headers=H(tok))
    assert crop.status_code == 201 and crop.json()["crop"] == "maize"
    cid = crop.json()["id"]
    bad = client.post("/api/crops", json={"farm_id": farm["id"], "crop": "maize", "area_hectares": 1, "planting_date": "2026-05-01", "expected_harvest_date": "2026-04-01"}, headers=H(tok))
    assert bad.status_code == 422 and bad.json()["code"] == "harvest_before_planting"
    for t in ("LAND_PREPARATION", "PLANTING", "WEEDING"):
        r = client.post("/api/activities", json={"farm_id": farm["id"], "crop_id": cid, "activity_type": t, "activity_date": str(date.today() - timedelta(days=3)), "status": "PLANNED"}, headers=H(tok))
        assert r.status_code == 201
    h = client.post("/api/activities", json={"farm_id": farm["id"], "crop_id": cid, "activity_type": "HARVESTING", "activity_date": str(date.today()), "status": "DONE", "quantity_kg": 1200}, headers=H(tok))
    assert h.status_code == 201
    crops = client.get("/api/crops", headers=H(tok)).json()
    assert crops[0]["status"] == "HARVESTED" and crops[0]["harvest_quantity_kg"] == 1200
    inv = client.post("/api/inventory", json={"farm_id": farm["id"], "item_type": "INPUT", "name": "Urea", "quantity": 0, "unit": "kg"}, headers=H(tok))
    assert inv.status_code == 201
    upd = client.put(f"/api/inventory/{inv.json()['id']}", json={"farm_id": farm["id"], "item_type": "INPUT", "name": "Urea", "quantity": 50, "unit": "kg"}, headers=H(tok))
    assert upd.json()["quantity"] == 50
    summary = client.get("/api/dashboard/summary", headers=H(tok)).json()
    assert summary["farms"] == 1 and summary["crops"] == 1 and summary["overdue_activities"] == 3
    ai = client.post("/api/ai/farm-summary", json={"language": "en"}, headers=H(tok)).json()
    assert "1 farm" in ai["summary"] and any("past due" in a for a in ai["attention"])
    ai_fr = client.post("/api/ai/farm-summary", json={"language": "fr"}, headers=H(tok)).json()
    assert "exploitation" in ai_fr["summary"]
    assert client.delete(f"/api/crops/{cid}", headers=H(tok)).status_code == 204


def test_private_records_between_farmers(client):
    a, _ = register(client, "FARMER", "priv.a@t-test.com")
    b, _ = register(client, "FARMER", "priv.b@t-test.com")
    fa = make_farm(client, a, "A farm")
    crop = client.post("/api/crops", json={"farm_id": fa["id"], "crop": "beans", "area_hectares": 1}, headers=H(a)).json()
    assert client.get("/api/farms", headers=H(b)).json() == []
    assert client.put(f"/api/farms/{fa['id']}", json={"name": "Hacked", "region": "West", "size_hectares": 1}, headers=H(b)).status_code == 404
    assert client.delete(f"/api/farms/{fa['id']}", headers=H(b)).status_code == 404
    assert client.post("/api/crops", json={"farm_id": fa["id"], "crop": "beans", "area_hectares": 1}, headers=H(b)).status_code == 404
    assert client.delete(f"/api/crops/{crop['id']}", headers=H(b)).status_code == 404
    assert client.get("/api/crops", headers=H(b)).json() == []
    assert client.post("/api/inventory", json={"farm_id": fa["id"], "item_type": "INPUT", "name": "Seed", "quantity": 1, "unit": "kg"}, headers=H(b)).status_code == 404
    assert client.post("/api/listings", json={"farm_id": fa["id"], "crop": "beans", "title": "Steal", "quantity_kg": 10, "asking_price_xaf_per_kg": 100}, headers=H(b)).status_code == 404
    assert client.post("/api/ai/farm-summary", json={"farm_id": fa["id"]}, headers=H(b)).status_code == 404


def test_cooperative_authorised_access(client):
    farmer, fu = register(client, "FARMER", "co.far@t-test.com")
    other, _ = register(client, "FARMER", "co.other@t-test.com")
    coop, cu = register(client, "COOPERATIVE", "co.coop@t-test.com")
    f = make_farm(client, farmer, "Member farm")
    fo = make_farm(client, other, "Non member farm")
    assert client.get("/api/farms", headers=H(coop)).json() == []  # not authorised yet
    assert client.post("/api/farmer/cooperatives/join", json={"code": "COOP-NOPE00"}, headers=H(farmer)).status_code == 404
    j = client.post("/api/farmer/cooperatives/join", json={"code": cu["cooperative_code"].lower()}, headers=H(farmer))
    assert j.status_code == 201
    assert client.post("/api/farmer/cooperatives/join", json={"code": cu["cooperative_code"]}, headers=H(farmer)).status_code == 409
    seen = [x["id"] for x in client.get("/api/farms", headers=H(coop)).json()]
    assert f["id"] in seen and fo["id"] not in seen
    # coop manages member records
    assert client.post("/api/crops", json={"farm_id": f["id"], "crop": "maize", "area_hectares": 1}, headers=H(coop)).status_code == 201
    assert client.post("/api/crops", json={"farm_id": fo["id"], "crop": "maize", "area_hectares": 1}, headers=H(coop)).status_code == 404
    assert client.get("/api/cooperative/members", headers=H(coop)).json()[0]["farmer_name"]
    # farmer sees the coop-created crop; revoke removes coop access
    assert len(client.get("/api/crops", headers=H(farmer)).json()) == 1
    mid = client.get("/api/farmer/cooperatives", headers=H(farmer)).json()[0]["id"]
    assert client.delete(f"/api/farmer/cooperatives/{mid}", headers=H(farmer)).status_code == 204
    assert client.get("/api/farms", headers=H(coop)).json() == []
    assert client.post("/api/crops", json={"farm_id": f["id"], "crop": "maize", "area_hectares": 1}, headers=H(coop)).status_code == 404


# ------------------------------------------------- marketplace & enquiries --
def test_marketplace_and_enquiries(client):
    seller, _ = register(client, "FARMER", "mk.seller@t-test.com", region="West")
    buyer, _ = register(client, "BUYER", "mk.buyer@t-test.com")
    buyer2, _ = register(client, "BUYER", "mk.buyer2@t-test.com")
    farm = make_farm(client, seller, "Market farm", "West")
    mk = lambda **kw: client.post("/api/listings", json={"farm_id": farm["id"], "crop": "tomatoes", "title": "Fresh tomatoes", "quantity_kg": 500, "asking_price_xaf_per_kg": 400, **kw}, headers=H(seller))
    l1 = mk().json()
    l_draft = mk(status="DRAFT", title="Hidden draft").json()
    l_beans = mk(crop="beans", title="Beans lot", asking_price_xaf_per_kg=900).json()
    listed = client.get("/api/marketplace/listings", headers=H(buyer)).json()
    ids = [x["id"] for x in listed]
    assert l1["id"] in ids and l_draft["id"] not in ids
    assert listed[0]["seller_name"] and "owner_id" not in listed[0]
    assert [x["id"] for x in client.get("/api/marketplace/listings?crop=beans", headers=H(buyer)).json()] == [l_beans["id"]]
    assert l_beans["id"] not in [x["id"] for x in client.get("/api/marketplace/listings?max_price=500", headers=H(buyer)).json()]
    assert [x["id"] for x in client.get("/api/marketplace/listings?q=lot&region=West", headers=H(buyer)).json()] == [l_beans["id"]]
    assert client.get("/api/marketplace/listings?region=North", headers=H(buyer)).json() == []
    assert client.get(f"/api/marketplace/listings/{l_draft['id']}", headers=H(buyer)).status_code == 404
    assert client.get(f"/api/marketplace/listings/{l1['id']}", headers=H(buyer)).status_code == 200

    assert client.post(f"/api/marketplace/listings/{l1['id']}/enquiries", json={"quantity_kg": 9999}, headers=H(buyer)).status_code == 422
    assert client.post(f"/api/marketplace/listings/{l1['id']}/enquiries", json={"quantity_kg": 100}, headers=H(seller)).status_code == 403
    e = client.post(f"/api/marketplace/listings/{l1['id']}/enquiries", json={"quantity_kg": 100, "message": "Delivery to Douala?"}, headers=H(buyer))
    assert e.status_code == 201
    eid = e.json()["id"]
    assert [x["id"] for x in client.get("/api/enquiries/mine", headers=H(buyer)).json()] == [eid]
    assert client.get("/api/enquiries/mine", headers=H(buyer2)).json() == []
    rec = client.get("/api/enquiries/received", headers=H(seller)).json()
    assert rec[0]["buyer_name"] and rec[0]["status"] == "NEW"
    other, _ = register(client, "FARMER", "mk.other@t-test.com")
    assert client.get("/api/enquiries/received", headers=H(other)).json() == []
    assert client.patch(f"/api/enquiries/{eid}", json={"seller_response": "No"}, headers=H(other)).status_code == 404
    r = client.patch(f"/api/enquiries/{eid}", json={"seller_response": "Yes, we deliver."}, headers=H(seller))
    assert r.json()["status"] == "RESPONDED"
    assert client.get("/api/enquiries/mine", headers=H(buyer)).json()[0]["seller_response"] == "Yes, we deliver."
    assert client.post(f"/api/enquiries/{eid}/close", headers=H(buyer2)).status_code == 404
    assert client.post(f"/api/enquiries/{eid}/close", headers=H(buyer)).json()["status"] == "CLOSED"
    # listing edit / delete only by owner
    assert client.put(f"/api/listings/{l1['id']}", json={"farm_id": farm["id"], "crop": "tomatoes", "title": "x y z", "quantity_kg": 1, "asking_price_xaf_per_kg": 1}, headers=H(other)).status_code == 404
    assert client.get("/api/listings/mine", headers=H(seller)).json()[0]["enquiry_count"] is not None


# -------------------------------------------------------------------- admin -
def test_admin_controls(client):
    adm = client.post("/api/auth/login", json={"email": "root@mboaagri-test.com", "password": "RootPass123"}).json()
    atok, aadmin = adm["access_token"], adm["user"]
    ftok, fuser = register(client, "FARMER", "adm.farmer@t-test.com")
    farm = make_farm(client, ftok, "Adm farm")
    listing = client.post("/api/listings", json={"farm_id": farm["id"], "crop": "maize", "title": "Maize lot", "quantity_kg": 100, "asking_price_xaf_per_kg": 200}, headers=H(ftok)).json()
    stats = client.get("/api/admin/stats", headers=H(atok)).json()
    assert stats["users"] >= 2 and stats["users_by_role"]["ADMIN"] >= 1
    users = client.get("/api/admin/users?q=adm.farmer", headers=H(atok)).json()
    assert len(users) == 1
    # role change
    r = client.patch(f"/api/admin/users/{fuser['id']}", json={"role": "COOPERATIVE"}, headers=H(atok))
    assert r.status_code == 200 and r.json()["cooperative_code"].startswith("COOP-")
    client.patch(f"/api/admin/users/{fuser['id']}", json={"role": "FARMER"}, headers=H(atok))
    # cannot change self / last admin
    assert client.patch(f"/api/admin/users/{aadmin['id']}", json={"status": "SUSPENDED"}, headers=H(atok)).status_code == 400
    # suspend -> token and login stop working
    assert client.patch(f"/api/admin/users/{fuser['id']}", json={"status": "SUSPENDED"}, headers=H(atok)).status_code == 200
    assert client.get("/api/farms", headers=H(ftok)).status_code == 403
    assert client.post("/api/auth/login", json={"email": "adm.farmer@t-test.com", "password": "Passw0rd123"}).status_code == 403
    client.patch(f"/api/admin/users/{fuser['id']}", json={"status": "ACTIVE"}, headers=H(atok))
    assert client.get("/api/farms", headers=H(ftok)).status_code == 200
    # records
    for kind in ("farms", "listings", "enquiries", "plans"):
        assert client.get(f"/api/admin/records/{kind}", headers=H(atok)).status_code == 200
    assert client.get("/api/admin/records/secrets", headers=H(atok)).status_code == 404
    # moderation: suspended listing disappears and cannot be edited by seller
    assert client.patch(f"/api/admin/listings/{listing['id']}", json={"status": "SUSPENDED"}, headers=H(atok)).json()["status"] == "SUSPENDED"
    btok, _ = register(client, "BUYER", "adm.buyer@t-test.com")
    assert listing["id"] not in [x["id"] for x in client.get("/api/marketplace/listings", headers=H(btok)).json()]
    body = {"farm_id": farm["id"], "crop": "maize", "title": "Maize lot", "quantity_kg": 100, "asking_price_xaf_per_kg": 200}
    assert client.put(f"/api/listings/{listing['id']}", json=body, headers=H(ftok)).status_code == 403
    assert client.delete(f"/api/admin/records/listings/{listing['id']}", headers=H(atok)).status_code == 204
    # admin can create another admin; created admin can log in
    c = client.post("/api/admin/users", json={"full_name": "Second Admin", "email": "admin2@t-test.com", "password": "Passw0rd123", "role": "ADMIN"}, headers=H(atok))
    assert c.status_code == 201 and c.json()["role"] == "ADMIN"
    assert client.post("/api/auth/login", json={"email": "admin2@t-test.com", "password": "Passw0rd123"}).status_code == 200


def test_change_password_and_profile(client):
    tok, _ = register(client, "BUYER", "pw@t-test.com")
    assert client.post("/api/auth/change-password", json={"current_password": "bad", "new_password": "NewPass123"}, headers=H(tok)).status_code == 400
    assert client.post("/api/auth/change-password", json={"current_password": "Passw0rd123", "new_password": "NewPass123"}, headers=H(tok)).status_code == 200
    assert client.post("/api/auth/login", json={"email": "pw@t-test.com", "password": "NewPass123"}).status_code == 200
    r = client.patch("/api/auth/me", json={"preferred_language": "fr", "region": "Littoral"}, headers=H(tok))
    assert r.json()["preferred_language"] == "fr" and r.json()["region"] == "Littoral"
    assert client.patch("/api/auth/me", json={"region": "Mars"}, headers=H(tok)).status_code == 422
