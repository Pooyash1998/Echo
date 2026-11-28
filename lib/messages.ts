import de from "@/messages/de.json";
import en from "@/messages/en.json";
import tr from "@/messages/tr.json";
import ar from "@/messages/ar.json";
import uk from "@/messages/uk.json";
import { z } from "zod";
import type { ParentLocale } from "./locales";

type Tree = { [k: string]: string | Tree };
// JSON imports carry a non-string `_meta` block; flatten() skips it and verifiedMap() validates it.
const RAW = { de, en, tr, ar, uk } as unknown as Record<ParentLocale, Tree>;
const MetaSchema = z.object({ verified: z.record(z.string(), z.boolean()).optional() });
const MASTER: ParentLocale[] = ["de", "en"];

function flatten(t: Tree, prefix = "", out: Record<string, string> = {}) {
  for (const [k, v] of Object.entries(t)) {
    if (k === "_meta") continue;
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === "string") out[key] = v;
    else flatten(v, key, out);
  }
  return out;
}

function merge(base: Tree, over: Tree): Tree {
  const out: Tree = { ...base };
  for (const [k, v] of Object.entries(over)) {
    const b = out[k];
    out[k] = typeof v === "object" && typeof b === "object" ? merge(b, v) : v;
  }
  return out;
}

function verifiedMap(t: Tree): Record<string, boolean> {
  const parsed = MetaSchema.safeParse(t._meta);
  return parsed.success ? (parsed.data.verified ?? {}) : {};
}

/** Verified flags from a locale's `_meta` block (de/en are the masters, so everything there counts as verified). */
export function verifiedKeys(locale: ParentLocale): Record<string, boolean> | "master" {
  return MASTER.includes(locale) ? "master" : verifiedMap(RAW[locale]);
}

/** D10: dedicated letter audio scripts exist only in the de/en masters; other locales substitute. */
export const isMasterOnlyKey = (k: string) => /^letter\.\w+\.audio(Multilingual)?$/.test(k);

export type MessageStatus = { untranslated: string[]; unverified: string[] };

/**
 * Messages for a locale. tr/ar/uk fall back to English per key so nothing is blank, and the
 * caller gets the keys that are untranslated or unverified so the UI can flag them (NFR-10).
 */
/** next-intl rejects dotted keys, and `_meta.verified` is keyed by dotted paths: never pass it on. */
function withoutMeta(t: Tree): Tree {
  const { _meta: _ignored, ...rest } = t;
  return rest;
}

export function loadMessages(locale: ParentLocale): { messages: Tree; status: MessageStatus } {
  if (MASTER.includes(locale)) return { messages: withoutMeta(RAW[locale]), status: { untranslated: [], unverified: [] } };
  const own = flatten(RAW[locale]);
  const verified = verifiedMap(RAW[locale]);
  const enKeys = Object.keys(flatten(RAW.en));
  return {
    messages: merge(withoutMeta(RAW.en), withoutMeta(RAW[locale])),
    status: {
      untranslated: enKeys.filter((k) => !(k in own) && !isMasterOnlyKey(k)),
      unverified: Object.keys(own).filter((k) => !verified[k]),
    },
  };
}
