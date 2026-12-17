"""
MboaAgri API — Generative AI-powered agricultural investment, farm management
and marketplace platform for Cameroon.

Run locally:  uvicorn main:app --reload --port 8000   (from the backend/ folder)
Docs:         http://localhost:8000/docs
"""

import logging
import os
import secrets
from datetime import date, datetime, timezone
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv

load_dotenv()

from fastapi import Depends, FastAPI, Query, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import func, or_
from sqlalchemy.orm import Session
from starlette.exceptions import HTTPException as StarletteHTTPException

import ai_service
import cost_engine
from auth import (
    ApiError, check_login_throttle, clear_login_failures, create_access_token, get_current_user,
    get_password_hash, password_is_strong, record_failed_login, require_roles, verify_password,
)
from database import Base, SessionLocal, engine, get_db
from models import (
    AccountStatus, CooperativeMembership, CropRecord, Enquiry, Farm, FarmActivity, InventoryItem,
    InvestmentPlan, ListingStatus, MembershipStatus, ProduceListing, User, UserRole, utcnow,
)
from schemas import (
    ActivityIn, ActivityOut, AdminListingStatus, AdminUserCreate, AdminUserUpdate, CropIn, CropOut,
    EnquiryCreate, EnquiryOut, EnquiryUpdate, FarmIn, FarmOut, FarmSummaryRequest, InventoryIn,
    InventoryOut, JoinCooperative, ListingIn, ListingOut, LoginRequest, PasswordChange, PlanGenerate,
    PlanIn, PlanOut, ProfileUpdate, RegisterRequest, TokenResponse, UserOut,
)

logger = logging.getLogger("mboaagri")

# ------------------------------------------------------------------ Sentry ---
_sentry_dsn = os.getenv("SENTRY_DSN", "")
if _sentry_dsn:
    try:
        import sentry_sdk

        sentry_sdk.init(
            dsn=_sentry_dsn,
            environment=os.getenv("APP_ENV", "production"),
            traces_sample_rate=float(os.getenv("SENTRY_TRACES_SAMPLE_RATE", "0.1")),
            send_default_pii=False,
        )
    except Exception as exc:  # pragma: no cover
        logger.warning("Sentry init failed: %s", exc)

# --------------------------------------------------------------------- App ---
app = FastAPI(
    title="MboaAgri API",
    description="Agricultural investment planning, farm & cooperative management and produce marketplace for Cameroon.",
    version="1.0.0",
)

_origins = {"http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:5173", "http://127.0.0.1:5173"}
for o in os.getenv("ALLOWED_ORIGINS", "").split(","):
    o = o.strip().rstrip("/")
    if o and "YOUR-" not in o:
        _origins.add(o)

app.add_middleware(
    CORSMiddleware,
    allow_origins=sorted(_origins),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    return response


@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    code = getattr(exc, "code", None) or {404: "not_found", 401: "not_authenticated", 403: "forbidden"}.get(exc.status_code, "error")
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail, "code": code}, headers=getattr(exc, "headers", None))


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    errors = []
    for e in exc.errors():
        loc = [str(p) for p in e.get("loc", []) if p not in ("body", "query", "path")]
        errors.append({"field": ".".join(loc), "message": e.get("msg", "Invalid value")})
    return JSONResponse(status_code=422, content={"detail": "Validation failed", "code": "validation_error", "errors": errors})


@app.on_event("startup")
def on_startup() -> None:
    Base.metadata.create_all(bind=engine)
    bootstrap_admin_from_env()


def bootstrap_admin_from_env() -> None:
    """Create the first administrator from ADMIN_EMAIL / ADMIN_PASSWORD (server-side configuration only)."""
    email = (os.getenv("ADMIN_EMAIL") or "").strip().lower()
    password = os.getenv("ADMIN_PASSWORD") or ""
    if not email or not password:
        return
    if not password_is_strong(password):
        logger.error("ADMIN_PASSWORD is too weak (min 8 chars with letters and digits); admin not created.")
        return
    db = SessionLocal()
    try:
        if db.query(User).filter(User.email == email).first():
            return
        db.add(User(
            full_name=os.getenv("ADMIN_NAME", "MboaAgri Administrator"), email=email,
            hashed_password=get_password_hash(password), role=UserRole.ADMIN.value,
            status=AccountStatus.ACTIVE.value, preferred_language="en",
        ))
        db.commit()
        logger.info("Bootstrap administrator created: %s", email)
    finally:
        db.close()


# ----------------------------------------------------------------- helpers ---
PRODUCER = require_roles(UserRole.FARMER.value, UserRole.COOPERATIVE.value)
INVESTOR = require_roles(UserRole.INVESTOR.value)
BUYER = require_roles(UserRole.BUYER.value)
ADMIN = require_roles(UserRole.ADMIN.value)

_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def new_cooperative_code(db: Session) -> str:
    while True:
        code = "COOP-" + "".join(secrets.choice(_CODE_ALPHABET) for _ in range(6))
        if not db.query(User).filter(User.cooperative_code == code).first():
            return code


def seller_label(owner: User) -> str:
    return owner.organisation or owner.full_name


def scoped_farms(db: Session, user: User):
    """Farms a producer may manage: own farms, plus (cooperatives) farms of members who authorised them."""
    q = db.query(Farm)
    if user.role == UserRole.FARMER.value:
        return q.filter(Farm.owner_id == user.id)
    if user.role == UserRole.COOPERATIVE.value:
        member_ids = db.query(CooperativeMembership.farmer_id).filter(
            CooperativeMembership.cooperative_id == user.id,
            CooperativeMembership.status == MembershipStatus.ACTIVE.value,
        )
        return q.filter(or_(Farm.owner_id == user.id, Farm.owner_id.in_(member_ids)))
    return q.filter(Farm.id == -1)


def get_farm_or_404(db: Session, user: User, farm_id: int) -> Farm:
    farm = scoped_farms(db, user).filter(Farm.id == farm_id).first()
    if not farm:  # same answer whether it exists or not: never reveal other users' records
        raise ApiError(404, "not_found", "Farm not found.")
    return farm


