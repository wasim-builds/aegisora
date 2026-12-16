# OpenTelemetry Decision Tracing

Example showing how to connect Aegisora runtime decisions to OpenTelemetry traces.

## Purpose

Shows how to represent Aegisora decisions (`ALLOW`, `BLOCK`, `ESCALATE`) in OpenTelemetry spans with useful attributes like request identifier, agent identity, policy version, and enforcement status.

## Install

```bash
pnpm install
```

## Run

```bash
pnpm start
```

## Trace Shape

Each tool call produces a span with these attributes:

| Attribute | Description |
|---|---|
| `aegisora.decision` | `ALLOW`, `BLOCK`, or `ESCALATE` |
| `aegisora.tool` | Tool name being executed |
| `aegisora.agent` | Agent identity |
| `aegisora.decisionId` | Unique decision identifier |
| `aegisora.policyVersion` | Policy version in effect |

## Output

```
=== OpenTelemetry Decision Tracing ===

readRecord: ALLOW
deleteRecord: BLOCK - Tool not in contract

Spans exported to OpenTelemetry collector
Trace viewable in Jaeger/Zipkin if collector is running
```

Set up an OpenTelemetry collector (e.g., Jaeger or Zipkin) to visualize the traces. See [docs/ARCHITECTURE.md](../../../docs/ARCHITECTURE.md) for the governance flow.