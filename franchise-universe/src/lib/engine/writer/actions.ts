/**
 * Coverage of things the user did or the universe's calendar produced:
 * injuries, trades and roster moves, role changes, rumors (always labeled as
 * rumors), the hot seat, contract years, clubhouse life and Opening Day.
 * Names, dates and numbers come only from what was entered.
 */
import { markHeadline } from "@/lib/domain/calendar";
import { OWNER_EXPECTATIONS, ROLES, ROLE_RANK, severityPhrase, type InjurySeverity, type Role } from "@/lib/domain/enums";
import { formatLong } from "@/lib/util/dates";
import { apNumber } from "@/lib/util/format";
import { polishText, teamPossessive, verbatim } from "@/lib/util/grammar";
import { chooseAuthor } from "./authors";
import { Composer, paragraphs, recentParts } from "./compose";
import { joinList, oppFull, oppShort, pDescribed, pLast, pName } from "./phrases";
import { pressAnswers, rankPressAnswers } from "@/lib/engine/press/display";
import { isPrivateEvent } from "@/lib/engine/storylines/types";
import type { ArcEvent, ArticleDraft, JournalistInfo, WriterWorld } from "./types";
import { actionAngleLine, signOff, type ActionAngle, type Mood } from "./voice";

interface Piece {
  type: string;
  headline: string;
  sub?: string | null;
  paras: Array<string | null | undefined | false>;
  players?: string[];
  breaking?: boolean;
  importance: number;
  mood?: Mood;
  /** The opinion line, for the few action stories that carry one. */
  angle?: ActionAngle;
  subject?: string | null;
  notes?: string[];
  /** Prefer a particular outlet or personality for the byline. */
  prefer?: { personalities?: string[]; outlets?: string[] };
  /** Byline fixed by the event (e.g. the reporter a rumor came from). */
  authorId?: string | null;
  /** Distinguishes several pieces about one event. */
  variant?: string;
  /** No outlet sign-off (the piece is the user's own words). */
  noKicker?: boolean;
}

type Builder = (w: WriterWorld, e: ArcEvent, c: Composer) => Piece[];

function f(e: ArcEvent, k: string): unknown {
  return e.facts[k];
}
function n(e: ArcEvent, k: string): number | null {
  const v = e.facts[k];
  return typeof v === "number" ? v : null;
}
function s(e: ArcEvent, k: string): string | null {
  const v = e.facts[k];
  return typeof v === "string" ? v : null;
}
function d(e: ArcEvent, k: string): string | null {
  const v = e.display[k];
  return typeof v === "string" && v.trim() ? v.trim() : null;
}
/** Free text the user typed (notes, titles, descriptions): marked so grammar passes leave it verbatim. */
function u(e: ArcEvent, k: string): string | null {
  const v = d(e, k);
  return v ? verbatim(v) : null;
}
/** The user's note on a move, attributed to the club (it's their words, not the outlet's). */
function clubNote(e: ArcEvent, k: string): string | null {
  const v = u(e, k);
  return v ? `Club note: ${v}` : null;
}
function list(e: ArcEvent, k: string): string[] {
  const v = e.facts[k];
  return Array.isArray(v) ? (v as unknown[]).map(String) : [];
}
function pid(e: ArcEvent): string | null {
  return s(e, "playerId") ?? e.playerIds[0] ?? null;
}

function isStar(w: WriterWorld, id: string): boolean {
  const p = w.players.get(id);
  if (!p) return false;
  return p.role === "ACE" || p.role === "CLOSER" || (p.overall ?? 0) >= 85 || (p.role === "STARTER" && (p.overall ?? 0) >= 80);
}

/** Healthy players on the user's roster at the same position (for "who steps in"). */
function depthAt(w: WriterWorld, id: string): string[] {
  const p = w.players.get(id);
  if (!p) return [];
  return Array.from(w.players.values())
    .filter((o) => o.id !== id && o.teamId === w.userTeam.id && o.rosterStatus === "ACTIVE" && o.position === p.position)
    .sort((a, b) => (b.overall ?? 0) - (a.overall ?? 0))
    .slice(0, 2)
    .map((o) => o.name);
}

const SEVERITY_TEXT: Record<string, string> = {
  DAY_TO_DAY: "is day-to-day",
  IL_10: "has been placed on the 10-day injured list",
  IL_15: "has been placed on the 15-day injured list",
  IL_60: "has been placed on the 60-day injured list",
  SEASON_ENDING: "will miss the rest of the season",
};

// ------------------------------------------------------------------ injuries

const injuryReported: Builder = (w, e, c) => {
  const p = pid(e);
  if (!p) return [];
  const sev = (s(e, "severity") ?? "IL_10") as InjurySeverity;
  const star = isStar(w, p);
  if (sev === "DAY_TO_DAY" && !star) return [];
  const desc = u(e, "description");
  const ret = d(e, "expectedReturnDate");
  const L = pLast(w, p);
  const T = w.team.short;
  const headline =
    sev === "SEASON_ENDING"
      ? c.choose("inj.out", [["a", `${L} Out for the Season`], ["b", `Devastating Blow: ${L} Done for the Year`]])
      : c.choose("inj.hl", [["a", `${L} Heads to the Injured List`], ["b", `Injury Sidelines ${L}`], star ? ["c", `Big Loss: ${T} Without ${L}`] : null]);
  const lede = `${pDescribed(w, p)} ${SEVERITY_TEXT[sev] ?? "is injured"}${desc ? ` (${desc})` : ""}.`;
  const timeline = sev !== "SEASON_ENDING" && ret ? `The target return date is around ${formatLong(ret)}.` : null;
  const depth = depthAt(w, p);
  const next = depth.length ? `With ${L} out, ${joinList(depth)} ${depth.length === 1 ? "is the most likely option" : "are the most likely options"} at the position.` : null;
  return [
    {
      type: sev === "SEASON_ENDING" || star ? "BREAKING" : "INJURY",
      headline,
      paras: [lede, timeline, next],
      players: [p],
      breaking: sev === "SEASON_ENDING" || (star && sev !== "DAY_TO_DAY"),
      importance: sev === "SEASON_ENDING" ? 4 : star ? 3 : 2,
      mood: -1,
    },
  ];
};

