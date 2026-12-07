/**
 * Arcs driven by user actions and the universe's own cycle: injuries, trades
 * and roster moves, role changes, promises and credibility, the hot seat,
 * contract years, rumors and clubhouse life.
 */
import { ROLES, severityPhrase, type InjurySeverity, type Role } from "@/lib/domain/enums";
import { INJURY_IMPORTANCE } from "@/lib/engine/events/actions";
import { formatMonthDay, isIsoDate } from "@/lib/util/dates";
import { joinNames } from "@/lib/util/format";
import { verbatim } from "@/lib/util/grammar";
import { pressAnswers } from "@/lib/engine/press/display";
import type { ArcBook } from "./book";
import { apNumber, num, pick, playerText, rngFor, str, userText } from "./text";
import type { ArcEvent } from "./types";

const VOLATILE = new Set(["EGO_STAR", "COMPETITIVE_STAR", "YOUNG_AMBITIOUS", "EMOTIONAL"]);
const HITTER_DEMOTION: Record<string, number> = { STARTER: 3, PLATOON: 2, BENCH: 1, DEPTH: 0, PROSPECT: 0 };
const PITCHER_DEMOTION: Record<string, number> = { ACE: 5, ROTATION: 4, CLOSER: 4, SETUP: 3, MIDDLE_RELIEF: 2, LONG_RELIEF: 1, DEPTH: 0, PROSPECT: 0 };

/** Event types that say something about how a player is performing. */
const GOOD_PERFORMANCE = new Set(["MULTI_HR_GAME", "BIG_HITTING_GAME", "HR_BURST", "DOMINANT_START", "QS_STREAK", "ACE_FORM", "SCORELESS_STREAK", "SAVE_STREAK", "CLUTCH_RUN", "CARRYING_TEAM", "PLAYER_HOT", "POWER_PACE", "CYCLE", "GRAND_SLAM", "HITTING_STREAK", "SLUMP_BROKEN"]);
const BAD_PERFORMANCE = new Set(["ROUGH_START", "POOR_START_STREAK", "PLAYER_SLUMP", "HITLESS_SLUMP", "CLOSER_STRUGGLES", "COSTLY_ERROR", "BLOWN_SAVE"]);

/**
 * Trade follow-up: every performance event for a player acquired in an open
 * trade arc becomes a development there ("how is the deal working out?").
 */
export function tradeHook(book: ArcBook, e: ArcEvent) {
  const good = GOOD_PERFORMANCE.has(e.type);
  const bad = BAD_PERFORMANCE.has(e.type);
  if (!good && !bad) return;
  const ids = e.type === "BLOWN_SAVE" ? [String(e.facts.pitcherId ?? "")] : e.playerIds;
  for (const arc of book.openArcs((a) => a.type === "TRADE")) {
    const acquired = (arc.state.acquired as string[] | undefined) ?? [];
    const pid = ids.find((id) => acquired.includes(id));
    if (!pid) continue;
    const p = playerText(book.ctx, pid);
    const st = arc.state as { good?: number; bad?: number };
    const goodN = (st.good ?? 0) + (good ? 1 : 0);
    const badN = (st.bad ?? 0) + (bad ? 1 : 0);
    const verdict = goodN >= badN + 2 ? "Paying off" : badN >= goodN + 2 ? "Not paying off yet" : "Mixed early returns";
    book.develop(e, arc.arcKey, {
      kind: "UPDATE",
      title: good ? `${p.last} delivers` : `A rough one for ${p.last}`,
      body: `${describePerformance(e, p.name)} ${good ? "Exactly what the trade was for." : "Not what the front office had in mind when it made the deal."}`,
      direction: verdict,
      state: { good: goodN, bad: badN },
    });
  }
}

function describePerformance(e: ArcEvent, name: string): string {
  const f = e.facts as Record<string, unknown>;
  switch (e.type) {
    case "DOMINANT_START":
      return `${name} dominated in a start${f.strikeouts != null ? ` with ${f.strikeouts} strikeouts` : ""}.`;
    case "QS_STREAK":
      return `${name} has strung together ${f.length} straight quality starts.`;
    case "ACE_FORM":
      return `${name} has been pitching like an ace${f.era != null ? ` (a ${Number(f.era).toFixed(2)} ERA over ${f.starts} starts this season)` : ""}.`;
    case "ROUGH_START":
      return `${name} was hit hard${f.earnedRuns != null ? ` (${f.earnedRuns} earned runs)` : ""}.`;
    case "POOR_START_STREAK":
      return `${name} has struggled in ${f.length} straight starts.`;
    case "MULTI_HR_GAME":
      return `${name} homered ${apNumber(Number(f.homeRuns))} times in one game.`;
    case "HR_BURST":
      return `${name} has ${f.homeRuns} home runs in ${f.windowGames} games.`;
    case "BLOWN_SAVE":
    case "CLOSER_STRUGGLES":
      return `${name} let a late lead get away.`;
    case "PLAYER_SLUMP":
    case "HITLESS_SLUMP":
      return `${name} is in a slump.`;
    default:
      return `${name} made an impact.`;
  }
}

