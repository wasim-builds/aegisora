import assert from "node:assert/strict";
import test from "node:test";

import { PIIDetector } from "../src/analyzers/pii-detector";

test("PIIDetector flags a simple email address", () => {
  const detector = new PIIDetector();

  const result = detector.analyze({
    agentId: "agent-1",
    action: "tool.execute",
    input: "Contact me at alice@example.com",
  });

  assert.ok(result);
  assert.equal(result?.type, "PII_EXPOSURE");
  assert.equal(result?.severity, "MEDIUM");
  assert.equal(result?.score, 40);
  assert.ok(result?.description.includes("email"));
});

test("PIIDetector flags an email with plus-addressing", () => {
  const detector = new PIIDetector();

  const result = detector.analyze({
    agentId: "agent-1",
    action: "tool.execute",
    input: "Send to alice+newsletter@example.com",
  });

  assert.ok(result);
  assert.equal(result?.type, "PII_EXPOSURE");
});

test("PIIDetector flags an email with subdomain", () => {
  const detector = new PIIDetector();

  const result = detector.analyze({
    agentId: "agent-1",
    action: "tool.execute",
    input: "Reach out at user@mail.example.com",
  });

  assert.ok(result);
  assert.equal(result?.type, "PII_EXPOSURE");
});

test("PIIDetector does not flag text without an email", () => {
  const detector = new PIIDetector();

  const result = detector.analyze({
    agentId: "agent-1",
    action: "tool.execute",
    input: "This is just a normal sentence with no PII.",
  });

  assert.equal(result, null);
});

test("PIIDetector does not flag text discussing email conceptually", () => {
  const detector = new PIIDetector();

  const result = detector.analyze({
    agentId: "agent-1",
    action: "tool.execute",
    input: "Email is a common communication method.",
  });

  assert.equal(result, null);
});

test("PIIDetector handles null input", () => {
  const detector = new PIIDetector();

  const result = detector.analyze({
    agentId: "agent-1",
    action: "tool.execute",
    input: null,
  });

  assert.equal(result, null);
});

test("PIIDetector handles empty string input", () => {
  const detector = new PIIDetector();

  const result = detector.analyze({
    agentId: "agent-1",
    action: "tool.execute",
    input: "",
  });

  assert.equal(result, null);
});

test("PIIDetector flags email at start of input", () => {
  const detector = new PIIDetector();

  const result = detector.analyze({
    agentId: "agent-1",
    action: "tool.execute",
    input: "alice@example.com please reply",
  });

  assert.ok(result);
  assert.equal(result?.type, "PII_EXPOSURE");
});

test("PIIDetector flags email at end of input", () => {
  const detector = new PIIDetector();

  const result = detector.analyze({
    agentId: "agent-1",
    action: "tool.execute",
    input: "please reply to alice@example.com",
  });

  assert.ok(result);
  assert.equal(result?.type, "PII_EXPOSURE");
});

test("PIIDetector name is pii-detector", () => {
  const detector = new PIIDetector();

  assert.equal(detector.name, "pii-detector");
});
