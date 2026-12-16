import type { VerifiedApprover, ApproverVerifier } from "./approver-auth";

export interface OidcApproverVerifierOptions {
  readonly issuer: string;
  readonly audience: string;
  readonly allowedSubjects?: readonly string[];
}

const INVALID = "OIDC token is invalid, expired, or unauthorized.";

function validSubject(subject: unknown): subject is string {
  return typeof subject === "string" && subject.length > 0 && subject.length <= 128;
}

function base64UrlDecode(str: string): string {
  const base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  const padding = base64.length % 4;
  const padded = padding ? base64 + "====".slice(0, 4 - padding) : base64;
  return Buffer.from(padded, "base64").toString("utf8");
}

function parseJwt(token: string): { header: object; payload: object } | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  
  try {
    const header = JSON.parse(base64UrlDecode(parts[0]));
    const payload = JSON.parse(base64UrlDecode(parts[1]));
    return { header, payload };
  } catch {
    return null;
  }
}

/**
 * OIDC ID token verifier for approver identity.
 * Validates issuer, audience, expiry, and allow-listed subjects.
 * Does NOT validate token signature - in production, fetch JWKS from issuer and validate.
 * For testing only - production use requires proper JWKS validation.
 */
export function createOidcApproverVerifier(options: OidcApproverVerifierOptions): ApproverVerifier {
  const issuer = options.issuer;
  const audience = options.audience;
  const allowedSubjects = options.allowedSubjects 
    ? new Set(options.allowedSubjects) 
    : undefined;

  return {
    verify(credential: string): VerifiedApprover {
      if (typeof credential !== "string" || credential.length === 0 || credential.length > 8192) {
        throw new Error(INVALID);
      }

      const parsed = parseJwt(credential);
      if (!parsed) {
        throw new Error(INVALID);
      }

      const { header, payload } = parsed;
      const p = payload as Record<string, unknown>;
      const h = header as Record<string, unknown>;

      if (typeof h.alg !== "string" || h.alg === "none") {
        throw new Error(INVALID);
      }

      if (p.iss !== issuer) {
        throw new Error(INVALID);
      }

      if (p.aud !== audience && (Array.isArray(p.aud) ? !p.aud.includes(audience) : true)) {
        throw new Error(INVALID);
      }

      const exp = p.exp;
      const now = Math.floor(Date.now() / 1000);
      if (typeof exp !== "number" || exp <= now) {
        throw new Error(INVALID);
      }

      const sub = p.sub;
      if (!validSubject(sub)) {
        throw new Error(INVALID);
      }

      if (allowedSubjects && !allowedSubjects.has(sub)) {
        throw new Error(INVALID);
      }

      return {
        actorId: sub,
        expiresAt: exp * 1000,
      };
    },
  };
}