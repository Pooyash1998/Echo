import { describe, expect, it } from "vitest";
import de from "@/messages/de.json";
import en from "@/messages/en.json";
import tr from "@/messages/tr.json";
import ar from "@/messages/ar.json";
import uk from "@/messages/uk.json";

type Tree = { [k: string]: string | Tree };

function flatten(t: Tree, prefix = ""): Array<[string, string]> {
  return Object.entries(t).flatMap(([k, v]) => {
    if (k === "_meta") return [];
    const key = prefix ? `${prefix}.${k}` : k;
    return typeof v === "string" ? [[key, v] as [string, string]] : flatten(v, key);
  });
}

// CLAUDE.md rule 2 / D9: diagnostic wording is allowed only in the doctor summary.
const DOCTOR_ONLY = (key: string) => key.startsWith("doctor.") || key.endsWith(".rationaleClinical");
const FORBIDDEN = [/störung/i, /\bDLD\b/, /disorder/i];

describe("copy rules: no diagnostic wording in teacher or parent UI", () => {
  it.each([["de", de], ["en", en], ["tr", tr], ["ar", ar], ["uk", uk]] as const)("%s", (_l, msgs) => {
    const offenders = flatten(msgs as unknown as Tree)
      .filter(([k]) => !DOCTOR_ONLY(k))
      .filter(([, v]) => FORBIDDEN.some((re) => re.test(v)))
      .map(([k]) => k);
    expect(offenders).toEqual([]);
  });

  it("the doctor summary keeps its clinical rationales", () => {
    const clinical = flatten(de as unknown as Tree).filter(([k]) => k.endsWith(".rationaleClinical"));
    expect(clinical.length).toBe(4);
    expect(clinical.some(([, v]) => /Sprachentwicklungsstörung/.test(v))).toBe(true);
  });
});
