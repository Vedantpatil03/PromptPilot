"""Email-bound, single-use account recovery requests."""

from pydantic import BaseModel, Field, SecretStr

from app.schemas.auth_schema import EmailRequest, MIN_PASSWORD_LENGTH, MAX_PASSWORD_LENGTH


class PasswordResetRequest(EmailRequest):
    challenge_id: str = Field(min_length=43, max_length=43, pattern=r"^[A-Za-z0-9_-]{43}$")
    code: SecretStr = Field(min_length=6, max_length=6)
    password: SecretStr = Field(min_length=MIN_PASSWORD_LENGTH, max_length=MAX_PASSWORD_LENGTH)


class PasswordResetStatus(BaseModel):
    enabled: bool
