/**
 * Simulated social reaction. Each situation (a game, a notable event, an
 * article, a press quote) gets a handful of posts from accounts whose
 * archetype shapes the tone. Posts state opinions; the only facts they use
 * are the ones in the situation (score, names, record), and the manager is
 * only ever quoted verbatim.
 */
import { createRng, type Rng } from "@/lib/util/rng";

export interface SocialAccountInfo {
  id: string;
  handle: string;
  archetype: string;
  followers: number;
  reputation: number;
  rivalTeamId: string | null;
  playerId: string | null;
  journalistId: string | null;
}

export interface SocialWorld {
  seed: string;
  teamName: string;
  teamAbbr: string;
  managerName: string;
  accounts: SocialAccountInfo[];
  /** 0-100 slider. */
  fanIntensity: number;
  /** 0-100 current fan sentiment; tilts how fans read neutral news. */
  fanSentiment: number;
  /** Template ids used recently (anti-repetition). */
  recentTemplates: Set<string>;
}

export type SituationKind =
  | "GAME"
  | "STREAK"
  | "SKID"
  | "PLAYER_UP"
  | "PLAYER_DOWN"
  | "MILESTONE"
  | "TRADE"
  | "INJURY"
  | "RUMOR"
  | "HOT_SEAT"
  | "CLINCH"
  | "ELIMINATED"
  | "CHAMPION"
  | "PRESS"
  | "ARTICLE"
  | "TEAM_TREND";

export interface Situation {
  key: string;
  date: string;
  kind: SituationKind;
  /** -2 (disaster) .. 2 (euphoria) from a fan's point of view. */
  mood: number;
  /** Short factual description ("Walk-off win over the Yankees, 5-4"). */
  what: string;
  eventId?: string | null;
  playerId?: string | null;
  /** Player's last name for posts that mention the player. */
  player?: string | null;
  opponentId?: string | null;
  opponent?: string | null;
  record?: string | null;
  score?: string | null;
  /** Runs for minus runs against over the logged season. */
  runDiff?: number | null;
  tags?: string[];
  /** Verbatim manager quote for PRESS situations. */
  quote?: string | null;
  /** Article headline (ARTICLE situations), posted by its author's account. */
  headline?: string | null;
  authorJournalistId?: string | null;
  /** 0-100. */
  significance: number;
  /** Official team account posts the final for games. */
  final?: string | null;
  /** First minute to use (orders posts within a day). */
  minuteBase?: number;
}

export interface PostDraft {
  dedupeKey: string;
  accountId: string;
  date: string;
  minute: number;
  body: string;
  parentKey: string | null;
  eventId: string | null;
  subjectPlayerId: string | null;
  sentiment: number;
  likes: number;
  reposts: number;
  hashtags: string[];
  templateId: string;
}

type Line = (s: Situation, w: SocialWorld) => string | null;

interface Bank {
  great: Line[];
  good: Line[];
  bad: Line[];
  awful: Line[];
  /** Lines about a specific player (used when the situation names one). */
  playerUp?: Line[];
  playerDown?: Line[];
}

const T = (w: SocialWorld) => w.teamName;
const rd = (s: Situation) => (s.runDiff == null ? null : `${s.runDiff > 0 ? "+" : ""}${s.runDiff}`);

