// The media world, rebuilt from the career log in date order. Same career in, same world out:
// every generator draws from its own seeded stream, so answering one interview changes the
// coverage that quotes it, not unrelated posts elsewhere.
import { rngFor } from './rng.js';
import { REG } from './registry.js';
import {
  sortedEntries, clubAt, compInfo, ageAt, nationInfo, seasonOf, computeStats, migrate, mediaName, pronouns, roleGroup, kickoffMinutes, isEvening } from './career.js';
export { kickoffMinutes };
import { initialFame, applyMatch, applyEvent, applyEffects, stageOf } from './fame.js';
import { ecosystem } from './context.js';
import { matchStorylines, preMatchStorylines, preMatchView } from './storylines.js';
import { newMemory, resolveClaims } from './memory.js';
import { matchVars, nationalTeam, seasonNumbers } from './phrases.js';
import { matchInterviews, featureInterview, pressConference, TOPIC_KEYS, NIGHT_CAP } from './interviews.js';
import { ucltPre, ucltHalfTime, ucltPost, golazoCutIns, ukUclCoverage, motd, mnf, espnFc, chiringuito, eventBroadcasts, noteAired } from './broadcast.js';
import { matchArticles, eventArticles } from './news.js';
import { matchSocial, relayFrontPages, playerPostOutcome } from './social.js';
import { replyEffects, replyPosts } from './threads.js';
import { liveCommentary, buildTimeline } from './matchday.js';
import { incidentsOf, falloutEffects, falloutCoverage, talkFacts, stillTalking } from './fallout.js';
import { nextFixture } from './calendar.js';
import { officialClubAccount, FICTIONAL, nationAccount, fanAccount } from './fictional.js';
import { SIM, ACCOUNT_SIM_POST, ACCOUNT_FICTIONAL, RUMOR, SIM_BROADCAST_NOTE } from './labels.js';
import { daysBetween, parseDate, pickLine, fill, theyAgree, dayWords } from './util.js';

const PERSONAL_GAP_DAYS = 120; // a pundit's personal anecdote is not repeated within four months
const COLUMN_GAP_DAYS = 75; // a columnist writes about the same player at most every couple of months
const ANALYSIS_GAP_DAYS = 21; // a beat writer's analysis piece on the player at most every three weeks
const gapFor = (k) => (k === 'the-athletic' ? ANALYSIS_GAP_DAYS : COLUMN_GAP_DAYS);

// Minutes since the epoch (UTC, used only for ordering the feed): kick-off-relative items are
// placed around kick-off; full-time-relative ones from an estimated final whistle (+110).
export function stamp(date, phase, at, rel, ko = 16 * 60) {
  const day = parseDate(date).getTime() / 60000;
  if (phase === 'event') return day + 12 * 60 + (at || 0);
  if (rel === 'ft') return day + ko + 110 + (at || 0);
  return day + ko + (at || 0);
}

export function capNight(eff) {
  const out = { ...eff };
  for (const [k, [lo, hi]] of Object.entries(NIGHT_CAP)) if (out[k] != null) out[k] = Math.min(hi, Math.max(lo, out[k]));
  return out;
}

function sumEffects(list) {
  const out = {};
  for (const eff of list) {
    for (const [k, val] of Object.entries(eff || {})) {
      if (k === 'followers') {
        out.followers = out.followers || {};
        for (const [p, n] of Object.entries(val)) out.followers[p] = (out.followers[p] || 0) + n;
      } else out[k] = (out[k] || 0) + val;
    }
  }
  return out;
}

// The club puts the player up for the pre-match press conference. UEFA requires one player
// with the head coach the day before a Champions League game; clubs usually send a senior
// player, so a young one is chosen only now and then, more often the bigger they are.
export function pressSelected(state, m, fs, stories, lastPresser = null) {
  if (state.choices?.[`${m.id}:presser`]) return true;
  const ci = compInfo(m);
  const stage = stageOf(fs.fame).id;
  let p = stage >= 5 ? 0.4 : stage >= 4 ? 0.25 : stage >= 3 ? 0.12 : 0;
  if (stage >= 3 && stories.some((s) => ['new-club', 'transfer-saga', 'national-wave'].includes(s.type))) p += 0.12;
  if (!ci.isUCL) p *= 0.3;
  if (lastPresser && daysBetween(lastPresser, m.date) < 30) p *= 0.3;
  return rngFor(state.seed, m.id, 'presser').chance(p);
}