def scoped_farm_ids(db: Session, user: User):
    return scoped_farms(db, user).with_entities(Farm.id)


def farm_dict(f: Farm) -> Dict[str, Any]:
    d = FarmOut.model_validate(f).model_dump()
    d["owner_name"] = seller_label(f.owner) if f.owner else None
    return d


def crop_dict(c: CropRecord) -> Dict[str, Any]:
    d = CropOut.model_validate(c).model_dump()
    d["farm_name"] = c.farm.name if c.farm else None
    return d


def activity_dict(a: FarmActivity) -> Dict[str, Any]:
    d = ActivityOut.model_validate(a).model_dump()
    d["farm_name"] = a.farm.name if a.farm else None
    d["crop_name"] = a.crop_record.crop if a.crop_record else None
    return d


def inventory_dict(i: InventoryItem) -> Dict[str, Any]:
    d = InventoryOut.model_validate(i).model_dump()
    d["farm_name"] = i.farm.name if i.farm else None
    return d


def listing_dict(l: ProduceListing, with_counts: bool = False) -> Dict[str, Any]:
    d = ListingOut.model_validate(l).model_dump()
    d["farm_name"] = l.farm.name
    d["seller_name"] = seller_label(l.farm.owner)
    d["region"] = l.farm.region
    d["locality"] = l.farm.locality
    if with_counts:
        d["enquiry_count"] = len(l.enquiries)
    return d


def enquiry_dict(e: Enquiry) -> Dict[str, Any]:
    d = EnquiryOut.model_validate(e).model_dump()
    l = e.listing
    d["listing_title"] = l.title
    d["crop"] = l.crop
    d["farm_name"] = l.farm.name
    d["seller_name"] = seller_label(l.farm.owner)
    d["buyer_name"] = e.buyer.full_name if e.buyer else None
    return d


def plan_inputs(p: PlanIn) -> Dict[str, Any]:
    return p.model_dump(exclude={"title", "notes", "language"})


def default_plan_title(p: PlanIn) -> str:
    names = {"maize": ("Maize", "Maïs"), "beans": ("Beans", "Haricots"), "tomatoes": ("Tomatoes", "Tomates")}
    n = names[p.crop][1 if p.language == "fr" else 0]
    return f"{n} – {p.land_size_ha:g} ha – {p.region}"


def build_plan_content(data: PlanIn, language: str) -> Dict[str, Any]:
    inputs = plan_inputs(data)
    calc = cost_engine.calculate_plan(inputs)
    draft = ai_service.generate_investment_draft(inputs, calc, language)
    return {"calc": calc, "ai": draft}


def own_plan_or_404(db: Session, user: User, plan_id: int) -> InvestmentPlan:
    plan = db.query(InvestmentPlan).filter(InvestmentPlan.id == plan_id, InvestmentPlan.investor_id == user.id).first()
    if not plan:
        raise ApiError(404, "not_found", "Investment plan not found.")
    return plan


# ------------------------------------------------------------------ health ---
@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "service": "MboaAgri API",
        "database": "postgresql" if engine.url.get_backend_name().startswith("postgres") else engine.url.get_backend_name(),
        "ai_provider": ai_service.get_provider().name,
        "time": datetime.now(timezone.utc).isoformat(),
    }


# -------------------------------------------------------------------- auth ---
@app.post("/api/auth/register", response_model=TokenResponse, status_code=201)
def register(body: RegisterRequest, db: Session = Depends(get_db)):
    if not password_is_strong(body.password):
        raise ApiError(422, "weak_password", "Password must be at least 8 characters and include letters and digits.")
    email = body.email.lower()
    if db.query(User).filter(User.email == email).first():
        raise ApiError(409, "email_taken", "An account with this email already exists.")
    user = User(
        full_name=body.full_name, email=email, phone=body.phone, hashed_password=get_password_hash(body.password),
        role=body.role, status=AccountStatus.ACTIVE.value, region=body.region, organisation=body.organisation,
        preferred_language=body.preferred_language,
    )
    if user.role == UserRole.COOPERATIVE.value:
        user.cooperative_code = new_cooperative_code(db)
    db.add(user)
    db.commit()
    db.refresh(user)
    return TokenResponse(access_token=create_access_token({"sub": str(user.id)}), user=UserOut.model_validate(user))


@app.post("/api/auth/login", response_model=TokenResponse)
def login(body: LoginRequest, request: Request, db: Session = Depends(get_db)):
    email = body.email.lower()
    check_login_throttle(request, email)
    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(body.password, user.hashed_password):
        record_failed_login(request, email)
        raise ApiError(401, "invalid_credentials", "Incorrect email or password.")
    if user.status != AccountStatus.ACTIVE.value:
        raise ApiError(403, "account_suspended", "This account is suspended. Please contact an administrator.")
    clear_login_failures(request, email)
    user.last_login_at = utcnow()
    db.commit()
    db.refresh(user)
    return TokenResponse(access_token=create_access_token({"sub": str(user.id)}), user=UserOut.model_validate(user))


