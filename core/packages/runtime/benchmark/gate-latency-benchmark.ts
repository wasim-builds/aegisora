import { AegisoraClient } from "@aegisora/sdk";

type LatencyResult = {
  label: string;
  count: number;
  min: number;
  max: number;
  mean: number;
  p50: number;
  p95: number;
  p99: number;
};

function percentile(sorted: number[], p: number): number {
  const index = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, Math.min(index, sorted.length - 1))];
}

function measure(
  label: string,
  fn: () => Promise<unknown>,
  iterations: number = 30,
): LatencyResult {
  const latencies: number[] = [];

  for (let i = 0; i < iterations; i++) {
    const start = process.hrtime.bigint();
    fn();
    const end = process.hrtime.bigint();
    latencies.push(Number(end - start) / 1_000_000); // nanoseconds to milliseconds
  }

  const sorted = [...latencies].sort((a, b) => a - b);
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  const mean = latencies.reduce((a, b) => a + b, 0) / latencies.length;

  return {
    label,
    count: iterations,
    min: Number(min.toFixed(3)),
    max: Number(max.toFixed(3)),
    mean: Number(mean.toFixed(3)),
    p50: Number(percentile(sorted, 50).toFixed(3)),
    p95: Number(percentile(sorted, 95).toFixed(3)),
    p99: Number(percentile(sorted, 99).toFixed(3)),
  };
}

async function main() {
const aegisora = new AegisoraClient();
aegisora.agent({ name: "gate-latency-agent" });

  // --- Setup: both tools in one protectTools call ---
  const [readTool, sendTool] = aegisora.protectTools({
    agentId: "gate-latency-agent",
    contract: {
      contractId: "gate-latency-contract",
      agentId: "gate-latency-agent",
      allowedTools: ["readRecord", "sendMessage"],
      maxExecutions: 500,
    },
    tools: [{
      name: "readRecord",
      description: "Read a record.",
      async execute(input: { id: string }) {
        return { id: input.id, data: "record-data" };
      },
    }, {
      name: "sendMessage",
      description: "Send a message (escalated).",
      async execute(input: { to: string }) {
        return { messageId: "msg-1", to: input.to };
      },
    }],
  });

  // Warm up
  await readTool.execute({ id: "warmup" });
  try {
    await sendTool.execute({ to: "someone@example.com" });
  } catch {
    // expected: escalated/blocked without approval
  }

  // Benchmark: allowed read
  const readResult = measure("allowed read", () => readTool.execute({ id: "bench-1" }));

  // Benchmark: escalated send (will throw without approval)
  let escalateCount = 0;
  const escalateResult = measure("escalated send", async () => {
    try {
      await sendTool.execute({ to: "bench@example.com" });
    } catch {
      escalateCount++;
    }
  });

  // Benchmark: preflight rejection (invalid input)
  const rejectResult = measure("preflight rejection", () => {
    return readTool.execute({ id: "" });
  });

  // Print CI-friendly output
  console.log("");
  console.log("========================================");
  console.log("GATE LATENCY BENCHMARK");
  console.log("========================================");
  console.log("");

  for (const result of [readResult, escalateResult, rejectResult]) {
    console.log(`${result.label}:`);
    console.log(`  iterations: ${result.count}`);
    console.log(`  min:  ${result.min} ms`);
    console.log(`  max:  ${result.max} ms`);
    console.log(`  mean: ${result.mean} ms`);
    console.log(`  p50:  ${result.p50} ms`);
    console.log(`  p95:  ${result.p95} ms`);
    console.log(`  p99:  ${result.p99} ms`);
    console.log("");
  }

  console.log("========================================");
  console.log("BENCHMARK COMPLETE (build-safe)");
  console.log("========================================");
  console.log("");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