function snapshot(fs) {
  return { fame: fs.fame, rep: fs.rep, sentiment: fs.sentiment, controversy: fs.controversy, followers: { ...fs.followers }, stage: stageOf(fs.fame) };
}

function seasonStatsOf(played) {
  const by = new Map();
  for (const m of played) {
    const s = seasonOf(m.date);
    if (!by.has(s)) by.set(s, []);
    by.get(s).push(m);
  }
  return [...by.entries()].map(([season, ms]) => ({ season, ...computeStats(ms) }));
}

const weekdayOk = (d) => {
  const wd = parseDate(d).getUTCDay();
  return wd >= 1 && wd <= 5;
};

export function buildWorld(rawState) {
  const state = migrate(rawState);
  const entries = sortedEntries(state);
  let fs = initialFame(state);
  const startFame = snapshot(fs);
  const mem = newMemory();
  const used = new Map();
  const columnsAt = new Map();
  const personalAt = new Map();
  const bundles = [];
  const played = [];
  const eventsSoFar = [];
  let currentClub = state.club;
  const featureSeasons = new Set();
  let lastLarguero = null;
  let lastPresser = null;
  // Topic questions (critics, home country, new club...) asked at each of the last two games.
  const recentTopics = [];
  // What the player said or did that people kept talking about (engine/fallout.js), and a media
  // ban the club imposed after something explosive, served at the next game.
  const talk = [];
  let mediaBan = null;
  const remember = (incidents, date, opp) => {
    for (const x of incidents) if (x.heat >= 2 || x.kind === 'walkout') talk.push({ date, opp, kind: x.kind, ivKind: x.ivKind || null, heat: x.heat, topics: x.topics, quote: x.quote || '' });
  };

  for (const en of entries) {
    if (en.kind === 'event') {
      const e = en.item;
      const fromClub = currentClub;
      if (e.type === 'transfer') {
        currentClub = e.to;
        e.fromShort = fromClub.short;
      }
      const nat = nationInfo(state);
      const res = applyEvent(fs, e, { fromTier: fromClub.tier, nationDepth: nat.depth });
      const eco = ecosystem(state, e.date, res.fs, {});
      const v = eventVars(state, e, eco, played, fromClub);
      const ctx = { state, e, eco, vars: v, v, used, fromClub, bundleId: e.id, priorEvents: [...eventsSoFar] };
      const articles = eventArticles({ ...ctx, rng: rngFor(state.seed, e.id, 'articles') });
      const episodes = eventBroadcasts({ ...ctx, rng: rngFor(state.seed, e.id, 'broadcast') });
      const social = eventSocial({ ...ctx, rng: rngFor(state.seed, e.id, 'social') });
      let fsNext = res.fs;
      const ownPosts = (state.posts || []).filter((p) => p.ref === e.id).map((p, i) => {
        const o = playerPostOutcome({ rng: rngFor(state.seed, p.id), fs: fsNext, m: null, eco, vars: v, sameDayIndex: i }, p);
        fsNext = applyEffects(fsNext, o.effects);
        return o;
      });
      // The player's replies on this news: heated ones are fallout, as after a game; kind ones
      // win a little goodwill.
      const replies = (state.replies || []).filter((r) => r.ref === e.id);
      const incidents = incidentsOf([], replies);
      fsNext = applyEffects(fsNext, falloutEffects(incidents, fsNext.followers));
      fsNext = applyEffects(fsNext, replyEffects(replies));
      const fo = falloutCoverage({ state, m: null, v, club: currentClub, bundleId: e.id }, incidents);
      remember(incidents, e.date, '');
      eventsSoFar.push(e);
      const all = [...social, ...ownPosts, ...fo.posts];
      all.push(...replyPosts({ state, b: { id: e.id, kind: 'event', date: e.date, vars: v, club: currentClub, fameAfter: snapshot(fsNext) }, social: all }, replies));
      articles.push(...fo.articles);
      for (const x of [...articles, ...episodes, ...all]) x.ts = stamp(e.date, 'event', x.at || 0);
      bundles.push({
        kind: 'event', id: e.id, date: e.date, event: e, club: currentClub, fromClub, eco, vars: v,
        fameBefore: snapshot(fs), fameAfter: snapshot(fsNext), delta: { ...res.delta, fame: +(fsNext.fame - fs.fame).toFixed(2) },
        articles, episodes, social: all, interviews: [], stories: [], timeline: null,
        incidents, notices: [...fo.notices, ...apologyNotice(e.id, replies, incidents)], trending: fo.trending,
      });
      fs = fsNext;
      continue;
    }

    const m = en.item;
    const ci = compInfo(m);
    const playerClub = clubAt(state, m.date);
    const nation = nationInfo(state);
    // At internationals the side the player represents is the national team.
    const club = ci.isIntl ? nationalTeam(nation) : playerClub;
    const age = ageAt(state, m.date);
    const season = seasonOf(m.date);
    const history = [...played, m];
    const seasonMatches = history.filter((x) => seasonOf(x.date) === season);
    const lgLevel = REG.leagues.get(playerClub.league)?.level || 1;
    const clubGoalsBefore = played.filter((x) => !compInfo(x).isIntl && clubAt(state, x.date).id === playerClub.id).reduce((t, x) => t + x.goals.length, 0);
    const callups = eventsSoFar.filter((x) => x.type === 'callup' && x.team === 'senior').length;
    const fsBefore = fs;
    const R = (name) => rngFor(state.seed, m.id, name);

    // ----- before kick-off: the world as it stood, with no knowledge of tonight -----
    const ecoBefore = ecosystem(state, m.date, fsBefore, { ucl: ci.isUCL, international: ci.isIntl });
    const preStories = preMatchStorylines(state, m, played, fsBefore, eventsSoFar);
    const mPre = preMatchView(m);
    const vPre = matchVars(state, mPre, { club, playerClub, history: played, seasonMatches: played.filter((x) => seasonOf(x.date) === season), age, nation, stories: preStories, eco: ecoBefore, callups });
    const recentColumns = new Set([...columnsAt.entries()].filter(([k, d]) => daysBetween(d, m.date) < gapFor(k)).map(([k]) => k));
    const usedPersonal = new Set([...personalAt.entries()].filter(([, d]) => daysBetween(d, m.date) < PERSONAL_GAP_DAYS).map(([k]) => k));
    const flags = {};
    // spoken: lines said on this matchday, before and after the game, so no one repeats a sentence.
    const common = { state, ci, club, playerClub, used, mem, bundleId: m.id, age, flags, usedPersonal, recentColumns, clubGoalsBefore, appsBefore: played.filter((x) => x.played).length, spoken: new Set() };
    const pre = ucltPre({ ...common, m: mPre, eco: ecoBefore, v: vPre, vars: vPre, stories: preStories, stage: stageOf(fsBefore.fame).id, fsAfter: fsBefore, rng: R('uclt-pre') });
    // Still being talked about from the last fortnight; a media ban from last time is served now.
    const recentTalk = stillTalking(talk, m.date);
    const ban = mediaBan && !ci.isIntl && daysBetween(mediaBan.date, m.date) <= 30 ? mediaBan : null;
    if (!ci.isIntl) mediaBan = null;
    const presser = m.played && !ban && pressSelected(state, m, fsBefore, preStories, lastPresser) ? pressConference({ ...common, m, rng: R('presser'), recentFallout: recentTalk }) : null;
    if (presser) lastPresser = m.date;

    // ----- the match: fame, storylines, and the panel's predictions settled -----
    const fameRes = applyMatch(fsBefore, m, { years: age?.years ?? 22, clubTier: club.tier, leagueLevel: lgLevel, nationDepth: nation.depth, rng: R('fame') });
    const stories = matchStorylines(state, m, history, fsBefore, fameRes.fs, eventsSoFar);
    const eco = ecosystem(state, m.date, fameRes.fs, { ucl: ci.isUCL, international: ci.isIntl });
    const v = matchVars(state, m, { club, playerClub, history, seasonMatches, age, nation, stories, eco, callups });
    const resolvedNow = resolveClaims(mem, m);
    const stage = stageOf(fameRes.fs.fame).id;
    const base = { ...common, m, eco, v, vars: v, stories };

    // ----- after: interviews by the access rules, then everything that quotes them -----
    // Reporters bring up the critics while the doubts are fresh (aired in the last three weeks),
    // not at every game until the claim is settled.
    const openDoubts = mem.claims.filter((c) => c.status === 'open' && ['goal-vs-top', 'consistency'].includes(c.test.type) && c.date && daysBetween(c.date, m.date) <= 21).length;
    const interviews = matchInterviews({ ...base, rng: R('interviews'), fsAfter: fameRes.fs, openDoubts, recentAsked: new Set(recentTopics.flat()), recentFallout: recentTalk, mediaBan: !!ban });
    if (m.played) {
      recentTopics.push(interviews.flatMap((iv) => iv.questions.map((q) => q.id)).filter((id) => TOPIC_KEYS.has(id.split('-')[0])));
      if (recentTopics.length > 2) recentTopics.shift();
    }
    if (presser) interviews.unshift(presser);
    let feature = null;
    const featureNight = m.goals.length >= 2 || m.motm;
    if (eco.league.id === 'pl' && !ci.isIntl && stage >= 4 && featureNight && !featureSeasons.has(season)) {
      feature = featureInterview({ ...base }, 'football-interview');
      featureSeasons.add(season);
    } else if (eco.league.id === 'laliga' && !ci.isIntl && stage >= 3 && featureNight && weekdayOk(m.date) && (!lastLarguero || daysBetween(lastLarguero, m.date) >= 60)) {
      feature = featureInterview({ ...base }, 'larguero');
      lastLarguero = m.date;
    }
    if (feature) interviews.push(feature);
    let fsAfter = applyEffects(fameRes.fs, capNight(sumEffects(interviews.map((i) => i.effects))));
    // What the player said that the world will not let go: its own effects, on top of the tone's.
    const replies = (state.replies || []).filter((r) => r.ref === m.id);
    const incidents = incidentsOf(interviews, replies);
    fsAfter = applyEffects(fsAfter, falloutEffects(incidents, fsAfter.followers));
    fsAfter = applyEffects(fsAfter, replyEffects(replies));

    const after = { ...base, stage, fsAfter, fsBefore, interviews, resolvedNow, incidents };
    const on = (name) => ({ ...after, rng: R(name) });
    const episodes = [
      pre,
      ucltHalfTime(on('uclt-ht')),
      golazoCutIns(on('golazo')),
      ucltPost(on('uclt-post')),
      ukUclCoverage(on('uk-ucl')),
      motd(on('motd')),
      mnf(on('mnf')),
      espnFc(on('espnfc')),
      chiringuito(on('chiringuito')),
    ].filter(Boolean);
    if (feature) episodes.push(featureEpisode(feature, m));
    // Who talked about the player on air tonight, so later shows know what was said before.
    noteAired(mem, episodes, m.date);

    const articles = matchArticles({ ...on('articles'), ucltDebate: flags.ucltDebate });
    for (const a of articles) {
      if (['jonathan-wilson', 'sid-lowe'].includes(a.byline)) columnsAt.set(a.byline, m.date);
      if (a.outlet === 'the-athletic' && a.kind === 'analysis') columnsAt.set('the-athletic', m.date);
    }
    for (const id of usedPersonal) if (!personalAt.has(id) || daysBetween(personalAt.get(id), m.date) >= PERSONAL_GAP_DAYS) personalAt.set(id, m.date);

    const social = [
      ...matchSocial({ ...on('social'), viral: fameRes.fs.viral.filter((x) => x.matchId === m.id), ucltDebate: flags.ucltDebate }),
      ...relayFrontPages(on('relay'), articles),
    ];
    const ownPosts = (state.posts || []).filter((p) => p.ref === m.id).map((p, i) => {
      const o = playerPostOutcome({ rng: rngFor(state.seed, p.id), fs: fsAfter, m, eco, vars: v, sameDayIndex: i }, p);
      fsAfter = applyEffects(fsAfter, o.effects);
      return o;
    });
    const fo = falloutCoverage({ state, m, v, club, bundleId: m.id }, incidents);
    articles.push(...fo.articles);
    if (incidents.some((x) => x.heat >= 3) && !ci.isIntl) mediaBan = { date: m.date, opp: m.opponent };
    remember(incidents, m.date, m.opponent);
    const notices = [...fo.notices, ...apologyNotice(m.id, replies, incidents)];
    if (ban) notices.unshift({ id: `${m.id}:f:n-served`, kind: 'served', title: 'Kept away from the media', text: `After your comments at ${ban.opp}, the club kept you away from the written press${presser === null ? ' and the press room' : ''} for this game.`, labels: [SIM] });
    const allSocial = [...social, ...ownPosts, ...fo.posts];
    // A fan the player answered posts a screenshot of the reply.
    allSocial.push(...replyPosts({ state, b: { id: m.id, kind: 'match', date: m.date, match: m, vars: v, club, fameAfter: snapshot(fsAfter) }, social: allSocial }, replies));
    const commentary = m.played ? liveCommentary(base) : null;
    const timeline = buildTimeline(base, { episodes, interviews, articles, social: allSocial, commentary });
    const ko = kickoffMinutes(m);
    for (const x of [...episodes, ...interviews, ...articles, ...allSocial]) x.ts = stamp(m.date, x.phase, x.at, x.rel, ko);

    bundles.push({
      kind: 'match', id: m.id, date: m.date, match: m, club, playerClub, eco, ecoBefore, season, stories, preStories, vars: v,
      fameBefore: snapshot(fsBefore), fameAfter: snapshot(fsAfter),
      delta: { ...fameRes.delta, fame: +(fsAfter.fame - fsBefore.fame).toFixed(2) }, perf: fameRes.perf, exposure: fameRes.exposure,
      episodes, articles, social: allSocial, interviews, commentary, timeline,
      incidents, notices, trending: fo.trending, talkBefore: talkFacts(recentTalk),
      claimsResolved: resolvedNow.map((c) => ({ ...c })),
      claimsMade: mem.claims.filter((c) => c.matchId === m.id).map((c) => ({ ...c })),
    });
    fs = fsAfter;
    played.push(m);
  }

  // A player who uses they/them: correct verb agreement in every generated line, including the
  // few written as plain template strings.
  if (state.player.pronoun === 'they') for (const b of bundles) theyPass(b);
  // After an afternoon kick-off nobody says "tonight".
  for (const b of bundles) if (b.match && !isEvening(b.match)) textPass(b, dayWords);

  const lastDate = entries.length ? entries[entries.length - 1].date : state.createdAt;
  return {
    state,
    bundles,
    fame: fs,
    startFame,
    memory: mem,
    talk,
    mediaBan,
    used,
    ecosystem: ecosystem(state, lastDate, fs, {}),
    stats: computeStats(played),
    seasonStats: seasonStatsOf(played),
    lastDate,
  };
}

