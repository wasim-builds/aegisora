import assert from "node:assert/strict";
import test from "node:test";

import { Evaluator } from "../src/evaluation/evaluator";

test("Evaluator truthy output returns success, score 0.9", () => {
  const engine = new Evaluator();

  const result = engine.evaluate("non-empty string");

  assert.equal(result.status, "success");
  assert.equal(result.score, 0.9);
});

test("Evaluator truthy object returns success, score 0.9", () => {
  const engine = new Evaluator();

  const result = engine.evaluate({ key: "value" });

  assert.equal(result.status, "success");
  assert.equal(result.score, 0.9);
});

test("Evaluator null returns failed, score 0, feedback No output produced", () => {
  const engine = new Evaluator();

  const result = engine.evaluate(null);

  assert.equal(result.status, "failed");
  assert.equal(result.score, 0);
  assert.equal(result.feedback, "No output produced");
});

test("Evaluator undefined returns failed, score 0, feedback No output produced", () => {
  const engine = new Evaluator();

  const result = engine.evaluate(undefined);

  assert.equal(result.status, "failed");
  assert.equal(result.score, 0);
  assert.equal(result.feedback, "No output produced");
});

test("Evaluator empty string returns failed, score 0, feedback No output produced", () => {
  const engine = new Evaluator();

  const result = engine.evaluate("");

  assert.equal(result.status, "failed");
  assert.equal(result.score, 0);
  assert.equal(result.feedback, "No output produced");
});

test("Evaluator zero returns failed, score 0, feedback No output produced", () => {
  const engine = new Evaluator();

  const result = engine.evaluate(0);

  assert.equal(result.status, "failed");
  assert.equal(result.score, 0);
  assert.equal(result.feedback, "No output produced");
});
