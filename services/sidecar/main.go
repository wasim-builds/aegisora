package main

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/google/uuid"
)

type (
	ExecutionIntent struct {
		RequestID   string                 `json:"requestId"`
		AgentID     string                 `json:"agentId"`
		Capability  string                 `json:"capability"`
		Input       map[string]interface{} `json:"input"`
		Context     map[string]interface{} `json:"context,omitempty"`
	}

	DecisionEnvelope struct {
		DecisionID     string    `json:"decisionId"`
		RequestID      string    `json:"requestId,omitempty"`
		CorrelationID  string    `json:"correlationId,omitempty"`
		Decision       string    `json:"decision"`
		ReasonCode     string    `json:"reasonCode"`
		Reason         string    `json:"reason,omitempty"`
		RiskScore      float64   `json:"riskScore,omitempty"`
		PolicyVersion  string    `json:"policyVersion"`
		Timestamp      time.Time `json:"timestamp"`
	}

	PolicyBundle struct {
		BundleID    string    `json:"bundleId"`
		Version     string    `json:"version"`
		Scope       Scope     `json:"scope"`
		ExpiresAt   time.Time `json:"expiresAt"`
		Signature   string    `json:"signature"`
		Rules       []Rule    `json:"rules,omitempty"`
	}

	Scope struct {
		TenantID string `json:"tenantId,omitempty"`
		AgentID  string `json:"agentId,omitempty"`
	}

	Rule struct {
		ID          string   `json:"id"`
		Capability  string   `json:"capability"`
		Action      string   `json:"action"`
		Conditions  []string `json:"conditions,omitempty"`
		RiskScore   float64  `json:"riskScore,omitempty"`
	}

	AuditEvent struct {
		EventID          string    `json:"eventId"`
		DecisionID       string    `json:"decisionId"`
		RequestID        string    `json:"requestId"`
		AgentID          string    `json:"agentId"`
		Capability       string    `json:"capability"`
		Decision         string    `json:"decision"`
		EnforcementStatus string   `json:"enforcementStatus"`
		Timestamp        time.Time `json:"timestamp"`
	}

	AuditBatch struct {
		Events []AuditEvent `json:"events"`
	}

	HealthStatus struct {
		Status             string    `json:"status"`
		ActivePolicyVersion string    `json:"activePolicyVersion"`
		Timestamp          time.Time `json:"timestamp"`
	}
)

var (
	activePolicy *PolicyBundle
	secretKey    []byte
)

const (
	DecisionAllow    = "ALLOW"
	DecisionBlock    = "BLOCK"
	DecisionEscalate = "ESCALATE"
)

func init() {
	activePolicy = &PolicyBundle{
		BundleID:    uuid.New().String(),
		Version:     "1.0.0",
		Scope:       Scope{},
		ExpiresAt:   time.Now().Add(24 * time.Hour),
		Signature:   "",
		Rules: []Rule{
			{ID: "default-allow", Capability: "*", Action: DecisionAllow, RiskScore: 0},
		},
	}
	secretKey = []byte(os.Getenv("AEGISORA_SECRET_KEY"))
}

func verifySignature(bundle PolicyBundle) bool {
	if len(secretKey) == 0 {
		return true
	}
	data, _ := json.Marshal(bundle)
	mac := hmac.New(sha256.New, secretKey)
	mac.Write(data)
	expected := hex.EncodeToString(mac.Sum(nil))
	return hmac.Equal([]byte(expected), []byte(bundle.Signature))
}

func evaluatePolicy(intent ExecutionIntent) DecisionEnvelope {
	decision := DecisionAllow
	reasonCode := "DEFAULT_ALLOW"
	riskScore := 0.0

	for _, rule := range activePolicy.Rules {
		if rule.Capability == "*" || rule.Capability == intent.Capability {
			decision = rule.Action
			reasonCode = rule.ID
			riskScore = rule.RiskScore
			break
		}
	}

	return DecisionEnvelope{
		DecisionID:    uuid.New().String(),
		RequestID:     intent.RequestID,
		Decision:      decision,
		ReasonCode:    reasonCode,
		RiskScore:     riskScore,
		PolicyVersion: activePolicy.Version,
		Timestamp:     time.Now().UTC(),
	}
}

func executeIntentHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var intent ExecutionIntent
	if err := json.NewDecoder(r.Body).Decode(&intent); err != nil {
		http.Error(w, "invalid request body", http.StatusBadRequest)
		return
	}

	if intent.RequestID == "" {
		intent.RequestID = uuid.New().String()
	}

	decision := evaluatePolicy(intent)

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(decision)
}

func healthHandler(w http.ResponseWriter, r *http.Request) {
	status := HealthStatus{
		Status:             "healthy",
		ActivePolicyVersion: activePolicy.Version,
		Timestamp:          time.Now().UTC(),
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(status)
}

func getActivePolicyHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(activePolicy)
}

func submitAuditBatchHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var batch AuditBatch
	if err := json.NewDecoder(r.Body).Decode(&batch); err != nil {
		http.Error(w, "invalid request body", http.StatusBadRequest)
		return
	}

	log.Printf("Received %d audit events", len(batch.Events))

	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]string{"status": "acknowledged"})
}

func loggingMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		next.ServeHTTP(w, r)
		log.Printf("%s %s %v", r.Method, r.URL.Path, time.Since(start))
	})
}

func main() {
	mux := http.NewServeMux()

	mux.HandleFunc("/v1/execute", executeIntentHandler)
	mux.HandleFunc("/v1/health", healthHandler)
	mux.HandleFunc("/v1/policy/active", getActivePolicyHandler)
	mux.HandleFunc("/v1/audit/batch", submitAuditBatchHandler)

	handler := loggingMiddleware(mux)

	server := &http.Server{
		Addr:         ":8081",
		Handler:      handler,
		ReadTimeout:  10 * time.Second,
		WriteTimeout: 10 * time.Second,
	}

	go func() {
		log.Println("Starting Aegisora Sidecar on :8081")
		if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("Server error: %v", err)
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	log.Println("Shutting down server...")
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	if err := server.Shutdown(ctx); err != nil {
		log.Fatalf("Server forced to shutdown: %v", err)
	}
	log.Println("Server exited")
}