@app.get("/api/auth/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user


@app.patch("/api/auth/me", response_model=UserOut)
def update_me(body: ProfileUpdate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(user, field, value)
    db.commit()
    db.refresh(user)
    return user


@app.post("/api/auth/change-password")
def change_password(body: PasswordChange, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not verify_password(body.current_password, user.hashed_password):
        raise ApiError(400, "wrong_password", "Current password is incorrect.")
    if not password_is_strong(body.new_password):
        raise ApiError(422, "weak_password", "Password must be at least 8 characters and include letters and digits.")
    user.hashed_password = get_password_hash(body.new_password)
    db.commit()
    return {"ok": True}


# ------------------------------------------------------------- dashboards ----
@app.get("/api/dashboard/summary")
def dashboard_summary(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    role = user.role
    if role in (UserRole.FARMER.value, UserRole.COOPERATIVE.value):
        fids = scoped_farm_ids(db, user)
        today = date.today()
        out = {
            "role": role,
            "farms": db.query(Farm).filter(Farm.id.in_(fids)).count(),
            "hectares": round(db.query(func.coalesce(func.sum(Farm.size_hectares), 0)).filter(Farm.id.in_(fids)).scalar() or 0, 2),
            "crops": db.query(CropRecord).filter(CropRecord.farm_id.in_(fids)).count(),
            "growing_crops": db.query(CropRecord).filter(CropRecord.farm_id.in_(fids), CropRecord.status == "GROWING").count(),
            "planned_activities": db.query(FarmActivity).filter(FarmActivity.farm_id.in_(fids), FarmActivity.status == "PLANNED").count(),
            "overdue_activities": db.query(FarmActivity).filter(FarmActivity.farm_id.in_(fids), FarmActivity.status == "PLANNED", FarmActivity.activity_date < today).count(),
            "inventory_items": db.query(InventoryItem).filter(InventoryItem.farm_id.in_(fids)).count(),
            "active_listings": db.query(ProduceListing).filter(ProduceListing.farm_id.in_(fids), ProduceListing.status == "ACTIVE").count(),
            "new_enquiries": db.query(Enquiry).join(ProduceListing).filter(ProduceListing.farm_id.in_(fids), Enquiry.status == "NEW").count(),
        }
        if role == UserRole.COOPERATIVE.value:
            out["members"] = db.query(CooperativeMembership).filter(
                CooperativeMembership.cooperative_id == user.id, CooperativeMembership.status == "ACTIVE").count()
        return out
    if role == UserRole.INVESTOR.value:
        plans = db.query(InvestmentPlan).filter(InvestmentPlan.investor_id == user.id).all()
        return {
            "role": role,
            "plans": len(plans),
            "total_budget_xaf": round(sum(p.budget_xaf for p in plans)),
            "total_hectares": round(sum(p.land_size_ha for p in plans), 2),
            "by_crop": {c: sum(1 for p in plans if p.crop == c) for c in cost_engine.SUPPORTED_CROPS},
        }
    if role == UserRole.BUYER.value:
        mine = db.query(Enquiry).filter(Enquiry.buyer_id == user.id)
        return {
            "role": role,
            "active_listings": db.query(ProduceListing).filter(ProduceListing.status == "ACTIVE").count(),
            "enquiries": mine.count(),
            "open_enquiries": mine.filter(Enquiry.status != "CLOSED").count(),
            "responded_enquiries": mine.filter(Enquiry.status == "RESPONDED").count(),
        }
    return admin_stats(user, db)  # ADMIN


# ------------------------------------------------------------------ farms ----
@app.get("/api/farms", response_model=List[FarmOut])
def list_farms(user: User = Depends(PRODUCER), db: Session = Depends(get_db)):
    return [farm_dict(f) for f in scoped_farms(db, user).order_by(Farm.created_at.desc(), Farm.id.desc()).all()]


@app.post("/api/farms", response_model=FarmOut, status_code=201)
def create_farm(body: FarmIn, user: User = Depends(PRODUCER), db: Session = Depends(get_db)):
    farm = Farm(owner_id=user.id, **body.model_dump())
    db.add(farm)
    db.commit()
    db.refresh(farm)
    return farm_dict(farm)


@app.put("/api/farms/{farm_id}", response_model=FarmOut)
def update_farm(farm_id: int, body: FarmIn, user: User = Depends(PRODUCER), db: Session = Depends(get_db)):
    farm = get_farm_or_404(db, user, farm_id)
    for k, v in body.model_dump().items():
        setattr(farm, k, v)
    db.commit()
    db.refresh(farm)
    return farm_dict(farm)


@app.delete("/api/farms/{farm_id}", status_code=204)
def delete_farm(farm_id: int, user: User = Depends(PRODUCER), db: Session = Depends(get_db)):
    farm = get_farm_or_404(db, user, farm_id)
    db.delete(farm)
    db.commit()


# ------------------------------------------------------------------ crops ----
@app.get("/api/crops", response_model=List[CropOut])
def list_crops(farm_id: Optional[int] = None, user: User = Depends(PRODUCER), db: Session = Depends(get_db)):
    q = db.query(CropRecord).filter(CropRecord.farm_id.in_(scoped_farm_ids(db, user)))
    if farm_id:
        q = q.filter(CropRecord.farm_id == farm_id)
    return [crop_dict(c) for c in q.order_by(CropRecord.id.desc()).all()]


def _validate_crop_dates(body: CropIn) -> None:
    if body.planting_date and body.expected_harvest_date and body.expected_harvest_date < body.planting_date:
        raise ApiError(422, "harvest_before_planting", "Expected harvest date cannot be before the planting date.")
    if body.planting_date and body.actual_harvest_date and body.actual_harvest_date < body.planting_date:
        raise ApiError(422, "harvest_before_planting", "Harvest date cannot be before the planting date.")


@app.post("/api/crops", response_model=CropOut, status_code=201)
def create_crop(body: CropIn, user: User = Depends(PRODUCER), db: Session = Depends(get_db)):
    get_farm_or_404(db, user, body.farm_id)
    _validate_crop_dates(body)
    crop = CropRecord(**body.model_dump())
    db.add(crop)
    db.commit()
    db.refresh(crop)
    return crop_dict(crop)


@app.put("/api/crops/{crop_id}", response_model=CropOut)
def update_crop(crop_id: int, body: CropIn, user: User = Depends(PRODUCER), db: Session = Depends(get_db)):
    crop = db.query(CropRecord).filter(CropRecord.id == crop_id, CropRecord.farm_id.in_(scoped_farm_ids(db, user))).first()
    if not crop:
        raise ApiError(404, "not_found", "Crop record not found.")
    get_farm_or_404(db, user, body.farm_id)
    _validate_crop_dates(body)
    for k, v in body.model_dump().items():
        setattr(crop, k, v)
    db.commit()
    db.refresh(crop)
    return crop_dict(crop)


@app.delete("/api/crops/{crop_id}", status_code=204)
def delete_crop(crop_id: int, user: User = Depends(PRODUCER), db: Session = Depends(get_db)):
    crop = db.query(CropRecord).filter(CropRecord.id == crop_id, CropRecord.farm_id.in_(scoped_farm_ids(db, user))).first()
    if not crop:
        raise ApiError(404, "not_found", "Crop record not found.")
    db.delete(crop)
    db.commit()


# ------------------------------------------------------------- activities ----
def _apply_activity(db: Session, user: User, act: FarmActivity, body: ActivityIn) -> None:
    get_farm_or_404(db, user, body.farm_id)
    crop = None
    if body.crop_id is not None:
        crop = db.query(CropRecord).filter(CropRecord.id == body.crop_id, CropRecord.farm_id == body.farm_id).first()
        if not crop:
            raise ApiError(422, "crop_not_on_farm", "The selected crop record does not belong to this farm.")
    for k, v in body.model_dump().items():
        setattr(act, k, v)
    # A completed harvest activity keeps the crop's harvest data in sync.
    if crop and body.activity_type == "HARVESTING" and body.status == "DONE":
        crop.status = "HARVESTED"
        crop.actual_harvest_date = body.activity_date
        if body.quantity_kg is not None:
            crop.harvest_quantity_kg = body.quantity_kg


@app.get("/api/activities", response_model=List[ActivityOut])
def list_activities(farm_id: Optional[int] = None, crop_id: Optional[int] = None, status_: Optional[str] = Query(None, alias="status"),
                    user: User = Depends(PRODUCER), db: Session = Depends(get_db)):
    q = db.query(FarmActivity).filter(FarmActivity.farm_id.in_(scoped_farm_ids(db, user)))
    if farm_id:
        q = q.filter(FarmActivity.farm_id == farm_id)
    if crop_id:
        q = q.filter(FarmActivity.crop_id == crop_id)
    if status_:
        q = q.filter(FarmActivity.status == status_)
    return [activity_dict(a) for a in q.order_by(FarmActivity.activity_date.desc(), FarmActivity.id.desc()).all()]


@app.post("/api/activities", response_model=ActivityOut, status_code=201)
def create_activity(body: ActivityIn, user: User = Depends(PRODUCER), db: Session = Depends(get_db)):
    act = FarmActivity()
    _apply_activity(db, user, act, body)
    db.add(act)
    db.commit()
    db.refresh(act)
    return activity_dict(act)


@app.put("/api/activities/{activity_id}", response_model=ActivityOut)
def update_activity(activity_id: int, body: ActivityIn, user: User = Depends(PRODUCER), db: Session = Depends(get_db)):
    act = db.query(FarmActivity).filter(FarmActivity.id == activity_id, FarmActivity.farm_id.in_(scoped_farm_ids(db, user))).first()
    if not act:
        raise ApiError(404, "not_found", "Activity not found.")
    _apply_activity(db, user, act, body)
    db.commit()
    db.refresh(act)
    return activity_dict(act)


@app.delete("/api/activities/{activity_id}", status_code=204)
def delete_activity(activity_id: int, user: User = Depends(PRODUCER), db: Session = Depends(get_db)):
    act = db.query(FarmActivity).filter(FarmActivity.id == activity_id, FarmActivity.farm_id.in_(scoped_farm_ids(db, user))).first()
    if not act:
        raise ApiError(404, "not_found", "Activity not found.")
    db.delete(act)
    db.commit()


# -------------------------------------------------------------- inventory ----
@app.get("/api/inventory", response_model=List[InventoryOut])
def list_inventory(farm_id: Optional[int] = None, item_type: Optional[str] = None, user: User = Depends(PRODUCER), db: Session = Depends(get_db)):
    q = db.query(InventoryItem).filter(InventoryItem.farm_id.in_(scoped_farm_ids(db, user)))
    if farm_id:
        q = q.filter(InventoryItem.farm_id == farm_id)
    if item_type:
        q = q.filter(InventoryItem.item_type == item_type)
    return [inventory_dict(i) for i in q.order_by(InventoryItem.item_type, InventoryItem.name).all()]


@app.post("/api/inventory", response_model=InventoryOut, status_code=201)
def create_inventory(body: InventoryIn, user: User = Depends(PRODUCER), db: Session = Depends(get_db)):
    get_farm_or_404(db, user, body.farm_id)
    item = InventoryItem(**body.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return inventory_dict(item)


@app.put("/api/inventory/{item_id}", response_model=InventoryOut)
def update_inventory(item_id: int, body: InventoryIn, user: User = Depends(PRODUCER), db: Session = Depends(get_db)):
    item = db.query(InventoryItem).filter(InventoryItem.id == item_id, InventoryItem.farm_id.in_(scoped_farm_ids(db, user))).first()
    if not item:
        raise ApiError(404, "not_found", "Inventory item not found.")
    get_farm_or_404(db, user, body.farm_id)
    for k, v in body.model_dump().items():
        setattr(item, k, v)
    db.commit()
    db.refresh(item)
    return inventory_dict(item)


@app.delete("/api/inventory/{item_id}", status_code=204)
def delete_inventory(item_id: int, user: User = Depends(PRODUCER), db: Session = Depends(get_db)):
    item = db.query(InventoryItem).filter(InventoryItem.id == item_id, InventoryItem.farm_id.in_(scoped_farm_ids(db, user))).first()
    if not item:
        raise ApiError(404, "not_found", "Inventory item not found.")
    db.delete(item)
    db.commit()


# --------------------------------------------- producer's own listings -------
@app.get("/api/listings/mine", response_model=List[ListingOut])
def my_listings(user: User = Depends(PRODUCER), db: Session = Depends(get_db)):
    rows = db.query(ProduceListing).filter(ProduceListing.farm_id.in_(scoped_farm_ids(db, user))).order_by(ProduceListing.id.desc()).all()
    return [listing_dict(l, with_counts=True) for l in rows]


@app.post("/api/listings", response_model=ListingOut, status_code=201)
def create_listing(body: ListingIn, user: User = Depends(PRODUCER), db: Session = Depends(get_db)):
    get_farm_or_404(db, user, body.farm_id)
    listing = ProduceListing(created_by_id=user.id, **body.model_dump())
    db.add(listing)
    db.commit()
    db.refresh(listing)
    return listing_dict(listing, with_counts=True)


def _own_listing_or_404(db: Session, user: User, listing_id: int) -> ProduceListing:
    l = db.query(ProduceListing).filter(ProduceListing.id == listing_id, ProduceListing.farm_id.in_(scoped_farm_ids(db, user))).first()
    if not l:
        raise ApiError(404, "not_found", "Listing not found.")
    return l


@app.put("/api/listings/{listing_id}", response_model=ListingOut)
def update_listing(listing_id: int, body: ListingIn, user: User = Depends(PRODUCER), db: Session = Depends(get_db)):
    l = _own_listing_or_404(db, user, listing_id)
    if l.status == ListingStatus.SUSPENDED.value:
        raise ApiError(403, "listing_suspended", "This listing was suspended by an administrator and cannot be edited.")
    get_farm_or_404(db, user, body.farm_id)
    for k, v in body.model_dump().items():
        setattr(l, k, v)
    db.commit()
    db.refresh(l)
    return listing_dict(l, with_counts=True)


@app.delete("/api/listings/{listing_id}", status_code=204)
def delete_listing(listing_id: int, user: User = Depends(PRODUCER), db: Session = Depends(get_db)):
    l = _own_listing_or_404(db, user, listing_id)
    db.delete(l)
    db.commit()


# ------------------------------------------------------------ marketplace ----
@app.get("/api/marketplace/filters")
def marketplace_filters(user: User = Depends(BUYER), db: Session = Depends(get_db)):
    crops = [r[0] for r in db.query(ProduceListing.crop).filter(ProduceListing.status == "ACTIVE").distinct().order_by(ProduceListing.crop).all()]
    return {"crops": crops, "regions": list(cost_engine.REGIONS)}


@app.get("/api/marketplace/listings", response_model=List[ListingOut])
def marketplace_listings(
    q: Optional[str] = None, crop: Optional[str] = None, region: Optional[str] = None,
    min_price: Optional[float] = Query(None, ge=0), max_price: Optional[float] = Query(None, ge=0),
    min_quantity: Optional[float] = Query(None, ge=0), sort: str = "newest",
    user: User = Depends(BUYER), db: Session = Depends(get_db),
):
    query = db.query(ProduceListing).join(Farm).join(User, Farm.owner_id == User.id).filter(ProduceListing.status == "ACTIVE")
    if q:
        like = f"%{q.strip().lower()}%"
        query = query.filter(or_(
            func.lower(ProduceListing.title).like(like), func.lower(ProduceListing.crop).like(like),
            func.lower(func.coalesce(ProduceListing.description, "")).like(like),
            func.lower(func.coalesce(Farm.locality, "")).like(like),
            func.lower(func.coalesce(User.organisation, "")).like(like), func.lower(User.full_name).like(like),
        ))
    if crop:
        query = query.filter(func.lower(ProduceListing.crop) == crop.strip().lower())
    if region:
        query = query.filter(Farm.region == region)
    if min_price is not None:
        query = query.filter(ProduceListing.asking_price_xaf_per_kg >= min_price)
    if max_price is not None:
        query = query.filter(ProduceListing.asking_price_xaf_per_kg <= max_price)
    if min_quantity is not None:
        query = query.filter(ProduceListing.quantity_kg >= min_quantity)
    order = {
        "price_asc": ProduceListing.asking_price_xaf_per_kg.asc(),
        "price_desc": ProduceListing.asking_price_xaf_per_kg.desc(),
        "quantity_desc": ProduceListing.quantity_kg.desc(),
    }.get(sort, ProduceListing.id.desc())
    return [listing_dict(l) for l in query.order_by(order).limit(500).all()]


@app.get("/api/marketplace/listings/{listing_id}", response_model=ListingOut)
def marketplace_listing(listing_id: int, user: User = Depends(BUYER), db: Session = Depends(get_db)):
    l = db.query(ProduceListing).filter(ProduceListing.id == listing_id, ProduceListing.status == "ACTIVE").first()
    if not l:
        raise ApiError(404, "not_found", "Listing not found.")
    return listing_dict(l)


@app.post("/api/marketplace/listings/{listing_id}/enquiries", response_model=EnquiryOut, status_code=201)
def create_enquiry(listing_id: int, body: EnquiryCreate, user: User = Depends(BUYER), db: Session = Depends(get_db)):
    l = db.query(ProduceListing).filter(ProduceListing.id == listing_id, ProduceListing.status == "ACTIVE").first()
    if not l:
        raise ApiError(404, "not_found", "Listing not found.")
    if body.quantity_kg > l.quantity_kg:
        raise ApiError(422, "quantity_exceeds_available", "Requested quantity exceeds the quantity available in this listing.")
    e = Enquiry(listing_id=l.id, buyer_id=user.id, quantity_kg=body.quantity_kg, message=body.message,
                buyer_contact=body.buyer_contact or user.phone or user.email)
    db.add(e)
    db.commit()
    db.refresh(e)
    return enquiry_dict(e)


# ---------------------------------------------------------------- enquiries --
@app.get("/api/enquiries/mine", response_model=List[EnquiryOut])
def my_enquiries(user: User = Depends(BUYER), db: Session = Depends(get_db)):
    rows = db.query(Enquiry).filter(Enquiry.buyer_id == user.id).order_by(Enquiry.id.desc()).all()
    return [enquiry_dict(e) for e in rows]


@app.post("/api/enquiries/{enquiry_id}/close", response_model=EnquiryOut)
def buyer_close_enquiry(enquiry_id: int, user: User = Depends(BUYER), db: Session = Depends(get_db)):
    e = db.query(Enquiry).filter(Enquiry.id == enquiry_id, Enquiry.buyer_id == user.id).first()
    if not e:
        raise ApiError(404, "not_found", "Enquiry not found.")
    e.status = "CLOSED"
    db.commit()
    db.refresh(e)
    return enquiry_dict(e)


@app.get("/api/enquiries/received", response_model=List[EnquiryOut])
def received_enquiries(status_: Optional[str] = Query(None, alias="status"), user: User = Depends(PRODUCER), db: Session = Depends(get_db)):
    q = db.query(Enquiry).join(ProduceListing).filter(ProduceListing.farm_id.in_(scoped_farm_ids(db, user)))
    if status_:
        q = q.filter(Enquiry.status == status_)
    return [enquiry_dict(e) for e in q.order_by(Enquiry.id.desc()).all()]


@app.patch("/api/enquiries/{enquiry_id}", response_model=EnquiryOut)
def respond_enquiry(enquiry_id: int, body: EnquiryUpdate, user: User = Depends(PRODUCER), db: Session = Depends(get_db)):
    e = db.query(Enquiry).join(ProduceListing).filter(Enquiry.id == enquiry_id, ProduceListing.farm_id.in_(scoped_farm_ids(db, user))).first()
    if not e:
        raise ApiError(404, "not_found", "Enquiry not found.")
    data = body.model_dump(exclude_unset=True)
    if "seller_response" in data:
        e.seller_response = data["seller_response"]
        if data["seller_response"] and "status" not in data and e.status == "NEW":
            e.status = "RESPONDED"
    if "status" in data and data["status"]:
        e.status = data["status"]
    db.commit()
    db.refresh(e)
    return enquiry_dict(e)


# ---------------------------------------------------- cooperative members ----
@app.get("/api/cooperative/members")
def coop_members(user: User = Depends(require_roles(UserRole.COOPERATIVE.value)), db: Session = Depends(get_db)):
    rows = db.query(CooperativeMembership).filter(
        CooperativeMembership.cooperative_id == user.id, CooperativeMembership.status == MembershipStatus.ACTIVE.value
    ).order_by(CooperativeMembership.id.desc()).all()
    return [{
        "id": m.id, "farmer_id": m.farmer_id, "farmer_name": m.farmer.full_name, "region": m.farmer.region,
        "phone": m.farmer.phone, "joined_at": m.created_at,
        "farms": db.query(Farm).filter(Farm.owner_id == m.farmer_id).count(),
    } for m in rows]


@app.delete("/api/cooperative/members/{membership_id}", status_code=204)
def coop_remove_member(membership_id: int, user: User = Depends(require_roles(UserRole.COOPERATIVE.value)), db: Session = Depends(get_db)):
    m = db.query(CooperativeMembership).filter(CooperativeMembership.id == membership_id, CooperativeMembership.cooperative_id == user.id).first()
    if not m:
        raise ApiError(404, "not_found", "Membership not found.")
    m.status = MembershipStatus.REVOKED.value
    db.commit()


@app.get("/api/farmer/cooperatives")
def farmer_cooperatives(user: User = Depends(require_roles(UserRole.FARMER.value)), db: Session = Depends(get_db)):
    rows = db.query(CooperativeMembership).filter(
        CooperativeMembership.farmer_id == user.id, CooperativeMembership.status == MembershipStatus.ACTIVE.value).all()
    return [{"id": m.id, "cooperative_id": m.cooperative_id, "cooperative_name": seller_label(m.cooperative),
             "region": m.cooperative.region, "joined_at": m.created_at} for m in rows]


@app.post("/api/farmer/cooperatives/join", status_code=201)
def farmer_join_cooperative(body: JoinCooperative, user: User = Depends(require_roles(UserRole.FARMER.value)), db: Session = Depends(get_db)):
    coop = db.query(User).filter(User.cooperative_code == body.code.strip().upper(), User.role == UserRole.COOPERATIVE.value,
                                 User.status == AccountStatus.ACTIVE.value).first()
    if not coop:
        raise ApiError(404, "invalid_cooperative_code", "No cooperative matches this code.")
    m = db.query(CooperativeMembership).filter(CooperativeMembership.cooperative_id == coop.id, CooperativeMembership.farmer_id == user.id).first()
    if m and m.status == MembershipStatus.ACTIVE.value:
        raise ApiError(409, "already_member", "You have already authorised this cooperative.")
    if m:
        m.status = MembershipStatus.ACTIVE.value
    else:
        m = CooperativeMembership(cooperative_id=coop.id, farmer_id=user.id)
        db.add(m)
    db.commit()
    db.refresh(m)
    return {"id": m.id, "cooperative_id": coop.id, "cooperative_name": seller_label(coop)}


@app.delete("/api/farmer/cooperatives/{membership_id}", status_code=204)
def farmer_leave_cooperative(membership_id: int, user: User = Depends(require_roles(UserRole.FARMER.value)), db: Session = Depends(get_db)):
    m = db.query(CooperativeMembership).filter(CooperativeMembership.id == membership_id, CooperativeMembership.farmer_id == user.id).first()
    if not m:
        raise ApiError(404, "not_found", "Membership not found.")
    m.status = MembershipStatus.REVOKED.value
    db.commit()


# --------------------------------------------------------------- AI summary --
@app.post("/api/ai/farm-summary")
def ai_farm_summary(body: FarmSummaryRequest, user: User = Depends(PRODUCER), db: Session = Depends(get_db)):
    farms_q = scoped_farms(db, user)
    if body.farm_id:
        farms_q = farms_q.filter(Farm.id == body.farm_id)
    farms = farms_q.all()
    if body.farm_id and not farms:
        raise ApiError(404, "not_found", "Farm not found.")
    ids = [f.id for f in farms]
    crops = db.query(CropRecord).filter(CropRecord.farm_id.in_(ids)).all() if ids else []
    acts = db.query(FarmActivity).filter(FarmActivity.farm_id.in_(ids)).all() if ids else []
    inv = db.query(InventoryItem).filter(InventoryItem.farm_id.in_(ids)).all() if ids else []
    lst = db.query(ProduceListing).filter(ProduceListing.farm_id.in_(ids)).all() if ids else []
    new_enq = db.query(Enquiry).join(ProduceListing).filter(ProduceListing.farm_id.in_(ids), Enquiry.status == "NEW").count() if ids else 0
    today = date.today()
    by_status: Dict[str, int] = {}
    for c in crops:
        by_status[c.status] = by_status.get(c.status, 0) + 1
    farms_with_crops = {c.farm_id for c in crops}
    empty = [i for i in inv if (i.quantity or 0) <= 0]
    facts = {
        "farm_count": len(farms),
        "total_hectares": round(sum(f.size_hectares for f in farms), 2),
        "crop_count": len(crops),
        "crops_by_status": by_status,
        "crops": sorted({c.crop for c in crops}),
        "harvest_total_kg": round(sum(c.harvest_quantity_kg or 0 for c in crops), 1),
        "activity_count": len(acts),
        "activities_done": sum(1 for a in acts if a.status == "DONE"),
        "activities_planned": sum(1 for a in acts if a.status == "PLANNED"),
        "overdue_activities": sum(1 for a in acts if a.status == "PLANNED" and a.activity_date < today),
        "crops_without_planting_date": sum(1 for c in crops if not c.planting_date and c.status != "PLANNED"),
        "harvested_without_quantity": sum(1 for c in crops if c.status == "HARVESTED" and not c.harvest_quantity_kg),
        "inventory_items": len(inv),
        "inputs_count": sum(1 for i in inv if i.item_type == "INPUT"),
        "produce_count": sum(1 for i in inv if i.item_type == "PRODUCE"),
        "empty_stock_items": len(empty),
        "empty_stock_names": [i.name for i in empty],
        "farms_without_crops": sum(1 for f in farms if f.id not in farms_with_crops),
        "active_listings": sum(1 for l in lst if l.status == "ACTIVE"),
        "new_enquiries": new_enq,
    }
    return ai_service.generate_farm_summary(facts, body.language)


# --------------------------------------------------------------- investment --
@app.get("/api/investment/reference")
def investment_reference(user: User = Depends(INVESTOR)):
    return {
        "currency": cost_engine.CURRENCY,
        "crops": list(cost_engine.SUPPORTED_CROPS),
        "regions": list(cost_engine.REGIONS),
        "contingency_rate": cost_engine.CONTINGENCY_RATE,
        "categories": list(cost_engine.CATEGORIES),
        "per_ha_reference": {c: {k: round(v) for k, v in cost_engine.ASSUMPTIONS[c].items()} for c in cost_engine.SUPPORTED_CROPS},
        "note": "Indicative planning assumptions only; not market prices or quotes.",
    }


@app.post("/api/investment/draft")
def investment_draft(body: PlanIn, user: User = Depends(INVESTOR)):
    """Calculate costs and generate an AI draft WITHOUT saving."""
    content = build_plan_content(body, body.language)
    return {"calculation": content["calc"], "ai_content": content["ai"], "title": body.title or default_plan_title(body)}


@app.get("/api/investment/plans", response_model=List[PlanOut])
def list_plans(user: User = Depends(INVESTOR), db: Session = Depends(get_db)):
    return db.query(InvestmentPlan).filter(InvestmentPlan.investor_id == user.id).order_by(InvestmentPlan.updated_at.desc(), InvestmentPlan.id.desc()).all()


@app.post("/api/investment/plans", response_model=PlanOut, status_code=201)
def create_plan(body: PlanIn, user: User = Depends(INVESTOR), db: Session = Depends(get_db)):
    content = build_plan_content(body, body.language)
    plan = InvestmentPlan(
        investor_id=user.id, title=body.title or default_plan_title(body), status="SAVED",
        calculation=content["calc"], ai_content=content["ai"], ai_provider=content["ai"].get("provider"),
        **body.model_dump(exclude={"title"}),
    )
    db.add(plan)
    db.commit()
    db.refresh(plan)
    return plan


@app.get("/api/investment/plans/{plan_id}", response_model=PlanOut)
def get_plan(plan_id: int, user: User = Depends(INVESTOR), db: Session = Depends(get_db)):
    return own_plan_or_404(db, user, plan_id)


@app.put("/api/investment/plans/{plan_id}", response_model=PlanOut)
def update_plan(plan_id: int, body: PlanIn, user: User = Depends(INVESTOR), db: Session = Depends(get_db)):
    plan = own_plan_or_404(db, user, plan_id)
    content = build_plan_content(body, body.language)  # figures are always recalculated by code
    for k, v in body.model_dump(exclude={"title"}).items():
        setattr(plan, k, v)
    plan.title = body.title or default_plan_title(body)
    plan.calculation = content["calc"]
    plan.ai_content = content["ai"]
    plan.ai_provider = content["ai"].get("provider")
    plan.updated_at = utcnow()
    db.commit()
    db.refresh(plan)
    return plan


@app.post("/api/investment/plans/{plan_id}/generate", response_model=PlanOut)
def regenerate_plan_ai(plan_id: int, body: PlanGenerate, user: User = Depends(INVESTOR), db: Session = Depends(get_db)):
    plan = own_plan_or_404(db, user, plan_id)
    inputs = {
        "crop": plan.crop, "region": plan.region, "locality": plan.locality, "land_size_ha": plan.land_size_ha,
        "budget_xaf": plan.budget_xaf, "irrigation": plan.irrigation, "land_tenure": plan.land_tenure,
        "soil_tested": plan.soil_tested, "has_buyer": plan.has_buyer,
        "expected_price_xaf_per_kg": plan.expected_price_xaf_per_kg, "planting_month": plan.planting_month,
    }
    calc = cost_engine.calculate_plan(inputs)
    plan.calculation = calc
    plan.ai_content = ai_service.generate_investment_draft(inputs, calc, body.language)
    plan.ai_provider = plan.ai_content.get("provider")
    plan.language = body.language
    plan.updated_at = utcnow()
    db.commit()
    db.refresh(plan)
    return plan


@app.delete("/api/investment/plans/{plan_id}", status_code=204)
def delete_plan(plan_id: int, user: User = Depends(INVESTOR), db: Session = Depends(get_db)):
    plan = own_plan_or_404(db, user, plan_id)
    db.delete(plan)
    db.commit()


# -------------------------------------------------------------------- admin --
def _admin_count(db: Session, model, *flt) -> int:
    return db.query(model).filter(*flt).count()


@app.get("/api/admin/stats")
def admin_stats(user: User = Depends(ADMIN), db: Session = Depends(get_db)):
    roles = {r.value: _admin_count(db, User, User.role == r.value) for r in UserRole}
    return {
        "role": UserRole.ADMIN.value,
        "users": db.query(User).count(),
        "users_by_role": roles,
        "suspended_users": _admin_count(db, User, User.status == AccountStatus.SUSPENDED.value),
        "farms": db.query(Farm).count(),
        "crops": db.query(CropRecord).count(),
        "activities": db.query(FarmActivity).count(),
        "listings": db.query(ProduceListing).count(),
        "active_listings": _admin_count(db, ProduceListing, ProduceListing.status == "ACTIVE"),
        "enquiries": db.query(Enquiry).count(),
        "plans": db.query(InvestmentPlan).count(),
    }


@app.get("/api/admin/users", response_model=List[UserOut])
def admin_users(q: Optional[str] = None, role: Optional[str] = None, status_: Optional[str] = Query(None, alias="status"),
                user: User = Depends(ADMIN), db: Session = Depends(get_db)):
    query = db.query(User)
    if q:
        like = f"%{q.strip().lower()}%"
        query = query.filter(or_(func.lower(User.full_name).like(like), func.lower(User.email).like(like),
                                 func.lower(func.coalesce(User.organisation, "")).like(like)))
    if role:
        query = query.filter(User.role == role)
    if status_:
        query = query.filter(User.status == status_)
    return query.order_by(User.id.desc()).limit(1000).all()


@app.post("/api/admin/users", response_model=UserOut, status_code=201)
def admin_create_user(body: AdminUserCreate, admin: User = Depends(ADMIN), db: Session = Depends(get_db)):
    if not password_is_strong(body.password):
        raise ApiError(422, "weak_password", "Password must be at least 8 characters and include letters and digits.")
    email = body.email.lower()
    if db.query(User).filter(User.email == email).first():
        raise ApiError(409, "email_taken", "An account with this email already exists.")
    u = User(full_name=body.full_name, email=email, phone=body.phone, hashed_password=get_password_hash(body.password),
             role=body.role, status=AccountStatus.ACTIVE.value, region=body.region, organisation=body.organisation)
    if u.role == UserRole.COOPERATIVE.value:
        u.cooperative_code = new_cooperative_code(db)
    db.add(u)
    db.commit()
    db.refresh(u)
    return u


@app.patch("/api/admin/users/{user_id}", response_model=UserOut)
def admin_update_user(user_id: int, body: AdminUserUpdate, admin: User = Depends(ADMIN), db: Session = Depends(get_db)):
    target = db.query(User).filter(User.id == user_id).first()
    if not target:
        raise ApiError(404, "not_found", "User not found.")
    data = body.model_dump(exclude_unset=True)
    new_role = data.get("role", target.role)
    new_status = data.get("status", target.status)
    if target.id == admin.id and (new_role != target.role or new_status != target.status):
        raise ApiError(400, "cannot_modify_self", "You cannot change your own role or status.")
    removing_admin = target.role == UserRole.ADMIN.value and (new_role != UserRole.ADMIN.value or new_status != AccountStatus.ACTIVE.value)
    if removing_admin:
        others = db.query(User).filter(User.role == UserRole.ADMIN.value, User.status == AccountStatus.ACTIVE.value, User.id != target.id).count()
        if others == 0:
            raise ApiError(400, "last_admin", "At least one active administrator must remain.")
    if new_role != target.role:
        # role change: drop cooperative authorisations tied to the old role and issue a code when needed
        db.query(CooperativeMembership).filter(or_(CooperativeMembership.cooperative_id == target.id, CooperativeMembership.farmer_id == target.id)).update(
            {"status": MembershipStatus.REVOKED.value}, synchronize_session=False)
        if new_role == UserRole.COOPERATIVE.value and not target.cooperative_code:
            target.cooperative_code = new_cooperative_code(db)
        target.role = new_role
    target.status = new_status
    db.commit()
    db.refresh(target)
    return target


@app.get("/api/admin/records/{kind}")
def admin_records(kind: str, admin: User = Depends(ADMIN), db: Session = Depends(get_db)):
    if kind == "farms":
        return [farm_dict(f) | {"crop_count": len(f.crops), "listing_count": len(f.listings)} for f in db.query(Farm).order_by(Farm.id.desc()).limit(1000)]
    if kind == "listings":
        return [listing_dict(l, with_counts=True) for l in db.query(ProduceListing).order_by(ProduceListing.id.desc()).limit(1000)]
    if kind == "enquiries":
        return [enquiry_dict(e) for e in db.query(Enquiry).order_by(Enquiry.id.desc()).limit(1000)]
    if kind == "plans":  # summary only: AI content and notes of investors stay private
        return [{
            "id": p.id, "title": p.title, "crop": p.crop, "region": p.region, "land_size_ha": p.land_size_ha,
            "budget_xaf": p.budget_xaf, "investor_name": p.investor.full_name, "created_at": p.created_at,
        } for p in db.query(InvestmentPlan).order_by(InvestmentPlan.id.desc()).limit(1000)]
    raise ApiError(404, "not_found", "Unknown record type.")


@app.patch("/api/admin/listings/{listing_id}", response_model=ListingOut)
def admin_set_listing_status(listing_id: int, body: AdminListingStatus, admin: User = Depends(ADMIN), db: Session = Depends(get_db)):
    l = db.query(ProduceListing).filter(ProduceListing.id == listing_id).first()
    if not l:
        raise ApiError(404, "not_found", "Listing not found.")
    l.status = body.status
    db.commit()
    db.refresh(l)
    return listing_dict(l, with_counts=True)


@app.delete("/api/admin/records/{kind}/{record_id}", status_code=204)
def admin_delete_record(kind: str, record_id: int, admin: User = Depends(ADMIN), db: Session = Depends(get_db)):
    model = {"farms": Farm, "listings": ProduceListing, "enquiries": Enquiry}.get(kind)
    if not model:
        raise ApiError(404, "not_found", "Unknown record type.")
    obj = db.query(model).filter(model.id == record_id).first()
    if not obj:
        raise ApiError(404, "not_found", "Record not found.")
    db.delete(obj)
    db.commit()