const TEXT_KEYS = new Set(['text', 'textEn', 'title', 'headline', 'headlineEn', 'translation', 'a', 'q']);
// Apply a wording fix to every generated line of a bundle.
function textPass(x, fix) {
  if (Array.isArray(x)) x.forEach((y) => textPass(y, fix));
  else if (x && typeof x === 'object') {
    for (const [k, val] of Object.entries(x)) {
      // live: the player's own answers, shown as typed.
      if (k === 'state' || k === 'match' || k === 'event' || k === 'eco' || k === 'ecoBefore' || k === 'vars' || k === 'live') continue;
      if (typeof val === 'string' && TEXT_KEYS.has(k)) x[k] = fix(val);
      else if (k === 'body' && Array.isArray(val)) x[k] = val.map((t) => (typeof t === 'string' ? fix(t) : t));
      else if (k === 'quotes' && Array.isArray(val)) x[k] = val.map((t) => fix(t));
      else if (typeof val === 'object') textPass(val, fix);
    }
  }
}
const theyPass = (x) => textPass(x, theyAgree);

// Saying sorry in the replies: most people accept it (career simulation; nobody is quoted).
function apologyNotice(bundleId, replies, incidents) {
  if (!replies.some((r) => r.apology && !r.deleted)) return [];
  const stir = incidents.some((x) => x.heat >= 2);
  return [{ id: `${bundleId}:r:n-apology`, kind: 'apologised', title: 'You apologised', text: stir ? 'Most fans accepted the apology, and the story is starting to die down.' : 'Fans appreciated the apology.', labels: [SIM] }];
}