export function applyActionEvent(book: ArcBook, e: ArcEvent): boolean {
  const ctx = book.ctx;
  const season = ctx.seasonId;
  const f = e.facts as Record<string, unknown>;
  const d = e.display;
  const rng = rngFor(e, "action");
  const T = ctx.team.short;
  const pid = f.playerId as string | undefined;
  const p = pid ? playerText(ctx, pid, d.player) : null;

  switch (e.type) {
    // ------------------------------------------------------------ injuries
    case "INJURY_REPORTED": {
      if (!p) return false;
      const sev = String(f.severity) as InjurySeverity;
      const info = ctx.players.get(p.id);
      const star = info && (info.role === "ACE" || info.role === "CLOSER" || (info.overall ?? 0) >= 85);
      const desc = userText(d, "description", "an injury");
      const ret = str(d, "expectedReturnDate");
      const body = `${p.name} (${desc}) is ${severityPhrase(sev)}${isIsoDate(ret) && sev !== "SEASON_ENDING" ? `, with a target return around ${formatMonthDay(ret)}` : ""}.`;
      for (const a of book.openArcs((x) => x.playerIds.includes(p.id) && x.type !== "INJURY")) {
        book.develop(e, a.arcKey, { kind: "TURN", title: "Injury interrupts", body: `This story is on hold: ${body}` });
      }
      book.open(e, {
        key: `injury:${season}:${f.injuryId}`,
        type: "INJURY",
        title: pick(rng, [`${p.name} Goes Down`, `Injury Watch: ${p.name}`, `${p.last} Injury Leaves a Hole`]),
        description: body,
        importance: Math.min(5, (INJURY_IMPORTANCE[sev] ?? 2) + (star ? 1 : 0)),
        status: sev === "SEASON_ENDING" || sev === "IL_60" ? "ESCALATING" : "ACTIVE",
        direction: sev === "SEASON_ENDING" ? "Out for the season" : "Recovering",
        possible: sev === "SEASON_ENDING" ? ["Who fills the hole", "A trade for a replacement"] : ["A clean return on schedule", "A setback", "A replacement steps up"],
        resolution: "Resolves when the player returns.",
        playerIds: [p.id],
        teamIds: [ctx.userTeamId],
        dormantDays: null,
        fadeDays: null,
        devTitle: "Injured",
        devBody: body,
      });
      return true;
    }
    case "INJURY_UPDATED": {
      if (!p) return false;
      const setback = Boolean(f.setback);
      const sev = String(f.severity) as InjurySeverity;
      const desc = userText(d, "description");
      const ret = str(d, "expectedReturnDate");
      return book.develop(e, `injury:${season}:${f.injuryId}`, {
        // The arc's summary follows the latest status.
        description: `${p.name}${desc ? ` (${desc})` : ""} is ${severityPhrase(sev)}${setback ? " after a setback" : ""}${isIsoDate(ret) && sev !== "SEASON_ENDING" ? `, with a target return around ${formatMonthDay(ret)}` : ""}.`,
        kind: setback ? "ESCALATED" : "UPDATE",
        title: setback ? "Setback" : "Injury update",
        body: setback
          ? `A setback for ${p.name}, who is now ${severityPhrase(sev)}.${userText(d, "note") ? ` ${userText(d, "note")}` : ""}`
          : `An update on ${p.name}, who is ${severityPhrase(sev)}.${userText(d, "note") ? ` ${userText(d, "note")}` : ""}`,
        status: setback ? "ESCALATING" : undefined,
        importance: setback ? Math.min(5, (book.get(`injury:${season}:${f.injuryId}`)?.importance ?? 2) + 1) : undefined,
      });
    }
    case "INJURY_RETURN": {
      if (!p) return false;
      const desc = userText(d, "description");
      return book.resolve(e, `injury:${season}:${f.injuryId}`, {
        description: `${p.name} is back${num(f, "daysOut") ? ` after ${num(f, "daysOut")} days out` : ""}${desc ? ` (${desc})` : ""}.`,
        title: "Back in action",
        body: `${p.name} is back${num(f, "daysOut") ? ` after ${num(f, "daysOut")} days out` : ""}.`,
        direction: "Returned",
      });
    }

    // ------------------------------------------------- trades and moves
    case "TRADE_MADE": {
      const acquired = (f.acquired as string[]) ?? [];
      const acquiredLabels = (f.acquiredLabels as string[]) ?? [];
      const sentLabels = (f.sentLabels as string[]) ?? [];
      const partner = str(d, "partner", "another club");
      const deadline = Boolean(f.deadline);
      const headliner = acquiredLabels[0] ?? "a new player";
      const anyStarter = acquired.some((id) => ctx.players.get(id)?.position === "SP");
      const body = `The ${T} acquired ${joinNames(acquiredLabels) || "new talent"} from the ${partner}${sentLabels.length ? ` for ${joinNames(sentLabels)}` : ""}.`;
      book.open(e, {
        key: `trade:${season}:${f.transactionId}`,
        type: "TRADE",
        title: deadline ? `The Deadline Bet: ${headliner}` : `The ${headliner} Trade`,
        description: body,
        importance: deadline && anyStarter ? 4 : 3,
        status: "ACTIVE",
        direction: "Too early to tell",
        possible: [`${headliner} makes an immediate impact`, "The cost in prospects gets debated", "The trade defines the stretch run"],
        resolution: "Judged at season's end by how the acquisition performed.",
        state: { acquired, good: 0, bad: 0, deadline },
        playerIds: acquired,
        teamIds: [ctx.userTeamId, ...(f.counterpartyTeamId ? [String(f.counterpartyTeamId)] : [])],
        dormantDays: null,
        fadeDays: null,
        devTitle: "Deal done",
        devBody: body,
      });
      // The stories of players who left in the deal end with it (a trade request is granted).
      const sent = (f.sent as string[] | undefined) ?? [];
      sent.forEach((id, i) => {
        const who = playerText(ctx, id, { name: sentLabels[i] }).name;
        for (const a of book.openArcs((x) => x.playerIds.includes(id) && x.type !== "TRADE")) {
          book.resolve(e, a.arcKey, a.type === "TRADE_REQUEST" ? { title: "Request granted", body: `${who} got the trade: dealt to the ${partner}.`, direction: "Traded" } : { title: "Traded", body: `${who} was traded to the ${partner}, closing this chapter.`, direction: "Traded" });
        }
      });
      return true;
    }
    case "CALL_UP": {
      if (!p) return false;
      // A prospect who wanted a chance got one.
      const push = `prospect:${season}:${p.id}`;
      const answered = book.isOpen(push) && book.resolve(e, push, { title: "Got the call", body: `${p.name} wanted a chance, and now has one: called up to the majors.`, direction: "Called up" });
      if (!p.isRookie) return answered;
      book.open(e, {
        key: `rookie:${season}:${p.id}`,
        type: "ROOKIE_RISE",
        title: `Called Up: ${p.name}`,
        description: `${p.name} has been called up to the big-league roster.`,
        importance: 2,
        status: "DEVELOPING",
        direction: "Arrived",
        possible: ["A big first impression", "Regular playing time", "A return trip to the minors"],
        resolution: "Runs through the rookie season.",
        playerIds: [p.id],
        teamIds: [ctx.userTeamId],
        dormantDays: 18,
        fadeDays: null,
        devTitle: "The call-up",
        devBody: `${p.name} got the call to the majors. Now comes the hard part.`,
      });
      return true;
    }
    case "SENT_DOWN":
    case "PLAYER_RELEASED":
    case "RETIREMENT": {
      if (!p) return false;
      const why = e.type === "SENT_DOWN" ? "was sent down to the minors" : e.type === "PLAYER_RELEASED" ? "was released" : "announced a retirement";
      let touched = false;
      for (const a of book.openArcs((x) => x.playerIds.includes(p.id) && x.type !== "TRADE")) {
        if (e.type === "SENT_DOWN" && a.type === "ROOKIE_RISE") {
          touched = book.develop(e, a.arcKey, { kind: "TURN", title: "Back to the minors", body: `${p.name} ${why}. The rookie story isn't over, just paused.`, direction: "In the minors" }) || touched;
        } else {
          touched = book.resolve(e, a.arcKey, { title: e.type === "RETIREMENT" ? "Retirement" : "Roster move", body: `${p.name} ${why}, closing this chapter.`, direction: "Closed" }) || touched;
        }
      }
      if (e.type === "RETIREMENT") {
        book.open(e, {
          key: `farewell:${season}:${p.id}`,
          type: "FAREWELL",
          title: `A Farewell to ${p.name}`,
          description: `${p.name} announced a retirement.`,
          importance: (ctx.players.get(p.id)?.overall ?? 0) >= 85 ? 4 : 3,
          status: "ACTIVE",
          direction: "Farewell",
          possible: ["Tributes around the league", "A final milestone"],
          resolution: "Closes at season's end.",
          playerIds: [p.id],
          teamIds: [ctx.userTeamId],
          dormantDays: null,
          fadeDays: null,
          devTitle: "Retirement announced",
          devBody: `${p.name} announced a retirement.${userText(d, "note") ? ` ${userText(d, "note")}` : ""}`,
        });
        touched = true;
      }
      return touched;
    }
    case "CONTRACT_EXTENDED": {
      if (!p) return false;
      const key = `contract:${season}:${p.id}`;
      if (!book.isOpen(key)) return false;
      return book.resolve(e, key, {
        title: "Extension signed",
        body: `${p.name} signed an extension${f.years ? ` (${f.years} year${Number(f.years) === 1 ? "" : "s"})` : ""}. The contract-year question is answered.`,
        direction: "Extended",
      });
    }
    case "ROLE_CHANGED": {
      if (!p) return false;
      const from = String(f.from) as Role;
      const to = String(f.to) as Role;
      const info = ctx.players.get(p.id);
      const pitcher = p.isPitcher;
      const scale = pitcher ? PITCHER_DEMOTION : HITTER_DEMOTION;
      const demoted = (scale[from] ?? 0) > (scale[to] ?? 0);
      let touched = false;
      if (from === "CLOSER" && to !== "CLOSER") {
        const moved = `${ctx.managerName} moved ${p.name} out of the closer role (now ${ROLES[to] ?? to}).`;
        for (const a of book.openArcs((x) => x.type === "CLOSER" && x.playerIds.includes(p.id))) {
          touched = book.resolve(e, a.arcKey, { title: "Removed from the closer role", body: `${moved} The ninth inning belongs to someone else now.`, direction: "Replaced" }) || touched;
        }
        for (const a of book.openArcs((x) => x.type === "BULLPEN")) {
          touched = book.develop(e, a.arcKey, { kind: "DECISION", title: "A change at closer", body: moved, direction: "Decision made" }) || touched;
        }
      }
      if (!demoted && (scale[to] ?? 0) > (scale[from] ?? 0)) {
        const bigger = ROLES[to] ?? to;
        const settle: Array<[string, { title: string; body: string; direction: string }]> = [
          [`role:${season}:${p.id}`, { title: "Role restored", body: `${p.name} is back in a bigger role (${bigger}).`, direction: "Restored" }],
          [`traderequest:${season}:${p.id}`, { title: "A bigger role", body: `${p.name} has a bigger role now (${bigger}), and the trade request has gone quiet.`, direction: "Settled" }],
          [`prospect:${season}:${p.id}`, { title: "The chance came", body: `${p.name} wanted a chance and got a bigger role (${bigger}).`, direction: "Got the chance" }],
        ];
        for (const [key, spec] of settle) if (book.isOpen(key)) touched = book.resolve(e, key, spec) || touched;
      }
      if (demoted && (scale[from] ?? 0) >= 3 && info && VOLATILE.has(info.personality)) {
        book.open(e, {
          key: `role:${season}:${p.id}`,
          type: "ROLE_TENSION",
          title: pick(rng, [`How Will ${p.last} Handle the New Role?`, `${p.name} and the Demotion`]),
          description: `${p.name} moved from ${ROLES[from] ?? from} to ${ROLES[to] ?? to}.`,
          importance: 3,
          status: "ACTIVE",
          direction: "Uneasy",
          possible: ["A clubhouse conversation clears the air", "Frustration goes public", "A trade request"],
          resolution: "Resolves if the role is restored or the two sides talk it through.",
          playerIds: [p.id],
          teamIds: [ctx.userTeamId],
          dormantDays: 21,
          fadeDays: 21,
          devTitle: "Role change",
          devBody: `${ctx.managerName} moved ${p.name} from ${ROLES[from] ?? from} to ${ROLES[to] ?? to}. For a player with ${p.last}'s competitive streak, that's not a small thing.`,
        });
        touched = true;
      } else if (!demoted && (scale[to] ?? 0) > (scale[from] ?? 0)) {
        for (const a of book.openArcs((x) => x.playerIds.includes(p.id) && (x.type === "ROOKIE_RISE" || x.type === "BREAKOUT"))) {
          touched = book.develop(e, a.arcKey, { kind: "TURN", title: "A bigger role", body: `${p.name} has earned a promotion to ${ROLES[to] ?? to}.` }) || touched;
        }
      }
      return touched;
    }
    case "CUSTOM_EVENT": {
      const key = f.storylineKey as string | undefined;
      if (!key || !book.isOpen(key)) return false;
      // The user's own words: kept verbatim (USER_NOTE is never rewritten).
      return book.develop(e, key, { kind: "USER_NOTE", title: userText(d, "title", "Update"), body: userText(d, "description", userText(d, "title")), importance: f.importance ? Number(f.importance) : undefined });
    }
    case "CONVERSATION_RESOLVED": {
      // Conversations are private. On a public storyline they leave a note
      // only the user sees (the arc book keeps the arc as reporters know it);
      // private friction from earlier talks is where they change things.
      if (!p) return false;
      const outcome = String(f.outcome);
      const topic = str(d, "topic");
      const about = topic ? ` about ${topic}` : "";
      const volatile = VOLATILE.has(ctx.players.get(p.id)?.personality ?? "");
      let touched = false;
      const key = f.storylineKey as string | undefined;
      const friction = book.openArcs((a) => a.type === "CLUBHOUSE" && a.state.private === true && a.playerIds.includes(p.id));
      if (key && book.isOpen(key) && !friction.some((a) => a.arcKey === key)) {
        touched =
          book.develop(e, key, {
            kind: "DECISION",
            title: outcome === "POSITIVE" ? "A good conversation" : outcome === "NEGATIVE" ? "A conversation that went badly" : "A conversation",
            body: `${ctx.managerName} sat down with ${p.name}${about}. ${outcome === "POSITIVE" ? "It helped." : outcome === "NEGATIVE" ? "It didn't help; if anything, things are tenser now." : "No clear resolution yet."}`,
          }) || touched;
      }
      if (outcome === "POSITIVE") {
        // "Resolves if a later conversation goes well."
        for (const a of friction) touched = book.resolve(e, a.arcKey, { title: "Cleared the air", body: `${ctx.managerName} and ${p.name} talked through ${topic || "it"}, and it went well.`, direction: "Settled" }) || touched;
      } else if (outcome === "NEGATIVE" && volatile) {
        if (friction.length) {
          for (const a of friction) {
            touched =
              book.develop(e, a.arcKey, {
                kind: "ESCALATED",
                title: "Another tense conversation",
                body: `${ctx.managerName} talked with ${p.name}${about}, and it went badly again.`,
                status: "ESCALATING",
                importance: Math.min(3, a.importance + 1),
                direction: "Getting worse",
              }) || touched;
          }
        } else {
          book.open(e, {
            key: `clubhouse:${season}:${p.id}:${f.conversationId}`,
            type: "CLUBHOUSE",
            title: `Friction With ${p.name}`,
            description: `A private conversation between ${ctx.managerName} and ${p.name}${about} went badly.`,
            importance: 2,
            status: "ACTIVE",
            direction: "Tense",
            possible: ["Another conversation smooths it over", "The frustration shows on the field or in the clubhouse"],
            resolution: "Resolves if a later conversation goes well, or fades.",
            // Nobody outside the room knows about it.
            state: { private: true },
            playerIds: [p.id],
            teamIds: [ctx.userTeamId],
            dormantDays: 14,
            fadeDays: 14,
            devTitle: "A tense conversation",
            devBody: `${ctx.managerName}'s talk with ${p.name}${about} did not go the way either side would have liked.`,
          });
          touched = true;
        }
      } else if (outcome === "NEGATIVE") {
        for (const a of friction) touched = book.develop(e, a.arcKey, { kind: "UPDATE", title: "Still tense", body: `${ctx.managerName} talked with ${p.name}${about}. It didn't clear the air.` }) || touched;
      }
      return touched;
    }
    case "PROMISE_MADE": {
      // A commitment made in a front office meeting is to the owner or the GM, even when it's about a player.
      const to = f.meetingId ? str(d, "to") : "";
      const subject = to || (p ? p.name : "the team");
      // The promise in the manager's own words (typed or chosen), kept verbatim.
      const words = userText(d, "text");
      const said = to
        ? words
          ? `${ctx.managerName} committed to ${to}: "${words}"`
          : `${ctx.managerName} made a commitment to ${to}.`
        : words
          ? `${ctx.managerName} promised ${subject}: "${words}"`
          : `${ctx.managerName} made a promise to ${subject}.`;
      book.open(e, {
        key: `promise:${season}:${f.memoryId}`,
        type: "PROMISE",
        title: to ? `A Commitment to ${to}` : p ? `The Promise to ${p.name}` : `${ctx.managerName}'s Promise`,
        description: said,
        importance: f.claim === "NO_TRADE" ? 3 : 2,
        status: "ACTIVE",
        direction: "Pending",
        possible: ["The promise is kept", "The promise is broken and remembered"],
        resolution: "Resolves when the promise is kept or broken.",
        // A promise made behind closed doors stays there.
        state: f.public === true ? {} : { private: true },
        playerIds: p ? [p.id] : [],
        teamIds: [ctx.userTeamId],
        dormantDays: null,
        fadeDays: null,
        devTitle: "Promise made",
        devBody: said,
      });
      return true;
    }
    case "MEETING_HELD": {
      // Meetings are private. On a public storyline (the hot seat, a contract
      // year) they leave a note only the user sees; how the owner feels about
      // the manager is a private storyline of its own.
      const outcome = String(f.outcome);
      const owner = f.participant === "OWNER";
      const who = str(d, "participantName", owner ? "the owner" : "the general manager");
      const topic = str(d, "topic");
      const plan = str(d, "decisionPhrase");
      const went = outcome === "POSITIVE" ? "It went well." : outcome === "NEGATIVE" ? "It went badly." : "Nothing was settled.";
      const body = `${ctx.managerName} met with ${who}${topic ? ` about ${topic}` : ""}.${plan ? ` The plan: ${plan}.` : ""} ${went}`;
      let touched = false;
      const hot = `hotseat:${season}`;
      if (owner && book.isOpen(hot)) touched = book.develop(e, hot, { kind: "DECISION", title: `A meeting with ${who}`, body }) || touched;
      if (f.type === "EXTENSION" && p) {
        const key = `contract:${season}:${p.id}`;
        if (book.isOpen(key)) touched = book.develop(e, key, { kind: "DECISION", title: "Talked it over with the front office", body }) || touched;
      }
      if (!owner) return touched;
      const tension = book.openArcs((a) => a.type === "FRONT_OFFICE" && a.state.private === true);
      if (outcome === "POSITIVE") {
        for (const a of tension) touched = book.resolve(e, a.arcKey, { title: "Back on the same page", body: `${ctx.managerName} and ${who} met${topic ? ` about ${topic}` : ""}, and it went well.`, direction: "Settled" }) || touched;
      } else if (outcome === "NEGATIVE") {
        if (tension.length) {
          for (const a of tension) {
            touched =
              book.develop(e, a.arcKey, {
                kind: "ESCALATED",
                title: "Another tense meeting",
                body: `${ctx.managerName} met with ${who}${topic ? ` about ${topic}` : ""}, and it went badly again.`,
                status: "ESCALATING",
                importance: Math.min(4, a.importance + 1),
                direction: "Getting worse",
              }) || touched;
          }
        } else {
          book.open(e, {
            key: `frontoffice:${season}:owner:${f.meetingId}`,
            type: "FRONT_OFFICE",
            title: "Tension in the Owner's Box",
            description: `A private meeting between ${ctx.managerName} and ${who}${topic ? ` about ${topic}` : ""} went badly.`,
            importance: 2,
            status: "ACTIVE",
            direction: "Tense",
            possible: ["A better meeting clears the air", "Winning changes the mood", "The tension follows the manager into the hot seat"],
            resolution: "Resolves if a later meeting with the owner goes well, or fades.",
            // Nobody outside the room knows about it.
            state: { private: true },
            teamIds: [ctx.userTeamId],
            dormantDays: 21,
            fadeDays: 21,
            devTitle: "A tense meeting",
            devBody: body,
          });
          touched = true;
        }
      }
      return touched;
    }
    case "PROMISE_KEPT":
    case "PROMISE_BROKEN": {
      const key = `promise:${season}:${f.memoryId}`;
      const kept = e.type === "PROMISE_KEPT";
      const word = f.audience === "FRONT_OFFICE" ? "commitment" : "promise";
      return book.resolve(e, key, {
        title: kept ? `${word === "promise" ? "Promise" : "Commitment"} kept` : `${word === "promise" ? "Promise" : "Commitment"} broken`,
        body: kept ? `${ctx.managerName} kept the ${word}. ${userText(d, "note")}`.trim() : `The ${word} wasn't kept. ${userText(d, "note")} It won't be forgotten soon.`.trim(),
        direction: kept ? "Kept" : "Broken",
        importance: kept ? undefined : 3,
      });
    }
    case "STATEMENT_CONTRADICTED": {
      const key = `credibility:${season}`;
      const n = ((book.get(key)?.state as { count?: number } | undefined)?.count ?? 0) + 1;
      const body = str(d, "text", `${ctx.managerName}'s actions contradicted an earlier public statement.`);
      book.open(e, {
        key,
        type: "CREDIBILITY",
        title: `${ctx.managerName}'s Word Under Scrutiny`,
        description: body,
        importance: Math.min(4, 1 + n),
        status: n >= 2 ? "ESCALATING" : "ACTIVE",
        direction: n >= 3 ? "Trust eroding" : "Questions raised",
        possible: ["Reporters keep pressing", "Consistent follow-through rebuilds trust"],
        resolution: "Fades with time and consistency.",
        state: { count: n },
        teamIds: [ctx.userTeamId],
        dormantDays: 21,
        fadeDays: 21,
        devTitle: "Said one thing, did another",
        devBody: body,
      });
      return true;
    }

    // ------------------------------------------------------ system cycle
    case "HOT_SEAT": {
      const level = num(f, "level");
      const key = `hotseat:${season}`;
      const body =
        level >= 3
          ? `Owner confidence in ${ctx.managerName} has fallen to a dangerous level. Every series now feels like a referendum.`
          : level === 2
            ? `The front office's patience with ${ctx.managerName} is wearing thin.`
            : `There are early rumblings about ${ctx.managerName}'s job security.`;
      book.open(e, {
        key,
        type: "HOT_SEAT",
        title: level >= 3 ? `${ctx.managerName}'s Job Is on the Line` : `${ctx.managerName} on the Hot Seat`,
        description: body,
        importance: 2 + level,
        status: level >= 2 ? "ESCALATING" : "ACTIVE",
        direction: level >= 3 ? "Critical" : level === 2 ? "Heating up" : "Simmering",
        possible: ["A winning stretch cools it off", "An owner meeting", "More losing turns up the heat"],
        resolution: "Resolves when the owner's confidence recovers.",
        teamIds: [ctx.userTeamId],
        dormantDays: null,
        fadeDays: null,
        devTitle: level >= 3 ? "Critical" : level === 2 ? "Heating up" : "Rumblings",
        devBody: body,
      });
      return true;
    }
    case "HOT_SEAT_EASED":
      return book.resolve(e, `hotseat:${season}`, { title: "Pressure eases", body: `The owner's confidence in ${ctx.managerName} has recovered. The hot-seat talk has cooled.`, direction: "Safe for now" });
    case "CONTRACT_YEAR": {
      if (!p) return false;
      const trend = String(f.trend);
      const body = `${p.name} is in the final year of a contract${trend === "UP" ? ", and playing like someone who knows it" : trend === "DOWN" ? ", and the timing of a down stretch couldn't be worse" : ""}.`;
      book.open(e, {
        key: `contract:${season}:${p.id}`,
        type: "CONTRACT_YEAR",
        title: `${p.name}: Playing for a Contract`,
        description: body,
        importance: 2,
        status: "ACTIVE",
        direction: trend === "UP" ? "Raising the price" : trend === "DOWN" ? "Price dropping" : "Open question",
        possible: ["An extension before free agency", "A deadline trade", "Free agency in the winter"],
        resolution: "Resolves with an extension, a trade or the offseason.",
        playerIds: [p.id],
        teamIds: [ctx.userTeamId],
        dormantDays: 30,
        fadeDays: null,
        devTitle: "Contract year",
        devBody: body,
      });
      return true;
    }
    case "RANDOM_EVENT":
      return randomEventArc(book, e);
    case "RUMOR_STARTED": {
      if (!p || f.direction !== "SHOPPING" || num(f, "credibility") < 50) return false;
      book.open(e, {
        key: `rumor:${season}:${f.rumorId}`,
        type: "TRADE_RUMORS",
        title: `Trade Winds Around ${p.name}`,
        description: `Rumors have ${p.name} on the trade market. They are rumors: nothing has been agreed.`,
        importance: 2,
        status: "DEVELOPING",
        direction: "Speculation",
        possible: ["The rumors heat up", "The rumors die down", "A trade actually happens"],
        resolution: "Resolves when the rumor dies or a deal is made.",
        playerIds: [p.id],
        teamIds: [ctx.userTeamId],
        dormantDays: 14,
        fadeDays: 10,
        devTitle: "Rumor surfaces",
        devBody: `${str(d, "outlet", "A reporter")} reported interest in ${p.name}. It's a rumor, not a done deal.`,
      });
      return true;
    }
    case "RUMOR_UPDATED":
    case "RUMOR_RESOLVED": {
      const key = `rumor:${season}:${f.rumorId}`;
      if (!book.isOpen(key)) return false;
      if (e.type === "RUMOR_RESOLVED") return book.resolve(e, key, { title: str(d, "statusLabel", "Rumor resolved"), body: str(d, "text", "The rumor has run its course."), direction: str(d, "statusLabel", "Resolved") });
      return book.develop(e, key, { kind: f.status === "HEATING_UP" ? "ESCALATED" : "UPDATE", title: str(d, "statusLabel", "Rumor update"), body: str(d, "text", "There's movement on the rumor."), status: f.status === "HEATING_UP" ? "ESCALATING" : "ACTIVE" });
    }
    case "PRESS_CONFERENCE":
      return pressDevelopments(book, e);
    case "TRADE_DEADLINE_PASSED": {
      let touched = false;
      for (const a of book.openArcs((x) => x.type === "TRADE_RUMORS")) {
        touched = book.resolve(e, a.arcKey, { title: "Deadline passes", body: "The deadline came and went. No deal.", direction: "Stayed put" }) || touched;
      }
      return touched;
    }
  }
  return false;
}

