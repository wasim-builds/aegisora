# Policy Cookbook: 5 Ready-to-Copy Rules

This cookbook shows five common governance rules for Aegisora, each with code and the expected decision. These rules use the [`@aegisora/policy-engine`](../core/packages/policy-engine/README.md) API.

See [docs/concepts/policy-engine.md](./concepts/policy-engine.md) for the current API reference.

---

## Rule 1: Block destructive shell commands

Prevent agents from running destructive shell operations like `rm -rf`.

```ts
import { PolicyEngine } from "@aegisora/policy-engine";

const blockDestructiveShell = {
  name: "block-destructive-shell",
  evaluate(ctx) {
    if (ctx.action === "shell.exec" && typeof ctx.input === "string") {
      const destructive = /\brm\s+-rf\b|\bsudo\s+rm\b|\bmkfs\b|\bdd\s+if=/i.test(ctx.input);
      if (destructive) {
        return {
          decision: "BLOCK",
          reason: "Destructive shell command is not allowed",
          riskScore: 100,
        };
      }
    }
    return null;
  },
};

const engine = new PolicyEngine([blockDestructiveShell]);

// BLOCK
await engine.evaluate({ agentId: "a1", action: "shell.exec", input: "rm -rf /tmp/data" });

// ALLOW
await engine.evaluate({ agentId: "a1", action: "shell.exec", input: "ls -la" });
```

Expected decision: `BLOCK` for `rm -rf`, `ALLOW` for read-only commands.

---

## Rule 2: Block requests to unknown domains

Prevent agents from contacting domains outside an allowlist.

```ts
const allowedDomains = ["api.internal.example.com", "api.stripe.com"];

const blockUnknownDomains = {
  name: "block-unknown-domains",
  evaluate(ctx) {
    if (ctx.action === "http.request" && typeof ctx.input === "object" && ctx.input !== null) {
      const url = (ctx.input as { url?: string }).url;
      if (url) {
        const domain = new URL(url).hostname;
        if (!allowedDomains.includes(domain)) {
          return {
            decision: "BLOCK",
            reason: `Domain ${domain} is not in the allowlist`,
            riskScore: 90,
          };
        }
      }
    }
    return null;
  },
};
```

Expected decision: `BLOCK` for `https://evil.example.com`, `ALLOW` for `https://api.stripe.com`.

---

## Rule 3: Escalate payments above a threshold

Require human review for payments over $1,000.

```ts
const escalateLargePayments = {
  name: "escalate-large-payments",
  evaluate(ctx) {
    if (ctx.action === "payment.create" && typeof ctx.input === "object" && ctx.input !== null) {
      const amount = (ctx.input as { amount?: number }).amount;
      if (typeof amount === "number" && amount > 1000) {
        return {
          decision: "ESCALATE",
          reason: `Payment of $${amount} requires human review`,
          riskScore: 60,
        };
      }
    }
    return null;
  },
};
```

Expected decision: `ESCALATE` for `$1,500`, `ALLOW` for `$500`.

---

## Rule 4: Block PII in outgoing messages

Prevent agents from sending emails or messages containing email addresses.

```ts
const blockPiiInMessages = {
  name: "block-pii-in-messages",
  evaluate(ctx) {
    if (ctx.action === "message.send" && typeof ctx.input === "string") {
      const emailPattern = /\S+@\S+\.\S+/;
      if (emailPattern.test(ctx.input)) {
        return {
          decision: "BLOCK",
          reason: "Outgoing message contains a PII email address",
          riskScore: 70,
        };
      }
    }
    return null;
  },
};
```

Expected decision: `BLOCK` for `"Contact me at alice@example.com"`, `ALLOW` for `"Hello team"`.

---

## Rule 5: Escalate writes to a production database

Require human review for write operations against the production database.

```ts
const escalateProdDbWrites = {
  name: "escalate-prod-db-writes",
  evaluate(ctx) {
    if (ctx.action === "db.write" && typeof ctx.input === "object" && ctx.input !== null) {
      const env = (ctx.input as { environment?: string }).environment;
      if (env === "production") {
        return {
          decision: "ESCALATE",
          reason: "Production database writes require human review",
          riskScore: 80,
        };
      }
    }
    return null;
  },
};
```

Expected decision: `ESCALATE` for `{ environment: "production" }`, `ALLOW` for `{ environment: "staging" }`.

---

## Running the rules

Each rule above can be verified by combining them into a single engine:

```ts
const engine = new PolicyEngine([
  blockDestructiveShell,
  blockUnknownDomains,
  escalateLargePayments,
  blockPiiInMessages,
  escalateProdDbWrites,
]);
```

Rules are evaluated in order. The first matching rule produces the decision; subsequent rules are skipped. If no rule matches, the default decision is `ALLOW` with reason `"No policy violation detected"`.
