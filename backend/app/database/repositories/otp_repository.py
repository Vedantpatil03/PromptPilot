"""Atomic MongoDB storage for registration verification challenges."""

from datetime import datetime


OTP_COLLECTION_NAME = "registration_otp_challenges"


class OtpCooldownError(Exception):
    """A new challenge cannot be issued until the resend cooldown expires."""


def get_otp_collection():
    from app.database.connection import database
    return database[OTP_COLLECTION_NAME]


def ensure_otp_indexes(collection=None) -> None:
    if collection is None:
        collection = get_otp_collection()
    # MongoDB already enforces uniqueness of _id, our keyed email bucket.
    # TTL cleanup is eventual, so all active queries also check expires_at.
    collection.create_index(
        [("expires_at", 1)],
        name="registration_otp_expiration_ttl",
        expireAfterSeconds=0,
    )


class OtpRepository:
    def __init__(self, collection=None):
        self._collection = get_otp_collection() if collection is None else collection

    def reserve(self, record: dict, now: datetime) -> None:
        # A single atomic replacement invalidates any previous challenge.
        # An existing bucket whose resend_after is in the future cannot match;
        # the attempted upsert then collides with MongoDB's unique _id index.
        try:
            result = self._collection.replace_one(
                {"_id": record["_id"], "resend_after": {"$lte": now}},
                record,
                upsert=True,
            )
        except Exception as error:
            # MongoDB duplicate key (11000) in this one-index upsert is the
            # expected race/cooldown outcome. Re-raise all other failures.
            if getattr(error, "code", None) == 11000:
                raise OtpCooldownError("Wait before requesting another code.") from None
            raise

        if result.matched_count != 1 and result.upserted_id != record["_id"]:
            raise RuntimeError("Could not reserve email verification challenge.")

    def activate(self, bucket: str, challenge_id: str, now: datetime) -> bool:
        result = self._collection.update_one(
            {
                "_id": bucket,
                "challenge_id": challenge_id,
                "status": "pending",
                "expires_at": {"$gt": now},
            },
            {"$set": {"status": "active"}},
        )
        return result.matched_count == 1

    def mark_delivery_failed(self, bucket: str, challenge_id: str) -> None:
        self._collection.update_one(
            {"_id": bucket, "challenge_id": challenge_id, "status": "pending"},
            {"$set": {"status": "delivery_failed"}, "$unset": {"code_digest": ""}},
        )

    def verify_and_consume(
        self, bucket: str, challenge_id: str, code_digest: str, now: datetime,
    ) -> bool:
        active = {
            "_id": bucket,
            "challenge_id": challenge_id,
            "status": "active",
            "expires_at": {"$gt": now},
            "attempts_remaining": {"$gt": 0},
        }

        result = self._collection.update_one(
            {**active, "code_digest": code_digest},
            {
                "$set": {"status": "used", "attempts_remaining": 0},
                "$unset": {"code_digest": ""},
            },
        )
        if result.matched_count == 1:
            # The conditional write both validates and consumes the code.
            return True

        # Only a wrong code against the same still-active challenge can
        # decrement attempts. A consumed/replaced/expired challenge cannot.
        self._collection.update_one(
            {**active, "code_digest": {"$ne": code_digest}},
            {"$inc": {"attempts_remaining": -1}},
        )
        return False
