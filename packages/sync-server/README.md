# Eunoia sync server

Node-compatible WebSocket sync server for Eunoia. It serves Yjs `sync` and `awareness` protocol messages at `/sync/:roomId`, cursor telemetry as JSON, and REST endpoints at `/api`.

## Local development

```sh
cp .env.example .env
bun install
bun --filter ./packages/sync-server prisma:generate
# When DATABASE_URL points at PostgreSQL, apply migrations once per fresh database:
bun --filter ./packages/sync-server prisma:deploy
bun run dev:sync
```

`DATABASE_URL` and `REDIS_URL` may be omitted for local development and tests. In that mode the server uses an in-memory snapshot store and cursor telemetry is local-only. Production requires PostgreSQL; run the full stack with `docker compose up --build`.

The D2 endpoint forwards `{ source, engine, svg? }` to `D2_COMPILER_URL`. All rooms can use dagre, elk, and tala. Without a configured compiler, development serves a built-in fallback layout (`fallback: true`, deterministic grid parsed from the source) so boards still render; production returns `502 D2_COMPILER_UNAVAILABLE`. Pass `svg: true` to also receive a rendered `svg` document (capped at 2MB) for export/thumbnail use. The Go compiler returns full-fidelity layout JSON: node style (opacity, dash, radius, font size/color, bold/italic/underline, label position, link, tooltip, z-index, container parent/level) and edge routing (arrowheads, endpoint labels, stroke style, label position/percentage, route waypoints, curvature, z-index).

Room images are stored as bytes in Cloudflare R2 with metadata in PostgreSQL. Clients upload directly to R2 via presigned URLs: `POST /api/rooms/:roomId/images/request-upload`, then `POST /api/rooms/:roomId/images/confirm` once the bytes land (the server verifies existence, type, and size before recording metadata). `GET /api/rooms/:roomId/images` lists metadata, `GET .../images/:imageId/url` issues a fresh (signed or public) URL, `GET .../images/:imageId/bytes` streams bytes same-origin for export rasterization (avoids CORS taint and presigned expiry), and `DELETE .../images/:imageId` removes both object and row. Without R2 credentials these endpoints return `503 R2_NOT_CONFIGURED`.

Snapshots accumulate per room and are pruned on every save to the newest `SNAPSHOT_MAX_PER_ROOM` (default 100) plus everything inside the last `SNAPSHOT_RETENTION_DAYS` (default 30); the newest snapshot is always kept. `GET /api/rooms/:roomId/snapshots` lists history newest-first (`limit` 1–100, optional `before` date, no document bytes). `POST /api/rooms/:roomId/snapshots/:snapshotId/restore` rolls the live document back: the pre-restore state is force-flushed first so it stays recoverable, then connected peers are dropped with close code 4100 and must reload to resync (their newer state would otherwise resurrect undone changes).

Rooms accept an optional password (`POST /api/rooms` with `password`, minimum 8 characters, stored as scrypt hash). Locked rooms require an access ticket on every room-scoped endpoint and the sync socket: `POST /api/rooms/:roomId/unlock` exchanges the password for a stateless HMAC ticket (24h by default via `ROOM_TICKET_TTL_SEC`), sent as `Authorization: Bearer` (or `?ticket=`, or `?ticket=` on the `/sync/:roomId` upgrade, which rejects with 401 otherwise). Without `ROOM_TICKET_SECRET` the server generates an ephemeral secret and warns. Open rooms behave exactly as before.

The implementation targets the available Node 20 runtime and uses only Node-compatible APIs. Node 22+ remains the production target from the PRD.

## Auth rate limits

Each client IP gets a separate budget per endpoint per minute. Login, password reset and room unlock allow 10 requests each. Registration and forgot-password allow 5 each. SSO start and callback allow 30 each. Profile reads allow 120 and profile updates allow 30. Room unlocks share one budget across rooms. A throttled request returns HTTP 429 with code `RATE_LIMITED` and a `Retry-After` header in seconds.

By default the server uses the socket peer address. Behind a single reverse proxy, set `AUTH_TRUSTED_PROXY_IP` to its IP and configure it to append the connecting client's address to `X-Forwarded-For` or overwrite that header. Replicas sharing `REDIS_URL` share counters. Without Redis, or while it is unavailable, each server enforces its own budget.

## Observability

- `GET /health` is cheap liveness (`status`, `version`, `uptimeSec`,
  `activeRooms`); Docker `HEALTHCHECK` and compose poll it.
- `GET /readyz` reports `ready|degraded|down` with per-dependency checks
  (PostgreSQL, Redis, D2 compiler, R2). Only `down` (configured but
  unreachable PostgreSQL) returns 503; degraded Redis/compiler stay
  routable by design. Compose gates the sync-server on it.
- `GET /metrics` serves Prometheus text: per-route HTTP counts, compile
  counts by engine/outcome, room/socket gauges, uptime, RSS.
- Every HTTP request logs one JSON access line (method, path, status,
  duration); WebSocket upgrade rejections log the room and reason.
- The frontend `/status` route renders these checks as a public status
  page (30s refresh). SLOs, probing setup, and incident playbooks live in
  `docs/SLO.md` and `docs/RUNBOOK.md`.
