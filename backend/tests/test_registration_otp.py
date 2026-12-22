"""Offline security regression tests; exercise the Mongo query contract."""

import copy
import secrets
import threading
import unittest
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

from app.core.otp_security import (
    OTP_MAX_ATTEMPTS, OTP_RESEND_SECONDS, OTP_TTL_SECONDS,
    OtpConfigurationError, generate_challenge_id, generate_code, load_otp_key,
    registration_bucket, registration_code_digest, valid_challenge_id, valid_code,
)
from app.database.repositories.otp_repository import (
    OtpCooldownError, OtpRepository, ensure_otp_indexes,
)
from app.services.email_service import EmailDeliveryError
from app.services.otp_service import OtpDeliveryError, RegistrationOtpService


FIXED_KEY = bytes(range(32))
EMAIL = "user@example.com"


class DuplicateKey(Exception):
    code = 11000


class AtomicCollection:
    """Small atomic fake for the operations this repository actually uses.

    It does not replace verification against a real MongoDB server.
    """
    def __init__(self):
        self.records = {}
        self.lock = threading.RLock()
        self.indexes = []

    def create_index(self, keys, **opts):
        self.indexes.append((keys, opts))

    def _matches(self, record, query):
        if record is None:
            return False
        for name, expected in query.items():
            actual = record.get(name)
            if isinstance(expected, dict):
                for op, value in expected.items():
                    if op == "$gt":
                        if actual is None or not actual > value:
                            return False
                    elif op == "$lte":
                        if actual is None or not actual <= value:
                            return False
                    elif op == "$ne":
                        if actual == value:
                            return False
                    else:
                        raise AssertionError("Unexpected query operator")
            elif actual != expected:
                return False
        return True

    def replace_one(self, query, replacement, *, upsert=False):
        with self.lock:
            ident = query["_id"]
            current = self.records.get(ident)
            if self._matches(current, query):
                self.records[ident] = copy.deepcopy(replacement)
                return SimpleNamespace(matched_count=1, upserted_id=None)
            if not upsert:
                return SimpleNamespace(matched_count=0, upserted_id=None)
            if ident in self.records:
                raise DuplicateKey()
            self.records[ident] = copy.deepcopy(replacement)
            return SimpleNamespace(matched_count=0, upserted_id=ident)

    def update_one(self, query, update):
        with self.lock:
            ident = query["_id"]
            current = self.records.get(ident)
            if not self._matches(current, query):
                return SimpleNamespace(matched_count=0)
            for name, value in update.get("$set", {}).items():
                current[name] = value
            for name in update.get("$unset", {}):
                current.pop(name, None)
            for name, amount in update.get("$inc", {}).items():
                current[name] += amount
            return SimpleNamespace(matched_count=1)


class FakeSender:
    def __init__(self):
        self.sent = []
        self.fail = False
        self.after_send = None

    def send_verification_code(self, address, code):
        self.sent.append((address, code))
        if self.fail:
            raise EmailDeliveryError("Private provider details")
        if self.after_send:
            self.after_send()


class PrimitiveTests(unittest.TestCase):
    def test_secret_required(self):
        for env in ({}, {"OTP_HMAC_KEY": "bad"}, {"OTP_HMAC_KEY": "00" * 32}):
            with self.assertRaises(OtpConfigurationError):
                load_otp_key(env)

    def test_secret_valid(self):
        self.assertEqual(load_otp_key({"OTP_HMAC_KEY": FIXED_KEY.hex()}), FIXED_KEY)

    def test_generated_code_and_challenge_format(self):
        for _ in range(20):
            self.assertTrue(valid_code(generate_code()))
            self.assertTrue(valid_challenge_id(generate_challenge_id()))
        self.assertFalse(valid_code("１２３４５６"))
        self.assertFalse(valid_challenge_id("short"))

    def test_digest_binding(self):
        first, second = generate_challenge_id(), generate_challenge_id()
        a = registration_code_digest(FIXED_KEY, EMAIL, first, "012345")
        self.assertEqual(len(a), 64)
        self.assertNotEqual(a, registration_code_digest(FIXED_KEY, EMAIL, second, "012345"))
        self.assertNotEqual(a, registration_code_digest(FIXED_KEY, "other@example.com", first, "012345"))
        self.assertNotEqual(a, registration_code_digest(secrets.token_bytes(32), EMAIL, first, "012345"))
        self.assertNotEqual(a, registration_code_digest(FIXED_KEY, EMAIL, first, "012346"))
        self.assertNotEqual(a, registration_bucket(FIXED_KEY, EMAIL))


