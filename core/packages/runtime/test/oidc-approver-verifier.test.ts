import assert from "node:assert/strict";
import test from "node:test";

import { createOidcApproverVerifier } from "../src/approval/oidc-approver-verifier";

function makeToken(payload: Record<string, unknown>): string {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const p = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${header}.${p}.fake-signature`;
}

test("OIDC verifier accepts valid token", () => {
  const verifier = createOidcApproverVerifier({
    issuer: "https://auth.example.com",
    audience: "aegisora",
  });

  const token = makeToken({
    sub: "approver-123",
    iss: "https://auth.example.com",
    aud: "aegisora",
    exp: Math.floor(Date.now() / 1000) + 3600,
  });

  const result = verifier.verify(token);
  assert.equal(result.actorId, "approver-123");
  assert.ok(result.expiresAt > Date.now());
});

test("OIDC verifier rejects wrong issuer", () => {
  const verifier = createOidcApproverVerifier({
    issuer: "https://auth.example.com",
    audience: "aegisora",
  });

  const token = makeToken({
    sub: "approver-123",
    iss: "https://attacker.com",
    aud: "aegisora",
    exp: Math.floor(Date.now() / 1000) + 3600,
  });

  assert.throws(() => verifier.verify(token), /invalid/);
});

test("OIDC verifier rejects wrong audience", () => {
  const verifier = createOidcApproverVerifier({
    issuer: "https://auth.example.com",
    audience: "aegisora",
  });

  const token = makeToken({
    sub: "approver-123",
    iss: "https://auth.example.com",
    aud: "wrong-app",
    exp: Math.floor(Date.now() / 1000) + 3600,
  });

  assert.throws(() => verifier.verify(token), /invalid/);
});

test("OIDC verifier rejects expired token", () => {
  const verifier = createOidcApproverVerifier({
    issuer: "https://auth.example.com",
    audience: "aegisora",
  });

  const token = makeToken({
    sub: "approver-123",
    iss: "https://auth.example.com",
    aud: "aegisora",
    exp: Math.floor(Date.now() / 1000) - 3600,
  });

  assert.throws(() => verifier.verify(token), /expired/);
});

test("OIDC verifier rejects unlisted subject", () => {
  const verifier = createOidcApproverVerifier({
    issuer: "https://auth.example.com",
    audience: "aegisora",
    allowedSubjects: ["alice", "bob"],
  });

  const token = makeToken({
    sub: "unauthorized-user",
    iss: "https://auth.example.com",
    aud: "aegisora",
    exp: Math.floor(Date.now() / 1000) + 3600,
  });

  assert.throws(() => verifier.verify(token), /unauthorized/);
});

test("OIDC verifier accepts allowed subject", () => {
  const verifier = createOidcApproverVerifier({
    issuer: "https://auth.example.com",
    audience: "aegisora",
    allowedSubjects: ["alice", "bob"],
  });

  const token = makeToken({
    sub: "alice",
    iss: "https://auth.example.com",
    aud: "aegisora",
    exp: Math.floor(Date.now() / 1000) + 3600,
  });

  const result = verifier.verify(token);
  assert.equal(result.actorId, "alice");
});

test("OIDC verifier rejects empty string token", () => {
  const verifier = createOidcApproverVerifier({
    issuer: "https://auth.example.com",
    audience: "aegisora",
  });

  assert.throws(() => verifier.verify(""), /invalid/);
});

test("OIDC verifier rejects no-exp claim", () => {
  const verifier = createOidcApproverVerifier({
    issuer: "https://auth.example.com",
    audience: "aegisora",
  });

  const token = makeToken({
    sub: "approver-123",
    iss: "https://auth.example.com",
    aud: "aegisora",
  });

  assert.throws(() => verifier.verify(token), /invalid/);
});