import asyncio

from app.api.v1.endpoints.health import health


def test_health() -> None:
    assert asyncio.run(health()) == {"status": "ok"}
