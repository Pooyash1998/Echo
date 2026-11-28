# Echo: language screening for every child in the Kita

**hackaTUM 2026 · IMC challenge "Use technology to create positive social impact"**

Echo is a tablet web app for Kita teachers. In about 10 minutes it screens every child aged 3;6 to 5;11 for signs of a possible developmental language disorder (DLD). It is fair to children who grow up with another language: a short parent check in the family's own language tells a child who **needs more German** apart from a child who **needs a doctor's assessment**. Families get a letter in their language with audio, the pediatrician gets a one-page summary, and nobody gets a diagnosis from an app.

> Screening prototype – not a diagnosis. Thresholds are placeholders and not clinically validated.

## The problem

| | |
| --- | --- |
| **7.58 %** | of children have developmental language disorder ([Norbury et al. 2016, *J Child Psychol Psychiatry* 57:1247–1257](https://pmc.ncbi.nlm.nih.gov/articles/PMC5082564)) |
| **22 %** | of Kita children in Germany mainly speak another language at home, 2024 ([Deutscher Bildungsserver](https://www.bildungsserver.de/elementarbildung/fruehe-mehrsprachigkeit-6195-de.html)) |
| **~24,000** | Bavarian children were obliged to attend Vorkurs Deutsch after the 2025 mandatory language test, which measures German, not language disorders ([Bayerischer Landtag, Drs. 19/7824](https://www.bayern.landtag.de/www/ElanTextAblage_WP19/Drucksachen/Schriftliche%20Anfragen/19_0007824.pdf)) |

*That is about two children with DLD in every Kita group of 26.*

Children with another home language are both over-referred ("their German is weak") and under-referred ("it's just German, wait and see"). Echo looks at **all** of a child's languages.

## What it looks like

| Teacher (iPad) | Parent (phone) |
| --- | --- |
| ![Dashboard](docs/screenshots/01-dashboard-ipad.png) Group dashboard: routes, KPIs, live updates | ![Turkish parent check](docs/screenshots/04-parent-check-question-tr-phone.png) Parent check in Turkish, read aloud |
| ![Jury try-out](docs/screenshots/02-jury-tryout-ai-chip-ipad.png) Nonword game with phoneme-level AI suggestion (the teacher's tap is the score) | ![Arabic parent check](docs/screenshots/06-parent-check-question-ar-phone.png) Arabic, fully mirrored |
| ![Emir before](docs/screenshots/03-emir-result-before-ipad.png) Emir before the parent check: *re-check, provisional* | ![Thank you](docs/screenshots/07-parent-check-thanks-tr-phone.png) Thank-you screen. The route is never shown to parents |
| ![Emir after](docs/screenshots/08-emir-result-after-ipad.png) …and after: *refer*, because his Turkish developed late too | ![While you wait](docs/screenshots/13-while-you-wait-tr-phone.png) While-you-wait ideas for the family |

More: [why panel](docs/screenshots/09-why-panel-ipad.png) · [letter (Turkish)](docs/screenshots/10-letter-tr-ipad.png) · [letter (Arabic)](docs/screenshots/10-letter-ar-ipad.png) · [doctor summary](docs/screenshots/11-doctor-summary-ipad.png) · [indicator-set diff](docs/screenshots/14-settings-indicator-diff-ipad.png) · [dashboard after](docs/screenshots/15-dashboard-after-ipad.png) · [story retell (experimental)](docs/screenshots/16-story-retell-ipad.png) · [backup video](docs/demo/)

## How it works

1. **Screening (child mode, ~10 min):** nonword repetition (language-independent sound patterns), sentence repetition and picture comprehension in German. The teacher scores every item with one tap; AI only suggests.
2. **Parent check (phone, ~5 min):** 10 questions in German, English, Turkish, Arabic or Ukrainian, read aloud, with picture answers. Opened from a QR code, no app, no account.
3. **Route:** a pure, config-driven decision engine combines both, explains itself, and updates the teacher's screen live.
4. **Hand-off:** family letter (5 languages, audio), one-page doctor summary (PDF), follow-up tracker, weekly ideas for the wait.

```mermaid
flowchart LR
  subgraph Devices
    iPad["Kita iPad<br/>teacher + child mode"]
    Phone["Parent's phone<br/>QR, no app"]
  end
  subgraph Laptop["Demo laptop (no cloud needed)"]
    Next["Next.js 15<br/>UI, API routes,<br/>decision engine"]
    DB[("SQLite<br/>via Prisma")]
    Scoring["FastAPI scoring service<br/>Allosaurus phones<br/>faster-whisper German ASR"]
  end
  Tunnel["Cloudflare quick tunnel<br/>(HTTPS for mic + QR)"]
  Build["Build time only:<br/>translation + TTS scripts"]
  iPad -->|HTTPS| Tunnel
  Phone -->|HTTPS| Tunnel
  Tunnel --> Next
  Next --> DB
  Next -->|"audio clip, 8 s timeout,<br/>cached fallback"| Scoring
  Build -.->|"generic strings only"| Next
```

## The decision engine

No single test decides. Echo counts four **risk signals**, each defined in a versioned indicator set (`content/indicators/echo-v1.json`, in the export format of Galatea, the owner's B.Sc. thesis platform at TUM):

| Signal | Fires when |
| --- | --- |
| Nonword repetition low | below the age-band threshold |
| Home-language development late | parent answers on first words, word combinations, peers, understanding, storytelling |
| Family history + concern | both reported by the parent |
| German low after 3+ years | German weak *despite* long exposure |

```mermaid
flowchart TD
  A[Evaluate child] --> B{In speech therapy?}
  B -- yes --> R1[Already supported]
  B -- no --> C{Screened?}
  C -- no --> R2[Pending]
  C -- yes --> D{Risk signals}
  D -- "2 or more" --> R3[Refer for assessment]
  D -- "exactly 1" --> R4[Re-check in 3 months]
  D -- none --> M{Core checks evaluated?}
  M -- no --> R7[Pending: screening incomplete]
  M -- yes --> E{German low, under 3 years of German?}
  E -- yes --> R5[Needs more German: re-check in 6 months]
  E -- no --> R6[On track]
```

- **Two-signal rule:** a referral needs two independent signals, e.g. weak nonword repetition *and* late development in the home language.
- **Missing data never yields "on track":** if the nonword or German checks could not be evaluated and nothing fired, the route is *pending – screening incomplete*.
- **Weak German alone is not a disorder:** with less than three years of German it routes to *needs more German* (shown in blue, not as a warning).
- **Versioned and swappable:** every threshold lives in the indicator JSON; nothing is hard-coded. `/settings` loads a new set, shows the threshold diff and which routes would change, keeps the history, and re-evaluates everyone. Every result records its indicator-set version.
- **Explainable:** the "why" panel lists each fired indicator with its measured value, threshold, rationale and ID.

The engine is a pure function (`lib/engine/evaluate.ts`) with unit tests for every case in the spec, including the live demo: Emir flips from *re-check* to *refer* when his mother's Turkish answers arrive.

### Experimental: story retell

Behind `STORY_ENABLED=true`, `/story` shows an original four-picture story and analyses a retell: faster-whisper transcript (precomputed for the simulated sample), then spaCy (`de_core_news_sm`) in the scoring service for utterance segmentation, mean length of utterance, clause types, a verb-final check in *dass/wenn/ob* clauses, a subject-verb agreement heuristic and a story-grammar checklist per picture. Rule-based, no LLM, labelled "experimental", no norms.

## Privacy by design

- **No audio is stored.** Clips go from the browser to the local scoring service, are decoded to a temp file and deleted in `finally`. No audio, names or transcripts in logs; for sentences only error counts are kept.
- **Data minimisation:** first name, last initial and birth month. The parent page shows only the first name; the doctor summary has a blank line for the parent to write the full name.
- **No child data to third-party AI.** LLM and TTS run only at build time on generic strings ("your child"). Nothing on the demo path calls an external AI.
- **Parents never see a route or score.** Their phone ends on a thank-you screen with two everyday tips.
- **Careful wording:** teacher and parent screens never say "disorder"; that word appears only in the doctor summary. A test fails the build otherwise.
- Parent-check links are random, expire after 7 days and are single-use.

## Prototype vs. validated

| Part | Status |
| --- | --- |
| Nonword and sentence items | Designed on published principles (quasi-universal nonwords, LITMUS); **not normed** |
| Thresholds and age bands | **Placeholders**, clearly labelled in the UI |
| Parent questionnaire | Own wording inspired by ALDeQ/Q-BEx logic; **not validated** |
| Phone and speech recognition | Off-the-shelf models; the teacher always decides |
| Translations (tr, ar, uk) | Written from the German/English masters; **awaiting native-speaker review** (flagged in demo mode) |
| Coaching cards | General language-support strategies; need review by a speech therapist |

A real deployment needs a pilot in Kitas, a validation study, a data protection impact assessment, a parental consent process, EU hosting and an MDR classification check.

## Run it

Requirements: Node 22, pnpm, Python 3.11, ffmpeg, cloudflared.

```bash
# web app
pnpm install
cp .env.example .env && cp .env.example .env.local   # set PUBLIC_BASE_URL to your tunnel
pnpm prisma migrate dev
pnpm db:seed
pnpm build && pnpm start                              # or: pnpm dev

# scoring service (first start downloads the models)
cd services/scoring && python3.11 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn main:app --port 8000

# HTTPS for phones and the iPad microphone
cloudflared tunnel --url http://localhost:3000

# before the pitch
pnpm preflight        # green/yellow/red checklist: scoring, DB, tunnel, audio, translations
```

Open `/login` → *Sabine K.* · `/demo` resets the data and shows Emir's parent-check QR · morning checklist and fallbacks: [docs/RUNBOOK.md](docs/RUNBOOK.md).

Tests: `pnpm test` (engine, seed, content and copy rules) · `pnpm typecheck` · `pnpm lint` · `cd services/scoring && .venv/bin/python -m pytest`.

Optional: `STORY_ENABLED=true` and `pnpm story:precompute` for the experimental story retell · build-time content: `pnpm content:tts` (ElevenLabs, `ELEVENLABS_API_KEY` in `.env.local`; privacy check and credit plan before anything is sent, hash cache in `content/tts-cache.json`, `--dry-run` to preview; the browser's speech synthesis is the fallback; afterwards `pnpm build`) · `pnpm content:translate` (translation status report).

## Repository map

| Path | What |
| --- | --- |
| `lib/engine/` | Pure decision engine + tests |
| `content/` | Items, questionnaire, indicator sets, letters, coaching, seed |
| `app/(teacher)/` | Dashboard, child profile, child mode, result, letter, doctor summary, follow-ups, settings, demo |
| `app/(parent)/` | Parent check `/p/[token]`, while-you-wait `/w/[token]` (RTL-aware root layout) |
| `services/scoring/` | FastAPI: `/nwr` (Allosaurus + alignment), `/sentence` (faster-whisper) |
| `docs/PRD.md` | Full spec, incl. a decision log |

## Credits

Built at hackaTUM 2026. Echo builds on research from the owner's B.Sc. thesis at TUM on expert consensus for DLD indicators; its indicator sets follow the export format of Galatea, the owner's B.Sc. thesis platform at TUM. Echo the bat, the space friends and all scenes are original. Audio: ElevenLabs text-to-speech with the stock voice "Sarah", generated at build time from generic text. No real children's data is used; all children in the demo are fictional.
