# Echo PRD v1.0: Kita language screening for every child

Version 1.0 · 28 Nov 2026 · Owner: Benjamin Hadizamani · Source of truth: the "Echo PRD v1.0" doc (this file is its Markdown export)

## 1. Overview

Echo is a tablet web app that Kita teachers use to screen **every child aged 3;6 to 5;11** for possible language disorders in about 10 minutes. The main target is developmental language disorder (DLD). Echo is fair to children who grow up with another language, and it gives each family and the pediatrician a clear next step. This PRD defines the hackaTUM 2026 build for IMC's challenge "Use technology to create positive social impact". Submission closes **Sunday 29 Nov 2026 at 10:00**.

**One-line pitch:** Echo finds the two children in every Kita group whose language develops differently, tells them apart from children who simply need more German, and gets them to help years earlier.

| Part | What it is | Primary user | Priority |
| --- | --- | --- | --- |
| A. Screening | Three child games: nonword repetition, sentence repetition, picture comprehension | Teacher with child | P0 |
| B. Parent check | 10 questions in 5 languages, read aloud, picture answers | Parent | P0 |
| C. Bridge | Route with explanation, family letter, doctor summary, follow-up status | Teacher, parent, pediatrician | P0 (follow-up P1) |
| E. While you wait | Weekly parent-coaching screens | Parent | P1 |
| D. Story retell | Automated language sample analysis | Teacher, speech therapist | P2 |

### Goals for this build

- **G1** The demo path works end to end without failure: screening, parent check, route, family letter, doctor summary.
- **G2** A judge can play the nonword game live and sees phoneme-level scoring within 3 seconds.
- **G3** Every route is explained in plain language and traceable to a versioned indicator set.
- **G4** The parent check works in German, English, Turkish, Arabic (right to left) and Ukrainian, with audio.
- **G5** The privacy story holds: no stored audio, pseudonymous data, no child identifiers sent to third-party AI services.

### Non-goals

- **Diagnosis.** Echo never labels a child with DLD; it recommends an assessment.
- **Clinical validation and real norms.** Every threshold is labelled "prototype" in the UI.
- Production authentication, multi-tenancy, native apps, real children's data.
- Speech-sound disorders, stuttering and voice disorders. They are not targeted, though teachers may notice them.
- Training any machine-learning model.

### Success criteria on demo day

| Criterion | Target |
| --- | --- |
| Demo path duration | 2:30 min or less |
| Crashes or dead ends on the demo path | 0 |
| Nonword scoring latency, p95 on a laptop CPU | 3 s or less |
| Parent-check languages with audio | 5 |
| Route explanation | Names every fired indicator and its value |
| Works without venue Wi-Fi | Yes (phone hotspot and cached-score fallback) |

### Glossary

- **DLD:** developmental language disorder; persistent language difficulties with no known biomedical cause; about 7.6% of children.
- **DaZ:** Deutsch als Zweitsprache, German as a second language.
- **Logopädie:** speech and language therapy; needs a doctor's prescription in Germany.
- **U-Untersuchung:** routine pediatric check-up (U7 at about 2 years, U7a at 3, U8 at 4, U9 at 5).
- **Vorkurs Deutsch / BaSiS:** Bavaria's German-support course and the mandatory language screening 1.5 years before school.
- **NWR / SR:** nonword repetition / sentence repetition.
- **Route:** Echo's outcome for a child (section 7).

## 2. Users, personas and demo children

Echo has three primary users (teacher, parent, pediatrician). Four fictional demo children cover all main routes, including a German-only child, so nobody mistakes Echo for a migrant-only tool.

### Personas

| Persona | Context | Needs | Pain today |
| --- | --- | --- | --- |
| **Sabine**, Kita teacher (Erzieherin) | Munich Kita, "Sonnengruppe" with 26 children aged 3 to 6; shared Kita iPad | Fast, no clinical jargon, a clear next step, documentation that fits Bavarian requirements | "I can tell something is off, but is it just German?" No structured way to raise it with parents or the doctor |
| **Ayşe**, Emir's mother | Speaks Turkish, basic German, prefers listening to reading | Explanation in Turkish, spoken aloud; reassurance; one concrete next step | Letters from Kita are in German; she doesn't know what Logopädie is or that insurance covers it |
| **Markus**, Lena's father | German-speaking, busy | A short, clear message and what to bring to the doctor | Has heard "boys talk later" and "wait and see" |
| **Dr. Weber**, pediatrician | U-exams in 10-minute slots | A one-page clinical summary in German with scores, home-language history and hearing notes | Parents arrive with vague worries and no data |
| Kita lead (P1) | Oversees several groups | Group overview, follow-ups due | No overview of who was referred |
| Speech therapist (P2) | Long waiting list | Faster language sample analysis | Hours spent transcribing |

### Demo children (fictional, seeded)

Ages are as of the demo date, 29 Nov 2026. Scores: NWR out of 8, SR out of 12, comprehension (Comp) out of 6.

| Child | Age | Languages | German exposure | NWR | SR | Comp | Parent check | Route | Role in demo |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Emir** | 4;8 (56 months) | Turkish at home, German at Kita | 20 months | 3 | 4 | 3 | Pending, filled live in Turkish: late first words, late word combinations, "much less than cousins" | Re-check, then **Refer** once the parent answers arrive | Hero: the home language changes the decision |
| **Ayla** | 4;10 (58 months) | Turkish at home, German at Kita | 14 months | 7 | 4 | 3 | Done in Turkish: typical milestones, no concern | **Needs more German** | Contrast: Echo also de-flags |
| **Lena** | 4;6 (54 months) | German only | 54 months (since birth) | 3 | 5 | 3 | Done in German: some concern, family history of reading problems | **Refer** | Proof Echo is for every child |
| **Noah** | 5;0 (60 months) | German only | 60 months | 8 | 11 | 6 | Done: no concerns | **On track** | Baseline |
| Guest (jury) | n/a | n/a | n/a | live | n/a | n/a | n/a | No route; try-out only | A judge plays the nonword game live |

The other 22 seeded children fill the dashboard so the group shows 26 children, with 2 referrals after the live step (section 12).

## 3. Scope and priorities

P0 is the demo path and must be finished by 06:30 Sunday. P1 is built only after P0 runs end to end. P2 is a stretch goal. Nothing outside this table gets built.

| ID | Module | Priority | Contents |
| --- | --- | --- | --- |
| M1 | App shell and teacher login | P0 | Fake login (pick a teacher), German/English UI toggle, top bar with Kita and group name |
| M2 | Group dashboard | P0 | 26 child cards with route chips, KPI row, filters |
| M3 | Child profile and consent | P0 | Child details, languages, German exposure, consent flags, result history, actions |
| M4 | Screening session | P0 | Intro and practice, 8 NWR items, 6 SR items, 6 comprehension items, celebration screen, teacher control bar |
| M5 | Audio capture and scoring service | P0 for NWR suggestions, P1 for SR suggestions | Browser recording, FastAPI service, Allosaurus phone recognition, faster-whisper for German sentences |
| M6 | Parent check | P0 | QR link, language picker, 10 questions with audio and picture answers, right-to-left layout for Arabic |
| M7 | Decision engine | P0 | Config-driven rules, risk signals, route, plain-language explanation |
| M8 | Result page | P0 | Route banner, "why" panel, scores table, next-step actions |
| M9 | Family letter | P0 | Template per route in 5 languages, audio playback, print view, QR to open on the parent's phone |
| M10 | Doctor summary | P0 | One-page German print view, saved as PDF through the browser |
| M11 | Follow-up tracker | P1 | Status per referred child, due date, dashboard filter "follow-up due" |
| M12 | While-you-wait coaching | P1 | Two weekly cards (strategy, mission, diary tick) in 5 languages |
| M13 | Indicator set loader | P0 (load and show version); P1 (upload a new JSON) | Reads the Galatea-shaped indicator JSON; version shown on every result |
| M14 | Demo controls | P0 | Reset seed data, guest profile, cached-scoring fallback toggle |
| M15 | Story retell analysis | P2 | Pre-recorded retell: transcript, mean length of utterance, error annotations |
| M16 | Build-time content pipeline | P0 | Script that translates strings with an LLM and pre-generates TTS audio files |

### Explicitly cut

- Real authentication, roles and multiple Kitas.
- Sprachpass / verifiable credentials (architecture slide only).
- Native apps; email, SMS or push to parents (the QR code replaces them).
- Any live LLM call on the demo path.
- Storing audio, analytics, an admin UI for editing items, any model training.

## 4. User journeys

Five journeys make up the product. The parent check and the screening can happen in either order; the route updates whenever new data arrives.

### J1. Teacher screens a child (about 10 minutes)

1. Sabine opens the dashboard and taps Emir's card, then **Start screening**.
2. Echo shows the consent checkpoint: "Parental consent for screening is on file" (required) and "Audio may be processed for scoring and is deleted immediately" (optional; if off, scoring is teacher-only).
3. The tablet switches to child mode. Echo the bat introduces itself and runs one practice item per game.
4. **Game 1, nonwords:** for each of 8 items, the prompt audio plays, the child repeats, and the teacher taps record and stop (auto-stop after 6 s). The AI suggestion appears in the teacher bar within 3 s. The teacher taps correct or incorrect; the teacher's tap is the score.
5. **Game 2, sentences:** same pattern for 6 sentences; the teacher taps 2 (exact), 1 (small errors) or 0 (big errors or no answer).
6. **Game 3, pictures:** the child taps one of four pictures for 6 items; Echo scores automatically.
7. Celebration screen with a sticker. The teacher taps **Finish** and returns to teacher mode.
8. Echo computes a provisional route. If the parent check is missing, the result shows "Parent check pending".

### J2. Parent completes the home-language check (about 5 minutes)

1. From the child profile or result page, Sabine taps **Parent check** and a QR code appears. She shows it at pick-up or during the development talk.
2. Ayşe scans it. The page opens in the browser language if supported, otherwise on a language picker with native names (Türkçe, العربية, Українська, Deutsch, English).
3. An intro screen explains in two sentences what this is and how data is used; she taps **Start**.
4. 10 questions, one per screen, with audio playing on open and a replay button. Answers are big picture buttons. Progress dots at the top.
5. A thank-you screen says the teacher will talk with her, plus two everyday tips for language at home. **The route is never shown on the parent's phone.**
6. The teacher's result page updates live (polling every 3 s) and the route recomputes.

### J3. Teacher reviews the result and acts

1. The result page shows the route banner, the "why" panel listing each fired indicator with its value and rationale, and the scores.
2. For **Refer**: Sabine picks the family's language and opens the **family letter**, plays the audio together with the parent, then prints it or shows its QR.
3. She opens the **doctor summary** and prints it or saves it as a PDF for the parent to take to the pediatrician.
4. She taps **Start follow-up**; a 4-week check is created (P1).
5. For **Needs more German**: the letter explains Vorkurs Deutsch and everyday language support; a re-check is scheduled in 6 months.
6. For **Re-check**: the letter is optional; a re-check is scheduled in 3 months with observation prompts for the teacher.

