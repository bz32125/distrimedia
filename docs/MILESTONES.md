# Milestones

The project is built in 5 milestones (about 20% each). Every milestone is one branch and one Pull Request into `main`.

## Milestone 1 – Skeleton and infrastructure (20%) ✅
- Repository structure (`api/`, `worker/`, `db/`, `docs/`).
- `docker-compose.yml` with PostgreSQL, RabbitMQ, API and worker (health checks, shared media volume).
- Full database schema (`users`, `videos`, `jobs`, `credit_transactions`, `idempotency_keys`, `outbox`).
- API skeleton with `GET /health` (checks PostgreSQL and RabbitMQ), 404 and error handling.
- Worker connects to PostgreSQL and RabbitMQ and consumes the `transcode.jobs` queue (manual ack, prefetch 1).
- Secrets in `.env` (template `.env.example`).

## Milestone 2 – Authentication, RBAC and credits (40%)
- `POST /auth/register`, `POST /auth/login` (bcrypt + JWT).
- Middleware `authenticate` and `requireRole('admin')`.
- `GET /me` (profile + credits), admin endpoints: list users, top up credits.
- Credit changes are written to `credit_transactions`.

## Milestone 3 – Upload, Idempotency-Key, credit reservation, Outbox (60%)
- `POST /videos` (multipart upload) with `Idempotency-Key` header.
- One DB transaction: `SELECT ... FOR UPDATE` on the user row, reserve credits, create video + job + outbox event.
- Outbox relay publishes unpublished events to RabbitMQ and marks them `published_at`.
- `GET /jobs`, `GET /jobs/:id` (job status).

## Milestone 4 – Worker: FFmpeg transcoding and Saga (80%)
- Worker transcodes to 720p and 480p with FFmpeg, status `PROCESSING` → `COMPLETED`.
- On failure: status `FAILED` and refund credits (compensating action), in one transaction.
- Download endpoint for the outputs. Concurrency test (parallel uploads with too few credits).

## Milestone 5 – Cloud deployment, HTTPS and documentation (100%)
- Deploy with Docker Compose on one cloud VM, HTTPS through a reverse proxy (Caddy).
- Architecture diagram, technical documentation, Postman collection, demo script.
- Presentation (22.12.2026).