const BANKS: Record<string, Bank> = {
  DIEHARD: {
    great: [(s) => `WHAT. A. NIGHT. ${s.what}. Never, ever doubt this team.`, (s, w) => `I have been a ${T(w)} fan my whole life and THIS is why. ${s.what}.`, () => `Hug the person next to you. We earned this one.`],
    good: [(s, w) => `Good ${T(w)} win. ${s.record ? `${s.record} and climbing.` : "Keep it rolling."}`, () => `That's how you play the game. Love this group.`, (s) => `Another one in the books. ${s.score ? s.score + "." : ""}`.trim()],
    bad: [() => `Tough one. Shake it off, we go again tomorrow.`, (s, w) => `Not our night. Still ${T(w)} til I die.`, () => `Frustrating, but I'm not jumping off the bandwagon. I built the bandwagon.`],
    awful: [() => `That one hurt. Going to bed.`, (s, w) => `I love the ${T(w)} but that was painful to watch.`, () => `Somebody tell me it gets better. Please.`],
    playerUp: [(s) => `${s.player} is HIM. I don't care who disagrees.`, (s) => `Put ${s.player} on the cover of everything.`],
    playerDown: [(s) => `Hang in there, ${s.player}. We believe in you.`, (s) => `${s.player} will figure it out. Patience.`],
  },
  CASUAL: {
    great: [(s) => `wait did we really just do that?? ${s.what.toLowerCase()}`, () => `ok that was actually awesome`, (s, w) => `didn't watch but my group chat is losing it about the ${T(w)}`],
    good: [() => `nice win tonight`, (s, w) => `${T(w)} won, good vibes`, () => `fun game, good night`],
    bad: [() => `oh well, there's always tomorrow`, () => `lost but the hot dogs were good`, () => `not great lol`],
    awful: [() => `yikes`, () => `turned it off in the 6th, good call apparently`, (s, w) => `the ${T(w)} are giving me a headache`],
    playerUp: [(s) => `${s.player} is fun to watch ngl`],
    playerDown: [(s) => `is ${s.player} ok?`],
  },
  ANGRY: {
    great: [() => `Fine. FINE. That was good. Doesn't erase the last month.`, () => `Finally some fight. Where was this before?`],
    good: [() => `A win. Great. Do it consistently and maybe I'll calm down.`, () => `One win doesn't fix the problems.`],
    bad: [(s) => `${s.what}. Unacceptable.`, () => `Same mistakes, different night. Somebody has to answer for this.`, (s, w) => `How many more of these before ${w.managerName} makes a change?`],
    awful: [(s, w) => `${s.what}. Embarrassing. Everyone in this organization should be on notice, starting with ${w.managerName}.`, () => `I want answers. Real ones.`, () => `I paid money to watch that. Never again. (I'll be there tomorrow.)`],
    playerUp: [(s) => `${s.player} is the only one who shows up.`],
    playerDown: [(s) => `Why is ${s.player} still playing every day?`, (s) => `${s.player} needs to sit. Simple.`],
  },
  OPTIMIST: {
    great: [(s, w) => `THIS is the ${T(w)} team I believed in all along!`, () => `Told you. Told ALL of you.`, (s) => `${s.what}! What a time to be a fan.`],
    good: [() => `Good teams win games like that. We're a good team.`, (s) => `${s.record ? `${s.record}. ` : ""}Arrow pointing up.`, () => `Momentum is real and we have it.`],
    bad: [() => `Long season. We'll be fine.`, () => `Lots of positives in that one, honestly.`, () => `Can't win them all. Tomorrow's a new day.`],
    awful: [() => `Rough night, but this team has bounced back before.`, () => `Deep breaths everyone. It's one game.`],
    playerUp: [(s) => `${s.player} is just getting started.`],
    playerDown: [(s) => `${s.player} is one swing away from breaking out. Watch.`],
  },
  PESSIMIST: {
    great: [() => `Enjoy it now. You know what usually comes next.`, () => `Great. Now the expectations are too high again.`],
    good: [() => `A win, sure. Did you see how close that was?`, () => `This is how they suck you back in.`],
    bad: [() => `And there it is.`, () => `Called it. Again.`, () => `This is the team. This is who they are.`],
    awful: [() => `I'd say I'm surprised, but I'm not.`, (s, w) => `Every year the ${T(w)} find a new way.`, () => `Wake me up in September. Actually, don't.`],
    playerUp: [(s) => `${s.player} is great right now. Regression is coming.`],
    playerDown: [(s) => `${s.player} is done. Sorry, but it's true.`],
  },
  ANALYST: {
    great: [(s) => `${s.what}. ${s.runDiff != null ? `Season run differential now ${rd(s)}.` : "Fun, but one game is one game."}`, () => `Huge leverage swing there. The kind of win that shows up in the standings twice.`],
    good: [(s) => `${s.record ? `${s.record}` : "Win"}${s.runDiff != null ? `, run differential ${rd(s)}` : ""}. The process looks sound.`, () => `Solid. Nothing fluky about that one.`],
    bad: [(s) => `${s.runDiff != null ? `Run differential ${rd(s)}. ` : ""}Single games are noise. Watch the trend.`, () => `Not a disaster. Close games flip on a bounce.`],
    awful: [(s) => `${s.runDiff != null ? `Run differential is ${rd(s)} now. ` : ""}That's not bad luck anymore.`, () => `The underlying numbers were warning us about this.`],
    playerUp: [(s) => `${s.player}'s run is real until proven otherwise. Watch the sample grow.`],
    playerDown: [(s) => `${s.player}: slumps like this are often noise. Give it a few weeks.`],
  },
  OVERREACTOR: {
    great: [() => `WORLD SERIES. BOOK IT. PRINT THE TICKETS.`, (s, w) => `The ${T(w)} are the best team in baseball and it's not close.`, () => `I'm getting this game tattooed.`],
    good: [() => `Undefeated from here on out. Calling it.`, (s, w) => `${T(w)} in six. Doesn't matter who.`],
    bad: [() => `Season's over. Pack it up.`, () => `Trade everyone. I mean it this time.`, () => `Worst loss in franchise history. (I say this every week.)`],
    awful: [() => `BLOW IT UP. ALL OF IT.`, (s, w) => `Sell the team. Sell the stadium. Sell the ${T(w)} name.`, () => `I have never been this upset. Until tomorrow.`],
    playerUp: [(s) => `${s.player} is a first-ballot Hall of Famer. Yes, already.`],
    playerDown: [(s) => `Release ${s.player}. Today.`],
  },
  HISTORIAN: {
    great: [(s) => `File this one away: ${s.what.charAt(0).toLowerCase() + s.what.slice(1)}. Nights like this are why you keep a scorebook.`, () => `Years from now, people will still bring this game up.`],
    good: [() => `A tidy win. The kind that adds up over a season.`, (s) => `${s.record ? `${s.record}. ` : ""}Every win is a line in the ledger.`],
    bad: [() => `Every season has nights like this. The good ones survive them.`, () => `A loss to note and move past.`],
    awful: [() => `For the record books, though not the kind you frame.`, () => `History is full of teams that recovered from worse. Some didn't.`],
    playerUp: [(s) => `${s.player}'s stretch is one for the archives.`],
    playerDown: [(s) => `Every great career has a valley. We'll see if this is ${s.player}'s.`],
  },
  RIVAL: {
    great: [(s, w) => `Enjoy it, ${T(w)} fans. It won't last.`, () => `Lucky. That's all that was.`],
    good: [(s, w) => `Wake me when the ${T(w)} beat somebody good.`, () => `Cute win.`],
    bad: [(s, w) => `LOL. ${T(w)} gonna ${T(w)}.`, () => `Same old story over there.`],
    awful: [(s, w) => `Thoughts and prayers to ${T(w)} fans. Just kidding.`, (s) => `${s.what}. I'm framing this.`, () => `Couldn't have happened to a nicer fanbase.`],
    playerUp: [(s) => `${s.player} is overrated and I'll die on this hill.`],
    playerDown: [(s) => `${s.player} has been exposed.`],
  },
};