### J4. Pediatrician hand-off (outside the app)

1. The parent brings the printed letter and doctor summary to the U-exam or a separate appointment.
2. Dr. Weber reads one page: scores, home-language history, hearing note and the indicators that fired. She decides on hearing tests, a speech-therapy prescription or a referral. Echo never transmits data to the practice directly.

### J5. Follow-up and waiting (P1)

1. After 4 weeks the dashboard flags "follow-up due". Sabine asks the parent and sets the status: appointment booked, seen by doctor, in therapy, or no response.
2. Referred families get the **while-you-wait** QR: one strategy and one small mission per week in their language.

## 5. Functional requirements

Each requirement has an ID for commits and tests. "Accept" lines are the acceptance criteria; a module is done when all its P0 criteria pass on the demo laptop.

### M1. App shell and teacher login (P0)

- **FR-1.1** Fake login: pick "Sabine K." or "Demo". No password. Choice stored in a cookie.
  - Accept: reload keeps the teacher; logout returns to the picker.
- **FR-1.2** Teacher UI in German (default) and English via a toggle. All strings come from i18n files.
  - Accept: no hard-coded user-facing strings in components.
- **FR-1.3** A persistent footer on all teacher screens: "Screening-Prototyp – keine Diagnose. Schwellenwerte nicht validiert."
  - Accept: visible on dashboard, profile, result, letter and doctor summary.

### M2. Group dashboard (P0)

- **FR-2.1** Card grid of 26 children: first name and last initial, age as y;m, language chips (ISO codes), route chip (colour, icon and text), badges for "parent check pending" and "follow-up due".
- **FR-2.2** KPI row: screened n/26, Refer, Re-check, Needs more German, parent checks pending.
  - Accept: counts come from each child's latest result and update within 3 s of a parent check arriving, without a manual reload.
- **FR-2.3** Filters: All, Action needed (Refer, Re-check due, follow-up due), Not screened. Default sort: route severity, then name.
- **FR-2.4** In demo mode a pinned "Jury try-out" card opens a guest session that is excluded from KPIs and never gets a route.

### M3. Child profile and consent (P0)

- **FR-3.1** Show name, birth month, age, languages, strongest language, German exposure start and computed exposure months, "currently in speech therapy", and consent flags with dates.
- **FR-3.2** Actions: Start screening, Parent check (QR), View result, History.
- **FR-3.3** Inline edit of languages, exposure start and therapy flag.
  - Accept: saving recomputes the route.

### M4. Screening session (P0)

- **FR-4.1** Blocking consent checkpoint: screening consent must be on file; audio processing is a separate toggle. The microphone permission is requested here.
- **FR-4.2** Child mode is full screen: a large stage on top, a collapsible teacher bar at the bottom.
- **FR-4.3** One unscored practice item per game.
- **FR-4.4** NWR: prompt audio plays when the item appears (replay button available). The teacher taps record; recording stops on tap or after 6 s. The AI suggestion shows recognised phones, a coloured alignment, percent phonemes correct and "suggest correct / incorrect". The teacher's ✓ or ✗ is required to continue; "skip" marks the item as not administered.
- **FR-4.5** SR: same pattern; the teacher taps 2 (exact), 1 (1 to 3 word errors) or 0 (4 or more errors, or no answer).
- **FR-4.6** Comprehension: the sentence audio plays and four picture options appear; the child taps one. Option order is shuffled with a fixed seed per item so the demo is reproducible.
- **FR-4.7** The teacher can end a game early; remaining items become "not administered" and the result is marked incomplete.
- **FR-4.8** Every response is saved immediately; a reload resumes the session at the next unanswered item.
- **FR-4.9** If audio is off or the scoring service fails, the teacher bar shows "KI nicht verfügbar – bitte selbst bewerten" and the flow continues.
  - Accept: stopping the scoring service mid-session never blocks progress.
- Accept for M4: a full session takes 10 minutes or less and runs on iPad Safari and desktop Chrome.

### M5. Audio capture and scoring service (P0 for NWR, P1 for SR)

- **FR-5.1** Record with MediaRecorder. Prefer `audio/webm;codecs=opus`; fall back to `audio/mp4` on Safari. Show a clear message if mic permission is denied.
- **FR-5.2** The browser uploads clips to Next.js, which proxies to `SCORING_URL` with an 8 s timeout.
- **FR-5.3** NWR scoring follows section 9: Allosaurus phones, normalisation map, Levenshtein alignment, percent phonemes correct; suggest "correct" at 0.85 or above.
- **FR-5.4** SR scoring: faster-whisper in German, text normalisation, word-level alignment, error count, suggestion 2/1/0.
- **FR-5.5** Audio is never stored. Temporary files are deleted in a `finally` block; responses contain no audio.
- **FR-5.6** Cached mode: when `DEMO_CACHED_SCORING=true` or the service is down, seeded children get suggestions from `content/cached-scores.json`. Guest sessions stay live-only.

### M6. Parent check (P0)

- **FR-6.1** Create a random token (at least 16 characters); link `${PUBLIC_BASE_URL}/p/${token}` shown as a QR code. Tokens expire after 7 days; one active token per child.
- **FR-6.2** The page shows only the child's first name.
- **FR-6.3** Language from `navigator.language` if it is one of de, en, tr, ar, uk; a switcher is always visible. Arabic sets `dir="rtl"` on the whole page.
- **FR-6.4** Intro screen with a two-sentence explanation and data note, then Start.
- **FR-6.5** 10 questions, one per screen. Question audio plays on open (after the first tap, to satisfy autoplay rules); each option has its own small speaker button.
- **FR-6.6** Answers are big buttons with an icon and text; "I don't know" is always available.
- **FR-6.7** Back button; answers are kept in local storage until submitted; failed submits retry.
- **FR-6.8** Thank-you screen with two everyday tips and "your teacher will talk with you". The route is never shown.
  - Accept: done in 5 minutes or less on a 375 px wide phone; the Arabic version is fully mirrored.

### M7. Decision engine (P0)

- **FR-7.1** A pure function `evaluate(input, indicatorSet, questionnaire) → EvaluationResult` with no I/O (section 7; D3).
- **FR-7.2** All thresholds, age bands and routes come from the indicator JSON; nothing is hard-coded.
- **FR-7.3** Recompute whenever a session completes, a parent check arrives or the profile changes. Store each result with `indicatorSetVersion`.
- **FR-7.4** Unit tests cover the four demo children and the edge cases in section 7.
  - Accept: `pnpm test` passes; Emir flips from Re-check to Refer when his parent answers are added.

### M8. Result page (P0)

- **FR-8.1** Route banner with colour, icon, label and one sentence on what it means.
- **FR-8.2** "Why" panel: each fired signal with title, measured value against threshold, rationale and indicator ID. Checks that did not fire are listed collapsed. Notes (hearing check, already in therapy, incomplete data) appear separately.
- **FR-8.3** Scores table with raw scores and the prototype threshold for the child's age band.
- **FR-8.4** Parent-check status and an answer summary (teacher view only).
- **FR-8.5** Actions depend on route: family letter, doctor summary, start follow-up, schedule re-check, while-you-wait QR.
- **FR-8.6** The indicator set version and prototype disclaimer are always visible.

### M9. Family letter (P0)

- **FR-9.1** One template per route and language; variables `{childName}`, `{teacherName}`, `{kitaName}`, `{homeLanguage}`, `{date}`.
- **FR-9.2** Pre-generated audio per route and language. Audio uses "your child" instead of the name, so no names reach the TTS service.
- **FR-9.3** A4 print view. Default language is the one used in the parent check.
- **FR-9.4** (P1) A QR code opens the letter on the parent's phone at `/l/{token}`.

### M10. Doctor summary (P0)

- **FR-10.1** One A4 page in clinical German with print CSS; saved as PDF through `window.print()`.
- **FR-10.2** Content as in section 8.6.
- **FR-10.3** The child appears as first name and birth month only, plus a blank "Name: ______" line the parent fills in by hand.

### M11. Follow-up tracker (P1)

- **FR-11.1** Statuses: letter given, appointment booked, seen by doctor, in therapy, no response. Due date is 28 days after creation.
- **FR-11.2** Dashboard badge and filter for follow-ups due.

### M12. While-you-wait coaching (P1)

- **FR-12.1** Two weekly cards (section 8.7) at `/w/{token}`, each with a strategy, a 60-second explanation, one mission and a "done today" tick stored locally.
- **FR-12.2** Available in all 5 languages; audio optional.

### M13. Indicator set loader (P0 load, P1 upload)

- **FR-13.1** Load `content/indicators/echo-v1.json` at startup and validate it with zod; refuse to start on invalid config.
- **FR-13.2** Show the version on every result.
- **FR-13.3** (P1) `/settings`: upload a new indicator JSON exported from Galatea, validate it, keep the previous version, recompute all routes.

### M14. Demo controls (P0)

- **FR-14.1** `/demo`, available only when `DEMO_MODE=true`: reset the database to the seed, reset Emir's parent check to pending, toggle cached scoring, show Emir's parent-check QR at full size, and offer a "Submit Emir's scripted parent answers" fallback button.

### M15. Story retell analysis (P2)

- **FR-15.1** Play a pre-recorded retell (recorded by the team, not a real child) of a wordless picture story.
- **FR-15.2** Show a transcript (faster-whisper or precomputed), utterance segmentation, mean length of utterance in words, and LLM-flagged German grammar issues (verb position, agreement) labelled "experimental".

### M16. Build-time content pipeline (P0)

- **FR-16.1** `scripts/translate.ts`: an LLM translates the German and English master strings into tr, ar and uk and marks each string `"verified": false` until a native speaker checks it.
- **FR-16.2** `scripts/tts.ts`: generates one mp3 per string per language into `public/audio/{lang}/{key}.mp3`. The browser's speech synthesis is the fallback.
- **FR-16.3** `prisma/seed.ts`: loads `content/seed.json` into the database (D6).

## 6. Screens and UX

The teacher app is designed for a tablet in landscape (1024 × 768 first), the parent check for a phone (375 px wide first). Child mode shows one thing at a time and never tells the child they were wrong.

### Screen inventory

| Path | Screen | Priority | Key elements |
| --- | --- | --- | --- |
| `/login` | Teacher picker | P0 | Two big buttons (Sabine K., Demo) |
| `/dashboard` | Group dashboard | P0 | KPI row, filters, card grid, pinned Jury try-out card in demo mode |
| `/children/[id]` | Child profile | P0 | Details, consent, actions, result history |
| `/children/[id]/screen` | Screening session | P0 | Consent checkpoint, then child stage with teacher bar |
| `/results/[id]` | Result | P0 | Route banner, why panel, scores, parent-check summary, actions |
| `/results/[id]/letter?lang=xx` | Family letter | P0 | Language picker, audio player, print button, QR (P1) |
| `/results/[id]/doctor` | Doctor summary | P0 | A4 print layout, "Als PDF speichern" button |
| `/p/[token]` | Parent check | P0 | Language picker, intro, 10 questions, thank-you |
| `/demo` | Demo controls | P0 | Reset, cached-scoring toggle, large QR for Emir |
| `/followups` | Follow-up board | P1 | Referred children, status dropdown, due dates |
| `/w/[token]` | While you wait | P1 | Week 1 and week 2 cards |
| `/l/[token]` | Letter on the parent's phone | P1 | Same letter, mobile layout |
| `/settings` | Indicator set upload | P1 | File upload, validation result, version history |
| `/story` | Story retell | P2 | Player, transcript, metrics |

