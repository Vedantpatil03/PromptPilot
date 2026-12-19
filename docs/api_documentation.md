# API documentation

The backend exposes OpenAPI documentation at `/docs` when running locally.

- `GET /api/v1/health` checks service availability.
- `POST /api/v1/chat` accepts `{ "message": string }`.
- `GET /api/v1/tasks` lists tasks.
- `POST /api/v1/tasks` creates a task with `title` and `prompt`.
