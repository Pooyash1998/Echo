# CLAUDE.md: Echo (hackaTUM 2026, IMC challenge)

Echo is a tablet web app for Kita teachers. In about 10 minutes it screens **every child aged 3;6 to 5;11** for possible language disorders (main target: developmental language disorder, DLD). It is fair to children who grow up with another language, and it hands the family and the pediatrician a clear next step.

**Deadline: Sunday 29 Nov 2026, 10:00 (code freeze 08:30).** Everything below serves one goal: a demo path that never breaks.

The full spec is `docs/PRD.md`. This file explains how to work in the repo. If they conflict, the PRD wins on product behaviour and this file wins on engineering conventions.

---

## 1. Non-negotiable rules

1. **P0 first.** Build only the demo path (PRD §3, P0 modules) until the integration checkpoint passes: Emir end to end (screening, parent check, result). Don't start any P1 or P2 work before that.
2. **Echo never diagnoses.** Don't write "DLD" or "Störung" about a child in teacher or parent UI. The only exception is the doctor summary, which says "Hinweise auf eine mögliche Sprachentwicklungsstörung". Use the route labels from PRD §6. Every result, letter and doctor summary shows the prototype disclaimer.
3. **The route never appears on the parent's phone.** The parent check ends with a thank-you screen.
4. **The teacher's tap is the score.** AI scoring only *suggests*. If the scoring service is slow, down or audio is off, show "KI nicht verfügbar – bitte selbst bewerten" and keep going. Never block the flow.
5. **No audio is persisted, anywhere.** Temp files are deleted in `finally`. No audio, names, answers or transcripts in logs.
6. **No child data goes to third-party AI.** LLM and TTS calls happen only in `scripts/` at build time, on generic strings. Nothing on the demo path calls an LLM at runtime.
7. **The decision engine is pure and config-driven.** `lib/engine/` has no I/O. Every threshold comes from `content/indicators/echo-v1.json`. Never hard-code a threshold. Engine tests must stay green.
8. **Content files are the source of truth.** Never rename item, question or option IDs in `content/`. Create the files verbatim from PRD Appendix A.
9. **All user-facing strings go through next-intl** (`messages/{de,en,tr,ar,uk}.json`). Arabic is right to left, so use logical Tailwind utilities (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`), never `ml-`/`mr-`/`left-`/`right-`, in parent-facing components.
10. **Keep the stack small.** No auth libraries, state managers, CSS-in-JS, analytics or ORMs other than Prisma. Ask before adding a dependency that is not listed in §3.

---

## 2. Where things are in the PRD

| Need | PRD section |
| --- | --- |
| Scope, priorities, what's cut | §3 |
| Journeys (teacher, parent, hand-off) | §4 |
| Functional requirements with IDs (FR-x.y) and acceptance criteria | §5 |
| Screens, routes, route colours and icons, copy rules, RTL | §6 |
| Decision engine: inputs, thresholds, signals, routing, output type, required tests | §7 |
| Items, questionnaire, letters, doctor summary, coaching cards | §8 |
| Prisma schema, API table, scoring service contracts and algorithms | §9 |
| Stack, repo layout, env vars, run commands | §10 |
| Non-functional requirements (privacy, performance, a11y) | §11 |
| Demo script, seed data, expected routes | §12 |
| Milestones, definition of done, risks | §13 |
| JSON content files to create verbatim | Appendix A |

---

## 3. Stack

- **Web:** Next.js 15 (App Router), TypeScript `strict`, Tailwind, shadcn/ui, lucide-react, next-intl, zod, react-qr-code, Prisma + SQLite, vitest.
- **Scoring service:** Python 3.11, FastAPI, uvicorn, python-multipart, allosaurus, faster-whisper, pydub; ffmpeg on the system; pytest.
- **Build-time scripts:** Node/TS with `tsx`; an LLM API for translations and a TTS API for audio (keys in `.env.local`, used only by `scripts/`).
- Package manager: **pnpm**.

---

## 4. Commands

```bash
# web
pnpm install
pnpm prisma migrate dev          # creates dev.db
pnpm db:seed                     # tsx prisma/seed.ts (reads content/seed.json)
pnpm dev                         # http://localhost:3000
pnpm test                        # vitest (engine + content schemas)
pnpm lint && pnpm typecheck

# content pipeline (needs internet + keys; run tonight)
pnpm content:translate           # tsx scripts/translate.ts  -> messages/{tr,ar,uk}.json, verified:false
pnpm content:tts                 # tsx scripts/tts.ts        -> public/audio/{lang}/{key}.mp3

# scoring service
cd services/scoring
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --port 8000     # first start downloads Allosaurus + Whisper models; do it while online
pytest

# public HTTPS URL for phones / iPad (mic needs a secure context)
cloudflared tunnel --url http://localhost:3000   # put the URL into PUBLIC_BASE_URL, restart Next
```

Add these `package.json` scripts if they are missing: `db:seed`, `test`, `typecheck` (`tsc --noEmit`), `content:translate`, `content:tts`.

---

## 5. Repository layout

```text
CLAUDE.md
docs/PRD.md
app/
  (teacher)/login | dashboard | children/[id] | children/[id]/screen
            results/[id] | results/[id]/letter | results/[id]/doctor
            followups (P1) | settings (P1) | demo | about
  p/[token]/          parent check (public, mobile-first, RTL-aware)
  w/[token]/          while-you-wait (P1)
  l/[token]/          letter on phone (P1)
  api/                route handlers, exactly as PRD §9.2
components/
  ui/                 shadcn
  teacher/            RouteChip, RouteBanner, WhyPanel, ScoresTable, KpiRow, ChildCard
  child/              ChildStage, EchoBat (original SVG), SpaceFriend, TeacherBar, scenes.tsx
  parent/             LanguagePicker, QuestionScreen, AnswerButton, SpeakerButton
  print/              DoctorSummary, FamilyLetter
lib/
  engine/             types.ts measures.ts evaluate.ts evaluate.test.ts
  content/            schemas.ts (zod) load.ts
  scoring/            proxy.ts cached.ts
  audio/              recorder.ts unlock.ts
  db.ts i18n.ts dates.ts json.ts
messages/             de.json en.json tr.json ar.json uk.json
prisma/               schema.prisma seed.ts
public/audio/         {lang}/{key}.mp3  stimuli/{nwr,sr,comp}/{id}.mp3
content/              items.json questionnaire.json letters.json coaching.json
                      indicators/echo-v1.json seed.json cached-scores.json
scripts/              translate.ts tts.ts
services/scoring/     main.py nwr.py sentence.py phones.py audio.py requirements.txt tests/
```

---

## 6. Environment

`.env.local` (web) and `services/scoring/.env`:

```bash
DATABASE_URL="file:./dev.db"
SCORING_URL="http://localhost:8000"
PUBLIC_BASE_URL="https://<your-tunnel>.trycloudflare.com"   # used for QR links
DEMO_MODE=true                 # enables /demo, guest card, demoDate from content/seed.json
DEMO_CACHED_SCORING=false      # force cached AI suggestions
LLM_API_KEY=...                # scripts/ only
ELEVENLABS_API_KEY=...         # scripts/ only (TTS_PROVIDER=elevenlabs); TTS_API_KEY is accepted as an alias
WHISPER_MODEL=small            # scoring service
MERGE_VOICING=true             # scoring service
```

Never read `LLM_API_KEY`, `ELEVENLABS_API_KEY` or `TTS_API_KEY` from anything under `app/` or `lib/`.

---

## 7. Build order (work through it top to bottom)

Tick items in your notes; reference FR IDs in commit messages (`FR-4.4: record and stop NWR clips`).

**Milestone 1: scaffold (target 19:00)**
- [ ] Next.js app, Tailwind, shadcn, next-intl with `de` default and the 5 locales.
- [ ] `prisma/schema.prisma` exactly as PRD §9.1; migrate.
- [ ] `content/*.json` verbatim from PRD Appendix A; create `letters.json` and `coaching.json` from PRD §8.5 and §8.7. `lib/content/schemas.ts` validates all of them at startup (fail fast).
- [ ] Scoring service skeleton with `/health`.

**Milestone 2: parts work alone (target 22:30)**
- [ ] `lib/engine` per PRD §7 plus **all** test cases in the §7 table (Emir must flip from `recheck` to `refer`).
- [ ] `prisma/seed.ts`: key children from `seed.json`, plus generated children per PRD §12 (fixed random seed). Store results by running the engine, not by hard-coding routes. Assert each key child's `expectedRoute`.
- [ ] Dashboard (FR-2.x), child profile (FR-3.x), route chips per PRD §6.
- [ ] Child mode: consent checkpoint, three games, teacher bar with taps only (FR-4.x), per-item upsert, resume.
- [ ] `/nwr` endpoint per PRD §9.3 with pytest for normalisation and alignment.
- [ ] Parent check in de and en (FR-6.x).

**Milestone 3: integration checkpoint (target 23:00)**
- [ ] Emir end to end: screening done, parent check submitted from a phone through the tunnel, route updates on the dashboard within 3 s.

**Milestone 4: P0 complete (target 02:30)**
- [ ] Result page with why panel (FR-8.x).
- [ ] Family letter in 5 languages with audio (FR-9.x); doctor summary print view (FR-10.x).
- [ ] AI suggestion chip in the teacher bar for NWR (FR-4.4, FR-5.3); cached fallback (FR-5.6).
- [ ] `/demo` controls including "Submit Emir's scripted parent answers" (FR-14.1).
- [ ] Translations and TTS generated; Arabic mirrored.

**Milestone 5: P1 only if time (06:30 to 08:30)**
- [ ] SR suggestions via `/sentence` (FR-5.4) → follow-up tracker (M11) → while-you-wait (M12) → story retell (M15). Cut in reverse order if late.

---

## 8. Implementation notes and gotchas

**Microphone and secure context.** `getUserMedia` only works on `localhost` or HTTPS. On the iPad, always open the tunnel URL.

**MediaRecorder MIME type.** Safari does not record webm.

```ts
// lib/audio/recorder.ts
export function pickMimeType(): string | undefined {
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];
  return candidates.find((t) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t));
}
// Stop automatically after 6 s. Upload as multipart field "audio" with the right file extension.
```

**Autoplay.** Browsers block audio until the first user gesture. Start every flow with a big "Start" button that plays a silent buffer (`lib/audio/unlock.ts`), then autoplay prompts.

**Scoring proxy.** `lib/scoring/proxy.ts` forwards to `SCORING_URL` with an `AbortController` timeout of 8 s. On error, timeout or `DEMO_CACHED_SCORING=true`, return the entry from `content/cached-scores.json` with `cached: true` for seeded children, or `{ unavailable: true }` for guests. The UI must handle both.

**Live updates.** No SWR or websockets. Dashboard and result pages poll their API every 3 s with `cache: 'no-store'` while visible.

**JSON in SQLite.** Store JSON as strings. Use `lib/json.ts` helpers that `JSON.parse` and then validate with zod, never raw `as` casts.

**Age and exposure.** `lib/dates.ts`: `monthsBetween('YYYY-MM', today)` = year difference × 12 + month difference. In demo mode, "today" is `seed.json.demoDate` (2026-11-29). German-only children have `germanExposureStart = birthMonth`.

**Engine wiring.** One server function `reevaluate(childId)` loads the latest complete session, latest completed parent check, profile and indicator set, calls `evaluate()` and stores a `Result`. Call it after session complete, parent-check submit and profile patch.

**Comprehension scenes.** `components/child/scenes.tsx` maps each scene ID from `items.json` to a small component built from emoji, absolutely positioned. Shuffle options with a seeded RNG (seed = item ID) so the demo is reproducible.

**Printing.** The doctor summary and letters use `@page { size: A4; margin: 14mm }` and a print stylesheet that hides app chrome. The "Als PDF speichern" button calls `window.print()`.

**RTL.** The parent layout sets `<html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'}>`. Check the Arabic flow on a real phone before calling M6 done.

**Scoring service.** Load Allosaurus (`read_recognizer()`) and `WhisperModel(WHISPER_MODEL, device="cpu", compute_type="int8")` once at startup and run one warm-up inference so the first live request is fast. Decode every upload with ffmpeg to 16 kHz mono WAV in a `tempfile`, and delete it in `finally`. The phone normalisation map and alignment live in `phones.py`, with tests. Never pass the target sentence as a Whisper prompt.

**Letters.** Templates live in `content/letters.json` with keys per route; text per locale in `messages/`. Lines marked `multilingual` render only if the child has a non-German home language. Letter audio is generic ("your child"), pre-generated per route and locale.

---

## 9. Testing

- `pnpm test`: engine cases from PRD §7 (all of them), content schema validation, and a seed assertion that each key child gets its `expectedRoute`.
- `pytest` in `services/scoring`: normalisation map, Levenshtein alignment with backtrace, `ppc` and `suggestedCorrect` thresholds, and sentence error counting.
- Manual: run the PRD §12 demo script twice in a row from a `/demo` reset. No console errors on the demo path.

---

## 10. Definition of done (P0)

- [ ] Every P0 acceptance criterion in PRD §5 passes on the demo laptop.
- [ ] `pnpm test`, `pnpm typecheck`, `pnpm lint` and `pytest` all green.
- [ ] Demo script runs twice from reset without code changes.
- [ ] The parent check works on a real phone in de, en, tr, ar (mirrored) and uk.
- [ ] Untranslated or unverified strings are visibly flagged, never silently wrong.
- [ ] Prototype disclaimer present on result, letter and doctor summary.

---

## 11. Conventions

- TypeScript strict, no `any`, zod at every boundary (API input, content files, DB JSON).
- Server components by default; client components only for interaction (child mode, recorder, parent flow, polling).
- Route handlers per PRD §9.2; keep handlers thin and put logic in `lib/`.
- Components in PascalCase, files in kebab-case, one component per file.
- Small, focused commits referencing FR IDs.
- Comments explain *why*, not what.

## 12. Don'ts

- Don't add authentication, roles, analytics, Redux/Zustand, SWR, CSS-in-JS or another i18n library.
- Don't call an LLM or TTS API from `app/` or `lib/`.
- Don't store, log or return audio.
- Don't show a route, score or the words "DLD" / "Störung" on parent pages.
- Don't change thresholds in code; edit the indicator JSON.
- Don't use real children's data, real people's names or existing cartoon characters.
- Don't refactor working P0 code after 06:30. Fix only demo-path bugs.

## 13. Glossary

- **DLD:** developmental language disorder. **DaZ:** German as a second language. **Logopädie:** speech therapy, needs a doctor's prescription.
- **NWR / SR / Comp:** nonword repetition / sentence repetition / sentence comprehension.
- **Route:** `refer`, `recheck`, `more_german`, `on_track`, `already_supported`, `pending`, `out_of_range`.
- **Galatea:** the expert-consensus platform from the owner's B.Sc. thesis; `content/indicators/echo-v1.json` imitates its export format.