const injuryUpdated: Builder = (w, e, c) => {
  const p = pid(e);
  if (!p || f(e, "setback") !== true) return [];
  const sev = (s(e, "severity") ?? "IL_15") as InjurySeverity;
  const note = u(e, "note");
  return [
    {
      type: "INJURY",
      headline: c.choose("inj.setback", [["a", `Setback for ${pLast(w, p)}`], ["b", `${pLast(w, p)}'s Recovery Hits a Snag`]]),
      paras: [`${pDescribed(w, p)} has suffered a setback and is now ${severityPhrase(sev)}.`, note ? `Club note: ${note}` : null],
      players: [p],
      importance: sev === "SEASON_ENDING" ? 4 : 3,
      mood: -1,
    },
  ];
};

const injuryReturn: Builder = (w, e, c) => {
  const p = pid(e);
  const days = n(e, "daysOut");
  if (!p || (days != null && days < 10 && !isStar(w, p))) return [];
  return [
    {
      type: "INJURY",
      headline: c.choose("inj.back", [["a", `${pLast(w, p)} Is Back`], ["b", `Reinforcements: ${pLast(w, p)} Returns`]]),
      paras: [`${pDescribed(w, p)} has returned from the injured list${days ? ` after ${apNumber(days)} days out` : ""}.`],
      players: [p],
      importance: isStar(w, p) ? 3 : 2,
      mood: 1,
      subject: pLast(w, p),
    },
  ];
};

// ------------------------------------------------------------------ trades

/** A role as it reads after "projects as". */
const ROLE_NOUN: Record<Role, string> = {
  STARTER: "an everyday starter",
  PLATOON: "a platoon player",
  BENCH: "a bench player",
  ACE: "the staff ace",
  ROTATION: "a rotation starter",
  CLOSER: "the closer",
  SETUP: "a setup reliever",
  MIDDLE_RELIEF: "a middle reliever",
  LONG_RELIEF: "a long reliever",
  PROSPECT: "a prospect",
  DEPTH: "organizational depth",
};

function tradeGrade(w: WriterWorld, e: ArcEvent): { grade: string; reason: string } {
  const acquired = list(e, "acquired");
  const sent = list(e, "sent");
  const ovr = (ids: string[]) => ids.map((id) => w.players.get(id)?.overall).filter((x): x is number => typeof x === "number");
  const a = ovr(acquired);
  const b = ovr(sent);
  const sentLabels = list(e, "sentLabels");
  const sentProspects = n(e, "sentProspects") ?? 0;
  const buying = w.designation === "CONTENDER" || w.designation === "WIN_NOW";
  if (!a.length) return { grade: "Incomplete", reason: "There isn't enough known about the incoming talent to grade it yet." };
  const best = Math.max(...a);
  const bestSent = b.length ? Math.max(...b) : 0;
  let score = (best - (bestSent || 70)) / 4 + (buying ? 1 : -0.5) - sentProspects * (buying ? 0.4 : -0.3);
  if (f(e, "deadline") === true && buying) score += 0.5;
  const grade = score >= 3 ? "A" : score >= 2 ? "A-" : score >= 1 ? "B+" : score >= 0 ? "B" : score >= -1 ? "C+" : score >= -2 ? "C" : "D";
  const reason = buying
    ? `For a club built to ${w.designation === "WIN_NOW" ? "win now" : "contend"}, adding a ${best}-rated player${sentLabels.length ? ` at the cost of ${joinList(sentLabels)}` : ""} ${score >= 1 ? "makes sense" : "is a debatable price"}.`
    : `For a club in ${w.designation === "REBUILD" ? "a rebuild" : "development mode"}, the question is whether this deal helps the long game.`;
  return { grade, reason };
}