/** Arcs for the universe's unexpected events (see engine/daily/random-events.ts). */
function randomEventArc(book: ArcBook, e: ArcEvent): boolean {
  const ctx = book.ctx;
  const season = ctx.seasonId;
  const f = e.facts as Record<string, unknown>;
  const d = e.display;
  const pid = typeof f.playerId === "string" ? f.playerId : null;
  const otherId = typeof f.otherPlayerId === "string" ? f.otherPlayerId : null;
  const p = pid ? playerText(ctx, pid, d.player) : null;
  const title = userText(d, "title", "Around the Clubhouse");
  const text = str(d, "text");
  const team = [ctx.userTeamId];
  switch (f.kind) {
    case "TRADE_REQUEST":
      if (!p) return false;
      return Boolean(
        book.open(e, {
          key: `traderequest:${season}:${p.id}`,
          type: "TRADE_REQUEST",
          title: `${p.name} Wants Out`,
          description: `${p.name} has asked the front office for a trade.`,
          importance: 3,
          status: "ESCALATING",
          direction: "Waiting on the front office",
          possible: ["A trade", "A bigger role settles it", "A long, awkward stay"],
          resolution: "Resolves if the player is traded or released, gets a bigger role, or the request fades.",
          playerIds: [p.id],
          teamIds: team,
          dormantDays: 21,
          fadeDays: 21,
          devTitle: "Trade request",
          devBody: text,
        }),
      );
    case "RETIREMENT_THOUGHTS":
      if (!p) return false;
      return Boolean(
        book.open(e, {
          key: `retirewatch:${season}:${p.id}`,
          type: "RETIREMENT_WATCH",
          title: `Is This ${p.name}'s Last Season?`,
          description: `${p.name} hasn't decided whether to keep playing.`,
          importance: 2,
          status: "ACTIVE",
          direction: "Undecided",
          possible: ["A farewell", "One more season"],
          resolution: "Resolves if a retirement is recorded; otherwise open through the season.",
          playerIds: [p.id],
          teamIds: team,
          dormantDays: 30,
          fadeDays: null,
          devTitle: "Weighing retirement",
          devBody: text,
        }),
      );
    case "PROSPECT_PUSH":
      if (!p) return false;
      return Boolean(
        book.open(e, {
          key: `prospect:${season}:${p.id}`,
          type: "PROSPECT_PUSH",
          title: `Is ${p.name} Ready?`,
          description: `${p.name} wants a chance.`,
          importance: 2,
          status: "DEVELOPING",
          direction: "Knocking on the door",
          possible: ["A call-up or a bigger role", "More time to develop"],
          resolution: "Resolves with a call-up or a bigger role, or fades.",
          playerIds: [p.id],
          teamIds: team,
          dormantDays: 21,
          fadeDays: 21,
          devTitle: "Wants a chance",
          devBody: text,
        }),
      );
    case "MANAGER_INTEREST":
      return Boolean(
        book.open(e, {
          key: `mgrinterest:${season}`,
          type: "MANAGER_INTEREST",
          title: `Rumor: ${ctx.managerName} in Demand`,
          description: `Another organization has reportedly asked about ${ctx.managerName}. It's a rumor.`,
          importance: 2,
          status: "ACTIVE",
          direction: "Rumor",
          possible: ["The talk fades", "More clubs come calling"],
          resolution: "A rumor: fades unless it comes up again.",
          teamIds: team,
          dormantDays: 21,
          fadeDays: 21,
          devTitle: "Other clubs asking",
          devBody: text,
        }),
      );
    case "CLUBHOUSE_CRITICISM":
      if (!p) return false;
      return Boolean(
        book.open(e, {
          key: `speakout:${season}:${e.dedupeKey}`,
          type: "CLUBHOUSE",
          title,
          description: text,
          importance: 2,
          status: "ACTIVE",
          direction: "Tense",
          possible: ["Winning quiets it", "More voices join in"],
          resolution: "Fades as the club moves on.",
          playerIds: [p.id],
          teamIds: team,
          dormantDays: 14,
          fadeDays: 14,
          devTitle: "Speaking out",
          devBody: text,
        }),
      );
    case "DUGOUT_SPAT":
      if (!p || !otherId) return false;
      return Boolean(
        book.open(e, {
          key: `spat:${season}:${[p.id, otherId].sort().join(":")}`,
          type: "CLUBHOUSE",
          title,
          description: text,
          importance: 2,
          status: "ACTIVE",
          direction: "Tense",
          possible: ["A conversation clears the air", "It happens again"],
          resolution: "Fades if nothing more comes of it.",
          playerIds: [p.id, otherId],
          teamIds: team,
          dormantDays: 14,
          fadeDays: 14,
          devTitle: "Words in the clubhouse",
          devBody: text,
        }),
      );
    default:
      // Smaller moments become a short-lived human-interest story when they're notable.
      if (num(f, "importance") < 2) return false;
      return Boolean(
        book.open(e, {
          key: `life:${season}:${e.dedupeKey}`,
          type: "HUMAN_INTEREST",
          title,
          description: text,
          importance: 1,
          status: "DEVELOPING",
          direction: "Around the clubhouse",
          possible: [],
          resolution: "A short-lived story.",
          playerIds: e.playerIds,
          teamIds: team,
          dormantDays: 5,
          fadeDays: 5,
          devTitle: userText(d, "title", "Clubhouse note"),
          devBody: text,
        }),
      );
  }
}

