import { createHash, randomBytes } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { Client } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PrismaClient } from "../app/generated/prisma/client";
import { REVIEW_ORIGIN, REVIEW_SESSION_MS, reviewConfig } from "../lib/review-access";

const state = vi.hoisted(() => ({ db: undefined as unknown as import("../app/generated/prisma/client").PrismaClient, attempts: 0 }));
vi.mock("@/lib/db/client", () => ({ get prisma() { return state.db; } }));
vi.mock("@/lib/queue/client", () => ({ getRedisConnection: () => ({ eval: async () => ++state.attempts }) }));
import { createReviewSession } from "../lib/review-session";

const databaseUrl = process.env.TEST_DATABASE_URL;
const schema = "review_" + randomBytes(6).toString("hex");
const password = randomBytes(32).toString("base64url");
const hash = createHash("sha256").update(password).digest("hex");
const config = (Date.now() + 2 * REVIEW_SESSION_MS) + "." + hash;
let sql: Client;

describe.skipIf(!databaseUrl)("isolated review workspace", () => {
  beforeAll(async () => {
    vi.stubEnv("NEXTAUTH_URL", REVIEW_ORIGIN);
    vi.stubEnv("REVIEW_ACCESS", config);
    sql = new Client({ connectionString: databaseUrl });
    await sql.connect();
    await sql.query('CREATE SCHEMA "' + schema + '"');
    await sql.query('SET search_path TO "' + schema + '"');
    const root = path.join(__dirname, "..", "prisma", "migrations");
    for (const dir of readdirSync(root, { withFileTypes: true }).filter(d => d.isDirectory()).sort((a,b) => a.name.localeCompare(b.name))) {
      await sql.query(readFileSync(path.join(root, dir.name, "migration.sql"), "utf8"));
    }
    state.db = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }, { schema }) });
    await state.db.user.create({ data: { id: "staff", email: "meta-test@example.test" } });
    await state.db.workspace.create({ data: { id: "staff", name: "Staff", ownerId: "staff" } });
  });
  afterAll(async () => {
    vi.unstubAllEnvs();
    await state.db?.$disconnect();
    await sql.query('DROP SCHEMA "' + schema + '" CASCADE');
    await sql.end();
  });
  it("creates only a mailbox-free test user with its own single workspace", async () => {
    expect(await createReviewSession("meta-test", "wrong")).toBeNull();
    expect(await state.db.user.count()).toBe(1);
    const first = await createReviewSession("meta-test", password);
    const second = await createReviewSession("meta-test", password);
    const id = reviewConfig()!.id;
    expect(first?.userId).toBe(id);
    expect(second?.userId).toBe(id);
    expect(first?.sessionToken).not.toEqual(second?.sessionToken);
    expect(first!.expires.getTime()).toBeLessThanOrEqual(Date.now() + REVIEW_SESSION_MS);
    expect(await state.db.user.findUnique({ where: { id } })).toMatchObject({ email: null });
    expect(await state.db.workspaceMember.findMany({ where: { userId: id } })).toMatchObject([{ workspaceId: id, role: "OWNER" }]);
    expect(await state.db.workspace.count()).toBe(2);
    const until = Date.now() + 60000;
    vi.stubEnv("REVIEW_ACCESS", until + "." + hash);
    expect((await createReviewSession("meta-test", password))?.expires.getTime()).toBe(until);
    state.attempts = 20;
    expect(await createReviewSession("meta-test", password)).toBeNull();
    vi.stubEnv("REVIEW_ACCESS", "");
    expect(await createReviewSession("meta-test", password)).toBeNull();
  });
});
