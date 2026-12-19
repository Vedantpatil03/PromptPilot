"""Unit tests: no MongoDB writes or live connections."""

from datetime import timezone
from unittest.mock import MagicMock, patch

import pytest
from pydantic import ValidationError
from pymongo.errors import DuplicateKeyError

from app.database.collections import ensure_user_indexes
from app.database.models.user import build_user_document, serialize_user_document
from app.database.repositories.user_repository import (
    DuplicateUserError,
    create_user,
    get_user_by_email,
    get_user_by_id,
    mark_user_login,
)
from app.schemas.auth_schema import LoginRequest, RegisterRequest


# A synthetic marker for unit tests only. It is never written to MongoDB
# and must never be used as a real password hash.
TEST_HASH = "$argon2id$unit-test-placeholder"


def registration():
    return RegisterRequest(
        full_name="  Test User  ",
        email="TEST.User@Example.com",
        password="test-only-long-passphrase",
    )


def test_registration_normalizes_fields():
    request = registration()
    assert request.full_name == "Test User"
    assert request.email == "test.user@example.com"
    assert request.password.get_secret_value() == "test-only-long-passphrase"


@pytest.mark.parametrize("field,value", [
    ("full_name", "   "),
    ("email", "invalid-email"),
    ("password", "short7!"),
    ("password", "x" * 129),
])
def test_registration_rejects_invalid_input(field, value):
    data = {
        "full_name": "Test User",
        "email": "test.user@example.com",
        "password": "test-only-long-passphrase",
    }
    data[field] = value

    with pytest.raises(ValidationError):
        RegisterRequest(**data)


def test_registration_accepts_eight_character_password():
    request = RegisterRequest(
        full_name="Test User",
        email="test.user@example.com",
        password="T3st!XyZ",
    )
    assert request.password.get_secret_value() == "T3st!XyZ"


def test_registration_rejects_privilege_and_identity_injection():
    for extra in ({"role": "admin"}, {"user_id": "another-user"}):
        with pytest.raises(ValidationError):
            RegisterRequest(
                full_name="Test User",
                email="test.user@example.com",
                password="test-only-long-passphrase",
                **extra,
            )


def test_login_normalizes_email_without_modifying_password():
    request = LoginRequest(
        email="TEST.User@Example.com",
        password=" leading and trailing spaces ",
    )

    assert request.email == "test.user@example.com"
    assert request.password.get_secret_value() == " leading and trailing spaces "


def test_document_is_private_and_public_response_is_allowlisted():
    request = registration()
    document = build_user_document(request, TEST_HASH)

    assert "password" not in document
    assert document["password_hash"] == TEST_HASH
    assert document["role"] == "user"
    assert document["is_active"] is True
    assert document["email_verified"] is False
    assert document["last_login"] is None
    assert document["created_at"].tzinfo == timezone.utc
    assert document["user_id"] != build_user_document(request, TEST_HASH)["user_id"]

    # Simulate PyMongo returning a naive UTC timestamp and private fields.
    document["created_at"] = document["created_at"].replace(tzinfo=None)
    document["_id"] = "internal-id"
    document["private_value"] = "internal-only"

    public = serialize_user_document(document)
    assert public.created_at.tzinfo == timezone.utc
    assert "password_hash" not in public.model_dump()
    assert "_id" not in public.model_dump()
    assert "private_value" not in public.model_dump()
    assert TEST_HASH not in public.model_dump_json()


def test_plaintext_password_is_rejected_by_builder():
    with pytest.raises(ValueError):
        build_user_document(registration(), "plaintext-password")


@patch("app.database.collections.get_users_collection")
def test_unique_index_definitions(mock_collection):
    ensure_user_indexes()

    calls = mock_collection.return_value.create_index.call_args_list
    assert len(calls) == 2
    for call in calls:
        assert call.kwargs["unique"] is True
    assert {call.args[0][0][0] for call in calls} == {"user_id", "email"}


@patch("app.database.repositories.user_repository.get_users_collection")
def test_repository_duplicate_key_is_handled(mock_collection):
    mock_collection.return_value.insert_one.side_effect = DuplicateKeyError(
        "simulated duplicate"
    )

    with pytest.raises(DuplicateUserError):
        create_user(registration(), TEST_HASH)


@patch("app.database.repositories.user_repository.get_users_collection")
def test_repository_filters_and_login_update(mock_collection):
    collection = mock_collection.return_value
    get_user_by_email("TEST.User@Example.com")
    collection.find_one.assert_called_with(
        {"email": "test.user@example.com"}, {"_id": 0}
    )

    get_user_by_id("test-user-id")
    collection.find_one.assert_called_with(
        {"user_id": "test-user-id"}, {"_id": 0}
    )

    collection.update_one.return_value = MagicMock(matched_count=1)
    assert mark_user_login("test-user-id") is True
    assert collection.update_one.call_args.args[0] == {
        "user_id": "test-user-id", "is_active": True
    }
