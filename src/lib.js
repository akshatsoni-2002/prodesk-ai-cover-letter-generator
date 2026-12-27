// Pure helpers + AI API integration for the AI Cover Letter Generator.
//
// API keys come ONLY from environment variables (see .env.example):
//   VITE_GEMINI_API_KEY  — Google Gemini
//   VITE_OPENAI_API_KEY  — OpenAI
// Keys are never hardcoded. With no key configured the app runs in a
// clearly-labelled Demo Mode that builds a template letter locally, so the
// full UI flow can still be demonstrated without exposing a secret in a
// public deployment.

export const TONES = ['Professional', 'Friendly', 'Confident'];
export const TEMPLATES = ['Classic', 'Modern', 'Concise'];

const TONE_GUIDANCE = {
  Professional: 'formal, polished and businesslike',
  Friendly: 'warm, personable and enthusiastic while staying professional',
  Confident: 'bold and assured, emphasising impact and results without arrogance',
};

const TEMPLATE_GUIDANCE = {
  Classic: 'a traditional structure: greeting, introduction, two body paragraphs, closing',
  Modern: 'a modern structure: a strong opening hook, achievement-focused body, forward-looking closing',
  Concise: 'a short structure of at most three compact paragraphs, under 220 words',
};

export function validateForm(form) {
  const errors = {};
  if (!form.name.trim()) errors.name = 'Please enter your full name.';
  if (!form.role.trim()) errors.role = 'Please enter the role you are applying for.';
  if (!form.company.trim()) errors.company = 'Please enter the company name.';
  if (!form.skills.trim()) errors.skills = 'Please list at least one skill.';
  if (!form.experience.trim()) errors.experience = 'Please summarise your experience.';
  if (!form.jobDescription.trim()) errors.jobDescription = 'Please paste the job description.';
  return errors;
}

export function buildPrompt(form) {
  return [
    'Write a cover letter using only the details below. Do not invent',
    'qualifications, employers, dates or achievements that are not stated.',
    '',
    `Candidate name: ${form.name.trim()}`,
    `Role applying for: ${form.role.trim()}`,
    `Company: ${form.company.trim()}`,
    `Skills: ${form.skills.trim()}`,
    `Experience: ${form.experience.trim()}`,
    `Job description: ${form.jobDescription.trim()}`,
    '',
    `Tone: ${form.tone} — ${TONE_GUIDANCE[form.tone] || TONE_GUIDANCE.Professional}.`,
    `Template: ${form.template} — ${TEMPLATE_GUIDANCE[form.template] || TEMPLATE_GUIDANCE.Classic}.`,
    'Address it to the hiring team at the company, connect the candidate\'s',
    'skills and experience to the job description, and sign off with the',
    'candidate\'s name. Return only the letter text, with no preamble,',
    'headings, placeholders or markdown.',
  ].join('\n');
}

export function wordCount(text) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  return text.trim() ? words.length : 0;
}

export function letterFileName(form, extension) {
  const slug = (value) =>
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  const parts = ['cover-letter', slug(form.name), slug(form.company)].filter(Boolean);
  return `${parts.join('-')}.${extension}`;
}

// Local template used only in Demo Mode (no API key configured).
export function buildDemoLetter(form) {
  const opening = {
    Professional: `I am writing to apply for the ${form.role.trim()} position at ${form.company.trim()}.`,
    Friendly: `I was excited to see the ${form.role.trim()} opening at ${form.company.trim()}, and I would love to be considered for it.`,
    Confident: `I am applying for the ${form.role.trim()} role at ${form.company.trim()}, and I am confident I can make an immediate impact.`,
  }[form.tone] || `I am writing to apply for the ${form.role.trim()} position at ${form.company.trim()}.`;

  const paragraphs = [
    'Dear Hiring Team,',
    opening,
    `My background includes ${form.experience.trim()} This has given me hands-on strength in ${form.skills.trim()}, which I would bring directly to this role.`,
  ];
  if (form.template !== 'Concise') {
    paragraphs.push(
      `What draws me to ${form.company.trim()} is the chance to do work that matters alongside a team that values quality. I have reviewed the role carefully, and the responsibilities described match both my experience and the direction I want to grow in.`,
    );
  }
  paragraphs.push(
    `I would welcome the opportunity to discuss how my skills could contribute to ${form.company.trim()}. Thank you for your time and consideration.`,
    `Sincerely,\n${form.name.trim()}`,
  );
  return paragraphs.join('\n\n');
}

export function configuredProvider(env = import.meta.env) {
  if (env.VITE_GEMINI_API_KEY) return 'gemini';
  if (env.VITE_OPENAI_API_KEY) return 'openai';
  return null;
}

async function generateWithGemini(prompt, env, fetchFn) {
  const model = env.VITE_GEMINI_MODEL || 'gemini-2.0-flash';
  const response = await fetchFn(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': env.VITE_GEMINI_API_KEY,
      },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    },
  );
  if (!response.ok) throw new Error(`Gemini API error (HTTP ${response.status}). Check your API key and quota, then try again.`);
  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('').trim();
  if (!text) throw new Error('The Gemini API returned an empty letter. Please try generating again.');
  return text;
}

async function generateWithOpenAI(prompt, env, fetchFn) {
  const response = await fetchFn('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.VITE_OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: env.VITE_OPENAI_MODEL || 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
    }),
  });
  if (!response.ok) throw new Error(`OpenAI API error (HTTP ${response.status}). Check your API key and quota, then try again.`);
  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('The OpenAI API returned an empty letter. Please try generating again.');
  return text;
}

// Returns { letter, provider } where provider is 'gemini' | 'openai' | 'demo'.
export async function generateCoverLetter(form, { env = import.meta.env, fetchFn = fetch } = {}) {
  const provider = configuredProvider(env);
  if (!provider) {
    // Demo Mode: simulate the network pause so the loading state is visible.
    await new Promise((resolve) => setTimeout(resolve, 900));
    return { letter: buildDemoLetter(form), provider: 'demo' };
  }
  const prompt = buildPrompt(form);
  const letter =
    provider === 'gemini'
      ? await generateWithGemini(prompt, env, fetchFn)
      : await generateWithOpenAI(prompt, env, fetchFn);
  return { letter, provider };
}
