import assert from "node:assert/strict";
import test from "node:test";

import { TraceContext } from "./src/types/trace";

function traceContext(
  overrides: Partial<TraceContext> = {},
): TraceContext {
  return {
    traceId: "trace-1",
    requestId: "req-1",
    agentId: "agent-1",
    startedAt: new Date("2026-01-01T00:00:00.000Z"),
    ...overrides,
  };
}

test("TraceContext requires traceId, requestId, agentId and startedAt", () => {
  const ctx = traceContext();

  assert.equal(ctx.traceId, "trace-1");
  assert.equal(ctx.requestId, "req-1");
  assert.equal(ctx.agentId, "agent-1");
  assert.equal(ctx.startedAt.getTime(), new Date("2026-01-01T00:00:00.000Z").getTime());
});

test("TraceContext allows optional completedAt", () => {
  const ctx = traceContext({
    completedAt: new Date("2026-01-01T00:01:00.000Z"),
  });

  assert.ok(ctx.completedAt);
  assert.equal(ctx.completedAt?.getTime(), new Date("2026-01-01T00:01:00.000Z").getTime());
});

test("TraceContext can be created without completedAt", () => {
  const ctx = traceContext();

  assert.equal(ctx.completedAt, undefined);
});
