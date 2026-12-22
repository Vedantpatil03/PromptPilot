# PromptPilot on Render — restricted demo deployment

This batch deploys React and FastAPI under one HTTPS hostname. It is a
controlled demonstration, not a durable production system. The free instance
has 512 MB of memory; local uploads and generated outputs may be lost after
restart, redeployment, or idle spin-down. MongoDB task records can outlive
the corresponding files. Use small, non-sensitive demo uploads and download
results promptly. Persistent, private object storage and workload limits
must be implemented and verified before general public use.

## 1. Apply the files and verify locally

Extract the archive into the PromptPilot repository root. Merge directories;
do not remove existing source files. The only existing source files replaced
are backend/app/main.py and frontend/src/config/appConfig.js. The ordinary
local API root and local frontend development base URL are preserved.

In Windows CMD, from backend with the project's virtual environment active:

```cmd
python -m pytest tests\test_render_deployment.py -q
python -m pytest tests -q -rs
python -m pip check
```

From frontend:

```cmd
node --test
npm run build
npm audit
```

The deployment-only configuration uses the browser origin when building
without VITE_API_URL. Local Vite preview can continue to use a configured
VITE_API_URL if the local API runs separately. The Docker build excludes
local .env files and does not embed backend keys into the frontend.

## 2. Prepare a separate demo database

Use the database name promptpilot_render_demo, not the existing local data.
In MongoDB Atlas create a dedicated database user scoped to readWrite on that
database for Render. Store its connection URI in Render's secret field only.
Use your existing authorized local Atlas connection (or a dedicated demo
connection configured privately) to create a demo account.

In Windows CMD from backend:

```cmd
set DATABASE_NAME=promptpilot_render_demo
python -m scripts.create_demo_user
set DATABASE_NAME=
```

The script refuses other database names, prompts for a password without
echoing it, and will not replace existing accounts. Use a unique strong
password of at least 15 characters. Do not share passwords or actual keys.
Public self-registration remains disabled. The CLI is intentionally not
copied into the production image.

## 3. Commit deployment files

From the repository root:

```cmd
git status --short
git add Dockerfile .dockerignore render.yaml backend/app/main.py backend/app/core/frontend.py backend/app/render_start.py backend/scripts/create_demo_user.py backend/tests/test_render_deployment.py frontend/src/config/appConfig.js frontend/src/config/apiBaseUrl.js frontend/tests/production-api-config.test.mjs docs/render-deployment.md
git diff --cached --stat
git commit -m "Prepare restricted Render demo deployment"
git push origin main
```

Review the staged patch and verify that actual .env files are not tracked
before committing. Never commit deployment secrets.

## 4. Deploy one service from the Render Blueprint

In the Render Dashboard, choose New > Blueprint, select the PromptPilot
repository's main branch, and review the included render.yaml. Confirm that
the only service is a Free Docker web service and the region is suitable.
Do not create a separate frontend or backend service. Auto-deploys are
disabled for the initial demo to avoid surprising file loss.

Render prompts for three secret values:
MONGODB_URI (dedicated demo DB user), GROQ_API_KEY and TAVILY_API_KEY.
DATABASE_NAME, AUTH_COOKIE_SECURE and AUTH_REGISTRATION_ENABLED are already
configured. Do not manually set VITE_API_URL or AUTH_ALLOWED_ORIGINS;
the application derives the service's HTTPS origin from RENDER_EXTERNAL_URL
and the React application uses the same browser origin.

If startup fails due to Atlas networking, open the Render service's Connect
> Outbound tab, copy its documented outbound CIDR ranges, and add just those
ranges to the Atlas project's IP access list. These are shared by regional
Render services, not exclusive addresses. Keep TLS and database
authentication enabled; use the restricted demo DB account. Do not use
0.0.0.0/0 as a shortcut. After updating the access list, retry deployment.

The deployment may require adjustments after its first actual Linux Docker
build. The archive contains no real credentials and has not been tested
against a live Render service or the complete repository.

## 5. Verify the live demo

Open the actual Render service URL and /health. Login using the provisioned
demo account. Try a short chat task, a small CSV, a PDF generation, immediate
authenticated download, task deletion, and a second demo account's isolation.
Inspect memory usage and deployment logs. Do not expose real personal or
customer data. API task requests and generated files still use the existing
ownership controls; only /assets and known SPA navigation paths are served
as public frontend content. Unknown routes return API-style 404s when accessed
directly; the React application handles client-side navigation.

Do not disable secure cookies, open registration, or loosen the trusted
origin checks to fix an authentication issue. The runtime does not trust
forwarded IP headers; the IP-based authentication limiter may therefore be
shared across clients behind the Render proxy. This is acceptable for a
small demo only and should be reviewed before wider usage.