const PRESS_CLAIM_DEV: Record<string, { title: string; escalate?: boolean; intro: (name: string) => string }> = {
  PUBLIC_CRITICISM: { title: "Called out in public", escalate: true, intro: (n) => `Asked about ${n}, the manager didn't hold back:` },
  PUBLIC_PRAISE: { title: "Public backing", intro: (n) => `The manager went out of the way to praise ${n}:` },
  ROLE_ASSURANCE: { title: "A vote of confidence", intro: (n) => `The manager publicly backed ${n}:` },
  MORE_PLAYING_TIME: { title: "More chances promised", intro: (n) => `The manager said publicly that ${n} will get more chances:` },
  NO_TRADE: { title: "\"Not going anywhere\"", intro: (n) => `The manager shut down the talk around ${n}:` },
  DISMISS_RUMOR: { title: "Rumors dismissed", intro: (n) => `The manager dismissed the reports about ${n}:` },
  CONFIRM_INTEREST: { title: "No denial", escalate: true, intro: (n) => `Asked about ${n}, the manager didn't deny the interest:` },
  INJURY_OPTIMISM: { title: "An encouraging word", intro: (n) => `The manager sounded upbeat about ${n}:` },
};

/**
 * A press answer about a player becomes a development in that player's open
 * storyline (the one the question came from, else the most important open
 * one), quoting the answer exactly. One development per storyline.
 */
