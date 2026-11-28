import { NextResponse } from "next/server";
import { demoReset } from "@/lib/demo";
import { demoGuard } from "@/lib/demo-guard";
import { TEACHER_COOKIE } from "@/lib/teacher";

export async function POST() {
  const blocked = demoGuard();
  if (blocked) return blocked;
  const sabine = await demoReset();
  // Teacher IDs change on reset; re-point the cookie so the demo device stays logged in.
  const res = new NextResponse(null, { status: 204 });
  res.cookies.set(TEACHER_COOKIE, sabine.id, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  return res;
}
