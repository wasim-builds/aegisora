# @aegisora/observability

Observability and tracing utilities for the Aegisora AI governance runtime.

## Purpose

Provides runtime tracing and observability primitives for understanding governed agent execution. The package exports:

- `EventLogger` — records policy, runtime, and security events with expected fields.
- `TraceContext` / `TraceSpan` — trace identifiers and propagation contracts.
- `RuntimeEvent`, `SecurityEvent`, `PolicyEvent` — typed event contracts.

## Install

```bash
pnpm add @aegisora/observability
```

## Example

```ts
import { EventLogger } from "@aegisora/observability";

const logger = new EventLogger();

logger.log({
  id: "evt-1",
  type: "POLICY_ALLOWED",
  requestId: "req-1",
  agentId: "agent-1",
  policyId: "pol-1",
  decision: "ALLOW",
  timestamp: new Date(),
});

const events = logger.getEvents();
```

## Architecture

See [docs/ARCHITECTURE.md](../../../docs/ARCHITECTURE.md) for the complete architecture, security model, governance flow, and integration guidance. The observability package sits alongside the governance boundary, recording decisions and traces for audit and debugging.
