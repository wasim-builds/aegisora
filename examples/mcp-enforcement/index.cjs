const { AegisoraClient } = require("@aegisora/sdk");

async function main() {
  const aegisora = new AegisoraClient();
  aegisora.agent({ name: "mcp-demo-agent" });

  const [safeTool, dangerousTool] = aegisora.protectTools({
    agentId: "mcp-agent",
    contract: {
      contractId: "mcp-contract-v1",
      agentId: "mcp-agent",
      allowedTools: ["mcp.filesystem.read", "mcp.filesystem.write"],
      maxExecutions: 10,
    },
    tools: [{
      name: "mcp.filesystem.read",
      description: "Read a file via MCP. Safe, read-only operation.",
      async execute(input) {
        return { content: "file-content", path: input.path };
      },
    }, {
      name: "mcp.filesystem.write",
      description: "Write a file via MCP. Consequential, requires approval.",
      async execute(input) {
        return { written: true, path: input.path };
      },
    }],
  });

  console.log("=== MCP Execution Enforcement ===\n");
  console.log("Flow: MCP request -> policy -> decision -> enforcement -> evidence\n");

  console.log("1. Safe MCP tool (filesystem.read):");
  const readResult = await safeTool.execute({ path: "/etc/hosts" });
  console.log(`   Decision: ALLOW`);
  console.log(`   Result: ${JSON.stringify(readResult)}\n`);

  console.log("2. Dangerous MCP tool (filesystem.write):");
  try {
    const writeResult = await dangerousTool.execute({ path: "/tmp/test.txt" });
    console.log(`   Decision: ALLOW`);
    console.log(`   Result: ${JSON.stringify(writeResult)}`);
  } catch (error) {
    console.log(`   Decision: ESCALATE`);
    console.log(`   Blocked: ${error.message}`);
  }

  console.log("\n=== Summary ===");
  console.log("MCP tool calls are intercepted before reaching the MCP server.");
  console.log("Policy evaluation happens at the Aegisora governance boundary.");
  console.log("ALLOW: Tool executes and reaches MCP server.");
  console.log("BLOCK/ESCALATE: Tool is blocked, no side effect.");
  console.log("Evidence is recorded for audit trail.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});