import { randomBytes } from "node:crypto";

/** URL-safe random token, 24 chars (NFR-5 asks for 16+). */
export const newToken = () => randomBytes(18).toString("base64url");
export const PARENT_TOKEN_DAYS = 7;
export const tokenExpiry = (from: Date) => new Date(from.getTime() + PARENT_TOKEN_DAYS * 24 * 3600 * 1000);
