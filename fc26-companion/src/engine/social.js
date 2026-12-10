// The football internet around a match, platform by platform. Most posts are ordinary;
// a few travel. Real people never post here. Club and competition accounts appear only as
// "Simulated post" cards with factual in-career updates (a setting hides them); everything
// else comes from labelled fictional accounts or from the player's own posts.
import { SIM, RUMOR, ACCOUNT_FICTIONAL, ACCOUNT_SIM_POST, ACCOUNT_PLAYER, ACCOUNT_SIM_THREAD } from './labels.js';
import { FICTIONAL, fanAccount, fanChannel, rivalAccount, nationAccount, supportersAccount, fanName, officialClubAccount } from './fictional.js';
import { esClub } from './news.js';
import { REG } from './registry.js';
import { result, compInfo, roleGroup, isTopOpponent } from './career.js';
import { fill, pickLine, clamp, ordinal } from './util.js';
import { engagementRate, stageOf } from './fame.js';
import { homeAway, minuteText } from './phrases.js';

const FA = Object.fromEntries(FICTIONAL.map((a) => [a.id, a]));
const TIER_RANK = { lower: 0, mid: 1, big: 2, elite: 3, giant: 4 };

// ---------- text banks ----------
const T = {
  fanPre: [
    'Big one tonight. {surname} to score first, calling it.',
    'If {surname} turns up, we win this.',
    'Nervous about this one. Need {surname} at {his} best.',
    'Matchday. Come on {club}.',
    'Team news in an hour. {surname} has to start. Let {him} cook.',
  ],
  fanPos: [
    '{surname} is on another level tonight.',
    '{ageYears} years old. Ridiculous.',
    'Told everyone in August. {surname} is the real deal.',
    '{club}, give {him} whatever contract {he} wants.',
    'That first touch. That finish. {surname}.',
    'Not even close, {surname} was the best player on the pitch.',
    'Watching {surname} play is the most fun I have had all season.',
    'Somebody check on the {opp} defence.',
  ],
  fanNeg: [
    '{surname} invisible again. Something has to change.',
    'All hype, no end product tonight.',
    'Needs a rest. Looks completely out of ideas.',
    'Where was the work rate from {surname}?',
    'Not {his} night. Move on.',
    'Love {him} but that was rough.',
  ],
  // During the match: reactions in the moment, never a verdict on the whole game
  fanLive: [
    '{surname}!!! What a finish.',
    'GET IN. {surname}.',
    '{surname} is on another level tonight.',
    '{ageYears} years old. Ridiculous.',
    'That first touch. That finish. {surname}.',
    'Somebody check on the {opp} defence.',
  ],
  fanMixed: [
    'Quiet game from {surname} but the movement was there.',
    'Decent shift. Not spectacular.',
    'Bit harsh on {surname}, the service was poor.',
    'Result matters more than how {surname} played tonight.',
  ],
  rival: [
    'One good game and you lot think {surname} is the next big thing.',
    'Wait until {surname} plays a defence that actually defends.',
    'Enjoy it. It will not last.',
    'Funny how {surname} only turns up against teams like {opp}.',
  ],
  rivalNeg: [
    'And this is the player you were all comparing to legends?',
    '{surname} getting found out, as predicted.',
    'Quiet night for the wonderkid, then.',
  ],
  memeGood: [
    '{opp} defenders trying to track {surname} tonight: [photo: people chasing a bus]',
    '{surname} after being reminded {hes} only {ageYears}: [photo: a bored face]',
    'Me pretending I knew about {surname} before tonight: [photo: man nodding knowingly]',
  ],
  memeHatTrick: [
    '{surname} collecting the match ball like it is a parcel {he} ordered last week. [video]',
    '{surname} at {ageYears} vs me at {ageYears}: [photo: a sofa]',
  ],
  memeMiss: [
    '{surname} from two yards: [photo: a rocket launching into space]',
    'The {club} fans after that miss: [photo: a crowd staring at the sky]',
  ],
  memeBlunder: [
    'The {club} back line after that mistake: [photo: a collapsing house of cards]',
  ],
  memeCelebration: [
    'Every park in the country tomorrow: the {surname} celebration. [video]',
  ],
  memeSkill: [
    '{surname} just did that to a professional defender. In {comp}. [video]',
  ],
  itk: [
    'Hearing {bigClub} had people at the game tonight to watch {surname}. More soon.',
    '{bigClub} have asked about {surname}\'s situation. Early stages.',
    'Told {surname} is on {bigClub}\'s list for the summer. Nothing advanced yet.',
  ],
  // Reacting to what the player said after the game (only to answers the owner chose)
  fanFiery: [
    'Fire from {surname} after that. Good.',
    'That quote is going to be everywhere by tomorrow.',
    'Not sure saying that in public helps, but I like the passion.',
    '{He} said what a lot of us were thinking.',
  ],
  rivalFiery: [
    'Lot of talking from {surname}. Let us see it every week.',
    'Bold words. Everyone will remember them.',
    'The ego on {surname} already.',
  ],
  fanWalk: [
    '{Hes} {ageYears}. Leave {him} alone after a night like that.',
    'Should have stopped and fronted up, to be honest.',
    'No interviews tonight. Probably the right call.',
  ],
  goalClip: ['Filth.', 'Ridiculous.', 'Clinical.', 'What a finish.', 'Wow.', 'Composure.'],
  rsoccerLive: [
    '{surname} is cooking tonight',
    'This kid is {ageYears}??',
    '{opp} have no idea how to deal with {him}',
    'Calm down everyone, it is one game',
    'Remember when this sub said {he} was a flop',
    '{surname} to a bigger club within two years, calling it now',
  ],
  rsoccerPost: [
    '{surname} Player of the Match, not even close',
    'Some of these comments are going to age badly, one way or the other',
    'The {club} sub is going to be unbearable this week',
    '{Hes} {ageYears}. Let {him} develop before we crown {him}.',
    'Hard to judge much off one game against this {opp} side',
    'The movement for the goals is the bit people will miss on the highlights',
  ],
  rsoccerPostNeg: [
    '{surname} looked lost out there',
    'Hype train just hit a wall',
    'Everyone has bad games. Relax.',
    'This is why you do not overhype young players',
  ],
};

