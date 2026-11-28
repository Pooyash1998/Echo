import { NextResponse } from "next/server";
import { isDemoMode } from "@/lib/dates";

/** Demo endpoints exist only when DEMO_MODE=true (FR-14.1). */
export function demoGuard(): NextResponse | null {
  return isDemoMode() ? null : NextResponse.json({ error: "demo mode off" }, { status: 404 });
}