### Route styles (use everywhere: chips, banners, letters)

| Route key | Colour | Icon (lucide) | German label | English label |
| --- | --- | --- | --- | --- |
| `refer` | Red | `Stethoscope` | Ärztliche Abklärung empfohlen | Refer for assessment |
| `recheck` | Amber | `Clock` | In 3 Monaten wiederholen | Re-check in 3 months |
| `more_german` | Blue | `MessagesSquare` | Mehr Deutsch-Angebot | Needs more German |
| `on_track` | Green | `CheckCircle2` | Unauffällig | On track |
| `already_supported` | Purple | `HeartHandshake` | Bereits in Sprachtherapie | Already in therapy |
| `pending` | Grey | `CircleDashed` | Noch nicht gescreent | Not yet screened |
| `out_of_range` | Grey | `CircleSlash` | Außerhalb des Altersbereichs | Outside age range |

"Needs more German" is deliberately blue, not a warning colour: it is an opportunity, not a problem.

### Child mode

- **Character:** Echo, a friendly bat (bats listen with echoes). Draw an original simple SVG: round body, big ears, dot eyes. No existing characters or brands.
- **Game 1, "Echo's space friends":** each space friend is a coloured blob with eyes and a funny name (the nonword). "Say the name so Echo can call them!"
- **Game 2, "Say it back to Echo":** Echo says a sentence; the child says it back.
- **Game 3, "Find the picture":** four large tiles; the child taps one. Scenes are built from emoji positioned with CSS (no image generation needed).
- After every item, the same non-contingent encouragement regardless of the score: Echo nods, a small star and "Danke!" (D14). Never praise only correct answers. No visible timers, no other text for the child.
- Touch targets at least 96 px in child mode.

### Teacher bar (bottom of child mode)

- NWR: `▶ Wiederholen` · `● Aufnahme` / `■ Stopp` · AI suggestion chip · `✓ Richtig` · `✗ Falsch` · `⏭ Überspringen`.
- SR: the same, with `2 Exakt` · `1 Kleine Fehler` · `0 Große Fehler / keine Antwort` instead of ✓ and ✗.
- Comprehension: the bar collapses to `▶ Wiederholen` and `Spiel beenden`.
- The AI chip shows, for example, "KI: t-i-k-**a** → 3/4 Laute (75%) · Vorschlag: falsch", with mismatched phones highlighted. Tapping it expands the full alignment.
- Touch targets at least 44 px; the bar is visually quiet so the child looks at the stage.

### Copy rules

- Never write "DLD" or "Störung" about a specific child in teacher or parent screens. Teacher result: "Hinweise auf eine mögliche Sprachentwicklungsstörung – ärztliche Abklärung empfohlen" is allowed only in the doctor summary; elsewhere use the route labels.
- Parent texts: plain language at about A2 level, sentences of 15 words or fewer, no jargon without explanation, always "Das ist keine Diagnose".
- Every result, letter and doctor summary carries the prototype disclaimer.

### Internationalisation, right to left, accessibility

