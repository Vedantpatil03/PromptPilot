"""Render HTTPS proxy middleware."""

import ipaddress

from starlette.responses import JSONResponse


_PRIVATE_NETWORKS = tuple(
    ipaddress.ip_network(cidr)
    for cidr in (
        "127.0.0.1/32",
        "10.0.0.0/8",
        "172.16.0.0/12",
        "192.168.0.0/16",
    )
)


def _private_peer(client):
    if not client:
        return False

    try:
        address = ipaddress.ip_address(client[0])

        if isinstance(address, ipaddress.IPv6Address):
            if address.ipv4_mapped:
                address = address.ipv4_mapped

    except (ValueError, TypeError):
        return False

    return any(
        address in network
        for network in _PRIVATE_NETWORKS
    )


class RenderHttpsMiddleware:

    def __init__(self, app, expected_host: str):
        self.app = app

        self.expected_hosts = {
            expected_host.lower().encode("ascii"),
            (expected_host.lower() + ":443").encode("ascii"),
        }

        print(
            "[RENDER HTTPS] Diagnostic middleware initialized.",
            flush=True,
        )

    async def __call__(self, scope, receive, send):

        if scope["type"] != "http":
            return await self.app(scope, receive, send)

        headers = scope.get("headers", ())

        hosts = [
            value.lower()
            for name, value in headers
            if name.lower() == b"host"
        ]

        proto = [
            value.strip().lower()
            for name, value in headers
            if name.lower() == b"x-forwarded-proto"
        ]

        expected_host = (
            len(hosts) == 1
            and hosts[0] in self.expected_hosts
        )

        private_peer = _private_peer(scope.get("client"))
        original_http = scope.get("scheme") == "http"

        if (
            original_http
            and expected_host
            and private_peer
            and proto == [b"https"]
        ):
            scope = {**scope, "scheme": "https"}

        path = scope.get("path", "")

        # Safe diagnostics: no passwords, cookies,
        # API keys, or session tokens are logged.
        if path == "/api/v1/auth/me":
            print(
                "[RENDER HTTPS] "
                f"original_http={original_http} "
                f"host_matches={expected_host} "
                f"private_peer={private_peer} "
                f"proto_count={len(proto)} "
                f"proto_https={proto == [b'https']} "
                f"proto_http={proto == [b'http']} "
                f"proto_comma_joined={any(b',' in p for p in proto)} "
                f"final_https={scope.get('scheme') == 'https'}",
                flush=True,
            )

        if (
            path == "/api"
            or path.startswith("/api/")
        ) and (
            not expected_host
            or scope.get("scheme") != "https"
        ):
            return await JSONResponse(
                {"detail": "HTTPS is required."},
                status_code=403,
                headers={"Cache-Control": "no-store"},
            )(scope, receive, send)

        return await self.app(scope, receive, send)