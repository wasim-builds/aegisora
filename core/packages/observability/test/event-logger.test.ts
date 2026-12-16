import assert from "node:assert/strict";
import test from "node:test";

import { EventLogger } from "../src/logger/event-logger";

import type { RuntimeEvent } from "./src/events/runtime-event";
import type { SecurityEvent } from "./src/events/security-event";
import type { PolicyEvent } from "./src/events/policy-event";

function runtimeEvent(
  overrides: Partial<RuntimeEvent> = {},
): RuntimeEvent {
  return {
    id: "runtime-1",
    type: "REQUEST_RECEIVED",
    requestId: "req-1",
    agentId: "agent-1",
    timestamp: new Date("2026-01-01T00:00:00.000Z"),
    ...overrides,
  };
}

function securityEvent(
  overrides: Partial<SecurityEvent> = {},
): SecurityEvent {
  return {
    id: "security-1",
    type: "THREAT_DETECTED",
    requestId: "req-1",
    agentId: "agent-1",
    threat: "prompt injection",
    severity: "HIGH",
    timestamp: new Date("2026-01-01T00:00:00.000Z"),
    ...overrides,
  };
}

function policyEvent(
  overrides: Partial<PolicyEvent> = {},
): PolicyEvent {
  return {
    id: "policy-1",
    type: "POLICY_ALLOWED",
    requestId: "req-1",
    agentId: "agent-1",
    policyId: "policy-1",
    decision: "ALLOW",
    timestamp: new Date("2026-01-01T00:00:00.000Z"),
    ...overrides,
  };
}

test("EventLogger records a runtime event", () => {
  const logger = new EventLogger();
  const event = runtimeEvent();

  logger.log(event);

  const events = logger.getEvents();
  assert.equal(events.length, 1);
  assert.equal(events[0]?.id, event.id);
  assert.equal(events[0]?.type, event.type);
});

test("EventLogger records a security event", () => {
  const logger = new EventLogger();
  const event = securityEvent();

  logger.log(event);

  const events = logger.getEvents();
  assert.equal(events.length, 1);
  assert.equal(events[0]?.id, event.id);
  assert.equal(events[0]?.type, event.type);
  assert.equal(events[0]?.severity, "HIGH");
});

test("EventLogger records a policy event", () => {
  const logger = new EventLogger();
  const event = policyEvent();

  logger.log(event);

  const events = logger.getEvents();
  assert.equal(events.length, 1);
  assert.equal(events[0]?.id, event.id);
  assert.equal(events[0]?.type, event.type);
  assert.equal(events[0]?.decision, "ALLOW");
});

test("EventLogger records events in order", () => {
  const logger = new EventLogger();

  logger.log(runtimeEvent({ id: "first" }));
  logger.log(securityEvent({ id: "second" }));
  logger.log(policyEvent({ id: "third" }));

  const events = logger.getEvents();

  assert.equal(events.length, 3);
  assert.equal(events[0]?.id, "first");
  assert.equal(events[1]?.id, "second");
  assert.equal(events[2]?.id, "third");
});

test("EventLogger.getEvents returns a copy", () => {
  const logger = new EventLogger();
  const event = runtimeEvent();

  logger.log(event);

  const events = logger.getEvents();
  events.length = 0;

  assert.equal(logger.getEvents().length, 1);
});

test("EventLogger.clear removes all events", () => {
  const logger = new EventLogger();

  logger.log(runtimeEvent());
  logger.log(securityEvent());

  assert.equal(logger.getEvents().length, 2);

  logger.clear();

  assert.equal(logger.getEvents().length, 0);
});

test("EventLogger records multiple event types together", () => {
  const logger = new EventLogger();

  logger.log(runtimeEvent());
  logger.log(securityEvent());
  logger.log(policyEvent());

  const events = logger.getEvents();

  assert.equal(events.length, 3);
  assert.equal(events[0]?.type, "REQUEST_RECEIVED");
  assert.equal(events[1]?.type, "THREAT_DETECTED");
  assert.equal(events[2]?.type, "POLICY_ALLOWED");
});
