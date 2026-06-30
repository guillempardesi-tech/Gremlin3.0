# Gremlin 3.0

A small Node.js / TypeScript HTTP server with built-in GitHub webhook integration.

## Requirements

- Node.js >= 20
- npm

## Setup

```bash
npm install
cp .env.example .env   # then fill in GITHUB_WEBHOOK_SECRET
```

## Running

```bash
npm run dev     # start in watch mode (TypeScript, no build needed)
npm run build   # compile TypeScript to dist/
npm start       # run the compiled server
```

The server listens on `PORT` (default `3000`).

## Endpoints

| Method | Path              | Description                                      |
| ------ | ----------------- | ------------------------------------------------ |
| GET    | `/`               | Liveness landing message                         |
| GET    | `/health`         | Health check (`{ status: "ok" }`)                |
| POST   | `/webhook/github` | Receives GitHub webhooks (HMAC-SHA256 verified)  |

## GitHub integration

The `/webhook/github` endpoint verifies the `X-Hub-Signature-256` header
against `GITHUB_WEBHOOK_SECRET` using a constant-time HMAC comparison.
Configure a webhook in your repository (**Settings → Webhooks**) pointing at
`https://<your-host>/webhook/github`, set the content type to
`application/json`, and use the same secret value.

Unsigned or incorrectly signed requests are rejected with `401`.

## Scripts

```bash
npm run typecheck   # type-check without emitting
npm run build       # compile to dist/
npm test            # run the test suite
```

## Continuous integration

`.github/workflows/ci.yml` runs typecheck, build, and tests on every push and
pull request.