class OtpTests(unittest.TestCase):
    def setUp(self):
        self.now = datetime(2030, 1, 1, tzinfo=timezone.utc)
        self.collection = AtomicCollection()
        self.repo = OtpRepository(self.collection)
        self.sender = FakeSender()
        self.service = RegistrationOtpService(FIXED_KEY, self.repo, self.sender, clock=lambda: self.now)

    def issue(self, email=EMAIL):
        ticket = self.service.issue(email)
        return ticket, self.sender.sent[-1][1]

    def record(self, email=EMAIL):
        return self.collection.records[registration_bucket(FIXED_KEY, email)]

    def advance(self, seconds):
        self.now += timedelta(seconds=seconds)

    def test_ttl_index(self):
        ensure_otp_indexes(self.collection)
        self.assertEqual(self.collection.indexes, [
            ([("expires_at", 1)], {"name": "registration_otp_expiration_ttl", "expireAfterSeconds": 0}),
        ])

    def test_issue_normalizes_and_keeps_secrets_out_of_ticket_and_db(self):
        ticket, code = self.issue(" USER@example.com ")
        record = self.record()
        self.assertEqual(self.sender.sent[-1][0], EMAIL)
        self.assertEqual(record["status"], "active")
        self.assertEqual(record["attempts_remaining"], 5)
        self.assertEqual(ticket.expires_in, 600)
        self.assertEqual(ticket.resend_after, 60)
        self.assertEqual(set(record), {
            "_id", "challenge_id", "code_digest", "status", "attempts_remaining",
            "created_at", "expires_at", "resend_after",
        })
        self.assertNotIn(EMAIL, repr(record))
        self.assertNotEqual(record["code_digest"], code)
        self.assertEqual(set(ticket.__dict__), {"challenge_id", "expires_in", "resend_after"})

    def test_correct_code_is_consumed_and_replay_rejected(self):
        ticket, code = self.issue()
        self.assertTrue(self.service.verify_and_consume(EMAIL, ticket.challenge_id, code))
        self.assertFalse(self.service.verify_and_consume(EMAIL, ticket.challenge_id, code))
        self.assertEqual(self.record()["status"], "used")
        self.assertNotIn("code_digest", self.record())

    def test_wrong_code_limited_to_five_attempts(self):
        ticket, code = self.issue()
        wrong = "000000" if code != "000000" else "000001"
        for _ in range(OTP_MAX_ATTEMPTS):
            self.assertFalse(self.service.verify_and_consume(EMAIL, ticket.challenge_id, wrong))
        self.assertEqual(self.record()["attempts_remaining"], 0)
        self.assertFalse(self.service.verify_and_consume(EMAIL, ticket.challenge_id, code))
        self.assertEqual(self.record()["attempts_remaining"], 0)

    def test_expiry_checked_even_if_ttl_has_not_deleted_record(self):
        ticket, code = self.issue()
        self.advance(OTP_TTL_SECONDS)
        self.assertIn(registration_bucket(FIXED_KEY, EMAIL), self.collection.records)
        self.assertFalse(self.service.verify_and_consume(EMAIL, ticket.challenge_id, code))

    def test_correct_code_before_expiry(self):
        ticket, code = self.issue()
        self.advance(OTP_TTL_SECONDS - 1)
        self.assertTrue(self.service.verify_and_consume(EMAIL, ticket.challenge_id, code))

    def test_resend_cooldown_no_duplicate_email(self):
        self.issue()
        self.advance(OTP_RESEND_SECONDS - 1)
        with self.assertRaises(OtpCooldownError):
            self.issue()
        self.assertEqual(len(self.sender.sent), 1)

    def test_resend_invalidates_old_challenge(self):
        first, first_code = self.issue()
        self.advance(OTP_RESEND_SECONDS)
        second, second_code = self.issue()
        self.assertNotEqual(first.challenge_id, second.challenge_id)
        self.assertFalse(self.service.verify_and_consume(EMAIL, first.challenge_id, first_code))
        self.assertEqual(self.record()["attempts_remaining"], OTP_MAX_ATTEMPTS)
        self.assertTrue(self.service.verify_and_consume(EMAIL, second.challenge_id, second_code))

    def test_other_email_cannot_use_challenge(self):
        ticket, code = self.issue()
        self.assertFalse(self.service.verify_and_consume("other@example.com", ticket.challenge_id, code))
        self.assertTrue(self.service.verify_and_consume(EMAIL, ticket.challenge_id, code))

    def test_malformed_input_cannot_consume(self):
        ticket, code = self.issue()
        self.assertFalse(self.service.verify_and_consume(EMAIL, "bad", code))
        self.assertFalse(self.service.verify_and_consume(EMAIL, ticket.challenge_id, "bad"))
        self.assertTrue(self.service.verify_and_consume(EMAIL, ticket.challenge_id, code))

    def test_failed_delivery_never_activates_challenge(self):
        self.sender.fail = True
        with self.assertRaises(OtpDeliveryError) as error:
            self.issue()
        self.assertNotIn("Private provider details", str(error.exception))
        record = self.record()
        self.assertEqual(record["status"], "delivery_failed")
        self.assertNotIn("code_digest", record)
        self.assertFalse(self.service.verify_and_consume(
            EMAIL, record["challenge_id"], self.sender.sent[-1][1],
        ))

    def test_pending_challenge_cannot_verify_while_email_sends(self):
        def check_pending():
            record = self.record()
            self.assertEqual(record["status"], "pending")
            self.assertFalse(self.service.verify_and_consume(
                EMAIL, record["challenge_id"], self.sender.sent[-1][1],
            ))
        self.sender.after_send = check_pending
        ticket, code = self.issue()
        self.assertTrue(self.service.verify_and_consume(EMAIL, ticket.challenge_id, code))

    def test_delivery_finishing_after_expiry_is_not_activated(self):
        self.sender.after_send = lambda: self.advance(OTP_TTL_SECONDS)
        with self.assertRaises(OtpDeliveryError):
            self.issue()
        self.assertEqual(self.record()["status"], "pending")

    def test_concurrent_correct_requests_can_succeed_once(self):
        ticket, code = self.issue()
        with ThreadPoolExecutor(max_workers=8) as executor:
            outcomes = list(executor.map(
                lambda _: self.service.verify_and_consume(EMAIL, ticket.challenge_id, code),
                range(12),
            ))
        self.assertEqual(sum(outcomes), 1)

    def test_concurrent_issuance_reserves_once(self):
        def request(_):
            try:
                self.service.issue(EMAIL)
                return True
            except OtpCooldownError:
                return False
        with ThreadPoolExecutor(max_workers=8) as executor:
            results = list(executor.map(request, range(12)))
        self.assertEqual(sum(results), 1)
        self.assertEqual(len(self.sender.sent), 1)

    def test_non_duplicate_database_error_is_not_treated_as_cooldown(self):
        class BrokenCollection:
            def replace_one(self, *args, **kwargs):
                raise RuntimeError("database unavailable")
        service = RegistrationOtpService(FIXED_KEY, OtpRepository(BrokenCollection()), self.sender)
        with self.assertRaises(RuntimeError):
            service.issue(EMAIL)
        self.assertEqual(self.sender.sent, [])


if __name__ == "__main__":
    unittest.main()
