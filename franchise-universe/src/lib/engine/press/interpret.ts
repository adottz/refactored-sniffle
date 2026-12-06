/**
 * Reading a free-text press answer without AI: the tone, the claims it makes
 * (a guarantee, praise or blame, a promise of playing time, a deadline
 * stance) and the players it names. The answer itself is stored and quoted
 * exactly as typed; this only decides what it means for the universe.
 *
 * Conservative on purpose: a claim is only read when the words clearly make
 * it, because claims are remembered and can later be called contradicted.
 */
import type { ClaimRef, PressTone, QuestionTopic } from "./questions";

export interface RosterName {
  id: string;
  firstName: string;
  lastName: string;
}

export interface Interpretation {
  tone: PressTone;
  claims: ClaimRef[];
  mentions: string[];
  summary: string;
  /** OPTION (a prewritten answer), RULES (read here) or AI. */
  source: "OPTION" | "RULES" | "AI";
}

const TONE_RULES: Array<[PressTone, RegExp]> = [
  ["GUARANTEE", /\b(guarantee[ds]?|write (that|it) down|mark my words|you can count on it|we('ll| will) win (tomorrow|tonight|the next|this series|game)|we('ll| will) be (in|playing in) (october|the playoffs|the postseason))\b/i],
  ["ACCOUNTABLE", /\b(on me|my fault|i take (full )?responsibility|blame me|i ha(ve|d) to be better|i('ve| have) got to be better|i need to be better|that's my job|i let (them|us|the team) down)\b/i],
  ["CRITICAL", /\b(unacceptable|not acceptable|not good enough|ha(s|ve) to be better|needs? to be better|embarrass\w*|sloppy|no excuses?|didn't show up|lack of effort|ha(s|ve) to step up|needs? to step up)\b/i],
  ["DEFIANT", /\b(next question|i don't care what|we don't care what|doubt(ed)? us|prove (them|everyone|everybody|people) wrong|nobody believes|i stand by|say what (they|you) want)\b/i],
  ["EVASIVE", /\b(no comment|(don't|won't|can't|not going to) (comment|talk about|get into)|not getting into)\b/i],
  ["PRAISE", /\b(outstanding|incredible|unbelievable|special|proud of|amazing|fantastic|great job|tremendous|phenomenal|brilliant|terrific|elite)\b/i],
  ["EMOTIONAL", /\b(heart|emotional|tough to see|it hurts|hurts|means (a lot|so much|everything)|tears|gutted|heartbroken)\b/i],
  ["HUMOROUS", /\b(haha|lol|kidding|joking|just a joke)\b|😂|😄/i],
  ["HONEST", /\b(honestly|to be honest|the truth is|frankly|i'll be honest|candidly|realistic|i won't lie|not going to lie)\b/i],
  ["CONFIDENT", /\b(confident|believe in|no doubt|best team|we('re| are) (a )?(good|great)|we('ll| will) be fine|capable|we('ll| will) get there|beat anybody)\b/i],
  ["DEFLECT", /\b(we'll see|move on|turn the page|focus on (tomorrow|the next|today)|one game at a time|look at the film|it is what it is)\b/i],
  ["CALM", /\b(long season|one day at a time|stay the course|even keel|tomorrow('s| is) another|it's baseball|that's baseball)\b/i],
];

const TONE_ORDER: PressTone[] = ["GUARANTEE", "ACCOUNTABLE", "CRITICAL", "DEFIANT", "EVASIVE", "PRAISE", "EMOTIONAL", "HUMOROUS", "HONEST", "CONFIDENT", "DEFLECT", "CALM"];

const PRAISE_RE = TONE_RULES.find(([t]) => t === "PRAISE")![1];
const CRITICAL_RE = TONE_RULES.find(([t]) => t === "CRITICAL")![1];

function escape(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Roster players named in the text: a full name, or a last name only one player has. */
export function findMentions(text: string, roster: readonly RosterName[]): string[] {
  const found = new Set<string>();
  const lastCount = new Map<string, number>();
  for (const p of roster) lastCount.set(p.lastName.toLowerCase(), (lastCount.get(p.lastName.toLowerCase()) ?? 0) + 1);
  for (const p of roster) {
    const full = new RegExp(`\\b${escape(p.firstName)}\\s+${escape(p.lastName)}\\b`, "i");
    if (full.test(text)) {
      found.add(p.id);
      continue;
    }
    if (p.lastName.length >= 3 && lastCount.get(p.lastName.toLowerCase()) === 1 && new RegExp(`\\b${escape(p.lastName)}\\b`, "i").test(text)) found.add(p.id);
  }
  return Array.from(found);
}

const TONE_SUMMARY: Record<PressTone, string> = {
  CONFIDENT: "A confident answer",
  ACCOUNTABLE: "Took responsibility",
  DEFLECT: "Deflected the question",
  DEFIANT: "A defiant answer",
  HUMOROUS: "Kept it light",
  EMOTIONAL: "An emotional answer",
  PRAISE: "Praised the effort",
  CRITICAL: "A critical answer",
  HONEST: "A candid answer",
  CALM: "An even-keeled answer",
  GUARANTEE: "Made a guarantee",
  EVASIVE: "Declined to get into it",
};

const CLAIM_SUMMARY: Record<string, string> = {
  ROLE_ASSURANCE: "assured a player's role",
  MORE_PLAYING_TIME: "promised more playing time",
  PUBLIC_PRAISE: "praised a player",
  PUBLIC_CRITICISM: "criticized a player",
  GUARANTEE_WIN: "guaranteed a win",
  GUARANTEE_PLAYOFFS: "guaranteed the postseason",
  NO_CHANGES: "said no changes are coming",
  CHANGES_COMING: "said changes are coming",
  BUY_AT_DEADLINE: "said the club will buy",
  SELL_AT_DEADLINE: "hinted at selling",
  STAND_PAT: "said the club will stand pat",
  BLAME_SELF: "took the blame",
  BLAME_PLAYERS: "put it on the players",
  BLAME_UMPIRES: "pointed at the umpires",
  DISMISS_RUMOR: "dismissed a rumor",
  NO_TRADE: "said a player isn't being traded",
  CONFIRM_INTEREST: "confirmed trade interest",
  INJURY_OPTIMISM: "sounded optimistic about an injury",
};

/** A short neutral description of an answer (never a quote). */
export function summarize(tone: PressTone, claims: readonly ClaimRef[]): string {
  const parts = Array.from(new Set(claims.map((c) => CLAIM_SUMMARY[c.claim]).filter(Boolean)));
  return parts.length ? `${TONE_SUMMARY[tone]}; ${parts.join(", ")}.` : `${TONE_SUMMARY[tone]}.`;
}

export interface InterpretContext {
  topic: QuestionTopic | string;
  subjectPlayerId: string | null;
  roster: readonly RosterName[];
}

/** Questions about one player: an answer that names nobody is about that player. */
const PLAYER_TOPICS = new Set(["PLAYER_PERFORMANCE", "SLUMP", "BULLPEN", "INJURY", "RUMOR", "ROLE", "ROOKIE", "MILESTONE"]);
/** Words that make praise or blame about the group rather than one player ("our" alone doesn't: "our closer"). */
const GROUP_RE = /\b(we|we're|we've|we'll|us|team|club|group|everybody|everyone|anybody|anyone|nobody|no one|they|them|players|lineup|offense|pitching|pitchers|hitters|bullpen|rotation)\b/i;
/** Blame aimed at the players as a group. */
const GROUP_BLAME_RE = /\b(they|them|players|everybody|everyone|anybody|anyone|nobody|no one|lineup|offense|pitching|pitchers|hitters|bullpen|rotation)\b/i;
/** Blame the manager shares ("we have to be better"). */
const SHARED_RE = /\b(we|we're|we've|we'll|us|our)\b/i;

export function interpretAnswer(text: string, ctx: InterpretContext): Interpretation {
  const t = text.trim();
  const mentions = findMentions(t, ctx.roster);
  const playerTopic = PLAYER_TOPICS.has(String(ctx.topic));
  const group = GROUP_RE.test(t);
  // The player an answer is about: the one player named (or the question's
  // subject among several named); with nobody named, the subject of a
  // question about that player.
  const named = mentions.length === 1 ? mentions[0] : mentions.length > 1 && ctx.subjectPlayerId && mentions.includes(ctx.subjectPlayerId) ? ctx.subjectPlayerId : null;
  const focus = named ?? (mentions.length === 0 && playerTopic ? ctx.subjectPlayerId : null);
  // Praise can also land on a postgame hero the question named; blame never does without a name.
  const praised = named ?? (mentions.length === 0 && !group && (playerTopic || ctx.topic === "GAME") ? ctx.subjectPlayerId : null);
  const blamed = named ?? (mentions.length === 0 && !group && playerTopic ? ctx.subjectPlayerId : null);

  let tone: PressTone | null = null;
  for (const candidate of TONE_ORDER) {
    const re = TONE_RULES.find(([x]) => x === candidate)![1];
    if (re.test(t)) {
      tone = candidate;
      break;
    }
  }
  if (!tone) tone = t.split(/\s+/).length < 8 ? "CALM" : "HONEST";

  const claims: ClaimRef[] = [];
  const add = (claim: string, playerId: string | null) => {
    if (!claims.some((c) => c.claim === claim && c.playerId === playerId)) claims.push({ claim, playerId });
  };
  const deadlineTalk = ctx.topic === "DEADLINE" || /\bdeadline\b/i.test(t);

  if (/\b(guarantee[ds]?|write (that|it) down|mark my words)\b/i.test(t) || /\bwe('ll| will) be (in|playing in) (october|the playoffs|the postseason)\b/i.test(t)) {
    if (/\b(october|playoffs?|postseason)\b/i.test(t)) add("GUARANTEE_PLAYOFFS", null);
    else if (/\b(win|beat)\b/i.test(t)) add("GUARANTEE_WIN", null);
  } else if (/\bwe('ll| will) win (tomorrow|tonight|the next|this series)\b/i.test(t)) add("GUARANTEE_WIN", null);
  if (TONE_RULES.find(([x]) => x === "ACCOUNTABLE")![1].test(t)) add("BLAME_SELF", null);
  if (/\b(umpires?|umps?|strike zone|the zone|blown call|bad calls?|calls didn't go)\b/i.test(t)) add("BLAME_UMPIRES", null);
  if (praised && PRAISE_RE.test(t)) add("PUBLIC_PRAISE", praised);
  if (CRITICAL_RE.test(t)) {
    if (blamed) add("PUBLIC_CRITICISM", blamed);
    // "They" or "everybody" puts it on the players; "we have to be better" shares it.
    else if (GROUP_BLAME_RE.test(t) || !SHARED_RE.test(t)) add("BLAME_PLAYERS", null);
  }
  if (focus && /\b(nothing changes|job is safe|still (our|the) (closer|starter|shortstop|catcher|leadoff|ace|guy)|remains? (our|the) (closer|starter|ace)|keeps? (the|that) (job|spot|role)|stays? (in|at) (the )?(lineup|rotation|ninth|spot))\b/i.test(t)) add("ROLE_ASSURANCE", focus);
  if (focus && /\b(more (playing time|at-bats|at bats|starts|innings|opportunities|chances|reps)|bigger role|get (a|the|their) (chance|shot)|will get (chances|opportunities))\b/i.test(t)) add("MORE_PLAYING_TIME", focus);
  if (focus && /\b(not (being )?traded|isn't going anywhere|is not going anywhere|not going anywhere|won't be traded|not on the (trade )?block|staying (right )?here)\b/i.test(t)) add("NO_TRADE", focus);
  if (/\b(rumou?rs?|speculation|reports?)\b/i.test(t) && /\b(noise|nothing to (it|that)|not true|false|made up|ignore|don't pay attention)\b/i.test(t)) add("DISMISS_RUMOR", focus);
  if (/\b(teams (call|are calling|have called|ask about)|interest (in|from)|listen(ing)? to offers|we('ll| will) listen)\b/i.test(t)) add("CONFIRM_INTEREST", focus);
  if (deadlineTalk) {
    if (/\b(stand pat|happy with (this|our) group|like (this|our) group|no (big )?moves?|not making (a |any )?(big )?moves?|keep (this|the) group)\b/i.test(t)) add("STAND_PAT", null);
    else if (/\b(sell(ers|ing)?|retool|realistic about|future pieces|rebuild)\b/i.test(t)) add("SELL_AT_DEADLINE", null);
    else if (/\b(add(ing)?|buy(ers|ing)?|upgrade|reinforcements|go(ing)? for it|acquire)\b/i.test(t)) add("BUY_AT_DEADLINE", null);
  }
  if (/\b(changes (are )?coming|shake (things|it) up|make (some )?changes|some adjustments)\b/i.test(t)) add("CHANGES_COMING", null);
  else if (/\b(no changes|not (making|going to make) (any )?changes|stay the course|same lineup)\b/i.test(t)) add("NO_CHANGES", null);
  if (ctx.topic === "INJURY" && /\b(back soon|ahead of schedule|encouraging|not serious|minor|quick return|good news|won't be long)\b/i.test(t)) add("INJURY_OPTIMISM", focus);

  return { tone, claims: claims.slice(0, 4), mentions, summary: summarize(tone, claims), source: "RULES" };
}