// A Spanish-language national fan account (for example Dominicanos en Europa) posts in Spanish at
// national-team games, with an English translation. Lines are [Spanish, English]; a gendered line
// is { he: [...], she: [...] } and a they/them player gets only the neutral ones.
const T_ES = {
  fanPre: [
    ['Hoy juega la selección. ¡Vamos con todo!{flag}', "The national team plays today. Let's give it everything!"],
    ['Día de selección. Que {surname} salga de titular y que se note.', 'National team day. {surname} has to start, and make it count.'],
    ['Nervios hoy. Necesitamos a {surname} en su mejor versión.', 'Nervous today. We need {surname} at {his} best.'],
    ['Si {surname} aparece hoy, ganamos.', 'If {surname} turns up today, we win.'],
  ],
  fanLive: [
    ['¡GOOOL de {surname}!{flag}', 'GOAL from {surname}!'],
    ['¡{surname}! ¡Gol de la selección!', '{surname}! Goal for the national team!'],
    ['{ageYears} años y marcando con la selección. Increíble.', '{ageYears} years old and scoring for the national team. Incredible.'],
    ['¡ESO, {surname}! ¡Vamos!', "That's it, {surname}! Come on!"],
  ],
  fanPos: [
    ['{surname} hoy fue otra cosa. Orgullo.', '{surname} was something else today. Proud.'],
    ['{ageYears} años. Lo que viene es grande.', '{ageYears} years old. Big things are coming.'],
    { he: ['Ese es nuestro jugador. Qué partidazo de {surname}.', "That's our player. What a game from {surname}."], she: ['Esa es nuestra jugadora. Qué partidazo de {surname}.', "That's our player. What a game from {surname}."] },
    ['Gracias, {surname}. Así se juega con esta camiseta.', "Thank you, {surname}. That's how you play in this shirt."],
  ],
  fanNeg: [
    ['Hoy no fue el día de {surname}. A levantarse.', 'Not {surname}\'s day. Time to get back up.'],
    ['Esperábamos más de {surname} hoy.', 'We expected more from {surname} today.'],
    ['Partido para olvidar. Se aprende y se sigue.', 'One to forget. Learn from it and move on.'],
  ],
  fanMixed: [
    ['Partido discreto de {surname}, pero se movió bien.', 'A quiet game from {surname}, but the movement was good.'],
    ['Ni bien ni mal. Hay que seguir trabajando.', 'Neither good nor bad. Keep working.'],
    ['A {surname} casi no le llegó el balón hoy.', '{surname} hardly got the ball today.'],
  ],
  fanFiery: [
    ['¡Así se habla, {surname}! Con carácter.', "That's how you talk, {surname}! With character."],
    ['Esa declaración va a dar que hablar.', 'That quote is going to get people talking.'],
    ['No sé si convenía decirlo en público, pero me gusta la actitud.', "Not sure it was wise to say that in public, but I like the attitude."],
  ],
  fanWalk: [
    ['Tiene {ageYears} años. Hay que darle espacio después de una noche así.', '{Hes} {ageYears}. Give {him} some space after a night like that.'],
    ['Tenía que pararse y dar la cara.', 'Should have stopped and faced the press.'],
    ['Sin declaraciones hoy. Seguramente fue lo mejor.', 'No interviews today. Probably for the best.'],
  ],
};

const CMT = {
  en: { pos: ['What a player.', 'Unreal.', 'Different level tonight.', 'Best in the league soon.', 'Proud of you!', 'That finish though.'], neg: ['Bounce back.', 'Not your night.', 'Head up.', 'Disappointing.'], celebrateAfterLoss: ['Celebrating after that result?', 'Read the room.'] },
  es: { pos: [{ he: 'Qué jugador', she: 'Qué jugadora' }, 'Crack', 'Vaya partido', 'Fenómeno', 'Que no se vaya nunca'], neg: ['Hoy no', 'A seguir', 'Arriba ese ánimo'], celebrateAfterLoss: ['¿Celebrando después de perder?'] },
  de: { pos: [{ he: 'Was für ein Spieler', she: 'Was für eine Spielerin' }, 'Weltklasse heute', 'Stark!'], neg: ['Kopf hoch', 'Heute leider nichts'], celebrateAfterLoss: ['Nach so einem Spiel?'] },
  fr: { pos: [{ he: 'Quel joueur', she: 'Quelle joueuse' }, 'Phénoménal ce soir', 'Magnifique'], neg: ['Pas ton soir', 'Courage'], celebrateAfterLoss: ['Après une défaite ?'] },
  it: { pos: [{ he: 'Che giocatore', she: 'Che giocatrice' }, 'Fenomeno', 'Spettacolo'], neg: ['Serata no', 'Testa alta'], celebrateAfterLoss: ['Dopo una sconfitta?'] },
};

