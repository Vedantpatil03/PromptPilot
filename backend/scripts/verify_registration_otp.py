"""Interactive registration OTP smoke test; creates no user or session."""

import getpass
import sys

from app.core.email_config import EmailConfigurationError, validate_email_address
from app.core.otp_security import OtpConfigurationError
from app.database.repositories.otp_repository import OtpCooldownError, ensure_otp_indexes
from app.services.otp_service import OtpDeliveryError, build_registration_otp_service


def main() -> int:
    if not sys.stdin.isatty():
        print("Run this test in an interactive terminal.")
        return 1

    try:
        # Fail before contacting the email provider if a secret is missing.
        service = build_registration_otp_service()
        from app.database.connection import database

        if database.name != "promptpilot":
            print("This smoke test requires the local promptpilot database.")
            print("No OTP was issued. Check your backend DATABASE_NAME configuration.")
            return 1

        email = validate_email_address(input("Your own email address: ").strip())
        confirm = input("Send one real verification code for testing? (yes/no): ")
        if confirm.strip().lower() != "yes":
            print("Cancelled. No OTP issued.")
            return 0

        ensure_otp_indexes()
        ticket = service.issue(email)
        print("Verification email accepted. Check your inbox or spam folder.")
        print(f"Code lifetime: {ticket.expires_in} seconds.")
        code = getpass.getpass("Enter the 6-digit code from your email: ").strip()

        if not service.verify_and_consume(email, ticket.challenge_id, code):
            print("Verification unsuccessful. Check the code and expiry.")
            return 1

        if service.verify_and_consume(email, ticket.challenge_id, code):
            print("ERROR: The code was incorrectly accepted twice.")
            return 1

    except (OtpConfigurationError, EmailConfigurationError, OtpCooldownError, OtpDeliveryError) as error:
        print(str(error))
        return 1
    except (KeyboardInterrupt, EOFError):
        print("\nCancelled.")
        return 1
    except Exception:
        # Never surface database connection strings or submitted credentials.
        print("Unable to complete OTP test. Check local database and email configuration.")
        return 1

    print("OTP verified successfully.")
    print("Replay rejected successfully.")
    print("No account or session was created.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