const tradeMade: Builder = (w, e, c) => {
  const acquired = list(e, "acquired");
  const acquiredLabels = list(e, "acquiredLabels");
  const sentLabels = list(e, "sentLabels");
  const partnerId = s(e, "counterpartyTeamId");
  const partner = partnerId ? oppFull(w, partnerId) : (u(e, "partner") ?? "another club");
  const partnerShort = partnerId ? oppShort(w, partnerId) : (u(e, "partner") ?? "another club");
  const T = w.team.short;
  const headliner = acquiredLabels[0] ?? "New Talent";
  const deadline = f(e, "deadline") === true;
  const breaking: Piece = {
    type: "BREAKING",
    variant: "news",
    headline: c.choose("tr.hl", [
      ["a", `TRADE: ${T} Acquire ${headliner} From the ${partnerShort}`],
      ["b", `${T} Land ${headliner} in Trade With the ${partnerShort}`],
      deadline ? ["c", `Deadline Deal: ${T} Get ${headliner}`] : null,
    ]),
    paras: [
      `The ${T} have acquired ${joinList(acquiredLabels) || "new talent"} from the ${partner}${sentLabels.length ? ` in exchange for ${joinList(sentLabels)}` : ""}.`,
      acquired.length && w.players.get(acquired[0])?.role ? `${pName(w, acquired[0])} projects as ${ROLE_NOUN[w.players.get(acquired[0])!.role as Role] ?? "a contributor"}.` : null,
      deadline ? "The move came ahead of the trade deadline." : null,
      clubNote(e, "notes"),
    ],
    players: acquired,
    breaking: true,
    importance: deadline ? 4 : 3,
    prefer: { outlets: ["WIRE", "LEDGER"] },
  };
  const g = tradeGrade(w, e);
  const reaction: Piece = {
    type: "OPINION",
    variant: "grade",
    headline: c.choose("tr.grade", [["a", `Grading the ${headliner} Trade: ${g.grade}`], ["b", `Instant Reaction: The ${teamPossessive(T)} Deal With the ${partnerShort} Gets a ${g.grade}`]]),
    paras: [g.reason, g.grade === "Incomplete" ? null : "Of course, trades are judged in October, not on the day they're made."],
    players: acquired,
    importance: 2,
    // An incomplete grade takes no side.
    mood: g.grade === "Incomplete" ? 0 : g.grade.startsWith("A") || g.grade.startsWith("B") ? 1 : -1,
    angle: g.grade === "Incomplete" ? undefined : g.grade.startsWith("A") || g.grade.startsWith("B") ? "TRADE_UP" : "TRADE_DOWN",
    prefer: { outlets: ["SIXTY", "COURIER", "FULLCOUNT"] },
  };
  return [breaking, reaction];
};

const signing: Builder = (w, e, c) => {
  const p = pid(e);
  if (!p) return [];
  const years = n(e, "years");
  const salary = n(e, "salary");
  const money = salary ? ` worth $${(salary / 1000).toFixed(salary % 1000 === 0 ? 0 : 1)} million per year` : "";
  const ext = e.type === "CONTRACT_EXTENDED";
  return [
    {
      type: "CONTRACT",
      headline: ext ? c.choose("ct.ext", [["a", `${pLast(w, p)} Signs Extension With the ${w.team.short}`], ["b", `${pLast(w, p)} Is Staying Put`]]) : c.choose("ct.sign", [["a", `${w.team.short} Sign ${pName(w, p)}`], ["b", `New Arrival: ${pLast(w, p)} Joins the ${w.team.short}`]]),
      paras: [`${pDescribed(w, p)} ${ext ? "signed a contract extension" : "signed with the club"}${years ? ` (${apNumber(years)} year${years === 1 ? "" : "s"}${money})` : money ? ` (${money.trim()})` : ""}.`, clubNote(e, "note")],
      players: [p],
      importance: isStar(w, p) ? 3 : 2,
      mood: 1,
      subject: pLast(w, p),
    },
  ];
};

const rosterMove: Builder = (w, e, c) => {
  const p = pid(e);
  if (!p) return [];
  const L = pLast(w, p);
  const note = clubNote(e, "note");
  const info = w.players.get(p);
  switch (e.type) {
    case "CALL_UP":
      return [
        {
          type: "FEATURE",
          headline: c.choose("mv.up", [["a", `${info?.isProspect || info?.isRookie ? "Prospect" : "Called Up"}: ${pName(w, p)} Gets the Call`], ["b", `${L} Promoted to the Big Leagues`]]),
          paras: [`${pDescribed(w, p)} has been called up to the major league roster.`, note, info?.isRookie ? "For a young player, this is the moment everything has been building toward." : null],
          players: [p],
          importance: info?.isProspect ? 3 : 2,
          mood: 1,
          angle: "CALL_UP",
          subject: L,
        },
      ];
    case "SENT_DOWN":
      return [
        {
          type: "BREAKING",
          headline: c.choose("mv.down", [["a", `${L} Optioned to the Minors`], ["b", `${w.team.short} Send ${L} Down`]]),
          paras: [`${pDescribed(w, p)} has been sent down to the minor leagues.`, note],
          players: [p],
          importance: isStar(w, p) ? 3 : 1,
          mood: 0,
        },
      ];
    case "PLAYER_RELEASED":
      return [
        {
          type: "BREAKING",
          headline: c.choose("mv.rel", [["a", `${w.team.short} Release ${pName(w, p)}`], ["b", `${L} Released`]]),
          paras: [`The ${w.team.short} have released ${pDescribed(w, p)}.`, note],
          players: [p],
          importance: isStar(w, p) ? 3 : 1,
          mood: 0,
        },
      ];
    case "RETIREMENT":
      return [
        {
          type: "FEATURE",
          headline: c.choose("mv.ret", [["a", `${pName(w, p)} Announces Retirement`], ["b", `A Farewell to ${pName(w, p)}`]]),
          paras: [`${pDescribed(w, p)} has announced a retirement.`, note, c.choose("mv.ret.c", [["a", "Careers end; the memories stay."], ["b", "There will be time for tributes. For now, a thank-you is in order."]])],
          players: [p],
          importance: isStar(w, p) ? 4 : 3,
          mood: 0,
          prefer: { personalities: ["STORYTELLER"] },
        },
      ];
    default:
      return [];
  }
};

