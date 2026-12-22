"""Test Render TLS-edge adaptation while preserving auth/IP boundaries."""

import asyncio
import json
import unittest

from app.core.render_https import RenderHttpsMiddleware


HOST = b"promptpilot-demo.onrender.com"


class RenderHttpsMiddlewareTests(unittest.TestCase):

    def request(
        self,
        *,
        host=HOST,
        proto=b"https",
        client="10.209.27.148",
        path="/api/v1/auth/me",
        scheme="http",
        extra=(),
    ):
        result = {
            "downstream": None,
            "messages": [],
        }

        async def downstream(scope, receive, send):
            result["downstream"] = scope

            await send({
                "type": "http.response.start",
                "status": 200,
                "headers": [],
            })

            await send({
                "type": "http.response.body",
                "body": b"ok",
            })

        async def receive():
            return {
                "type": "http.request",
                "body": b"",
                "more_body": False,
            }

        async def send(message):
            result["messages"].append(message)

        headers = [(b"host", host)]

        if proto is not None:
            headers.append((b"x-forwarded-proto", proto))

        headers.extend(extra)

        scope = {
            "type": "http",
            "scheme": scheme,
            "path": path,
            "method": "GET",
            "headers": headers,
            "client": (client, 12345),
            "http_version": "1.1",
            "server": ("127.0.0.1", 10000),
        }

        middleware = RenderHttpsMiddleware(
            downstream,
            HOST.decode(),
        )

        asyncio.run(middleware(scope, receive, send))

        return result

    def assert_forbidden(self, result):
        self.assertIsNone(result["downstream"])

        self.assertEqual(
            result["messages"][0]["status"],
            403,
        )

        self.assertEqual(
            json.loads(
                result["messages"][1]["body"]
            )["detail"],
            "HTTPS is required.",
        )

    def test_render_private_proxy_recovers_https(self):
        result = self.request()

        self.assertEqual(
            result["downstream"]["scheme"],
            "https",
        )

    def test_forwarded_client_ip_is_not_trusted(self):
        result = self.request(
            extra=((b"x-forwarded-for", b"1.2.3.4"),),
        )

        self.assertEqual(
            result["downstream"]["client"],
            ("10.209.27.148", 12345),
        )

    def test_missing_forwarded_proto_is_rejected(self):
        self.assert_forbidden(
            self.request(proto=None)
        )

    def test_http_forwarded_proto_is_rejected(self):
        self.assert_forbidden(
            self.request(proto=b"http")
        )

    def test_duplicate_forwarded_proto_is_rejected(self):
        self.assert_forbidden(
            self.request(
                extra=((b"x-forwarded-proto", b"http"),),
            )
        )

    def test_comma_joined_forwarded_proto_is_rejected(self):
        self.assert_forbidden(
            self.request(proto=b"https, http")
        )

    def test_public_direct_peer_cannot_spoof_https(self):
        self.assert_forbidden(
            self.request(client="8.8.8.8")
        )

    def test_loopback_host_cannot_bypass_protection(self):
        self.assert_forbidden(
            self.request(host=b"localhost")
        )

    def test_wrong_public_hostname_is_rejected(self):
        self.assert_forbidden(
            self.request(host=b"another.onrender.com")
        )

    def test_health_without_proxy_header_remains_available(self):
        result = self.request(
            host=b"localhost",
            path="/health",
            proto=None,
        )

        self.assertEqual(
            result["messages"][0]["status"],
            200,
        )

    def test_native_https_is_accepted(self):
        result = self.request(
            scheme="https",
            proto=None,
            client="8.8.8.8",
        )

        self.assertEqual(
            result["downstream"]["scheme"],
            "https",
        )

    def test_lifespan_is_forwarded(self):

        async def downstream(scope, receive, send):
            self.assertEqual(
                scope,
                {"type": "lifespan"},
            )

        middleware = RenderHttpsMiddleware(
            downstream,
            HOST.decode(),
        )

        asyncio.run(
            middleware(
                {"type": "lifespan"},
                None,
                None,
            )
        )

    # --------------------------------------------------
    # RENDER LOOPBACK PROXY REGRESSION TESTS
    # --------------------------------------------------

    def test_render_loopback_proxy_recovers_https(self):
        result = self.request(
            client="127.0.0.1",
            extra=((b"x-forwarded-for", b"1.2.3.4"),),
        )

        self.assertEqual(
            result["downstream"]["scheme"],
            "https",
        )

        self.assertEqual(
            result["downstream"]["client"],
            ("127.0.0.1", 12345),
        )

    def test_loopback_without_https_header_is_rejected(self):
        self.assert_forbidden(
            self.request(
                client="127.0.0.1",
                proto=None,
            )
        )

    def test_loopback_with_wrong_host_is_rejected(self):
        self.assert_forbidden(
            self.request(
                client="127.0.0.1",
                host=b"untrusted.example.com",
            )
        )


if __name__ == "__main__":
    unittest.main()