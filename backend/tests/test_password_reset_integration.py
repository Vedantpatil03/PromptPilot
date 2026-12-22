"""Real route/schema/session dependencies, mocked database and email provider."""

from types import SimpleNamespace
from unittest import TestCase
from unittest.mock import patch, Mock

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api.v1.dependencies import require_safe_auth_transport, require_trusted_origin
from app.api.v1.endpoints import password_reset as route
from app.services import auth_service, password_reset_service
from app.database.repositories import session_repository

EMAIL = "person@example.com"
ID = "A" * 43
BODY = {"email": EMAIL, "challenge_id": ID, "code": "012345", "password": "a new password"}


class ResetApiTests(TestCase):
    def setUp(self):
        app = FastAPI()
        app.include_router(route.router, prefix="/api/v1")
        app.dependency_overrides[require_safe_auth_transport] = lambda: None
        app.dependency_overrides[require_trusted_origin] = lambda: None
        self.client = TestClient(app)
        self.addCleanup(self.client.close)
        self.mode = self.mock(route, "password_reset_enabled", return_value=True)
        self.rate = self.mock(route, "consume_rate_limit", return_value=SimpleNamespace(allowed=True, retry_after=60))
        self.factory = self.mock(route, "build_password_reset_otp_service")
        self.service = self.mock(route, "complete_password_reset")
        self.factory.return_value.issue.return_value = SimpleNamespace(challenge_id=ID, expires_in=599, resend_after=59)

    def mock(self, module, attr, **kwargs):
        p = patch.object(module, attr, **kwargs)
        m = p.start()
        self.addCleanup(p.stop)
        return m

    def post(self, ending, data):
        return self.client.post("/api/v1/auth/password-reset/" + ending, json=data)

    def test_status_default_and_no_store(self):
        self.mode.return_value = False
        r = self.client.get("/api/v1/auth/password-reset/status")
        self.assertEqual(r.json(), {"enabled": False})
        self.assertEqual(r.headers["cache-control"], "no-store")

    def test_disabled_rejects_start_and_complete(self):
        self.mode.return_value = False
        self.assertEqual(self.post("start", {"email": EMAIL}).status_code, 403)
        self.assertEqual(self.post("complete", BODY).status_code, 403)
        self.rate.assert_not_called()
        self.factory.assert_not_called()

    def test_start_returns_ticket_not_code(self):
        r = self.post("start", {"email": EMAIL})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(set(r.json()), {"challenge_id", "expires_in", "resend_after"})
        self.factory.return_value.issue.assert_called_once_with(EMAIL)

    def test_limited_before_email_work(self):
        self.rate.return_value = SimpleNamespace(allowed=False, retry_after=29)
        r = self.post("start", {"email": EMAIL})
        self.assertEqual(r.status_code, 429)
        self.assertEqual(r.headers["retry-after"], "29")
        self.factory.assert_not_called()

    def test_complete_no_automatic_session(self):
        r = self.post("complete", BODY)
        self.assertEqual(r.status_code, 200)
        self.assertNotIn("set-cookie", r.headers)
        self.assertEqual(set(r.json()), {"message"})
        self.service.assert_called_once()

    def test_invalid_otp_generic_error(self):
        self.service.side_effect = password_reset_service.InvalidPasswordResetCode("bad")
        r = self.post("complete", BODY)
        self.assertEqual(r.status_code, 400)

    def test_validation_never_echoes_password(self):
        r = self.post("complete", {**BODY, "password": "secret"})
        self.assertEqual(r.status_code, 422)
        self.assertNotIn("secret", r.text)
        self.service.assert_not_called()


class CredentialEpochTests(TestCase):
    def setUp(self):
        self.user = {"user_id": "test-user", "is_active": True, "credential_epoch": "new-epoch", "password_hash": "$argon2id$test"}
        for name, value in (
            ("get_active_session", {"user_id": "test-user"}),
            ("get_user_by_id", self.user),
            ("serialize_user_document", "public-user"),
        ):
            p = patch.object(auth_service, name, return_value=value)
            setattr(self, name, p.start())
            self.addCleanup(p.stop)

    def test_legacy_session_rejected_after_reset(self):
        with self.assertRaises(auth_service.InvalidSessionError):
            auth_service.get_session_user("old")

    def test_pre_reset_epoch_session_rejected(self):
        self.get_active_session.return_value["credential_epoch"] = "older"
        with self.assertRaises(auth_service.InvalidSessionError):
            auth_service.get_session_user("old")

    def test_new_epoch_session_is_accepted(self):
        self.get_active_session.return_value["credential_epoch"] = "new-epoch"
        self.assertEqual(auth_service.get_session_user("new"), "public-user")

    def test_old_accounts_are_compatible(self):
        del self.user["credential_epoch"]
        self.assertEqual(auth_service.get_session_user("legacy"), "public-user")

    def test_login_uses_epoch_of_verified_credentials(self):
        payload = SimpleNamespace(email=EMAIL, password=SimpleNamespace(get_secret_value=lambda: "new password"))
        with patch.object(auth_service, "get_user_by_email", return_value=self.user), \
             patch.object(auth_service, "verify_password", return_value=True), \
             patch.object(auth_service, "mark_user_login", return_value=True), \
             patch.object(auth_service, "create_session") as create:
            auth_service.login_user(payload)
            create.assert_called_once_with("test-user", credential_epoch="new-epoch")

    @patch.object(session_repository, "get_auth_sessions_collection")
    def test_new_session_stores_epoch(self, collection):
        session_repository.create_session("test-user", credential_epoch="new-epoch")
        self.assertEqual(collection.return_value.insert_one.call_args.args[0]["credential_epoch"], "new-epoch")

    @patch("app.database.collections.get_users_collection")
    @patch("app.core.security.hash_password", return_value="$argon2id$new")
    def test_reset_updates_only_existing_verified_active_user(self, hash_mock, collection):
        collection.return_value.find_one.return_value = self.user
        password_reset_service.replace_verified_password(EMAIL, "new password")
        query, update = collection.return_value.update_one.call_args.args
        self.assertEqual(query["email"], EMAIL)
        self.assertTrue(query["email_verified"])
        self.assertTrue(query["is_active"])
        self.assertEqual(query["password_hash"], "$argon2id$test")
        self.assertEqual(query["credential_epoch"], "new-epoch")
        self.assertEqual(update["$set"]["password_hash"], "$argon2id$new")
        self.assertNotEqual(update["$set"]["credential_epoch"], "new-epoch")
        self.assertFalse(collection.return_value.update_one.call_args.kwargs["upsert"])

    @patch("app.database.collections.get_users_collection")
    @patch("app.core.security.hash_password", return_value="$argon2id$new")
    def test_missing_or_unverified_account_does_not_update(self, hash_mock, collection):
        collection.return_value.find_one.return_value = None
        password_reset_service.replace_verified_password(EMAIL, "new password")
        collection.return_value.update_one.assert_not_called()
        self.assertTrue(collection.return_value.find_one.call_args.args[0]["email_verified"])
