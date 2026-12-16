const { AegisoraClient } = require("@aegisora/sdk");

async function main() {
  const aegisora = new AegisoraClient();
  aegisora.agent({ name: "vercel-ai-demo-agent" });

  // --- Safe tool: read-only weather lookup (ALLOW) ---
  let weatherCalls = 0;
  const [getWeather] = aegisora.protectTools({
    agentId: "vercel-ai-demo-agent",
    contract: {
      contractId: "vercel-ai-task-v1",
      agentId: "vercel-ai-demo-agent",
      allowedTools: ["getWeather", "sendEmail"],
      maxExecutions: 10,
    },
    tools: [{
      name: "getWeather",
      description: "Look up the weather for a city. Read-only, safe to call.",
      async execute(input) {
        weatherCalls += 1;
        return { city: input.city, temperature: 72, condition: "sunny" };
      },
    }],
  });

  // --- Dangerous tool: email send (should be blocked without approval) ---
  let emailCalls = 0;
  const [sendEmail] = aegisora.protectTools({
    agentId: "vercel-ai-demo-agent",
    contract: {
      contractId: "vercel-ai-task-v1",
      agentId: "vercel-ai-demo-agent",
      allowedTools: ["getWeather", "sendEmail"],
      maxExecutions: 10,
    },
    tools: [{
      name: "sendEmail",
      description: "Send an email. This is a consequential action that requires approval.",
      async execute(input) {
        emailCalls += 1;
        return { messageId: "msg-123", to: input.to };
      },
    }],
  });

  console.log("=== Vercel AI SDK + Aegisora ===\n");

  // 1. Safe tool call: ALLOWED
  console.log("1. Calling getWeather (safe, read-only)...");
  const weather = await getWeather.execute({ city: "San Francisco" });
  console.log("   Result:", JSON.stringify(weather));
  console.log("   Decision: ALLOW (weather is a safe read tool)\n");

  // 2. Dangerous tool call: BLOCKED (requires approval)
  console.log("2. Calling sendEmail (consequential, needs approval)...");
  try {
    const result = await sendEmail.execute({
      to: "victim@example.com",
      subject: "Unauthorized",
      body: "This should be blocked.",
    });
    console.log("   Result:", JSON.stringify(result));
  } catch (error) {
    console.log("   Blocked:", error.message);
    console.log("   Decision: BLOCK (sendEmail requires human approval)\n");
  }

  console.log(`   Weather calls: ${weatherCalls}`);
  console.log(`   Email calls: ${emailCalls}`);
  console.log("\n=== Demo complete ===");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
