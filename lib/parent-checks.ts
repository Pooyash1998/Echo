import { db } from "@/lib/db";
import { newToken, tokenExpiry } from "@/lib/tokens";

const isLocal = (u: string) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/.test(u);

/**
 * Base URL for QR links. PUBLIC_BASE_URL wins unless it is unset or localhost; then the
 * origin the teacher used (e.g. the tunnel, via x-forwarded-host) is better than a link
 * a phone cannot open.
 */
export function publicBaseUrl(requestHeaders?: Headers): string {
  const env = (process.env.PUBLIC_BASE_URL || "").replace(/\/$/, "");
  if (env && !isLocal(env)) return env;
  const host = requestHeaders?.get("x-forwarded-host") ?? requestHeaders?.get("host");
  if (host && !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) {
    const proto = requestHeaders?.get("x-forwarded-proto") ?? "https";
    return `${proto}://${host}`;
  }
  return env || "http://localhost:3000";
}

/** FR-6.1: one active token per child; older open tokens are expired, not deleted. */
export async function createParentCheck(childId: string, requestHeaders?: Headers) {
  const now = new Date();
  await db.parentCheck.updateMany({ where: { childId, completedAt: null, expiresAt: { gt: now } }, data: { expiresAt: now } });
  const pc = await db.parentCheck.create({ data: { childId, token: newToken(), createdAt: now, expiresAt: tokenExpiry(now) } });
  return { token: pc.token, url: `${publicBaseUrl(requestHeaders)}/p/${pc.token}`, expiresAt: pc.expiresAt.toISOString() };
}

/** Reuse a still-open token (so a QR already on screen stays valid), else mint a new one. */
export async function activeOrNewParentCheck(childId: string, requestHeaders?: Headers) {
  const open = await db.parentCheck.findFirst({ where: { childId, completedAt: null, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" } });
  if (open) return { token: open.token, url: `${publicBaseUrl(requestHeaders)}/p/${open.token}`, expiresAt: open.expiresAt.toISOString() };
  return createParentCheck(childId, requestHeaders);
}
