"""Serve only the built frontend; never expose private task storage."""

from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles


def install_frontend_routes(app: FastAPI, dist_dir: Path) -> None:
    # A missing or incomplete frontend build is a deployment error.
    dist = Path(dist_dir).resolve(strict=True)
    index = dist / "index.html"
    assets = dist / "assets"

    if not dist.is_dir() or not index.is_file() or not assets.is_dir():
        raise RuntimeError("The compiled PromptPilot frontend is missing.")

    # Refuse redirected build paths; this is deployment-owned static content.
    if index.resolve() != index or assets.resolve() != assets:
        raise RuntimeError("Unexpected frontend build path.")

    app.mount("/assets", StaticFiles(directory=assets), name="frontend-assets")

    async def frontend_index() -> FileResponse:
        return FileResponse(
            index,
            media_type="text/html",
            headers={
                "Cache-Control": "no-store",
                "X-Content-Type-Options": "nosniff",
            },
        )

    async def task_details_index(task_id: str) -> FileResponse:
        # The identifier is never used as a local filename. React and the
        # authenticated API still perform task lookup and ownership checks.
        return await frontend_index()

    # Explicit SPA routes keep API 404s as JSON and cannot expose uploads,
    # outputs, source files, .env files or other backend paths.
    for path in (
        "/", "/index.html", "/login", "/register", "/chat", "/tasks",
        "/agents", "/history", "/files", "/settings",
    ):
        app.add_api_route(
            path,
            frontend_index,
            methods=["GET", "HEAD"],
            include_in_schema=False,
        )
    app.add_api_route(
        "/history/{task_id}",
        task_details_index,
        methods=["GET", "HEAD"],
        include_in_schema=False,
    )
