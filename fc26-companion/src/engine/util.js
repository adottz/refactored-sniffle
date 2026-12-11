export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const round = (x, d = 0) => {
  const m = 10 ** d;
  return Math.round(x * m) / m;
};

export function fmtCount(n) {
  if (n == null || Number.isNaN(n)) return '0';
  const a = Math.abs(n);
  if (a >= 1e9) return `${trim(n / 1e9)}B`;
  if (a >= 1e6) return `${trim(n / 1e6)}M`;
  if (a >= 1e4) return `${Math.round(n / 1e3)}K`;
  if (a >= 1e3) return `${trim(n / 1e3)}K`;
  return String(Math.round(n));
}
function trim(x) {
  return x >= 100 ? String(Math.round(x)) : x.toFixed(1).replace(/\.0$/, '');
}

export function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

export function listJoin(items, word = 'and') {
  const a = items.filter(Boolean);
  if (a.length <= 1) return a.join('');
  return `${a.slice(0, -1).join(', ')} ${word} ${a[a.length - 1]}`;
}

export const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

export function parseDate(d) {
  // 'YYYY-MM-DD' -> UTC midnight Date
  const [y, m, day] = String(d).split('-').map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, day || 1));
}
export function isoDate(dt) {
  return dt.toISOString().slice(0, 10);
}
export function addDays(d, n) {
  const dt = parseDate(d);
  dt.setUTCDate(dt.getUTCDate() + n);
  return isoDate(dt);
}
export function daysBetween(a, b) {
  return Math.round((parseDate(b) - parseDate(a)) / 86400000);
}
export function weekday(d) {
  return parseDate(d).getUTCDay(); // 0 Sunday
}
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function fmtDate(d, { weekday: wd = false } = {}) {
  const dt = parseDate(d);
  const s = `${dt.getUTCDate()} ${MONTHS[dt.getUTCMonth()]} ${dt.getUTCFullYear()}`;
  return wd ? `${WEEKDAYS[dt.getUTCDay()]} ${s}` : s;
}

// Age on a date: { years, days }
export function ageOn(birth, on) {
  if (!birth) return null;
  const b = parseDate(birth);
  const o = parseDate(on);
  let years = o.getUTCFullYear() - b.getUTCFullYear();
  const bday = new Date(Date.UTC(o.getUTCFullYear(), b.getUTCMonth(), b.getUTCDate()));
  if (bday > o) years -= 1;
  const last = new Date(Date.UTC(b.getUTCFullYear() + years, b.getUTCMonth(), b.getUTCDate()));
  const days = Math.round((o - last) / 86400000);
  return { years, days };
}
export function ageCompare(a, b) {
  // negative if a is younger than b; b may have days=null (years only)
  if (a.years !== b.years) return a.years - b.years;
  if (b.days == null) return 0;
  return a.days - b.days;
}

// Fill {tokens}; unknown tokens are left visible so tests catch them. For a player who uses
// they/them, verb agreement is corrected after filling ("they plays" -> "they play").
export function fill(template, vars) {
  const out = String(template).replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : m));
  return vars && vars.he === 'they' ? theyAgree(out) : out;
}

const THEY_IRREGULAR = { is: 'are', was: 'were', has: 'have', does: 'do', "doesn't": "don't", "isn't": "aren't", "wasn't": "weren't", "hasn't": "haven't", goes: 'go' };
// Third-person verbs that follow the player's pronoun in the writing.
const THEY_VERBS = new Set(['plays', 'wants', 'waits', 'looks', 'knows', 'needs', 'gets', 'makes', 'takes', 'keeps', 'comes', 'scores',
  'decides', 'receives', 'arrives', 'reads', 'slows', 'picks', 'deserves', 'loves', 'likes', 'seems', 'starts', 'finishes', 'sees',
  'drifts', 'hides', 'moves', 'thinks', 'works', 'joins', 'leaves', 'signs', 'plays', 'turns', 'responds', 'handles', 'copes', 'belongs',
  'stays', 'ends', 'cares', 'says', 'tells', 'feels', 'gives', 'runs', 'shoots', 'passes', 'misses', 'enjoys', 'answers', 'learns', 'grows', 'becomes']);
