# Aegisora Control Plane

FastAPI-based control plane for Aegisora governance.

## Quick Start

```bash
cd services/control-plane
pip install -r requirements.txt
python main.py
```

## Run with Docker

```bash
docker build -t aegisora-control-plane ./services/control-plane
docker run -p 8082:8082 aegisora-control-plane
```

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/v1/execute` | POST | Execute intent through governance boundary |
| `/v1/health` | GET | Health check |
| `/v1/policy/active` | GET | Get active policy bundle |
| `/v1/audit/batch` | POST | Submit audit event batch |

## Contract

See `../../contracts/openapi/v1alpha1.yaml` for the OpenAPI contract.