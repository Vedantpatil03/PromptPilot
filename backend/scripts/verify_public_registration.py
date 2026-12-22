"""Local-only interactive test that intentionally creates a new test account."""

import getpass
import sys
import httpx


BASE = "http://127.0.0.1:8000"
AUTH = BASE + "/api/v1/auth"


def main() -> int:
    if not sys.stdin.isatty():
        print("Run in an interactive terminal.")
        return 1
    try:
        from app.database.connection import database

        if database.name != "promptpilot":
            print("Use the local promptpilot database. No account was created.")
            return 1

        with httpx.Client(
            timeout=20.0,
            follow_redirects=False,
            trust_env=False,
            headers={"Origin": BASE},
        ) as client:
            status = client.get(AUTH + "/registration/status")
            if status.status_code != 200 or status.json().get("mode") != "verified":
                print("Local backend is not in verified registration mode.")
                return 1
            email = input("Your own email address, not already registered: ").strip()
            name = input("Test user full name: ").strip()
            password = getpass.getpass("New password (at least 8 characters): ")
            confirm = getpass.getpass("Confirm password: ")
            if not 8 <= len(password) <= 128 or password != confirm:
                print("Passwords must match and contain 8-128 characters.")
                return 1
            if input("Create this new local test account? (yes/no): ").strip().lower() != "yes":
                print("Cancelled.")
                return 0
            started = client.post(AUTH + "/registration/start", json={"email": email})
            if started.status_code != 200:
                print(f"Verification start returned HTTP {started.status_code}.")
                return 1
            code = getpass.getpass("Enter the email verification code: ").strip()
            body = {
                "email": email, "full_name": name, "password": password,
                "challenge_id": started.json()["challenge_id"], "code": code,
            }
            completed = client.post(AUTH + "/registration/complete", json=body)
            if completed.status_code != 200 or "set-cookie" in completed.headers:
                print(f"Unexpected completion response HTTP {completed.status_code}.")
                return 1
            replay = client.post(AUTH + "/registration/complete", json=body)
            if replay.status_code != 400:
                print(f"Unexpected replay response HTTP {replay.status_code}.")
                return 1
            login = client.post(AUTH + "/login", json={"email": email, "password": password})
            if login.status_code != 200:
                print(f"Login returned HTTP {login.status_code}. Use an email not already registered.")
                return 1
            me = client.get(AUTH + "/me")
            if me.status_code != 200 or me.json().get("email_verified") is not True:
                print("The logged-in account is not confirmed email-verified.")
                return 1
            client.post(AUTH + "/logout")
    except (httpx.HTTPError, ValueError, KeyError):
        print("Unable to complete local registration test. Check backend status.")
        return 1
    except (EOFError, KeyboardInterrupt):
        print("\nTest stopped. A previously completed account is not deleted.")
        return 1
    except Exception:
        print("Unable to complete local registration test. Check local configuration.")
        return 1
    print("Email verification and account creation successful.")
    print("OTP replay rejected.")
    print("Login and email_verified=True confirmed.")
    print("Test account remains in the local database.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
