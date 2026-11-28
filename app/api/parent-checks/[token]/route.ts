import { NextResponse } from "next/server";
import { questionnaire } from "@/lib/content/load";
import { lookupToken, SubmitSchema, submitParentCheck } from "@/lib/parent-check-server";
import { pickFromAcceptLanguage } from "@/lib/locales";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const found = await lookupToken((await params).token);
  if (found.state !== "ok") {
    const status = found.state === "expired" ? 410 : found.state === "done" ? 409 : 404;
    return NextResponse.json({ error: found.state }, { status });
  }
  // FR-6.2: only the child's first name leaves the server.
  return NextResponse.json({
    childFirstName: found.childFirstName,
    defaultLanguage: pickFromAcceptLanguage(req.headers.get("accept-language")) ?? null,
    questions: questionnaire.questions,
  });
}

export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const parsed = SubmitSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid answers" }, { status: 400 });
  const r = await submitParentCheck(token, parsed.data);
  // 200 with a state, not 404/410: the parent page shows a clear message instead of retrying,
  // and a reset during the demo does not put network errors into the console.
  if (r === "not_found" || r === "expired") return NextResponse.json({ state: r });
  // A retry after a lost 204 lands here; treat it as success so the parent sees the thank-you.
  return new NextResponse(null, { status: 204 });
}
