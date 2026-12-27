# PROMPTS.md — AI Assistance Disclosure

This project was built with AI assistance (Muse, Meta's personal AI agent),
as permitted for this deliverable. This file logs the instructions that were
given, in substance, so the work is transparent and reproducible.

## 1. Akshat's standing instruction (27 Dec 2026)

Akshat asked Muse to work on his Prodesk IT workspace projects only on
Sundays, reading every portal instruction and requirement carefully before
building or uploading, providing everything required, and never redoing
completed work. On Sunday 27 Dec 2026 the portal showed Sprint 4
"AI Cover Letter Generator" as the current, unlocked sprint (assigned
16 Nov 2026, 6-day deadline), so it was built in that Sunday run, ahead of
the flexible-pacing Frequent Flyer client deliverable.

## 2. Builder brief for Sprint 4 (AI Cover Letter Generator)

Built from the exact portal requirements:

- **Core:** form inputs for name, role applying for, skills, experience,
  company name and job description; Generate button calling an AI API
  (OpenAI/Gemini or similar); loading state while generating; generated
  letter in a nicely formatted text area; Copy to Clipboard; Download as
  .txt or PDF; Regenerate option; tone selector (Professional, Friendly,
  Confident).
- **Tech:** React.js; Tailwind CSS; AI API integration (OpenAI / Google
  Gemini / any free AI API); API key stored in a `.env` file, never
  hardcoded.
- **Design:** clean professional UI, responsive, loading spinner/animation,
  proper error handling for API failures.
- **Bonus (all implemented):** multiple templates (Classic/Modern/Concise),
  letter history (localStorage), character/word count.
- **Submission:** GitHub repository, video walkthrough and live demo links
  saved on the portal for a receipt; clean ZIP prepared to the portal
  standard (manifest, links, README, screenshots, source with
  `.env.example` only).

One engineering decision to note: a public static deployment cannot safely
hold a secret API key, so the live demo runs in a clearly-labelled Demo Mode
(local template letter) when no key is configured, while the real Gemini /
OpenAI integration runs as soon as a key is added to a local `.env`. No real
API key or secret is included anywhere in this repository.

## 3. What the AI produced

- `src/App.jsx` — form with validation, tone/template selectors, loading
  skeleton, editable letter panel, copy/download/regenerate actions, history.
- `src/lib.js` — validation, prompt builder, Gemini and OpenAI `fetch()`
  integrations (key from env only, sent in a header), Demo Mode template.
- `src/lib.test.js` — 11 Vitest unit tests for the logic above.
- `src/index.css`, `index.html`, Vite/Tailwind/ESLint configuration,
  `.env.example`, `.gitignore`.
- `README.md` and screenshots captured from the running app.

All code was verified locally with `npm test` (11 passing), `npm run lint`
(zero warnings) and `npm run build` before submission packaging.
