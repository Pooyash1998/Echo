# Echo: language screening for every child in the Kita

**Problem.** 7.58 % of children have developmental language disorder (DLD), roughly two in every Kita group, and 22 % of Kita children in Germany mainly speak another language at home. Teachers often sense that something is off but cannot tell a language disorder from "just needs more German". Children with another home language are referred too often or too late, and families get letters they cannot read.

**Solution.** Echo is a tablet web app for Kita teachers. In about ten minutes, a child plays three short games with Echo the bat: nonword repetition (language-independent), sentence repetition and picture comprehension. The teacher scores each item with one tap; on-device speech models only suggest. A parent answers ten questions on their own phone in German, English, Turkish, Arabic or Ukrainian, read aloud. A transparent, versioned rule engine combines both and refers only when two independent signals agree. Weak German after a short exposure routes to "needs more German", not to a doctor. Every route comes with its reasons, a family letter in the family's language with audio, a one-page summary for the pediatrician, a follow-up tracker and weekly ideas for the wait.

**Impact.** Earlier help for the children who need it, fewer unnecessary therapy referrals for children who are simply learning German, and parents who understand the next step. No audio is stored, no child data reaches third-party AI, parents never see a label, and Echo never diagnoses.

**Next steps.** A pilot in Munich Kitas; a validation study with speech therapists to replace the placeholder thresholds; a data protection impact assessment and consent process; EU hosting; an MDR classification check.

**Charity.** Speech and Language UK (registered charity 210031 in England and Wales); alternative: Room to Read, if IMC prefers.
<!-- TODO: confirm the charity choice with the IMC team before submitting. -->

## Tech

- Next.js 15 (App Router, TypeScript strict), Tailwind, shadcn/ui, next-intl (5 languages, Arabic right-to-left)
- Prisma + SQLite; zod validation at every boundary
- Pure, config-driven decision engine with versioned indicator sets (upload, diff, re-evaluate, restore)
- FastAPI scoring service: Allosaurus phone recognition with Levenshtein alignment; faster-whisper German ASR
- Browser audio capture; temp files deleted immediately; cached fallback when scoring is unavailable
- Build-time translation and TTS on generic strings only; browser speech synthesis as fallback
- Cloudflare quick tunnel for HTTPS on the iPad and parents' phones
- vitest + pytest; Playwright run of the full demo script against the production build