function eventVars(state, e, eco, played, fromClub) {
  const season = seasonOf(e.date);
  const st = computeStats(played.filter((m) => seasonOf(m.date) === season));
  // In the summer the new season has no games yet: transfer reports quote the one just finished.
  const prev = played.filter((m) => seasonOf(m.date) < season);
  const lastSeason = prev.length ? seasonOf(prev.at(-1).date) : null;
  const stPrev = lastSeason ? computeStats(played.filter((m) => seasonOf(m.date) === lastSeason)) : null;
  const group = roleGroup(state.player.position);
  const seasonSummary = st.apps || !stPrev ? `${seasonNumbers(st, group)} this season` : `${seasonNumbers(stPrev, group)} last season`;
  const club = clubAt(state, e.date);
  const age = ageAt(state, e.date);
  return {
    ...pronouns(state),
    name: state.player.name,
    surname: mediaName(state),
    first: state.player.name.split(/\s+/)[0],
    club: (e.type === 'transfer' ? fromClub : club).short,
    clubFull: club.name,
    ageYears: age?.years ?? '',
    seasonLine: `${seasonNumbers(st, group)} this season`,
    seasonSummary,
    nation: eco.nation.name,
    demonym: eco.nation.demonym,
    art: state.player.pronoun === 'she' ? 'la dominicana' : 'el dominicano',
    Art: state.player.pronoun === 'she' ? 'La dominicana' : 'El dominicano',
  };
}

