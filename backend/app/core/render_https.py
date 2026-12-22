"""Adapt HTTPS scheme at the Render TLS edge without trusting forwarded IPs.

For the single-service Render demo only. Other services in the same private
network are trusted infrastructure; do not share that network with untrusted
services. Public HTTPS terminates at Render's edge.
"""

import ipaddress

from starlette.responses import JSONResponse

_PRIVATE_NETWORKS = tuple(
    ipaddress.ip_network(cidr)
    for cidr in ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16")
)


def _private_peer(client) -> bool:
    if not client:
        return False
    try:
        address = ipaddress.ip_address(client[0])
        if isinstance(address, ipaddress.IPv6Address) and address.ipv4_mapped:
            address = address.ipv4_mapped
    except (ValueError, TypeError):
        return False
    return any(address in network for network in _PRIVATE_NETWORKS)


class RenderHttpsMiddleware:
    """Recognize the public HTTPS scheme, never rewrite the socket peer."""

    def __init__(self, app, expected_host: str):
        self.app = app
        self.expected_hosts = {
            expected_host.lower().encode("ascii"),
            (expected_host.lower() + ":443").encode("ascii"),
        }

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            # Preserve FastAPI startup/shutdown and other ASGI events.
            return await self.app(scope, receive, send)

        headers = scope.get("headers", ())
        hosts = [value.lower() for name, value in headers if name.lower() == b"host"]
        proto = [value.strip().lower() for name, value in headers
                 if name.lower() == b"x-forwarded-proto"]
        expected_host = len(hosts) == 1 and hosts[0] in self.expected_hosts

        if (
            scope.get("scheme") == "http"
            and expected_host
            and _private_peer(scope.get("client"))
            and proto == [b"https"]
        ):
            # Only adjust the scheme, not the client IP used by rate limits,
            # not the Host, not the Origin, and not session credentials.
            scope = {**scope, "scheme": "https"}

        path = scope.get("path", "")
        if (path == "/api" or path.startswith("/api/")) and (
            not expected_host or scope.get("scheme") != "https"
        ):
            return await JSONResponse(
                {"detail": "HTTPS is required."},
                status_code=403,
                headers={"Cache-Control": "no-store"},
            )(scope, receive, send)

        return await self.app(scope, receive, send)
