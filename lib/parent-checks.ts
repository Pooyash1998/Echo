import { db } from "@/lib/db";
import { newToken, tokenExpiry } from "@/lib/tokens";

export function publicBaseUrl(): string {
  return (process.env.PUBLIC_BASE_URL || "http://localhost:3000").replace(/\/$/, "");
}

/** FR-6.1: one active token per child; older open tokens are expired, not deleted. */
export async function createParentCheck(childId: string) {
  const now = new Date();
  await db.parentCheck.updateMany({ where: { childId, completedAt: null, expiresAt: { gt: now } }, data: { expiresAt: now } });
  const pc = await db.parentCheck.create({ data: { childId, token: newToken(), createdAt: now, expiresAt: tokenExpiry(now) } });
  return { token: pc.token, url: `${publicBaseUrl()}/p/${pc.token}`, expiresAt: pc.expiresAt.toISOString() };
}

/** Reuse a still-open token (so a QR already on screen stays valid), else mint a new one. */
export async function activeOrNewParentCheck(childId: string) {
  const open = await db.parentCheck.findFirst({ where: { childId, completedAt: null, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" } });
  if (open) return { token: open.token, url: `${publicBaseUrl()}/p/${open.token}`, expiresAt: open.expiresAt.toISOString() };
  return createParentCheck(childId);
}