const roleChanged: Builder = (w, e, c) => {
  const p = pid(e);
  if (!p) return [];
  const from = (s(e, "from") ?? "") as Role;
  const to = (s(e, "to") ?? "") as Role;
  const fromRank = ROLE_RANK[from] ?? 0;
  const toRank = ROLE_RANK[to] ?? 0;
  const closer = from === "CLOSER" || to === "CLOSER";
  const ace = from === "ACE" || to === "ACE";
  if (!closer && !ace && Math.abs(fromRank - toRank) < 2) return [];
  const L = pLast(w, p);
  const up = toRank > fromRank;
  const headline =
    to === "CLOSER"
      ? c.choose("role.closer.in", [["a", `${L} Takes Over as Closer`], ["b", `The Ninth Belongs to ${L} Now`]])
      : from === "CLOSER"
        ? c.choose("role.closer.out", [["a", `${w.managerName} Removes ${L} From the Closer Role`], ["b", `Change in the Ninth: ${L} Out as Closer`]])
        : up
          ? c.choose("role.up", [["a", `${L} Earns a Bigger Role`], ["b", `Promotion: ${L} Moves Up to ${ROLES[to] ?? to}`]])
          : c.choose("role.down", [["a", `${L} Loses Role as ${w.managerName} Makes a Change`], ["b", `${L} Moves to ${ROLES[to] ?? to}`]]);
  return [
    {
      type: "ANALYSIS",
      headline,
      paras: [`${w.managerName} has moved ${pName(w, p)} from ${ROLES[from]?.toLowerCase() ?? from} to ${ROLES[to]?.toLowerCase() ?? to}.`],
      players: [p],
      importance: closer || ace ? 3 : 2,
      mood: up ? 1 : -1,
      angle: up ? "ROLE_UP" : "ROLE_DOWN",
      subject: L,
    },
  ];
};

const customEvent: Builder = (w, e) => {
  const importance = n(e, "importance") ?? 2;
  if (importance < 3) return [];
  const title = u(e, "title");
  if (!title) return [];
  return [
    {
      type: "FEATURE",
      headline: title,
      paras: [u(e, "description") ?? title],
      players: e.playerIds,
      importance: Math.min(5, importance),
      mood: 0,
      noKicker: true,
      notes: ["Event entered by you"],
    },
  ];
};

const clinchMarked: Builder = (w, e) => {
  const kind = s(e, "kind");
  const title = d(e, "title");
  const preset = markHeadline(kind, w.team.short, null);
  const headline = markHeadline(kind, w.team.short, title) ?? `${w.team.short} Clinch`;
  return [
    {
      type: "BREAKING",
      // The user's own title is kept word for word; the preset one is ours.
      headline: preset && headline === preset ? headline : (u(e, "title") ?? headline),
      paras: [u(e, "description") ?? `The ${w.team.short} have clinched.`, "The focus now turns to October."],
      importance: 4,
      breaking: true,
      notes: ["Entered by you"],
    },
  ];
};

// ------------------------------------------------------------------ rumors

/** Words a headline keeps lowercase. */
const HEADLINE_SMALL = new Set(["a", "an", "and", "for", "in", "of", "on", "the", "to"]);

/** The app's own description of a kind of player, set for a headline: "a front-line starter" -> "a Front-Line Starter". */
function headlineWords(text: string): string {
  return text
    .split(" ")
    .map((word) =>
      word
        .split("-")
        .map((part) => (HEADLINE_SMALL.has(part) ? part : part.charAt(0).toUpperCase() + part.slice(1)))
        .join("-"),
    )
    .join(" ");
}

const rumor: Builder = (w, e, c) => {
  const T = w.team.short;
  // TARGET: the club wants a kind of player (in the app's own words). Otherwise clubs are asking about one
  // of yours (a player's name, kept as it is), which is also how rumors stored without a direction read.
  const shopping = s(e, "direction") !== "TARGET";
  const subject = shopping ? (u(e, "subject") ?? (pid(e) ? pName(w, pid(e)!) : "a player")) : (d(e, "subject") ?? "help");
  const head = shopping ? subject : headlineWords(subject);
  const outlet = u(e, "outlet") ?? "The Dugout Wire";
  const linked = Array.isArray(e.display.linkedTeams) ? (e.display.linkedTeams as string[]) : [];
  const cred = n(e, "credibility") ?? 50;
  const authorId = typeof e.display.journalistId === "string" ? e.display.journalistId : null;
  const disclaimer = "This is a rumor. Nothing has been agreed, and rumors in this universe are fiction until a trade is actually entered.";
  if (e.type === "RUMOR_STARTED") {
    const motivation = u(e, "motivation");
    return [
      {
        type: "RUMOR",
        headline: shopping
          ? c.choose("rum.shop", [["a", `Rumor: ${subject} on the Trade Block?`], ["b", `League Buzz: Teams Asking About ${subject}`]])
          : c.choose("rum.target", [["a", `Rumor: ${T} Looking for ${head}`], ["b", `Are the ${T} in the Market for ${head}?`]]),
        paras: [
          shopping
            ? `${linked.length ? `The ${joinList(linked)} have reportedly checked in` : "Several clubs have reportedly checked in"} on ${subject}, according to ${outlet}.`
            : `The ${T} are looking for ${subject}, according to ${outlet}${linked.length ? `, and have reportedly talked with the ${joinList(linked)}` : ""}.`,
          motivation,
          cred >= 70 ? "The source has a solid track record." : cred <= 40 ? "Treat this one with plenty of salt." : null,
          disclaimer,
        ],
        players: e.playerIds,
        importance: cred >= 70 ? 3 : 2,
        notes: ["Rumor: not a confirmed move"],
        authorId,
        prefer: { outlets: ["WIRE"] },
      },
    ];
  }
  const status = s(e, "status");
  if (e.type === "RUMOR_UPDATED" && status !== "HEATING_UP") return [];
  // A rumor that ended in an actual trade is covered by the trade itself; talk about a
  // player the club wanted that went nowhere isn't a story.
  if (e.type === "RUMOR_RESOLVED" && (status === "TRADED" || !shopping)) return [];
  const text =
    u(e, "text") ??
    (e.type === "RUMOR_RESOLVED"
      ? status === "FALSE"
        ? `The talk around ${subject} turned out to be nothing.`
        : `The rumors around ${subject} have run their course without a deal.`
      : `There's more talk around ${subject}, according to ${outlet}.`);
  return [
    {
      type: "RUMOR",
      headline:
        e.type === "RUMOR_RESOLVED"
          ? c.choose("rum.done", [["a", `${subject} Rumors Go Quiet`], ["b", `Nothing Doing: ${subject} Talk Fades`]])
          : shopping
            ? c.choose("rum.hot", [["a", `${subject} Talks Heating Up`], ["b", `Rumor Mill: Momentum Builds Around ${subject}`]])
            : c.choose("rum.hunt", [["a", `Rumor Mill: The ${teamPossessive(T)} Search for ${head} Heats Up`], ["b", `Talks Pick Up as the ${T} Look for ${head}`]]),
      paras: [text, e.type === "RUMOR_RESOLVED" ? null : disclaimer],
      players: e.playerIds,
      importance: 2,
      notes: ["Rumor: not a confirmed move"],
      authorId,
      prefer: { outlets: ["WIRE"] },
    },
  ];
};

