# Aegisora Go Sidecar

High-performance Go enforcement sidecar for Aegisora governance.

## Quick Start

```bash
cd services/sidecar
go mod tidy
go run main.go
```

## Run with Docker

```bash
docker build -t aegisora-sidecar ./services/sidecar
docker run -p 8081:8081 aegisora-sidecar
```

## Environment Variables

- `AEGISORA_SECRET_KEY` - HMAC key for policy bundle signature verification

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/v1/execute` | POST | Execute intent through governance boundary |
| `/v1/health` | GET | Health check |
| `/v1/policy/active` | GET | Get active policy bundle |
| `/v1/audit/batch` | POST | Submit audit event batch |

## Contract

See `../../contracts/openapi/v1alpha1.yaml` for the OpenAPI contract.