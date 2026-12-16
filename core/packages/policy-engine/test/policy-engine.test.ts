import assert from "node:assert/strict";
import test from "node:test";

import { PolicyEngine } from "../src/engine/policy-engine";
import type { PolicyRule } from "../src/rules/base-rule";
import type { PolicyContext, PolicyEvaluation } from "../src/types/policy";

function makeRule(
  name: string,
  match: (context: PolicyContext) => boolean,
  decision: PolicyEvaluation,
): PolicyRule {
  return {
    name,

    evaluate(context: PolicyContext): PolicyEvaluation | null {
      return match(context) ? decision : null;
    },
  };
}

function context(
  overrides: Partial<PolicyContext> = {},
): PolicyContext {
  return {
    agentId: "agent-1",
    action: "tool.execute",
    input: "hello",
    ...overrides,
  };
}

test("PolicyEngine returns ALLOW when no rule matches", async () => {
  const engine = new PolicyEngine([]);

  const result = await engine.evaluate(context());

  assert.equal(result.decision, "ALLOW");
  assert.equal(result.reason, "No policy violation detected");
  assert.equal(result.riskScore, 0);
});

test("PolicyEngine returns the first matching rule's decision", async () => {
  const first = makeRule("first", () => true, {
    decision: "BLOCK",
    reason: "First rule matched",
    riskScore: 80,
  });

  const second = makeRule("second", () => true, {
    decision: "ESCALATE",
    reason: "Second rule matched",
    riskScore: 90,
  });

  const engine = new PolicyEngine([first, second]);

  const result = await engine.evaluate(context());

  assert.equal(result.decision, "BLOCK");
  assert.equal(result.reason, "First rule matched");
  assert.equal(result.riskScore, 80);
});

test("PolicyEngine skips rules that return null", async () => {
  const first = makeRule("first", () => false, {
    decision: "BLOCK",
    reason: "First rule matched",
    riskScore: 80,
  });

  const second = makeRule("second", () => true, {
    decision: "ESCALATE",
    reason: "Second rule matched",
    riskScore: 90,
  });

  const engine = new PolicyEngine([first, second]);

  const result = await engine.evaluate(context());

  assert.equal(result.decision, "ESCALATE");
  assert.equal(result.reason, "Second rule matched");
});

test("PolicyEngine evaluates rules in predictable order", async () => {
  const order: string[] = [];

  const rules = ["a", "b", "c"].map((name) =>
    makeRule(name, () => {
      order.push(name);
      return false;
    }, {
      decision: "BLOCK",
      reason: `${name} matched`,
      riskScore: 50,
    }),
  );

  const engine = new PolicyEngine(rules);

  await engine.evaluate(context());

  assert.deepEqual(order, ["a", "b", "c"]);
});

test("PolicyEngine matches on action field", async () => {
  const destructive = makeRule(
    "destructive",
    (ctx) => ctx.action === "shell.rm",
    {
      decision: "BLOCK",
      reason: "Destructive shell command",
      riskScore: 100,
    },
  );

  const engine = new PolicyEngine([destructive]);

  const blocked = await engine.evaluate(context({ action: "shell.rm" }));
  assert.equal(blocked.decision, "BLOCK");

  const allowed = await engine.evaluate(context({ action: "tool.read" }));
  assert.equal(allowed.decision, "ALLOW");
});

test("PolicyEngine matches on agentId field", async () => {
  const blockAgent = makeRule(
    "blockAgent",
    (ctx) => ctx.agentId === "agent-99",
    {
      decision: "BLOCK",
      reason: "Agent not authorized",
      riskScore: 100,
    },
  );

  const engine = new PolicyEngine([blockAgent]);

  const blocked = await engine.evaluate(context({ agentId: "agent-99" }));
  assert.equal(blocked.decision, "BLOCK");

  const allowed = await engine.evaluate(context({ agentId: "agent-1" }));
  assert.equal(allowed.decision, "ALLOW");
});
