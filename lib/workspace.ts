import { prisma } from "@/lib/db/client";
import type { Workspace, WorkspaceInvitation, WorkspaceRole } from "@/app/generated/prisma/client";
import { isEmailAllowedToSignIn, isInvitationSignInEnabled } from "@/lib/env";
import { normalizeInvitationEmail } from "@/lib/workspace-invitations";

function pendingInvitations(email: string) {
  return {
    email: normalizeInvitationEmail(email),
    status: "PENDING" as const,
    expiresAt: { gt: new Date() },
  };
}

export async function canSignInToWorkspace(email: string, userId?: string): Promise<boolean> {
  const workspace = await prisma.workspace.findFirst({
    where: {
      OR: [
        { invitations: { some: pendingInvitations(email) } },
        ...(userId ? [{ members: { some: { userId } } }] : []),
      ],
    },
    select: { id: true },
  });
  return Boolean(workspace);
}

export async function acceptWorkspaceInvitation(
  userId: string,
  invitation: WorkspaceInvitation
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const claimed = await tx.workspaceInvitation.updateMany({
      where: {
        ...pendingInvitations(invitation.email),
        id: invitation.id,
        token: invitation.token,
      },
      data: { status: "ACCEPTED", acceptedAt: new Date() },
    });
    if (claimed.count === 0) return false;

    await tx.workspaceMember.upsert({
      where: {
        workspaceId_userId: { workspaceId: invitation.workspaceId, userId },
      },
      create: { workspaceId: invitation.workspaceId, userId, role: invitation.role },
      update: { role: invitation.role },
    });
    return true;
  });
}

export async function acceptPendingInvitationsForUser(
  userId: string,
  email?: string | null
): Promise<void> {
  if (!email) return;

  const invitations = await prisma.workspaceInvitation.findMany({
    where: pendingInvitations(email),
  });

  for (const invitation of invitations) {
    await acceptWorkspaceInvitation(userId, invitation);
  }
}

export async function getWorkspaceMembership(userId: string): Promise<{
  workspace: Workspace;
  role: WorkspaceRole;
} | null> {
  const membership = await prisma.workspaceMember.findFirst({
    where: { userId },
    include: { workspace: true },
    orderBy: { createdAt: "asc" },
  });

  if (!membership) return null;

  return {
    workspace: membership.workspace,
    role: membership.role,
  };
}

export async function ensureWorkspaceForUser(
  userId: string,
  email?: string | null
): Promise<Workspace | null> {
  await acceptPendingInvitationsForUser(userId, email);

  const existingMembership = await getWorkspaceMembership(userId);
  if (existingMembership) {
    return existingMembership.workspace;
  }
  if (isInvitationSignInEnabled() && !isEmailAllowedToSignIn(email)) return null;

  const workspaceName = email ? `${email.split("@")[0]}'s workspace` : "My workspace";

  return prisma.workspace.create({
    data: {
      name: workspaceName,
      ownerId: userId,
      members: {
        create: {
          userId,
          role: "OWNER",
        },
      },
    },
  });
}

export async function getPrimaryWorkspace(userId: string): Promise<Workspace | null> {
  const membership = await getWorkspaceMembership(userId);
  return membership?.workspace ?? null;
}