export const POST_TYPES = {
  carousel: { label: 'Match photos', platforms: ['instagram'], fit: { big: 1.25, win: 1.0, draw: 0.8, loss: 0.5, none: 0.7 }, suggest: ['Big night. Thank you for the support.', 'Proud of this team.', 'More to come.'] },
  reel: { label: 'Goal or skill clip', platforms: ['instagram', 'tiktok'], fit: { big: 1.4, win: 1.1, draw: 0.8, loss: 0.5, none: 0.6 }, suggest: ['Had to share this one.', 'Watch it again.'] },
  thanks: { label: 'Thank the fans', platforms: ['instagram', 'x'], fit: { big: 0.9, win: 0.9, draw: 1.0, loss: 1.15, none: 0.8 }, suggest: ['Thank you for travelling. We go again.', 'Your support means everything.'] },
  training: { label: 'Training clip', platforms: ['instagram', 'tiktok'], fit: { big: 0.7, win: 0.75, draw: 0.75, loss: 0.8, none: 0.95 }, suggest: ['Back to work.', 'Every day.'] },
  offpitch: { label: 'Off the pitch', platforms: ['instagram'], fit: { big: 0.8, win: 0.8, draw: 0.7, loss: 0.5, none: 0.85 }, suggest: ['Day off with the family.', 'Recharging.'] },
  reply: { label: 'Answer the critics', platforms: ['x', 'instagram'], fit: { big: 1.35, win: 1.0, draw: 0.6, loss: 0.4, none: 0.5 }, suggest: ['Let the football talk.', 'Some people talk. I play.'], controversy: true },
  national: { label: 'National pride', platforms: ['instagram', 'x'], fit: { big: 1.1, win: 1.0, draw: 0.95, loss: 0.9, none: 1.0 }, suggest: ['For my country.', 'Always proud of where I come from.'] },
  trend: { label: 'Join a trend', platforms: ['tiktok'], fit: { big: 1.0, win: 0.95, draw: 0.9, loss: 0.6, none: 0.95 }, suggest: ['Had to try this one.'] },
  sponsor: { label: 'Sponsored post', platforms: ['instagram'], fit: { big: 0.7, win: 0.65, draw: 0.6, loss: 0.45, none: 0.7 }, suggest: ['New season, new gear. #ad'] },
};

// ---------- helpers ----------
function labelFor(account, extra = []) {
  if (account.player) return { labels: [SIM, ...extra], accountLabel: ACCOUNT_PLAYER };
  if (account.official) return { labels: [SIM, ...extra], accountLabel: ACCOUNT_SIM_POST };
  // A real community (r/soccer) with fictional users and comments
  if (account.kind === 'community') return { labels: [SIM, ...extra], accountLabel: ACCOUNT_SIM_THREAD };
  return { labels: [SIM, ...extra], accountLabel: ACCOUNT_FICTIONAL };
}

function mk(base) {
  const { labels, accountLabel } = labelFor(base.account, base.rumor ? [RUMOR] : []);
  return { labels, accountLabel, ...base };
}

function xMetrics(rng, followers, importance = 1) {
  const likes = Math.max(3, Math.round(followers * 0.004 * importance * rng.lognormal(0.6)));
  return {
    likes,
    reposts: Math.round(likes * rng.float(0.08, 0.2)),
    replies: Math.round(likes * rng.float(0.02, 0.07)),
    views: Math.round(likes * rng.float(40, 90)),
  };
}
function igMetrics(rng, followers, rate, importance = 1) {
  const likes = Math.max(5, Math.round(followers * rate * importance * rng.lognormal(0.45)));
  return { likes, comments: Math.round(likes * rng.float(0.006, 0.018)) };
}

function langMix(eco) {
  const lgLang = eco.league.language || 'en';
  const natLang = eco.nation.language || 'en';
  return [lgLang, 'en', natLang].map((l) => (CMT[l] ? l : 'en'));
}

function makeComments(rng, used, mix, mood, n, v, extra = []) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const lang = rng.pick(mix) || 'en';
    // Lines that take the player's gender in that language; a they/them player only gets the neutral ones.
    const bank = (CMT[lang][mood] || CMT.en.pos).map((x) => (typeof x === 'string' ? x : x[v.he] || null)).filter(Boolean);
    let text = pickLine(rng, bank, used, `cmt-${lang}-${mood}`, 4);
    if (extra.length && rng.chance(0.35)) text = rng.pick(extra);
    out.push({ user: fanName(rng), text: fill(text, v), likes: Math.round(rng.lognormal(1.2) * 40) });
  }
  return out;
}

function bigClubFor(rng, club) {
  const mine = TIER_RANK[club.tier] ?? 1;
  const pool = [...REG.clubs.values()].filter((c) => c.id !== club.id && (TIER_RANK[c.tier] ?? 1) > Math.max(mine, 2));
  return pool.length ? rng.pick(pool) : null;
}

function moodOf(m) {
  const res = result(m);
  const g = m.goals.length + m.assists.length;
  const r = m.rating ?? (g ? 7.5 : 6.5);
  if (r >= 7.5 || g >= 2 || (g && res === 'W')) return 'pos';
  if (r < 6.3 || (res === 'L' && !g)) return 'neg';
  return 'mixed';
}

