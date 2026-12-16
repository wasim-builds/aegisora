# @aegisora/audit

Audit logging primitives for the Aegisora AI governance runtime.

## Purpose

Provides audit-layer contracts and implementation used to persist governance decisions and execution evidence. The `EvidenceStore` interface defines canonical operations for recording, querying, and filtering evidence records. Two implementations are provided:

- `MemoryEvidenceStore` — in-memory store for tests and short-lived processes.
- `FileEvidenceStore` — append-only JSON Lines store that survives process restarts.

## Install

```bash
pnpm add @aegisora/audit
```

## Example

```ts
import { FileEvidenceStore } from "@aegisora/audit";

const store = new FileEvidenceStore("./evidence.jsonl");

store.record({
  evidenceId: "ev-1",
  traceId: "trace-1",
  decisionId: "dec-1",
  executionId: "exec-1",
  agentId: "agent-1",
  resourceType: "tool",
  tool: "crm.lookup",
  action: "tool.execute",
  finalDecision: "ALLOW",
  enforcementStatus: "executed",
  executionOutcome: "succeeded",
  reason: "Allowed by policy.",
  riskScore: 5,
  threats: [],
  type: "decision",
  status: "recorded",
  timestamp: new Date(),
});

const records = store.getByAgent("agent-1");
```

## Architecture

See [docs/ARCHITECTURE.md](../../../docs/ARCHITECTURE.md) for the complete architecture, security model, governance flow, and integration guidance. The audit package sits at the persistence layer of the request flow, after the governance boundary has produced an `ALLOW`, `BLOCK`, or `ESCALATE` decision.
