"""Email adapter tests: no live provider calls and no database access."""

import json
import unittest

import httpx

from app.core.email_config import EmailConfigurationError, load_email_settings, validate_email_address
from app.services.email_service import BrevoEmailSender, EmailDeliveryError


ENV = {
    "BREVO_API_KEY": "dummy-key-for-tests",
    "EMAIL_FROM_ADDRESS": "sender@example.com",
    "EMAIL_FROM_NAME": "PromptPilot",
}


class EmailConfigTests(unittest.TestCase):
    def test_valid_configuration(self):
        settings = load_email_settings(ENV)
        self.assertEqual(settings.from_address, ENV["EMAIL_FROM_ADDRESS"])
        self.assertNotIn(ENV["BREVO_API_KEY"], repr(settings))

    def test_missing_key_fails(self):
        with self.assertRaises(EmailConfigurationError):
            load_email_settings({})

    def test_placeholder_and_malformed_keys_fail(self):
        for key in ("REPLACE_ME", "bad key", "bad\nkey", "bad\x00key"):
            with self.subTest(key=key):
                with self.assertRaises(EmailConfigurationError):
                    load_email_settings({**ENV, "BREVO_API_KEY": key})

    def test_invalid_sender_fails(self):
        for address in ("sender", "sender@example.com,other@example.com", "a..b@example.com", "x@bad-.com"):
            with self.subTest(address=address):
                with self.assertRaises(EmailConfigurationError):
                    load_email_settings({**ENV, "EMAIL_FROM_ADDRESS": address})

    def test_invalid_name_fails(self):
        with self.assertRaises(EmailConfigurationError):
            load_email_settings({**ENV, "EMAIL_FROM_NAME": "Name\nInjected"})

    def test_single_recipient_validation(self):
        self.assertEqual(validate_email_address("user+test@example.com"), "user+test@example.com")
        for address in ("Name <user@example.com>", "a@example.com\nb@example.com", "a@example.com;b@example.com"):
            with self.assertRaises(EmailConfigurationError):
                validate_email_address(address)


class EmailDeliveryTests(unittest.TestCase):
    def sender(self, handler):
        return BrevoEmailSender(load_email_settings(ENV), transport=httpx.MockTransport(handler))

    def test_fixed_https_endpoint_and_payload(self):
        calls = []

        def handler(request):
            calls.append(request)
            self.assertEqual(str(request.url), "https://api.brevo.com/v3/smtp/email")
            self.assertEqual(request.method, "POST")
            self.assertEqual(request.headers["api-key"], ENV["BREVO_API_KEY"])
            data = json.loads(request.content)
            self.assertEqual(data["to"], [{"email": "user@example.com"}])
            self.assertEqual(data["sender"], {"name": "PromptPilot", "email": "sender@example.com"})
            self.assertIn("123456", data["textContent"])
            self.assertNotIn(ENV["BREVO_API_KEY"], request.content.decode())
            return httpx.Response(201, json={"messageId": "test-id"})

        self.sender(handler).send_verification_code("user@example.com", "123456")
        self.assertEqual(len(calls), 1)

    def test_smoke_message_is_not_an_otp(self):
        def handler(request):
            data = json.loads(request.content)
            self.assertEqual(data["subject"], "PromptPilot email delivery test")
            self.assertIn("No account has been created", data["textContent"])
            return httpx.Response(201, json={"messageId": "test-id"})

        self.sender(handler).send_test_email("user@example.com")

    def test_invalid_otp_never_calls_provider(self):
        sender = self.sender(lambda request: self.fail("Network reached"))
        for code in ("12345", "abcdef", "1234567", "１２３４５６"):
            with self.subTest(code=code):
                with self.assertRaises(ValueError):
                    sender.send_verification_code("user@example.com", code)

    def test_invalid_recipient_never_calls_provider(self):
        sender = self.sender(lambda request: self.fail("Network reached"))
        with self.assertRaises(EmailConfigurationError):
            sender.send_test_email("invalid")

    def test_redirect_not_followed(self):
        calls = []

        def handler(request):
            calls.append(request)
            return httpx.Response(307, headers={"Location": "https://untrusted.example.com/"})

        with self.assertRaises(EmailDeliveryError):
            self.sender(handler).send_test_email("user@example.com")
        self.assertEqual(len(calls), 1)

    def test_provider_errors_redacted(self):
        for status in (400, 401, 403, 429, 500):
            with self.subTest(status=status):
                def handler(request):
                    return httpx.Response(status, text="sensitive provider data dummy-key-for-tests 123456")
                with self.assertRaises(EmailDeliveryError) as error:
                    self.sender(handler).send_verification_code("user@example.com", "123456")
                self.assertNotIn("sensitive", str(error.exception))
                self.assertNotIn(ENV["BREVO_API_KEY"], str(error.exception))
                self.assertNotIn("123456", str(error.exception))

    def test_timeout_fails_without_auto_retry(self):
        calls = []

        def handler(request):
            calls.append(request)
            raise httpx.ReadTimeout("sensitive exception text", request=request)

        with self.assertRaises(EmailDeliveryError) as error:
            self.sender(handler).send_test_email("user@example.com")
        self.assertNotIn("sensitive", str(error.exception))
        self.assertEqual(len(calls), 1)

    def test_invalid_success_response_fails_closed(self):
        for content in ("invalid JSON", "{}", '{"messageId": ""}'):
            with self.subTest(content=content):
                with self.assertRaises(EmailDeliveryError):
                    self.sender(lambda request: httpx.Response(201, text=content)).send_test_email("user@example.com")


if __name__ == "__main__":
    unittest.main()
