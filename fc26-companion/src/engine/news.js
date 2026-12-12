// Simulated press: match reports, front-page headlines in each country's language (with an
// English translation), ratings in the formats verified for kicker and La Gazzetta dello
// Sport, columns, and transfer reports. Real journalists only ever report what the owner
// logged; rumours come only from fictional accounts (social.js).
import { SIM, SIM_ARTICLE_NOTE } from './labels.js';
import { canAppear, outlet, person, REG, findClubByName } from './registry.js';
import { result, compInfo, roleGroup, isCleanSheet, winnerGoal, wentToExtraTime } from './career.js';
import { fill, pickLine, ordinal, clamp, listJoin, cap, sentenceCase, aOrAn } from './util.js';
import { typePhrase, minuteText, minutePhase, numWord } from './phrases.js';
import { stageOf } from './fame.js';
import { statFacts, teamLine } from './stats.js';

// ---------- headline banks: [original, English translation] ----------
const HL = {
  es: {
    youngest: [['{surname} hace historia', '{surname} makes history']],
    hatTrick: [['Triplete de {surname}', '{surname} hat-trick'], ['{surname} firma un triplete', '{surname} signs off a hat-trick']],
    brace: [['Doblete de {surname}', '{surname} brace'], ['{surname} marca dos', '{surname} scores two']],
    winner: [['{surname} decide', '{surname} settles it'], ['Gol de {surname} y tres puntos', 'A {surname} goal and three points']],
    goal: [['Gol de {surname}', '{surname} scores'], ['{surname} ve puerta', '{surname} finds the net']],
    assist: [['Asistencia de {surname}', '{surname} assist'], ['{surname} pone el pase', '{surname} provides the pass']],
    assists: [['{surname} reparte {nLocal} asistencias', '{surname} hands out {nEn} assists'], ['{surname}, {nLocal} pases de gol', '{surname}: {nEn} assists']],
    motm: [['{surname}, la figura', '{surname}, the star of the match'], ['{surname} brilla', '{surname} shines']],
    poor: [['Noche gris de {surname}', 'A grey night for {surname}'], ['Partido para olvidar de {surname}', 'A game to forget for {surname}']],
    lossScored: [['El gol de {surname} no basta', '{surname}\'s goal is not enough']],
    red: [['Roja a {surname}', 'Red card for {surname}']],
    debut: [['Debut de {surname}', '{surname} makes debut']],
    derbyGoal: [['{surname} marca en {derbyLocal}', '{surname} scores in {derby}'], ['Gol de {surname} en {derbyLocal}', '{surname} goal in {derby}']],
  },
  de: {
    youngest: [['{surname} schreibt Geschichte', '{surname} makes history']],
    hatTrick: [['Dreierpack von {surname}', '{surname} hat-trick']],
    brace: [['Doppelpack von {surname}', '{surname} brace']],
    winner: [['{surname} schießt {club} zum Sieg', '{surname} fires {club} to victory']],
    goal: [['{surname} trifft', '{surname} scores']],
    assist: [['{surname} bereitet vor', '{surname} sets it up']],
    assists: [['{surname} legt {nLocal} Tore auf', '{surname} sets up {nEn} goals']],
    motm: [['{surname} glänzt', '{surname} shines']],
    poor: [['Gebrauchter Abend für {surname}', 'An off night for {surname}']],
    lossScored: [['{surname} trifft, {club} verliert', '{surname} scores, {club} lose']],
    red: [['Rot für {surname}', 'Red for {surname}']],
    debut: [['Debüt für {surname}', 'Debut for {surname}']],
    derbyGoal: [['{surname} trifft im {derbyLocal}', '{surname} scores in {derby}']],
  },
  fr: {
    youngest: [['{surname} entre dans l\'histoire', '{surname} enters history']],
    hatTrick: [['Triplé de {surname}', '{surname} hat-trick']],
    brace: [['Doublé de {surname}', '{surname} brace']],
    winner: [['{surname} offre la victoire', '{surname} delivers the win']],
    goal: [['{surname} marque', '{surname} scores']],
    assist: [['Passe décisive de {surname}', '{surname} assist']],
    assists: [['{surname}, {nLocal} passes décisives', '{surname}: {nEn} assists']],
    motm: [['{surname} rayonne', '{surname} shines']],
    poor: [['Soirée compliquée pour {surname}', 'A difficult evening for {surname}']],
    lossScored: [['Le but de {surname} ne suffit pas', '{surname}\'s goal is not enough']],
    red: [['Carton rouge pour {surname}', 'Red card for {surname}']],
    debut: [['Premiers pas pour {surname}', 'First steps for {surname}']],
    derbyGoal: [['{surname} marque dans {derbyLocal}', '{surname} scores in {derby}']],
  },
  it: {
    youngest: [['{surname} nella storia', '{surname} in the history books']],
    hatTrick: [['Tripletta di {surname}', '{surname} hat-trick']],
    brace: [['Doppietta di {surname}', '{surname} brace']],
    winner: [['{surname} decide la partita', '{surname} decides the game']],
    goal: [['Gol di {surname}', 'Goal for {surname}']],
    assist: [['Assist di {surname}', '{surname} assist']],
    assists: [['{surname}, {nLocal} assist', '{surname}: {nEn} assists']],
    motm: [['{surname} incanta', '{surname} dazzles']],
    poor: [['Serata no per {surname}', 'An off night for {surname}']],
    lossScored: [['Non basta il gol di {surname}', '{surname}\'s goal is not enough']],
    red: [['Rosso per {surname}', 'Red for {surname}']],
    debut: [['Esordio per {surname}', 'Debut for {surname}']],
    derbyGoal: [['{surname} segna nel {derbyLocal}', '{surname} scores in {derby}']],
  },
};

const HL_EN = {
  youngest: ['{surname} becomes youngest Champions League hat-trick scorer', 'Record-breaker {surname} hits hat-trick'],
  hatTrick: ['{surname} hat-trick sends {club} past {opp}', '{surname} hits hat-trick against {opp}'],
  brace: ['{surname} double gives {club} win over {opp}', '{surname} scores twice as {club} beat {opp}'],
  braceDraw: ['{surname} scores twice but {club} held by {opp}'],
  winner: ['{surname} winner lifts {club}', '{surname} strikes to settle it against {opp}'],
  lateWinner: ['{surname} strikes late to beat {opp}'],
  goalWin: ['{surname} on target as {club} beat {opp}'],
  goalDraw: ['{surname} scores in {club} draw with {opp}'],
  lossScored: ['{surname} goal not enough as {club} lose to {opp}'],
  assist: ['{surname} creates as {club} beat {opp}', '{surname} sets up {club} win over {opp}'],
  cleanSheet: ['{club} keep {opp} out with {surname} outstanding'],
  poorLoss: ['{club} beaten by {opp} as {surname} struggles'],
  red: ['{surname} sent off as {club} {resultVerb} {opp}'],
  neutral: ['{club} {score} {opp}'],
};