// ---------- match feed ----------
export function matchSocial(ctx) {
  const { state, m, eco, vars: v, stories, rng, used, fsAfter, club, bundleId } = ctx;
  const posts = [];
  const ci = compInfo(m);
  const stage = stageOf(fsAfter.fame).id;
  const stageF = 1 + (stage - 1) * 0.6;
  const res = result(m);
  const mood = m.played ? moodOf(m) : 'mixed';
  const regClub = REG.clubs.get(club.id) || null;
  const official = officialClubAccount(club, regClub);
  const showOfficial = state.settings?.officialPosts !== false && !ci.isIntl;
  const fan = club.national ? nationAccount(eco.nation) : fanAccount(club);
  const ha = homeAway(m, club.short);
  const id = (k) => `${bundleId}:s:${k}`;
  const importanceBase = (ci.isUCL ? 1.6 : ci.isEuro ? 1.2 : 1) * stageF;
  const mix = langMix(eco);
  const has = (t) => stories.some((s) => s.type === t);
  // The fan account's words: in Spanish (with a translation) when a Spanish-language national
  // fan account covers a national-team game, in English otherwise.
  const esFans = club.national && eco.nation.language === 'es';
  const flag = /^[A-Z]{2}$/.test(eco.nation.id) ? ` ${String.fromCodePoint(...[...eco.nation.id].map((c) => 0x1F1E6 + c.charCodeAt(0) - 65))}` : '';
  const fanSays = (key, bank, extra = {}) => {
    const vv = { ...v, flag, ...extra };
    const esKey = key.replace(/Nt$/, '');
    if (esFans && T_ES[esKey]) {
      const opts = T_ES[esKey].map((x) => (Array.isArray(x) ? x : x[v.he] || null)).filter(Boolean);
      const [es, en] = pickLine(rng, opts, used, `${esKey}-es`);
      return { text: fill(es, vv), lang: 'es', translation: fill(en, vv) };
    }
    return { text: fill(pickLine(rng, bank, used, key), vv) };
  };

  // ----- before -----
  if (m.played) {
    posts.push(mk({
      id: id('agg-lineup'), platform: 'x', phase: 'before', at: -62, account: FA.relayroom,
      text: fill(m.started ? 'Team news: {surname} starts for {club} against {opp}.' : '{surname} on the bench for {club} against {opp}.', v),
      metrics: xMetrics(rng, FA.relayroom.followers * 0.2, importanceBase),
    }));
  }
  if (showOfficial && m.started) {
    posts.push(mk({
      id: id('club-xi'), platform: 'x', phase: 'before', at: -60, account: { ...official, handle: official.handleX },
      text: fill('Our starting XI to face {opp}.', v), media: { kind: 'graphic', caption: 'Starting XI graphic' },
      metrics: xMetrics(rng, official.followersX * 0.3, 1),
    }));
  }
  if (stage >= 2 || club.tier === 'giant') {
    posts.push(mk({
      id: id('fan-pre'), platform: 'x', phase: 'before', at: -120, account: fan,
      ...fanSays(club.national ? 'fanPreNt' : 'fanPre', club.national ? T.fanPre.filter((t) => !t.includes('{club}')) : T.fanPre), metrics: xMetrics(rng, fan.followers, 1),
    }));
  }
  // Rumour: only from the fictional ITK account, only when a big performance or logged interest justifies it
  const saga = stories.find((s) => s.type === 'transfer-saga');
  const bigNight = m.goals.length >= 2 || (m.rating ?? 0) >= 8.5 || has('elite-young') || has('big-game');
  if ((saga && saga.facts.status === 'interest') || (stage >= 3 && bigNight && rng.chance(0.35))) {
    const target = saga ? { short: saga.facts.club } : bigClubFor(rng, club);
    if (target) {
      const text = fill(pickLine(rng, T.itk, used, 'itk'), { ...v, bigClub: target.short });
      posts.push(mk({ id: id('itk'), platform: 'x', phase: 'after', at: 75, rel: 'ft', account: FA.whisperline, text, rumor: true, metrics: xMetrics(rng, FA.whisperline.followers, 1.5) }));
      if (rng.chance(0.6)) {
        posts.push(mk({
          id: id('agg-itk'), platform: 'x', phase: 'after', at: 110, rel: 'ft', account: FA.relayroom, rumor: true,
          text: `Reports: ${target.short} monitoring ${v.surname} (via ${FA.whisperline.name}).`,
          metrics: xMetrics(rng, FA.relayroom.followers * 0.3, 2),
        }));
      }
    }
  }

  // ----- during: each logged goal and assist -----
  let seasonGoalNo = v.seasonGoals - m.goals.length;
  const goals = m.goals.slice().sort((a, b) => (a.min ?? 999) - (b.min ?? 999));
  goals.forEach((g, i) => {
    seasonGoalNo += 1;
    const at = g.min ?? 45 + i * 10;
    if (showOfficial) {
      posts.push(mk({
        id: id(`club-goal-${i}`), platform: 'x', phase: 'during', at, account: { ...official, handle: official.handleX },
        text: `GOAL! ${v.surname}${g.min != null ? ` ${g.min}'` : ''}${g.assist ? `, assisted by ${g.assist}` : ''}.`,
        metrics: xMetrics(rng, official.followersX * 0.25, 2 * importanceBase),
      }));
    }
    posts.push(mk({
      id: id(`stats-goal-${i}`), platform: 'x', phase: 'during', at: at + 1, account: FA.halfspace,
      text: `${v.surname}: ${ordinal(seasonGoalNo)} goal of the season${g.min != null ? `, ${minuteText(g.min)}` : ''}.${i === 2 ? ` Hat-trick at ${v.ageYD} old.` : ''}`,
      metrics: xMetrics(rng, FA.halfspace.followers, importanceBase * (i === 2 ? 3 : 1)),
    }));
    if (i === 0 || i === 2) {
      posts.push(mk({
        id: id(`fan-goal-${i}`), platform: 'x', phase: 'during', at: at + 2, account: fan,
        ...fanSays('fanLive', T.fanLive), metrics: xMetrics(rng, fan.followers, 1.5),
      }));
    }
    // r/soccer goal clip with one-word top comments
    if (ci.isUCL || ['giant', 'elite'].includes(club.tier) || stage >= 3) {
      posts.push(mk({
        id: id(`reddit-goal-${i}`), platform: 'reddit', phase: 'during', at: at + 1, account: { id: 'rsoccer', name: 'r/soccer', fictional: true, kind: 'community' },
        title: `${ha.home} vs ${ha.away}: ${v.surname} ${g.min != null ? `${g.min}'` : ''}`.trim(),
        flair: 'Media',
        metrics: { likes: Math.round(800 * importanceBase * rng.lognormal(0.7) * (i === 2 ? 3 : 1)) },
        comments: rng.sample(T.goalClip, 3).map((t) => ({ user: fanName(rng), text: t, likes: Math.round(rng.lognormal(1) * 300) })),
        communityNote: 'Simulated thread in a real community. Usernames and comments are fictional.',
      }));
    }
  });
  m.assists.forEach((a, i) => {
    if (i > 0) return;
    posts.push(mk({
      id: id(`fan-assist-${i}`), platform: 'x', phase: 'during', at: a.min ?? 60, account: fan,
      ...(esFans
        ? { text: fill(a.scorer ? `¡Qué pase de {surname} para ${a.scorer}!` : '¡Qué pase de {surname}!', v), lang: 'es', translation: fill(a.scorer ? `What a pass from {surname} for ${a.scorer}!` : 'What a pass from {surname}!', v) }
        : { text: fill(a.scorer ? 'What a ball from {surname} for ' + a.scorer + '.' : 'What a ball from {surname}.', v) }),
      metrics: xMetrics(rng, fan.followers, 1.2),
    }));
  });
  if (m.ht && m.played) {
    posts.push(mk({
      id: id('agg-ht'), platform: 'x', phase: 'during', at: 47, account: FA.relayroom,
      text: `HT: ${ha.home} ${m.home ? m.ht[0] : m.ht[1]}-${m.home ? m.ht[1] : m.ht[0]} ${ha.away}.`, metrics: xMetrics(rng, FA.relayroom.followers * 0.15, 1),
    }));
  }
  // r/soccer match thread for big games
  if (ci.isUCL || ['giant', 'elite'].includes(club.tier) || stage >= 3) {
    posts.push(mk({
      id: id('reddit-mt'), platform: 'reddit', phase: 'before', at: -55, account: { id: 'rsoccer', name: 'r/soccer', fictional: true, kind: 'community' },
      title: `Match Thread: ${ha.home} vs ${ha.away} | ${v.competition}`, flair: 'Match Thread',
      metrics: { likes: Math.round(300 * importanceBase * rng.lognormal(0.5)) },
      comments: m.played ? rng.sample(T.rsoccerLive, 3).map((t) => ({ user: fanName(rng), text: fill(t, v), likes: Math.round(rng.lognormal(1) * 120) })) : [],
      communityNote: 'Simulated thread in a real community: match threads open no earlier than an hour before kick-off. Usernames and comments are fictional.',
    }));
  }

  // ----- after -----
  if (showOfficial) {
    posts.push(mk({
      id: id('club-ft'), platform: 'x', phase: 'after', at: 1, rel: 'ft', account: { ...official, handle: official.handleX },
      text: `Full-time. ${ha.home} ${ha.hs}-${ha.as} ${ha.away}.`, metrics: xMetrics(rng, official.followersX * 0.25, res === 'W' ? 1.5 : 0.8),
    }));
    posts.push(mk({
      id: id('club-ig'), platform: 'instagram', phase: 'after', at: 30, rel: 'ft', account: { ...official, handle: official.handleIg },
      text: res === 'W' ? 'Three points.' : res === 'D' ? 'A point on the road.' : 'We go again.', media: { kind: 'carousel', caption: 'Match photos' },
      metrics: igMetrics(rng, official.followersIg, 0.006, res === 'W' ? 1.3 : 0.8),
      comments: makeComments(rng, used, mix, mood === 'neg' ? 'neg' : 'pos', 3, v),
    }));
  }
  if (ci.isUCL && m.motm && state.settings?.officialPosts !== false) {
    const ucl = REG.competitions.get('ucl');
    posts.push(mk({
      id: id('ucl-potm'), platform: 'instagram', phase: 'after', at: 12, rel: 'ft',
      account: { id: 'ucl', name: 'UEFA Champions League', handle: ucl.handles.instagram.handle, official: true, kind: 'official' },
      text: `Player of the Match: ${v.name}.`, media: { kind: 'photo', caption: 'Player of the Match graphic' },
      metrics: igMetrics(rng, ucl.handles.instagram.followers, 0.004, 1),
      comments: makeComments(rng, used, mix, 'pos', 3, v),
    }));
  }
  if (m.played) {
    posts.push(mk({
      id: id('agg-ft'), platform: 'x', phase: 'after', at: 2, rel: 'ft', account: FA.relayroom,
      text: `FT: ${ha.home} ${ha.hs}-${ha.as} ${ha.away}. ${v.surname}: ${v.perfLine}.`, metrics: xMetrics(rng, FA.relayroom.followers * 0.25, importanceBase),
    }));
    posts.push(mk({
      id: id('stats-ft'), platform: 'x', phase: 'after', at: 6, rel: 'ft', account: FA.halfspace,
      text: `${v.surname} (${v.ageYears}) v ${v.opp}: ${v.statLine}. Season: ${v.seasonLine.replace(' this season', '')}.`,
      metrics: xMetrics(rng, FA.halfspace.followers, importanceBase),
    }));
    const fanBank = mood === 'pos' ? T.fanPos : mood === 'neg' ? T.fanNeg : T.fanMixed;
    const nFans = stage >= 3 ? 2 : 1;
    for (let i = 0; i < nFans; i++) {
      const acct = i === 0 ? fan : { ...fan, id: `fan-u-${i}`, name: fanName(rng), handle: null, followers: Math.round(rng.lognormal(1) * 900), kind: 'fan' };
      const bank = club.national ? fanBank.filter((t) => !t.includes('{club}')) : fanBank;
      const said = i === 0 && esFans ? fanSays(mood === 'pos' ? 'fanPos' : mood === 'neg' ? 'fanNeg' : 'fanMixed', fanBank)
        : { text: fill(pickLine(rng, bank.length ? bank : fanBank, used, `fan-${mood}${club.national ? '-nt' : ''}`), v) };
      posts.push(mk({ id: id(`fan-ft-${i}`), platform: 'x', phase: 'after', at: 4 + i * 7, rel: 'ft', account: acct, ...said, metrics: xMetrics(rng, Math.max(acct.followers, 800), 1) }));
    }
    // What the player said: a sharp answer travels; walking past reporters gets noticed.
    const ivs = ctx.interviews || [];
    const fired = ivs.flatMap((i) => (i.picked || []).filter((p) => p.tone === 'fiery').map((p) => ({ p, i })))[0];
    const walkedIv = ivs.find((i) => i.status === 'walked');
    if (fired && stage >= 2) {
      const where = fired.i.kind === 'mixed' ? 'after the game' : `to ${fired.i.outletName}`;
      posts.push(mk({ id: id('quote-agg'), platform: 'x', phase: 'after', at: 55, rel: 'ft', account: FA.relayroom, text: `${v.surname} ${where}: "${fired.p.a}"`, metrics: xMetrics(rng, FA.relayroom.followers * 0.3, 2.2 * importanceBase) }));
      posts.push(mk({ id: id('quote-fan'), platform: 'x', phase: 'after', at: 70, rel: 'ft', account: fan, ...fanSays('fanFiery', T.fanFiery), metrics: xMetrics(rng, fan.followers, 1.4) }));
      const rq = rivalAccount(m.opponent);
      posts.push(mk({ id: id('quote-rival'), platform: 'x', phase: 'after', at: 85, rel: 'ft', account: rq, text: fill(pickLine(rng, T.rivalFiery, used, 'rivalFiery'), v), metrics: xMetrics(rng, rq.followers, 1.2) }));
    }
    if (walkedIv && stage >= 2) {
      posts.push(mk({ id: id('walk-agg'), platform: 'x', phase: 'after', at: 50, rel: 'ft', account: FA.relayroom, text: `${v.surname} walked through the mixed zone without speaking to reporters after ${res === 'L' ? 'the defeat to' : res === 'D' ? 'the draw with' : 'the win over'} ${m.opponent}.`, metrics: xMetrics(rng, FA.relayroom.followers * 0.25, 1.5 * importanceBase) }));
      posts.push(mk({ id: id('walk-fan'), platform: 'x', phase: 'after', at: 65, rel: 'ft', account: fan, ...fanSays('fanWalk', T.fanWalk), metrics: xMetrics(rng, fan.followers, 1) }));
    }
    // Rival supporters: when the opponent is a rival, or the player is big enough to attract them
    const derby = stories.find((s) => s.type === 'derby');
    if (derby || stage >= 3) {
      const rv = rivalAccount(m.opponent);
      posts.push(mk({ id: id('rival'), platform: 'x', phase: 'after', at: 15, rel: 'ft', account: rv, text: fill(pickLine(rng, mood === 'neg' ? T.rivalNeg : T.rival, used, `rival-${mood}`), v), metrics: xMetrics(rng, rv.followers, 1) }));
    }
    // Memes: hat-tricks, viral moments, misses and mistakes
    const vm = (ctx.viral || []).map((x) => x.moment);
    let memeBank = null;
    if (m.goals.length >= 3) memeBank = T.memeHatTrick;
    else if (vm.includes('miss')) memeBank = T.memeMiss;
    else if (vm.includes('blunder')) memeBank = T.memeBlunder;
    else if (vm.includes('celebration')) memeBank = T.memeCelebration;
    else if (vm.includes('skill') || vm.includes('screamer') || vm.includes('bicycle')) memeBank = T.memeSkill;
    else if (stage >= 3 && mood === 'pos' && rng.chance(0.4)) memeBank = T.memeGood;
    if (memeBank) {
      posts.push(mk({ id: id('meme-x'), platform: 'x', phase: 'after', at: 20, rel: 'ft', account: FA.stoppage, text: fill(pickLine(rng, memeBank, used, 'meme'), v), media: { kind: 'photo', caption: 'Meme image' }, metrics: xMetrics(rng, FA.stoppage.followers, vm.length ? 3 : 1.5) }));
    }
    // Your country's fans abroad
    if (!club.national && (eco.nation.depth >= 0.45 || stage >= 3)) {
      const na = nationAccount(eco.nation);
      const es = eco.nation.language === 'es';
      let text = null;
      if (m.goals.length >= 3) text = es ? `¡TRIPLETE de ${v.name}! Qué noche para ${eco.nation.id === 'DO' ? 'el fútbol dominicano 🇩🇴' : 'nuestro fútbol'}` : `Hat-trick for ${v.name}! What a night.`;
      else if (m.goals.length) text = es ? `¡Gol de ${v.name} con ${esClub(club)}!${eco.nation.id === 'DO' ? ' 🇩🇴' : ''}` : `${v.name} scores for ${club.short}!`;
      else if (eco.nation.depth >= 0.85) text = es ? `${v.name} jugó ${m.minutes} minutos con ${esClub(club)} ante ${m.opponent}.` : `${v.name} played ${m.minutes} minutes for ${club.short} against ${m.opponent}.`;
      if (text) posts.push(mk({ id: id('nation'), platform: 'x', phase: 'after', at: 8, rel: 'ft', account: na, text, lang: es ? 'es' : 'en', translation: es ? nationTranslation(m, v, club, eco) : null, metrics: xMetrics(rng, na.followers, eco.nation.depth >= 0.85 ? 3 : 1) }));
    }
    // Reddit post-match thread
    if (ci.isUCL || ['giant', 'elite'].includes(club.tier) || stage >= 3) {
      const bank = mood === 'neg' ? T.rsoccerPostNeg : T.rsoccerPost;
      posts.push(mk({
        id: id('reddit-pmt'), platform: 'reddit', phase: 'after', at: 3, rel: 'ft', account: { id: 'rsoccer', name: 'r/soccer', fictional: true, kind: 'community' },
        title: `[Post Match Thread] ${ha.home} ${ha.hs}-${ha.as} ${ha.away} (${v.competition})`, flair: 'Post Match Thread',
        metrics: { likes: Math.round(600 * importanceBase * rng.lognormal(0.5)) },
        comments: rng.sample(club.national ? bank.filter((t) => !t.includes('{club}')) : bank, 4).map((t) => ({ user: fanName(rng), flair: rng.pick([club.short, m.opponent, 'Neutral']), text: fill(t, v), likes: Math.round(rng.lognormal(1) * 200) })),
        communityNote: 'Simulated thread in a real community. Post-match threads carry line-ups, stats and scorers. Usernames and comments are fictional.',
      }));
    }
    // YouTube
    if (stage >= 3 || (ci.isUCL && (m.goals.length || m.motm))) {
      posts.push(mk({
        id: id('yt-tactics'), platform: 'youtube', phase: 'next', at: 900, rel: 'ft', account: FA.pressingtrap,
        title: has('overhyped') ? `Is ${v.surname} overhyped? (An honest look at the numbers)` : `How ${v.surname} broke down ${v.opp} | Tactical analysis`,
        metrics: { views: Math.round(FA.pressingtrap.followers * rng.float(0.1, 0.6) * rng.lognormal(0.6)), likes: 0 },
      }));
    }
    if (['giant', 'elite', 'big'].includes(club.tier) && (stage >= 2 || m.goals.length)) {
      const pod = fanChannel(club);
      const verdict = mood === 'pos' ? 'ELITE' : mood === 'neg' ? 'worrying' : 'mixed';
      posts.push(mk({
        id: id('yt-fans'), platform: 'youtube', phase: 'after', at: 60, rel: 'ft', account: pod,
        title: `${ha.home} ${ha.hs}-${ha.as} ${ha.away} | ${v.surname} ${verdict}? | Post-match reaction`,
        metrics: { views: Math.round(pod.followers * rng.float(0.15, 0.5) * rng.lognormal(0.5)), likes: 0 },
      }));
    }
    // TikTok edits: only when there is something to edit
    const editWorthy = m.goals.length >= 2 || vm.length || (m.moments || []).some((x) => ['skill', 'screamer', 'bicycle', 'celebration'].includes(x));
    if (editWorthy) {
      const viral = vm.length > 0;
      posts.push(mk({
        id: id('tt-edit'), platform: 'tiktok', phase: 'next', at: 300, rel: 'ft', account: FA.ninetyedits,
        text: `${v.surname} vs ${v.opp} #football #${v.surname.replace(/\s+/g, '')}`,
        media: { kind: 'video', caption: 'Edit with music' },
        metrics: { views: Math.round(FA.ninetyedits.followers * (viral ? rng.float(1.5, 6) : rng.float(0.05, 0.6)) * rng.lognormal(0.8)), likes: 0 },
        viral,
      }));
    }
    if (vm.includes('celebration')) {
      posts.push(mk({
        id: id('tt-trend'), platform: 'tiktok', phase: 'next', at: 1440, rel: 'ft', account: FA.stoppage,
        text: `The ${v.surname} celebration is everywhere. #${v.surname.replace(/\s+/g, '')}Celebration`,
        media: { kind: 'video', caption: 'Trend compilation' },
        metrics: { views: Math.round(FA.stoppage.followers * rng.float(1, 4) * rng.lognormal(0.7)), likes: 0 },
        viral: true,
      }));
    }
    if (vm.includes('miss') || vm.includes('blunder')) {
      posts.push(mk({
        id: id('tt-meme'), platform: 'tiktok', phase: 'after', at: 90, rel: 'ft', account: FA.stoppage,
        text: fill(vm.includes('miss') ? 'How did {surname} miss this 😭' : 'This one will be replayed for years 😭', v),
        media: { kind: 'video', caption: 'Clip' },
        metrics: { views: Math.round(FA.stoppage.followers * rng.float(0.8, 3) * rng.lognormal(0.7)), likes: 0 },
        viral: true,
      }));
    }
  }

  // Simulated UCL Today debate travels: fictional fans react to the simulated broadcast, without quoting real people
  if (ctx.ucltDebate && stage >= 2) {
    posts.push(mk({
      id: id('ucl-today-react'), platform: 'x', phase: 'after', at: 70, rel: 'ft', account: { ...fan, id: 'fan-neutral', name: fanName(rng), handle: null, followers: 2300 },
      text: fill(rng.pick([
        'The UCL Today panel arguing about {surname} for ten minutes is the best thing on TV tonight.',
        'UCL Today did a whole segment on {surname}. We are so back.',
        'Watching the UCL Today debate about {surname} like it is a tennis match.',
      ]), v),
      note: 'Reacts to the simulated UCL Today episode in this companion.',
      metrics: xMetrics(rng, 9000, 2),
    }));
  }

  // Supporters' group after heavy defeats
  if (m.played && res === 'L' && m.score[1] - m.score[0] >= 3) {
    const sup = supportersAccount(club);
    posts.push(mk({ id: id('sup'), platform: 'x', phase: 'after', at: 45, rel: 'ft', account: sup, text: `Unacceptable tonight. The travelling fans deserved far more than that. ${v.club} need answers.`, metrics: xMetrics(rng, sup.followers, 1) }));
  }
  return posts;
}

