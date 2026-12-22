"""Offline recovery service tests; no database writes or actual email."""

import unittest
from types import SimpleNamespace
from unittest.mock import Mock, patch

from app.core.password_reset_config import password_reset_enabled, password_reset_rate_rules
from app.core.otp_security import registration_bucket, registration_code_digest
from app.services.password_reset_service import (
    derive_reset_otp_key, complete_password_reset, InvalidPasswordResetCode,
    PasswordResetEmailSender,
)


class PasswordResetTests(unittest.TestCase):
    def setUp(self):
        self.otp = Mock()
        self.replace = Mock()
        self.payload = SimpleNamespace(
            email="person@example.com", challenge_id="a" * 43,
            code=SimpleNamespace(get_secret_value=lambda: "012345"),
            password=SimpleNamespace(get_secret_value=lambda: "new passphrase"),
        )

    def test_default_disabled(self):
        self.assertFalse(password_reset_enabled({}))

    def test_flag_validation(self):
        self.assertTrue(password_reset_enabled({"AUTH_PASSWORD_RESET_ENABLED": "true"}))
        with self.assertRaises(ValueError):
            password_reset_enabled({"AUTH_PASSWORD_RESET_ENABLED": "maybe"})

    def test_separate_rate_limit_namespaces(self):
        for action in ("start", "complete"):
            rules = password_reset_rate_rules(" Person@example.com ", action)
            self.assertTrue(all(r[0].startswith("reset-") for r in rules))
            self.assertIn("person@example.com", [r[1] for r in rules])
            self.assertIn("all", [r[1] for r in rules])

    def test_key_is_distinct_and_deterministic(self):
        master = bytes(range(32))
        key = derive_reset_otp_key(master)
        self.assertEqual(len(key), 32)
        self.assertEqual(key, derive_reset_otp_key(master))
        self.assertNotEqual(key, master)
        self.assertNotEqual(registration_bucket(key, self.payload.email),
                            registration_bucket(master, self.payload.email))
        self.assertNotEqual(
            registration_code_digest(key, self.payload.email, self.payload.challenge_id, "012345"),
            registration_code_digest(master, self.payload.email, self.payload.challenge_id, "012345"),
        )

    def test_invalid_key_rejected(self):
        with self.assertRaises(ValueError):
            derive_reset_otp_key(b"short")

    def test_invalid_proof_cannot_change_password(self):
        self.otp.verify_and_consume.return_value = False
        with self.assertRaises(InvalidPasswordResetCode):
            complete_password_reset(self.payload, self.otp, replace_password=self.replace)
        self.replace.assert_not_called()

    def test_proof_consumed_before_password_change(self):
        order = []
        self.otp.verify_and_consume.side_effect = lambda *a: order.append("consume") or True
        self.replace.side_effect = lambda *a: order.append("replace")
        complete_password_reset(self.payload, self.otp, replace_password=self.replace)
        self.otp.verify_and_consume.assert_called_once_with(self.payload.email, self.payload.challenge_id, "012345")
        self.replace.assert_called_once_with(self.payload.email, "new passphrase")
        self.assertEqual(order, ["consume", "replace"])

    def test_replay_cannot_change_password_twice(self):
        self.otp.verify_and_consume.side_effect = [True, False]
        complete_password_reset(self.payload, self.otp, replace_password=self.replace)
        with self.assertRaises(InvalidPasswordResetCode):
            complete_password_reset(self.payload, self.otp, replace_password=self.replace)
        self.replace.assert_called_once()

    def test_failed_write_does_not_retry_consumed_code(self):
        self.otp.verify_and_consume.side_effect = [True, False]
        self.replace.side_effect = RuntimeError("database failed")
        with self.assertRaises(RuntimeError):
            complete_password_reset(self.payload, self.otp, replace_password=self.replace)
        with self.assertRaises(InvalidPasswordResetCode):
            complete_password_reset(self.payload, self.otp, replace_password=self.replace)
        self.replace.assert_called_once()

    def test_recovery_email_has_distinct_purpose(self):
        sender = PasswordResetEmailSender(Mock())
        with patch.object(sender, "_send") as send:
            sender.send_verification_code(self.payload.email, "012345")
            args = send.call_args.args
            self.assertEqual(args[0], self.payload.email)
            self.assertIn("Reset", args[1])
            self.assertIn("012345", args[2])
            with self.assertRaises(ValueError):
                sender.send_verification_code(self.payload.email, "invalid")


if __name__ == "__main__":
    unittest.main()
