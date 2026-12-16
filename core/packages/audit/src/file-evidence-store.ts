import type {
  EvidenceRecord,
} from "@aegisora/core";

import {
  mkdirSync,
  writeFileSync,
  readFileSync,
  appendFileSync,
  existsSync,
} from "node:fs";

import {
  join,
} from "node:path";

/**
 * Append-only JSON Lines evidence store.
 *
 * Persists one JSON line per evidence record to a flat file. Records survive
 * process restarts. Uses the same copy semantics as MemoryEvidenceStore
 * (structuredClone on read) so callers cannot mutate stored records.
 *
 * No new dependencies.
 */
export class FileEvidenceStore {

  private readonly filePath: string;

  private clone(
    evidence: EvidenceRecord,
  ): EvidenceRecord {
    return structuredClone(evidence);
  }

  constructor(
    filePath: string,
  ) {
    this.filePath = filePath;

    const dir = join(filePath, "..");

    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }

    if (!existsSync(filePath)) {
      writeFileSync(filePath, "");
    }
  }

  record(
    evidence: EvidenceRecord,
  ): void {
    const line = JSON.stringify(this.clone(evidence));

    appendFileSync(this.filePath, `${line}\n`);
  }

  upsert(
    evidence: EvidenceRecord,
  ): void {
    const records = this.readAll();

    const updated = records.map((existing) => {
      if (existing.evidenceId === evidence.evidenceId) {
        return this.clone(evidence);
      }
      return existing;
    });

    if (!updated.some((r) => r.evidenceId === evidence.evidenceId)) {
      updated.push(this.clone(evidence));
    }

    this.writeAll(updated);
  }

  getAll(): EvidenceRecord[] {
    return this.readAll();
  }

  getById(
    evidenceId: string,
  ): EvidenceRecord | undefined {
    return this.readAll().find(
      (record) =>
        record.evidenceId === evidenceId,
    );
  }

  getByTraceId(
    traceId: string,
  ): EvidenceRecord[] {
    return this.readAll().filter(
      (record) =>
        record.traceId === traceId,
    );
  }

  getByDecisionId(
    decisionId: string,
  ): EvidenceRecord[] {
    return this.readAll().filter(
      (record) =>
        record.decisionId === decisionId,
    );
  }

  getByAgent(
    agentId: string,
  ): EvidenceRecord[] {
    return this.readAll().filter(
      (record) =>
        record.agentId === agentId,
    );
  }

  private readAll(): EvidenceRecord[] {
    if (!existsSync(this.filePath)) {
      return [];
    }

    const content = readFileSync(this.filePath, "utf8");

    if (!content.trim()) {
      return [];
    }

    return content.split("\n")
      .filter((line) => line.trim())
      .map((line) => JSON.parse(line, this.reviveDates));
  }

  private reviveDates(
    key: string,
    value: unknown,
  ): unknown {
    if (
      typeof value === "string" &&
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)
    ) {
      return new Date(value);
    }
    return value;
  }

  private writeAll(
    records: EvidenceRecord[],
  ): void {
    const content = records.map((record) =>
      JSON.stringify(this.clone(record)),
    ).join("\n") + (records.length > 0 ? "\n" : "");

    writeFileSync(this.filePath, content);
  }

}
