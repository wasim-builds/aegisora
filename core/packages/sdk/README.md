# @aegisora/sdk

Framework-neutral SDK for integrating Aegisora governance into any AI agent runtime.

## Installation

```bash
pnpm add @aegisora/sdk
```

## Quick Start

```typescript
import { AegisoraClient } from "@aegisora/sdk";

const aegisora = new AegisoraClient();
const agent = aegisora.agent({ name: "my-agent" });

const [safeTool] = aegisora.protectTools({
  agentId: "my-agent",
  contract: {
    contractId: "safe-contract",
    agentId: "my-agent",
    allowedTools: ["safeTool"],
    maxExecutions: 100,
  },
  tools: [{
    name: "safeTool",
    description: "A safe tool",
    async execute(input) {
      return { result: "done" };
    },
  }],
});

const result = await safeTool.execute({});
```

## Core Concepts

### Agent

Create a canonical agent identity:

```typescript
const agent = aegisora.agent({ name: "assistant" });
```

### Protect Tools

Wrap tools with governance enforcement:

```typescript
const [readTool, writeTool] = aegisora.protectTools({
  agentId: "my-agent",
  contract: {
    contractId: "contract-v1",
    agentId: "my-agent",
    allowedTools: ["read", "write"],
    approvalRequiredTools: ["write"],  // require approval for write
    maxExecutions: 50,
    expiresAt: "2025-12-31T23:59:59Z",
  },
  tools: [
    {
      name: "read",
      description: "Read data",
      async execute(input: { id: string }) {
        return { data: "result" };
      },
    },
    {
      name: "write",
      description: "Write data - requires approval",
      async execute(input: { id: string; value: string }) {
        return { success: true };
      },
    },
  ],
});
```

### Contract

Define what tools are allowed and under what conditions:

| Field | Type | Description |
|-------|------|-------------|
| `contractId` | string | Unique contract identifier |
| `agentId` | string | Agent this contract applies to |
| `allowedTools` | string[] | List of permitted tool names |
| `approvalRequiredTools` | string[] | Tools requiring human approval |
| `maxExecutions` | number | Max times any tool can run |
| `expiresAt` | string | ISO date when contract expires |

### Decision Outcomes

Every tool invocation returns a decision:

- **ALLOW** - Execution permitted
- **BLOCK** - Execution denied, not attempted
- **ESCALATE** - Requires human approval

## Approval Workflow

For tools requiring approval (ESCALATE):

```typescript
// Check for pending approvals
const approvals = aegisora.approvals.listPending();

// Approve or reject
await aegisora.approvals.approve(approvalId);
await aegisora.approvals.reject(approvalId, { reason: "not authorized" });
```

### Verified Approvers

Require HMAC-signed credentials for approvals:

```typescript
import { createHmacApproverVerifier } from "@aegisora/sdk";

const verifier = createHmacApproverVerifier({
  secret: process.env.APPROVER_SECRET!,
  maxAgeMs: 5 * 60 * 1000,  // 5 minutes
});

aegisora.useApproverVerifier(verifier);
```

## Integrations

### Gmail

```typescript
import { gmailConnector, GMAIL_TOOL_NAMES } from "@aegisora/sdk";

const tools = gmailConnector({
  clientId: process.env.GOOGLE_CLIENT_ID!,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
  refreshToken: process.env.GMAIL_REFRESH_TOKEN!,
});

const [readMail, sendMail] = aegisora.protectTools({
  agentId: "email-agent",
  contract: { /* ... */ },
  tools,
});
```

### Google Calendar

```typescript
import { googleCalendarConnector, GOOGLE_CALENDAR_TOOL_NAMES } from "@aegisora/sdk";

const tools = googleCalendarConnector({
  clientId: process.env.GOOGLE_CLIENT_ID!,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
  refreshToken: process.env.CALENDAR_REFRESH_TOKEN!,
});
```

## API Reference

### AegisoraClient

```typescript
const client = new AegisoraClient();

client.agent(config)           // Create agent identity
client.protectTools(options)   // Wrap tools with governance
client.approvals               // Access approval API
client.useApproverVerifier(v)  // Set up verified approvers
client.runtimeInstance()       // Access underlying runtime
```

### protectTools()

```typescript
aegisora.protectTools({
  agentId: string,
  contract: AegisoraTaskContract,
  tools: AegisoraToolDefinition[],
}): ProtectedAegisoraTool[]
```

Returns tool wrappers that enforce the contract on every invocation.

## Testing

```bash
pnpm --filter "@aegisora/sdk" test
```

Run integration tests:

```bash
pnpm --filter "@aegisora/sdk" test:live
```

## Examples

- [Vercel AI SDK example](https://github.com/aegisora-ai/aegisora/tree/main/examples/vercel-ai-sdk)
- [LangGraph example](https://github.com/aegisora-ai/aegisora/tree/main/examples/langgraph-agent-governance)

## Related Packages

| Package | Description |
|---------|-------------|
| `@aegisora/runtime` | Core runtime with governance engine |
| `@aegisora/security-engine` | Prompt injection detection |
| `@aegisora/policy-engine` | Policy evaluation |
| `@aegisora/audit` | Audit logging |
| `@aegisora/observability` | OpenTelemetry tracing |