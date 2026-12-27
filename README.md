# AI Cover Letter Generator

A React + Tailwind CSS web app built for **Prodesk IT Sprint 4** that generates a
tailored, professional cover letter from your details, the role, your skills,
your experience and the job description — using the **Google Gemini** or
**OpenAI** API.

**Live demo:** https://akshatsoni-2002.github.io/prodesk-ai-cover-letter-generator/
(runs in Demo Mode — see *API keys* below)

![Generated cover letter](screenshots/04-generated-letter.png)

## Features

### Core (Sprint 4 requirements)

- **Form inputs** — your name, role applying for, skills, experience summary,
  company name and the full job description, with per-field validation.
- **Generate button** that calls an AI API (Google Gemini by default, OpenAI
  supported) with a structured prompt built from the form.
- **Loading state** — spinner on the button plus a skeleton panel while the
  letter is being generated.
- **Generated letter** displayed in a nicely formatted, **editable** text area.
- **Copy to Clipboard** with copied confirmation.
- **Download as .txt or PDF** (PDF generated client-side with jsPDF, loaded on
  demand).
- **Regenerate** option — generate a fresh version without re-entering details.
- **Tone selector** — Professional, Friendly or Confident.
- **Error handling** — validation errors, API failures (HTTP status shown),
  empty AI responses and network errors all surface as clear messages; the app
  never crashes on a failed request.

### Bonus

- **Multiple templates** — Classic, Modern or Concise letter structures.
- **Letter history** — the last 10 generated letters are kept in
  `localStorage` and can be re-opened or cleared.
- **Character / word count** shown live above the letter.
- **Fill sample data** button for a one-click demo.

![Empty form](screenshots/01-empty-form.png)
![Letter history](screenshots/05-history.png)

## Tech stack

- **React 18 + Vite 6**
- **Tailwind CSS 4** (responsive, clean professional UI)
- **Google Gemini API** (`generateContent`) or **OpenAI API**
  (`chat/completions`), called with native `fetch()`
- **jsPDF** for PDF download (code-split, loaded only when needed)
- **Vitest** unit tests, **ESLint** zero-warning gate

## API keys (important)

The API key is read **only from environment variables — never hardcoded**:

```bash
cp .env.example .env
# then edit .env and set ONE of:
# VITE_GEMINI_API_KEY=your-gemini-key      (https://aistudio.google.com/apikey)
# VITE_OPENAI_API_KEY=your-openai-key      (https://platform.openai.com/api-keys)
```

`.env` is git-ignored; only `.env.example` (placeholders) is committed. The
Gemini key is sent in the `x-goog-api-key` header, never in the URL.

**Demo Mode:** because a public static deployment cannot safely hold a secret
key, the live GitHub Pages demo ships without one. The app detects this and
runs in a clearly-labelled Demo Mode that builds the letter from a local
template using the same form, tone and template inputs — so the full flow
(validation, loading, editing, copy, download, regenerate, history) can be
tried end to end. Run it locally with a key in `.env` for real AI generation.

> Note: in a purely client-side app any `VITE_`-prefixed key is bundled into
> the browser code. Use a restricted, throwaway key for local/demo use; a
> production deployment should proxy AI calls through a backend.

## Getting started

```bash
npm install
cp .env.example .env   # add your Gemini or OpenAI key (optional for Demo Mode)
npm run dev            # start the dev server
npm test               # run unit tests
npm run lint           # ESLint, zero warnings allowed
npm run build          # production build into dist/
npm run preview        # preview the production build
```

## Testing

`src/lib.test.js` covers the pure logic with Vitest (11 tests):

- `validateForm()` — complete form passes; every empty field is flagged
- `buildPrompt()` — all candidate details, tone and template are included
- `buildDemoLetter()` — role/company/skills present, signed with the
  candidate's name, tone changes the opening, Concise is shorter
- `wordCount()` / `letterFileName()` — counts and safe download filenames
- `configuredProvider()` / `generateCoverLetter()` — provider detection from
  env only, Demo Mode fallback without a key, Gemini called with the key in a
  header (never the URL), friendly error on API failure

## Deployment

Static site: `npm run build`, then deploy `dist/` to any static host. The Vite
`base` is set to `./` so asset paths work on GitHub Pages project sites. The
live demo above is published from the `gh-pages` branch.

## Project structure

```
├── index.html
├── public/favicon.svg
├── screenshots/          # submission screenshots
├── src/
│   ├── App.jsx           # form, tone/template selectors, letter panel, history
│   ├── lib.js            # validation, prompt builder, Gemini/OpenAI calls, demo mode
│   ├── lib.test.js       # Vitest unit tests
│   ├── main.jsx
│   └── index.css         # Tailwind CSS entry
├── .env.example          # API-key placeholders (copy to .env)
├── PROMPTS.md            # AI-assistance disclosure and prompt log
└── README.md
```

## Author

Akshat Soni — Prodesk IT internship, Sprint 4.
AI assistance was used; see [PROMPTS.md](PROMPTS.md) for the full disclosure.
