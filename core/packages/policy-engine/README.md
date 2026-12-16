# @aegisora/policy-engine

Policy evaluation engine for the Aegisora AI runtime governance platform.

## Purpose

Evaluates runtime requests against governance policy before protected execution is allowed. The engine iterates over a list of `PolicyRule` instances in order and returns the first non-null decision. When no rule matches, it returns a default `ALLOW` decision.

## Install

```bash
pnpm add @aegisora/policy-engine
```

## Example

```ts
import { PolicyEngine } from "@aegisora/policy-engine";

const blockDestructive = {
  name: "block-destructive-shell",
  evaluate(ctx) {
    if (ctx.action === "shell.rm") {
      return {
        decision: "BLOCK",
        reason: "Destructive shell commands are not allowed",
        riskScore: 100,
      };
    }
    return null;
  },
};

const engine = new PolicyEngine([blockDestructive]);

const result = await engine.evaluate({
  agentId: "agent-1",
  action: "shell.rm",
  input: "rm -rf /",
});

console.log(result.decision); // "BLOCK"
```

## Architecture

See [docs/ARCHITECTURE.md](../../../docs/ARCHITECTURE.md) for the complete architecture, security model, governance flow, and integration guidance. The policy engine sits at the governance boundary, evaluating each request against registered rules before execution is permitted.
