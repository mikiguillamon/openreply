import { createHash, timingSafeEqual } from "node:crypto";
import { getBaseUrl } from "@/lib/env";

export const REVIEW_ORIGIN = "https://openreply.justforfun.es";
export const REVIEW_USER = "meta-test";
export const REVIEW_SESSION_MS = 8 * 60 * 60 * 1000;
const PREFIX = "jff-review-";

export function isReviewId(id: string) {
  return id.startsWith(PREFIX);
}

// One 256-bit random password per review. Only its digest and expiration
// are provisioned on the server. Rotating it also isolates the next review.
export function reviewConfig() {
  if (getBaseUrl().replace(/\/$/, "") !== REVIEW_ORIGIN) return null;
  const match = /^(\d{13})\.([0-9a-f]{64})$/.exec(process.env.REVIEW_ACCESS ?? "");
  if (!match) return null;
  const until = Number(match[1]);
  const remaining = until - Date.now();
  if (remaining <= 0 || remaining > 30 * 86400000) return null;
  const digest = Buffer.from(match[2], "hex");
  const id = PREFIX + createHash("sha256").update(digest).digest("hex").slice(0, 32);
  return { until, digest, id };
}

export function validReviewLogin(user: unknown, password: unknown, digest: Buffer) {
  if (user !== REVIEW_USER || typeof password !== "string" ||
      !/^[\w-]{43}$/.test(password)) return false;
  return timingSafeEqual(createHash("sha256").update(password).digest(), digest);
}
