"""Authentication request and safe response schemas."""

from typing import Annotated, Literal

from pydantic import (
    AwareDatetime,
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    SecretStr,
    StringConstraints,
    field_validator,
)


MIN_PASSWORD_LENGTH = 8
MAX_PASSWORD_LENGTH = 128

FullName = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=100),
]


def normalize_login_email(email: str) -> str:
    """PromptPilot treats email identifiers as case-insensitive."""
    if not isinstance(email, str):
        raise TypeError("Email must be a string.")

    normalized = email.strip().casefold()

    if not normalized or len(normalized) > 254:
        raise ValueError("Email length is invalid.")

    return normalized


class EmailRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", hide_input_in_errors=True)

    email: EmailStr

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return normalize_login_email(value)


class RegisterRequest(EmailRequest):
    full_name: FullName
    password: SecretStr = Field(
        min_length=MIN_PASSWORD_LENGTH,
        max_length=MAX_PASSWORD_LENGTH,
    )


class LoginRequest(EmailRequest):
    password: SecretStr = Field(
        min_length=1,
        max_length=MAX_PASSWORD_LENGTH,
    )


class UserResponse(BaseModel):
    """Allowlisted public account data; never includes credentials."""

    model_config = ConfigDict(extra="forbid")

    user_id: str
    full_name: FullName
    email: EmailStr
    role: Literal["user"]
    is_active: bool
    email_verified: bool
    created_at: AwareDatetime
    updated_at: AwareDatetime
    last_login: AwareDatetime | None = None


class AuthResponse(BaseModel):
    user: UserResponse


class MessageResponse(BaseModel):
    message: str