function pressDevelopments(book: ArcBook, e: ArcEvent): boolean {
  const touchedArcs = new Set<string>();
  let touched = false;
  for (const a of pressAnswers(e)) {
    const pid = a.subjectPlayerId;
    if (!pid || !a.answer) continue;
    const named = a.storylineKey && book.isOpen(a.storylineKey) ? book.get(a.storylineKey) : undefined;
    const arc =
      named && named.playerIds.includes(pid) && !touchedArcs.has(named.arcKey)
        ? named
        : book.openArcs((x) => x.playerIds.includes(pid) && !touchedArcs.has(x.arcKey) && x.type !== "PROMISE").sort((x, y) => y.importance - x.importance)[0];
    if (!arc) continue;
    const p = playerText(book.ctx, pid);
    const claim = a.claims.find((c) => PRESS_CLAIM_DEV[c.claim] && (c.playerId == null || c.playerId === pid))?.claim;
    const spec = claim ? PRESS_CLAIM_DEV[claim] : null;
    const did = book.develop(e, arc.arcKey, {
      kind: "UPDATE",
      title: spec?.title ?? "Asked at the podium",
      body: `${spec ? spec.intro(p.name) : `Asked about ${p.name}, the manager said:`} "${verbatim(a.answer)}"`,
      status: spec?.escalate ? "ESCALATING" : undefined,
    });
    if (did) {
      touchedArcs.add(arc.arcKey);
      touched = true;
    }
  }
  return touched;
}
