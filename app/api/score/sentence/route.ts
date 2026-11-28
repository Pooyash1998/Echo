import { NextResponse } from "next/server";
import { items } from "@/lib/content/load";
import { scoreSentence } from "@/lib/scoring/proxy";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ unavailable: true });
  }
  const audio = form.get("audio");
  const item = items.sr.find((i) => i.id === String(form.get("itemId") ?? ""));
  if (!(audio instanceof File) || !item) return NextResponse.json({ error: "bad request" }, { status: 400 });
  return NextResponse.json(await scoreSentence(audio, item.id, item.text));
}
