# syntax=docker/dockerfile:1
# Build the actual React application without requiring Node at runtime.
FROM node:22-bookworm-slim AS frontend-build
WORKDIR /build/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --include=dev
COPY frontend/ ./
RUN npm run build

# Use the Python version already verified locally (3.12).
FROM python:3.12-slim-bookworm AS runtime
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    MPLBACKEND=Agg \
    MPLCONFIGDIR=/tmp/matplotlib \
    OPENBLAS_NUM_THREADS=1 \
    OMP_NUM_THREADS=1 \
    MKL_NUM_THREADS=1 \
    PROMPTPILOT_FRONTEND_DIST=/opt/promptpilot/frontend-dist \
    AUTH_COOKIE_SECURE=true \
    AUTH_REGISTRATION_ENABLED=false \
    DEBUG=false
WORKDIR /opt/promptpilot/backend
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir --prefer-binary -r requirements.txt
COPY backend/app ./app
COPY --from=frontend-build /build/frontend/dist /opt/promptpilot/frontend-dist
# Keep application code read-only to the unprivileged service user.
RUN groupadd --system --gid 10001 promptpilot \
    && useradd --system --uid 10001 --gid 10001 --no-create-home --home-dir /tmp promptpilot \
    && mkdir -p uploads outputs /tmp/matplotlib \
    && chown -R 10001:10001 uploads outputs /tmp/matplotlib \
    && chmod 700 uploads outputs /tmp/matplotlib
USER 10001:10001
EXPOSE 10000
CMD ["python", "-m", "app.render_start"]
