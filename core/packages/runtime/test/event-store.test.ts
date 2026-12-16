import assert from "node:assert/strict";
import test from "node:test";

import { EventStore } from "../src/observability/event-store";
import type { RuntimeEvent } from "../src/events/event";

function event(
  overrides: Partial<RuntimeEvent> = {},
): RuntimeEvent {
  return {
    id: "event-1",
    type: "agent.created",
    agentId: "agent-1",
    timestamp: new Date("2026-01-01T00:00:00.000Z"),
    ...overrides,
  };
}

test("EventStore append followed by getAll returns events in insertion order", () => {
  const store = new EventStore();

  store.append(event({ id: "event-1" }));
  store.append(event({ id: "event-2" }));
  store.append(event({ id: "event-3" }));

  const ids = store.getAll().map((e) => e.id);

  assert.deepEqual(ids, ["event-1", "event-2", "event-3"]);
});

test("EventStore.getAll returns a copy", () => {
  const store = new EventStore();

  store.append(event());

  const events = store.getAll();
  events.length = 0;

  assert.equal(store.getAll().length, 1);
});

test("EventStore.getByAgent returns only events for that agent", () => {
  const store = new EventStore();

  store.append(event({ agentId: "agent-1", id: "event-1" }));
  store.append(event({ agentId: "agent-2", id: "event-2" }));
  store.append(event({ agentId: "agent-1", id: "event-3" }));

  const agent1 = store.getByAgent("agent-1").map((e) => e.id);
  const agent2 = store.getByAgent("agent-2").map((e) => e.id);
  const agent3 = store.getByAgent("agent-3");

  assert.deepEqual(agent1, ["event-1", "event-3"]);
  assert.deepEqual(agent2, ["event-2"]);
  assert.deepEqual(agent3, []);
});

test("EventStore.getByType returns only events of that type", () => {
  const store = new EventStore();

  store.append(event({ type: "agent.created", id: "event-1" }));
  store.append(event({ type: "tool.called", id: "event-2" }));
  store.append(event({ type: "agent.created", id: "event-3" }));

  const created = store.getByType("agent.created").map((e) => e.id);
  const called = store.getByType("tool.called").map((e) => e.id);
  const missing = store.getByType("agent.stopped");

  assert.deepEqual(created, ["event-1", "event-3"]);
  assert.deepEqual(called, ["event-2"]);
  assert.deepEqual(missing, []);
});

test("EventStore.clear empties the store", () => {
  const store = new EventStore();

  store.append(event());
  store.append(event());

  assert.equal(store.getAll().length, 2);

  store.clear();

  assert.equal(store.getAll().length, 0);
});
