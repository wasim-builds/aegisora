import assert from "node:assert/strict";
import test from "node:test";

import { SimilarityEngine } from "../src/memory/vector/similarity-engine";

test("SimilarityEngine.compare identical vectors give 1", () => {
  const engine = new SimilarityEngine();

  const result = engine.compare([1, 2, 3], [1, 2, 3]);

  assert.ok(Math.abs(result - 1) < 1e-9);
});

test("SimilarityEngine.compare orthogonal vectors give 0", () => {
  const engine = new SimilarityEngine();

  const result = engine.compare([1, 0], [0, 1]);

  assert.ok(Math.abs(result - 0) < 1e-9);
});

test("SimilarityEngine.compare opposite vectors give -1", () => {
  const engine = new SimilarityEngine();

  const result = engine.compare([1, 0], [-1, 0]);

  assert.ok(Math.abs(result - (-1)) < 1e-9);
});

test("SimilarityEngine.compare scaling a vector does not change result", () => {
  const engine = new SimilarityEngine();

  const a = [1, 2, 3];
  const b = [2, 4, 6];

  const result = engine.compare(a, b);

  assert.ok(Math.abs(result - 1) < 1e-9);
});

test("SimilarityEngine.compare zero vector returns 0", () => {
  const engine = new SimilarityEngine();

  assert.ok(Math.abs(engine.compare([0, 0], [1, 2]) - 0) < 1e-9);
  assert.ok(Math.abs(engine.compare([1, 2], [0, 0]) - 0) < 1e-9);
});
