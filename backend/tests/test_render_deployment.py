"""Isolated tests for deployment configuration and public frontend routing."""

from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.core.frontend import install_frontend_routes
from app.render_start import configure_environment


class FrontendRoutesTests(unittest.TestCase):
    def setUp(self):
        self.storage = TemporaryDirectory()
        self.addCleanup(self.storage.cleanup)
        self.root = Path(self.storage.name)
        self.dist = self.root / "dist"
        self.dist.mkdir()
        (self.dist / "assets").mkdir()
        (self.dist / "index.html").write_text("<html>PromptPilot</html>")
        (self.dist / "assets" / "index.js").write_text("console.log('app')")
        (self.root / "secret.txt").write_text("private-file")
        app = FastAPI()

        @app.get("/api/v1/example")
        def example():
            return {"value": "API still functions"}

        @app.get("/health")
        def health():
            return {"status": "healthy"}

        install_frontend_routes(app, self.dist)
        self.client = TestClient(app)
        self.addCleanup(self.client.close)

    def test_known_spa_routes(self):
        for route in ("/", "/login", "/register", "/tasks", "/chat",
                      "/agents", "/history", "/history/" + "a" * 32,
                      "/files", "/settings"):
            with self.subTest(route=route):
                response = self.client.get(route)
                self.assertEqual(response.status_code, 200)
                self.assertIn("PromptPilot", response.text)
                self.assertEqual(response.headers["cache-control"], "no-store")

    def test_assets_are_served(self):
        response = self.client.get("/assets/index.js")
        self.assertEqual(response.status_code, 200)
        self.assertIn("console.log", response.text)

    def test_api_and_health_unchanged(self):
        self.assertEqual(self.client.get("/api/v1/example").json(),
                         {"value": "API still functions"})
        self.assertEqual(self.client.get("/health").json(), {"status": "healthy"})

    def test_unknown_api_paths_return_json_404(self):
        result = self.client.get("/api/v1/not-present")
        self.assertEqual(result.status_code, 404)
        self.assertEqual(result.json()["detail"], "Not Found")

    def test_private_paths_not_exposed(self):
        for route in ("/outputs/private.pdf", "/uploads/sample.csv",
                      "/.env", "/secret.txt", "/app/main.py",
                      "/assets/missing.js", "/assets/%2e%2e/%2e%2e/secret.txt"):
            with self.subTest(route=route):
                result = self.client.get(route)
                self.assertEqual(result.status_code, 404)
                self.assertNotIn("private-file", result.text)

    def test_missing_build_rejected(self):
        with self.assertRaises((RuntimeError, FileNotFoundError)):
            install_frontend_routes(FastAPI(), self.root / "missing")


class RenderConfigTests(unittest.TestCase):
    def setUp(self):
        self.storage = TemporaryDirectory()
        self.addCleanup(self.storage.cleanup)
        self.env = {
            "RENDER_EXTERNAL_URL": "https://promptpilot-demo.onrender.com",
            "DATABASE_NAME": "promptpilot_render_demo",
            "MONGODB_URI": "test-only-value",
            "GROQ_API_KEY": "test-only-value",
            "TAVILY_API_KEY": "test-only-value",
            "PROMPTPILOT_FRONTEND_DIST": self.storage.name,
            "PORT": "10000",
        }

    def test_derives_origin_and_secure_defaults(self):
        self.assertEqual(configure_environment(self.env), 10000)
        self.assertEqual(self.env["AUTH_ALLOWED_ORIGINS"],
                         self.env["RENDER_EXTERNAL_URL"])
        self.assertEqual(self.env["AUTH_COOKIE_SECURE"], "true")
        self.assertEqual(self.env["AUTH_REGISTRATION_ENABLED"], "false")
        self.assertEqual(self.env["MONGODB_DATABASE"], self.env["DATABASE_NAME"])

    def test_rejects_wrong_origin(self):
        self.env["AUTH_ALLOWED_ORIGINS"] = "https://wrong.example.com"
        with self.assertRaises(RuntimeError):
            configure_environment(self.env)

    def test_insecure_or_wildcard_origin_rejected(self):
        for value in ("http://example.com", "https://*.example.com",
                      "https://example.com/login", ""):
            with self.subTest(value=value):
                with self.assertRaises(RuntimeError):
                    configure_environment({**self.env, "RENDER_EXTERNAL_URL": value})

    def test_registration_must_stay_disabled(self):
        self.env["AUTH_REGISTRATION_ENABLED"] = "true"
        with self.assertRaises(RuntimeError):
            configure_environment(self.env)

    def test_insecure_cookies_rejected(self):
        self.env["AUTH_COOKIE_SECURE"] = "false"
        with self.assertRaises(RuntimeError):
            configure_environment(self.env)

    def test_demo_database_required(self):
        self.env["DATABASE_NAME"] = "promptpilot"
        with self.assertRaises(RuntimeError):
            configure_environment(self.env)

    def test_placeholder_or_missing_keys_rejected(self):
        for key in ("MONGODB_URI", "GROQ_API_KEY", "TAVILY_API_KEY"):
            with self.subTest(key=key):
                with self.assertRaises(RuntimeError):
                    configure_environment({**self.env, key: "REPLACE_ME"})

    def test_missing_frontend_path_rejected(self):
        self.env["PROMPTPILOT_FRONTEND_DIST"] = ""
        with self.assertRaises(RuntimeError):
            configure_environment(self.env)


if __name__ == "__main__":
    unittest.main()
