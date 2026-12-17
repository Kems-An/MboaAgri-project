"""
Seed the database with DEMO data (development only).

    python seed_data.py            # add demo data (skips if demo users exist)
    python seed_data.py --reset    # drop all tables first

Demo accounts (password for all: Demo1234):
    admin@mboaagri.demo   ADMIN
    investor@mboaagri.demo, farmer@mboaagri.demo, farmer2@mboaagri.demo,
    coop@mboaagri.demo, buyer@mboaagri.demo

Refuses to run when APP_ENV=production.
"""
import os
import sys
from datetime import date, timedelta

from auth import get_password_hash
from database import Base, SessionLocal, engine
from models import (CooperativeMembership, CropRecord, Enquiry, Farm, FarmActivity, InventoryItem,
                    ProduceListing, User)

DEMO_PASSWORD = "Demo1234"


def main() -> None:
    if os.getenv("APP_ENV", "development").lower() == "production":
        print("Refusing to seed demo data when APP_ENV=production.")
        sys.exit(1)
    if "--reset" in sys.argv:
        Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.query(User).filter(User.email == "farmer@mboaagri.demo").first():
            print("Demo data already present. Use --reset to recreate it.")
            return
        pw = get_password_hash(DEMO_PASSWORD)

        def mk(name, email, role, region, org=None, phone=None, lang="en", code=None):
            u = User(full_name=name, email=email, hashed_password=pw, role=role, region=region,
                     organisation=org, phone=phone, preferred_language=lang, cooperative_code=code)
            db.add(u)
            db.flush()
            return u

        mk("Platform Administrator", "admin@mboaagri.demo", "ADMIN", "Centre")
        mk("Jean-Pierre Nkeng", "investor@mboaagri.demo", "INVESTOR", "Littoral", "Nkeng Agro Capital", "+237 677 000 001", "fr")
        farmer = mk("Marie Tchoumi", "farmer@mboaagri.demo", "FARMER", "West", None, "+237 677 000 002")
        farmer2 = mk("Paul Ewane", "farmer2@mboaagri.demo", "FARMER", "Southwest", None, "+237 677 000 003")
        coop = mk("Bamenda Growers Coop", "coop@mboaagri.demo", "COOPERATIVE", "Northwest", "Bamenda Growers Cooperative", "+237 677 000 004", "en", "COOP-DEMO01")
        buyer = mk("Aminatou Bello", "buyer@mboaagri.demo", "BUYER", "Centre", "Mfoundi Fresh Market", "+237 677 000 005", "fr")

        db.add(CooperativeMembership(cooperative_id=coop.id, farmer_id=farmer.id))

        f1 = Farm(owner_id=farmer.id, name="Ferme Tchoumi", region="West", locality="Bafoussam", size_hectares=3.5,
                  soil_type="Loamy", water_source="Stream")
        f2 = Farm(owner_id=farmer2.id, name="Ewane Plot", region="Southwest", locality="Buea", size_hectares=2.0,
                  soil_type="Volcanic", water_source="Rain-fed")
        f3 = Farm(owner_id=coop.id, name="Coop Demonstration Farm", region="Northwest", locality="Bamenda", size_hectares=5.0,
                  soil_type="Clay-loam", water_source="Borehole")
        db.add_all([f1, f2, f3])
        db.flush()

        today = date.today()
        c1 = CropRecord(farm_id=f1.id, crop="maize", variety="CMS 8704", area_hectares=2.0, planting_date=today - timedelta(days=60),
                        expected_harvest_date=today + timedelta(days=50), status="GROWING")
        c2 = CropRecord(farm_id=f1.id, crop="beans", area_hectares=1.0, planting_date=today - timedelta(days=100),
                        expected_harvest_date=today - timedelta(days=20), actual_harvest_date=today - timedelta(days=18),
                        harvest_quantity_kg=650, status="HARVESTED")
        c3 = CropRecord(farm_id=f3.id, crop="tomatoes", area_hectares=1.5, planting_date=today - timedelta(days=30),
                        expected_harvest_date=today + timedelta(days=60), status="GROWING")
        db.add_all([c1, c2, c3])
        db.flush()

        db.add_all([
            FarmActivity(farm_id=f1.id, crop_id=c1.id, activity_type="LAND_PREPARATION", activity_date=today - timedelta(days=70), status="DONE"),
            FarmActivity(farm_id=f1.id, crop_id=c1.id, activity_type="PLANTING", activity_date=today - timedelta(days=60), status="DONE"),
            FarmActivity(farm_id=f1.id, crop_id=c1.id, activity_type="WEEDING", activity_date=today - timedelta(days=5), status="PLANNED", notes="Second weeding"),
            FarmActivity(farm_id=f1.id, crop_id=c2.id, activity_type="HARVESTING", activity_date=today - timedelta(days=18), status="DONE", quantity_kg=650),
            FarmActivity(farm_id=f3.id, crop_id=c3.id, activity_type="PLANTING", activity_date=today - timedelta(days=30), status="DONE"),
            FarmActivity(farm_id=f3.id, crop_id=c3.id, activity_type="WEEDING", activity_date=today + timedelta(days=7), status="PLANNED"),
        ])
        db.add_all([
            InventoryItem(farm_id=f1.id, item_type="INPUT", name="NPK 20-10-10", quantity=100, unit="kg"),
            InventoryItem(farm_id=f1.id, item_type="INPUT", name="Urea", quantity=0, unit="kg"),
            InventoryItem(farm_id=f1.id, item_type="PRODUCE", name="Dry beans", quantity=400, unit="kg"),
            InventoryItem(farm_id=f3.id, item_type="INPUT", name="Tomato seedlings", quantity=12000, unit="plants"),
        ])
        l1 = ProduceListing(farm_id=f1.id, created_by_id=farmer.id, crop="beans", title="Dry beans – Bafoussam", quantity_kg=400,
                            asking_price_xaf_per_kg=900, quality_notes="Sun-dried, sorted", description="Freshly harvested dry beans.",
                            status="ACTIVE")
        l2 = ProduceListing(farm_id=f3.id, created_by_id=coop.id, crop="tomatoes", title="Fresh tomatoes – Bamenda cooperative",
                            quantity_kg=1500, asking_price_xaf_per_kg=350, status="ACTIVE", available_from=today + timedelta(days=60))
        db.add_all([l1, l2])
        db.flush()
        db.add(Enquiry(listing_id=l1.id, buyer_id=buyer.id, quantity_kg=150, message="Can you deliver to Yaoundé?", buyer_contact=buyer.phone))
        db.commit()
        print("Demo data created. Password for all demo accounts:", DEMO_PASSWORD)
    finally:
        db.close()


if __name__ == "__main__":
    main()
