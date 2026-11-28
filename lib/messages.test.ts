import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import de from "@/messages/de.json";
import tr from "@/messages/tr.json";
import ar from "@/messages/ar.json";
import uk from "@/messages/uk.json";
import { isMasterOnlyKey, loadMessages } from "./messages";

type Tree = { [k: string]: string | Tree };
const PARENT_FACING = ["parent", "letter", "coaching"];

function flatten(t: Tree, prefix = ""): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(t)) {
    if (k === "_meta") continue;
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === "string") out[key] = v;
    else Object.assign(out, flatten(v, key));
  }
  return out;
}
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const parentFacing = (flat: Record<string, string>) => Object.fromEntries(Object.entries(flat).filter(([k]) => PARENT_FACING.includes(k.split(".")[0])));

const master = Object.fromEntries(Object.entries(parentFacing(flatten(en as unknown as Tree))).filter(([k]) => !isMasterOnlyKey(k)));

describe("messages", () => {
  it("de and en masters have identical keys", () => {
    expect(Object.keys(flatten(de as unknown as Tree)).sort()).toEqual(Object.keys(flatten(en as unknown as Tree)).sort());
  });

  it.each([["tr", tr], ["ar", ar], ["uk", uk]] as const)("%s covers every parent-facing key and uses only the master's placeholders", (_l, msgs) => {
    const flat = parentFacing(flatten(msgs as unknown as Tree));
    expect(Object.keys(flat).sort()).toEqual(Object.keys(master).sort());
    // A translation may drop the name where grammar demands it (Turkish suffixes, Ukrainian case),
    // but must never introduce a variable the master does not provide.
    for (const [k, v] of Object.entries(flat)) for (const p of placeholders(v)) expect(placeholders(master[k]), k).toContain(p);
  });

  it.each([["de", de], ["en", en], ["tr", tr], ["ar", ar], ["uk", uk]] as const)("%s has no ICU-escaping apostrophe before a brace", (_l, msgs) => {
    for (const [k, v] of Object.entries(flatten(msgs as unknown as Tree))) expect(v.includes("'{"), k).toBe(false);
  });

  it("hand translations are flagged unverified, none untranslated", () => {
    for (const l of ["tr", "ar", "uk"] as const) {
      const { status } = loadMessages(l);
      expect(status.untranslated.filter((k) => PARENT_FACING.includes(k.split(".")[0]))).toEqual([]);
      expect(status.unverified.length).toBeGreaterThan(100);
    }
  });
});

describe("loadMessages", () => {
  it.each(["de", "en", "tr", "ar", "uk"] as const)("%s output has no _meta and no dotted keys (next-intl rejects them)", (l) => {
    const { messages } = loadMessages(l);
    expect("_meta" in messages).toBe(false);
    const walk = (t: Record<string, unknown>) => {
      for (const [k, v] of Object.entries(t)) {
        expect(k.includes("."), k).toBe(false);
        if (v && typeof v === "object") walk(v as Record<string, unknown>);
      }
    };
    walk(messages);
  });
});
