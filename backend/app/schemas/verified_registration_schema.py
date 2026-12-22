"""Validated payloads for the optional email-verified account flow."""

from typing import Literal
from pydantic import BaseModel, Field, SecretStr

from app.schemas.auth_schema import RegisterRequest


class VerifiedRegisterRequest(RegisterRequest):
    challenge_id: str = Field(
        min_length=43, max_length=43, pattern=r"^[A-Za-z0-9_-]{43}$",
    )
    code: SecretStr = Field(min_length=6, max_length=6)


class RegistrationModeResponse(BaseModel):
    mode: Literal["disabled", "local", "verified"]


class RegistrationChallengeResponse(BaseModel):
    challenge_id: str
    expires_in: int
    resend_after: int