// ------------------------------------------------------------------ pressure, contracts, life

const hotSeat: Builder = (w, e, c) => {
  const M = w.managerName;
  if (e.type === "HOT_SEAT_EASED") {
    return [{ type: "ANALYSIS", headline: c.choose("hs.eased", [["a", `The Heat Is Off ${M}, for Now`], ["b", `${M}'s Seat Cools`]]), paras: [`The pressure on ${M} has eased as the ${w.team.short} have steadied.`], importance: 2, mood: 1, angle: "SEAT_EASED" }];
  }
  const level = n(e, "level") ?? 1;
  const record = e.facts.wins != null && e.facts.losses != null ? `${e.facts.wins}-${e.facts.losses}` : null;
  return [
    {
      type: "OPINION",
      headline:
        level >= 3
          ? c.choose("hs.3", [["a", `Is ${M}'s Job in Danger?`], ["b", `Decision Time Is Coming for ${M}`]])
          : level === 2
            ? c.choose("hs.2", [["a", `${M} Is Feeling the Heat`], ["b", `How Long Will Patience Last With ${M}?`]])
            : c.choose("hs.1", [["a", `Early Rumblings About ${M}`]]),
      paras: [
        e.facts.belowExpectation === true
          ? `${record ? `At ${record}, ` : ""}the ${w.team.short} are falling short of what ownership expected${w.designation === "REBUILD" || w.designation === "DEVELOPING" ? "" : ` from a club built to ${w.designation === "WIN_NOW" ? "win now" : "contend"}`}.`
          : `The record${record ? ` (${record})` : ""} isn't the whole story: ownership's confidence in ${M} has slipped all the same.`,
        level >= 3 ? `Questions about ${M}'s future aren't going away.` : null,
      ],
      importance: 2 + Math.min(2, level),
      mood: -1,
      angle: "SEAT_HOT",
      prefer: { personalities: ["PROVOCATEUR", "SKEPTIC", "OLD_SCHOOL"] },
    },
  ];
};

const contractYear: Builder = (w, e, c) => {
  const p = pid(e);
  if (!p) return [];
  const trend = s(e, "trend");
  return [
    {
      type: "CONTRACT",
      headline: c.choose("cy.hl", [["a", `${pLast(w, p)} Is Playing for a Contract`], ["b", `Walk Year: What's Next for ${pLast(w, p)}?`]]),
      paras: [
        `${pDescribed(w, p)} is in the final year of a contract.`,
        trend === "UP" ? "The timing of a strong stretch couldn't be better." : trend === "DOWN" ? "The timing of a down stretch couldn't be worse." : null,
        "An extension, a trade or free agency: something has to give.",
      ],
      players: [p],
      importance: isStar(w, p) ? 3 : 2,
      mood: 0,
      prefer: { outlets: ["WIRE", "COURIER"] },
    },
  ];
};

/** On every story about one of the universe's unexpected events. */
const RANDOM_EVENT_NOTE = "Fiction in your universe: generated by the app, not something from your game";

const randomEvent: Builder = (w, e) => {
  const title = u(e, "title");
  const text = u(e, "text");
  if (!title || !text) return [];
  const kind = s(e, "kind");
  const importance = Math.max(1, Math.min(3, n(e, "importance") ?? 1));
  // Small clubhouse moments get an item only when the media is paying close attention.
  if (importance <= 1 && w.mediaIntensity < 40) return [];
  switch (kind) {
    case "MANAGER_INTEREST":
      return [
        {
          type: "RUMOR",
          headline: title,
          paras: [text, "Like every rumor in this universe, this one is fiction."],
          importance: 3,
          notes: ["Rumor: not confirmed", RANDOM_EVENT_NOTE],
          prefer: { outlets: ["WIRE"] },
        },
      ];
    case "TRADE_REQUEST":
      return [{ type: "BREAKING", headline: title, paras: [text], players: e.playerIds, breaking: true, importance: 3, mood: -1, notes: [RANDOM_EVENT_NOTE], prefer: { outlets: ["COURIER", "WIRE"] } }];
    case "CLUBHOUSE_PRAISE":
    case "CLUBHOUSE_CRITICISM":
      return [{ type: "INTERVIEW", headline: title, paras: [text], players: e.playerIds, importance, mood: kind === "CLUBHOUSE_PRAISE" ? 1 : -1, notes: [RANDOM_EVENT_NOTE], prefer: { outlets: ["COURIER", "HOUR"] } }];
    default:
      return [
        {
          type: "FEATURE",
          headline: title,
          paras: [text],
          players: e.playerIds,
          importance,
          mood: 0,
          notes: [RANDOM_EVENT_NOTE],
          prefer: { personalities: ["STORYTELLER"], outlets: ["HOUR", "COURIER"] },
        },
      ];
  }
};

