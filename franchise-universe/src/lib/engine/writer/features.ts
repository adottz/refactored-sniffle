/**
 * Standalone pieces driven by a single detected event: streaks, milestones,
 * hot and cold players, team trends, series, the race and October. Every
 * number in a piece comes from the event's facts or the logged games.
 */
import { MILESTONE_STAT_LABEL, type MilestoneStat } from "@/lib/stats/players";
import { STANDINGS_SOURCE_LABEL } from "@/lib/engine/league/standings";
import { formatLong } from "@/lib/util/dates";
import { teamPossessive } from "@/lib/util/grammar";
import { canonicalJson, stableHash } from "@/lib/util/rng";
import { apNumber, formatGamesBack, ordinal } from "@/lib/util/format";
import { chooseAuthor } from "./authors";
import { Composer, paragraphs, recentParts, sentence } from "./compose";
import { divisionName } from "@/lib/mlb/teams";
import { oppShort, pDescribed, pitchingLine, pLast, pName, quoted, quotedEnd, recordText, storylineRef } from "./phrases";
import type { ArcEvent, ArticleDraft, JournalistInfo, WriterWorld } from "./types";
import { angleLine, signOff, type Mood } from "./voice";

interface Piece {
  headline: string;
  sub?: string | null;
  paras: Array<string | null | undefined | false>;
  players?: string[];
  breaking?: boolean;
  importance?: number;
  notes?: string[];
  /** Mood for the journalist's opinion line (0: no opinion line). */
  mood: Mood;
  /** The player the opinion is about, if any. */
  subject?: string | null;
}

interface X {
  w: WriterWorld;
  e: ArcEvent;
  c: Composer;
  T: string;
  author: JournalistInfo | null;
  personality: string;
}

type Builder = (x: X) => Piece | null;

interface Family {
  types: string[];
  build: Builder;
}

// ------------------------------------------------------------------ helpers

function num(e: ArcEvent, key: string): number | null {
  const v = e.facts[key];
  return typeof v === "number" ? v : null;
}

function bool(e: ArcEvent, key: string): boolean {
  return e.facts[key] === true;
}

function str(e: ArcEvent, key: string): string | null {
  const v = e.facts[key];
  return typeof v === "string" ? v : null;
}

function playerOf(e: ArcEvent): string | null {
  return str(e, "playerId") ?? e.playerIds[0] ?? null;
}