/** Lines for special situations, by archetype. Falls back to the mood bank. */
const SPECIAL: Partial<Record<SituationKind, Partial<Record<string, Line[]>>>> = {
  TRADE: {
    DIEHARD: [(s) => `Welcome to town${s.player ? `, ${s.player}` : ""}! ${s.what}.`],
    ANALYST: [() => `Need to see how the new arrival fits before grading it. Early read: interesting.`],
    OVERREACTOR: [() => `THIS TRADE WINS US A TITLE. Or ruins us. No in-between.`],
    PESSIMIST: [() => `Watch, the guys we gave up will be All-Stars in two years.`],
    ANGRY: [() => `About time the front office did something.`],
    CASUAL: [() => `wait who did we get`],
  },
  INJURY: {
    DIEHARD: [(s) => `Heal up${s.player ? `, ${s.player}` : ""}. We need you.`],
    PESSIMIST: [() => `Of course. Of course this happens.`],
    OPTIMIST: [() => `Next one up. This team has depth.`],
    ANALYST: [() => `The replacement-level drop-off here matters more than people think.`],
    OVERREACTOR: [() => `SEASON OVER. (Please let me be wrong.)`],
  },
  RUMOR: {
    ANALYST: [() => `It's a rumor. Wait for an actual deal before reacting.`],
    OVERREACTOR: [(s) => `If this rumor is true I'm ${s.mood >= 0 ? "throwing a parade" : "rioting"}.`],
    DIEHARD: [(s) => `${s.player ? `Please don't trade ${s.player}.` : "Rumors, rumors. I'll believe it when it's official."}`],
    CASUAL: [() => `is this real or just twitter stuff`],
    PESSIMIST: [() => `Rumors like this usually mean the worst outcome.`],
  },
  HOT_SEAT: {
    ANGRY: [(s, w) => `Fire ${w.managerName}. I've been saying it for weeks.`],
    OPTIMIST: [(s, w) => `Give ${w.managerName} time. It's not all on the manager.`],
    ANALYST: [() => `Managers get too much blame and too much credit. Still, the record is the record.`],
    OVERREACTOR: [(s, w) => `${w.managerName} should be gone by tonight.`],
  },
  CLINCH: {
    DIEHARD: [() => `CHAMPAGNE TIME! WE DID IT!`],
    CASUAL: [() => `wait we clinched?? lets goooo`],
    PESSIMIST: [() => `OK, I'll admit it. This feels good.`],
    RIVAL: [() => `Congrats on clinching. See you in October, where it actually counts.`],
  },
  CHAMPION: {
    DIEHARD: [() => `CHAMPIONS. I'm crying. I'm not ashamed.`],
    HISTORIAN: [() => `Write it down. Remember everything about tonight.`],
    PESSIMIST: [() => `I have nothing negative to say. First time ever.`],
    ANGRY: [() => `...Okay. I take back everything. Mostly.`],
    RIVAL: [() => `Fine. Congrats. I'm logging off for a month.`],
  },
  ELIMINATED: {
    DIEHARD: [() => `Proud of this team. It hurts, but proud.`],
    ANGRY: [() => `Changes. Need. To. Happen.`],
    PESSIMIST: [() => `Same ending, different year.`],
    OPTIMIST: [() => `What a ride. Next year is our year.`],
  },
};

function pickLine(rng: Rng, lines: Line[], s: Situation, w: SocialWorld, prefix: string): { text: string; id: string } | null {
  const usable = lines.map((f, i) => ({ id: `${prefix}.${i}`, text: f(s, w) })).filter((x): x is { id: string; text: string } => Boolean(x.text && x.text.trim()));
  if (!usable.length) return null;
  const fresh = usable.filter((x) => !w.recentTemplates.has(x.id));
  return rng.pick(fresh.length ? fresh : usable);
}

function moodBucket(m: number): keyof Pick<Bank, "great" | "good" | "bad" | "awful"> {
  return m >= 1.5 ? "great" : m >= 0 ? "good" : m > -1.5 ? "bad" : "awful";
}

/** Fans read things through their archetype; sentiment tilts neutral news. */
function perceivedMood(archetype: string, mood: number, fanSentiment: number): number {
  const tilt = (fanSentiment - 50) / 100; // -0.5 .. 0.5
  switch (archetype) {
    case "OPTIMIST":
      return mood + 0.7;
    case "PESSIMIST":
      return mood - 0.7;
    case "ANGRY":
      return mood - 0.4 + tilt;
    case "OVERREACTOR":
      return mood * 1.6;
    case "RIVAL":
      return mood; // banks are written from the rival's perspective already
    default:
      return mood + tilt * 0.5;
  }
}

function hashtagsFor(s: Situation, w: SocialWorld, rng: Rng): string[] {
  const tags = new Set<string>();
  if (rng.chance(0.55)) tags.add(w.teamName.replace(/[^A-Za-z0-9]/g, ""));
  for (const t of s.tags ?? []) if (rng.chance(0.6)) tags.add(t);
  return Array.from(tags).slice(0, 3);
}

function engagement(rng: Rng, a: SocialAccountInfo, intensity: number): { likes: number; reposts: number } {
  const base = Math.sqrt(a.followers) * (a.reputation / 50) * (0.4 + Math.abs(intensity));
  const likes = Math.max(0, Math.round(base * rng.float(0.4, 2.2)));
  return { likes, reposts: Math.max(0, Math.round(likes * rng.float(0.05, 0.3))) };
}

const FAN_ARCHETYPES = ["DIEHARD", "CASUAL", "ANGRY", "OPTIMIST", "PESSIMIST", "ANALYST", "OVERREACTOR", "HISTORIAN", "RIVAL"];

/** How many fan posts a situation draws, scaled by the fan-intensity slider. */
export function fanPostCount(sig: number, intensity: number, rng: Rng): number {
  const base = sig >= 85 ? rng.int(6, 9) : sig >= 60 ? rng.int(4, 6) : sig >= 40 ? rng.int(2, 4) : rng.int(1, 2);
  return Math.max(0, Math.round(base * (intensity / 60)));
}

export function generatePosts(w: SocialWorld, s: Situation): PostDraft[] {
  const rng = createRng(w.seed, "social", s.key);
  const out: PostDraft[] = [];
  let minute = s.minuteBase ?? 0;
  const byId = new Map(w.accounts.map((a) => [a.id, a]));
  const add = (a: SocialAccountInfo, text: string, templateId: string, sentiment: number, parentKey: string | null = null) => {
    const n = out.length + 1;
    const tags = parentKey ? [] : hashtagsFor(s, w, rng);
    const body = tags.length ? `${text} ${tags.map((t) => `#${t}`).join(" ")}` : text;
    const { likes, reposts } = engagement(rng, a, sentiment);
    out.push({
      dedupeKey: `post:${s.key}:${n}`,
      accountId: a.id,
      date: s.date,
      minute: (minute += rng.int(2, 25)),
      body,
      parentKey,
      eventId: s.eventId ?? null,
      subjectPlayerId: s.playerId ?? null,
      sentiment: Math.max(-1, Math.min(1, sentiment)),
      likes,
      reposts,
      hashtags: tags,
      templateId,
    });
    w.recentTemplates.add(templateId);
    return out[out.length - 1];
  };

  // Official account: finals and big confirmed news.
  const team = w.accounts.find((a) => a.archetype === "TEAM");
  if (team && s.final) add(team, s.final, "team.final", 0.3 * Math.sign(s.mood));
  if (team && (s.kind === "TRADE" || s.kind === "CLINCH" || s.kind === "CHAMPION") && s.what) add(team, `${s.kind === "TRADE" ? "Roster update: " : ""}${s.what}.`, `team.${s.kind}`, Math.sign(s.mood) * 0.5);

  // Journalist teaser for an article.
  if (s.kind === "ARTICLE" && s.headline && s.authorJournalistId) {
    const j = w.accounts.find((a) => a.journalistId === s.authorJournalistId);
    if (j) add(j, `New: ${s.headline}`, "journalist.teaser", 0);
    return out;
  }

  // Players with a public persona react to their own big moments (generic, no claims).
  if (s.playerId && (s.kind === "PLAYER_UP" || s.kind === "MILESTONE")) {
    const pa = w.accounts.find((a) => a.playerId === s.playerId);
    if (pa && rng.chance(0.6)) {
      const line = pickLine(rng, [() => "Team win. Love this group.", () => "Grateful. On to the next one.", () => "Couldn't do it without everyone behind me.", () => "Long way to go. Keep stacking days."], s, w, "player.up");
      if (line) add(pa, line.text, line.id, 0.7);
    }
  }

  // Fans.
  const fans = w.accounts.filter((a) => FAN_ARCHETYPES.includes(a.archetype) && (a.archetype !== "RIVAL" || !s.opponentId || a.rivalTeamId === s.opponentId || rng.chance(0.3)));
  const count = Math.min(fans.length, fanPostCount(s.significance, w.fanIntensity, rng));
  const chosen = rng.sample(fans, count);
  const posted: PostDraft[] = [];
  for (const a of chosen) {
    const perceived = a.archetype === "RIVAL" ? s.mood : perceivedMood(a.archetype, s.mood, w.fanSentiment);
    let line: { text: string; id: string } | null = null;
    if (s.kind === "PRESS" && s.quote && rng.chance(0.7)) {
      const q = s.quote.length > 120 ? `${s.quote.slice(0, 117).replace(/\s+\S*$/, "")}...` : s.quote;
      const reaction = perceived >= 0.5 ? "Love this." : perceived <= -0.5 ? "Come on." : "Interesting.";
      line = { text: `${w.managerName}: "${q}" ${reaction}`, id: `press.${a.archetype}.${reaction}` };
    }
    const special = SPECIAL[s.kind]?.[a.archetype];
    if (!line && special && rng.chance(0.7)) line = pickLine(rng, special, s, w, `${s.kind}.${a.archetype}`);
    const bank = BANKS[a.archetype];
    if (!line && bank && s.player && rng.chance(0.55)) {
      const pl = perceived >= 0 ? bank.playerUp : bank.playerDown;
      if (pl) line = pickLine(rng, pl, s, w, `${a.archetype}.player.${perceived >= 0 ? "up" : "down"}`);
    }
    if (!line && bank) {
      const bucket = a.archetype === "RIVAL" ? moodBucket(-s.mood) : moodBucket(perceived);
      line = pickLine(rng, bank[bucket], s, w, `${a.archetype}.${bucket}`);
    }
    if (!line) continue;
    const sentiment = a.archetype === "RIVAL" ? -s.mood / 2 : perceived / 2;
    posted.push(add(a, line.text, line.id, sentiment));
  }

  // A reply or two: somebody disagrees.
  for (const p of posted.slice(0, 2)) {
    if (Math.abs(p.sentiment) < 0.3 || !rng.chance(0.45)) continue;
    const author = byId.get(p.accountId);
    const responders = fans.filter((a) => a.id !== p.accountId && (p.sentiment > 0 ? ["PESSIMIST", "ANGRY", "RIVAL", "ANALYST"] : ["OPTIMIST", "DIEHARD", "ANALYST"]).includes(a.archetype));
    if (!responders.length || !author) continue;
    const r = rng.pick(responders);
    const replies: Record<string, Line[]> = {
      PESSIMIST: [() => "Talk to me in a month.", () => "We'll see."],
      ANGRY: [() => "One game. Relax.", () => "Nothing's fixed."],
      RIVAL: [() => "Cope.", () => "Enjoy it while it lasts."],
      ANALYST: [() => "Small sample. Both of you.", () => "The truth is somewhere in the middle, as usual."],
      OPTIMIST: [() => "Glass half full, friend. We're fine.", () => "Too early to panic!"],
      DIEHARD: [() => "Real fans stick around for the bad nights too.", () => "Have some faith."],
    };
    const line = pickLine(rng, replies[r.archetype] ?? [() => "Agreed."], s, w, `reply.${r.archetype}`);
    if (line) add(r, `@${author.handle} ${line.text}`, line.id, -p.sentiment / 2, p.dedupeKey);
  }
  return out;
}
