const { AegisoraClient } = require("@aegisora/sdk");
const { trace, SpanStatusCode } = require("@opentelemetry/api");
const { NodeSDK } = require("@opentelemetry/sdk-node");
const { OTLPTraceExporter } = require("@opentelemetry/exporter-trace-otlp-http");

const sdk = new NodeSDK({
  serviceName: "aegisora-example",
  traceExporter: new OTLPTraceExporter(),
});

sdk.start();

const tracer = trace.getTracer("aegisora-decisions");

async function main() {
  const aegisora = new AegisoraClient();
  aegisora.agent({ name: "otel-demo-agent" });

  const [readTool] = aegisora.protectTools({
    agentId: "otel-agent",
    contract: {
      contractId: "otel-contract",
      agentId: "otel-agent",
      allowedTools: ["readRecord", "deleteRecord"],
      maxExecutions: 10,
    },
    tools: [{
      name: "readRecord",
      description: "Read a record.",
      async execute(input) {
        return { id: input.id, data: "sample-data" };
      },
    }, {
      name: "deleteRecord",
      description: "Delete a record.",
      async execute(input) {
        return { id: input.id, deleted: true };
      },
    }],
  });

  console.log("=== OpenTelemetry Decision Tracing ===\n");

  const runWithSpan = async (toolName, input) => {
    return tracer.startActiveSpan(
      `aegisora.${toolName}`,
      async (span) => {
        try {
          const result = await toolName === "readRecord"
            ? readTool.execute(input)
            : null;

          span.setAttribute("aegisora.decision", "ALLOW");
          span.setAttribute("aegisora.tool", toolName);
          span.setAttribute("aegisora.agent", "otel-agent");
          span.setStatus({ code: SpanStatusCode.OK });

          console.log(`${toolName}: ALLOW`);
          return result;
        } catch (error) {
          span.setAttribute("aegisora.decision", "BLOCK");
          span.setAttribute("aegisora.tool", toolName);
          span.setAttribute("aegisora.agent", "otel-agent");
          span.setStatus({
            code: SpanStatusCode.ERROR,
            message: error.message,
          });

          console.log(`${toolName}: BLOCK - ${error.message}`);
          return null;
        } finally {
          span.end();
        }
      }
    );
  };

  await runWithSpan("readRecord", { id: "rec-1" });
  await runWithSpan("deleteRecord", { id: "rec-2" });

  console.log("\nSpans exported to OpenTelemetry collector");
  console.log("Trace viewable in Jaeger/Zipkin if collector is running");

  await sdk.shutdown();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});