// {elClub}: the club with its Spanish article ("el Dortmund", "la Juventus").
const DR_HL = {
  callup: [['La selección dominicana convoca a {name}', 'Dominican Republic call up {name}'], ['{name}, en la lista de la selección dominicana', '{name} named in the Dominican Republic squad']],
  goalUcl: [['{Art} {name} marca en la Champions League', 'Dominican {name} scores in the Champions League'], ['Gol de {name} en la Champions con {elClub}', '{name} scores in the Champions League for {club}']],
  hatTrick: [['¡Triplete! {Art} {name} brilla en Europa', 'Hat-trick! Dominican {name} shines in Europe'], ['Noche histórica: triplete de {name} con {elClub}', 'A historic night: {name} hat-trick for {club}']],
  firstGoal: [['Primer gol de {name} con {elClub}', '{name}\'s first goal for {club}'], ['{Art} {name} estrena su cuenta goleadora con {elClub}', 'Dominican {name} opens {his} account for {club}']],
  derbyGoal: [['¡Gol de {name} en {derbyLocal}!', 'Goal for {name} in {derby}!'], ['{Art} {name} marca en {derbyLocal}', 'Dominican {name} scores in {derby}']],
  goal: [['Gol de {name} con {elClub}', '{name} scores for {club}'], ['{Art} {name} marca con {elClub}', 'Dominican {name} scores for {club}']],
  goalAgain: [['{Art} {name} vuelve a marcar con {elClub}', 'Dominican {name} scores again for {club}'], ['Otro gol de {name} con {elClub}', 'Another goal for {name} with {club}']],
  debut: [['{name}, {art} que debuta con {elClub}', '{name}, the Dominican making a debut for {club}'], ['Debut de {name} con {elClub}', '{name} makes debut for {club}']],
  assist: [['Asistencia de {name} con {elClub}', '{name} assist for {club}'], ['{name} da una asistencia con {elClub}', '{name} provides an assist for {club}']],
  assists: [['{name} reparte {nLocal} asistencias con {elClub}', '{name} hands out {nEn} assists for {club}'], ['{Art} {name}, {nLocal} asistencias con {elClub}', 'Dominican {name}: {nEn} assists for {club}']],
  motm: [['{name}, figura del partido', '{name}, star of the match'], ['{name} brilla con {elClub}', '{name} shines for {club}']],
  general: [['{name} suma minutos con {elClub}', '{name} adds minutes for {club}'], ['{Art} {name} juega con {elClub}', 'Dominican {name} plays for {club}']],
  intlGoal: [['¡Gol de {name} con la selección!', 'Goal for {name} with the national team!'], ['{name} marca con la selección dominicana', '{name} scores for the Dominican Republic']],
  intlHatTrick: [['¡Triplete de {name} con la selección!', 'Hat-trick for {name} with the national team!']],
  intlAssist: [['Asistencia de {name} con la selección', '{name} assist for the national team']],
  intlAssists: [['{name} reparte {nLocal} asistencias con la selección', '{name} hands out {nEn} assists for the national team']],
  intlGeneral: [['{name} juega con la selección dominicana', '{name} plays for the Dominican Republic']],
};
// Feminine club names in Spanish; every other club takes "el".
const ES_FEMININE = new Set(['juventus', 'roma', 'lazio', 'fiorentina', 'real-sociedad']);
export const esClub = (club) => `${ES_FEMININE.has(club.id) ? 'la' : 'el'} ${club.short}`;
// "del Real Madrid", "de la Real Sociedad".
export const esDe = (club) => (ES_FEMININE.has(club.id) ? `de la ${club.short}` : `del ${club.short}`);
// "al Real Madrid", "a la Real Sociedad".
const esA = (club) => (ES_FEMININE.has(club.id) ? `a la ${club.short}` : `al ${club.short}`);

// The beaten club's own press, on a European night the player decided. Written from that club's side, so the
// headline leads with the club; no club name takes an article except in Spanish, where {elOpp}/{delOpp}/{alOpp} do.
const OPP_HL = {
  it: {
    hatTrick: [['{opp}, notte da incubo: tripletta di {surname}', '{opp}: a nightmare night, {surname} hat-trick']],
    brace: [['{opp}, la doppietta di {surname} fa male', '{opp}: the {surname} brace hurts']],
    winner: [['{opp}, decide {surname}', '{opp}: {surname} settles it']],
  },
  fr: {
    hatTrick: [['{opp} : la soirée cauchemar, triplé de {surname}', '{opp}: a nightmare evening, {surname} hat-trick']],
    brace: [['{opp} : le doublé de {surname} fait mal', '{opp}: the {surname} brace hurts']],
    winner: [['{opp} : {surname} fait la différence', '{opp}: {surname} makes the difference']],
  },
  es: {
    hatTrick: [['Noche negra: triplete de {surname} ante {elOpp}', 'A black night: {surname} hat-trick against {opp}']],
    brace: [['Doblete de {surname} y derrota {delOpp}', '{surname} brace and defeat for {opp}']],
    winner: [['{surname} tumba {alOpp}', '{surname} topples {opp}']],
  },
  de: {
    hatTrick: [['Dreierpack von {surname}: {opp} geht unter', '{surname} hat-trick: {opp} go under']],
    brace: [['Doppelpack von {surname}: bittere Nacht für {opp}', '{surname} brace: a bitter night for {opp}']],
    winner: [['{surname} schockt {opp}', '{surname} stuns {opp}']],
  },
  en: {
    hatTrick: [['{opp} beaten as {surname} hits hat-trick for {club}']],
    brace: [['{surname} double sinks {opp}']],
    winner: [['{surname} strikes to beat {opp}']],
  },
};
// Which of the beaten club's outlets (from the registry) would lead on it, in order of preference.
const OPP_PRESS = ['gazzetta', 'lequipe', 'marca', 'mundo-deportivo', 'bild', 'kicker', 'bbc-sport'];
// Rivalry names in each paper's language (only the ones in the derby list).
const DERBY_LOCAL = {
  es: { 'El Clásico': 'el Clásico', 'the Madrid derby': 'el derbi madrileño', 'the Seville derby': 'el derbi sevillano', 'the Basque derby': 'el derbi vasco', 'the Barcelona derby': 'el derbi barcelonés', 'the Galician derby': 'el derbi gallego' },
  de: { 'Der Klassiker': 'Klassiker', 'the Revierderby': 'Revierderby', 'the Rhine derby': 'Rheinderby', 'the Nordderby': 'Nordderby' },
  it: { 'the Milan derby': 'derby di Milano', "the Derby d'Italia": "Derby d'Italia", 'the Rome derby': 'derby della Capitale', 'the Turin derby': 'derby della Mole' },
  fr: { 'Le Classique': 'le Classique', 'the Derby du Nord': 'le derby du Nord', 'the Olympico': "l'Olympico", "the Côte d'Azur derby": "le derby de la Côte d'Azur", 'the Paris derby': 'le derby parisien', 'the Breton derby': 'le derby breton' },
};

// The headline a paper would run, from what was logged; null when there is no story.
function headlineKey(m, stories, lang = null) {
  const g = m.goals.length;
  const res = result(m);
  const derby = stories.find((s) => s.type === 'derby');
  if (stories.some((s) => s.type === 'record-age' && s.facts.youngest)) return 'youngest';
  if (m.red) return 'red';
  if (g >= 3) return 'hatTrick';
  if (g === 2) return res === 'L' ? 'lossScored' : 'brace';
  if (g === 1) {
    if (res === 'L') return 'lossScored';
    if (winnerGoal(m)) return 'winner';
    if (derby && lang && DERBY_LOCAL[lang]?.[derby.facts.name]) return 'derbyGoal';
    return 'goal';
  }
  if (m.assists.length) return m.assists.length >= 2 ? 'assists' : 'assist';
  if (m.motm) return 'motm';
  // A poor game makes the headline only when the team did not win.
  if ((m.rating ?? 6.5) < 6.3 && res !== 'W') return 'poor';
  return null;
}

