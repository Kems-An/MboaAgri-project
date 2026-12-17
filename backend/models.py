"""
SQLAlchemy ORM models for MboaAgri.

Roles: INVESTOR, FARMER, COOPERATIVE, BUYER, ADMIN
Domain: users, farms, crop records, farm activities, inventory,
        produce listings, buyer enquiries, investment plans and
        cooperative memberships (farmer -> cooperative authorisation).
"""

import enum
from datetime import datetime, timezone

from sqlalchemy import (
    Column, Integer, String, Float, Boolean, DateTime, Date, ForeignKey, Text,
    JSON, UniqueConstraint,
)
from sqlalchemy.orm import relationship

from database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class UserRole(str, enum.Enum):
    INVESTOR = "INVESTOR"
    FARMER = "FARMER"
    COOPERATIVE = "COOPERATIVE"
    BUYER = "BUYER"
    ADMIN = "ADMIN"


# Roles that may be chosen through PUBLIC registration. ADMIN is deliberately absent.
PUBLIC_REGISTRATION_ROLES = (
    UserRole.INVESTOR.value,
    UserRole.FARMER.value,
    UserRole.COOPERATIVE.value,
    UserRole.BUYER.value,
)
PRODUCER_ROLES = (UserRole.FARMER.value, UserRole.COOPERATIVE.value)


class AccountStatus(str, enum.Enum):
    ACTIVE = "ACTIVE"
    SUSPENDED = "SUSPENDED"


class ActivityType(str, enum.Enum):
    LAND_PREPARATION = "LAND_PREPARATION"
    PLANTING = "PLANTING"
    WEEDING = "WEEDING"
    HARVESTING = "HARVESTING"
    OTHER = "OTHER"


class ActivityStatus(str, enum.Enum):
    PLANNED = "PLANNED"
    DONE = "DONE"


class CropStatus(str, enum.Enum):
    PLANNED = "PLANNED"
    GROWING = "GROWING"
    HARVESTED = "HARVESTED"


class InventoryType(str, enum.Enum):
    INPUT = "INPUT"
    PRODUCE = "PRODUCE"


class ListingStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    ACTIVE = "ACTIVE"
    CLOSED = "CLOSED"
    SUSPENDED = "SUSPENDED"  # set by an administrator only


class EnquiryStatus(str, enum.Enum):
    NEW = "NEW"
    RESPONDED = "RESPONDED"
    CLOSED = "CLOSED"