const promiseBroken: Builder = (w, e, c) => {
  // A promise made in private (a clubhouse conversation) is nothing the press knows about.
  if (e.facts.public !== true) return [];
  const quote = u(e, "quote");
  const note = d(e, "note");
  const madeOn = d(e, "quoteDate");
  return [
    {
      type: "OPINION",
      headline: c.choose("pb.hl", [["a", `${w.managerName}'s Broken Promise`], ["b", `A Promise Not Kept`]]),
      paras: [
        quote ? `${madeOn ? `On ${formatLong(madeOn)}, ` : ""}${w.managerName} made a public promise: "${quote}"` : `${w.managerName} made a public promise that wasn't kept.`,
        note && note !== "Marked by you." ? note : null,
        "In a clubhouse, people remember.",
      ],
      players: e.playerIds,
      importance: 3,
      mood: -1,
      angle: "CREDIBILITY",
      prefer: { personalities: ["SKEPTIC", "PROVOCATEUR", "OLD_SCHOOL"] },
    },
  ];
};

const contradicted: Builder = (w, e, c) => {
  const quote = u(e, "quote");
  const action = u(e, "action") ?? u(e, "text");
  return [
    {
      type: "OPINION",
      headline: c.choose("sc.hl", [["a", `${w.managerName} Said One Thing. Then Did Another.`], ["b", `What Happened to ${w.managerName}'s Word?`]]),
      paras: [
        quote ? `On ${d(e, "quoteDate") ? formatLong(d(e, "quoteDate")!) : "an earlier date"}, ${w.managerName} told reporters: "${quote}"` : null,
        action,
        "Reporters will ask about the gap between the two.",
      ],
      players: e.playerIds,
      importance: 3,
      mood: -1,
      angle: "CREDIBILITY",
      prefer: { personalities: ["SKEPTIC", "PROVOCATEUR"] },
    },
  ];
};

const deadlinePassed: Builder = (w, e, c) => {
  const trades = n(e, "trades") ?? 0;
  const acquired = Array.isArray(e.display.acquiredLabels) ? (e.display.acquiredLabels as string[]) : [];
  return [
    {
      type: "ANALYSIS",
      headline: trades ? c.choose("dl.hl.busy", [["a", `Deadline Wrap: The ${w.team.short} Made Their Moves`], ["b", `The Deadline Has Passed. Here's Where the ${w.team.short} Stand.`]]) : c.choose("dl.hl.quiet", [["a", `A Quiet Deadline for the ${w.team.short}`], ["b", `The ${w.team.short} Stand Pat at the Deadline`]]),
      paras: [
        trades ? `The ${w.team.short} made ${apNumber(trades)} trade${trades === 1 ? "" : "s"} this season before the deadline${acquired.length ? `, adding ${joinList(acquired)}` : ""}.` : `The trade deadline came and went without a deal for the ${w.team.short}.`,
        "From here, the roster is largely what it is.",
      ],
      importance: 2,
      mood: 0,
    },
  ];
};

const seasonOpened: Builder = (w, e, c) => {
  const year = w.seasonYear;
  const T = w.team.short;
  const priorW = n(e, "lastWins");
  const priorL = n(e, "lastLosses");
  const owner = s(e, "ownerExpectation");
  const leaders = Array.from(w.players.values())
    .filter((p) => p.teamId === w.userTeam.id && p.rosterStatus === "ACTIVE" && (p.role === "ACE" || p.role === "CLOSER" || p.role === "STARTER"))
    .sort((a, b) => (b.overall ?? 0) - (a.overall ?? 0))
    .slice(0, 3);
  // A rookie the club leans on is named once, with the leaders.
  const leaderIds = new Set(leaders.map((p) => p.id));
  const rookies = Array.from(w.players.values()).filter((p) => p.teamId === w.userTeam.id && p.isRookie && p.rosterStatus === "ACTIVE" && !leaderIds.has(p.id));
  return [
    {
      type: "PREVIEW",
      headline: c.choose("op.hl", [["a", `${year} ${T} Preview: ${designationHeadline(w)}`], ["b", `Opening Day: What to Expect From the ${year} ${T}`]]),
      paras: [
        `A new season begins for the ${T}, with ${w.managerName} in the dugout.`,
        priorW != null && priorL != null ? `Last season ended at ${priorW}-${priorL}.` : null,
        owner ? `Ownership's expectation: ${OWNER_EXPECTATIONS[owner as keyof typeof OWNER_EXPECTATIONS]?.toLowerCase() ?? owner}.` : null,
        leaders.length ? `The club will lean on ${joinList(leaders.map((p) => (p.isRookie ? `rookie ${p.name}` : p.name)))}.` : null,
        rookies.length ? `${leaderIds.size && leaders.some((p) => p.isRookie) ? "Other rookies" : "Rookies"} to watch: ${joinList(rookies.slice(0, 3).map((p) => p.name))}.` : null,
      ],
      importance: 3,
      // Nothing has happened yet: no opinion line about how things are going.
      mood: 0,
      prefer: { outlets: ["COURIER", "SIXTY"] },
    },
  ];
};

