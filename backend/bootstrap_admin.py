"""
Secure CLI command to provision the initial EcoLink AI Administrator account.

Usage:
  1. Interactive mode:
     .\backend\.venv\Scripts\python.exe -m backend.bootstrap_admin

  2. Environment-variable mode (for automated setup):
     $env:ADMIN_NAME="Primary Administrator"
     $env:ADMIN_EMAIL="admin@example.org"
     $env:ADMIN_PASSWORD="StrongPassword123"
     .\backend\.venv\Scripts\python.exe -m backend.bootstrap_admin
"""

import getpass
import os
import sys

from fastapi import HTTPException

try:
    from . import auth, database
except ImportError:
    import auth
    import database


def bootstrap_admin() -> int:
    database.init_db()

    if database.count_admins() > 0:
        print(
            "Error: An Administrator account already exists. "
            "Duplicate Admin creation is blocked.",
            file=sys.stderr,
        )
        return 1

    full_name = os.getenv("ADMIN_NAME", "").strip()
    email = os.getenv("ADMIN_EMAIL", "").strip()
    password = os.getenv("ADMIN_PASSWORD", "")

    if not full_name:
        full_name = input("Admin Full Name: ").strip()
    if not email:
        email = input("Admin Email Address: ").strip()
    if not password:
        password = getpass.getpass("Admin Password (min 8 chars, upper, lower, digit): ")
        confirm = getpass.getpass("Confirm Admin Password: ")
        if password != confirm:
            print("Error: Passwords do not match.", file=sys.stderr)
            return 1

    if len(full_name) < 2:
        print("Error: Full name must be at least 2 characters.", file=sys.stderr)
        return 1

    try:
        normalized_email = auth.validate_email_format(email)
        auth.validate_password_strength(password)
    except HTTPException as exc:
        print(f"Validation error: {exc.detail}", file=sys.stderr)
        return 1

    if database.get_user_by_email(normalized_email):
        print(
            "Error: A user with this email address already exists.",
            file=sys.stderr,
        )
        return 1

    pw_hash = auth.hash_password(password)
    created = database.create_user(
        full_name=full_name,
        email=normalized_email,
        password_hash=pw_hash,
        role="admin",
        must_change_password=False,
    )
    print(
        f"Initial Administrator created successfully: "
        f"id={created['id']} email={created['email']} role={created['role']}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(bootstrap_admin())
