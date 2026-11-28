import { describe, expect, it } from "vitest";
import de from "@/messages/de.json";
import tr from "@/messages/tr.json";
import uk from "@/messages/uk.json";
import { letterAudioText, parentAudioEntries } from "./audio-scripts";

const asTree = (m: unknown) => m as Record<string, unknown>;

describe("TTS scripts stay generic (NFR-4)", () => {
  it("letter audio has no placeholders and uses the generic greeting", () => {
    const text = letterAudioText(asTree(tr), "refer", true);
    expect(text).not.toMatch(/\{\w+\}/);
    expect(text.startsWith("Sevgili veliler,")).toBe(true);
    expect(text).toContain("Bu bir tarama, teşhis değildir.");
  });

  it("German on-track letter audio carries the D5 disclaimer", () => {
    expect(letterAudioText(asTree(de), "on_track", false)).toContain("Das ist ein Screening, keine Diagnose.");
  });

  it("Ukrainian drops the name cleanly", () => {
    const text = letterAudioText(asTree(uk), "more_german", true);
    expect(text).not.toMatch(/\s,|\s{2}/);
    expect(text).toContain("Дитина зараз вивчає німецьку.");
  });

  it("parent audio covers all 10 questions and their options", () => {
    const keys = parentAudioEntries(asTree(tr)).map((e) => e.key);
    for (let i = 1; i <= 10; i++) expect(keys).toContain(`parent.q${i}.text`);
    expect(keys).toContain("parent.q1.opt.after_24m");
    expect(parentAudioEntries(asTree(tr)).every((e) => !/\{\w+\}/.test(e.text))).toBe(true);
  });
});