class MembershipStatus(str, enum.Enum):
    ACTIVE = "ACTIVE"
    REVOKED = "REVOKED"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(190), unique=True, index=True, nullable=False)
    phone = Column(String(30), nullable=True)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False, default=UserRole.FARMER.value, index=True)
    status = Column(String(20), nullable=False, default=AccountStatus.ACTIVE.value)
    region = Column(String(60), nullable=True)
    organisation = Column(String(150), nullable=True)
    preferred_language = Column(String(5), nullable=False, default="en")
    cooperative_code = Column(String(20), unique=True, index=True, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    last_login_at = Column(DateTime(timezone=True), nullable=True)

    farms = relationship("Farm", back_populates="owner", cascade="all, delete-orphan")
    plans = relationship("InvestmentPlan", back_populates="investor", cascade="all, delete-orphan")


class CooperativeMembership(Base):
    """A farmer authorises a cooperative to manage their farm records."""
    __tablename__ = "cooperative_memberships"
    __table_args__ = (UniqueConstraint("cooperative_id", "farmer_id", name="uq_coop_farmer"),)

    id = Column(Integer, primary_key=True, index=True)
    cooperative_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    farmer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    status = Column(String(20), nullable=False, default=MembershipStatus.ACTIVE.value)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    cooperative = relationship("User", foreign_keys=[cooperative_id])
    farmer = relationship("User", foreign_keys=[farmer_id])


class Farm(Base):
    __tablename__ = "farms"

    id = Column(Integer, primary_key=True, index=True)
    owner_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(150), nullable=False)
    region = Column(String(60), nullable=False)
    locality = Column(String(150), nullable=True)
    size_hectares = Column(Float, nullable=False)
    soil_type = Column(String(80), nullable=True)
    water_source = Column(String(80), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    owner = relationship("User", back_populates="farms")
    crops = relationship("CropRecord", back_populates="farm", cascade="all, delete-orphan")
    activities = relationship("FarmActivity", back_populates="farm", cascade="all, delete-orphan")
    inventory = relationship("InventoryItem", back_populates="farm", cascade="all, delete-orphan")
    listings = relationship("ProduceListing", back_populates="farm", cascade="all, delete-orphan")


class CropRecord(Base):
    __tablename__ = "crop_records"

    id = Column(Integer, primary_key=True, index=True)
    farm_id = Column(Integer, ForeignKey("farms.id", ondelete="CASCADE"), nullable=False, index=True)
    crop = Column(String(80), nullable=False)
    variety = Column(String(80), nullable=True)
    area_hectares = Column(Float, nullable=False)
    planting_date = Column(Date, nullable=True)
    expected_harvest_date = Column(Date, nullable=True)
    actual_harvest_date = Column(Date, nullable=True)
    harvest_quantity_kg = Column(Float, nullable=True)
    status = Column(String(20), nullable=False, default=CropStatus.PLANNED.value)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    farm = relationship("Farm", back_populates="crops")
    activities = relationship("FarmActivity", back_populates="crop_record")


class FarmActivity(Base):
    __tablename__ = "farm_activities"

    id = Column(Integer, primary_key=True, index=True)
    farm_id = Column(Integer, ForeignKey("farms.id", ondelete="CASCADE"), nullable=False, index=True)
    crop_id = Column(Integer, ForeignKey("crop_records.id", ondelete="SET NULL"), nullable=True)
    activity_type = Column(String(30), nullable=False, default=ActivityType.OTHER.value)
    activity_date = Column(Date, nullable=False)
    status = Column(String(20), nullable=False, default=ActivityStatus.PLANNED.value)
    quantity_kg = Column(Float, nullable=True)  # harvest quantity when type is HARVESTING
    cost_xaf = Column(Float, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    farm = relationship("Farm", back_populates="activities")
    crop_record = relationship("CropRecord", back_populates="activities")


class InventoryItem(Base):
    __tablename__ = "inventory_items"

    id = Column(Integer, primary_key=True, index=True)
    farm_id = Column(Integer, ForeignKey("farms.id", ondelete="CASCADE"), nullable=False, index=True)
    item_type = Column(String(20), nullable=False, default=InventoryType.INPUT.value)
    name = Column(String(150), nullable=False)
    quantity = Column(Float, nullable=False, default=0)
    unit = Column(String(20), nullable=False, default="kg")
    notes = Column(Text, nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    farm = relationship("Farm", back_populates="inventory")


class ProduceListing(Base):
    __tablename__ = "produce_listings"

    id = Column(Integer, primary_key=True, index=True)
    farm_id = Column(Integer, ForeignKey("farms.id", ondelete="CASCADE"), nullable=False, index=True)
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    crop = Column(String(80), nullable=False, index=True)
    title = Column(String(150), nullable=False)
    description = Column(Text, nullable=True)
    quantity_kg = Column(Float, nullable=False)
    asking_price_xaf_per_kg = Column(Float, nullable=False)  # seller-set asking price, not a market price
    quality_notes = Column(String(200), nullable=True)
    available_from = Column(Date, nullable=True)
    status = Column(String(20), nullable=False, default=ListingStatus.ACTIVE.value, index=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    farm = relationship("Farm", back_populates="listings")
    enquiries = relationship("Enquiry", back_populates="listing", cascade="all, delete-orphan")


class Enquiry(Base):
    __tablename__ = "enquiries"

    id = Column(Integer, primary_key=True, index=True)
    listing_id = Column(Integer, ForeignKey("produce_listings.id", ondelete="CASCADE"), nullable=False, index=True)
    buyer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    quantity_kg = Column(Float, nullable=False)
    message = Column(Text, nullable=True)
    buyer_contact = Column(String(80), nullable=True)
    status = Column(String(20), nullable=False, default=EnquiryStatus.NEW.value)
    seller_response = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    listing = relationship("ProduceListing", back_populates="enquiries")
    buyer = relationship("User", foreign_keys=[buyer_id])


class InvestmentPlan(Base):
    __tablename__ = "investment_plans"

    id = Column(Integer, primary_key=True, index=True)
    investor_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(150), nullable=False)
    crop = Column(String(30), nullable=False)
    region = Column(String(60), nullable=False)
    locality = Column(String(150), nullable=True)
    land_size_ha = Column(Float, nullable=False)
    budget_xaf = Column(Float, nullable=False)
    irrigation = Column(String(20), nullable=False, default="unknown")  # yes | no | unknown
    land_tenure = Column(String(20), nullable=False, default="unknown")  # owned | leased | unknown
    soil_tested = Column(String(20), nullable=False, default="unknown")  # yes | no | unknown
    has_buyer = Column(String(20), nullable=False, default="unknown")    # yes | no | unknown
    expected_price_xaf_per_kg = Column(Float, nullable=True)  # investor-supplied, optional
    planting_month = Column(Integer, nullable=True)
    notes = Column(Text, nullable=True)
    status = Column(String(20), nullable=False, default="DRAFT")
    calculation = Column(JSON, nullable=True)   # computed by application code
    ai_content = Column(JSON, nullable=True)    # AI-drafted explanations
    ai_provider = Column(String(40), nullable=True)
    language = Column(String(5), nullable=False, default="en")
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    investor = relationship("User", back_populates="plans")