function designationHeadline(w: WriterWorld): string {
  switch (w.designation) {
    case "REBUILD":
      return "Patience Required";
    case "DEVELOPING":
      return "Time to Take a Step";
    case "CONTENDER":
      return "Expectations Are Real";
    default:
      return "Win Now";
  }
}

// ------------------------------------------------------------------ press

const LOUD_TONES = new Set(["GUARANTEE", "DEFIANT", "CRITICAL", "EMOTIONAL"]);
const LOUD_CLAIMS = new Set(["PUBLIC_CRITICISM", "BLAME_PLAYERS", "GUARANTEE_WIN", "GUARANTEE_PLAYOFFS", "SELL_AT_DEADLINE", "CONFIRM_INTEREST", "NO_TRADE", "CHANGES_COMING"]);

export function pressTopicPhrase(topic: string, w: WriterWorld, subject: string | null): string {
  const who = subject && w.players.has(subject) ? pName(w, subject) : null;
  switch (topic) {
    case "GAME":
      return "about the game";
    case "STREAK":
      return "about the streak";
    case "PLAYER_PERFORMANCE":
      return who ? `about ${who}'s hot stretch` : "about a player on a roll";
    case "SLUMP":
      return who ? `about ${who}'s struggles` : "about the club's struggles";
    case "BULLPEN":
      return who ? `about ${who} and the bullpen` : "about the bullpen";
    case "INJURY":
      return who ? `about ${who}'s injury` : "about injuries";
    case "TRADE":
      return "about the trade";
    case "RUMOR":
      return who ? `about the trade talk around ${who}` : "about trade rumors";
    case "DEADLINE":
      return "about the trade deadline";
    case "ROLE":
      return who ? `about ${who}'s role` : "about lineup decisions";
    case "ROOKIE":
      return who ? `about ${who}` : "about the young players";
    case "JOB_SECURITY":
      return "about job security";
    case "EXPECTATIONS":
      return "about expectations";
    case "RIVALRY":
      return "about the rivalry";
    case "CONTRADICTION":
      return "about something said earlier";
    case "RACE":
      return "about the race";
    case "SEASON_OUTLOOK":
      return "about the season ahead";
    case "SEASON_REVIEW":
      return "about the season";
    case "MILESTONE":
      return who ? `about ${who}'s milestone` : "about a milestone";
    default:
      return "about the club";
  }
}

function pressTopicTitle(topic: string, w: WriterWorld, subject: string | null): string {
  const phrase = pressTopicPhrase(topic, w, subject).replace(/^about /, "");
  // Title case for the generated words only (names keep their own spelling);
  // the phrase follows a verb, so small words stay lowercase ("Addresses the Streak").
  return phrase
    .split(" ")
    .map((x) => (["the", "a", "of", "and", "around", "on"].includes(x) ? x : x.charAt(0).toUpperCase() + x.slice(1)))
    .join(" ");
}

/** The first full sentence of an answer, if it's short enough for a headline (never cut mid-sentence). */
function headlineQuote(answer: string): string | null {
  const m = answer.match(/^(.{8,90}?[.!?])(\s|$)/);
  const first = (m ? m[1] : answer).trim();
  if (first.length > 70) return null;
  return first.replace(/\.$/, "");
}

const pressConference: Builder = (w, e, c) => {
  const M = w.managerName;
  const title = d(e, "title") ?? "Press conference";
  if (e.type === "PRESS_SKIPPED") {
    const challenged = e.display.challenged === true;
    if (w.mediaIntensity < 30 && !challenged) return [];
    return [
      {
        type: "PRESS",
        headline: c.choose("press.skip", [["a", `${M} Skips the Podium`], ["b", `No Comment: ${M} Doesn't Meet With Reporters`]]),
        sub: title,
        paras: [
          `${M} did not take questions from reporters (${title.charAt(0).toLowerCase()}${title.slice(1)}).`,
          challenged ? "Reporters had planned to ask about an earlier statement. Those questions will keep." : "Reporters noticed. They usually do.",
        ],
        importance: challenged ? 2 : 1,
        noKicker: true,
      },
    ];
  }
  const answers = pressAnswers(e);
  if (!answers.length) return [];
  const claims = answers.flatMap((a) => a.claims.map((x) => x.claim));
  const ranked = rankPressAnswers(answers);
  const lead = ranked[0];
  const newsworthy = w.mediaIntensity >= 40 || answers.some((a) => LOUD_TONES.has(a.tone) || a.challenge) || claims.some((x) => LOUD_CLAIMS.has(x));
  if (!newsworthy) return [];
  const quote = headlineQuote(lead.answer);
  const headline = c.choose(`press.hl.${lead.tone}`, [quote ? ["a", `${M}: "${verbatim(quote)}"`] : null, ["b", `${M} Addresses ${pressTopicTitle(lead.topic, w, lead.subjectPlayerId)}`]]);
  const paras: string[] = [];
  const postgame = s(e, "kind") === "POSTGAME" || s(e, "kind") === "POSTSEASON";
  paras.push(
    lead.challenge
      ? `${M} met with reporters${postgame ? " after the game" : ""} and was pressed on an earlier statement ("${verbatim(lead.challenge.text)}", ${formatLong(lead.challenge.date)}).`
      : `${M} met with reporters${postgame ? " after the game" : ""} and was asked ${pressTopicPhrase(lead.topic, w, lead.subjectPlayerId)}.`,
  );
  paras.push(`"${verbatim(lead.answer)}"`);
  for (const a of ranked.slice(1, 4)) {
    const intro = a.challenge ? `Pressed on an earlier statement ("${verbatim(a.challenge.text)}", ${formatLong(a.challenge.date)}), ${M} said:` : `Asked ${pressTopicPhrase(a.topic, w, a.subjectPlayerId)}, ${M} said:`;
    paras.push(`${intro} "${verbatim(a.answer)}"`);
  }
  const tones = new Set(answers.map((a) => a.tone));
  const read = tones.has("DEFIANT")
    ? c.choose("press.read.defiant", [["a", `It was a combative session. ${M} wasn't in the mood to concede much.`], ["b", "The tone in the room was tense."]])
    : tones.has("ACCOUNTABLE")
      ? c.choose("press.read.acc", [["a", `${M} took responsibility, which plays well in a room like that.`], ["b", "Accountability was the theme."]])
      : tones.has("DEFLECT") || tones.has("EVASIVE")
        ? c.choose("press.read.deflect", [["a", `${M} gave reporters little to work with.`], ["b", "Plenty of questions; not many answers."]])
        : tones.has("HUMOROUS")
          ? c.choose("press.read.fun", [["a", `${M} kept it light.`], ["b", "There were a few laughs in the room."]])
          : null;
  if (read) paras.push(read);
  return [
    {
      type: "PRESS",
      headline,
      sub: title,
      paras,
      players: Array.from(new Set(answers.map((a) => a.subjectPlayerId).filter((x): x is string => Boolean(x && w.players.has(x))))),
      importance: lead.tone === "GUARANTEE" || answers.some((a) => a.challenge) ? 3 : 2,
      notes: ["Quotes are your own words from the press conference"],
      noKicker: true,
    },
  ];
};

