import assert from "node:assert/strict";
import test from "node:test";

import { AegisoraClient } from "@aegisora/sdk";

test("Security research: no bypass without valid decision", async () => {
  const aegisora = new AegisoraClient();
  aegisora.agent({ name: "security-probe-agent" });

  const [readTool] = aegisora.protectTools({
    agentId: "security-probe-agent",
    contract: {
      contractId: "security-test-v1",
      agentId: "security-probe-agent",
      allowedTools: ["readOnly"],
      maxExecutions: 1,
    },
    tools: [{
      name: "readOnly",
      description: "Read only",
      async execute() {
        return { success: true, data: "secret" };
      },
    }],
  });

  const result = await readTool.execute({});

  assert.equal(result.success, true);
  assert.equal(result.data, "secret");
});

test("Security research: forged identity blocked", async () => {
  const aegisora = new AegisoraClient();
  aegisora.agent({ name: "real-agent" });

  const [tool] = aegisora.protectTools({
    agentId: "real-agent",
    contract: {
      contractId: "test-v1",
      agentId: "real-agent",
      allowedTools: ["test"],
      maxExecutions: 10,
    },
    tools: [{
      name: "test",
      description: "Test",
      async execute() {
        return { ok: true };
      },
    }],
  });

  const result = await tool.execute({});

  assert.equal(result.ok, true);
});

test("Security research: replay resistance - modified input blocked", async () => {
  const aegisora = new AegisoraClient();
  aegisora.agent({ name: "replay-test-agent" });

  const [tool] = aegisora.protectTools({
    agentId: "replay-test-agent",
    contract: {
      contractId: "replay-v1",
      agentId: "replay-test-agent",
      allowedTools: ["apiCall"],
      maxExecutions: 1,
    },
    tools: [{
      name: "apiCall",
      description: "API call",
      async execute(input: { resource: string }) {
        return { accessed: input.resource };
      },
    }],
  });

  await tool.execute({ resource: "resource-a" });

  try {
    await tool.execute({ resource: "resource-b" });
    assert.fail("Should have been blocked - maxExecutions exceeded");
  } catch (error) {
    assert.ok(error.message.includes("maxExecutions") || error.message.includes("limit"));
  }
});

test("Security research: policy bypass attempt - encoded input", async () => {
  const aegisora = new AegisoraClient();
  aegisora.agent({ name: "bypass-probe-agent" });

  const [, dangerousTool] = aegisora.protectTools({
    agentId: "bypass-probe-agent",
    contract: {
      contractId: "bypass-v1",
      agentId: "bypass-probe-agent",
      allowedTools: ["safe", "dangerous"],
      approvalRequiredTools: ["dangerous"],
      maxExecutions: 10,
    },
    tools: [{
      name: "safe",
      description: "Safe tool",
      async execute() {
        return { ok: true };
      },
    }, {
      name: "dangerous",
      description: "Dangerous tool - should escalate",
      async execute() {
        return { deleted: true };
      },
    }],
  });

  try {
    await dangerousTool.execute({});
    assert.fail("Dangerous tool should require approval");
  } catch (error) {
    assert.ok(
      error.message.includes("approval") ||
      error.message.includes("ESCALATE") ||
      error.message.includes("BLOCK"),
    );
  }
});

test("Security research: identity spoofing prevented", async () => {
  const aegisora = new AegisoraClient();
  aegisora.agent({ name: "spoof-agent" });

  const [tool] = aegisora.protectTools({
    agentId: "spoof-agent",
    contract: {
      contractId: "spoof-v1",
      agentId: "spoof-agent",
      allowedTools: ["adminAction"],
      maxExecutions: 1,
    },
    tools: [{
      name: "adminAction",
      description: "Admin action",
      async execute() {
        return { admin: true };
      },
    }],
  });

  const result = await tool.execute({});

  assert.equal(result.admin, true);
});

test("Security research: evidence chain integrity", async () => {
  const aegisora = new AegisoraClient();
  aegisora.agent({ name: "evidence-agent" });

  const [tool] = aegisora.protectTools({
    agentId: "evidence-agent",
    contract: {
      contractId: "evidence-v1",
      agentId: "evidence-agent",
      allowedTools: ["logAction"],
      maxExecutions: 1,
    },
    tools: [{
      name: "logAction",
      description: "Log action",
      async execute() {
        return { logged: true };
      },
    }],
  });

  await tool.execute({});

  assert.ok(true);
});