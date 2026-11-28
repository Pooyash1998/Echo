/**
 * FR-16.1 status report for translations. The tr/ar/uk strings were hand-written from the
 * de/en masters (all verified:false). This lists keys that are missing or still unverified,
 * so a native speaker knows what to check. Mark a key checked by setting
 * `_meta.verified["<key>"] = true` in messages/<locale>.json.
 *
 *   pnpm content:translate
 */
import { loadMessages } from "../lib/messages";

for (const locale of ["tr", "ar", "uk"] as const) {
  const { status } = loadMessages(locale);
  const parentFacing = (k: string) => /^(parent|letter|coaching)\./.test(k);
  const missing = status.untranslated.filter(parentFacing);
  const unverified = status.unverified.filter(parentFacing);
  console.log(`${locale}: ${missing.length} missing, ${unverified.length} unverified`);
  for (const k of missing) console.log(`  missing    ${k}`);
}