function eventSocial(ctx) {
  const { state, e, eco, v, rng, fromClub } = ctx;
  const out = [];
  const mk = (b) => ({ labels: b.rumor ? [SIM, RUMOR] : [SIM], accountLabel: b.account.official ? ACCOUNT_SIM_POST : ACCOUNT_FICTIONAL, ...b });
  const relay = FICTIONAL.find((a) => a.id === 'relayroom');
  const itk = FICTIONAL.find((a) => a.id === 'whisperline');
  const official = state.settings?.officialPosts !== false;
  const id = (k) => `${e.id}:s:${k}`;
  const xm = (f, imp = 1) => {
    const likes = Math.max(3, Math.round(f * 0.004 * imp * rng.lognormal(0.6)));
    return { likes, reposts: Math.round(likes * 0.15), replies: Math.round(likes * 0.05), views: Math.round(likes * 60) };
  };
  const clubPost = (club, platform, at, text, imp, extra = {}) => {
    const acct = officialClubAccount(club, REG.clubs.get(club.id));
    const followers = platform === 'instagram' ? acct.followersIg : acct.followersX;
    const { key = 'club', ...rest } = extra;
    out.push(mk({ id: id(`${key}-${club.id}`), platform, phase: 'event', at, account: { ...acct, handle: platform === 'instagram' ? acct.handleIg : acct.handleX }, text, metrics: xm(followers * 0.3, imp), ...rest }));
  };
  if (e.type === 'bid') {
    const club = e.club?.short || 'A club';
    if (e.status === 'interest') {
      out.push(mk({ id: id('itk'), platform: 'x', phase: 'event', at: 0, account: itk, rumor: true, text: `${club} are keeping tabs on ${v.surname}. Watch this space.`, metrics: xm(itk.followers, 2) }));
      if (rng.chance(0.5)) out.push(mk({ id: id('relay-itk'), platform: 'x', phase: 'event', at: 40, account: relay, rumor: true, text: `Reports: ${club} monitoring ${v.surname} (via ${itk.name}).`, metrics: xm(relay.followers * 0.3, 1.5) }));
    } else {
      const verb = { bid: 'have made a bid for', rejected: 'have had a bid rejected for', accepted: 'have had a bid accepted for' }[e.status];
      out.push(mk({ id: id('relay'), platform: 'x', phase: 'event', at: 30, account: relay, text: `Reports: ${club} ${verb} ${v.surname}${e.fee ? ` (${e.fee})` : ''}.`, metrics: xm(relay.followers * 0.3, 2) }));
      const fan = fanAccount(clubAt(state, e.date));
      out.push(mk({ id: id('fan-bid'), platform: 'x', phase: 'event', at: 45, account: fan, text: e.status === 'accepted' ? `If ${v.surname} goes, the club have to replace ${v.him} properly.` : 'Not for sale. Simple.', metrics: xm(fan.followers, 1.5) }));
    }
  }
  if (e.type === 'transfer') {
    if (official) {
      clubPost(e.to, 'x', 60, e.loan ? `${v.name} joins on loan.` : `Welcome, ${v.name}.`, 3, { key: 'welcome', media: { kind: 'video', caption: 'Announcement video' } });
      clubPost(fromClub, 'x', 70, `Thank you, ${v.surname}. Good luck for the future.`, 1, { key: 'farewell' });
    }
    const fanNew = fanAccount(e.to);
    out.push(mk({ id: id('fan-new'), platform: 'x', phase: 'event', at: 65, account: fanNew, text: `${v.surname} is ours. Cannot wait to see ${v.him} in our colours.`, metrics: xm(fanNew.followers, 2) }));
    const fanOld = fanAccount(fromClub);
    out.push(mk({ id: id('fan-old'), platform: 'x', phase: 'event', at: 75, account: fanOld, text: `Gutted to lose ${v.surname}. Hope the club have a plan.`, metrics: xm(fanOld.followers, 1) }));
  }
  if (e.type === 'callup') {
    const na = nationAccount(eco.nation);
    const es = eco.nation.language === 'es';
    const senior = e.team === 'senior';
    const text = es
      ? `¡${v.name}${state.player.pronoun === 'they' ? ', en la convocatoria de' : state.player.pronoun === 'she' ? ' convocada con' : ' convocado con'} la ${senior ? 'selección' : 'Sub-21'}!${eco.nation.id === 'DO' ? ' 🇩🇴' : ''}`
      : `${v.name} called up${senior ? '' : ' to the under-21s'}!`;
    out.push(mk({ id: id('nation'), platform: 'x', phase: 'event', at: 10, account: na, lang: es ? 'es' : 'en', text, translation: es ? `${v.name} called up to the ${senior ? 'national team' : 'under-21s'}!` : null, metrics: xm(na.followers, eco.nation.depth >= 0.85 ? 4 : 1.5) }));
  }
  if (e.type === 'injury' && official) {
    clubPost(clubAt(state, e.date), 'x', 0, `Medical update: ${v.name}${e.detail ? ` (${e.detail})` : ''} is expected to be out for around ${e.weeks} week${e.weeks === 1 ? '' : 's'}.`, 1, { key: 'medical' });
  }
  if (e.type === 'return' && official) {
    clubPost(clubAt(state, e.date), 'x', 0, `${v.name} is back in full training.`, 1, { key: 'return', media: { kind: 'photo', caption: 'Training photo' } });
  }
  if (e.type === 'contract' && official) {
    clubPost(clubAt(state, e.date), 'x', 0, `${v.name} has signed a new contract until ${Number(e.date.slice(0, 4)) + e.years}.`, 2, { key: 'contract', media: { kind: 'photo', caption: 'Signing photo' } });
  }
  if (e.type === 'captain' && official) {
    clubPost(clubAt(state, e.date), 'x', 0, `${v.name} will captain the team.`, 2, { key: 'captain' });
  }
  if (e.type === 'award' && official) {
    clubPost(clubAt(state, e.date), 'instagram', 0, `Congratulations, ${v.surname}: ${e.name}.`, 2, { key: 'award', media: { kind: 'photo', caption: 'Award graphic' } });
  }
  if (e.type === 'trophy') {
    const club = clubAt(state, e.date);
    if (official) clubPost(club, 'instagram', 0, `CHAMPIONS 🏆 ${e.name}.`, 4, { key: 'trophy', media: { kind: 'photo', caption: 'Trophy celebration' } });
    const fan = fanAccount(club);
    out.push(mk({ id: id('fan-trophy'), platform: 'x', phase: 'event', at: 20, account: fan, text: rng.pick([`${e.name.toUpperCase()} 🏆🏆🏆 What a season.`, `We did it. ${e.name}. I'm not crying, you're crying.`, `${v.surname} with a winner's medal. Told you all at the start of the season.`]), metrics: xm(fan.followers, 3) }));
  }
  return out;
}