const BUILDERS: Record<string, Builder> = {
  INJURY_REPORTED: injuryReported,
  INJURY_UPDATED: injuryUpdated,
  INJURY_RETURN: injuryReturn,
  TRADE_MADE: tradeMade,
  PLAYER_SIGNED: signing,
  CONTRACT_EXTENDED: signing,
  CALL_UP: rosterMove,
  SENT_DOWN: rosterMove,
  PLAYER_RELEASED: rosterMove,
  RETIREMENT: rosterMove,
  ROLE_CHANGED: roleChanged,
  CUSTOM_EVENT: customEvent,
  CLINCH_MARKED: clinchMarked,
  RUMOR_STARTED: rumor,
  RUMOR_UPDATED: rumor,
  RUMOR_RESOLVED: rumor,
  HOT_SEAT: hotSeat,
  HOT_SEAT_EASED: hotSeat,
  CONTRACT_YEAR: contractYear,
  RANDOM_EVENT: randomEvent,
  PROMISE_BROKEN: promiseBroken,
  STATEMENT_CONTRADICTED: contradicted,
  TRADE_DEADLINE_PASSED: deadlinePassed,
  SEASON_OPENED: seasonOpened,
  PRESS_CONFERENCE: pressConference,
  PRESS_SKIPPED: pressConference,
};

export function hasActionCoverage(type: string): boolean {
  return type in BUILDERS;
}

/** Articles for an action or system event (zero, one or several). */
export function writeActionArticles(w: WriterWorld, e: ArcEvent): ArticleDraft[] {
  const build = BUILDERS[e.type];
  // Reporters don't know about private events (conversations, promises made in them).
  if (!build || isPrivateEvent(e)) return [];
  const c = new Composer(["action", w.seed, e.dedupeKey, e.factsHash], recentParts(w.recentTemplateKeys));
  const pieces = build(w, e, c);
  const out: ArticleDraft[] = [];
  const recentAuthors = [...w.recentAuthors];
  for (const piece of pieces) {
    let author: JournalistInfo | null = null;
    let outletId: string | null = null;
    if (piece.authorId) {
      author = w.journalists.find((j) => j.id === piece.authorId) ?? null;
      outletId = author?.outletId ?? null;
    }
    if (!author) {
      const pickd = chooseAuthor({ ...w, recentAuthors }, piece.type, c.rng, piece.prefer);
      author = pickd.author;
      outletId = pickd.outlet?.id ?? null;
    }
    if (author) recentAuthors.unshift(author.id);
    const angle = piece.angle && piece.type !== "BREAKING" && piece.type !== "RUMOR" ? actionAngleLine(c, author, piece.angle, { team: w.team.short, manager: w.managerName, subject: piece.subject ?? null }) : null;
    const kicker = !piece.noKicker && (piece.type === "OPINION" || piece.type === "FEATURE") ? signOff(c, author, { mood: piece.mood ?? 0, big: (piece.importance ?? 2) >= 4 }) : null;
    const arcKey = (w.eventArcs.get(e.id) ?? [])[0] ?? null;
    out.push({
      dedupeKey: `action:${e.dedupeKey}:${e.factsHash}${piece.variant ? `:${piece.variant}` : ""}`,
      date: e.date,
      type: piece.type,
      headline: polishText(piece.headline.replace(/\s+/g, " ").trim()),
      subheadline: piece.sub ? polishText(piece.sub) : null,
      body: paragraphs(...piece.paras, angle, kicker),
      isBreaking: Boolean(piece.breaking),
      importance: piece.importance,
      outletId,
      authorId: author?.id ?? null,
      eventId: e.id,
      storylineKey: arcKey,
      gameId: e.gameId,
      templateKey: c.templateKey(`action.${e.type}${piece.variant ? `.${piece.variant}` : ""}`),
      playerIds: Array.from(new Set(piece.players ?? e.playerIds)),
      contentBasis: "NARRATIVE",
      basisNotes: piece.notes ?? [],
      facts: { eventType: e.type, date: e.date, ...e.facts, display: e.display },
    });
  }
  return out;
}

