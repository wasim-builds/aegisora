from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import Any
import uuid
from datetime import datetime, timedelta, timezone

app = FastAPI(title="Aegisora Control Plane")

class ExecutionIntent(BaseModel):
    request_id: str | None = None
    agent_id: str
    capability: str
    input: dict[str, Any] = {}
    context: dict[str, Any] | None = None

class DecisionEnvelope(BaseModel):
    decision_id: str
    request_id: str | None = None
    correlation_id: str | None = None
    decision: str
    reason_code: str
    reason: str | None = None
    risk_score: float | None = None
    policy_version: str
    timestamp: datetime

class Rule(BaseModel):
    id: str
    capability: str
    action: str
    conditions: list[str] | None = None
    risk_score: float | None = None

class PolicyBundle(BaseModel):
    bundle_id: str
    version: str
    scope: dict[str, str]
    expires_at: datetime
    signature: str
    rules: list[Rule] = []

class AuditEvent(BaseModel):
    event_id: str
    decision_id: str
    request_id: str
    agent_id: str
    capability: str | None = None
    decision: str
    enforcement_status: str
    timestamp: datetime | None = None

class AuditBatch(BaseModel):
    events: list[AuditEvent]

class HealthStatus(BaseModel):
    status: str
    active_policy_version: str
    timestamp: datetime

class Scope(BaseModel):
    tenant_id: str | None = None
    agent_id: str | None = None

active_policy = PolicyBundle(
    bundle_id=str(uuid.uuid4()),
    version="1.0.0",
    scope={"tenant_id": "default", "agent_id": "*"},
    expires_at=datetime.now(timezone.utc) + timedelta(hours=24),
    signature="",
    rules=[
        Rule(id="default-allow", capability="*", action="ALLOW", risk_score=0.0)
    ]
)

@app.get("/v1/health", response_model=HealthStatus)
async def health():
    return HealthStatus(
        status="healthy",
        active_policy_version=active_policy.version,
        timestamp=datetime.now(timezone.utc)
    )

@app.get("/v1/policy/active", response_model=PolicyBundle)
async def get_active_policy():
    return active_policy

@app.post("/v1/execute", response_model=DecisionEnvelope)
async def execute_intent(intent: ExecutionIntent):
    if not intent.request_id:
        intent.request_id = str(uuid.uuid4())

    decision = "ALLOW"
    reason_code = "DEFAULT_ALLOW"
    risk_score = 0.0

    for rule in active_policy.rules:
        if rule.capability == "*" or rule.capability == intent.capability:
            decision = rule.action
            reason_code = rule.id
            risk_score = rule.risk_score or 0.0
            break

    return DecisionEnvelope(
        decision_id=str(uuid.uuid4()),
        request_id=intent.request_id,
        decision=decision,
        reason_code=reason_code,
        risk_score=risk_score,
        policy_version=active_policy.version,
        timestamp=datetime.now(timezone.utc)
    )

@app.post("/v1/audit/batch")
async def submit_audit_batch(batch: AuditBatch):
    print(f"Received {len(batch.events)} audit events")
    return {"status": "acknowledged"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8082)