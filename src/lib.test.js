import { describe, expect, it, vi } from 'vitest';
import {
  buildDemoLetter,
  buildPrompt,
  configuredProvider,
  generateCoverLetter,
  letterFileName,
  validateForm,
  wordCount,
} from './lib.js';

const form = {
  name: 'Akshat Soni',
  role: 'Frontend Developer',
  company: 'Prodesk IT',
  skills: 'React, JavaScript, Tailwind CSS',
  experience: 'Built and deployed several React projects.',
  jobDescription: 'Build responsive React interfaces and integrate REST APIs.',
  tone: 'Professional',
  template: 'Classic',
};

describe('validateForm', () => {
  it('accepts a complete form', () => {
    expect(validateForm(form)).toEqual({});
  });

  it('flags every empty required field', () => {
    const errors = validateForm({
      name: ' ', role: '', company: '', skills: '', experience: '', jobDescription: '',
    });
    expect(Object.keys(errors).sort()).toEqual(
      ['company', 'experience', 'jobDescription', 'name', 'role', 'skills'],
    );
  });
});

describe('buildPrompt', () => {
  it('includes all candidate details, tone and template', () => {
    const prompt = buildPrompt(form);
    for (const value of ['Akshat Soni', 'Frontend Developer', 'Prodesk IT', 'React', 'Professional', 'Classic']) {
      expect(prompt).toContain(value);
    }
  });
});

describe('buildDemoLetter', () => {
  it('produces a signed letter mentioning role, company and skills', () => {
    const letter = buildDemoLetter(form);
    expect(letter).toContain('Frontend Developer');
    expect(letter).toContain('Prodesk IT');
    expect(letter).toContain('Tailwind CSS');
    expect(letter.trimEnd().endsWith('Akshat Soni')).toBe(true);
  });

  it('changes the opening with the tone and shortens with Concise', () => {
    const friendly = buildDemoLetter({ ...form, tone: 'Friendly' });
    const concise = buildDemoLetter({ ...form, template: 'Concise' });
    expect(friendly).toContain('excited');
    expect(wordCount(concise)).toBeLessThan(wordCount(buildDemoLetter(form)));
  });
});

describe('wordCount and letterFileName', () => {
  it('counts words and handles empty text', () => {
    expect(wordCount('one two  three')).toBe(3);
    expect(wordCount('   ')).toBe(0);
  });

  it('builds a safe download filename', () => {
    expect(letterFileName(form, 'pdf')).toBe('cover-letter-akshat-soni-prodesk-it.pdf');
  });
});

describe('configuredProvider / generateCoverLetter', () => {
  it('detects the provider from env keys only', () => {
    expect(configuredProvider({ VITE_GEMINI_API_KEY: 'x' })).toBe('gemini');
    expect(configuredProvider({ VITE_OPENAI_API_KEY: 'x' })).toBe('openai');
    expect(configuredProvider({})).toBeNull();
  });

  it('falls back to demo mode without a key', async () => {
    const result = await generateCoverLetter(form, { env: {} });
    expect(result.provider).toBe('demo');
    expect(result.letter).toContain('Akshat Soni');
  });

  it('calls the Gemini API with the key in a header, never in the URL', async () => {
    const fetchFn = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: 'Dear Hiring Team…' }] } }],
      }),
    }));
    const result = await generateCoverLetter(form, {
      env: { VITE_GEMINI_API_KEY: 'test-key' },
      fetchFn,
    });
    expect(result).toEqual({ letter: 'Dear Hiring Team…', provider: 'gemini' });
    const [url, options] = fetchFn.mock.calls[0];
    expect(url).not.toContain('test-key');
    expect(options.headers['x-goog-api-key']).toBe('test-key');
  });

  it('throws a friendly error when the API fails', async () => {
    const fetchFn = vi.fn(async () => ({ ok: false, status: 403 }));
    await expect(
      generateCoverLetter(form, { env: { VITE_OPENAI_API_KEY: 'test-key' }, fetchFn }),
    ).rejects.toThrow(/OpenAI API error \(HTTP 403\)/);
  });
});
