package main

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestExecuteIntent_Allow(t *testing.T) {
	payload := ExecutionIntent{
		RequestID:   "test-req-1",
		AgentID:     "test-agent",
		Capability:  "read",
		Input:       map[string]interface{}{"resource": "docs"},
	}

	body, _ := json.Marshal(payload)
	req := httptest.NewRequest(http.MethodPost, "/v1/execute", bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")

	w := httptest.NewRecorder()
	executeIntentHandler(w, req)

	if w.Code != http.StatusOK {
		t.Errorf("expected status 200, got %d", w.Code)
	}

	var resp DecisionEnvelope
	json.Unmarshal(w.Body.Bytes(), &resp)

	if resp.Decision != DecisionAllow {
		t.Errorf("expected ALLOW, got %s", resp.Decision)
	}
}

func TestExecuteIntent_InvalidBody(t *testing.T) {
	req := httptest.NewRequest(http.MethodPost, "/v1/execute", bytes.NewReader([]byte("invalid")))
	req.Header.Set("Content-Type", "application/json")

	w := httptest.NewRecorder()
	executeIntentHandler(w, req)

	if w.Code != http.StatusBadRequest {
		t.Errorf("expected status 400, got %d", w.Code)
	}
}

func TestHealthHandler(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/v1/health", nil)

	w := httptest.NewRecorder()
	healthHandler(w, req)

	if w.Code != http.StatusOK {
		t.Errorf("expected status 200, got %d", w.Code)
	}

	var status HealthStatus
	json.Unmarshal(w.Body.Bytes(), &status)

	if status.Status != "healthy" {
		t.Errorf("expected healthy, got %s", status.Status)
	}
}

func TestGetActivePolicyHandler(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/v1/policy/active", nil)

	w := httptest.NewRecorder()
	getActivePolicyHandler(w, req)

	if w.Code != http.StatusOK {
		t.Errorf("expected status 200, got %d", w.Code)
	}

	var bundle PolicyBundle
	json.Unmarshal(w.Body.Bytes(), &bundle)

	if bundle.BundleID == "" {
		t.Error("expected bundle ID to be set")
	}
}

func TestSubmitAuditBatch(t *testing.T) {
	batch := AuditBatch{
		Events: []AuditEvent{
			{
				EventID:    "evt-1",
				DecisionID: "dec-1",
				RequestID:  "req-1",
				AgentID:    "agent-1",
				Decision:   DecisionAllow,
			},
		},
	}

	body, _ := json.Marshal(batch)
	req := httptest.NewRequest(http.MethodPost, "/v1/audit/batch", bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")

	w := httptest.NewRecorder()
	submitAuditBatchHandler(w, req)

	if w.Code != http.StatusOK {
		t.Errorf("expected status 200, got %d", w.Code)
	}
}

func TestMethodNotAllowed(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/v1/execute", nil)

	w := httptest.NewRecorder()
	executeIntentHandler(w, req)

	if w.Code != http.StatusMethodNotAllowed {
		t.Errorf("expected status 405, got %d", w.Code)
	}
}