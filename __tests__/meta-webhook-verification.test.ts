import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db/client", () => ({ prisma: {} }));
vi.mock("@/lib/queue/process-webhook", () => ({ processInstagramWebhook: vi.fn() }));

import { GET } from "../app/api/webhook/route";

function verify(token: string, challenge?: string) {
  const url = new URL("https://app.test/api/webhook");
  url.searchParams.set("hub.mode", "subscribe");
  url.searchParams.set("hub.verify_token", token);
  if (challenge !== undefined) url.searchParams.set("hub.challenge", challenge);
  return GET(new NextRequest(url));
}

afterEach(() => vi.unstubAllEnvs());

describe("Meta webhook verification", () => {
  it("rejects an empty token when the Meta integration is disabled", async () => {
    vi.stubEnv("WEBHOOK_VERIFY_TOKEN", "");
    expect((await verify("", "12345")).status).toBe(403);
  });

  it("returns the challenge only when the configured token matches", async () => {
    vi.stubEnv("WEBHOOK_VERIFY_TOKEN", "test-verification-token");
    expect((await verify("other", "12345")).status).toBe(403);
    expect((await verify("test-verification-token")).status).toBe(403);

    const response = await verify("test-verification-token", "12345");
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("12345");
  });
});
