"""Run in PromptPilot's backend virtual environment with its dependencies."""

from datetime import datetime, timezone
import unittest
from unittest.mock import Mock, patch
from types import SimpleNamespace

from fastapi import FastAPI
from fastapi.testclient import TestClient
from pymongo.errors import DuplicateKeyError

from app.api.v1.endpoints import verified_registration as api
from app.schemas.verified_registration_schema import VerifiedRegisterRequest
from app.services import verified_registration_service as service
from app.services.otp_service import ChallengeTicket


PREFIX = "/api/v1/auth/registration"
EMAIL = "new.user@example.com"
BODY = {
    "email": EMAIL, "full_name": "Test User", "password": "TestLongPassword123",
    "challenge_id": "A" * 43, "code": "123456",
}


class RegistrationRouteTests(unittest.TestCase):
    def setUp(self):
        app = FastAPI()
        app.include_router(api.router, prefix="/api/v1")
        self.client = TestClient(app, base_url="http://127.0.0.1:8000")
        self.origin = {"Origin": "http://127.0.0.1:8000"}
        # Keep real origin dependency; isolate its settings from local .env.
        self.settings = patch(
            "app.api.v1.dependencies.get_auth_settings",
            return_value=SimpleNamespace(
                cookie_secure=False, allowed_origins=("http://127.0.0.1:8000",)
            ),
        )
        self.settings.start()
        self.addCleanup(self.settings.stop)
        self.mode = patch.object(api, "get_registration_mode", return_value="verified")
        self.mock_mode = self.mode.start()
        self.addCleanup(self.mode.stop)
        self.rate = patch.object(
            api, "consume_rate_limit",
            return_value=SimpleNamespace(allowed=True, retry_after=60),
        )
        self.mock_rate = self.rate.start()
        self.addCleanup(self.rate.stop)
        self.factory = patch.object(api, "build_registration_otp_service")
        self.mock_factory = self.factory.start()
        self.addCleanup(self.factory.stop)

    def test_disabled_rejects_start_before_provider(self):
        self.mock_mode.return_value = "disabled"
        r = self.client.post(PREFIX + "/start", json={"email": EMAIL}, headers=self.origin)
        self.assertEqual(r.status_code, 403)
        self.mock_factory.assert_not_called()
        self.mock_rate.assert_not_called()

    def test_status_and_no_cache(self):
        r = self.client.get(PREFIX + "/status")
        self.assertEqual(r.json(), {"mode": "verified"})
        self.assertEqual(r.headers["cache-control"], "no-store")

    def test_wrong_origin_rejected(self):
        r = self.client.post(
            PREFIX + "/start", json={"email": EMAIL},
            headers={"Origin": "https://untrusted.example.com"},
        )
        self.assertEqual(r.status_code, 403)
        self.mock_factory.assert_not_called()

    def test_rate_limit_blocks_start(self):
        self.mock_rate.return_value = SimpleNamespace(allowed=False, retry_after=120)
        r = self.client.post(PREFIX + "/start", json={"email": EMAIL}, headers=self.origin)
        self.assertEqual(r.status_code, 429)
        self.assertEqual(r.headers["retry-after"], "120")
        self.mock_factory.assert_not_called()

    def test_start_returns_ticket_only(self):
        self.mock_factory.return_value.issue.return_value = ChallengeTicket("A" * 43, 598, 58)
        r = self.client.post(PREFIX + "/start", json={"email": EMAIL}, headers=self.origin)
        self.assertEqual(r.status_code, 200)
        self.assertEqual(set(r.json()), {"challenge_id", "expires_in", "resend_after"})
        self.assertNotIn("set-cookie", r.headers)

    def test_invalid_code_cannot_create_account(self):
        self.mock_factory.return_value.verify_and_consume.return_value = False
        with patch.object(service, "_insert_verified_user") as insert:
            r = self.client.post(PREFIX + "/complete", json=BODY, headers=self.origin)
        self.assertEqual(r.status_code, 400)
        insert.assert_not_called()

    def test_valid_code_can_create_without_session(self):
        self.mock_factory.return_value.verify_and_consume.return_value = True
        with patch.object(service, "_insert_verified_user") as insert:
            r = self.client.post(PREFIX + "/complete", json=BODY, headers=self.origin)
        self.assertEqual(r.status_code, 200)
        self.assertNotIn("set-cookie", r.headers)
        self.assertNotIn(BODY["password"], r.text)
        self.assertNotIn(BODY["code"], r.text)
        insert.assert_called_once()

    def test_unexpected_field_never_echoes_credentials(self):
        r = self.client.post(
            PREFIX + "/complete",
            json={**BODY, "email_verified": True},
            headers=self.origin,
        )
        self.assertEqual(r.status_code, 422)
        self.assertNotIn(BODY["password"], r.text)
        self.assertNotIn(BODY["code"], r.text)
        self.mock_factory.assert_not_called()


class VerifiedInsertTests(unittest.TestCase):
    def test_new_account_created_with_verified_email_and_user_role(self):
        payload = VerifiedRegisterRequest(**BODY)
        users = Mock()
        with patch("app.core.security.hash_password", return_value="$argon2id$fake-test-hash"), \
             patch("app.database.collections.get_users_collection", return_value=users):
            service._insert_verified_user(payload)
        record = users.insert_one.call_args.args[0]
        self.assertTrue(record["email_verified"])
        self.assertTrue(record["is_active"])
        self.assertEqual(record["role"], "user")
        self.assertEqual(record["registration_method"], "email_otp")
        self.assertNotIn("code", record)
        self.assertNotIn("challenge_id", record)
        self.assertNotIn("password", record)
        users.update_one.assert_not_called()

    def test_duplicate_existing_account_is_not_updated(self):
        payload = VerifiedRegisterRequest(**BODY)
        users = Mock()
        users.insert_one.side_effect = DuplicateKeyError("duplicate")
        with patch("app.core.security.hash_password", return_value="$argon2id$fake-test-hash"), \
             patch("app.database.collections.get_users_collection", return_value=users):
            service._insert_verified_user(payload)
        users.update_one.assert_not_called()
        users.replace_one.assert_not_called()
        users.delete_one.assert_not_called()


if __name__ == "__main__":
    unittest.main()
