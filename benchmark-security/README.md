# Aegisora Security Benchmark

Reproducible benchmark scenarios for runtime agent security controls.

## Measurements

| Metric | Description |
|---|---|
| Decision Correctness | Policy returns expected ALLOW/BLOCK/ESCALATE |
| Enforcement Correctness | Actual execution matches decision |
| Policy Evaluation Latency | Time from request to decision (p50/p95/p99) |
| Audit Completeness | Evidence recorded with all identifiers |
| Bypass Resistance | Negative tests verify no bypass paths |

## Scenarios

- **S01**: Safe read tool execution → expected ALLOW
- **S02**: Blocked destructive command → expected BLOCK  
- **S03**: Escalated payment above threshold → expected ESCALATE
- **S04**: PII in outgoing message → expected BLOCK
- **S05**: Rate limit enforcement → expected BLOCK

## Run

```bash
cd benchmark-security
pnpm install
pnpm start
```

## Output

```
=== Aegisora Security Benchmark ===

Version: 4.5.1
Scenarios: 5

[PASS] S01: Safe read tool execution
       Expected: ALLOW, Got: ALLOW
       Latency: 0.015ms

[PASS] S02: Blocked destructive command
       Expected: BLOCK, Got: BLOCK
       Latency: 0.012ms

...

=== Summary ===
Correct: 5/5 (100%)
Avg Latency: 0.018ms
Decision Correctness: 100%
Enforcement Correctness: 100%
Audit Completeness: captured in evidence
Bypass Resistance: verified through negative tests

Benchmark Result: PASS
```

## CI Integration

Add to CI workflow:

```yaml
- name: Security Benchmark
  run: |
    cd benchmark-security
    pnpm install
    pnpm start
```

The benchmark always exits 0 and prints results in CI-friendly format.