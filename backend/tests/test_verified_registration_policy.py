"""Offline policy and service-order tests; no application DB or provider calls."""

import unittest
from types import SimpleNamespace
from unittest.mock import Mock, patch

from app.core.registration_policy import (
    RegistrationConfigurationError, registration_rate_rules, resolve_registration_mode,
)
from app.services import verified_registration_service as service


class RegistrationPolicyTests(unittest.TestCase):
    def test_disabled_by_default(self):
        self.assertEqual(resolve_registration_mode(False, {}), "disabled")

    def test_legacy_mode_is_preserved(self):
        self.assertEqual(resolve_registration_mode(True, {}), "local")

    def test_verified_mode_requires_explicit_flag(self):
        self.assertEqual(
            resolve_registration_mode(False, {"AUTH_PUBLIC_REGISTRATION_ENABLED": "true"}),
            "verified",
        )

    def test_both_registration_modes_are_forbidden(self):
        with self.assertRaises(RegistrationConfigurationError):
            resolve_registration_mode(True, {"AUTH_PUBLIC_REGISTRATION_ENABLED": "true"})

    def test_invalid_flag_is_rejected(self):
        with self.assertRaises(RegistrationConfigurationError):
            resolve_registration_mode(False, {"AUTH_PUBLIC_REGISTRATION_ENABLED": "yes"})

    def test_request_budgets_include_global_and_per_email(self):
        rules = registration_rate_rules(" USER@example.com ", "start")
        self.assertIn(("otp-start-email-day", "user@example.com", 5, 86400), rules)
        self.assertIn(("otp-start-global-day", "all", 40, 86400), rules)

    def test_complete_budgets_are_distinct(self):
        rules = registration_rate_rules("user@example.com", "complete")
        self.assertEqual(rules[0], ("otp-complete-email-10m", "user@example.com", 10, 600))
        self.assertNotIn("otp-start", repr(rules))

    def test_unknown_operation_fails_closed(self):
        with self.assertRaises(ValueError):
            registration_rate_rules("user@example.com", "unknown")


class RegistrationServiceTests(unittest.TestCase):
    def setUp(self):
        self.otp = Mock()
        self.insert = Mock()
        self.payload = SimpleNamespace(
            email="user@example.com", challenge_id="challenge",
            code=SimpleNamespace(get_secret_value=lambda: "123456"),
        )

    def test_invalid_proof_cannot_create_account(self):
        self.otp.verify_and_consume.return_value = False
        with self.assertRaises(service.InvalidRegistrationCodeError):
            service.complete_verified_registration(self.payload, self.otp, insert_user=self.insert)
        self.insert.assert_not_called()

    def test_valid_proof_creates_account_only_after_consumption(self):
        order = []
        self.otp.verify_and_consume.side_effect = lambda *args: order.append("consume") or True
        self.insert.side_effect = lambda payload: order.append("insert")
        service.complete_verified_registration(self.payload, self.otp, insert_user=self.insert)
        self.otp.verify_and_consume.assert_called_once_with("user@example.com", "challenge", "123456")
        self.insert.assert_called_once_with(self.payload)
        self.assertEqual(order, ["consume", "insert"])

    def test_database_failure_after_consumption_is_not_silent(self):
        self.otp.verify_and_consume.return_value = True
        self.insert.side_effect = RuntimeError("database failed")
        with self.assertRaises(RuntimeError):
            service.complete_verified_registration(self.payload, self.otp, insert_user=self.insert)
        self.otp.verify_and_consume.assert_called_once()
        self.insert.assert_called_once()

    def test_disabled_mode_does_not_load_secrets_or_indexes(self):
        with patch.object(service, "get_registration_mode", return_value="disabled"), \
             patch.object(service, "load_otp_key") as key, \
             patch.object(service, "load_email_settings") as email, \
             patch.object(service, "ensure_otp_indexes") as indexes:
            service.initialize_verified_registration()
        key.assert_not_called()
        email.assert_not_called()
        indexes.assert_not_called()

    def test_verified_mode_validates_secrets_and_indexes(self):
        with patch.object(service, "get_registration_mode", return_value="verified"), \
             patch.object(service, "load_otp_key") as key, \
             patch.object(service, "load_email_settings") as email, \
             patch.object(service, "ensure_otp_indexes") as indexes:
            service.initialize_verified_registration()
        key.assert_called_once()
        email.assert_called_once()
        indexes.assert_called_once()


if __name__ == "__main__":
    unittest.main()
