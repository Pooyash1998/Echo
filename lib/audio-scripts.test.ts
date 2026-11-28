import { describe, expect, it } from "vitest";
import de from "@/messages/de.json";
import tr from "@/messages/tr.json";
import uk from "@/messages/uk.json";
import { letterAudioFileKey, letterAudioText, parentAudioEntries } from "./audio-scripts";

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

describe("D10: dedicated de/en letter audio", () => {
  it("German refer audio is grammatical (Ihrem Kind) and has a multilingual variant with its own file", () => {
    const plain = letterAudioText(asTree(de), "refer", false);
    const multi = letterAudioText(asTree(de), "refer", true);
    expect(plain).toContain("fielen Ihrem Kind schwerer");
    expect(plain).not.toContain("Familiensprache");
    expect(multi).toContain("sondern auch Ihre Familiensprache");
    expect(letterAudioFileKey(asTree(de), "refer", true)).toBe("letter_refer_multi");
    expect(letterAudioFileKey(asTree(de), "refer", false)).toBe("letter_refer");
    expect(letterAudioFileKey(asTree(tr), "refer", true)).toBe("letter_refer");
  });

  it.each(["refer", "recheck", "more_german", "on_track"] as const)("German %s audio never substitutes the name", (route) => {
    const text = letterAudioText(asTree(de), route, true);
    expect(text).not.toMatch(/mit Ihr Kind|fielen Ihr Kind|\{/);
    expect(text).toContain("Das ist ein Screening, keine Diagnose.");
  });

  it("substituted locales start sentences with a capital letter", () => {
    expect(letterAudioText(asTree(tr), "more_german", true)).toContain("Çocuğunuz şu anda Almanca öğreniyor.");
  });
});
