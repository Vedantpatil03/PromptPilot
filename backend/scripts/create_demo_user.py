"""Local-only CLI for provisioning a test account in the Render demo DB."""

import getpass
import os
import sys

DEMO_DATABASE = "promptpilot_render_demo"


def main() -> int:
    if os.environ.get("DATABASE_NAME") != DEMO_DATABASE:
        print(f"Set DATABASE_NAME={DEMO_DATABASE} before running this script.")
        return 1
    if not sys.stdin.isatty():
        print("Use an interactive terminal, not piped input.")
        return 1

    full_name = input("Demo account full name: ").strip()
    email = input("Demo account email: ").strip()
    password = getpass.getpass("New demo password (at least 15 characters): ")
    confirmation = getpass.getpass("Confirm password: ")
    if len(password) < 15 or password != confirmation:
        print("Passwords must match and be at least 15 characters.")
        return 1

    try:
        from app.database.connection import database
        from app.database.collections import ensure_auth_indexes
        from app.database.repositories.user_repository import DuplicateUserError
        from app.schemas.auth_schema import RegisterRequest
        from app.services.auth_service import register_user

        if database.name != DEMO_DATABASE:
            print("Unexpected database. No account was created.")
            return 1

        ensure_auth_indexes()
        try:
            register_user(RegisterRequest(
                full_name=full_name, email=email, password=password,
            ))
        except DuplicateUserError:
            print("An account already exists. No existing account was changed.")
            return 1

    except Exception:
        # Avoid printing credentials from validation or connection errors.
        print("Unable to create the demo account. Check inputs and database access.")
        return 1

    print("Demo account created successfully.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
