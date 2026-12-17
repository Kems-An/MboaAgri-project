"""
Create (or promote) an administrator from the command line.

Administrator accounts can NOT be created through public registration. Use this
script on the server, set ADMIN_EMAIL / ADMIN_PASSWORD for first start-up, or
create further admins from the Administrator dashboard.

Usage (from the backend/ folder):
    python create_admin.py --email admin@example.com --name "Site Admin"
    (the password is requested interactively; or pass --password)
"""
import argparse
import getpass
import sys

from auth import get_password_hash, password_is_strong
from database import Base, SessionLocal, engine
from models import AccountStatus, User, UserRole


def main() -> int:
    ap = argparse.ArgumentParser(description="Create an MboaAgri administrator")
    ap.add_argument("--email", required=True)
    ap.add_argument("--name", default="MboaAgri Administrator")
    ap.add_argument("--password")
    args = ap.parse_args()

    password = args.password or getpass.getpass("Password (min 8 chars, letters + digits): ")
    if not password_is_strong(password):
        print("Password too weak: use at least 8 characters including letters and digits.")
        return 1

    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        email = args.email.strip().lower()
        user = db.query(User).filter(User.email == email).first()
        if user:
            user.role = UserRole.ADMIN.value
            user.status = AccountStatus.ACTIVE.value
            user.hashed_password = get_password_hash(password)
            print(f"Existing account {email} promoted to ADMIN and password updated.")
        else:
            db.add(User(full_name=args.name, email=email, hashed_password=get_password_hash(password),
                        role=UserRole.ADMIN.value, status=AccountStatus.ACTIVE.value))
            print(f"Administrator {email} created.")
        db.commit()
        return 0
    finally:
        db.close()


if __name__ == "__main__":
    sys.exit(main())