// Counts in words for headlines ("reparte dos asistencias", "legt zwei Tore auf").
const NUM_LOCAL = {
  es: ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis'],
  de: ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs'],
  fr: ['zéro', 'une', 'deux', 'trois', 'quatre', 'cinq', 'six'],
  it: ['zero', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei'],
};
function localVars(v, stories, lang) {
  const derby = stories.find((s) => s.type === 'derby');
  const n = Number(v.assists) || 0;
  const counts = { nLocal: NUM_LOCAL[lang]?.[n] ?? String(n), nEn: numWord(n) };
  return derby ? { ...v, ...counts, derby: derby.facts.name, derbyLocal: DERBY_LOCAL[lang]?.[derby.facts.name] || derby.facts.name } : { ...v, ...counts };
}

function enHeadline(m, stories, v, rng) {
  const g = m.goals.length;
  const res = result(m);
  const win = winnerGoal(m);
  let key = 'neutral';
  if (stories.some((s) => s.type === 'record-age' && s.facts.youngest)) key = 'youngest';
  else if (m.red) key = 'red';
  else if (g >= 3) key = 'hatTrick';
  else if (g === 2) key = res === 'W' ? 'brace' : res === 'D' ? 'braceDraw' : 'lossScored';
  else if (g === 1) key = res === 'L' ? 'lossScored' : res === 'D' ? 'goalDraw' : win ? (win.min >= 80 ? 'lateWinner' : 'winner') : 'goalWin';
  else if (m.assists.length && res === 'W') key = 'assist';
  else if (isCleanSheet(m) && ['gk', 'def'].includes(roleGroup(m.position)) && res !== 'L') key = 'cleanSheet';
  // "struggles" is a verdict on a real game, not on a few minutes off the bench.
  else if (res === 'L' && (m.rating ?? 6.5) < 6.2 && (m.started || (m.minutes || 0) >= 30)) key = 'poorLoss';
  const resultVerb = res === 'W' ? 'beat' : res === 'D' ? 'draw with' : 'lose to';
  return fill(rng.pick(HL_EN[key]), { ...v, resultVerb });
}

function article(base) {
  return { labels: [SIM], note: SIM_ARTICLE_NOTE, ...base, body: (base.body || []).map(sentenceCase) };
}

// Everything the player said after the game, in the order reporters would use it: pitch-side
// and flash interviews first, then the mixed zone. A walk-through is news too.
function quotePool(interviews) {
  const pool = [];
  for (const kind of ['superflash', 'flash', 'mixed', 'radio']) {
    for (const iv of interviews.filter((i) => i.kind === kind)) {
      // A live walk-out is the tabloid's story (engine/fallout.js); the mixed zone walk-through is news here.
      if (iv.status === 'walked' && !iv.live) pool.push({ walked: true, iv });
      // Each answer keeps its question, so a short answer can be quoted with what was asked.
      const asked = (iv.picked || []).filter((p) => !p.gate);
      if (asked.length) for (const p of asked) pool.push({ q: p.a, ask: p.q, iv });
      else for (const q of iv.quotes || []) pool.push({ q, iv });
    }
  }
  return pool;
}

// The question, as a paper reports it ("Asked what went wrong, ..."), for answers that need it.
const ASKED = {
  'What does a night like this mean to you?': 'what the night meant to {him}',
  'Talk us through the goals.': 'about {his} goals',
  'Talk us through the goal.': 'about {his} goal',
  'You took the penalty. What goes through your mind?': 'what goes through {his} mind over a penalty',
  'When did you feel it was going to be your night?': 'when {he} felt it was going to be {his} night',
  'How much of tonight comes from the work nobody sees?': 'how much of the performance came from the work nobody sees',
  'Talk us through the big save.': 'about the big save',
  'What does a clean sheet on a night like this mean to you?': 'what the clean sheet meant to {him}',
  'What will you do with the match ball?': 'what {he} would do with the match ball',
  'You were involved in almost everything tonight. Where does that come from?': 'where all that involvement came from',
  'A good result. How did you feel out there?': 'how {he} felt out there',
  'A tough night. What went wrong?': 'what went wrong',
  'You scored, but it was not enough. How do you feel?': 'how it felt to score in a defeat',
  'Do you see that as a point gained or two dropped?': 'whether it was a point gained or two dropped',
  'It is level. How do you see the tie now?': 'how {he} saw the tie now',
  'A draw tonight. What did you take from the game?': 'what {he} took from the draw',
  'Some of the pundits have questioned whether you are ready for this level. What do you say to that?': 'about the pundits who question whether {he} {is} ready for this level',
  'There is a lot of attention on you right now. How do you handle it?': 'how {he} handles the attention',
  'Your age has come up a lot tonight. Do records matter to you?': 'whether records matter to {him}',
  'There has been a lot of talk about your future. Are you staying?': 'about {his} future',
  'People back home are following every game. What does that mean to you?': 'about the support from home',
  'It was a quieter night for you. How do you assess your own game?': 'how {he} rated {his} own game',
  'How are you settling in at your new club?': 'how {he} {is} settling in',
  'What did the coach tell you before the game?': 'what the coach had said before the game',
  'What is next for you and the team?': 'what comes next',
  'How is your relationship with the fans here?': 'about {his} relationship with the fans',
};
// The n-th quote of the day: attributions vary so two papers do not read alike. A broadcaster
// with no verified name is described, not named.
function quoteText(entry, v, n = 0) {
  if (!entry) return null;
  if (entry.walked) return `${v.surname} walked through the mixed zone without stopping.`;
  // A short answer ("Two dropped.", "From the warm-up.") is quoted with the question.
  // So is one that leans on the question ("They are demanding", "It means a lot", "All of it").
  const firstWords = entry.q.split(/[.!?]/)[0].trim().split(/\s+/).length;
  const leans = /^(They|It|That|This|Nothing|All of it|A lot|Yes|No|Both|Mixed)\b/.test(entry.q);
  const ask = entry.ask && ASKED[entry.ask];
  if (ask && (firstWords < 6 || leans)) return `Asked ${fill(ask, v)}, ${v.surname} said: “${entry.q}”`;
  const name = entry.iv.outletName || '';
  const named = name && !/^the (live )?broadcaster$/i.test(name);
  const where = entry.iv.kind === 'mixed'
    ? ['told reporters afterwards', 'said in the mixed zone', 'said afterwards'][n % 3]
    : named ? `told ${name}` : ['told the broadcaster after the final whistle', `said in ${v.his} post-match television interview`][n % 2];
  // House style: a closing full stop inside the quote becomes a comma before the attribution.
  const q = entry.q.replace(/\.$/, ',');
  return `“${q}” ${v.surname} ${where}.`;
}

function goalsParagraph(m, v) {
  if (!m.goals.length) return null;
  const sorted = m.goals.slice().sort((a, b) => (a.min ?? 999) - (b.min ?? 999));
  // Match-report style: "a header on 32 minutes", "a stoppage-time tap-in", "a volley just
  // before half-time", "an extra-time penalty".
  const et = wentToExtraTime(m);
  const kind = (g) => {
    const t = typePhrase(g.type);
    const noun = t.replace(/^an? /, '');
    switch (minutePhase(g, et)) {
      case null: return t;
      case 'first': return `${t} inside the first minute`;
      case 'ht-stoppage': return `${t} just before half-time`;
      case 'stoppage': return `a stoppage-time ${noun}`;
      case 'extra': return `an extra-time ${noun}`;
      default: return `${t} on ${g.min} minutes`;
    }
  };
  const one = (g) => `${kind(g)}${g.assist ? `, set up by ${g.assist}` : ''}`;
  if (sorted.length === 1) return `${v.His} goal was ${one(sorted[0])}.`;
  const ords = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
  const items = sorted.map((g, i) => (i === 0 ? `${v.His} first was ${one(g)}` : `the ${ords[i] || ordinal(i + 1)} ${one(g)}`));
  // Commas inside an item ("set up by ...") call for semicolons between items.
  const inner = items.some((t) => t.includes(','));
  if (items.length === 2) return inner ? `${items[0]}. ${cap(items[1].replace(/^the (\w+) /, 'the $1 was '))}.` : `${items[0]}, and ${items[1]}.`;
  const sep = inner ? '; ' : ', ';
  return `${items.slice(0, -1).join(sep)}${sep}and ${items.at(-1)}.`;
}

function storyParagraph(stories, v, m) {
  const s = stories[0];
  if (!s) return null;
  // Only a statement game in a result that was not a defeat "changes how a player is talked about".
  const statement = (m.goals.length >= 2 || m.goals.length + m.assists.length >= 2 || m.motm || (m.rating ?? 0) >= 7.8) && result(m) !== 'L';
  switch (s.type) {
    case 'record-age': return v.recordLine;
    case 'first-goal': return `It was ${v.surname}'s first senior goal for the club.`;
    case 'first-ucl-goal': return `It was ${v.his} first goal in the Champions League.`;
    case 'drought': return `It extends ${v.his} run without a goal to ${s.facts.matches} games.`;
    case 'hot-streak': return `${v.surname} has now been involved in a goal in ${s.facts.matches} games in a row.`;
    case 'new-club': return `It was only ${v.his} ${ordinal(s.facts.games)} game since joining ${v.club}.`;
    case 'transfer-saga': return `It came amid reports that ${v.transferLine}.`;
    case 'big-game':
      if (statement) return `Against one of the strongest sides ${v.club} will face, it was the kind of performance that changes how a player is talked about.`;
      return result(m) === 'L'
        ? `It came against one of the strongest sides ${v.club} will face, though it ended in defeat.`
        : `It came against one of the strongest sides ${v.club} will face.`;
    case 'breakout': return `At ${v.ageYears}, ${v.surname} has become one of the stories of the season.`;
    case 'derby': return `In ${s.facts.name}, of all games.`;
    default: return null;
  }
}

function reportBody(m, v, stories, quote) {
  const res = result(m);
  const lede = m.goals.length || m.assists.length || m.motm
    ? `${v.name} ${m.goals.length ? 'scored ' + v.goalsWord : 'produced ' + v.perfLine} as ${v.club} ${v.resultVs} ${v.opp} in ${v.comp}.`
    : res === 'L'
      ? `${v.club} ${v.resultVs} ${v.opp} in ${v.comp}; ${v.surname} ${m.started ? 'played' : 'came off the bench and played'} ${v.minutes} minutes.`
      : `${v.club} ${v.resultVs} ${v.opp} in ${v.comp}, with ${v.surname} ${m.started ? 'playing' : 'coming off the bench to play'} ${v.minutes} minutes.`;
  // The numbers from the game's own screens, when they were logged and stand out.
  const team = teamLine(m, v.club, v.opp);
  const nums = statFacts(m, v, 2).join(' ');
  return [lede, team, goalsParagraph(m, v), nums, storyParagraph(stories, v, m), quote].filter(Boolean);
}

// ---------- ratings ----------
export function kickerGrade(r) {
  const steps = [[9.3, 1.0], [8.8, 1.5], [8.3, 2.0], [7.8, 2.5], [7.3, 3.0], [6.8, 3.5], [6.3, 4.0], [5.8, 4.5], [5.3, 5.0], [4.8, 5.5]];
  for (const [min, g] of steps) if (r >= min) return g;
  return 6.0;
}
export function gazzettaVote(r) {
  return clamp(Math.round((6 + (r - 6) * 0.55) * 2) / 2, 4, 9);
}
const GAZ_LINES = [
  [8, 'Imprendibile.', 'Unstoppable.'],
  [7, 'Sempre nel vivo del gioco.', 'Always in the thick of it.'],
  [6.5, 'Si accende a tratti, e quando si accende fa male.', 'Lights up in spells, and when it does it hurts.'],
  [6, 'Fa il suo, senza acuti.', 'Does the job, no more.'],
  [5.5, 'Poco incisivo.', 'Not incisive enough.'],
  [0, 'Serata da dimenticare.', 'A night to forget.'],
];
const KICKER_LINES = [
  [2.0, 'Überragend, an fast allen Toren beteiligt.', 'Outstanding, involved in almost everything.'],
  [3.0, 'Gute Leistung mit wichtigen Szenen.', 'A good performance with important moments.'],
  [4.0, 'Durchschnittlich, kaum Akzente.', 'Average, few telling contributions.'],
  [6.1, 'Schwach, fand nicht ins Spiel.', 'Poor, never got into the game.'],
];
const NEUTRAL_LINES = [
  [8.5, 'Decisive and unplayable for long spells.'],
  [7.5, 'Influential, a real threat throughout.'],
  [6.8, 'Solid. Did the job.'],
  [6.0, 'Quiet. Drifted in and out.'],
  [0, 'Struggled from start to finish.'],
];

function ratingCard(scale, m, v) {
  const r = m.rating ?? (6.4 + 0.8 * m.goals.length + 0.4 * m.assists.length);
  if (scale === 'kicker') {
    const g = kickerGrade(r);
    const line = KICKER_LINES.find(([max]) => g <= max);
    return { scale: 'kicker', value: g.toFixed(1), display: `Note ${g.toFixed(1).replace('.', ',')}`, text: line[1], textEn: line[2], explain: 'German school grades: 1 is the best, 6 the worst.' };
  }
  if (scale === 'gazzetta') {
    const vote = gazzettaVote(r);
    const line = GAZ_LINES.find(([min]) => vote >= min);
    return { scale: 'gazzetta', value: vote, display: `${String(vote).replace('.', ',')}`, text: `${v.surname} ${vote}. ${line[1]}`, textEn: line[2], explain: 'Pagelle: marks out of 10 in half steps; 6 is a pass.' };
  }
  // The rating you logged, unchanged: this card is a summary, not an outlet's mark.
  const val = Math.round(clamp(r, 1, 10) * 10) / 10;
  const line = NEUTRAL_LINES.find(([min]) => r >= min);
  return { scale: 'neutral', value: val, display: `${val.toFixed(1)}/10`, text: line[1], explain: 'Neutral out-of-10 card. The real rating scales of the outlets for this league were not verified, so no outlet is named.' };
}

// ---------- match articles ----------
export function matchArticles(ctx) {
  const { state, m, eco, vars: v, stories, rng, interviews, club, fsAfter, recentColumns } = ctx;
  const out = [];
  if (!m.played) return out;
  const ci = compInfo(m);
  const stage = stageOf(fsAfter.fame).id;
  const lg = eco.league;
  const intl = ci.isIntl;
  const notable = m.goals.length > 0 || m.assists.length > 0 || m.motm || (m.rating ?? 6.6) >= 7.8 || (m.rating ?? 6.6) <= 6 || m.red || stories.some((s) => s.intensity >= 0.8)
    || (!intl && club.tier === 'giant' && stage >= 3) || (ci.isUCL && stage >= 3);
  // Front-page openings are worded differently paper by paper.
  let fronts = 0;
  const opening = () => frontStandfirst(m, v, fronts++);
  // Each paper quotes the next thing the player said; once every answer has been used, the later
  // papers run without a quote rather than repeat one.
  const pool = quotePool(interviews);
  let qi = 0;
  const nextQuote = () => {
    if (qi >= pool.length) return null;
    const i = qi++;
    return quoteText(pool[i], v, i);
  };
  const has = (o) => eco.outlets.includes(o);
  const regClub = REG.clubs.get(club.id);
  // A debut headline only makes sense for a player who starts the career young.
  const firstApp = ctx.appsBefore === 0 && ['academy', 'young'].includes(state.player.startStatus);
  let n = 0;

  // English-language reports for English clubs and international stars
  if (!intl && lg.id === 'pl' && (notable || stage >= 2) && has('bbc-sport')) {
    let byline = null;
    if (regClub?.reporters.includes('simon-stone') && canAppear('simon-stone', 'byline')) byline = 'simon-stone';
    else if ((ci.isUCL || stage >= 4 || stories.some((s) => s.type === 'derby')) && canAppear('phil-mcnulty', 'byline')) byline = 'phil-mcnulty';
    out.push(article({
      id: `${ctx.bundleId}:bbc`, kind: 'report', outlet: 'bbc-sport', outletName: 'BBC Sport', lang: 'en', byline,
      bylineLabel: byline ? null : 'BBC Sport',
      headline: enHeadline(m, stories, v, rng), body: reportBody(m, v, stories, nextQuote()), phase: 'after', at: 60, rel: 'ft',
    }));
    n++;
  }
  // A player-focused analysis piece needs a reason (a standout game or a real story) and runs at
  // most every few weeks, the way a beat writer would pick their moments.
  const athStory = analysisStory(m, stories);
  if (!intl && regClub && notable && stage >= 2 && (standoutGame(m) || athStory) && !recentColumns.has('the-athletic')) {
    const ath = regClub.reporters.find((p) => person(p)?.roles.some((r) => r.org === 'the-athletic') && canAppear(p, 'byline'));
    if (ath && has('the-athletic')) {
      out.push(article({
        id: `${ctx.bundleId}:athletic`, kind: 'analysis', outlet: 'the-athletic', outletName: 'The Athletic', lang: 'en', byline: ath,
        headline: fill(rng.pick(analysisHeadlines(m, v, athStory)), v),
        body: analysisBody(m, v, stories, ctx),
        phase: 'next', at: 720, rel: 'ft',
      }));
      recentColumns.add('the-athletic');
      n++;
    }
  }

  // Spanish front pages
  if ((!intl && lg.id === 'laliga') || (eco.nation.id === 'ES' && (intl || stage >= 3))) {
    const papers = club.id === 'barcelona' ? ['mundo-deportivo', 'sport-es'] : ['marca', 'as'];
    const key = headlineKey(m, stories, 'es') || (firstApp ? 'debut' : null);
    if (key && (notable || firstApp) && (stage >= 2 || club.tier === 'giant')) {
      const lv = localVars(v, stories, 'es');
      const heads = rng.sample(HL.es[key], 2);
      papers.filter(has).slice(0, stage >= 3 ? 2 : 1).forEach((p, i) => {
        if (!heads[i]) return; // two papers never share a headline
        const [h, en] = heads[i];
        out.push(article({
          id: `${ctx.bundleId}:${p}`, kind: 'frontpage', outlet: p, outletName: outlet(p).name, lang: 'es', byline: null,
          headline: fill(h, lv), headlineEn: fill(en, lv), body: [opening(), nextQuote()].filter(Boolean), phase: 'next', at: 600, rel: 'ft',
        }));
        n++;
      });
    }
  }
  if (!intl && lg.id === 'laliga' && stage >= 3 && notable && canAppear('sid-lowe', 'byline') && rng.chance(0.35) && !recentColumns.has('sid-lowe')) {
    out.push(article({
      id: `${ctx.bundleId}:lowe`, kind: 'feature', outlet: 'the-guardian', outletName: 'The Guardian', lang: 'en', byline: 'sid-lowe',
      headline: fill('{surname}, {ageYears}, from {nationThe}: how a newcomer became a talking point in Spain', v),
      body: featureBody(m, v, stories, ctx), phase: 'next', at: 1440, rel: 'ft',
    }));
    recentColumns.add('sid-lowe');
    n++;
  }

  // Germany: kicker grades every Bundesliga player; BILD headlines for the big clubs
  if (lg.id === 'bundesliga' && m.comp === 'league' && m.rating != null && has('kicker')) {
    const key = headlineKey(m, stories, 'de');
    const [h, en] = key ? rng.pick(HL.de[key]) : ['{fixtureDe}', '{fixture}'];
    const lv = localVars(v, stories, 'de');
    out.push(article({
      id: `${ctx.bundleId}:kicker`, kind: 'ratings', outlet: 'kicker', outletName: 'kicker', lang: 'de', byline: null,
      headline: fill(h, lv), headlineEn: fill(en, lv), body: [], rating: ratingCard('kicker', m, v), phase: 'next', at: 540, rel: 'ft',
    }));
    n++;
  }
  // BILD: the big nights and the bad ones, not every game
  const bildKey = headlineKey(m, stories, 'de');
  const bildStory = ['youngest', 'hatTrick', 'brace', 'red'].includes(bildKey) || (stage >= 3 && ['winner', 'poor', 'derbyGoal', 'motm'].includes(bildKey));
  if (!intl && lg.id === 'bundesliga' && bildKey && bildStory && has('bild') && stage >= 2) {
    const key = bildKey;
    const [h, en] = rng.pick(HL.de[key]);
    out.push(article({
      id: `${ctx.bundleId}:bild`, kind: 'frontpage', outlet: 'bild', outletName: 'BILD', lang: 'de', byline: null,
      headline: fill(h, localVars(v, stories, 'de')).toUpperCase(), headlineEn: fill(en, localVars(v, stories, 'de')), body: [opening(), nextQuote()].filter(Boolean), phase: 'next', at: 600, rel: 'ft',
    }));
    n++;
  }

  // Italy: Gazzetta pagelle
  if (!intl && lg.id === 'seriea' && m.rating != null && has('gazzetta')) {
    const key = headlineKey(m, stories, 'it');
    const [h, en] = key ? rng.pick(HL.it[key]) : ['{fixtureIt}', '{fixture}'];
    const lv = localVars(v, stories, 'it');
    out.push(article({
      id: `${ctx.bundleId}:gazzetta`, kind: 'ratings', outlet: 'gazzetta', outletName: 'La Gazzetta dello Sport', lang: 'it', byline: null,
      headline: fill(h, lv), headlineEn: fill(en, lv), body: [], rating: ratingCard('gazzetta', m, v), phase: 'next', at: 600, rel: 'ft',
    }));
    n++;
  }

  // France
  const frKey = headlineKey(m, stories, 'fr');
  if (((!intl && lg.id === 'ligue1') || (eco.nation.id === 'FR' && (intl || stage >= 3))) && notable && frKey && has('lequipe')) {
    const key = frKey;
    const [h, en] = rng.pick(HL.fr[key]);
    const byline = club.id === 'psg' && canAppear('loic-tanzi', 'byline') ? 'loic-tanzi' : null;
    out.push(article({
      id: `${ctx.bundleId}:lequipe`, kind: 'frontpage', outlet: 'lequipe', outletName: "L'Équipe", lang: 'fr', byline,
      headline: fill(h, localVars(v, stories, 'fr')), headlineEn: fill(en, localVars(v, stories, 'fr')), body: [opening(), nextQuote()].filter(Boolean), phase: 'next', at: 600, rel: 'ft',
    }));
    n++;
  }

  // The beaten side's own press after a European night the player decided (a different league's paper)
  const oppClub = findClubByName(m.opponent);
  const oppKey = m.goals.length >= 3 ? 'hatTrick' : m.goals.length === 2 ? 'brace' : winnerGoal(m) ? 'winner' : null;
  if (ci.isEuro && !intl && oppClub && oppClub.league !== lg.id && result(m) === 'W' && !m.pens && oppKey) {
    const paper = OPP_PRESS.find((o) => oppClub.outlets.includes(o));
    const o = paper && outlet(paper);
    if (o && OPP_HL[o.language]) {
      const [h, en] = rng.pick(OPP_HL[o.language][oppKey]);
      const ov = { ...v, opp: oppClub.short, elOpp: esClub(oppClub), delOpp: esDe(oppClub), alOpp: esA(oppClub) };
      const headline = o.language === 'en' ? null : fill(h, ov);
      out.push(article({
        id: `${ctx.bundleId}:opp-${paper}`, kind: 'opponent', outlet: paper, outletName: o.name, lang: o.language,
        byline: null, bylineLabel: paper === 'bbc-sport' ? 'BBC Sport' : null,
        headline: headline ? (paper === 'bild' ? headline.toUpperCase() : headline) : fill(h, ov), headlineEn: headline ? fill(en, ov) : null,
        body: [
          `${oppClub.short} lost ${v.score} to ${v.club} in ${v.comp}. ${v.surname} scored ${v.goalsWord}${oppKey === 'winner' ? ', the winner' : ''}.`,
          `${v.surname}, ${v.ageYears}, was the difference.`,
        ],
        why: `${o.name} follows ${oppClub.short} closely, so it leads on their defeat and on the player who caused it.`,
        phase: 'next', at: 560, rel: 'ft',
      }));
      n++;
    }
  }

  // The player's own country, when its media follow the career
  if (eco.nation.id === 'DO' && eco.outlets.some((o) => eco.nation.outlets.includes(o))) {
    const g = m.goals.length;
    let key;
    if (intl) key = g >= 3 ? 'intlHatTrick' : g ? 'intlGoal' : m.assists.length >= 2 ? 'intlAssists' : m.assists.length ? 'intlAssist' : 'intlGeneral';
    else {
      const firstForClub = g > 0 && !ctx.clubGoalsBefore;
      const derby = stories.find((x) => x.type === 'derby' && DERBY_LOCAL.es[x.facts.name]);
      key = g >= 3 ? 'hatTrick' : g && ci.isUCL ? 'goalUcl' : firstForClub ? 'firstGoal' : g && derby ? 'derbyGoal' : g ? (ctx.clubGoalsBefore ? rng.pick(['goal', 'goalAgain']) : 'goal')
        : firstApp ? 'debut' : m.assists.length >= 2 ? 'assists' : m.assists.length ? 'assist' : m.motm ? 'motm' : (stage <= 2 && rng.chance(0.3) ? 'general' : null);
    }
    if (key) {
      const outs = rng.sample(eco.nation.outlets.filter(has), key === 'general' || key === 'intlGeneral' ? 1 : 2);
      const art = state.player.pronoun === 'she' ? 'la dominicana' : 'el dominicano';
      // Spanish has no neutral form the Dominican press uses, so they/them players get headlines without one.
      const bank = state.player.pronoun === 'they' ? DR_HL[key].filter(([h]) => !/\{(art|Art)\}/.test(h)) : DR_HL[key];
      const heads = rng.sample(bank, outs.length);
      const vv = { ...localVars(v, stories, 'es'), art, Art: cap(art), elClub: esClub(club) };
      outs.forEach((o, i) => {
        if (!heads[i]) return; // never two outlets with the same headline
        const [h, en] = heads[i];
        out.push(article({
          id: `${ctx.bundleId}:${o}`, kind: 'national', outlet: o, outletName: outlet(o).name, lang: 'es', byline: null,
          headline: fill(h, vv), headlineEn: fill(en, vv),
          // Two papers, two ways in: never the same body twice.
          body: i === 0 ? [`${opening()} Few Dominican players reach this level, so every game is followed at home.`, nextQuote()].filter(Boolean) : [factsStandfirst(m, v, intl)],
          phase: 'next', at: 480 + i * 45, rel: 'ft',
        }));
        n++;
      });
    }
  }

  // Ratings card for leagues without a verified scale
  if (m.rating != null && ['pl', 'laliga', 'ligue1', 'efl-champ', 'other'].includes(lg.id) && (notable || stage >= 2)) {
    out.push(article({
      id: `${ctx.bundleId}:rating`, kind: 'ratings', outlet: null, outletName: 'Player rating', lang: 'en', byline: null,
      headline: `${v.surname} v ${v.opp}`, body: [], rating: ratingCard('neutral', m, v), phase: 'next', at: 60, rel: 'ft',
    }));
  }

  // Tactics column: occasional, for big nights of a breakout-or-bigger player
  if ((ci.isUCL || (!intl && lg.id === 'pl')) && stage >= 3 && notable && m.goals.length && canAppear('jonathan-wilson', 'byline') && !recentColumns.has('jonathan-wilson') && rng.chance(0.3)) {
    out.push(article({
      id: `${ctx.bundleId}:wilson`, kind: 'column', outlet: 'the-guardian', outletName: 'The Guardian', lang: 'en', byline: 'jonathan-wilson',
      headline: fill(rng.pick(['{surname} and the value of the run nobody tracks', 'What {surname}\'s movement tells us about {club}']), v),
      body: columnBody(m, v), phase: 'next', at: 1440, rel: 'ft',
    }));
    recentColumns.add('jonathan-wilson');
  }
  return out;
}

// A plainer, numbers-first opening for a second paper on the same game.
function factsStandfirst(m, v, intl) {
  const did = m.goals.length ? `scored ${v.goalsWord}` : m.assists.length ? `set up ${m.assists.length === 1 ? 'a goal' : `${numWord(m.assists.length)} goals`}` : `played ${v.minutes} minutes`;
  return `${v.fixture}. ${v.surname}, ${v.age}, ${did} for ${v.club}${intl ? '' : ` in ${v.comp}`}. ${intl ? 'For club and country this season' : 'This season'}: ${v.seasonNumbers}.`;
}

// The opening line of a front-page story. Papers on the same day word it differently (n counts
// the papers already written for this game).
function frontStandfirst(m, v, n = 0) {
  const res = result(m);
  const g = m.goals.length;
  const a = m.assists.length;
  const setUp = a === 1 ? 'a goal' : `${numWord(a)} goals`;
  // "Barcelona's 5-3 win over Celta Vigo", "1-1 draw with", "3-2 defeat to" (a defeat winner first).
  const [x, y] = m.score;
  const outcome = m.pens && x === y ? null : res === 'W' ? `${x}-${y} win over` : res === 'D' ? `${x}-${y} draw with` : `${y}-${x} defeat to`;
  const times = g === 2 ? ' twice' : g >= 3 ? ` ${numWord(g)} times` : '';
  const i = n % 3;
  if (g) {
    if (i === 1) return `${v.Club} ${v.resultVs} ${v.opp}, and ${v.surname} was on the scoresheet${times}.`;
    if (i === 2 && outcome) return `${cap(v.goalsWord)} for ${v.name} in ${v.club}'s ${outcome} ${v.opp}.`;
    return `${v.name} scored ${v.goalsWord} as ${v.club} ${v.resultVs} ${v.opp}.`;
  }
  if (a) {
    // "one of the goals", "both goals", "two of the goals", "all three goals"
    const share = m.score[0] === 1 ? 'the goal' : a === 1 ? 'one of the goals' : a === m.score[0] ? (a === 2 ? 'both goals' : `all ${numWord(a)} goals`) : `${numWord(a)} of the goals`;
    if (i === 1) return `${v.Club} ${v.resultVs} ${v.opp}, with ${v.surname} setting up ${share}.`;
    if (i === 2 && outcome) return `${a === 1 ? 'An assist' : `${cap(numWord(a))} assists`} for ${v.name} in ${v.club}'s ${outcome} ${v.opp}.`;
    return `${v.name} set up ${setUp} as ${v.club} ${v.resultVs} ${v.opp}.`;
  }
  if (res === 'L') return i === 1 ? `${v.Club} ${v.resultVs} ${v.opp}, and ${v.surname} could not turn it round.` : `${v.Club} ${v.resultVs} ${v.opp}; ${v.surname} could not change it.`;
  return i === 1 ? `${v.surname} played ${v.minutes} minutes as ${v.club} ${v.resultVs} ${v.opp}.` : `${v.Club} ${v.resultVs} ${v.opp}; ${v.surname} played ${v.minutes} minutes.`;
}

// Two goal involvements, player of the match or a rating of 7.8 or more.
function standoutGame(m) {
  return m.goals.length + m.assists.length >= 2 || !!m.motm || (m.rating ?? 0) >= 7.8;
}

// The storyline an analysis piece can be written around, if there is one. A new signing's early
// games count only when the player did something in this one.
function analysisStory(m, stories) {
  const s = stories.find((x) => ['hat-trick', 'record-age', 'big-game', 'breakout', 'elite-young', 'overhyped'].includes(x.type));
  if (s) return s;
  const did = m.goals.length || m.assists.length || (m.rating ?? 0) >= 7.2;
  return did ? stories.find((x) => x.type === 'new-club') || null : null;
}

// Headlines that fit the result and the player's season: "most dangerous player" needs the
// numbers to back it, and a defeat is never written up as a triumph.
function analysisHeadlines(m, v, story) {
  const res = result(m);
  const gi = m.goals.length + m.assists.length;
  const r = m.rating ?? 0;
  const group = roleGroup(m.position);
  const attacking = group === 'att' || ['CAM', 'LW', 'RW', 'LM', 'RM'].includes(m.position);
  const backLine = group === 'def' || group === 'gk' || m.position === 'CDM';
  const strongSeason = v.seasonApps >= 6 && v.seasonGoals + v.seasonAssists >= Math.max(5, Math.ceil(v.seasonApps * 0.5));
  if (story?.type === 'overhyped') return ['{surname} against {opp}: what the numbers say about the hype'];
  if (res === 'L') {
    return gi || r >= 7.4
      ? ['{surname} in defeat to {opp}: the details behind the numbers', 'What {surname} got right in {club}\'s defeat to {opp}']
      : ['{surname} in defeat to {opp}: the details behind the numbers'];
  }
  const opts = ['{surname} against {opp}: the details behind the numbers'];
  if (res === 'W' && attacking && strongSeason && (gi || r >= 7.6)) opts.push('How {surname} became {club}\'s most dangerous player');
  if (story && ['breakout', 'elite-young', 'new-club', 'record-age'].includes(story.type) && (gi || r >= 7.4)) opts.push('What {club} have found in {surname}');
  if (res === 'W' && gi >= 2 && m.score[0] - m.score[1] >= 2) opts.push('How {surname} took {opp} apart');
  if (backLine && isCleanSheet(m) && r >= 7.4) opts.push('How {surname} kept {opp} out');
  return opts;
}

function analysisBody(m, v, stories, ctx) {
  const paras = [];
  paras.push(`${v.surname}'s numbers against ${v.opp}: ${v.statLine}. This season: ${v.seasonNumbers}.`);
  const facts = statFacts(m, v, 3);
  if (facts.length) paras.push(facts.join(' '));
  const team = teamLine(m, v.club, v.opp);
  if (team) paras.push(team);
  const types = [...new Set(m.goals.map((g) => g.type))];
  if (m.goals.length >= 2 && types.length >= 2) paras.push(`The goals came from ${v.typesLine}, which says something about the range of ways ${v.he} can score.`);
  else if (m.goals.length >= 2) paras.push(`${m.goals.length === 2 ? 'Both goals were' : `All ${numWord(m.goals.length)} goals were`} the same kind of finish, ${typePhrase(types[0])}, which tells you where ${v.he} is most dangerous.`);
  else if (m.goals.length === 1) paras.push(`The goal was ${typePhrase(m.goals[0].type)}${m.goals[0].min != null ? `, ${minuteText(m.goals[0], wentToExtraTime(m))}` : ''}.`);
  const s = stories.find((x) => ['big-game', 'breakout', 'elite-young', 'overhyped', 'record-age'].includes(x.type));
  if (s?.type === 'overhyped') paras.push(`The noise has grown faster than the body of work. That is not a criticism of ${v.him}; it is how this level works.`);
  // Only a real statement game "changes how a player is talked about".
  else if (s && (m.goals.length >= 2 || m.motm || (m.rating ?? 0) >= 7.8)) paras.push(`It is the kind of night that changes how a player is talked about, inside the club and outside it.`);
  if (ctx.ucltDebate) paras.push(`It also reignited the argument on CBS's UCL Today (simulated), where the panel split over how good ${v.he} already ${v.is}.`);
  // The closing line follows the game: "doing it again" only after something worth repeating.
  const good = m.goals.length || m.assists.length || m.motm || (m.rating ?? 0) >= 7.4;
  if (s?.type === 'overhyped' || (m.rating != null && m.rating < 6.3)) paras.push('The next few games will say more than this one did.');
  else if (good) paras.push(`The next test: doing it again when opponents plan for ${v.him}.`);
  else paras.push('One game is a small sample. The season numbers are the better guide.');
  return paras;
}

function featureBody(m, v, stories, ctx) {
  const start = ctx.state.club;
  const startedYoung = ['academy', 'young'].includes(ctx.state.player.startStatus);
  const moved = start.id !== ctx.club.id;
  const opening = startedYoung
    ? `Not long ago, few people outside ${start.short} knew the name ${v.name}. Now ${v.hes} a regular topic on the late-night shows.`
    : `${v.name} was no unknown when ${v.he} arrived, but Spain has turned ${v.him} into a nightly talking point.`;
  return [
    opening,
    `${v.He} ${v.is} ${v.ageYears}, from ${v.nationThe}, and plays as ${aOrAn(v.position)} ${v.position}${moved ? `; ${v.he} joined ${ctx.club.short} from ${start.short}` : ''}. This season: ${v.seasonNumbers}.`,
    `Spain's football media can lift a ${Number(v.ageYears) <= 23 ? 'young ' : ''}player quickly and drop them just as fast. How ${v.he} handles the next few months will say a lot.`,
  ];
}

function columnBody(m, v) {
  const g = m.goals.find((x) => !['penalty', 'free-kick'].includes(x.type)) || m.goals[0];
  const when = g.min != null ? `, ${minuteText(g, wentToExtraTime(m))}` : '';
  const first = `There is a goal in ${v.surname}'s night against ${v.opp} that tells you more than the finish: ${typePhrase(g.type)}${when}.`;
  if (['penalty', 'free-kick'].includes(g.type)) {
    return [
      first,
      `Set pieces are rehearsed, but the nerve is not. ${v.surname} took responsibility in a moment when plenty of players look at the floor.`,
      `The open-play side of ${v.his} game is still being written. That is where the next few months will be judged.`,
    ];
  }
  if (['long-range', 'solo', 'volley', 'bicycle', 'chip'].includes(g.type)) {
    return [
      first,
      `Goals like that are usually filed under individual brilliance, and some of it is. But the space ${v.surname} found came from the shape around ${v.him}: a runner pulling a defender away, a midfielder dragging the block wide.`,
      `${v.club} will want more of those situations, not more of those finishes. The first is a plan; the second cannot be coached.`,
    ];
  }
  return [
    first,
    `The defender's problem was not pace or strength but timing. ${v.surname} arrived late, which meant there was nothing to track until it was too late to track it.`,
    `${v.club} have built more of their attack around that kind of movement this season. Whether it survives opponents who have studied it is the question for the next few months.`,
  ];
}

// ---------- event articles ----------
export function eventArticles(ctx) {
  const { state, e, eco, vars: v, rng } = ctx;
  const out = [];
  const reporterFor = (clubObj) => {
    if (!clubObj) return null;
    const reg = REG.clubs.get(clubObj.id);
    const pool = [];
    if (reg) reg.reporters.forEach((p) => pool.push(p));
    if (clubObj.league === 'pl') pool.push('david-ornstein', 'sami-mokbel');
    if (clubObj.league === 'bundesliga') pool.push('christian-falk');
    if (clubObj.league === 'seriea') pool.push('gianluca-di-marzio');
    if (clubObj.league === 'ligue1') pool.push('loic-tanzi');
    pool.push('fabrizio-romano');
    const ok = pool.filter((p) => canAppear(p, 'byline'));
    return ok.length ? rng.pick(ok) : null;
  };
  const orgOf = (p) => (p ? person(p).roles[0].org : null);

  if (e.type === 'bid' && e.status !== 'interest' && e.club) {
    const who = reporterFor(e.club);
    const verb = { bid: 'have made a bid for', rejected: 'have had a bid rejected for', accepted: 'have had a bid accepted for' }[e.status];
    out.push(article({
      id: `${ctx.bundleId}:report`, kind: 'transfer', outlet: orgOf(who), outletName: who ? outlet(orgOf(who)).name : 'Report', lang: 'en', byline: who,
      headline: `${e.club.short} ${verb} ${v.surname}`,
      body: [
        `${e.club.name} ${verb} ${v.club}'s ${v.name}${e.fee ? `, worth ${e.fee}` : ''}.`,
        `${v.surname}, ${v.ageYears}, has ${v.seasonSummary}.`,
        'This report covers only what you logged in your career; it is not real transfer news.',
      ],
      phase: 'event', at: 0,
    }));
  }
  if (e.type === 'transfer') {
    const who = reporterFor(e.to);
    out.push(article({
      id: `${ctx.bundleId}:report`, kind: 'transfer', outlet: orgOf(who), outletName: who ? outlet(orgOf(who)).name : 'Report', lang: 'en', byline: who,
      headline: e.loan ? `${v.surname} joins ${e.to.short} on loan` : `${v.surname} completes move to ${e.to.short}`,
      body: [
        `${v.name} has ${e.loan ? 'joined' : 'signed for'} ${e.to.name}${e.loan ? ' on loan' : ''}${e.fee ? ` for ${e.fee}` : ''}, leaving ${ctx.fromClub.short}.`,
        `${v.He} arrives with ${v.seasonSummary}.`,
        'This report covers only what you logged in your career; it is not real transfer news.',
      ],
      phase: 'event', at: 0,
    }));
    const lgNew = REG.leagues.get(e.to.league);
    if (lgNew?.id === 'laliga') {
      const papers = e.to.id === 'barcelona' ? ['mundo-deportivo', 'sport-es'] : ['marca', 'as'];
      out.push(article({
        id: `${ctx.bundleId}:es`, kind: 'frontpage', outlet: papers[0], outletName: outlet(papers[0]).name, lang: 'es', byline: null,
        // Spanish agrees with the player's gender; a they/them player gets the neutral "ficha por".
        headline: v.he === 'they' ? `${v.surname} ficha por ${esClub(e.to)}` : `${v.surname}, ${v.he === 'she' ? 'nueva jugadora' : 'nuevo jugador'} ${esDe(e.to)}`,
        headlineEn: v.he === 'they' ? `${v.surname} signs for ${e.to.short}` : `${v.surname}, ${e.to.short}'s new player`,
        body: [`${v.name} signs for ${e.to.name}.`], phase: 'event', at: 0,
      }));
    }
  }
  if (e.type === 'callup' && eco.nation.id === 'DO') {
    const [h, en] = DR_HL.callup[0];
    const o = rng.pick(eco.nation.outlets);
    out.push(article({
      id: `${ctx.bundleId}:dr`, kind: 'national', outlet: o, outletName: outlet(o).name, lang: 'es', byline: null,
      headline: fill(h, v), headlineEn: fill(en, v),
      body: [`${v.name}, who plays for ${v.club}, is in the squad${e.competition ? ` for ${e.competition}` : ''}.`],
      phase: 'event', at: 0,
    }));
  }
  if (e.type === 'award') {
    out.push(article({
      id: `${ctx.bundleId}:award`, kind: 'report', outlet: null, outletName: 'Club news', lang: 'en', byline: null,
      headline: `${v.surname} wins ${e.name}`, body: [`${v.name} has been named ${e.name}.`], phase: 'event', at: 0,
    }));
  }
  if (e.type === 'trophy') {
    out.push(article({
      id: `${ctx.bundleId}:trophy`, kind: 'report', outlet: null, outletName: 'Club news', lang: 'en', byline: null,
      headline: `${v.club} win ${e.name}`,
      body: [`${v.club} have won ${/^the /i.test(e.name) ? e.name : `the ${e.name}`}.`, `For ${v.surname}: ${v.seasonSummary}.`],
      phase: 'event', at: 0,
    }));
  }
  return out;
}
