# MCP Execution Enforcement

Example showing how Aegisora evaluates an MCP tool invocation before execution.

## Purpose

Demonstrates the MCP tool call flow with Aegisora governance:
- MCP request → interception → policy evaluation → decision → enforcement → evidence

## Install

```bash
pnpm install
```

## Run

```bash
pnpm start
```

## Expected Output

```
=== MCP Execution Enforcement ===

Flow: MCP request -> policy -> decision -> enforcement -> evidence

1. Safe MCP tool (filesystem.read):
   Decision: ALLOW
   Result: {"content":"file-content","path":"/etc/hosts"}

2. Dangerous MCP tool (filesystem.write):
   Decision: ESCALATE
   Blocked: <approval required>

=== Summary ===
MCP tool calls are intercepted before reaching the MCP server.
Policy evaluation happens at the Aegisora governance boundary.
ALLOW: Tool executes and reaches MCP server.
BLOCK/ESCALATE: Tool is blocked, no side effect.
Evidence is recorded for audit trail.
```

## Architecture

See [docs/ARCHITECTURE.md](../../../docs/ARCHITECTURE.md) for the full governance flow. The MCP transport is intercepted at the runtime boundary, similar to how HTTP and provider calls are governed.

## ALLOW/BLOCK/ESCALATE

| Decision | Meaning |
|---|---|
| `ALLOW` | The MCP tool satisfies policy and executes. |
| `BLOCK` | The MCP tool violates policy and is rejected. |
| `ESCALATE` | The MCP tool requires human approval before execution. |

This pattern mirrors the existing `external-tool-bridge` tests in the runtime package.