function featureEpisode(iv, m) {
  const radio = iv.kind === 'radio';
  const progId = radio ? 'el-larguero' : 'bbc-football-interview';
  const prog = REG.programs.get(progId);
  const host = iv.interviewer || { fictional: radio ? 'Presenter' : 'Interviewer' };
  const lines = [];
  if (radio) lines.push({ who: host, text: 'Good evening. We have a guest on the line who has had quite a night. Thank you for calling in.' });
  for (const pk of iv.picked) {
    lines.push({ who: host, text: pk.q, interview: true });
    lines.push({ who: 'player', text: pk.a, interview: true });
  }
  if (!iv.picked.length) lines.push({ who: 'system', text: 'This interview is waiting for your answers on the Matchday screen.', pending: iv.id });
  return {
    id: `${iv.id}:ep`, program: progId, programName: prog?.name || progId, network: prog?.network || iv.outlet, kind: radio ? 'radio' : 'feature',
    title: iv.title, date: m.date, phase: iv.phase, at: iv.at, rel: 'ft', cast: [iv.interviewer].filter(Boolean), labels: [SIM],
    translated: radio ? 'Translated from Spanish.' : null, note: SIM_BROADCAST_NOTE, sources: prog?.sources || [],
    segments: [{ title: radio ? 'Interview' : 'Sit-down interview', kind: 'interview', lines }],
  };
}

