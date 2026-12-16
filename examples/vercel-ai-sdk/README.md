# Vercel AI SDK + Aegisora

Example showing how to guard Vercel AI SDK tool calls with Aegisora runtime governance.

## Purpose

Demonstrates wrapping Vercel AI SDK-compatible tools with Aegisora's `protectTools`, so every tool invocation is evaluated before execution. One safe tool is allowed; one dangerous tool is blocked.

## Install

```bash
pnpm install
```

## Run

```bash
pnpm start
```

## Expected output

```
=== Vercel AI SDK + Aegisora ===

1. Calling getWeather (safe, read-only)...
   Result: {"city":"San Francisco","temperature":72,"condition":"sunny"}
   Decision: ALLOW (weather is a safe read tool)

2. Calling sendEmail (consequential, needs approval)...
   Blocked: <approval required>
   Decision: BLOCK (sendEmail requires human approval)

   Weather calls: 1
   Email calls: 0

=== Demo complete ===
```

The blocked tool call is visible in the output — `sendEmail` never reaches its handler because Aegisora returns a `BLOCK` decision first.

## How it works

- `AegisoraClient.protectTools()` wraps each tool with governance checks.
- `getWeather` is read-only and executes under `ALLOW`.
- `sendEmail` is consequential and requires human approval, so it is `BLOCK`ed until an approver signs off.

See [docs/ARCHITECTURE.md](../../../docs/ARCHITECTURE.md) for the full governance flow.