function nationTranslation(m, v, club, eco) {
  if (m.goals.length >= 3) return `Hat-trick for ${v.name}! What a night for ${eco.nation.id === 'DO' ? 'Dominican football' : 'our football'}.`;
  if (m.goals.length) return `Goal for ${v.name} with ${club.short}!`;
  return `${v.name} played ${m.minutes} minutes for ${club.short} against ${m.opponent}.`;
}

// Newspaper front pages relayed by the aggregator the next morning.
export function relayFrontPages(ctx, articles) {
  const { rng, bundleId } = ctx;
  const fronts = articles.filter((a) => a.kind === 'frontpage' || a.kind === 'national').slice(0, 2);
  return fronts.map((a, i) => mk({
    id: `${bundleId}:s:relay-${i}`, platform: 'x', phase: 'next', at: 620 + i * 5, rel: 'ft', account: FA.relayroom,
    text: `Tomorrow's ${a.outletName}: "${a.headline}"${a.headlineEn && a.lang !== 'en' ? ` (${a.headlineEn})` : ''}`,
    media: { kind: 'photo', caption: 'Front page (simulated)' },
    metrics: xMetrics(rng, FA.relayroom.followers * 0.2, 1.5),
  }));
}

// ---------- the player's own posts ----------
export function playerPostOutcome(ctx, p) {
  const { rng, fs, m, eco, vars: v, sameDayIndex = 0 } = ctx;
  const t = POST_TYPES[p.type] || POST_TYPES.carousel;
  const platform = t.platforms.includes(p.platform) ? p.platform : t.platforms[0];
  const followers = fs.followers[platform === 'x' ? 'x' : platform] || fs.followers.instagram;
  let situation = 'none';
  if (m) {
    const res = result(m);
    const big = m.goals.length >= 2 || (m.goals.length && m.assists.length) || (m.rating ?? 0) >= 8.3;
    situation = res === 'L' ? 'loss' : big ? 'big' : res === 'W' ? 'win' : 'draw';
  }
  const fit = t.fit[situation];
  const repeat = sameDayIndex === 0 ? 1 : sameDayIndex === 1 ? REG.fame.postRepeatPenalty.second : REG.fame.postRepeatPenalty.third;
  const rate = engagementRate(followers) * (platform === 'x' ? 0.35 : platform === 'tiktok' ? 1.4 : 1);
  const draw = rng.lognormal(0.55);
  const likes = Math.max(3, Math.round(followers * rate * fit * repeat * draw));
  const viral = draw * fit > 2.6 && rng.chance(0.5);
  const views = platform === 'tiktok' || p.type === 'reel' ? Math.round(likes * rng.float(8, 20) * (viral ? 4 : 1)) : null;
  const gain = Math.round(likes * 0.02 * (viral ? 3 : 1));
  const effects = { followers: { [platform === 'x' ? 'x' : platform]: gain } };
  let mood = situation === 'loss' ? 'neg' : 'pos';
  const extra = [];
  if (situation === 'loss' && (p.type === 'carousel' || p.type === 'reel' || p.type === 'offpitch')) {
    effects.sentiment = -0.05;
    extra.push(...(CMT[eco.league.language]?.celebrateAfterLoss || CMT.en.celebrateAfterLoss));
  }
  if (p.type === 'thanks' && situation === 'loss') effects.sentiment = 0.03;
  if (t.controversy) {
    effects.controversy = situation === 'loss' ? 0.12 : 0.08;
    effects.sentiment = (effects.sentiment || 0) + (situation === 'big' ? 0.01 : -0.05);
    effects.fame = situation === 'big' ? 1 : 0.3;
  }
  if (p.type === 'national') effects.sentiment = (effects.sentiment || 0) + 0.01 * (eco.nation.depth >= 0.85 ? 3 : 1);
  if (viral) effects.fame = (effects.fame || 0) + 1.2;
  const mix = langMix(eco);
  return mk({
    id: `post:${p.id}`, platform, phase: 'after', at: p.at ?? 90, rel: 'ft',
    account: { id: 'player', name: v.name, handle: null, player: true, followers },
    text: p.caption || t.suggest[0], postType: p.type, media: { kind: p.type === 'reel' || platform === 'tiktok' ? 'video' : p.type === 'carousel' ? 'carousel' : 'photo', caption: t.label },
    metrics: { likes, comments: Math.round(likes * 0.012), views }, viral,
    comments: makeComments(rng, null, mix, mood, 4, v, extra),
    effects, followerGain: gain, situation,
    reach: viral ? 'viral' : draw * fit * repeat >= 1.5 ? 'high' : draw * fit * repeat <= 0.6 ? 'low' : 'normal',
    why: `${t.label} after ${situation === 'none' ? 'no match' : situation === 'big' ? 'a big game' : `a ${situation}`}: fit x${fit.toFixed(2)}${repeat < 1 ? `, posted again the same day x${repeat}` : ''}. Quality and timing matter more than how often you post.`,
  });
}
