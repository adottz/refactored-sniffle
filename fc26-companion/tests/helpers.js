// Shared helpers for the tests: the sample career, variants of it, and walkers over everything
// the engine generates.
import fs from 'node:fs';
import { buildWorld, previewUpcoming } from '../src/engine/world.js';

const FIXTURE = new URL('./fixtures/career-dortmund-madrid.json', import.meta.url);

// A fresh copy of the sample career (Dominican striker, Dortmund then Real Madrid) each time.
export const sample = () => JSON.parse(fs.readFileSync(FIXTURE, 'utf8'));

export function variant(change) {
  const s = sample();
  change(s);
  return s;
}

export const world = (state) => buildWorld(state);
export const preview = (w) => previewUpcoming(w);

// Every generated item in a world, with its kind and the bundle (match or event) it belongs to.
export function* items(w) {
  for (const b of w.bundles) {
    for (const x of b.episodes) yield { kind: 'episode', item: x, bundle: b };
    for (const x of b.articles) yield { kind: 'article', item: x, bundle: b };
    for (const x of b.social) yield { kind: 'post', item: x, bundle: b };
    for (const x of b.interviews) yield { kind: 'interview', item: x, bundle: b };
  }
}

// Every string in a value, with its path; the echoed career state is skipped.
export function strings(value, path = '', out = []) {
  if (typeof value === 'string') out.push({ path, text: value });
  else if (Array.isArray(value)) value.forEach((v, i) => strings(v, `${path}[${i}]`, out));
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) if (k !== 'state') strings(v, path ? `${path}.${k}` : k, out);
  }
  return out;
}

// All the text a reader can see for one bundle.
export const bundleText = (b) => strings({ episodes: b.episodes, articles: b.articles, social: b.social, interviews: b.interviews, commentary: b.commentary, timeline: b.timeline }, b.id);

// Answer every interview in a world with the option chosen by pick(question) (an option id).
export function answerAll(state, pick) {
  const w0 = buildWorld(state);
  const choices = {};
  for (const b of w0.bundles) {
    for (const iv of b.interviews) {
      const answers = {};
      for (const q of iv.questions) {
        const id = pick(q, iv);
        if (id) answers[q.id] = id;
      }
      choices[iv.id] = { answers };
    }
  }
  return { ...state, choices };
}

export const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
