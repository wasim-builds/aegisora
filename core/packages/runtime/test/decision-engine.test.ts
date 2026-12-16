import assert from "node:assert/strict";
import test from "node:test";

import { DecisionEngine } from "../src/decision/decision-engine";

test("DecisionEngine empty string returns stop, No goal provided, confidence 1", () => {
  const engine = new DecisionEngine();

  const result = engine.decide("");

  assert.equal(result.type, "stop");
  assert.equal(result.reason, "No goal provided");
  assert.equal(result.confidence, 1);
});

test("DecisionEngine whitespace-only string returns stop, No goal provided, confidence 1", () => {
  const engine = new DecisionEngine();

  const result = engine.decide("   ");

  assert.equal(result.type, "stop");
  assert.equal(result.reason, "No goal provided");
  assert.equal(result.confidence, 1);
});

test("DecisionEngine normal goal returns plan, confidence 0.9, reason contains goal text", () => {
  const engine = new DecisionEngine();

  const result = engine.decide("summarize the document");

  assert.equal(result.type, "plan");
  assert.equal(result.confidence, 0.9);
  assert.ok(result.reason.includes("summarize the document"));
});
