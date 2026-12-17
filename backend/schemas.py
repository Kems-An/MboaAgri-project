"""Pydantic v2 request/response schemas for MboaAgri."""

from datetime import date, datetime
from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from cost_engine import REGIONS, SUPPORTED_CROPS

Role = Literal["INVESTOR", "FARMER", "COOPERATIVE", "BUYER", "ADMIN"]
PublicRole = Literal["INVESTOR", "FARMER", "COOPERATIVE", "BUYER"]
Lang = Literal["en", "fr"]
YesNoUnknown = Literal["yes", "no", "unknown"]
Tenure = Literal["owned", "leased", "unknown"]


def _clean(v: Optional[str]) -> Optional[str]:
    if v is None:
        return None
    v = v.strip()
    return v or None


def _check_region(v: Optional[str]) -> Optional[str]:
    if v is None or v == "":
        return None
    if v not in REGIONS:
        raise ValueError("Unknown region")
    return v


class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ----------------------------------------------------------------- auth ------
class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    role: PublicRole  # ADMIN is intentionally NOT accepted here
    phone: Optional[str] = Field(default=None, max_length=30)
    region: Optional[str] = None
    organisation: Optional[str] = Field(default=None, max_length=150)
    preferred_language: Lang = "en"

    @field_validator("full_name", "organisation", mode="before")
    @classmethod
    def _strip(cls, v):
        return v.strip() if isinstance(v, str) else v

    @field_validator("phone")
    @classmethod
    def _phone(cls, v):
        v = _clean(v)
        if v is None:
            return None
        digits = "".join(ch for ch in v if ch.isdigit())
        if not (8 <= len(digits) <= 15) or any(ch not in "+0123456789 -()" for ch in v):
            raise ValueError("Invalid phone number")
        return v

    @field_validator("region")
    @classmethod
    def _region(cls, v):
        return _check_region(v)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserOut(ORM):
    id: int
    full_name: str
    email: str
    phone: Optional[str] = None
    role: str
    status: str
    region: Optional[str] = None
    organisation: Optional[str] = None
    preferred_language: str = "en"
    cooperative_code: Optional[str] = None
    created_at: Optional[datetime] = None
    last_login_at: Optional[datetime] = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class ProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    phone: Optional[str] = Field(default=None, max_length=30)
    region: Optional[str] = None
    organisation: Optional[str] = Field(default=None, max_length=150)
    preferred_language: Optional[Lang] = None

    @field_validator("region")
    @classmethod
    def _region(cls, v):
        return _check_region(v)


