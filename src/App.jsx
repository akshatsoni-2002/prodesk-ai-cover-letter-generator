import { useEffect, useMemo, useState } from 'react';
import {
  TEMPLATES,
  TONES,
  configuredProvider,
  generateCoverLetter,
  letterFileName,
  validateForm,
  wordCount,
} from './lib.js';

const EMPTY_FORM = {
  name: '',
  role: '',
  company: '',
  skills: '',
  experience: '',
  jobDescription: '',
  tone: 'Professional',
  template: 'Classic',
};

const SAMPLE = {
  name: 'Akshat Soni',
  role: 'Frontend Developer',
  company: 'Prodesk IT',
  skills: 'React, JavaScript (ES6+), Tailwind CSS, REST APIs, Git and GitHub',
  experience:
    'Final-year B.Tech CSE student and Prodesk IT trainee who has built and deployed React projects including a GitHub profile explorer and a ticket QR code generator, with clean component structure and tested utility logic.',
  jobDescription:
    'We are hiring a Frontend Developer to build responsive React interfaces, integrate REST APIs, write clean maintainable code, and collaborate with designers to ship polished user experiences.',
  tone: 'Professional',
  template: 'Classic',
};

const HISTORY_KEY = 'cover-letter-history';
const MAX_HISTORY = 10;

