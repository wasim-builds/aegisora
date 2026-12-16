import assert from "node:assert/strict";
import test from "node:test";

import { EventBus } from "../src/events/event-bus";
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

test("EventBus.emit appends the event to the store", () => {
  const store = new EventStore();
  const bus = new EventBus(store);

  bus.emit(event({ id: "event-1" }));

  assert.equal(store.getAll().length, 1);
  assert.equal(store.getAll()[0]?.id, "event-1");
});

test("EventBus.emit calls every subscribed listener in subscription order", () => {
  const store = new EventStore();
  const bus = new EventBus(store);

  const order: string[] = [];

  bus.subscribe(() => order.push("first"));
  bus.subscribe(() => order.push("second"));
  bus.subscribe(() => order.push("third"));

  bus.emit(event());

  assert.deepEqual(order, ["first", "second", "third"]);
});

test("EventBus.emit with no listeners still stores the event", () => {
  const store = new EventStore();
  const bus = new EventBus(store);

  bus.emit(event({ id: "event-1" }));

  assert.equal(store.getAll().length, 1);
  assert.equal(store.getAll()[0]?.id, "event-1");
});