- Teacher UI: de, en. Parent check, letters and coaching: de, en, tr, ar, uk.
- Arabic sets `dir="rtl"` on `<html>`. Use logical Tailwind utilities (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`) so layouts mirror automatically; progress dots and back buttons mirror too.
- Route meaning is never conveyed by colour alone (icon and text always present). WCAG AA contrast. Parent body text at least 16 px. Every parent-facing sentence has audio.

## 7. Decision engine

No single measure decides: Echo counts four risk signals and refers only when two or more fire. German-only weakness in a child with little German exposure leads to "Needs more German", never to a referral. All numbers below are **prototype placeholders** that live in the indicator JSON (appendix A.2).

### Inputs

Signature: `evaluate(input: EvaluationInput, indicatorSet: IndicatorSet, questionnaire: Questionnaire): EvaluationResult`. The questionnaire supplies the option points (appendix A.3) (D3).

```ts
type EvaluationInput = {
  ageMonths: number;
  germanExposureMonths: number;   // German-only children: equals ageMonths
  inSpeechTherapy: boolean;
  screening?: {
    nwrCorrect: number; nwrAdministered: number;   // max 8
    srPoints: number; srAdministered: number;      // 0-2 per item, max 6 items
    compCorrect: number; compAdministered: number; // max 6
    complete: boolean;
  };
  parent?: { answers: Record<string, string> };  // question id -> option id
};
```

### Derived measures

- `germanComposite = mean(srPoints / (2 × srAdministered), compCorrect / compAdministered)`, a value from 0 to 1.
- `homeLangDevScore` = sum of option points for questions q1, q2, q3, q5 and q6 (points in appendix A.3). "Don't know" scores 0 and counts as missing.
- `familyHistory` = q7 is "yes"; `concernLevel` = q9 points (0, 1 or 2).
- `hearingFlag` = q8 is "yes"; `parentReportsTherapy` = q10 is "current".

### Age bands and thresholds (placeholders)

| Band | Age (months) | NWR low if correct is below | German low if composite is below |
| --- | --- | --- | --- |
| A | 42 to 53 | 4 of 8 | 0.40 |
| B | 54 to 65 | 5 of 8 | 0.50 |
| C | 66 to 71 | 6 of 8 | 0.60 |

Children outside 42 to 71 months get the route `out_of_range` and a message instead of a result.

### Risk signals

| ID | Fires when | Not evaluated when |
| --- | --- | --- |
| `IND-NWR-LOW` | `nwrCorrect` < band threshold | fewer than 6 NWR items administered |
| `IND-HOME-LANG-DEV` | `homeLangDevScore` ≥ 4 | parent check missing, or more than 2 of the 5 scored answers are "don't know" |
| `IND-FAMILY-CONCERN` | `familyHistory` and `concernLevel` ≥ 1 | parent check missing |
| `IND-DE-LOW-LONG` | `germanComposite` < band threshold **and** `germanExposureMonths` ≥ 36 | fewer than 4 SR or 4 comprehension items administered |

Context checks that are not signals: `IND-DE-LOW` (German composite below threshold, at any exposure) selects "Needs more German"; `IND-HEARING` adds a note that a hearing test is strongly recommended; `IND-THERAPY` marks children already in therapy; IND-INTELLIGIBILITY (q4 "rarely") adds a note that pronunciation may need a look.

### Routing (first matching rule wins)

1. Child in speech therapy (profile flag or q10 "current") → `already_supported`. Signals are still shown for information.
2. No completed screening → `pending`. A session ended early counts as screened; signals without enough items are not evaluated and the note `IND-INCOMPLETE` is added (D1).
3. Two or more signals → `refer`.
4. Exactly one signal → `recheck`, re-check in 3 months.
5. No signal fired **and** the NWR check or the German check was not evaluated → `pending` with note `IND-INCOMPLETE` ("Screening unvollständig – bitte wiederholen"). Missing data can raise concern but never produce `on_track` (D2).
6. `IND-DE-LOW` and exposure below 36 months → `more_german`, re-check in 6 months.
7. Otherwise → `on_track`.

If the parent check is missing, the result carries `provisional: true` and the UI shows "vorläufig – Elternfragebogen fehlt". A provisional `on_track` must prompt the teacher to send the parent check.

```mermaid
flowchart TD
  A[Evaluate child] --> B{In speech therapy?}
  B -- yes --> R1[already_supported]
  B -- no --> C{Screening complete?}
  C -- no --> R2[pending]
  C -- yes --> D{How many risk signals?}
  D -- 2 or more --> R3[refer]
  D -- exactly 1 --> R4[recheck: 3 months]
  D -- none --> M{NWR or German check not evaluated?}
  M -- yes --> R7[pending + IND-INCOMPLETE]
  M -- no --> E{German low AND exposure < 36 months?}
  E -- yes --> R5[more_german: re-check 6 months]
  E -- no --> R6[on_track]
```

A child who is weak only in German and has had less than three years of it lands on "Needs more German"; the same German score after three years counts as a risk signal.

### Output

```ts
type Route = 'refer' | 'recheck' | 'more_german' | 'on_track'
  | 'already_supported' | 'pending' | 'out_of_range';

type EvaluationResult = {
  route: Route;
  provisional: boolean;
  recheckInMonths?: 3 | 6;
  signals: Array<{
    id: string; fired: boolean; evaluated: boolean;
    value: number | boolean | null; threshold: string;
    titleKey: string; rationaleKey: string;
  }>;
  notes: Array<{ id: string; messageKey: string }>;
  measures: {
    ageMonths: number; ageBand: 'A' | 'B' | 'C' | null; exposureMonths: number;
    nwrCorrect?: number; srPoints?: number; compCorrect?: number;
    germanComposite?: number; homeLangDevScore?: number;
  };
  indicatorSetVersion: string;
};
```

### Required unit tests

| Case | Key inputs | Expected |
| --- | --- | --- |
| Emir before parent check | 56 months, exposure 20, NWR 3, SR 4, Comp 3, no parent data | `recheck`, provisional, 1 signal (NWR) |
| Emir after parent check | + q1 after 2 years, q2 after 2½, q3 much less, q5 sometimes, q6 short phrases | `refer`, signals NWR and HOME-LANG-DEV |
| Ayla | 58 months, exposure 14, NWR 7, SR 4, Comp 3, typical answers | `more_german`, 0 signals, re-check 6 months |
| Lena | 54 months, German only (exposure 54), NWR 3, SR 5, Comp 3, home-language score 5, family history yes, concern very | `refer`, 4 signals |
| Noah | 60 months, German only, NWR 8, SR 11, Comp 6, no concerns | `on_track` |
| In therapy | any scores, `inSpeechTherapy` true | `already_supported` |
| Too young | 41 months | `out_of_range` |
| Short NWR | only 5 NWR items administered | NWR signal not evaluated; note "incomplete"; `pending` (D2) |
| Ended after 3 items | 3 NWR, 0 SR, 0 Comp administered | `pending`, note "incomplete" (D2) |
| NWR missing, 2 parent signals | 0 NWR items, home-language and family signals fire | `refer` (D2) |
| Hearing | q8 "yes" | hearing note present, route unchanged |

## 8. Content

All items below are final for the prototype. Nonwords and translations must be checked by a native speaker of each demo language before the pitch. Items live in `content/` as JSON (appendix A).

### 8.1 Nonword repetition (Game 1)

Built only from consonant-vowel syllables with /b t k m n l s/ and /a i u/, which exist in German, Turkish, Arabic, Ukrainian and English. This follows the LITMUS quasi-universal principle. /p/ is avoided because Arabic lacks it. Stimuli are recorded by a team member with even stress, one syllable about every 250 ms, saved to `public/audio/stimuli/nwr/{id}.mp3`. TTS may only replace a recording if `/nwr` validates it (D13).

| ID | Item | Syllables | Target phones |
| --- | --- | --- | --- |
| nwr0 (practice) | lumi | 2 | l u m i |
| nwr1 | tiku | 2 | t i k u |
| nwr2 | nibu | 2 | n i b u |
| nwr3 | bulika | 3 | b u l i k a |
| nwr4 | tisanu | 3 | t i s a n u |
| nwr5 | makuli | 3 | m a k u l i |
| nwr6 | tunabiku | 4 | t u n a b i k u |
| nwr7 | nimakusa | 4 | n i m a k u s a |
| nwr8 | kubalitu | 4 | k u b a l i t u |

### 8.2 Sentence repetition (Game 2, German)

| ID | Sentence | Structure | Words |
| --- | --- | --- | --- |
| sr0 (practice) | Das ist ein Hund. | Copula | 4 |
| sr1 | Der Junge spielt im Garten. | Main clause with prepositional phrase | 5 |
| sr2 | Die Katze trinkt keine Milch. | Negation | 5 |
| sr3 | Mama hat den Kuchen gebacken. | Perfekt, verb bracket | 5 |
| sr4 | Wo hat der Hund den Ball versteckt? | Wh-question with Perfekt | 7 |
| sr5 | Ich weiß, dass der Vogel singen kann. | *dass* clause, verb-final with modal | 7 |
| sr6 | Der Ball wird von dem Mädchen geworfen. | Passive | 7 |

Scoring: 2 = exact; 1 = 1 to 3 word errors (omission, substitution, addition, wrong ending); 0 = 4 or more errors or no answer. Stimulus audio: TTS German voice or a team recording in `public/audio/stimuli/sr/{id}.mp3`.

### 8.3 Sentence comprehension (Game 3, German)

Each option is an emoji scene laid out with CSS (absolute positioning, scale, a CSS arrow for actions). The first scene listed is the target; the UI shuffles with a fixed seed.

| ID | Sentence | Target scene | Distractors |
| --- | --- | --- | --- |
| c0 (practice) | Zeig mir den Apfel. | 🍎 | 🍌 · 🍐 · 🍇 |
| c1 | Die Katze ist unter dem Stuhl. | 🐱 under 🪑 | 🐱 on 🪑 · 🐱 next to 🪑 · 🐱 alone |
| c2 | Der Junge hat keinen Hut. | 👦 without hat | 👦 with 🎩 · 👧 without hat · 👧 with 🎩 |
| c3 | Der Hund ist größer als die Katze. | big 🐶, small 🐱 | small 🐶, big 🐱 · same size · big 🐶 alone |
| c4 | Das Mädchen gibt dem Jungen den Ball. | 👧 → ⚽ → 👦 | 👦 → ⚽ → 👧 · 👧 holding ⚽ · 👦 holding ⚽ |
| c5 | Der Junge wird vom Mädchen geschoben. | 👧 pushes 👦 (arrow toward boy) | 👦 pushes 👧 · 👧 and 👦 standing · 👦 alone |
| c6 | Die Bälle sind rot. | 🔴🔴🔴 | 🔴 · 🔵🔵🔵 · 🔵 |

P2: replace the emoji scenes with drawn illustrations.

### 8.4 Parent check (10 questions)

Own wording, inspired by the logic of ALDeQ and Q-BEx (do not copy ALDeQ items; it is copyrighted). "Home language" means the language the family speaks most with the child; for German-only families it is German. Points feed `homeLangDevScore` (q1, q2, q3, q5, q6) and other checks.

| ID | English | German | Options (id: points) | Feeds |
| --- | --- | --- | --- | --- |
| q1 | When did your child say their first words, in any language? | Wann hat Ihr Kind die ersten Wörter gesagt, in irgendeiner Sprache? | before_12m: 0 · m12_18: 0 · m18_24: 1 · after_24m: 2 · dont_know | score |
| q2 | When did your child first put two words together, like "more milk"? | Wann hat Ihr Kind zum ersten Mal zwei Wörter verbunden, z. B. "mehr Milch"? | before_24m: 0 · m24_30: 1 · after_30m: 2 · not_yet: 2 · dont_know | score |
| q3 | Compared with children of the same age who speak your home language, how does your child speak? | Wie spricht Ihr Kind im Vergleich zu gleichaltrigen Kindern, die Ihre Familiensprache sprechen? | same_or_better: 0 · bit_less: 1 · much_less: 2 · dont_know | score |
| q4 | Do people outside the family understand your child in your home language? | Verstehen Menschen außerhalb der Familie Ihr Kind in Ihrer Familiensprache? | mostly: 0 · sometimes: 1 · rarely: 2 · dont_know | note `IND-INTELLIGIBILITY` if rarely |
| q5 | Does your child understand you in your home language without gestures, e.g. "Bring your shoes from the bedroom"? | Versteht Ihr Kind Sie in Ihrer Familiensprache ohne Gesten, z. B. "Hol deine Schuhe aus dem Schlafzimmer"? | easily: 0 · sometimes: 1 · often_not: 2 · dont_know | score |
| q6 | Does your child tell you what happened during the day, in any language? | Erzählt Ihr Kind, was am Tag passiert ist, in irgendeiner Sprache? | sentences: 0 · short_phrases: 1 · hardly: 2 · dont_know | score |
| q7 | Has anyone in the close family had difficulties learning to talk, read or write? | Hatte jemand in der engen Familie Schwierigkeiten beim Sprechen-, Lesen- oder Schreibenlernen? | no: 0 · yes: 1 · dont_know | family history |
| q8 | Has your child often had ear infections or a hearing problem? | Hatte Ihr Kind oft Ohrenentzündungen oder ein Hörproblem? | no · yes · dont_know | note `IND-HEARING` if yes |
| q9 | Are you worried about how your child speaks or understands? | Machen Sie sich Sorgen, wie Ihr Kind spricht oder versteht? | not: 0 · bit: 1 · very: 2 | concern level |
| q10 | Has your child ever seen a speech therapist? | War Ihr Kind schon einmal bei einer Logopädin oder einem Logopäden? | never · current · past | `IND-THERAPY` if current |

Intro (EN): "Your Kita uses a short language game. These 10 questions about your child's language at home help us understand your child better. It takes about 5 minutes. Your answers stay with the Kita." Thank-you tips: "Talk with your child in the language you know best. It helps German too." and "Look at picture books together and let your child point and name things."

### 8.5 Family letters (German master; English below; tr, ar, uk via the pipeline)

Variables: `{childName}`, `{homeLanguage}`, `{teacherName}`, `{kitaName}`, `{date}`. Lines marked [multilingual] appear only if the child has a non-German home language. Audio versions replace the name with "Ihr Kind" / "your child"; German and English use dedicated grammatical audio scripts (`letter.<route>.audio`, refer also `audioMultilingual`) instead of substitution (D10). "…" stands for the same greeting and opening sentence as the Refer letter.

**Refer (DE):** Liebe Eltern von {childName}, wir haben in der Kita mit {childName} ein Sprachspiel gemacht. Einige Aufgaben fielen {childName} schwerer als den meisten Kindern im gleichen Alter. [multilingual] Ihre Antworten zeigen: Das betrifft nicht nur Deutsch, sondern auch {homeLanguage}. Das ist keine Diagnose. Aber eine Fachperson sollte sich die Sprache von {childName} genauer ansehen. Bitte vereinbaren Sie einen Termin bei Ihrer Kinderärztin oder Ihrem Kinderarzt und nehmen Sie diesen Brief und das Blatt für die Ärztin mit. Sprachtherapie (Logopädie) zahlt die Krankenkasse, wenn die Ärztin sie verschreibt. [multilingual] Sprechen Sie zu Hause weiter {homeLanguage}. Das hilft auch beim Deutschlernen. Bei Fragen sprechen Sie mich gern an. {teacherName}, {kitaName}, {date}

**Refer (EN):** Dear parents of {childName}, at Kita we played a language game with {childName}. Some tasks were harder for {childName} than for most children of the same age. [multilingual] Your answers show that this is not only about German but also about {homeLanguage}. This is not a diagnosis. But a specialist should take a closer look at {childName}'s language. Please make an appointment with your pediatrician and bring this letter and the page for the doctor. Health insurance pays for speech therapy (Logopädie) when the doctor prescribes it. [multilingual] Keep speaking {homeLanguage} at home. It helps with German too. If you have questions, please talk to me. {teacherName}, {kitaName}, {date}

**Re-check (DE):** … Einige Aufgaben waren für {childName} noch etwas schwierig. Das kann viele Gründe haben. Wir wiederholen das Spiel in etwa 3 Monaten und achten bis dahin genau auf die Sprache. Wenn Sie sich Sorgen machen, sprechen Sie gern mit uns oder mit Ihrer Kinderärztin.

**Re-check (EN):** … Some tasks were still a bit hard for {childName}. That can have many reasons. We will repeat the game in about 3 months and pay close attention until then. If you are worried, please talk to us or to your pediatrician.

**Needs more German (DE):** … {childName} lernt gerade Deutsch. Das ist bei Kindern mit zwei Sprachen ganz normal. Ihre Antworten zeigen: In {homeLanguage} entwickelt sich {childName} gut. Sprechen Sie zu Hause weiter {homeLanguage}; das hilft auch beim Deutschlernen. Die Kita unterstützt {childName} beim Deutschlernen, zum Beispiel im Vorkurs Deutsch. Wir schauen in etwa 6 Monaten noch einmal.

**Needs more German (EN):** … {childName} is learning German right now. That is completely normal for children with two languages. Your answers show that {childName} is developing well in {homeLanguage}. Keep speaking {homeLanguage} at home; it helps with German too. The Kita will support {childName}'s German, for example in the Vorkurs Deutsch. We will look again in about 6 months.

**On track (DE / EN):** … Alles im Rahmen. Gemeinsam lesen, erzählen und spielen hilft jeder Sprachentwicklung. / Everything looks on track. Reading, talking and playing together helps every child's language.

**Disclaimer on every letter, including On track (D5):** "Das ist ein Screening, keine Diagnose. Wenn Sie sich Sorgen machen, sprechen Sie mit uns." / "This is a screening, not a diagnosis. If you are worried, please talk to us."

### 8.6 Doctor summary (German, one A4 page)

1. **Header:** "Echo – Sprachscreening, Information für die Kinderarztpraxis (Prototyp)"; Kita, group, teacher, screening date, indicator set version.
2. **Child:** first name, birth month, age at screening (y;m), blank "Name: ______" line.
3. **Languages:** home language(s), strongest language, German contact since (month/year) and in months, Kita attendance.
4. **Results table:** task, result, prototype threshold, assessment. Rows: Nichtwörter nachsprechen (x/8), Sätze nachsprechen (x/12), Satzverständnis (x/6), Deutsch-Gesamtwert (0.00 to 1.00) with the note "bei n Monaten Deutschkontakt".
5. **Parent report:** first words, first word combinations, comparison with peers in the home language, understanding without gestures, telling about the day, family history, concern, hearing, prior therapy.
6. **Echo assessment:** route label and each fired indicator with its rationale.
7. **Suggested next steps (for the doctor to decide):** "Bitte Abklärung hinsichtlich einer Sprachentwicklungsstörung erwägen, inkl. Hörprüfung; ggf. Heilmittelverordnung Sprachtherapie oder Vorstellung SPZ/Pädaudiologie."
8. **Footer:** "Echo ist ein nicht validierter Screening-Prototyp und ersetzt keine Diagnostik."

### 8.7 While-you-wait cards (P1)

| Week | Strategy | 60-second explanation | Mission |
| --- | --- | --- | --- |
| 1 | Follow your child's lead | Play what your child chooses. Talk about what they do in short sentences. Wait and give time to answer. Comment more, ask fewer questions. | Today: 5 minutes of play where you only comment, no questions. |
| 2 | Add one word | When your child says something, repeat it correctly and add one word: "Auto!" becomes "Ja, ein rotes Auto." Don't ask your child to repeat. | Today: expand five of your child's sentences. |

These are general language-supporting strategies; a speech therapist must review them before real use.

## 9. Data model and API contracts

SQLite through Prisma, JSON stored as strings for portability. The browser only ever talks to Next.js; Next.js proxies audio to the Python scoring service, so the demo needs a single public URL.

### 9.1 Prisma schema

```prisma
datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

model Kita {
  id     String  @id @default(cuid())
  name   String
  city   String
  groups Group[]
}

model Group {
  id       String    @id @default(cuid())
  name     String
  kitaId   String
  kita     Kita      @relation(fields: [kitaId], references: [id])
  children Child[]
  teachers Teacher[]
}

model Teacher {
  id      String @id @default(cuid())
  name    String
  groupId String
  group   Group  @relation(fields: [groupId], references: [id])
}

model Child {
  id                  String        @id @default(cuid())
  groupId             String
  group               Group         @relation(fields: [groupId], references: [id])
  firstName           String
  lastInitial         String
  birthMonth          String        // "YYYY-MM"
  languages           String        // JSON array of ISO codes, e.g. ["tr","de"]
  homeLanguage        String        // ISO code used in letters
  strongestLanguage   String
  germanExposureStart String        // "YYYY-MM"; equals birthMonth for German-only children
  inSpeechTherapy     Boolean       @default(false)
  consentScreening    Boolean       @default(false)
  consentAudio        Boolean       @default(false)
  consentDate         DateTime?
  isGuest             Boolean       @default(false)
  sessions            Session[]
  parentChecks        ParentCheck[]
  results             Result[]
  followUps           FollowUp[]
}

model Session {
  id          String         @id @default(cuid())
  childId     String
  child       Child          @relation(fields: [childId], references: [id])
  teacherId   String
  ageMonths   Int
  status      String         // in_progress | complete | incomplete
  startedAt   DateTime       @default(now())
  completedAt DateTime?
  responses   ItemResponse[]
}

model ItemResponse {
  id             String   @id @default(cuid())
  sessionId      String
  session        Session  @relation(fields: [sessionId], references: [id])
  task           String   // nwr | sr | comp
  itemId         String
  administered   Boolean
  teacherScore   Int?     // nwr 0/1, sr 0-2, comp 0/1
  aiSuggestion   Int?
  aiDetail       String?  // JSON from the scoring service, never audio
  selectedOption String?  // comp only
  createdAt      DateTime @default(now())

  @@unique([sessionId, task, itemId])
}

model ParentCheck {
  id          String    @id @default(cuid())
  childId     String
  child       Child     @relation(fields: [childId], references: [id])
  token       String    @unique
  language    String?
  answers     String?   // JSON { "q1": "after_24m", ... }
  createdAt   DateTime  @default(now())
  expiresAt   DateTime
  completedAt DateTime?
}

model Result {
  id                  String   @id @default(cuid())
  childId             String
  child               Child    @relation(fields: [childId], references: [id])
  sessionId           String?
  parentCheckId       String?
  route               String
  provisional         Boolean
  recheckInMonths     Int?
  evaluation          String   // full EvaluationResult JSON
  indicatorSetVersion String
  createdAt           DateTime @default(now())
}

model FollowUp {
  id        String   @id @default(cuid())
  childId   String
  child     Child    @relation(fields: [childId], references: [id])
  resultId  String
  status    String   // letter_given | appointment_booked | seen_by_doctor | in_therapy | no_response
  dueAt     DateTime
  note      String?
  updatedAt DateTime @updatedAt
}
```

### 9.2 Next.js API (route handlers, all JSON validated with zod)

| Method and path | Request | Response | Notes |
| --- | --- | --- | --- |
| `GET /api/children` |  | `ChildCard[]` with latest route, provisional flag, badges | Excludes guests from KPIs |
| `GET /api/children/:id` |  | Child, result history, active parent check |  |
| `PATCH /api/children/:id` | Partial child fields | Updated child | Re-evaluates |
| `POST /api/sessions` | `{ childId, consentAudio }` | `{ sessionId, ageMonths, items }` | Items from `content/items.json` |
| `GET /api/sessions/:id` |  | Session with responses | For resume |
| `PUT /api/sessions/:id/responses/:task/:itemId` | `{ administered, teacherScore?, aiSuggestion?, aiDetail?, selectedOption? }` | 204 | Idempotent upsert |
| `POST /api/sessions/:id/complete` | `{ endedEarly?: boolean }` | `{ resultId, evaluation }` |  |
| `POST /api/score/nwr` | multipart `audio`, `itemId` | `NwrScore` | Proxy to `${SCORING_URL}/nwr`, 8 s timeout, cached fallback |
| `POST /api/score/sentence` | multipart `audio`, `itemId` | `SentenceScore` | Proxy to `${SCORING_URL}/sentence` |
| `POST /api/parent-checks` | `{ childId }` | `{ token, url, expiresAt }` | Invalidates older tokens |
| `GET /api/parent-checks/:token` |  | `{ childFirstName, defaultLanguage, questions }` | 410 if expired |
| `POST /api/parent-checks/:token` | `{ language, answers }` | 204 | Re-evaluates |
| `GET /api/results/:id` |  | Result with child and measures |  |
| `POST /api/followups` | `{ childId, resultId }` | FollowUp | P1 |
| `PATCH /api/followups/:id` | `{ status, note? }` | FollowUp | P1 |
| `GET /api/indicators` |  | Active indicator set |  |
| `POST /api/indicators` | Indicator JSON | `{ version }` or validation errors | P1 |
| `POST /api/demo/reset` |  | 204 | Only when `DEMO_MODE=true` |

### 9.3 Scoring service (FastAPI)

```ts
// POST /nwr  multipart: audio (webm/mp4/wav), target ("t i k u")
type NwrScore = {
  target: string[]; recognized: string[]; recognizedRaw: string[];
  alignment: Array<{ op: 'match' | 'sub' | 'del' | 'ins'; target?: string; recognized?: string }>;
  ppc: number;              // matches / target length
  suggestedCorrect: boolean;
  latencyMs: number;
};
// POST /sentence  multipart: audio, target ("Der Junge spielt im Garten.")
type SentenceScore = {
  transcript: string; targetWords: string[];
  words: Array<{ op: 'match' | 'sub' | 'del' | 'ins'; target?: string; heard?: string }>;
  errors: number; suggestedScore: 0 | 1 | 2; latencyMs: number;
};
// GET /health -> { ok: true, allosaurus: true, whisperModel: "small" }
```

**NWR algorithm**

1. Decode with ffmpeg to a 16 kHz mono WAV in a temp file; trim leading and trailing silence (pydub, about -40 dBFS).
2. Run Allosaurus once at startup (`read_recognizer()`), then `model.recognize(path, 'ipa')`; split on spaces.
3. Normalise each phone: strip length marks, aspiration (ʰ) and other diacritics first; map affricates `tɕ ʨ ts tʃ tʂ → t` (with `MERGE_VOICING`, voiced `dʑ dz dʒ → t` too) (D8); vowels `a ɑ ä æ ɐ ʌ → a`, `i ɪ ɨ → i`, `u ʊ ʉ ɯ → u` (keep `o e ə` distinct so real errors still count); `ɫ ʎ → l`; drop `ʔ` and `h` at the edges. With `MERGE_VOICING=true` (default) also map `p→b`, `d→t`, `g→k`, `z→s`, because recognisers are unreliable on voicing across languages.
4. Levenshtein alignment with backtrace (substitution, deletion and insertion cost 1).
5. `ppc = matches / len(target)`; `suggestedCorrect = ppc ≥ 0.85 and insertions ≤ 1`.

**Sentence algorithm**

1. Decode as above. faster-whisper `WhisperModel("small", device="cpu", compute_type="int8")`, loaded at startup; `transcribe(path, language="de", beam_size=1, vad_filter=True, condition_on_previous_text=False)`. Never pass the target sentence as a prompt; that would bias the transcript.
2. Normalise: lower case, strip punctuation, collapse whitespace.
3. Word-level Levenshtein; `errors = sub + del + ins`; `suggestedScore` is 2 for 0 errors, 1 for 1 to 3, 0 for 4 or more or an empty transcript.

Both endpoints delete temp files in `finally`, log no audio or transcripts with names, and return 422 for unreadable audio.

## 10. Architecture, stack and deployment

One Next.js app plus one small Python service, both running on the demo laptop. A Cloudflare quick tunnel gives the HTTPS URL that phones and the iPad need (microphone access requires a secure context). No component depends on venue Wi-Fi.

### Components

| Component | Responsibility | Tech |
| --- | --- | --- |
| Web app | Teacher UI, child mode, parent check, letters, doctor summary, API routes, decision engine | Next.js 15 (App Router), TypeScript strict, Tailwind, shadcn/ui, lucide-react, next-intl, zod, react-qr-code |
| Database | Children, sessions, responses, parent checks, results, follow-ups | Prisma + SQLite (`file:./dev.db`) |
| Scoring service | Phone recognition for nonwords, German ASR for sentences | Python 3.11, FastAPI, uvicorn, allosaurus, faster-whisper, pydub, ffmpeg |
| Content | Items, questionnaire, letters, coaching cards, indicator set, seed, cached scores | JSON in `content/`, validated with zod at startup |
| Content pipeline (build time) | Translations into tr, ar, uk; TTS audio files | Node scripts calling an LLM API and a TTS API |
| Tunnel | Public HTTPS URL for QR codes and the iPad | `cloudflared tunnel --url http://localhost:3000` |

### Repository layout

```text
echo/
  CLAUDE.md
  docs/PRD.md                     # export of this document
  app/                            # Next.js App Router
    (teacher)/login, dashboard, children/[id], children/[id]/screen,
              results/[id], results/[id]/letter, results/[id]/doctor,
              followups, settings, demo
    p/[token]/                    # parent check (public)
    w/[token]/  l/[token]/        # coaching, letter on phone (P1)
    api/                          # route handlers from section 9.2
  components/  ui/ teacher/ child/ parent/ print/
  lib/
    engine/      evaluate.ts measures.ts types.ts evaluate.test.ts
    content/     schemas.ts load.ts
    scoring/     proxy.ts cached.ts
    db.ts  i18n.ts  dates.ts
  messages/      de.json en.json tr.json ar.json uk.json
  prisma/        schema.prisma  seed.ts   # FR-16.3 (D6)
  public/audio/  {lang}/{key}.mp3   stimuli/nwr/*.mp3   stimuli/sr/*.mp3   stimuli/comp/*.mp3
  content/       items.json questionnaire.json letters.json coaching.json
                 indicators/echo-v1.json seed.json cached-scores.json
  scripts/       translate.ts tts.ts
  services/scoring/  main.py nwr.py sentence.py phones.py requirements.txt tests/
```

### Environment variables

| Variable | Example | Used by |
| --- | --- | --- |
| `DATABASE_URL` | `file:./dev.db` | Prisma |
| `SCORING_URL` | `http://localhost:8000` | Next.js proxy |
| `PUBLIC_BASE_URL` | `https://xyz.trycloudflare.com` | QR links |
| `DEMO_MODE` | `true` | `/demo`, guest card, reset |
| `DEMO_CACHED_SCORING` | `false` | Force cached suggestions |
| `LLM_API_KEY`, `TTS_API_KEY` |  | Build-time scripts only, never at runtime |
| `WHISPER_MODEL` | `small` | Scoring service |
| `MERGE_VOICING` | `true` | Scoring service |

### Run it

1. `brew install ffmpeg cloudflared` (or the apt equivalents).
2. `pnpm install && pnpm prisma migrate dev && pnpm db:seed && pnpm dev`
3. `cd services/scoring && python -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt && uvicorn main:app --port 8000`
4. **Tonight, while online:** start the scoring service once so Allosaurus and the Whisper model download; run `pnpm content:translate` and `pnpm content:tts`. After that the demo works offline except the tunnel.
5. `cloudflared tunnel --url http://localhost:3000`, copy the URL into `PUBLIC_BASE_URL`, restart Next.js.
6. Demo devices join a teammate's phone hotspot; venue Wi-Fi is the backup.

A Vercel deployment is optional and only for a submission link; it would need a hosted database and cached scoring. Submit the repo and the backup video regardless.

## 11. Non-functional requirements

Privacy and careful wording are product features here, not afterthoughts: judges will ask about both.

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-1 | Intended use | Shown in the footer and on `/about`: "Echo helps Kita teachers document language observations and decide whether to recommend that parents see their pediatrician. Echo does not diagnose." |
| NFR-2 | Data minimisation | Children are stored as first name, last initial and birth month. The parent page shows only the first name. The doctor summary has a blank name line for the parent to fill in. |
| NFR-3 | Audio | Never persisted. Temp files are deleted in `finally`. No audio in logs, the database or API responses. |
| NFR-4 | Third-party AI | No child data is sent to any LLM or TTS provider. LLM and TTS run only at build time on generic strings. Letter audio uses "your child" instead of names. |
| NFR-5 | Tokens | Parent-check tokens are random (16 or more characters), expire after 7 days and are single-use after submit. |
| NFR-6 | Logging | No names, answers or transcripts in logs; IDs only. |
| NFR-7 | Safety wording | Copy rules from section 6 apply everywhere; prototype disclaimer on every result, letter and doctor summary; the route never appears on the parent's phone. |
| NFR-8 | Performance | Dashboard under 1 s locally; NWR suggestion p95 under 3 s; SR suggestion p95 under 5 s; parent page first load under 2 s on 4G. |
| NFR-9 | Reliability | Every response is saved per item (idempotent upsert); sessions resume after reload; the demo path works offline except for the tunnel; cached scoring fallback. |
| NFR-10 | Internationalisation | next-intl with ICU placeholders; parent-facing languages de, en, tr, ar, uk; Arabic right to left; each translated string carries a `verified` flag. |
| NFR-11 | Accessibility | WCAG AA contrast; route shown by icon and text, not colour alone; parent text at least 16 px; audio for every parent-facing sentence; visible focus states. |
| NFR-12 | Browsers | Teacher and child mode: iPad Safari 17+, desktop Chrome. Parent check: iOS Safari, Android Chrome. |
| NFR-13 | Code quality | TypeScript strict, no `any`; zod at every boundary; the engine is a pure, fully unit-tested module; commits reference FR IDs. |
| NFR-14 | Real-world path (not built) | A real deployment needs a data protection impact assessment, a parental consent process, EU hosting, clinical validation and an MDR classification check. Name these in the pitch as next steps. |

## 12. Demo script and seed data

The live moment is Emir's route flipping from Re-check to Refer when his mother's Turkish answers arrive. The judge's try-out runs on a separate guest profile, so a perfect adult performance never changes a child's result.

### Seed

- Kita "Kita Sonnenschein", München (fictional); group "Sonnengruppe"; teacher "Sabine K."; demo date 29 Nov 2026.
- **Key children** exactly as in section 2 and appendix A.4 (item-level responses included, so totals match).
- **Re-check:** Mia (German, 4;3): all scores in range, parent reports family history and some concern, so one signal.
- **Needs more German (3 more besides Ayla):** Yusuf (Arabic, 5;2, 10 months of German), Olena (Ukrainian, 4;9, 8 months), Kerem (Turkish, 5;5, 24 months). German composite low, nonwords and parent answers typical.
- **On track (18 besides Noah):** Emma, Ben, Hannah, Leon, Marie, Paul, Lina, Felix, Ida, Jonas, Max, Clara, Theo (German); Aylin and Elif (Turkish and German), Adam and Omar (Arabic and German), Sofiia (Ukrainian and German). `seed.ts` generates their scores with a fixed random seed inside the normal range (NWR 6 to 8, SR 9 to 12, Comp 5 to 6) and typical parent answers.
- **Guest:** "Jury try-out", `isGuest: true`, excluded from KPIs.

| State | Refer | Re-check | Needs more German | On track | Total |
| --- | --- | --- | --- | --- | --- |
| Before the live step | 1 (Lena) | 2 (Emir, provisional; Mia) | 4 | 19 | 26 |
| After Emir's parent check | 2 (Lena, Emir) | 1 (Mia) | 4 | 19 | 26 |

### Before the pitch (checklist)

- [ ] `/demo` → Reset. Emir's parent check is pending; a fresh QR is shown.
- [ ] Scoring service healthy (`/health`); tunnel URL set in `PUBLIC_BASE_URL`.
- [ ] Tablet and demo phone on the hotspot; volume up; phone browser already open.
- [ ] Backup video open in a tab; cached scoring toggle ready.

### Script (2:30)

1. **0:00 Dashboard.** "Sabine's group: 26 children. One referral, two re-checks so far."
2. **0:15 Jury try-out.** A judge repeats *tiku*, *bulika*, *tunabiku*. The alignment appears. "Echo listens at the level of sounds, so the same game works whatever language a child speaks at home."
3. **0:45 Emir.** Screened this morning: nonwords 3/8, German low, but only 20 months of German. Route: Re-check, provisional. "A German test alone can't tell whether he needs more German or more help. So we ask his mother, in Turkish."
4. **1:00 Parent check.** A teammate scans the QR, picks Türkçe, audio plays, and they answer the scripted answers while the speaker talks.
5. **1:30 Live flip.** The dashboard updates: Emir becomes Refer. The why panel shows nonword repetition low and home-language development late. "This isn't about German."
6. **1:45 Contrast.** Ayla has the same German score, but typical Turkish and good nonword repetition: Needs more German. "Echo also tells you who does *not* need a therapy slot."
7. **2:00 Hand-off.** Emir's letter in Turkish (play 5 seconds of audio), then the doctor summary as a PDF.
8. **2:15 Lena.** A German-only child, also referred: "Echo is for every child."
9. **2:25 Close** on the week-1 while-you-wait card if built; otherwise on the dashboard.

**Fallbacks:** if the phone fails, `/demo` has "Submit Emir's scripted parent answers"; if scoring fails, the teacher bar shows "KI nicht verfügbar" and you say "the teacher always decides"; if everything fails, play the video.

## 13. Delivery plan, definition of done, risks

Build the P0 path first and integrate at 23:00; nothing from P1 starts before Emir works end to end.

### Milestones (Saturday 28 to Sunday 29 Nov)

| By | Milestone | Done when |
| --- | --- | --- |
| 19:00 | Scaffold | Next.js app, Prisma schema migrated, content JSON from the appendix in place, scoring service answers `/health` |
| 22:30 | Parts work alone | Engine tests green; dashboard and profile from seed; child games with teacher-tap scoring; `/nwr` scores recorded test clips; parent check in de and en |
| 23:00 | Integration checkpoint | Emir end to end: screening, parent check, result |
| 02:30 | P0 complete | Why panel; letters in 5 languages with audio; doctor summary print; AI suggestion in the teacher bar; `/demo`; live dashboard updates |
| 06:30 to 08:30 | P1 and polish | SR suggestions, follow-up, while-you-wait; bug bash on the demo path only; **code freeze 08:30**; backup video |
| 08:30 to 09:30 | Rehearse and submit text | Three timed run-throughs; submission text and screenshots |
| 09:30 | Submit | Deadline 10:00; pitches from 10:15 |

### Roles (adjust to team size)

| Role | Owns |
| --- | --- |
| Frontend lead (you) | M1 to M4, M8, M14; overall integration |
| Audio | M5 and the scoring service; stimulus recordings; mic handling on iPad |
| Parent and content | M6, M9, M10, M16; translations, TTS, RTL |
| Pitch and QA | Seed data, native-speaker checks, demo script, slides, backup video |

### Definition of done (P0)

- [ ] Every P0 acceptance criterion in section 5 passes on the demo laptop.
- [ ] `pnpm test` is green (engine cases from section 7, alignment tests in the scoring service).
- [ ] The demo script runs twice in a row from a `/demo` reset without touching code.
- [ ] The parent check works on a real phone in all 5 languages, Arabic mirrored.
- [ ] No console errors on the demo path.
- [ ] Turkish, Arabic and Ukrainian strings checked by a native speaker, or visibly marked unverified.
- [ ] Backup video recorded.

### Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| Phone recognition is inaccurate on noisy or child audio | The teacher always decides; voicing merged; the live demo uses an adult voice; cached fallback |
| Model downloads fail without internet | Start the scoring service tonight to download Allosaurus and Whisper |
| Microphone blocked on http | Use localhost on the laptop or the HTTPS tunnel on the iPad |
| Safari records mp4 instead of webm | Detect the MIME type; ffmpeg decodes both |
| Autoplay blocked on phones | Start audio only after the first tap |
| Translation errors | Native-speaker check; `verified` flag; German and English as fallback |
| Venue Wi-Fi unreliable | Phone hotspot for all demo devices |
| Scope creep | Cut in this order: M15, M12, M11, SR suggestions |
| Judges question validity | Prototype labels everywhere; honest limitations slide; Q&A prepared in the research doc |

### Open questions

- [ ] Team size and role owners?
- [ ] Which LLM and TTS APIs and keys are available?
- [ ] Who checks Turkish, Arabic and Ukrainian strings?
- [x] Naming the thesis platform: resolved; call it "Galatea, the owner's B.Sc. thesis platform at TUM".
- [ ] Charity confirmed with the IMC team?
- [ ] Final product name: Echo?

## Appendix A. Content files to create verbatim

These files are the source of truth for code. User-facing text lives in `messages/*.json` under the keys referenced here, written from the tables in section 8.

### A.1 `content/items.json`

```json
{
  "nwr": [
    { "id": "nwr0", "practice": true, "text": "lumi", "phones": ["l","u","m","i"] },
    { "id": "nwr1", "text": "tiku", "phones": ["t","i","k","u"] },
    { "id": "nwr2", "text": "nibu", "phones": ["n","i","b","u"] },
    { "id": "nwr3", "text": "bulika", "phones": ["b","u","l","i","k","a"] },
    { "id": "nwr4", "text": "tisanu", "phones": ["t","i","s","a","n","u"] },
    { "id": "nwr5", "text": "makuli", "phones": ["m","a","k","u","l","i"] },
    { "id": "nwr6", "text": "tunabiku", "phones": ["t","u","n","a","b","i","k","u"] },
    { "id": "nwr7", "text": "nimakusa", "phones": ["n","i","m","a","k","u","s","a"] },
    { "id": "nwr8", "text": "kubalitu", "phones": ["k","u","b","a","l","i","t","u"] }
  ],
  "sr": [
    { "id": "sr0", "practice": true, "text": "Das ist ein Hund." },
    { "id": "sr1", "text": "Der Junge spielt im Garten." },
    { "id": "sr2", "text": "Die Katze trinkt keine Milch." },
    { "id": "sr3", "text": "Mama hat den Kuchen gebacken." },
    { "id": "sr4", "text": "Wo hat der Hund den Ball versteckt?" },
    { "id": "sr5", "text": "Ich weiß, dass der Vogel singen kann." },
    { "id": "sr6", "text": "Der Ball wird von dem Mädchen geworfen." }
  ],
  "comp": [
    { "id": "c0", "practice": true, "text": "Zeig mir den Apfel.", "target": "apple", "distractors": ["banana", "pear", "grapes"] },
    { "id": "c1", "text": "Die Katze ist unter dem Stuhl.", "target": "cat_under_chair", "distractors": ["cat_on_chair", "cat_next_to_chair", "cat_alone"] },
    { "id": "c2", "text": "Der Junge hat keinen Hut.", "target": "boy_no_hat", "distractors": ["boy_hat", "girl_no_hat", "girl_hat"] },
    { "id": "c3", "text": "Der Hund ist größer als die Katze.", "target": "big_dog_small_cat", "distractors": ["small_dog_big_cat", "dog_cat_same", "big_dog_alone"] },
    { "id": "c4", "text": "Das Mädchen gibt dem Jungen den Ball.", "target": "girl_gives_boy_ball", "distractors": ["boy_gives_girl_ball", "girl_holds_ball", "boy_holds_ball"] },
    { "id": "c5", "text": "Der Junge wird vom Mädchen geschoben.", "target": "girl_pushes_boy", "distractors": ["boy_pushes_girl", "girl_boy_standing", "boy_alone"] },
    { "id": "c6", "text": "Die Bälle sind rot.", "target": "red_balls", "distractors": ["red_ball", "blue_balls", "blue_ball"] }
  ]
}
```

Audio paths are derived: `/audio/stimuli/{task}/{id}.mp3`. Scene IDs map to React components in `components/child/scenes.tsx`.

### A.2 `content/indicators/echo-v1.json`

```json
{
  "schema": "echo-indicator-set/1",
  "id": "echo-language-kita",
  "version": "1.0.0-prototype",
  "source": "Simulated Galatea export. Thresholds are placeholders and not clinically validated.",
  "ageRangeMonths": { "min": 42, "max": 71 },
  "ageBands": [
    { "id": "A", "minMonths": 42, "maxMonths": 53, "nwrLowBelow": 4, "germanLowBelow": 0.40 },
    { "id": "B", "minMonths": 54, "maxMonths": 65, "nwrLowBelow": 5, "germanLowBelow": 0.50 },
    { "id": "C", "minMonths": 66, "maxMonths": 71, "nwrLowBelow": 6, "germanLowBelow": 0.60 }
  ],
  "minimumAdministered": { "nwr": 6, "sr": 4, "comp": 4 },
  "longExposureMonths": 36,
  "homeLangDev": { "questions": ["q1", "q2", "q3", "q5", "q6"], "signalAtOrAbove": 4, "maxDontKnow": 2 },
  "familyConcern": { "familyQuestion": "q7", "familyValue": "yes", "concernQuestion": "q9", "concernAtOrAbove": 1 },
  "routing": { "referAtOrAboveSignals": 2, "recheckAtSignals": 1, "recheckMonths": 3, "moreGermanRecheckMonths": 6 },
  "signals": [
    { "id": "IND-NWR-LOW", "kind": "warning",
      "title_en": "Nonword repetition below threshold",
      "rationale_en": "Repeating made-up words shows how well a child holds and reproduces new sound patterns. It depends little on knowing any particular language and is a well-known sign of difficulties in language development, also in multilingual children.",
      "rationale_clinical_en": "Repeating made-up words shows how well a child holds and reproduces new sound patterns. It depends little on knowing any particular language and is a recognised marker of language disorder, also in multilingual children.",
      "evidence": ["LITMUS quasi-universal nonword repetition (COST Action IS0804)"] },
    { "id": "IND-HOME-LANG-DEV", "kind": "warning",
      "title_en": "Late or limited development in the home language",
      "rationale_en": "Parents report late or limited development in the child's strongest home language. Difficulties across all of a child's languages point to difficulties with language development itself rather than to limited German exposure.",
      "rationale_clinical_en": "Parents report late or limited development in the child's strongest home language. Difficulties across all of a child's languages point to a language disorder rather than to limited German exposure.",
      "evidence": ["ALDeQ logic (Paradis et al. 2010)", "Q-BEx risk indices"] },
    { "id": "IND-FAMILY-CONCERN", "kind": "warning",
      "title_en": "Family history plus parental concern",
      "rationale_en": "Language and reading difficulties run in families, and parental concern is a meaningful signal. Together they raise the likelihood of a persistent difficulty.",
      "rationale_clinical_en": "Language and reading difficulties run in families, and parental concern is a meaningful signal. Together they raise the likelihood of a persistent difficulty.",
      "evidence": ["CATALISE risk factors"] },
    { "id": "IND-DE-LOW-LONG", "kind": "warning",
      "title_en": "German still low after 3+ years of exposure",
      "rationale_en": "German is still weak after three or more years of regular exposure. On its own this is not proof of a language difficulty, but together with another signal it warrants an assessment.",
      "rationale_clinical_en": "German is still weak after three or more years of regular exposure. On its own this is not proof of a disorder, but together with another signal it warrants an assessment.",
      "evidence": ["Expert consensus placeholder"] }
  ],
  "notes": [
    { "id": "IND-DE-LOW", "message_en": "German is below the age-band threshold. With less than 3 years of German this is expected and is best met with more German input." },
    { "id": "IND-HEARING", "message_en": "Parents report frequent ear infections or a hearing problem. A hearing test should come first." },
    { "id": "IND-INTELLIGIBILITY", "message_en": "People outside the family rarely understand the child. Pronunciation may need a separate look." },
    { "id": "IND-THERAPY", "message_en": "The child is already in speech therapy." },
    { "id": "IND-INCOMPLETE", "message_en": "Screening incomplete – please repeat. Some tasks were not administered; signals based on them were not evaluated." }
  ]
}
```

German titles, rationales and messages go into `messages/de.json` under `ind.<ID>.title`, `ind.<ID>.rationale` (teacher, plain language), `ind.<ID>.rationaleClinical` (doctor summary only) and `ind.<ID>.message` (D9).

### A.3 `content/questionnaire.json`

Tone drives the answer icon (good 🟢, mid 🟡, bad 🔴, unknown ❔, neutral ⚪). Text comes from `parent.<qid>.text` and `parent.<qid>.opt.<optionId>`.

```json
{
  "version": "1.0",
  "questions": [
    { "id": "q1", "scored": true, "options": [
      { "id": "before_12m", "points": 0, "tone": "good" }, { "id": "m12_18", "points": 0, "tone": "good" },
      { "id": "m18_24", "points": 1, "tone": "mid" }, { "id": "after_24m", "points": 2, "tone": "bad" },
      { "id": "dont_know", "points": 0, "tone": "unknown", "missing": true } ] },
    { "id": "q2", "scored": true, "options": [
      { "id": "before_24m", "points": 0, "tone": "good" }, { "id": "m24_30", "points": 1, "tone": "mid" },
      { "id": "after_30m", "points": 2, "tone": "bad" }, { "id": "not_yet", "points": 2, "tone": "bad" },
      { "id": "dont_know", "points": 0, "tone": "unknown", "missing": true } ] },
    { "id": "q3", "scored": true, "options": [
      { "id": "same_or_better", "points": 0, "tone": "good" }, { "id": "bit_less", "points": 1, "tone": "mid" },
      { "id": "much_less", "points": 2, "tone": "bad" }, { "id": "dont_know", "points": 0, "tone": "unknown", "missing": true } ] },
    { "id": "q4", "scored": false, "note": "IND-INTELLIGIBILITY", "noteWhen": "rarely", "options": [
      { "id": "mostly", "tone": "good" }, { "id": "sometimes", "tone": "mid" }, { "id": "rarely", "tone": "bad" },
      { "id": "dont_know", "tone": "unknown" } ] },
    { "id": "q5", "scored": true, "options": [
      { "id": "easily", "points": 0, "tone": "good" }, { "id": "sometimes", "points": 1, "tone": "mid" },
      { "id": "often_not", "points": 2, "tone": "bad" }, { "id": "dont_know", "points": 0, "tone": "unknown", "missing": true } ] },
    { "id": "q6", "scored": true, "options": [
      { "id": "sentences", "points": 0, "tone": "good" }, { "id": "short_phrases", "points": 1, "tone": "mid" },
      { "id": "hardly", "points": 2, "tone": "bad" }, { "id": "dont_know", "points": 0, "tone": "unknown", "missing": true } ] },
    { "id": "q7", "scored": false, "options": [
      { "id": "no", "tone": "neutral" }, { "id": "yes", "tone": "neutral" }, { "id": "dont_know", "tone": "unknown" } ] },
    { "id": "q8", "scored": false, "note": "IND-HEARING", "noteWhen": "yes", "options": [
      { "id": "no", "tone": "neutral" }, { "id": "yes", "tone": "neutral" }, { "id": "dont_know", "tone": "unknown" } ] },
    { "id": "q9", "scored": false, "options": [
      { "id": "not", "points": 0, "tone": "good" }, { "id": "bit", "points": 1, "tone": "mid" }, { "id": "very", "points": 2, "tone": "bad" } ] },
    { "id": "q10", "scored": false, "note": "IND-THERAPY", "noteWhen": "current", "options": [
      { "id": "never", "tone": "neutral" }, { "id": "current", "tone": "neutral" }, { "id": "past", "tone": "neutral" } ] }
  ]
}
```

### A.4 `content/seed.json` (key children; `seed.ts` adds the rest per section 12)

Item scores: NWR and comprehension 1 = correct, SR 0 to 2.

```json
{
  "demoDate": "2026-11-29",
  "kita": { "name": "Kita Sonnenschein", "city": "München" },
  "group": { "name": "Sonnengruppe" },
  "teachers": ["Sabine K.", "Demo"],
  "keyChildren": [
    { "firstName": "Emir", "lastInitial": "Y", "birthMonth": "2022-03", "languages": ["tr", "de"], "homeLanguage": "tr", "strongestLanguage": "tr", "germanExposureStart": "2025-03",
      "session": { "nwr": { "nwr1": 1, "nwr2": 1, "nwr3": 0, "nwr4": 1, "nwr5": 0, "nwr6": 0, "nwr7": 0, "nwr8": 0 },
                   "sr": { "sr1": 2, "sr2": 1, "sr3": 1, "sr4": 0, "sr5": 0, "sr6": 0 },
                   "comp": { "c1": 1, "c2": 1, "c3": 0, "c4": 0, "c5": 0, "c6": 1 } },
      "parentCheck": { "status": "pending", "scripted": { "language": "tr", "answers": { "q1": "after_24m", "q2": "after_30m", "q3": "much_less", "q4": "sometimes", "q5": "sometimes", "q6": "short_phrases", "q7": "no", "q8": "no", "q9": "bit", "q10": "never" } } },
      "expectedRoute": { "before": "recheck", "after": "refer" } },
    { "firstName": "Ayla", "lastInitial": "D", "birthMonth": "2022-01", "languages": ["tr", "de"], "homeLanguage": "tr", "strongestLanguage": "tr", "germanExposureStart": "2025-09",
      "session": { "nwr": { "nwr1": 1, "nwr2": 1, "nwr3": 1, "nwr4": 1, "nwr5": 1, "nwr6": 1, "nwr7": 1, "nwr8": 0 },
                   "sr": { "sr1": 2, "sr2": 1, "sr3": 1, "sr4": 0, "sr5": 0, "sr6": 0 },
                   "comp": { "c1": 1, "c2": 1, "c3": 0, "c4": 0, "c5": 0, "c6": 1 } },
      "parentCheck": { "status": "done", "language": "tr", "answers": { "q1": "m12_18", "q2": "before_24m", "q3": "same_or_better", "q4": "mostly", "q5": "easily", "q6": "sentences", "q7": "no", "q8": "no", "q9": "not", "q10": "never" } },
      "expectedRoute": "more_german" },
    { "firstName": "Lena", "lastInitial": "M", "birthMonth": "2022-05", "languages": ["de"], "homeLanguage": "de", "strongestLanguage": "de", "germanExposureStart": "2022-05",
      "session": { "nwr": { "nwr1": 1, "nwr2": 1, "nwr3": 1, "nwr4": 0, "nwr5": 0, "nwr6": 0, "nwr7": 0, "nwr8": 0 },
                   "sr": { "sr1": 2, "sr2": 2, "sr3": 1, "sr4": 0, "sr5": 0, "sr6": 0 },
                   "comp": { "c1": 1, "c2": 1, "c3": 0, "c4": 0, "c5": 0, "c6": 1 } },
      "parentCheck": { "status": "done", "language": "de", "answers": { "q1": "m18_24", "q2": "m24_30", "q3": "bit_less", "q4": "mostly", "q5": "sometimes", "q6": "short_phrases", "q7": "yes", "q8": "no", "q9": "very", "q10": "never" } },
      "expectedRoute": "refer" },
    { "firstName": "Noah", "lastInitial": "B", "birthMonth": "2021-11", "languages": ["de"], "homeLanguage": "de", "strongestLanguage": "de", "germanExposureStart": "2021-11",
      "session": { "nwr": { "nwr1": 1, "nwr2": 1, "nwr3": 1, "nwr4": 1, "nwr5": 1, "nwr6": 1, "nwr7": 1, "nwr8": 1 },
                   "sr": { "sr1": 2, "sr2": 2, "sr3": 2, "sr4": 2, "sr5": 2, "sr6": 1 },
                   "comp": { "c1": 1, "c2": 1, "c3": 1, "c4": 1, "c5": 1, "c6": 1 } },
      "parentCheck": { "status": "done", "language": "de", "answers": { "q1": "before_12m", "q2": "before_24m", "q3": "same_or_better", "q4": "mostly", "q5": "easily", "q6": "sentences", "q7": "no", "q8": "no", "q9": "not", "q10": "never" } },
      "expectedRoute": "on_track" },
    { "firstName": "Mia", "lastInitial": "S", "birthMonth": "2022-08", "languages": ["de"], "homeLanguage": "de", "strongestLanguage": "de", "germanExposureStart": "2022-08",
      "session": { "nwr": { "nwr1": 1, "nwr2": 1, "nwr3": 1, "nwr4": 1, "nwr5": 1, "nwr6": 1, "nwr7": 1, "nwr8": 0 },
                   "sr": { "sr1": 2, "sr2": 2, "sr3": 2, "sr4": 1, "sr5": 2, "sr6": 1 },
                   "comp": { "c1": 1, "c2": 1, "c3": 1, "c4": 1, "c5": 1, "c6": 1 } },
      "parentCheck": { "status": "done", "language": "de", "answers": { "q1": "m12_18", "q2": "before_24m", "q3": "same_or_better", "q4": "mostly", "q5": "easily", "q6": "sentences", "q7": "yes", "q8": "no", "q9": "bit", "q10": "never" } },
      "expectedRoute": "recheck" }
  ]
}
```

Age in months is `(demoYear − birthYear) × 12 + (demoMonth − birthMonth)`, using today's date, or `demoDate` when `DEMO_MODE=true`.

### A.5 `content/cached-scores.json` (shape)

```json
{ "nwr": { "nwr1": { "target": ["t","i","k","u"], "recognized": ["t","i","k","a"], "recognizedRaw": ["t","i","k","a"],
  "alignment": [{ "op": "match", "target": "t", "recognized": "t" }, { "op": "match", "target": "i", "recognized": "i" },
                { "op": "match", "target": "k", "recognized": "k" }, { "op": "sub", "target": "u", "recognized": "a" }],
  "ppc": 0.75, "suggestedCorrect": false, "latencyMs": 0, "cached": true } } }
```

Fill one entry per NWR item; the UI labels cached results "cached".

## Decision log

Decisions taken during the build. Each one is patched into the section it affects.

| ID | Decision | Replaces |
| --- | --- | --- |
| D1 | A session ended early counts as screened. Signals without enough items are not evaluated and the note `IND-INCOMPLETE` is added. | §7 rule 2 read literally ("no completed screening → pending"), which conflicted with FR-4.7 |
| D2 | New routing rule after "exactly one signal": no signal fired and the NWR or German check not evaluated → `pending` with `IND-INCOMPLETE` ("Screening unvollständig – bitte wiederholen"). Missing data never produces `on_track`. | Fall-through to `more_german` / `on_track` with incomplete data; "Short NWR" test expectation |
| D3 | `evaluate(input, indicatorSet, questionnaire)`; option points come from the questionnaire. | `evaluate(input, indicatorSet)` in FR-7.1 and §7 |
| D4 | `out_of_range`: grey, `CircleSlash`, "Außerhalb des Altersbereichs" / "Outside age range". | No style for `out_of_range` in §6 |
| D5 | Every family letter, including On track, carries "Das ist ein Screening, keine Diagnose. Wenn Sie sich Sorgen machen, sprechen Sie mit uns." | Disclaimer only implied by the copy rules; missing from the On-track letter |
| D6 | The seed script lives at `prisma/seed.ts`. | `scripts/seed.ts` in FR-16.3 |
| D7 | Prisma 6 (Prisma 7 removes `datasource.url`, so §9.1 would not be verbatim); flat ESLint config with typescript-eslint, react-hooks and @next/eslint-plugin-next. | Unpinned Prisma; `eslint-config-next` via FlatCompat (broken with the current plugin) |
| D8 | Phone normalisation strips aspiration and other diacritics first, maps affricates `tɕ ʨ ts tʃ tʂ → t` (voiced ones too when `MERGE_VOICING=true`), keeps vowels strict (`o e ə` distinct). Re-test with the real stimulus recordings. | §9.3 normalisation map without affricates |
| D9 | Teacher-facing indicator texts never mention "Störung"/"disorder". Each indicator has `rationale` (plain, teacher) and `rationaleClinical` (doctor summary only); `echo-v1.json` carries `rationale_en` (plain) and `rationale_clinical_en`. A test fails on "Störung", "DLD" or "disorder" in any teacher- or parent-facing string. | Clinical rationale shown in the teacher's why panel |
| D10 | German (and English) letter audio uses dedicated grammatical scripts (`letter.<route>.audio`; refer also `audioMultilingual` → `letter_refer_multi.mp3`), never name substitution. tr/ar/uk keep substitution with sentence-start capitalisation; known caveats go to the native-speaker check. | Name substitution with "Ihr Kind" in every locale |
| D11 | Arabic uses the generic masculine for the child; left for the native-speaker check. | Open question on Arabic gender agreement |
| D12 | P1 order: while-you-wait (M12), indicator upload (FR-13.3, with a v1.1 demo file), follow-up (M11), SR suggestions (FR-5.4), pnpm preflight. P0 code frozen; P1 changes additive. | Milestone 5 order in CLAUDE.md §7 (SR → follow-up → while-you-wait → story) |
| D13 | Nonword stimuli may be TTS-generated (`pnpm content:tts --nwr`) only if our own `/nwr` validates the clip at ppc = 1.0 with a "correct" suggestion; otherwise a person records it. 2026-11-28 attempt: 0/9 passed, so all nine are human recordings. | §8.1 "recorded by a team member" with no TTS route |
| D14 | Item feedback is non-contingent: after every item Echo nods with a small star and "Danke!", whatever the score. Differential feedback ("Super!" only when correct) tells the child they were wrong and can change later answers; standard testing practice praises effort, not correctness. | §6 "a sparkle and 'Super!'" |
