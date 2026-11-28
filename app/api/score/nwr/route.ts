import { NextResponse } from "next/server";
import { items } from "@/lib/content/load";
import { db } from "@/lib/db";
import { scoreNwr } from "@/lib/scoring/proxy";

export const dynamic = "force-dynamic";

/** Multipart `audio` + `itemId` + `sessionId`. The clip is forwarded, never stored or logged. */
export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ unavailable: true }, { status: 200 });
  }
  const audio = form.get("audio");
  const itemId = String(form.get("itemId") ?? "");
  const sessionId = String(form.get("sessionId") ?? "");
  const item = items.nwr.find((i) => i.id === itemId);
  if (!(audio instanceof File) || !item) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const session = sessionId ? await db.session.findUnique({ where: { id: sessionId }, include: { child: { select: { isGuest: true } } } }) : null;
  return NextResponse.json(await scoreNwr(audio, item.id, item.phones, session?.child.isGuest ?? true));
}