// Before the next game: what the media say ahead of the next game on the owner's calendar.
export function previewUpcoming(world) {
  const state = world.state;
  const up = nextFixture(state);
  if (!up) return null;
  const m = preMatchView({ ...up, played: true, started: true, minutes: 90, position: up.position || state.player.position, comp: up.comp || 'league', opponent: up.opponent || 'Opponent', home: up.home !== false });
  const ci = compInfo(m);
  const playerClub = clubAt(state, m.date);
  const age = ageAt(state, m.date);
  const nation = nationInfo(state);
  const club = ci.isIntl ? nationalTeam(nation) : playerClub;
  const fs = world.fame;
  const played = world.bundles.filter((b) => b.kind === 'match').map((b) => b.match).filter((x) => x.date <= m.date);
  const events = world.bundles.filter((b) => b.kind === 'event').map((b) => b.event).filter((x) => x.date <= m.date);
  const season = seasonOf(m.date);
  const eco = ecosystem(state, m.date, fs, { ucl: ci.isUCL, international: ci.isIntl });
  const stories = preMatchStorylines(state, m, played, fs, events);
  const callups = events.filter((x) => x.type === 'callup' && x.team === 'senior').length;
  const v = matchVars(state, m, { club, playerClub, history: played, seasonMatches: played.filter((x) => seasonOf(x.date) === season), age, nation, stories, eco, callups });
  // A scratch memory: predictions made here are shown, then recorded for real when the match is logged.
  const mem = { claims: [], seq: 0, uclPre: world.memory?.uclPre ? { ...world.memory.uclPre } : undefined, aired: world.memory?.aired || {} };
  // Carry on the line rotation from the logged career, on a copy, so the preview does not repeat
  // what the studio said last time and building it changes nothing in the world.
  const used = new Map([...(world.used || new Map())].map(([k, x]) => [k, [...x]]));
  const ctx = { state, m, ci, club, eco, v, vars: v, stories, used, mem, bundleId: m.id, age, flags: {}, usedPersonal: new Set(), stage: stageOf(fs.fame).id, fsAfter: fs };
  const pre = ucltPre({ ...ctx, rng: rngFor(state.seed, m.id, 'uclt-pre') });
  // What people are still talking about comes up in the press room (engine/fallout.js).
  const recent = stillTalking(world.talk || [], m.date);
  // Kept away from the press room after something explosive at the last game.
  const banned = !!(world.mediaBan && !ci.isIntl && daysBetween(world.mediaBan.date, m.date) <= 30);
  const presser = !banned && pressSelected(state, m, fs, stories) ? pressConference({ ...ctx, rng: rngFor(state.seed, m.id, 'presser'), recentFallout: recent }) : null;
  const fan = ci.isIntl ? nationAccount(nation) : fanAccount(club);
  const rng = rngFor(state.seed, m.id, 'preview-social');
  const posts = [];
  const stage = stageOf(fs.fame).id;
  if (stage >= 2 || club.tier === 'giant') {
    posts.push({
      id: `${m.id}:pv:fan`, platform: 'x', phase: 'before', at: -1200, account: fan, labels: [SIM], accountLabel: ACCOUNT_FICTIONAL,
      text: fill(pickLine(rng, ['Big one coming up against {opp}. Need {surname} at {his} best.', 'Counting down to {opp}. {surname} to score, calling it now.', '{opp} next. No easy games at this level.'], null, 'pv'), v),
      metrics: { likes: Math.round(fan.followers * 0.003 * rng.lognormal(0.5)), reposts: 0, replies: 0, views: 0 },
    });
  }
  if (eco.nation.depth >= 0.85 && !ci.isIntl && (ci.isUCL || stage >= 2)) {
    const na = nationAccount(eco.nation);
    const es = eco.nation.language === 'es';
    posts.push({
      id: `${m.id}:pv:nation`, platform: 'x', phase: 'before', at: -600, account: na, labels: [SIM], accountLabel: ACCOUNT_FICTIONAL, lang: es ? 'es' : 'en',
      // Posted on match day (10 hours before kick-off), so "today", and the fixture as the scoreboard shows it.
      text: es ? `Hoy juega ${v.name}: ${v.matchName}.` : `${v.name} plays today: ${v.matchName}.`,
      translation: es ? `${v.name} plays today: ${v.matchName}.` : null,
      metrics: { likes: Math.round(na.followers * 0.01 * rng.lognormal(0.5)), reposts: 0, replies: 0, views: 0 },
    });
  }
  return { fixture: up, match: m, eco, stories, pre, presser, posts, vars: v, talk: talkFacts(recent), banned };
}
