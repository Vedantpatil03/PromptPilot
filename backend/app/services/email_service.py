"""Brevo HTTPS delivery adapter. No public endpoints or credential changes."""

import re

import httpx

from app.core.email_config import EmailSettings, validate_email_address


_BREVO_ENDPOINT = "https://api.brevo.com/v3/smtp/email"
_OTP_FORMAT = re.compile(r"[0-9]{6}", re.ASCII)


class EmailDeliveryError(RuntimeError):
    """A transactional email could not be submitted successfully."""


class BrevoEmailSender:
    def __init__(
        self,
        settings: EmailSettings,
        *,
        transport: httpx.BaseTransport | None = None,
    ):
        self._settings = settings
        # Dependency injection allows deterministic tests with no real email.
        self._transport = transport

    def _send(self, recipient: str, subject: str, content: str) -> None:
        recipient = validate_email_address(recipient)
        settings = self._settings
        payload = {
            "sender": {"name": settings.from_name, "email": settings.from_address},
            "to": [{"email": recipient}],
            "subject": subject,
            "textContent": content,
        }

        try:
            # The endpoint is fixed. Never forward credentials to a redirect.
            with httpx.Client(
                timeout=httpx.Timeout(10.0, connect=5.0),
                follow_redirects=False,
                trust_env=False,
                transport=self._transport,
            ) as client:
                response = client.post(
                    _BREVO_ENDPOINT,
                    headers={"api-key": settings.api_key, "accept": "application/json"},
                    json=payload,
                )
        except (httpx.HTTPError, OSError):
            # Do not include provider bodies, credentials, recipient or code.
            raise EmailDeliveryError("Email service connection failed.") from None

        if response.status_code in (401, 403):
            raise EmailDeliveryError("Email provider authorization failed.")
        if response.status_code == 429:
            raise EmailDeliveryError("Email provider rate limit reached.")
        if response.status_code != 201:
            raise EmailDeliveryError("Email provider did not accept the message.")

        try:
            receipt = response.json()
            accepted = isinstance(receipt, dict) and isinstance(receipt.get("messageId"), str) and bool(
                receipt["messageId"].strip()
            )
        except ValueError:
            accepted = False

        if not accepted:
            # An ambiguous response must not trigger automatic duplicate sends.
            raise EmailDeliveryError("Email provider acceptance could not be confirmed.")

    def send_test_email(self, recipient: str) -> None:
        self._send(
            recipient,
            "PromptPilot email delivery test",
            "This is a test message from the PromptPilot email service. "
            "No account has been created and no verification code is required.",
        )

    def send_verification_code(self, recipient: str, code: str) -> None:
        if not isinstance(code, str) or not _OTP_FORMAT.fullmatch(code):
            raise ValueError("Verification code must contain six ASCII digits.")

        self._send(
            recipient,
            "Verify your PromptPilot email address",
            f"Your PromptPilot verification code is: {code}\n\n"
            "Enter it only on the PromptPilot website. "
            "If you did not request this code, you can ignore this message.",
        )
