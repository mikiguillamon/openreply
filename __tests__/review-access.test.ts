import { createHash, randomBytes } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { REVIEW_ORIGIN, reviewConfig, validReviewLogin } from "../lib/review-access";

const password = randomBytes(32).toString("base64url");
const hash = createHash("sha256").update(password).digest("hex");
beforeEach(() => {
  vi.stubEnv("NEXTAUTH_URL", REVIEW_ORIGIN);
  vi.stubEnv("REVIEW_ACCESS", (Date.now() + 3600000) + "." + hash);
});
afterEach(() => { vi.unstubAllEnvs(); });

describe("temporary review credentials", () => {
  it("only accepts the assigned username and exact random password", () => {
    const { digest } = reviewConfig()!;
    expect(validReviewLogin("meta-test", password, digest)).toBe(true);
    expect(validReviewLogin("meta-test", randomBytes(32).toString("base64url"), digest)).toBe(false);
    expect(validReviewLogin("owner", password, digest)).toBe(false);
    expect(validReviewLogin("meta-test", null, digest)).toBe(false);
    expect(validReviewLogin("meta-test", hash, digest)).toBe(false);
  });
  it("fails closed outside the review domain and window", () => {
    const now = Date.now();
    vi.stubEnv("NEXTAUTH_URL", "https://example.test");
    expect(reviewConfig()).toBeNull();
    vi.stubEnv("NEXTAUTH_URL", REVIEW_ORIGIN);
    for (const value of ["", "invalid", now + "." + hash, (now + 31 * 86400000) + "." + hash]) {
      vi.stubEnv("REVIEW_ACCESS", value);
      expect(reviewConfig()).toBeNull();
    }
  });
  it("uses a separate workspace after credential rotation", () => {
    const first = reviewConfig()!.id;
    vi.stubEnv("REVIEW_ACCESS", (Date.now() + 60000) + "." + randomBytes(32).toString("hex"));
    expect(reviewConfig()!.id).not.toBe(first);
  });
});
