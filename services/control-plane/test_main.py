import pytest
from fastapi.testclient import TestClient
from main import app, active_policy

client = TestClient(app)

def test_health():
    response = client.get("/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["active_policy_version"] == "1.0.0"

def test_get_active_policy():
    response = client.get("/v1/policy/active")
    assert response.status_code == 200
    data = response.json()
    assert data["bundle_id"] != ""
    assert data["version"] == "1.0.0"

def test_execute_intent_allow():
    response = client.post("/v1/execute", json={
        "agent_id": "test-agent",
        "capability": "read",
        "input": {"resource": "docs"}
    })
    assert response.status_code == 200
    data = response.json()
    assert data["decision"] == "ALLOW"
    assert data["reason_code"] == "default-allow"

def test_execute_intent_with_request_id():
    response = client.post("/v1/execute", json={
        "request_id": "req-123",
        "agent_id": "test-agent",
        "capability": "write",
        "input": {}
    })
    assert response.status_code == 200
    data = response.json()
    assert data["request_id"] == "req-123"

def test_audit_batch():
    response = client.post("/v1/audit/batch", json={
        "events": [
            {
                "event_id": "evt-1",
                "decision_id": "dec-1",
                "request_id": "req-1",
                "agent_id": "agent-1",
                "decision": "ALLOW",
                "enforcement_status": "enforced"
            }
        ]
    })
    assert response.status_code == 200
    assert response.json()["status"] == "acknowledged"