class PasswordChange(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


# ---------------------------------------------------------------- admin ------
class AdminUserCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    role: Role
    phone: Optional[str] = Field(default=None, max_length=30)
    region: Optional[str] = None
    organisation: Optional[str] = Field(default=None, max_length=150)

    @field_validator("region")
    @classmethod
    def _region(cls, v):
        return _check_region(v)


class AdminUserUpdate(BaseModel):
    role: Optional[Role] = None
    status: Optional[Literal["ACTIVE", "SUSPENDED"]] = None


class AdminListingStatus(BaseModel):
    status: Literal["ACTIVE", "CLOSED", "SUSPENDED", "DRAFT"]


# ----------------------------------------------------------------- farms -----
class FarmIn(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    region: str
    locality: Optional[str] = Field(default=None, max_length=150)
    size_hectares: float = Field(gt=0, le=100000)
    soil_type: Optional[str] = Field(default=None, max_length=80)
    water_source: Optional[str] = Field(default=None, max_length=80)
    notes: Optional[str] = Field(default=None, max_length=2000)

    @field_validator("region")
    @classmethod
    def _region(cls, v):
        if v not in REGIONS:
            raise ValueError("Unknown region")
        return v


class FarmOut(ORM):
    id: int
    owner_id: int
    owner_name: Optional[str] = None
    name: str
    region: str
    locality: Optional[str] = None
    size_hectares: float
    soil_type: Optional[str] = None
    water_source: Optional[str] = None
    notes: Optional[str] = None
    created_at: Optional[datetime] = None


CropStatusT = Literal["PLANNED", "GROWING", "HARVESTED"]
ActivityTypeT = Literal["LAND_PREPARATION", "PLANTING", "WEEDING", "HARVESTING", "OTHER"]
ActivityStatusT = Literal["PLANNED", "DONE"]


class CropIn(BaseModel):
    farm_id: int
    crop: str = Field(min_length=2, max_length=80)
    variety: Optional[str] = Field(default=None, max_length=80)
    area_hectares: float = Field(gt=0, le=100000)
    planting_date: Optional[date] = None
    expected_harvest_date: Optional[date] = None
    actual_harvest_date: Optional[date] = None
    harvest_quantity_kg: Optional[float] = Field(default=None, ge=0, le=1e9)
    status: CropStatusT = "PLANNED"
    notes: Optional[str] = Field(default=None, max_length=2000)

    @field_validator("crop")
    @classmethod
    def _crop(cls, v):
        return v.strip().lower()


class CropOut(ORM):
    id: int
    farm_id: int
    farm_name: Optional[str] = None
    crop: str
    variety: Optional[str] = None
    area_hectares: float
    planting_date: Optional[date] = None
    expected_harvest_date: Optional[date] = None
    actual_harvest_date: Optional[date] = None
    harvest_quantity_kg: Optional[float] = None
    status: str
    notes: Optional[str] = None


class ActivityIn(BaseModel):
    farm_id: int
    crop_id: Optional[int] = None
    activity_type: ActivityTypeT
    activity_date: date
    status: ActivityStatusT = "PLANNED"
    quantity_kg: Optional[float] = Field(default=None, ge=0, le=1e9)
    cost_xaf: Optional[float] = Field(default=None, ge=0, le=1e12)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ActivityOut(ORM):
    id: int
    farm_id: int
    farm_name: Optional[str] = None
    crop_id: Optional[int] = None
    crop_name: Optional[str] = None
    activity_type: str
    activity_date: date
    status: str
    quantity_kg: Optional[float] = None
    cost_xaf: Optional[float] = None
    notes: Optional[str] = None


class InventoryIn(BaseModel):
    farm_id: int
    item_type: Literal["INPUT", "PRODUCE"]
    name: str = Field(min_length=2, max_length=150)
    quantity: float = Field(ge=0, le=1e12)
    unit: str = Field(default="kg", min_length=1, max_length=20)
    notes: Optional[str] = Field(default=None, max_length=2000)


class InventoryOut(ORM):
    id: int
    farm_id: int
    farm_name: Optional[str] = None
    item_type: str
    name: str
    quantity: float
    unit: str
    notes: Optional[str] = None
    updated_at: Optional[datetime] = None


# -------------------------------------------------------------- listings -----
class ListingIn(BaseModel):
    farm_id: int
    crop: str = Field(min_length=2, max_length=80)
    title: str = Field(min_length=3, max_length=150)
    description: Optional[str] = Field(default=None, max_length=3000)
    quantity_kg: float = Field(gt=0, le=1e9)
    asking_price_xaf_per_kg: float = Field(gt=0, le=1e8)
    quality_notes: Optional[str] = Field(default=None, max_length=200)
    available_from: Optional[date] = None
    status: Literal["DRAFT", "ACTIVE", "CLOSED"] = "ACTIVE"

    @field_validator("crop")
    @classmethod
    def _crop(cls, v):
        return v.strip().lower()


class ListingOut(ORM):
    id: int
    farm_id: int
    farm_name: Optional[str] = None
    seller_name: Optional[str] = None
    region: Optional[str] = None
    locality: Optional[str] = None
    crop: str
    title: str
    description: Optional[str] = None
    quantity_kg: float
    asking_price_xaf_per_kg: float
    quality_notes: Optional[str] = None
    available_from: Optional[date] = None
    status: str
    enquiry_count: Optional[int] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class EnquiryCreate(BaseModel):
    quantity_kg: float = Field(gt=0, le=1e9)
    message: Optional[str] = Field(default=None, max_length=2000)
    buyer_contact: Optional[str] = Field(default=None, max_length=80)


class EnquiryUpdate(BaseModel):
    status: Optional[Literal["NEW", "RESPONDED", "CLOSED"]] = None
    seller_response: Optional[str] = Field(default=None, max_length=2000)


class EnquiryOut(ORM):
    id: int
    listing_id: int
    listing_title: Optional[str] = None
    crop: Optional[str] = None
    farm_name: Optional[str] = None
    seller_name: Optional[str] = None
    buyer_id: int
    buyer_name: Optional[str] = None
    buyer_contact: Optional[str] = None
    quantity_kg: float
    message: Optional[str] = None
    status: str
    seller_response: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


# ----------------------------------------------------------- investment ------
class PlanIn(BaseModel):
    title: Optional[str] = Field(default=None, max_length=150)
    crop: Literal["maize", "beans", "tomatoes"]
    region: str
    locality: Optional[str] = Field(default=None, max_length=150)
    land_size_ha: float = Field(gt=0, le=10000)
    budget_xaf: float = Field(gt=0, le=1e13)
    irrigation: YesNoUnknown = "unknown"
    land_tenure: Tenure = "unknown"
    soil_tested: YesNoUnknown = "unknown"
    has_buyer: YesNoUnknown = "unknown"
    expected_price_xaf_per_kg: Optional[float] = Field(default=None, gt=0, le=1e7)
    planting_month: Optional[int] = Field(default=None, ge=1, le=12)
    notes: Optional[str] = Field(default=None, max_length=3000)
    language: Lang = "en"

    @field_validator("region")
    @classmethod
    def _region(cls, v):
        if v not in REGIONS:
            raise ValueError("Unknown region")
        return v


class PlanOut(ORM):
    id: int
    title: str
    crop: str
    region: str
    locality: Optional[str] = None
    land_size_ha: float
    budget_xaf: float
    irrigation: str
    land_tenure: str
    soil_tested: str
    has_buyer: str
    expected_price_xaf_per_kg: Optional[float] = None
    planting_month: Optional[int] = None
    notes: Optional[str] = None
    status: str
    calculation: Optional[Dict[str, Any]] = None
    ai_content: Optional[Dict[str, Any]] = None
    ai_provider: Optional[str] = None
    language: str = "en"
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class PlanGenerate(BaseModel):
    language: Lang = "en"


class FarmSummaryRequest(BaseModel):
    farm_id: Optional[int] = None
    language: Lang = "en"


class JoinCooperative(BaseModel):
    code: str = Field(min_length=4, max_length=20)


class SimpleList(BaseModel):
    items: List[Any]
