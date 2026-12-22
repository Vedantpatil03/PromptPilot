"""Interactive, explicitly authorized delivery test; does not create accounts."""

import sys

from app.core.email_config import EmailConfigurationError, load_email_settings, validate_email_address
from app.services.email_service import BrevoEmailSender, EmailDeliveryError


def main() -> int:
    if not sys.stdin.isatty():
        print("Use an interactive terminal to send the test email.")
        return 1

    try:
        settings = load_email_settings()
        recipient = validate_email_address(input("Your own email address: ").strip())
        confirm = input("Send one non-sensitive test email to this address? (yes/no): ")
        if confirm.strip().lower() != "yes":
            print("Cancelled. No email sent.")
            return 0
        BrevoEmailSender(settings).send_test_email(recipient)
    except (EmailConfigurationError, EmailDeliveryError) as error:
        print(str(error))
        return 1
    except (KeyboardInterrupt, EOFError):
        print("\nCancelled.")
        return 1

    print("Brevo accepted the test email. Check your inbox and spam folder.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
