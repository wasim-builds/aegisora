import assert from "node:assert/strict";
import test from "node:test";

import { FileEvidenceStore } from "../src";

import type { EvidenceRecord } from "@aegisora/core";

import {
  mkdtempSync,
  rmSync,
} from "node:fs";

import {
  tmpdir,
} from "node:os";

import {
  join,
} from "node:path";

function evidence(
  overrides: Partial<EvidenceRecord> = {},
): EvidenceRecord {
  return {
    evidenceId: "evidence-1",
    traceId: "trace-1",
    decisionId: "decision-1",
    executionId: "execution-1",
    agentId: "agent-1",
    resourceType: "tool",
    tool: "crm.lookup",
    action: "tool.execute",
    finalDecision: "ALLOW",
    enforcementStatus: "executed",
    executionOutcome: "succeeded",
    reason: "Allowed by policy.",
    riskScore: 5,
    threats: [],
    type: "decision",
    status: "recorded",
    timestamp: new Date("2026-01-01T00:00:00.000Z"),
    metadata: {
      nested: {
        value: 1,
      },
    },
    ...overrides,
  };
}

test("FileEvidenceStore records and reads back evidence", () => {
  const dir = mkdtempSync(join(tmpdir(), "aegisora-audit-test-"));
  const filePath = join(dir, "evidence.jsonl");

  try {
    const store = new FileEvidenceStore(filePath);
    const record = evidence();

    store.record(record);

    assert.deepEqual(store.getAll(), [record]);
    assert.deepEqual(store.getById(record.evidenceId), record);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("FileEvidenceStore persists records across a new store instance", () => {
  const dir = mkdtempSync(join(tmpdir(), "aegisora-audit-test-"));
  const filePath = join(dir, "evidence.jsonl");

  try {
    const record = evidence();

    {
      const store = new FileEvidenceStore(filePath);
      store.record(record);
    }

    const reloaded = new FileEvidenceStore(filePath);

    assert.deepEqual(reloaded.getAll(), [record]);
    assert.deepEqual(reloaded.getById(record.evidenceId), record);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("FileEvidenceStore appends multiple records in insertion order", () => {
  const dir = mkdtempSync(join(tmpdir(), "aegisora-audit-test-"));
  const filePath = join(dir, "evidence.jsonl");

  try {
    const store = new FileEvidenceStore(filePath);

    store.record(evidence({ evidenceId: "evidence-1" }));
    store.record(evidence({ evidenceId: "evidence-2" }));
    store.record(evidence({ evidenceId: "evidence-3" }));

    const ids = store.getAll().map((record) => record.evidenceId);

    assert.deepEqual(ids, ["evidence-1", "evidence-2", "evidence-3"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("FileEvidenceStore upsert replaces an existing record", () => {
  const dir = mkdtempSync(join(tmpdir(), "aegisora-audit-test-"));
  const filePath = join(dir, "evidence.jsonl");

  try {
    const store = new FileEvidenceStore(filePath);
    const original = evidence({ reason: "original" });
    const replacement = evidence({
      reason: "replacement",
      riskScore: 90,
    });

    store.record(original);
    store.upsert(replacement);

    const records = store.getAll();
    assert.equal(records.length, 1);
    assert.equal(records[0]?.reason, "replacement");
    assert.equal(records[0]?.riskScore, 90);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("FileEvidenceStore upsert adds a new record when id is missing", () => {
  const dir = mkdtempSync(join(tmpdir(), "aegisora-audit-test-"));
  const filePath = join(dir, "evidence.jsonl");

  try {
    const store = new FileEvidenceStore(filePath);

    store.record(evidence({ evidenceId: "evidence-1" }));
    store.upsert(evidence({ evidenceId: "evidence-2" }));

    assert.equal(store.getAll().length, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("FileEvidenceStore returns copies that callers cannot mutate", () => {
  const dir = mkdtempSync(join(tmpdir(), "aegisora-audit-test-"));
  const filePath = join(dir, "evidence.jsonl");

  try {
    const store = new FileEvidenceStore(filePath);
    const record = evidence();

    store.record(record);

    const read = store.getAll();
    assert.notEqual(read[0], record);
    assert.notEqual(read[0]?.metadata, record.metadata);
    assert.notEqual(
      read[0]?.metadata?.nested,
      record.metadata?.nested,
    );

    read[0]!.reason = "mutated";
    (read[0]!.metadata!.nested as { value: number }).value = 999;
    read.length = 0;

    const reread = store.getAll();
    assert.equal(reread.length, 1);
    assert.equal(reread[0]?.reason, "Allowed by policy.");
    assert.deepEqual(reread[0]?.metadata, {
      nested: {
        value: 1,
      },
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("FileEvidenceStore filters by trace, decision and agent", () => {
  const dir = mkdtempSync(join(tmpdir(), "aegisora-audit-test-"));
  const filePath = join(dir, "evidence.jsonl");

  try {
    const store = new FileEvidenceStore(filePath);

    store.record(evidence({ evidenceId: "evidence-1" }));

    store.record(
      evidence({
        evidenceId: "evidence-2",
        traceId: "trace-2",
        decisionId: "decision-2",
        agentId: "agent-2",
        finalDecision: "BLOCK",
      }),
    );

    store.record(
      evidence({
        evidenceId: "evidence-3",
        traceId: "trace-2",
        decisionId: "decision-1",
        agentId: "agent-1",
        finalDecision: "ESCALATE",
      }),
    );

    assert.deepEqual(
      store.getByTraceId("trace-2").map((record) => record.evidenceId),
      ["evidence-2", "evidence-3"],
    );

    assert.deepEqual(
      store.getByDecisionId("decision-1").map((record) => record.evidenceId),
      ["evidence-1", "evidence-3"],
    );

    assert.deepEqual(
      store.getByAgent("agent-2").map((record) => record.evidenceId),
      ["evidence-2"],
    );

    assert.deepEqual(store.getByTraceId("missing"), []);
    assert.deepEqual(store.getByDecisionId("missing"), []);
    assert.deepEqual(store.getByAgent("missing"), []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("FileEvidenceStore handles missing file gracefully", () => {
  const dir = mkdtempSync(join(tmpdir(), "aegisora-audit-test-"));
  const filePath = join(dir, "evidence.jsonl");

  try {
    // File does not exist yet - constructor should create it.
    const store = new FileEvidenceStore(filePath);

    assert.deepEqual(store.getAll(), []);
    assert.equal(store.getById("missing"), undefined);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("FileEvidenceStore writes one JSON line per record", () => {
  const dir = mkdtempSync(join(tmpdir(), "aegisora-audit-test-"));
  const filePath = join(dir, "evidence.jsonl");

  try {
    const store = new FileEvidenceStore(filePath);

    store.record(evidence({ evidenceId: "evidence-1" }));
    store.record(evidence({ evidenceId: "evidence-2" }));

    const content = require("node:fs").readFileSync(filePath, "utf8");

    const lines = content.split("\n").filter((line) => line.trim());

    assert.equal(lines.length, 2);

    const first = JSON.parse(lines[0]);
    const second = JSON.parse(lines[1]);

    assert.equal(first.evidenceId, "evidence-1");
    assert.equal(second.evidenceId, "evidence-2");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
