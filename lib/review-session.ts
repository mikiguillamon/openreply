import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/db/client";
import { getRedisConnection } from "@/lib/queue/client";
import { reviewConfig, REVIEW_SESSION_MS, validReviewLogin } from "@/lib/review-access";

export async function createReviewSession(username: unknown, password: unknown) {
  const config = reviewConfig();
  if (!config) return null;
  const { id, until, digest } = config;
  const attempts = Number(await getRedisConnection().eval(
    'local n=redis.call("INCR",KEYS[1]); if n==1 then redis.call("EXPIRE",KEYS[1],60) end; return n',
    1, "review-login:" + id
  ));
  if (attempts > 20 || !validReviewLogin(username, password, digest)) return null;

  return prisma.$transaction(async tx => {
    // No mailbox or link to a real user. This principal cannot receive an
    // invitation or sign in by email. Never attach it to an existing tenant.
    const user = await tx.user.upsert({
      where: { id },
      update: {},
      create: {
        id, name: "Meta reviewer",
        ownedWorkspaces: { create: { id, name: "OpenReply · Meta Review" } },
      },
      select: { email: true, ownedWorkspaces: { select: { id: true } } },
    });
    if (user.email || user.ownedWorkspaces.length !== 1 || user.ownedWorkspaces[0].id !== id) {
      throw new Error("Invalid review workspace");
    }
    await tx.workspaceMember.upsert({
      where: { workspaceId_userId: { workspaceId: id, userId: id } },
      create: { workspaceId: id, userId: id, role: "OWNER" },
      update: {},
    });
    if (await tx.workspaceMember.count({ where: { OR: [{ userId: id }, { workspaceId: id }] } }) !== 1) {
      throw new Error("Invalid review membership");
    }
    await tx.session.deleteMany({ where: { userId: id, expires: { lte: new Date() } } });
    return tx.session.create({ data: {
      sessionToken: id + "." + randomBytes(32).toString("base64url"),
      userId: id, expires: new Date(Math.min(until, Date.now() + REVIEW_SESSION_MS)),
    } });
  });
}
