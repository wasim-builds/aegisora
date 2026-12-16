import assert from "node:assert/strict";
import test from "node:test";

import { VectorMemoryStore } from "../src/memory/vector/vector-store";
import type { VectorMemory } from "../src/memory/vector/vector-memory";

function memory(
  overrides: Partial<VectorMemory> = {},
): VectorMemory {
  return {
    id: "mem-1",
    agentId: "agent-1",
    content: "hello world",
    embedding: [0.1, 0.2, 0.3],
    metadata: {},
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    ...overrides,
  };
}

test("VectorMemoryStore.add returns the memory it was given", () => {
  const store = new VectorMemoryStore();
  const mem = memory();

  const returned = store.add(mem);

  assert.equal(returned, mem);
});

test("VectorMemoryStore.list returns all stored memories", () => {
  const store = new VectorMemoryStore();

  store.add(memory({ id: "mem-1" }));
  store.add(memory({ id: "mem-2" }));
  store.add(memory({ id: "mem-3" }));

  assert.equal(store.list().length, 3);
});

test("VectorMemoryStore adding with existing id replaces the previous one", () => {
  const store = new VectorMemoryStore();

  const original = memory({ id: "mem-1", content: "original" });
  const replacement = memory({ id: "mem-1", content: "replacement" });

  store.add(original);
  store.add(replacement);

  const list = store.list();
  assert.equal(list.length, 1);
  assert.equal(list[0]?.content, "replacement");
});

test("VectorMemoryStore.findByAgent returns only memories of that agent", () => {
  const store = new VectorMemoryStore();

  store.add(memory({ agentId: "agent-1", id: "mem-1" }));
  store.add(memory({ agentId: "agent-2", id: "mem-2" }));
  store.add(memory({ agentId: "agent-1", id: "mem-3" }));

  const agent1 = store.findByAgent("agent-1").map((m) => m.id);
  const agent2 = store.findByAgent("agent-2").map((m) => m.id);
  const agent3 = store.findByAgent("agent-3");

  assert.deepEqual(agent1, ["mem-1", "mem-3"]);
  assert.deepEqual(agent2, ["mem-2"]);
  assert.deepEqual(agent3, []);
});

test("VectorMemoryStore.clear empties the store", () => {
  const store = new VectorMemoryStore();

  store.add(memory());
  store.add(memory({ id: "mem-2" }));

  assert.equal(store.list().length, 2);

  store.clear();

  assert.equal(store.list().length, 0);
});