export function theyAgree(text) {
  // Questions put the verb first: "What is they doing?" -> "What are they doing?"
  const inverted = text.replace(/\b(is|was|has|does|isn't|wasn't|hasn't|doesn't|Is|Was|Has|Does) they\b/g, (m, w) => {
    const fixed = THEY_IRREGULAR[w.toLowerCase()];
    return `${w[0] === w[0].toUpperCase() ? fixed[0].toUpperCase() + fixed.slice(1) : fixed} they`;
  });
  return inverted.replace(/\b([Tt]hey) ([a-z']+)\b/g, (m, t, w) => {
    if (THEY_IRREGULAR[w]) return `${t} ${THEY_IRREGULAR[w]}`;
    if (THEY_VERBS.has(w)) return `${t} ${w.endsWith('sses') || w.endsWith('shes') || w.endsWith('ches') ? w.slice(0, -2) : w.slice(0, -1)}`;
    return m;
  });
}

// After an afternoon game the same line says "today": "is on another level today". Watching the
// game back "tonight" is still later that evening. The evening phrases of posts, interview
// questions and headlines read as daytime too, in each language they are written in ("Noche
// gris" / "A grey night" becomes "Tarde gris" / "A grey afternoon"). Day words also suit an
// evening game, so a game with no kick-off time logged can take them. Program names (Monday
// Night Football), "late-night" and "nightmare" are left alone.
const DAY_SWAPS = [
  [/\b([Nn])ot (his|her|their|your|my) night\b/g, '$1ot $2 day'],
  [/\b([Ww])hat a night\b/g, '$1hat a day'],
  [/\b([Bb])ig night\b/g, '$1ig day'],
  [/\ball night\b/g, 'all game'],
  [/\b([Gg])rey night\b/g, '$1rey afternoon'],
  [/\b([Hh])istoric night\b/g, '$1istoric afternoon'],
  [/\b([Tt]ough|[Qq]uiet|[Qq]uieter|[Ll]ong|[Oo]ff|[Bb]lack|[Bb]itter|[Dd]ifficult) night\b/g, '$1 day'],
  [/\b([Aa]) night like (this|that)\b/g, '$1 day like $2'],
  [/\bnights like this\b/g, 'days like this'],
  [/\bof the night\b/g, 'of the day'],
  [/\bone of those nights\b/g, 'one of those days'],
  [/\bbe (your|his|her|their) night\b/g, 'be $1 day'],
  [/\bthe night meant\b/g, 'the day meant'],
  [/\b([Aa]) night to forget\b/g, '$1 day to forget'],
  [/\bthe kind of night that\b/g, 'the kind of game that'],
  [/'s night against\b/g, "'s game against"],
  [/\bquite a night\b/g, 'quite a day'],
  [/\b([Dd])ifficult evening\b/g, '$1ifficult day'],
  [/\bNoche (gris|histórica)/g, 'Tarde $1'],
  [/\buna noche así/g, 'una tarde así'],
  [/\b([Qq])ué noche\b/g, '$1ué tarde'],
  [/\bGebrauchter Abend\b/g, 'Gebrauchter Tag'],
  // BILD prints its front page in capitals.
  [/\bGEBRAUCHTER ABEND\b/g, 'GEBRAUCHTER TAG'],
  [/\bSoirée compliquée/g, 'Journée compliquée'],
  [/\bSerata (no|da dimenticare)\b/g, 'Giornata $1'],
];
const EVENING_WORD = /night|noche|abend|soirée|serata|evening/i;
export function todayWords(text) {
  return text.replace(/(?<!\bback )\bTonight\b/g, 'Today').replace(/(?<!\bback )\btonight\b/g, 'today');
}
export function dayWords(text) {
  let t = todayWords(text);
  if (EVENING_WORD.test(t)) for (const [re, to] of DAY_SWAPS) t = t.replace(re, to);
  return t;
}

// "a 7.4 rating" but "an 8.4 rating"; "an 18-year-old".
export function aOrAn(numOrWord) {
  const s = String(numOrWord);
  return /^8/.test(s) || /^(11|18)(\D|$)/.test(s) || /^[aeiou]/i.test(s) ? 'an' : 'a';
}

// Pick a line from a bank, avoiding the lines used most recently for that bank.
export function pickLine(rng, bank, used, key, memory = 6) {
  if (!bank || !bank.length) return null;
  const recent = used ? used.get(key) || [] : [];
  const fresh = bank.map((_, i) => i).filter((i) => !recent.includes(i));
  const pool = fresh.length ? fresh : bank.map((_, i) => i);
  const idx = pool[Math.floor(rng.next() * pool.length)];
  if (used) {
    const next = [...recent, idx].slice(-Math.min(memory, Math.max(1, bank.length - 1)));
    used.set(key, next);
  }
  return bank[idx];
}

// pickLine over the entries where ok(entry) holds. The memory keeps positions in the whole bank,
// so lines that fit only some games still rotate with the rest.
export function pickWhere(rng, bank, used, key, ok, memory = 6) {
  if (!bank || !bank.length) return null;
  const allowed = bank.map((_, i) => i).filter((i) => ok(bank[i]));
  if (!allowed.length) return null;
  const recent = used ? used.get(key) || [] : [];
  const fresh = allowed.filter((i) => !recent.includes(i));
  // When every fitting line was used lately, take the one used longest ago, never the last one.
  const idx = fresh.length ? fresh[Math.floor(rng.next() * fresh.length)] : allowed.slice().sort((a, b) => recent.lastIndexOf(a) - recent.lastIndexOf(b))[0];
  if (used) used.set(key, [...recent.filter((i) => i !== idx), idx].slice(-Math.min(memory, Math.max(1, bank.length - 1))));
  return bank[idx];
}

export function slug(s) {
  return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function uid(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function sum(arr, f = (x) => x) {
  return arr.reduce((s, x) => s + (f(x) || 0), 0);
}
export function mean(arr, f = (x) => x) {
  return arr.length ? sum(arr, f) / arr.length : 0;
}

// Studio talk and newspaper prose start every sentence with a capital, whatever a template
// slotted in first ("the Dominican Republic drew..." -> "The Dominican Republic drew...").
// Not used for fan posts, which are often lower-case on purpose.
export function sentenceCase(text) {
  if (typeof text !== 'string') return text;
  return text.replace(/(^|[.!?]["”’)]?\s+)([a-zà-ÿ])/g, (m0, pre, c) => pre + c.toUpperCase());
}