function loadHistory() {
  try {
    const parsed = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function Field({ id, label, error, children, hint }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold text-slate-800">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      {error && (
        <p role="alert" className="mt-1 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

const inputClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200';

export default function App() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [letter, setLetter] = useState('');
  const [provider, setProvider] = useState(null);
  const [status, setStatus] = useState('idle'); // idle | loading | error | done
  const [errorMessage, setErrorMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState(loadHistory);

  const apiProvider = useMemo(() => configuredProvider(), []);
  const words = wordCount(letter);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch {
      // History is a bonus feature; storage failures must not break the app.
    }
  }, [history]);

  const update = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  async function handleGenerate(event) {
    event?.preventDefault();
    const validation = validateForm(form);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setStatus('loading');
    setErrorMessage('');
    setCopied(false);
    try {
      const result = await generateCoverLetter(form);
      setLetter(result.letter);
      setProvider(result.provider);
      setStatus('done');
      setHistory((current) =>
        [
          {
            id: Date.now(),
            name: form.name,
            role: form.role,
            company: form.company,
            tone: form.tone,
            template: form.template,
            letter: result.letter,
            createdAt: new Date().toISOString(),
          },
          ...current,
        ].slice(0, MAX_HISTORY),
      );
    } catch (error) {
      setStatus('error');
      setErrorMessage(
        error instanceof TypeError
          ? 'Network error — please check your connection and try again.'
          : error.message,
      );
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(letter);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrorMessage('Copy failed — select the letter text and copy it manually.');
    }
  }

  function handleDownloadTxt() {
    const blob = new Blob([letter], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = letterFileName(form, 'txt');
    link.click();
    URL.revokeObjectURL(url);
  }

  async function handleDownloadPdf() {
    // Loaded on demand so the PDF library stays out of the initial bundle.
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const margin = 56;
    const lines = doc.splitTextToSize(letter, doc.internal.pageSize.getWidth() - margin * 2);
    doc.setFont('times', 'normal');
    doc.setFontSize(12);
    let y = margin;
    for (const line of lines) {
      if (y > doc.internal.pageSize.getHeight() - margin) {
        doc.addPage();
        y = margin;
      }
      doc.text(line, margin, y);
      y += 17;
    }
    doc.save(letterFileName(form, 'pdf'));
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-violet-50 text-slate-900">
      <header className="mx-auto max-w-6xl px-4 pb-2 pt-10 text-center sm:px-6">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">
          Prodesk Sprint 4
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
          AI Cover Letter Generator
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
          Enter your details, the role and the job description, pick a tone — and
          generate a tailored, professional cover letter in seconds.
        </p>
        {!apiProvider && (
          <p className="mx-auto mt-4 max-w-2xl rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-800 sm:text-sm">
            Demo Mode: no AI API key is configured in this deployment, so letters are
            built from a local template. Add <code>VITE_GEMINI_API_KEY</code> or{' '}
            <code>VITE_OPENAI_API_KEY</code> to a local <code>.env</code> file (see{' '}
            <code>.env.example</code>) to generate with a real AI API.
          </p>
        )}
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-2">
        <form
          onSubmit={handleGenerate}
          noValidate
          className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold">Your details</h2>
            <button
              type="button"
              onClick={() => {
                setForm(SAMPLE);
                setErrors({});
              }}
              className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
            >
              Fill sample data
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="name" label="Your name" error={errors.name}>
              <input id="name" className={inputClass} value={form.name} onChange={update('name')} placeholder="e.g. Akshat Soni" autoComplete="name" />
            </Field>
            <Field id="role" label="Role applying for" error={errors.role}>
              <input id="role" className={inputClass} value={form.role} onChange={update('role')} placeholder="e.g. Frontend Developer" />
            </Field>
            <Field id="company" label="Company name" error={errors.company}>
              <input id="company" className={inputClass} value={form.company} onChange={update('company')} placeholder="e.g. Prodesk IT" />
            </Field>
            <Field id="skills" label="Skills" error={errors.skills} hint="Separate skills with commas.">
              <input id="skills" className={inputClass} value={form.skills} onChange={update('skills')} placeholder="React, JavaScript, Tailwind CSS" />
            </Field>
          </div>

          <div className="mt-4 grid gap-4">
            <Field id="experience" label="Experience summary" error={errors.experience}>
              <textarea id="experience" rows={3} className={inputClass} value={form.experience} onChange={update('experience')} placeholder="Your relevant experience, projects and achievements…" />
            </Field>
            <Field id="jobDescription" label="Job description" error={errors.jobDescription}>
              <textarea id="jobDescription" rows={4} className={inputClass} value={form.jobDescription} onChange={update('jobDescription')} placeholder="Paste the job description here…" />
            </Field>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-slate-800">Tone</legend>
              <div className="flex flex-wrap gap-2">
                {TONES.map((tone) => (
                  <button
                    key={tone}
                    type="button"
                    aria-pressed={form.tone === tone}
                    onClick={() => setForm((current) => ({ ...current, tone }))}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      form.tone === tone
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'border border-slate-300 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-700'
                    }`}
                  >
                    {tone}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-slate-800">Template</legend>
              <div className="flex flex-wrap gap-2">
                {TEMPLATES.map((template) => (
                  <button
                    key={template}
                    type="button"
                    aria-pressed={form.template === template}
                    onClick={() => setForm((current) => ({ ...current, template }))}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      form.template === template
                        ? 'bg-violet-600 text-white shadow-sm'
                        : 'border border-slate-300 bg-white text-slate-700 hover:border-violet-300 hover:text-violet-700'
                    }`}
                  >
                    {template}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>

          <button
            type="submit"
            disabled={status === 'loading'}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {status === 'loading' ? (
              <>
                <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                Generating your letter…
              </>
            ) : letter ? (
              'Regenerate cover letter'
            ) : (
              'Generate cover letter'
            )}
          </button>
        </form>

        <section
          aria-live="polite"
          className="flex h-fit flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold">Your cover letter</h2>
            {letter && (
              <span className="text-xs font-medium text-slate-500">
                {words} words · {letter.length} characters
                {provider === 'demo' ? ' · Demo Mode' : provider ? ` · via ${provider === 'gemini' ? 'Gemini' : 'OpenAI'}` : ''}
              </span>
            )}
          </div>

          {status === 'error' && (
            <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {errorMessage}
            </p>
          )}

          {status === 'loading' ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-slate-500">
              <span aria-hidden="true" className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
              <p className="text-sm font-medium">Writing your cover letter…</p>
              <div aria-hidden="true" className="w-full max-w-sm space-y-2">
                <div className="h-3 animate-pulse rounded bg-slate-100" />
                <div className="h-3 w-11/12 animate-pulse rounded bg-slate-100" />
                <div className="h-3 w-4/5 animate-pulse rounded bg-slate-100" />
              </div>
            </div>
          ) : letter ? (
            <>
              <label htmlFor="letter" className="sr-only">
                Generated cover letter (editable)
              </label>
              <textarea
                id="letter"
                value={letter}
                onChange={(event) => setLetter(event.target.value)}
                rows={18}
                className="w-full flex-1 resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-serif text-[15px] leading-7 text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              />
              <p className="mt-2 text-xs text-slate-500">
                The letter is editable — tweak anything before copying or downloading.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={handleCopy} className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-indigo-700">
                  {copied ? 'Copied ✓' : 'Copy to clipboard'}
                </button>
                <button type="button" onClick={handleDownloadTxt} className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700">
                  Download .txt
                </button>
                <button type="button" onClick={handleDownloadPdf} className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700">
                  Download PDF
                </button>
                <button
                  type="button"
                  disabled={status === 'loading'}
                  onClick={() => handleGenerate()}
                  className="rounded-lg border border-violet-300 bg-violet-50 px-4 py-2 text-xs font-bold text-violet-700 transition hover:bg-violet-100 disabled:opacity-60"
                >
                  Regenerate
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 py-16 text-center text-slate-500">
              <p className="text-4xl" aria-hidden="true">✉️</p>
              <p className="max-w-xs text-sm leading-6">
                Fill in your details and press{' '}
                <strong className="text-slate-700">Generate cover letter</strong> — your
                letter will appear here, ready to edit, copy and download.
              </p>
            </div>
          )}

          {history.length > 0 && (
            <div className="mt-6 border-t border-slate-100 pt-4">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-800">Recent letters</h3>
                <button
                  type="button"
                  onClick={() => setHistory([])}
                  className="text-xs font-semibold text-slate-500 underline-offset-2 hover:text-red-600 hover:underline"
                >
                  Clear history
                </button>
              </div>
              <ul className="space-y-2">
                {history.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setLetter(item.letter);
                        setStatus('done');
                      }}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-left text-xs transition hover:border-indigo-300 hover:bg-indigo-50"
                    >
                      <span className="font-semibold text-slate-800">
                        {item.role} at {item.company}
                      </span>{' '}
                      <span className="text-slate-500">
                        · {item.tone} · {item.template} ·{' '}
                        {new Date(item.createdAt).toLocaleString()}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </main>

      <footer className="mx-auto max-w-6xl px-4 pb-10 text-center text-xs text-slate-500 sm:px-6">
        Built by Akshat Soni for Prodesk IT Sprint 4 · React + Tailwind CSS · Gemini /
        OpenAI API via environment variables — keys are never hardcoded.
      </footer>
    </div>
  );
}