function cap(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

function Ap(n: number): string {
  return cap(apNumber(n));
}

function recordAt(x: X): string | null {
  const w = num(x.e, "wins");
  const l = num(x.e, "losses");
  if (w != null && l != null) return `${w}-${l}`;
  const r = x.e.gameId ? x.w.recordAfter.get(x.e.gameId) : undefined;
  return r ? recordText(r) : null;
}

function opponentOf(x: X): string | null {
  const id = str(x.e, "opponentId") ?? (x.e.gameId ? x.w.games.get(x.e.gameId)?.opponentId : null) ?? x.e.teamIds.find((t) => t !== x.w.userTeam.id) ?? null;
  return id ? oppShort(x.w, id) : null;
}

function scoreOf(x: X): string | null {
  const g = x.e.gameId ? x.w.games.get(x.e.gameId) : undefined;
  if (!g) return null;
  return g.runsFor > g.runsAgainst ? `${g.runsFor}-${g.runsAgainst}` : `${g.runsAgainst}-${g.runsFor}`;
}

function statLabel(stat: string, n: number): string {
  const l = MILESTONE_STAT_LABEL[stat as MilestoneStat];
  if (!l) return stat;
  return n === 1 ? l.singular : l.plural;
}

function rookie(x: X, id: string | null): boolean {
  return Boolean(id && x.w.players.get(id)?.isRookie);
}

// ------------------------------------------------------------------ streaks

const winStreak: Builder = (x) => {
  const { e, c, T } = x;
  const n = num(e, "length") ?? 0;
  const rec = recordAt(x);
  const opp = opponentOf(x);
  const score = scoreOf(x);
  const record = bool(e, "franchiseRecord");
  const rf = num(e, "runsFor");
  const ra = num(e, "runsAgainst");
  const logged = num(e, "loggedGamesInStreak") ?? n;
  const headline = record
    ? c.choose("ws.hl.record", [["a", `History: ${T} Set Franchise Record With ${ordinal(n)} Straight Win`], ["b", `${n} Straight: The Longest Winning Streak in ${T} History`]])
    : c.choose("ws.hl", [
        ["a", `${n} Straight: The ${T} Are Rolling`],
        ["b", `Inside the ${teamPossessive(T)} ${n}-Game Winning Streak`],
        ["c", `${T} Streak Reaches ${n}. How Real Is It?`],
        n >= 10 ? ["d", `Double Digits: ${T} Win ${ordinal(n)} Straight`] : null,
      ]);
  const lede = c.choose("ws.lede", [
    ["a", `The ${T} have won ${apNumber(n)} straight${opp && score ? `, the latest a ${score} win over the ${opp}` : ""}.${rec ? ` They're ${rec}.` : ""}`],
    ["b", `Make it ${apNumber(n)} in a row.${opp && score ? ` The ${T} beat the ${opp} ${score}` : ""}${rec ? `${opp && score ? " and" : ` The ${T}`} improved to ${rec}` : ""}.`],
  ]).replace(/\.\./g, ".");
  const recordLine = record ? `No ${T} team has ever won more consecutive games${num(e, "previousRecord") != null ? `; the previous record was ${num(e, "previousRecord")}` : ""}.` : null;
  const runs =
    rf != null && ra != null
      ? logged >= n
        ? `Over the streak, they've outscored opponents ${rf}-${ra}.`
        : `The streak began before tracking started; across the ${apNumber(logged)} logged games of it, they've outscored opponents ${rf}-${ra}.`
      : null;
  return { headline, sub: rec ? `${T} improve to ${rec}` : null, paras: [lede, sentence(recordLine, runs)], mood: 1, breaking: record, importance: record ? 5 : n >= 10 ? 4 : n >= 7 ? 3 : 2 };
};

const loseStreak: Builder = (x) => {
  const { e, c, T, w } = x;
  const n = num(e, "length") ?? 0;
  const rec = recordAt(x);
  const opp = opponentOf(x);
  const score = scoreOf(x);
  const record = bool(e, "franchiseRecord");
  const rf = num(e, "runsFor");
  const ra = num(e, "runsAgainst");
  const logged = num(e, "loggedGamesInStreak") ?? n;
  const headline = record
    ? c.choose("ls.hl.record", [["a", `${T} Lose ${ordinal(n)} Straight, Longest Skid in Franchise History`]])
    : c.choose("ls.hl", [
        ["a", `What's Wrong With the ${T}? Skid Reaches ${n}`],
        ["b", `${T} Drop ${ordinal(n)} Straight as Pressure Builds`],
        ["c", `${n} Losses in a Row and No Answers Yet for the ${T}`],
      ]);
  const lede = c.choose("ls.lede", [
    ["a", `The ${T} have lost ${apNumber(n)} straight${opp && score ? `, the latest a ${score} loss to the ${opp}` : ""}.${rec ? ` They've fallen to ${rec}.` : ""}`],
    ["b", `Another one got away.${opp && score ? ` The ${opp} beat the ${T} ${score}` : ` The ${T} lost again`}, extending the skid to ${apNumber(n)}${rec ? ` and dropping the club to ${rec}` : ""}.`],
  ]);
  const runs =
    rf != null && ra != null
      ? logged >= n
        ? `Opponents have outscored them ${ra}-${rf} during the skid.`
        : `The skid began before tracking started; in the ${apNumber(logged)} logged games of it, opponents have outscored them ${ra}-${rf}.`
      : null;
  const pressure = n >= 5 ? c.choose("ls.pressure", [["a", `The questions will keep coming for ${w.managerName} until it ends.`], ["b", `${w.managerName} will be asked about it before and after every game until it stops.`]]) : null;
  return { headline, sub: rec ? `${T} fall to ${rec}` : null, paras: [lede, sentence(runs, record ? "No team in franchise history has lost more consecutive games." : null), pressure], mood: -1, breaking: record, importance: record ? 4 : n >= 7 ? 4 : 3 };
};

const streakEnded: Builder = (x) => {
  const { e, c, T } = x;
  const n = num(e, "length") ?? 0;
  if (n < 5) return null;
  const won = e.type === "WIN_STREAK_ENDED";
  const opp = opponentOf(x);
  const score = scoreOf(x);
  const rec = recordAt(x);
  const headline = won
    ? c.choose("wse.hl", [["a", `${teamPossessive(T)} ${n}-Game Winning Streak Ends${opp ? ` Against the ${opp}` : ""}`], ["b", `All Good Things: ${T} Streak Stops at ${n}`]])
    : c.choose("lse.hl", [["a", `Skid Over: ${T} Snap ${n}-Game Losing Streak`], ["b", `Finally: ${T} Win and End ${n}-Game Slide`]]);
  const lede = won
    ? `The ${teamPossessive(T)} winning streak is over at ${apNumber(n)}${opp && score ? `, ended by a ${score} loss to the ${opp}` : ""}.${rec ? ` They're ${rec}.` : ""}`
    : `The ${T} are winners again. A ${score ?? ""} win${opp ? ` over the ${opp}` : ""} ended a ${apNumber(n)}-game losing streak.${rec ? ` They're ${rec}.` : ""}`.replace("A  win", "A win");
  const turn = won
    ? c.choose("wse.turn", [["a", "What matters now is the response."], ["b", "A streak that long leaves a mark either way; the next few games will say which."]])
    : c.choose("lse.turn", [["a", "One win doesn't fix everything, but it stops the bleeding."], ["b", "The relief was obvious. The work isn't done."]]);
  return { headline, paras: [lede, turn], mood: won ? 0 : 1, importance: n >= 8 ? 3 : 2 };
};

// --------------------------------------------------------- big single games

const noHitter: Builder = (x) => {
  const { e, c, T, w } = x;
  const sp = str(e, "starterId");
  const perfect = bool(e, "perfect");
  const opp = opponentOf(x);
  const score = scoreOf(x);
  const g = e.gameId ? w.games.get(e.gameId) : undefined;
  const line = g?.lines.find((l) => l.playerId === sp);
  const pl = line ? pitchingLine(line) : null;
  const who = sp ? pName(w, sp) : `The ${teamPossessive(T)} pitching staff`;
  const headline = perfect
    ? c.choose("nh.hl.p", [["a", `Perfect: ${sp ? pLast(w, sp) : T} Retires Every ${opp ?? "Opposing"} Batter`], ["b", `${sp ? pLast(w, sp) : T} Throws a Perfect Game`]])
    : c.choose("nh.hl", [["a", `No-Hitter: ${sp ? pLast(w, sp) : T} Silences the ${opp ?? "Opposition"}`], ["b", `${sp ? pLast(w, sp) : T} Throws a No-Hitter${score ? ` in ${score} Win` : ""}`]]);
  const lede = perfect
    ? `${who} threw a perfect game against the ${opp ?? "opposition"}${score ? `, a ${score} win` : ""}. Nobody reached base.`
    : `${who} no-hit the ${opp ?? "opposition"}${score ? ` in a ${score} win` : ""}.`;
  const detail = pl && sp ? `${pLast(w, sp)} ${pl}.` : null;
  const story = c.choose("nh.story", [
    ["a", "It's the kind of night that gets retold for decades."],
    ["b", "Everyone who was there will remember it."],
  ]);
  return { headline, paras: [lede, detail, story], players: sp ? [sp] : [], breaking: true, importance: 5, mood: 0 };
};

const cycle: Builder = (x) => {
  const { e, c, w, T } = x;
  const p = playerOf(x.e);
  if (!p) return null;
  const opp = opponentOf(x);
  const headline = c.choose("cyc.hl", [["a", `${pLast(w, p)} Hits for the Cycle`], ["b", `Single, Double, Triple, Homer: ${pLast(w, p)} Completes the Cycle`]]);
  const hits = num(e, "hits");
  const rbi = num(e, "rbi");
  return {
    headline,
    paras: [`${pDescribed(w, p)} hit for the cycle${opp ? ` against the ${opp}` : ""}${hits != null ? `, finishing with ${apNumber(hits)} hits` : ""}${rbi ? ` and ${apNumber(rbi)} RBI` : ""}.`, `It's one of the rarest feats in the sport, and it's now part of ${T} lore.`],
    players: [p],
    breaking: true,
    importance: 4,
    mood: 1,
    subject: pLast(w, p),
  };
};

const multiHr: Builder = (x) => {
  const { e, c, w, T } = x;
  const p = playerOf(e);
  const hr = num(e, "homeRuns") ?? 0;
  if (!p || hr < 3) return null;
  const opp = opponentOf(x);
  const rk = rookie(x, p);
  const headline = c.choose("mhr.hl", [
    ["a", `${rk ? "Rookie " : ""}${pLast(w, p)} Homers ${Ap(hr)} Times${opp ? ` Against the ${opp}` : ""}`],
    ["b", `${Ap(hr)}-Homer Night: ${pLast(w, p)} Puts on a Show`],
  ]);
  const hits = num(e, "hits");
  const ab = num(e, "atBats");
  const rbi = num(e, "rbi");
  const line = ab != null && hits != null ? `went ${hits}-for-${ab}` : null;
  return {
    headline,
    paras: [`${pDescribed(w, p)} hit ${apNumber(hr)} home runs${opp ? ` against the ${opp}` : ""}${line ? ` and ${line}` : ""}${rbi ? ` with ${apNumber(rbi)} RBI` : ""}.`, rk ? `Not bad for a rookie. Nights like this are how a young player's reputation is built.` : `It's the kind of night ${T} fans will be talking about for a while.`],
    players: [p],
    importance: hr >= 4 ? 5 : 4,
    breaking: hr >= 4,
    mood: 1,
    subject: pLast(w, p),
  };
};

const walkOff: Builder = (x) => {
  const { e, c, w, T } = x;
  const hero = str(e, "heroId");
  if (!hero) return null;
  const opp = opponentOf(x);
  const score = scoreOf(x);
  const headline = c.choose("wo.hl", [["a", `${pLast(w, hero)}: Walk-Off Hero`], ["b", `The Swing That Sent Everyone Home: ${pLast(w, hero)} Delivers`]]);
  const g = e.gameId ? w.games.get(e.gameId) : undefined;
  const extras = g && g.innings > 9 ? ` in the ${ordinal(g.innings)} inning` : "";
  return {
    headline,
    paras: [`${pDescribed(w, hero)} ended it with a walk-off hit${extras}, giving the ${T} a ${score ?? ""} win over the ${opp ?? "visitors"}.`.replace("a  win", "a win"), c.choose("wo.color", [["a", "The ballpark erupted. Teammates poured out of the dugout."], ["b", "Walk-offs are the best feeling in the sport, and this one was loud."]])],
    players: [hero],
    importance: 3,
    mood: 1,
    subject: pLast(w, hero),
  };
};

const comeback: Builder = (x) => {
  const { e, c, T } = x;
  const d = num(e, "deficit") ?? 0;
  if (d < 5) return null;
  const opp = opponentOf(x);
  const score = scoreOf(x);
  return {
    headline: c.choose("cb.hl", [["a", `Down ${d}, Never Out: ${T} Complete Stunning Comeback`], ["b", `From ${d} Runs Back: ${T} Rally Past the ${opp ?? "Opposition"}`]]),
    paras: [`The ${T} trailed by ${apNumber(d)} runs and came all the way back to beat the ${opp ?? "opposition"}${score ? ` ${score}` : ""}.`, c.choose("cb.color", [["a", "Comebacks like that can change how a team sees itself."], ["b", "It's the kind of win that gets brought up in September."]])],
    importance: 3,
    mood: 1,
  };
};

const blowoutLoss: Builder = (x) => {
  const { e, c, T } = x;
  const m = num(e, "margin") ?? 0;
  if (m < 10) return null;
  const opp = opponentOf(x);
  const score = scoreOf(x);
  return {
    headline: c.choose("bl.hl", [["a", `Ugly: ${opp ?? "Opponents"} Pound ${T}, ${score ?? ""}`.trim()], ["b", `${T} Embarrassed in ${score ?? ""} Loss`.replace("  ", " ")]]),
    paras: [`The ${opp ?? "opposition"} beat the ${T} ${score ?? ""}, a ${apNumber(m)}-run margin.`.replace("  ", " "), "There's not much to salvage from a game like that, other than the fact that it only counts once."],
    importance: 2,
    mood: -1,
  };
};

const gameMoment: Builder = (x) => {
  const { e, c, T, w } = x;
  const m = str(e, "moment");
  const opp = opponentOf(x);
  if (m === "BENCHES_CLEARED") {
    return {
      headline: c.choose("gm.bc", [["a", `Benches Clear as Tempers Flare Between ${T} and ${opp ?? "Opponents"}`], ["b", `Bad Blood: ${T}, ${opp ?? "Opponents"} Benches Empty`]]),
      paras: [`Tempers boiled over and the benches cleared during the ${teamPossessive(T)} game against the ${opp ?? "opposition"}.`, "Whether it lingers depends on the next meeting."],
      importance: 3,
      mood: 0,
    };
  }
  if (m === "MANAGER_EJECTED") {
    return {
      headline: c.choose("gm.me", [["a", `${w.managerName} Ejected Against the ${opp ?? "Opposition"}`], ["b", `${w.managerName} Gets the Thumb`]]),
      paras: [`${w.managerName} was ejected during the ${teamPossessive(T)} game against the ${opp ?? "opposition"}.`, "Some will call it a spark. Others will call it a distraction."],
      importance: 2,
      mood: 0,
    };
  }
  return null;
};

// --------------------------------------------------------- player form

const hotPlayer: Builder = (x) => {
  const { e, c, w, T } = x;
  const p = playerOf(e);
  if (!p) return null;
  const L = pLast(w, p);
  const rk = rookie(x, p) ? "Rookie " : "";
  const lb = bool(e, "lowerBound");
  let headline = "";
  let fact = "";
  switch (e.type) {
    case "HR_BURST": {
      const hr = num(e, "homeRuns") ?? 0;
      const g = num(e, "windowGames") ?? 0;
      headline = c.choose("hot.hr", [["a", `${rk}${L} Can't Stop Homering: ${lb ? "At Least " : ""}${hr} in ${g} Games`], ["b", `${rk}${L} Is on a Home Run Tear`]]);
      fact = `${pDescribed(w, p)} has ${lb ? "at least " : ""}${apNumber(hr)} home runs in the last ${apNumber(g)} games.${lb ? " (Only notable games are logged in this universe, so the true count could be higher.)" : ""}`;
      break;
    }
    case "PLAYER_HOT":
      headline = c.choose("hot.tag", [["a", `${rk}${L} Is Locked In`], ["b", `${L} Is the Hottest Bat in the ${T} Lineup`]]);
      fact = `${pDescribed(w, p)} has been flagged as on fire in ${apNumber(num(e, "taggedGames") ?? 2)} of the last few games.`;
      break;
    case "HITTING_STREAK": {
      const n = num(e, "length") ?? 0;
      headline = c.choose("hot.hs", [["a", `${L}'s Hitting Streak Reaches ${n}`], ["b", `${n} Straight Games With a Hit for ${L}`]]);
      fact = `${pDescribed(w, p)} has hit safely in ${lb ? "at least " : ""}${apNumber(n)} straight games.`;
      break;
    }
    case "CARRYING_TEAM":
      headline = c.choose("hot.carry", [["a", `${L} Is Carrying the ${T}`], ["b", `The ${T} Go as ${L} Goes`]]);
      fact = `${pDescribed(w, p)} has been named player of the game ${apNumber(num(e, "count") ?? 3)} times in the last ${apNumber(num(e, "windowGames") ?? 7)} games.`;
      break;
    case "CLUTCH_RUN":
      headline = c.choose("hot.clutch", [["a", `Clutch Again: ${L} Keeps Delivering`], ["b", `When It Matters, ${L} Comes Through`]]);
      fact = `${pDescribed(w, p)} has delivered ${apNumber(num(e, "count") ?? 3)} clutch or game-winning hits in the last ${apNumber(num(e, "windowGames") ?? 12)} games.`;
      break;
    case "POWER_PACE": {
      const pace = num(e, "pace") ?? 0;
      const hr = num(e, "homeRuns") ?? 0;
      headline = c.choose("hot.pace", [["a", `${L} on Pace for ${pace} Home Runs`], ["b", `${rk}${L}'s Power Surge Has a Number Attached: ${pace}`]]);
      fact = `${pDescribed(w, p)} has ${lb ? "at least " : ""}${apNumber(hr)} home runs through ${apNumber(num(e, "teamGames") ?? 0)} team games, a pace for ${pace} over a full season.`;
      break;
    }
    case "ACE_FORM":
      headline = c.choose("hot.ace", [["a", `${L} Has Pitched Like an Ace`], ["b", `${rk}${L} Is the Best Arm on the Staff Right Now`]]);
      fact = `${pDescribed(w, p)} owns a ${String(e.display.era ?? num(e, "era"))} ERA over ${apNumber(num(e, "starts") ?? 0)} starts.`;
      break;
    case "QS_STREAK": {
      const n = num(e, "length") ?? 0;
      headline = c.choose("hot.qs", [["a", `${L} Strings Together ${n} Straight Quality Starts`], ["b", `Steady as They Come: ${n} Quality Starts in a Row for ${L}`]]);
      fact = `${pDescribed(w, p)} has turned in ${apNumber(n)} straight quality starts.`;
      break;
    }
    case "SCORELESS_STREAK": {
      const inn = num(e, "innings") ?? 0;
      headline = c.choose("hot.zero", [["a", `${L}'s Scoreless Streak Hits ${inn} Innings`], ["b", `${inn} Innings and Counting: ${L} Keeps Putting Up Zeros`]]);
      fact = `${pDescribed(w, p)} hasn't allowed ${bool(e, "earnedOnly") ? "an earned run" : "a run"} in ${apNumber(inn)} straight innings.`;
      break;
    }
    case "SAVE_STREAK": {
      const n = num(e, "length") ?? 0;
      headline = c.choose("hot.sv", [["a", `${L} Converts ${n} Straight Saves`], ["b", `Lights Out: ${L} Is ${n}-for-${n} in Save Chances`]]);
      fact = `${pDescribed(w, p)} has converted ${apNumber(n)} straight save chances.`;
      break;
    }
    default:
      return null;
  }
  return { headline, paras: [fact], players: [p], mood: 1, subject: L, importance: e.significance >= 70 ? 3 : 2 };
};

const coldPlayer: Builder = (x) => {
  const { e, c, w } = x;
  const p = playerOf(e);
  if (!p) return null;
  const L = pLast(w, p);
  let headline = "";
  let fact = "";
  switch (e.type) {
    case "PLAYER_SLUMP":
      headline = c.choose("cold.tag", [["a", `${L}'s Slump Deepens`], ["b", `Searching: ${L} Can't Find a Rhythm`]]);
      fact = `${pDescribed(w, p)} has been flagged as slumping in ${apNumber(num(e, "taggedGames") ?? 2)} of the last few games.`;
      break;
    case "HITLESS_SLUMP": {
      const ab = num(e, "hitlessAtBats") ?? 0;
      const lb = bool(e, "lowerBound");
      headline = c.choose("cold.hitless", [["a", `${L} Is 0-for-${ab}${lb ? "+" : ""}`], ["b", `${L}'s Drought Reaches ${ab} At-Bats`]]);
      fact = `${pDescribed(w, p)} is hitless in ${lb ? "at least " : ""}${apNumber(ab)} straight at-bats.`;
      break;
    }
    case "POOR_START_STREAK": {
      const n = num(e, "length") ?? 0;
      headline = c.choose("cold.starts", [["a", `${L} Searching for Answers After ${n} Rough Starts`], ["b", `${n} Straight Rough Outings for ${L}`]]);
      fact = `${pDescribed(w, p)} has had ${apNumber(n)} straight rough starts.`;
      break;
    }
    case "CLOSER_STRUGGLES":
      headline = c.choose("cold.closer", [["a", `Ninth-Inning Worries: ${L} Is Struggling`], ["b", `${L}'s Rough Patch Puts the Ninth in Question`]]);
      fact = `${pDescribed(w, p)} has blown ${apNumber(num(e, "count") ?? 2)} saves in the last ${apNumber(num(e, "windowGames") ?? 8)} games.`;
      break;
    default:
      return null;
  }
  return { headline, paras: [fact], players: [p], mood: -1, subject: L, importance: 2 };
};

const slumpBroken: Builder = (x) => {
  const { e, c, w } = x;
  const p = playerOf(e);
  if (!p) return null;
  const L = pLast(w, p);
  const ab = num(e, "hitlessAtBats");
  const hits = num(e, "hits");
  const hr = num(e, "homeRuns");
  const how = hr ? `with ${hr === 1 ? "a home run" : `${apNumber(hr)} home runs`}` : hits ? `with ${apNumber(hits)} hit${hits === 1 ? "" : "s"}` : "";
  return {
    headline: c.choose("sb.hl", [["a", `${L} Breaks Out${ab ? ` After 0-for-${ab}` : ""}`], ["b", `Back on Track: ${L} Snaps Out of It`]]),
    paras: [`${pDescribed(w, p)} broke out of a slump ${how}${ab ? `, ending a ${apNumber(ab)}-at-bat hitless stretch` : ""}.`.replace(" ,", ",").replace(/\s+\./, ".")],
    players: [p],
    mood: 1,
    subject: L,
    importance: 2,
  };
};

const hittingStreakEnded: Builder = (x) => {
  const { e, c, w } = x;
  const p = playerOf(e);
  const n = num(e, "length") ?? 0;
  if (!p || n < 20) return null;
  return {
    headline: c.choose("hse.hl", [["a", `${pLast(w, p)}'s ${n}-Game Hitting Streak Ends`], ["b", `The Streak Is Over: ${pLast(w, p)} Stopped at ${n}`]]),
    paras: [`${pDescribed(w, p)} went hitless, ending a ${apNumber(n)}-game hitting streak.`, "Streaks like that are remembered long after they end."],
    players: [p],
    mood: 0,
    importance: 3,
  };
};

// --------------------------------------------------------- milestones

const milestone: Builder = (x) => {
  const { e, c, w, T } = x;
  const p = playerOf(e);
  if (!p) return null;
  const L = pLast(w, p);
  const stat = str(e, "stat") ?? "HR";
  const T_ = num(e, "threshold") ?? 0;
  const total = num(e, "total") ?? T_;
  const lb = bool(e, "lowerBound");
  switch (e.type) {
    case "MILESTONE_REACHED":
      return {
        headline: lb
          ? c.choose("ms.lb.hl", [["a", `${L} Passes ${T_.toLocaleString("en-US")} Career ${cap(statLabel(stat, 2))}`]])
          : c.choose("ms.hl", [["a", `${L} Reaches ${T_.toLocaleString("en-US")} Career ${cap(statLabel(stat, 2))}`], ["b", `Milestone: ${T_.toLocaleString("en-US")} ${cap(statLabel(stat, 2))} for ${L}`]]),
        paras: [
          lb
            ? `${pDescribed(w, p)} is now past ${T_.toLocaleString("en-US")} career ${statLabel(stat, 2)}. The career total entering the season is only partly known (earlier seasons were tracked in notable-performance mode), so the exact day the mark fell can't be pinned down.`
            : `${pDescribed(w, p)} reached ${T_.toLocaleString("en-US")} career ${statLabel(stat, 2)}${e.gameId ? `${opponentOf(x) ? ` against the ${opponentOf(x)}` : ""}` : ""}.`,
          T_ >= 500 || (stat === "H" && T_ >= 2000) || (stat === "K" && T_ >= 2000) ? "Very few players in the history of the sport have reached it." : "It's a milestone worth pausing on.",
        ],
        players: [p],
        breaking: !lb && T_ >= 500,
        importance: T_ >= 500 ? 4 : 3,
        mood: 1,
        subject: L,
      };
    case "MILESTONE_APPROACHING": {
      const rem = num(e, "remaining") ?? 0;
      return {
        headline: c.choose("msa.hl", [["a", `${L} Is ${rem} Away From ${T_.toLocaleString("en-US")} ${cap(statLabel(stat, 2))}`], ["b", `The Countdown Is On: ${L} Nears ${T_.toLocaleString("en-US")}`]]),
        paras: [`${pDescribed(w, p)} has ${total.toLocaleString("en-US")} career ${statLabel(stat, total)}, ${apNumber(rem)} short of ${T_.toLocaleString("en-US")}.`],
        players: [p],
        importance: 2,
        mood: 1,
        subject: L,
      };
    }
    case "SEASON_MILESTONE":
      return {
        headline: c.choose("sms.hl", [["a", `${L} Reaches ${T_} ${cap(statLabel(stat, T_))} on the Season`], ["b", `${T_} and Counting: ${L}'s Big Year Continues`]]),
        paras: [`${pDescribed(w, p)} has ${lb ? "at least " : ""}${total} ${statLabel(stat, total)} this season.${lb ? " Only notable games are logged in this universe, so the true number may be higher." : ""}`],
        players: [p],
        importance: 2,
        mood: 1,
        subject: L,
      };
    case "FIRST_CAREER":
      return {
        headline: c.choose("fc.hl", [["a", `First of Many? ${L} Collects First Career ${cap(statLabel(stat, 1))}`], ["b", `${L} Gets the First One Out of the Way`]]),
        paras: [`${pDescribed(w, p)} recorded a first career ${statLabel(stat, 1)}${opponentOf(x) ? ` against the ${opponentOf(x)}` : ""}.`, `The ${T} will be keeping the ball.`],
        players: [p],
        importance: 2,
        mood: 1,
        subject: L,
      };
    case "MLB_DEBUT":
      return {
        headline: c.choose("deb.hl", [["a", `${pName(w, p)} Makes Major League Debut`], ["b", `Welcome to the Show: ${L} Debuts for the ${T}`]]),
        paras: [`${pDescribed(w, p)} made a major league debut${opponentOf(x) ? ` against the ${opponentOf(x)}` : ""}.`, "Every career starts somewhere."],
        players: [p],
        importance: 2,
        mood: 1,
        subject: L,
      };
    default:
      return null;
  }
};

// --------------------------------------------------------- team trends

const teamTrend: Builder = (x) => {
  const { e, c, T, w } = x;
  const rec = recordAt(x);
  const d = e.display;
  const pct = typeof d.pct === "string" ? d.pct : null;
  const exp = typeof d.expectedPct === "string" ? d.expectedPct : null;
  let headline = "";
  let fact = "";
  let mood: Mood = 0;
  let importance = 2;
  switch (e.type) {
    case "UNDERPERFORMING":
      headline = c.choose("tt.under", [["a", `The ${T} Aren't Living Up to Expectations`], ["b", `${rec ?? ""}: Is This the ${T} Team Anyone Expected?`.replace(/^: /, "")]]);
      fact = `At ${rec}${pct ? ` (${pct})` : ""}, the ${T} are well short of the pace expected of a club built to ${designationGoal(w)}${exp ? `, roughly a ${exp} team` : ""}.`;
      mood = -1;
      importance = 3;
      break;
    case "OVERPERFORMING":
      headline = c.choose("tt.over", [["a", `The ${T} Are Ahead of Schedule`], ["b", `Nobody Expected This From the ${T}`]]);
      fact = `At ${rec}${pct ? ` (${pct})` : ""}, the ${T} are outpacing the expectations for a club built to ${designationGoal(w)}.`;
      mood = 1;
      importance = 3;
      break;
    case "COLLAPSE":
      headline = c.choose("tt.collapse", [["a", `The ${T} Are Coming Apart`], ["b", `From Contender to Crisis: The ${teamPossessive(T)} Slide`]]);
      fact = `The ${T} have won just ${apNumber(num(e, "last15Wins") ?? 0)} of their last 15 games and have fallen to ${rec}${typeof d.peak === "string" ? ` after peaking at ${d.peak}` : ""}.`;
      mood = -1;
      importance = 4;
      break;
    case "SURGE":
      headline = c.choose("tt.surge", [["a", `The ${T} Are Surging`], ["b", `Hottest Team Around? The ${T} Make Their Case`]]);
      fact = `The ${T} have won ${apNumber(num(e, "last15Wins") ?? 0)} of their last 15 games and sit at ${rec}.`;
      mood = 1;
      importance = 3;
      break;
    case "HOT_START":
    case "COLD_START": {
      const games = num(e, "games") ?? 0;
      const hot = e.type === "HOT_START";
      headline = hot
        ? c.choose("tt.hotstart", [["a", `${rec} Start Has the ${T} Dreaming`], ["b", `Fast Start: The ${T} Are ${rec}`]])
        : c.choose("tt.coldstart", [["a", `${rec} Start Puts the ${T} in an Early Hole`], ["b", `Slow Start: The ${T} Are ${rec}`]]);
      fact = `${games} games in, the ${T} are ${rec}${pct ? ` (${pct})` : ""}.`;
      mood = hot ? 1 : -1;
      importance = 3;
      break;
    }
    case "GAMES_OVER_500":
      headline = c.choose("tt.over500", [["a", `${T} Climb ${num(e, "over")} Games Over .500`], ["b", `${num(e, "over")} Over: The ${T} Keep Climbing`]]);
      fact = `The ${T} are ${rec}, ${apNumber(num(e, "over") ?? 0)} games over .500.`;
      mood = 1;
      break;
    case "GAMES_UNDER_500":
      headline = c.choose("tt.under500", [["a", `${T} Sink ${num(e, "under")} Games Under .500`], ["b", `${num(e, "under")} Under: The Hole Gets Deeper`]]);
      fact = `The ${T} are ${rec}, ${apNumber(num(e, "under") ?? 0)} games under .500.`;
      mood = -1;
      importance = 3;
      break;
    case "BACK_TO_500":
      headline = c.choose("tt.back500", [["a", `Back to Even: ${T} Climb to .500`], ["b", `${rec}: The ${T} Have Dug Out`]]);
      fact = `The ${T} are back to .500 at ${rec}${num(e, "deepest") ? ` after falling as many as ${apNumber(num(e, "deepest")!)} games under` : ""}.`;
      mood = 1;
      importance = 3;
      break;
    case "ABOVE_500":
      headline = c.choose("tt.above500", [["a", `${T} Move Above .500`], ["b", `Winning Record: ${T} Climb to ${rec}`]]);
      fact = `The ${T} are above .500 at ${rec}.`;
      mood = 1;
      break;
    case "WIN_MILESTONE":
    case "LOSS_MILESTONE": {
      const win = e.type === "WIN_MILESTONE";
      const n = win ? num(e, "wins") : num(e, "losses");
      headline = win ? c.choose("tt.winms", [["a", `Win No. ${n} for the ${T}`]]) : c.choose("tt.lossms", [["a", `Loss No. ${n}: A Grim Number for the ${T}`]]);
      fact = win ? `The ${T} have ${n} wins. They're ${rec}.` : `The ${T} have lost ${n} games. They're ${rec}.`;
      mood = win ? 1 : -1;
      break;
    }
    case "OFFENSE_SLUMP":
      headline = c.choose("tt.offslump", [["a", `Where Did the ${teamPossessive(T)} Offense Go?`], ["b", `The ${T} Can't Score`]]);
      fact = `The ${T} have scored ${num(e, "runs")} runs over their last ${apNumber(num(e, "games") ?? 0)} games.`;
      mood = -1;
      importance = 3;
      break;
    case "OFFENSE_SURGE":
      headline = c.choose("tt.offsurge", [["a", `The ${teamPossessive(T)} Bats Are Booming`], ["b", `Runs in Bunches: The ${teamPossessive(T)} Offense Is Rolling`]]);
      fact = `The ${T} have scored ${num(e, "runs")} runs over their last ${apNumber(num(e, "games") ?? 0)} games.`;
      mood = 1;
      break;
    case "PITCHING_DOMINANCE":
      headline = c.choose("tt.pitch", [["a", `The ${teamPossessive(T)} Pitching Staff Is Dominating`], ["b", `Runs Are Hard to Come By Against the ${T}`]]);
      fact = `The ${T} have allowed ${num(e, "runsAllowed")} runs over their last ${apNumber(num(e, "games") ?? 0)} games.`;
      mood = 1;
      break;
    case "BULLPEN_TROUBLE": {
      const ids = Array.isArray(e.facts.pitcherIds) ? (e.facts.pitcherIds as string[]) : [];
      headline = c.choose("tt.pen", [["a", `The ${teamPossessive(T)} Bullpen Is a Problem`], ["b", `Late-Inning Trouble Keeps Haunting the ${T}`]]);
      fact = `The bullpen has given away ${apNumber(num(e, "blown") ?? 0)} late leads in the last ${apNumber(num(e, "games") ?? 0)} games${ids.length ? `, with ${ids.map((id) => pName(w, id)).join(" and ")} among those charged` : ""}.`;
      mood = -1;
      importance = 3;
      break;
    }
    case "HOME_DOMINANCE":
    case "HOME_STRUGGLES":
    case "ROAD_WARRIORS":
    case "ROAD_STRUGGLES": {
      const split = typeof d.split === "string" ? d.split : `${num(e, "wins")}-${num(e, "losses")}`;
      const good = e.type === "HOME_DOMINANCE" || e.type === "ROAD_WARRIORS";
      const home = e.type.startsWith("HOME");
      headline = home
        ? good
          ? c.choose("tt.homegood", [["a", `No Place Like Home: ${T} ${split} at Home`]])
          : c.choose("tt.homebad", [["a", `Home Hasn't Been Sweet for the ${T} (${split})`]])
        : good
          ? c.choose("tt.roadgood", [["a", `Road Warriors: ${T} ${split} Away From Home`]])
          : c.choose("tt.roadbad", [["a", `The ${T} Can't Win on the Road (${split})`]]);
      fact = `The ${T} are ${split} ${home ? "at home" : "on the road"} this season.`;
      mood = good ? 1 : -1;
      break;
    }
    case "RUN_DIFF_LUCKY":
    case "RUN_DIFF_UNLUCKY": {
      const diff = num(e, "runDiff") ?? 0;
      const lucky = e.type === "RUN_DIFF_LUCKY";
      headline = lucky ? c.choose("tt.lucky", [["a", `Are the ${T} Getting Lucky?`], ["b", `The ${teamPossessive(T)} Record Is Outrunning Their Run Differential`]]) : c.choose("tt.unlucky", [["a", `The ${T} Deserve Better Than ${rec}`], ["b", `Run Differential Says the ${T} Are Better Than Their Record`]]);
      fact = `The ${T} are ${rec} with a run differential of ${diff > 0 ? "+" : ""}${diff}.`;
      mood = lucky ? -1 : 1;
      break;
    }
    case "ONE_RUN_MAGIC":
    case "ONE_RUN_HEARTBREAK": {
      const split = typeof d.split === "string" ? d.split : `${num(e, "wins")}-${num(e, "losses")}`;
      const good = e.type === "ONE_RUN_MAGIC";
      headline = good ? c.choose("tt.onerunup", [["a", `${T} Keep Winning the Close Ones (${split})`]]) : c.choose("tt.onerundown", [["a", `Close but Not Enough: ${T} ${split} in One-Run Games`]]);
      fact = `The ${T} are ${split} in one-run games.`;
      mood = good ? 1 : -1;
      break;
    }
    default:
      return null;
  }
  return { headline, paras: [fact], mood, importance };
};

function designationGoal(w: WriterWorld): string {
  switch (w.designation) {
    case "REBUILD":
      return "rebuild";
    case "DEVELOPING":
      return "take a step forward";
    case "CONTENDER":
      return "contend";
    default:
      return "win now";
  }
}

// --------------------------------------------------------- series

const series: Builder = (x) => {
  const { e, c, T } = x;
  const opp = opponentOf(x) ?? "opponent";
  const wns = num(e, "wins") ?? 0;
  const ls = num(e, "losses") ?? 0;
  const rf = num(e, "runsFor");
  const ra = num(e, "runsAgainst");
  const runs = rf != null && ra != null ? `The ${T} ${rf >= ra ? "outscored" : "were outscored by"} the ${opp} ${Math.max(rf, ra)}-${Math.min(rf, ra)} in the series.` : null;
  const notes: string[] = [];
  const src = str(e, "standingsSource");
  if (src && src !== "CALCULATED") notes.push(`Opponent's record: ${STANDINGS_SOURCE_LABEL[src] ?? src}`);
  const oppRec = typeof e.display.oppRecord === "string" ? e.display.oppRecord : null;
  switch (e.type) {
    case "SWEEP":
      return { headline: c.choose("sr.sweep", [["a", `Brooms Out: ${T} Sweep the ${opp}`], ["b", `${T} Complete ${wns}-Game Sweep of the ${opp}`]]), paras: [`The ${T} swept the ${opp}, ${wns}-0.`, runs], mood: 1, importance: 3 };
    case "SWEPT":
      return { headline: c.choose("sr.swept", [["a", `Swept: ${opp} Take All ${ls} From the ${T}`], ["b", `${T} Swept Away by the ${opp}`]]), paras: [`The ${opp} swept the ${T}, ${ls}-0.`, runs], mood: -1, importance: 3 };
    case "RIVALRY_SERIES": {
      const res = str(e, "result");
      const head = res === "WON" ? c.choose("sr.riv.w", [["a", `${T} Take the Series From the Rival ${opp}`]]) : res === "LOST" ? c.choose("sr.riv.l", [["a", `Rival ${opp} Take the Series From the ${T}`]]) : c.choose("sr.riv.s", [["a", `${T} and ${opp} Split a Heated Series`]]);
      return { headline: head, paras: [`The ${T} ${res === "WON" ? "won" : res === "LOST" ? "lost" : "split"} their series with the rival ${opp}, ${res === "LOST" ? `${ls}-${wns}` : `${wns}-${ls}`}.`, runs, "These games always mean a little more."], mood: res === "WON" ? 1 : res === "LOST" ? -1 : 0, importance: 3 };
    }
    case "SERIES_WIN_VS_CONTENDER":
      return { headline: c.choose("sr.vsgood", [["a", `${T} Pass a Test, Taking the Series From the ${opp}`], ["b", `Statement Series: ${T} Beat the ${opp}`]]), paras: [`The ${T} took ${wns} of ${wns + ls} from the ${opp}${oppRec ? `, who entered the series at ${oppRec}` : ""}.`, runs], mood: 1, importance: 3, notes };
    case "SWEPT_BY_CONTENDER":
      return { headline: c.choose("sr.sweptgood", [["a", `Measuring Stick: ${opp} Sweep the ${T}`]]), paras: [`The ${opp}${oppRec ? `, ${oppRec} entering the series,` : ""} swept the ${T}.`, runs, "The gap between the two clubs looked real."], mood: -1, importance: 3, notes };
    case "SERIES_LOSS_VS_WEAK":
      return { headline: c.choose("sr.lossweak", [["a", `${T} Drop a Series They Should Have Won`], ["b", `Head-Scratcher: ${T} Lose Series to the ${opp}`]]), paras: [`The ${T} lost ${ls} of ${wns + ls} to the ${opp}${oppRec ? `, who entered the series at ${oppRec}` : ""}.`, runs], mood: -1, importance: 2, notes };
    case "HOMESTAND_SUCCESS":
    case "HOMESTAND_FLOP":
    case "ROAD_TRIP_SUCCESS":
    case "ROAD_TRIP_FLOP": {
      const home = e.type.startsWith("HOMESTAND");
      const good = e.type.endsWith("SUCCESS");
      const trip = typeof e.display.tripRecord === "string" ? e.display.tripRecord : `${wns}-${ls}`;
      const games = typeof e.display.games === "number" ? e.display.games : wns + ls;
      const headline = home
        ? good
          ? c.choose("sr.home.good", [["a", `${trip} Homestand Has the ${T} Feeling Good`]])
          : c.choose("sr.home.bad", [["a", `A ${trip} Homestand the ${T} Would Rather Forget`]])
        : good
          ? c.choose("sr.road.good", [["a", `${T} Return From a ${trip} Road Trip`]])
          : c.choose("sr.road.bad", [["a", `${trip}: A Road Trip to Forget for the ${T}`]]);
      return { headline, paras: [`The ${T} went ${trip} over a ${apNumber(games)}-game ${home ? "homestand" : "road trip"}${recordAt(x) ? ` and are ${recordAt(x)}` : ""}.`], mood: good ? 1 : -1, importance: 2 };
    }
    default:
      return null;
  }
};

// --------------------------------------------------------- race and October

const race: Builder = (x) => {
  const { e, c, T, w } = x;
  const rec = recordAt(x);
  const src = str(e, "source");
  const notes = src && src !== "CALCULATED" ? [`Standings: ${STANDINGS_SOURCE_LABEL[src] ?? src}`] : [];
  const div = divisionName(w.userTeam.league, w.userTeam.division);
  const otherId = str(e, "otherTeamId") ?? str(e, "leaderId");
  const other = otherId ? oppShort(w, otherId) : null;
  switch (e.type) {
    case "DIVISION_LEAD_TAKEN": {
      const ga = typeof e.display.gamesAhead === "number" ? e.display.gamesAhead : null;
      return { headline: c.choose("race.took", [["a", `${T} Take Over First Place in the ${div}`], ["b", `First Place: ${T} Pass the ${other ?? "Pack"}`]]), paras: [`The ${T} (${rec}) moved into first place in the ${div}${other ? `, ${ga ? `${formatGamesBack(ga)} game${ga === 1 ? "" : "s"} ` : ""}ahead of the ${other}` : ""}.`], mood: 1, importance: 3, notes };
    }
    case "DIVISION_LEAD_LOST":
      return { headline: c.choose("race.lost", [["a", `${T} Slip Out of First Place`], ["b", `The ${other ?? "Pack"} Overtake the ${T} in the ${div}`]]), paras: [`The ${T} (${rec}) are no longer alone in first place${other ? `; the ${other} have moved ahead` : ""}.`], mood: -1, importance: 3, notes };
    case "DIVISION_CLINCHED":
      return { headline: c.choose("race.clinch", [["a", `Champions of the ${div}: ${T} Clinch the Division`], ["b", `${T} Clinch the ${div}`]]), paras: [`The ${T} (${rec}) have clinched the ${div}.`, "Champagne, goggles and a clubhouse that earned it."], mood: 1, importance: 5, breaking: true, notes };
    case "DIVISION_ELIMINATED":
      return { headline: c.choose("race.elim", [["a", `${T} Eliminated From the ${div} Race`]]), paras: [`The ${T} (${rec}) have been mathematically eliminated from the ${div} race${other ? `, with the ${other} out of reach` : ""}.`], mood: -1, importance: 3, notes };
    default:
      return null;
  }
};

const october: Builder = (x) => {
  const { e, c, T } = x;
  const opp = opponentOf(x);
  const round = typeof e.display.roundLabel === "string" ? e.display.roundLabel : "the postseason";
  const wns = num(e, "wins") ?? 0;
  const ls = num(e, "losses") ?? 0;
  const back = num(e, "cameBackFrom") ?? 0;
  switch (e.type) {
    case "POSTSEASON_APPEARANCE":
      return { headline: c.choose("oct.in", [["a", `October Baseball Is Back for the ${T}`], ["b", `${T} Open the Postseason`]]), paras: [`The ${T} are in the postseason after a ${recordAt(x) ?? ""} regular season.`.replace("a  regular", "a regular")], mood: 1, importance: 4 };
    case "POSTSEASON_SERIES_WON":
      return { headline: c.choose("oct.won", [["a", `${T} Advance, Beating the ${opp ?? "Opposition"} in the ${round}`], ["b", `On to the Next Round: ${T} Win the ${round}`]]), paras: [`The ${T} beat the ${opp ?? "opposition"} ${wns}-${ls} to win the ${round}.`, back >= 2 ? `They did it after trailing in the series by ${apNumber(back)} games.` : null], mood: 1, importance: 4, breaking: true };
    case "ELIMINATED":
      return { headline: c.choose("oct.out", [["a", `Season Over: ${T} Eliminated by the ${opp ?? "Opposition"}`], ["b", `The ${opp ?? "Opposition"} End the ${teamPossessive(T)} Season`]]), paras: [`The ${T} were eliminated by the ${opp ?? "opposition"} in the ${round}, ${ls}-${wns}.`, bool(e, "bigRegularSeason") ? "It's a bitter end to a big regular season." : null], mood: -1, importance: 4 };
    case "CHAMPIONSHIP":
      return { headline: c.choose("oct.champ", [["a", `WORLD CHAMPIONS: The ${T} Win the World Series`], ["b", `Champions: ${T} Win It All`]]), paras: [`The ${T} are World Series champions, beating the ${opp ?? "opposition"} ${wns}-${ls}.`, back >= 2 ? `They came back from ${apNumber(back)} games down in the series to do it.` : null, "This one belongs to everyone who waited for it."], mood: 1, importance: 5, breaking: true };
    default:
      return null;
  }
};

// --------------------------------------------------------- registry

const FAMILIES: Record<string, Family> = {
  WIN_STREAK: { types: ["FEATURE", "OPINION", "ANALYSIS"], build: winStreak },
  LOSING_STREAK: { types: ["OPINION", "ANALYSIS", "FEATURE"], build: loseStreak },
  WIN_STREAK_ENDED: { types: ["ANALYSIS", "OPINION"], build: streakEnded },
  LOSING_STREAK_ENDED: { types: ["FEATURE", "OPINION"], build: streakEnded },
  NO_HITTER: { types: ["BREAKING"], build: noHitter },
  CYCLE: { types: ["BREAKING"], build: cycle },
  MULTI_HR_GAME: { types: ["FEATURE"], build: multiHr },
  WALK_OFF_WIN: { types: ["FEATURE"], build: walkOff },
  COMEBACK_WIN: { types: ["FEATURE", "OPINION"], build: comeback },
  BLOWOUT_LOSS: { types: ["OPINION"], build: blowoutLoss },
  GAME_MOMENT: { types: ["FEATURE"], build: gameMoment },
  HR_BURST: { types: ["FEATURE", "ANALYSIS"], build: hotPlayer },
  PLAYER_HOT: { types: ["FEATURE"], build: hotPlayer },
  HITTING_STREAK: { types: ["FEATURE", "HISTORY"], build: hotPlayer },
  CARRYING_TEAM: { types: ["FEATURE", "OPINION"], build: hotPlayer },
  CLUTCH_RUN: { types: ["FEATURE"], build: hotPlayer },
  POWER_PACE: { types: ["ANALYSIS"], build: hotPlayer },
  ACE_FORM: { types: ["ANALYSIS", "FEATURE"], build: hotPlayer },
  QS_STREAK: { types: ["ANALYSIS"], build: hotPlayer },
  SCORELESS_STREAK: { types: ["FEATURE", "HISTORY"], build: hotPlayer },
  SAVE_STREAK: { types: ["ANALYSIS"], build: hotPlayer },
  PLAYER_SLUMP: { types: ["ANALYSIS", "OPINION"], build: coldPlayer },
  HITLESS_SLUMP: { types: ["ANALYSIS", "OPINION"], build: coldPlayer },
  POOR_START_STREAK: { types: ["ANALYSIS", "OPINION"], build: coldPlayer },
  CLOSER_STRUGGLES: { types: ["OPINION", "ANALYSIS"], build: coldPlayer },
  SLUMP_BROKEN: { types: ["FEATURE"], build: slumpBroken },
  HITTING_STREAK_ENDED: { types: ["HISTORY"], build: hittingStreakEnded },
  MILESTONE_REACHED: { types: ["HISTORY"], build: milestone },
  MILESTONE_APPROACHING: { types: ["HISTORY", "FEATURE"], build: milestone },
  SEASON_MILESTONE: { types: ["ANALYSIS"], build: milestone },
  FIRST_CAREER: { types: ["FEATURE"], build: milestone },
  MLB_DEBUT: { types: ["FEATURE"], build: milestone },
  UNDERPERFORMING: { types: ["OPINION", "ANALYSIS"], build: teamTrend },
  OVERPERFORMING: { types: ["ANALYSIS", "OPINION"], build: teamTrend },
  COLLAPSE: { types: ["OPINION"], build: teamTrend },
  SURGE: { types: ["ANALYSIS", "FEATURE"], build: teamTrend },
  HOT_START: { types: ["ANALYSIS"], build: teamTrend },
  COLD_START: { types: ["OPINION"], build: teamTrend },
  GAMES_OVER_500: { types: ["ANALYSIS"], build: teamTrend },
  GAMES_UNDER_500: { types: ["OPINION"], build: teamTrend },
  BACK_TO_500: { types: ["FEATURE", "ANALYSIS"], build: teamTrend },
  ABOVE_500: { types: ["ANALYSIS"], build: teamTrend },
  WIN_MILESTONE: { types: ["ANALYSIS"], build: teamTrend },
  LOSS_MILESTONE: { types: ["OPINION"], build: teamTrend },
  OFFENSE_SLUMP: { types: ["ANALYSIS", "OPINION"], build: teamTrend },
  OFFENSE_SURGE: { types: ["ANALYSIS"], build: teamTrend },
  PITCHING_DOMINANCE: { types: ["ANALYSIS"], build: teamTrend },
  BULLPEN_TROUBLE: { types: ["OPINION", "ANALYSIS"], build: teamTrend },
  HOME_DOMINANCE: { types: ["ANALYSIS"], build: teamTrend },
  HOME_STRUGGLES: { types: ["ANALYSIS"], build: teamTrend },
  ROAD_WARRIORS: { types: ["ANALYSIS"], build: teamTrend },
  ROAD_STRUGGLES: { types: ["ANALYSIS"], build: teamTrend },
  RUN_DIFF_LUCKY: { types: ["ANALYSIS"], build: teamTrend },
  RUN_DIFF_UNLUCKY: { types: ["ANALYSIS"], build: teamTrend },
  ONE_RUN_MAGIC: { types: ["ANALYSIS"], build: teamTrend },
  ONE_RUN_HEARTBREAK: { types: ["ANALYSIS"], build: teamTrend },
  SWEEP: { types: ["FEATURE", "OPINION"], build: series },
  SWEPT: { types: ["OPINION", "ANALYSIS"], build: series },
  RIVALRY_SERIES: { types: ["FEATURE", "OPINION"], build: series },
  SERIES_WIN_VS_CONTENDER: { types: ["ANALYSIS"], build: series },
  SWEPT_BY_CONTENDER: { types: ["OPINION", "ANALYSIS"], build: series },
  SERIES_LOSS_VS_WEAK: { types: ["OPINION"], build: series },
  HOMESTAND_SUCCESS: { types: ["ANALYSIS"], build: series },
  HOMESTAND_FLOP: { types: ["OPINION"], build: series },
  ROAD_TRIP_SUCCESS: { types: ["ANALYSIS"], build: series },
  ROAD_TRIP_FLOP: { types: ["OPINION"], build: series },
  DIVISION_LEAD_TAKEN: { types: ["PLAYOFF_RACE"], build: race },
  DIVISION_LEAD_LOST: { types: ["PLAYOFF_RACE"], build: race },
  DIVISION_CLINCHED: { types: ["BREAKING"], build: race },
  DIVISION_ELIMINATED: { types: ["PLAYOFF_RACE"], build: race },
  POSTSEASON_APPEARANCE: { types: ["PLAYOFF_RACE"], build: october },
  POSTSEASON_SERIES_WON: { types: ["BREAKING"], build: october },
  ELIMINATED: { types: ["FEATURE"], build: october },
  CHAMPIONSHIP: { types: ["BREAKING"], build: october },
};

/** Events about one series (opinion lines speak of "a series"). */
const SERIES_TYPES = new Set(["SWEEP", "SWEPT", "RIVALRY_SERIES", "SERIES_WIN_VS_CONTENDER", "SWEPT_BY_CONTENDER"]);

/** Events about a single game or moment (opinion lines then don't speak of a "stretch"). */
const MOMENT_TYPES = new Set([
  "WIN_STREAK_ENDED",
  "LOSING_STREAK_ENDED",
  "NO_HITTER",
  "CYCLE",
  "MULTI_HR_GAME",
  "WALK_OFF_WIN",
  "COMEBACK_WIN",
  "BLOWOUT_LOSS",
  "GAME_MOMENT",
  "SLUMP_BROKEN",
  "HITTING_STREAK_ENDED",
  "MILESTONE_REACHED",
  "SEASON_MILESTONE",
  "FIRST_CAREER",
  "MLB_DEBUT",
  "WIN_MILESTONE",
  "LOSS_MILESTONE",
]);

export function hasFeature(type: string): boolean {
  return type in FAMILIES;
}

function arcParagraph(w: WriterWorld, e: ArcEvent, c: Composer): { text: string; key: string; ref: string } | null {
  const ref = storylineRef(w, [e]);
  if (!ref) return null;
  const { arc, kind } = ref;
  const devs = arc.developments.filter((d) => d.date <= e.date).length;
  const text =
    kind === "OPENED"
      ? c.choose("feat.arc.opened", [
          ["a", `It opens a new storyline: ${quotedEnd(arc.title)}`],
          ["b", `Call it the first chapter of ${quotedEnd(arc.title)}`],
        ])
      : kind === "RESOLVED"
        ? c.choose("feat.arc.resolved", [
            ["a", `It also closes the book on ${quotedEnd(arc.title)}`],
            ["b", `With it, ${quoted(arc.title)} comes to an end.`],
          ])
        : c.choose("feat.arc", [
            ["a", `It's the latest turn in a storyline that has been building since ${formatLong(arc.createdDate)}: ${quotedEnd(arc.title)}`],
            devs >= 3 ? ["b", `That makes ${apNumber(devs)} chapters and counting in ${quotedEnd(arc.title)}`] : null,
            ["c", `File it under ${quotedEnd(arc.title)}`],
          ]);
  return { text, key: arc.arcKey, ref: `${arc.arcKey}:${kind}` };
}

/** Writes the standalone piece for an event, or null when the event doesn't get one. */
export function writeFeature(w: WriterWorld, e: ArcEvent): ArticleDraft | null {
  const fam = FAMILIES[e.type];
  if (!fam) return null;
  const c = new Composer(["feature", w.seed, e.dedupeKey, e.factsHash], recentParts(w.recentTemplateKeys));
  const type = fam.types.length > 1 && c.rng.next() < 0.45 ? c.rng.pick(fam.types.slice(1)) : fam.types[0];
  c.mark(`type.${type}`);
  const { outlet, author } = chooseAuthor(w, type, c.rng);
  const piece = fam.build({ w, e, c, T: w.team.short, author, personality: author?.personality ?? "SKEPTIC" });
  if (!piece) return null;
  const angle = piece.mood !== 0 && type !== "BREAKING" ? angleLine(c, author, piece.mood, { team: w.team.short, manager: w.managerName, subject: piece.subject ?? null, scope: MOMENT_TYPES.has(e.type) ? "moment" : SERIES_TYPES.has(e.type) ? "series" : "stretch" }) : null;
  const arc = arcParagraph(w, e, c);
  const kicker = type === "OPINION" || type === "FEATURE" || type === "ANALYSIS" ? signOff(c, author, { mood: piece.mood ?? 0, moment: Boolean(e.gameId), big: Boolean(piece.breaking) || (piece.importance ?? 2) >= 4 }) : null;
  const body = paragraphs(...piece.paras, angle, arc?.text, kicker);
  const players = Array.from(new Set([...(piece.players ?? []), ...e.playerIds]));
  // The record a piece can state comes from the logged games, not the event's
  // facts; it's hashed after "#" so a corrected earlier game rewrites the piece.
  const context = { record: num(e, "wins") == null && e.gameId ? (w.recordAfter.get(e.gameId) ?? null) : null, storyline: arc?.ref ?? null };
  return {
    dedupeKey: `feature:${e.dedupeKey}:${e.factsHash}#${stableHash(canonicalJson(context)).slice(0, 8)}`,
    // The record is core; the storyline link is context.
    coreKey: stableHash(canonicalJson({ record: context.record })).slice(0, 8),
    date: e.date,
    type,
    headline: piece.headline.replace(/\s+/g, " ").trim(),
    subheadline: piece.sub ?? null,
    body,
    isBreaking: Boolean(piece.breaking),
    importance: piece.importance ?? (e.significance >= 85 ? 4 : e.significance >= 60 ? 3 : 2),
    outletId: outlet?.id ?? null,
    authorId: author?.id ?? null,
    eventId: e.id,
    storylineKey: arc?.key ?? null,
    gameId: e.gameId,
    templateKey: c.templateKey(`feature.${e.type}`),
    playerIds: players,
    contentBasis: e.facts.standingsSource === "SIMULATED" || e.facts.source === "SIMULATED" ? "SIMULATED" : "NARRATIVE",
    basisNotes: piece.notes ?? [],
    facts: { eventType: e.type, date: e.date, ...e.facts, display: e.display },
  };
}

