FROM node:22-slim AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package.json ./
RUN npm install --frozen-lockfile
COPY frontend/ ./
RUN npm run build

FROM python:3.13-slim AS runner
WORKDIR /app/backend

RUN pip install uv --no-cache-dir

COPY backend/pyproject.toml backend/uv.lock ./
RUN uv sync --frozen

COPY backend/ ./
COPY catalog.json /app/catalog.json
COPY templates/ /app/templates/
COPY --from=frontend-builder /app/frontend/out ./static

RUN mkdir -p /data

EXPOSE 3100

CMD ["uv", "run", "uvicorn", "main:app", "--host", "0.0.0.0", "--port", "3100"]
