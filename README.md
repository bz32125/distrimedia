# DistriMedia

Asynchronous video transcoding platform, final project for **Distributed Systems** (SEEU, 2026/2027, Prof. Dardan Iseni).
Student: Besnik Zeqiri (132125).

A user uploads a video through a REST API. The API reserves credits, stores a job and publishes a
`TranscodeRequested` event. A separate worker consumes the event from RabbitMQ and uses FFmpeg to produce
**720p** and **480p** versions. If transcoding fails, the reserved credits are refunded (Saga compensation).

## Architecture (hybrid)

```
 client ──HTTPS/REST──▶  API (Node/Express) ──SQL──▶ PostgreSQL
                          │  JWT + RBAC            ▲
                          │  outbox relay          │ job status, refund
                          ▼                        │
                       RabbitMQ ──transcode.jobs──▶ Worker (Node + FFmpeg)
                                                   │
                         shared volume /data/media ◀┘
```

- **API**: authentication (JWT), roles (admin / user), upload, credits, job status.
- **Worker**: consumes jobs from RabbitMQ, runs FFmpeg, updates the job.
- **PostgreSQL**: users, videos, jobs, credit transactions, idempotency keys, outbox.
- **RabbitMQ**: durable queue `transcode.jobs` between API and worker.

Distributed-systems techniques used: `SELECT ... FOR UPDATE` for credits (no race conditions),
`Idempotency-Key` header on upload, Saga (reserve → transcode → refund on failure), Transactional Outbox,
secrets in environment variables, HTTPS in the cloud deployment.

## Run locally

Requirements: Docker Desktop.

```bash
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
docker compose up --build
```

Then open:

- http://localhost:3000/health → `{"api":"ok","database":"ok","rabbitmq":"ok"}`
- http://localhost:15672 → RabbitMQ management UI (user/password from `.env`)

Stop with `Ctrl+C`, then `docker compose down` (add `-v` to delete the database volume).

## Project structure

```
api/              REST API (Express 5, pg, amqplib)
worker/           Transcoding worker (Node + FFmpeg)
db/init.sql       Database schema (runs on first start)
docs/             Milestones and technical documentation
docker-compose.yml
.env.example      Template for secrets (copy to .env, never commit .env)
```

## Milestones

See [docs/MILESTONES.md](docs/MILESTONES.md).
