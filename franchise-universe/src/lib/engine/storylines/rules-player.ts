/**
 * Player arcs: rookie rises, breakouts and hot streaks, slumps, hitting
 * streaks, aces, bullpen arms, clutch runs and milestone chases. Arcs that
 * contradict each other for the same player (a hot streak and a slump) never
 * stay open together: the newer one closes the older one with a turn.
 */
import type { MilestoneStat } from "@/lib/stats/players";
import { diffDays } from "@/lib/util/dates";
import { inningsText } from "@/lib/util/format";
import type { ArcBook } from "./book";
import { apNumber, capitalize, num, opponentName, pick, playerText, rngFor, statPhrase, str, type PlayerText } from "./text";
import type { ArcEvent, ArcRecord } from "./types";

const BREAKOUT_ROLES = new Set(["BENCH", "PLATOON", "DEPTH", "PROSPECT", "LONG_RELIEF", "MIDDLE_RELIEF"]);

function surgeKey(book: ArcBook, p: PlayerText): string {
  return p.isRookie ? `rookie:${book.ctx.seasonId}:${p.id}` : `surge:${book.ctx.seasonId}:${p.id}`;
}

function surgeType(book: ArcBook, p: PlayerText): string {
  if (p.isRookie) return "ROOKIE_RISE";
  const info = book.ctx.players.get(p.id);
  if (info && ((info.overall != null && info.overall < 78) || BREAKOUT_ROLES.has(info.role))) return "BREAKOUT";
  return "HOT_STREAK";
}

function surgeTitle(type: string, p: PlayerText, rng: ReturnType<typeof rngFor>): string {
  if (type === "ROOKIE_RISE") return pick(rng, [`Rookie ${p.name} Has Arrived`, `${p.last}'s Rookie Breakthrough`, `The ${p.last} Show: A Rookie Takes Off`]);
  if (type === "BREAKOUT") return pick(rng, [`${p.name}'s Breakout`, `${p.last} Is Turning Heads`, `${p.last} Is Forcing the Issue`]);
  return pick(rng, [`${p.name} Is Locked In`, `${p.last} Is on a Tear`, `Nobody Can Cool Off ${p.last}`]);
}

function openPlayerArcs(book: ArcBook, pid: string, types: string[]): ArcRecord[] {
  return book.openArcs((a) => types.includes(a.type) && a.playerIds.includes(pid));
}

/** Opens or develops a player's surge arc. */
function surge(book: ArcBook, e: ArcEvent, p: PlayerText, devTitle: string, body: string, importance: number, escalate = false) {
  const key = surgeKey(book, p);
  const type = surgeType(book, p);
  const rng = rngFor(e, "surge");
  // A hot streak closes any open slump for the same player.
  for (const s of openPlayerArcs(book, p.id, ["SLUMP"])) {
    book.resolve(e, s.arcKey, { title: "Slump over", body: `Consider the slump over. ${body}`, direction: "Snapped out of it" });
  }
  const existing = book.get(key);
  if (!existing) {
    book.open(e, {
      key,
      type,
      title: surgeTitle(type, p, rng),
      description: body,
      importance,
      status: escalate ? "ESCALATING" : "ACTIVE",
      direction: type === "ROOKIE_RISE" ? "Rising" : "Hot",
      possible:
        type === "ROOKIE_RISE"
          ? ["A Rookie of the Year case builds", "Pitchers adjust and a rookie wall arrives", "A bigger role in the lineup"]
          : type === "BREAKOUT"
            ? ["An everyday job", "Regression to the mean", "A contract conversation"]
            : ["The tear keeps going", "A cold spell evens it out", "Award-race attention"],
      resolution: type === "ROOKIE_RISE" ? "Runs through the season; the rookie campaign is the arc." : "Fades if the production cools for a couple of weeks.",
      playerIds: [p.id],
      teamIds: [book.ctx.userTeamId],
      dormantDays: type === "ROOKIE_RISE" ? 18 : 12,
      fadeDays: type === "ROOKIE_RISE" ? null : 18,
      devTitle,
      devBody: body,
    });
  } else if (book.isOpen(key)) {
    book.develop(e, key, {
      kind: escalate ? "ESCALATED" : "UPDATE",
      title: devTitle,
      body,
      importance: Math.max(existing.importance, importance),
      status: escalate ? "ESCALATING" : undefined,
      direction: type === "ROOKIE_RISE" ? "Rising" : "Hot",
      description: body,
    });
  }
}

export function applyPlayerEvent(book: ArcBook, e: ArcEvent): boolean {
  const ctx = book.ctx;
  const season = ctx.seasonId;
  const f = e.facts as Record<string, unknown>;
  const d = e.display;
  const rng = rngFor(e, "player");
  const pid = (f.playerId as string) ?? e.playerIds[0];
  const p = pid ? playerText(ctx, pid, d.player) : null;
  const lb = (flag: unknown) => (flag ? "at least " : "");

  switch (e.type) {
    case "HR_BURST": {
      if (!p) return false;
      const hr = num(f, "homeRuns");
      const w = num(f, "windowGames");
      const body = pick(rng, [
        `${p.name} has ${lb(f.lowerBound)}${apNumber(hr)} home runs over a ${apNumber(w)}-game span, the latest against the ${opponentName(d)}.`,
        `${apNumber(hr).replace(/^./, (c) => c.toUpperCase())} home runs in ${apNumber(w)} games${f.lowerBound ? " (at least, counting only logged lines)" : ""}: ${p.name}'s power is the story of the week.`,
        `${p.last} keeps clearing fences: ${lb(f.lowerBound)}${apNumber(hr)} homers across ${apNumber(w)} games.`,
      ]);
      surge(book, e, p, `${hr} HR in ${w} games`, body, hr >= 5 ? 4 : 3, Boolean(f.escalation));
      return true;
    }
    case "MULTI_HR_GAME":
    case "BIG_HITTING_GAME":
    case "CARRYING_TEAM":
    case "PLAYER_HOT":
    case "POWER_PACE": {
      if (!p) return false;
      const type = surgeType(book, p);
      const key = surgeKey(book, p);
      const opensArc = e.type === "PLAYER_HOT" || e.type === "POWER_PACE" || e.type === "CARRYING_TEAM" || type !== "HOT_STREAK";
      if (!book.isOpen(key) && (book.get(key) || !opensArc)) return false;
      let devTitle = "";
      let body = "";
      let importance = 2;
      if (e.type === "MULTI_HR_GAME") {
        devTitle = `${num(f, "homeRuns")}-homer game`;
        body = `${p.name} homered ${apNumber(num(f, "homeRuns"))} times in the ${str(d, "score")} ${d.win ? "win over" : "loss to"} the ${opponentName(d)}.`;
        importance = num(f, "homeRuns") >= 3 ? 4 : 3;
      } else if (e.type === "BIG_HITTING_GAME") {
        devTitle = f.hits != null && num(f, "hits") >= 4 ? `${num(f, "hits")}-hit game` : `${num(f, "rbi")}-RBI game`;
        body = `${p.name} went ${f.atBats != null ? `${num(f, "hits")}-for-${num(f, "atBats")}` : `for ${num(f, "hits")} hits`}${f.rbi != null ? ` with ${num(f, "rbi")} RBI` : ""} against the ${opponentName(d)}.`;
      } else if (e.type === "CARRYING_TEAM") {
        devTitle = `Player of the game ${num(f, "count")} times in ${num(f, "windowGames")}`;
        body = `${p.name} has been the player of the game ${apNumber(num(f, "count"))} times in the last ${apNumber(num(f, "windowGames"))} games. Right now, this is ${p.last}'s team.`;
        importance = 3;
      } else if (e.type === "PLAYER_HOT") {
        devTitle = "Heating up";
        body = `${p.name} has been flagged as hot in ${apNumber(num(f, "taggedGames"))} of the last few games. The at-bats look different.`;
      } else {
        devTitle = `On pace for ${num(f, "pace")} homers`;
        body = `${p.name} has ${lb(f.lowerBound)}${num(f, "homeRuns")} home runs through ${num(f, "teamGames")} team games, ${f.lowerBound ? "at least " : ""}a ${num(f, "pace")}-homer pace. That's award-race territory.`;
        importance = 4;
      }
      surge(book, e, p, devTitle, body, importance);
      return true;
    }
    case "MLB_DEBUT": {
      if (!p || !p.isRookie) return false;
      const line = [
        d.hits != null && d.atBats != null ? `${d.hits}-for-${d.atBats}` : null,
        d.homeRuns ? `${apNumber(Number(d.homeRuns))} home run${Number(d.homeRuns) === 1 ? "" : "s"}` : null,
        d.strikeoutsPitched ? `${d.strikeoutsPitched} strikeouts` : null,
      ].filter(Boolean);
      book.open(e, {
        key: surgeKey(book, p),
        type: "ROOKIE_RISE",
        title: `The ${p.last} Era Begins`,
        description: `${p.name} made a big-league debut against the ${opponentName(d)}.`,
        importance: 2,
        status: "DEVELOPING",
        direction: "Debut",
        possible: ["A first big moment", "An extended look in the lineup", "A trip back to the minors"],
        resolution: "Runs through the rookie season.",
        playerIds: [p.id],
        teamIds: [ctx.userTeamId],
        dormantDays: 18,
        fadeDays: null,
        devTitle: "Big-league debut",
        devBody: `${p.name} made a major league debut in the ${str(d, "score")} ${d.win ? "win over" : "loss to"} the ${opponentName(d)}${line.length ? ` (${line.join(", ")})` : ""}.`,
      });
      return true;
    }
    case "FIRST_CAREER": {
      if (!p) return false;
      const key = surgeKey(book, p);
      if (!book.isOpen(key)) return false;
      const what: Record<string, string> = { HR: "first career home run", H: "first career hit", W: "first career win", SV: "first career save" };
      return book.develop(e, key, {
        kind: "UPDATE",
        title: capitalize(what[String(f.stat)] ?? "a career first"),
        body: `${p.name} picked up a ${what[String(f.stat)] ?? "career first"} against the ${opponentName(d)}. The ball is probably already in a display case.`,
      });
    }
    case "HITTING_STREAK": {
      if (!p) return false;
      const n = num(f, "length");
      const key = `hitstreak:${season}:${p.id}:${f.startGameId}`;
      const body = `${p.name} has hit safely in ${n} straight games${f.lowerBound ? " (counting from when tracking began; it may be longer)" : ""}.`;
      if (!book.get(key)) {
        book.open(e, {
          key,
          type: "HITTING_STREAK",
          title: `${p.last}'s Hitting Streak`,
          description: body,
          importance: n >= 25 ? 4 : n >= 15 ? 3 : 2,
          status: n >= 20 ? "ESCALATING" : "ACTIVE",
          direction: `${n} games`,
          possible: [`The streak reaches ${n + 5}`, "An 0-for ends it", "A run at the franchise record"],
          resolution: "Ends with the next hitless game.",
          playerIds: [p.id],
          teamIds: [ctx.userTeamId],
          dormantDays: null,
          fadeDays: null,
          devTitle: `${n} straight`,
          devBody: body,
        });
      } else {
        book.develop(e, key, {
          kind: n >= 20 ? "ESCALATED" : "UPDATE",
          title: `${n} straight`,
          body,
          importance: n >= 25 ? 4 : n >= 15 ? 3 : 2,
          status: n >= 20 ? "ESCALATING" : "ACTIVE",
          direction: `${n} games`,
          description: body,
          possible: [`The streak reaches ${n + 5}`, "An 0-for ends it"],
        });
      }
      return true;
    }
    case "HITTING_STREAK_ENDED": {
      if (!p) return false;
      return book.resolve(e, `hitstreak:${season}:${p.id}:${f.startGameId}`, {
        description: `${p.name}'s hitting streak ended at ${num(f, "length")} games.`,
        title: `Streak ends at ${num(f, "length")}`,
        body: `${p.name}'s hitting streak ended at ${num(f, "length")} games against the ${opponentName(d)}.`,
        direction: "Over",
      });
    }
    case "PLAYER_SLUMP":
    case "HITLESS_SLUMP": {
      if (!p) return false;
      const body =
        e.type === "HITLESS_SLUMP"
          ? `${p.name} is ${f.lowerBound ? "at least " : ""}0-for-${num(f, "hitlessAtBats")} at the plate.`
          : `${p.name} has been flagged as slumping in ${apNumber(num(f, "taggedGames"))} of the last ${apNumber(num(f, "windowGames"))} games.`;
      // A slump closes a hot streak (rookie arcs take a turn instead of closing).
      for (const a of openPlayerArcs(book, p.id, ["BREAKOUT", "HOT_STREAK"])) {
        book.resolve(e, a.arcKey, { title: "Cooled off", body: `The hot stretch is over. ${body}`, direction: "Cooled off" });
      }
      for (const a of openPlayerArcs(book, p.id, ["ROOKIE_RISE"])) {
        book.develop(e, a.arcKey, { kind: "TURN", title: "The rookie wall?", body: `Big-league pitchers are adjusting. ${body}`, direction: "Adjusting" });
      }
      const existing = openPlayerArcs(book, p.id, ["SLUMP"])[0];
      if (existing) {
        book.develop(e, existing.arcKey, {
          kind: "ESCALATED",
          title: e.type === "HITLESS_SLUMP" ? `0-for-${num(f, "hitlessAtBats")}` : "Still searching",
          body,
          status: "ESCALATING",
          importance: Math.min(4, existing.importance + 1),
          description: body,
        });
        return true;
      }
      book.open(e, {
        key: `slump:${season}:${p.id}:${f.startGameId}`,
        type: "SLUMP",
        title: pick(rng, [`${p.name} Is Searching`, `Can ${p.last} Snap Out of It?`, `A Cold Spell for ${p.last}`]),
        description: body,
        importance: ctx.players.get(p.id)?.role === "STARTER" ? 3 : 2,
        status: "ACTIVE",
        direction: "Struggling",
        possible: ["A big game breaks it open", "A day off or a lineup change", "A clubhouse conversation"],
        resolution: "Ends with a breakout game, or fades if it goes quiet.",
        playerIds: [p.id],
        teamIds: [ctx.userTeamId],
        dormantDays: 10,
        fadeDays: 12,
        devTitle: e.type === "HITLESS_SLUMP" ? `0-for-${num(f, "hitlessAtBats")}` : "Struggling",
        devBody: body,
      });
      return true;
    }
    case "SLUMP_BROKEN": {
      if (!p) return false;
      const open = openPlayerArcs(book, p.id, ["SLUMP"]);
      const line = d.atBats != null && d.hits != null ? ` (${d.hits}-for-${d.atBats}${d.homeRuns ? `, ${apNumber(Number(d.homeRuns))} homer${Number(d.homeRuns) === 1 ? "" : "s"}` : ""})` : "";
      for (const a of open) {
        book.resolve(e, a.arcKey, {
          title: "Slump broken",
          body: pick(rng, [
            `${p.name} broke out against the ${opponentName(d)}${line}. That's the swing everyone was waiting for.`,
            `Whatever was wrong got fixed: ${p.name} delivered against the ${opponentName(d)}${line}.`,
          ]),
          direction: "Snapped out of it",
        });
      }
      return open.length > 0;
    }
    case "COSTLY_ERROR": {
      if (!p) return false;
      const open = openPlayerArcs(book, p.id, ["SLUMP"])[0];
      if (!open) return false;
      return book.develop(e, open.arcKey, {
        kind: "UPDATE",
        title: "A costly error",
        body: `It's spilling into the field now: ${p.name} made a costly error in the ${str(d, "score")} loss to the ${opponentName(d)}.`,
      });
    }

    // ---------------------------------------------------------- pitching
    case "DOMINANT_START":
    case "QS_STREAK":
    case "ACE_FORM":
    case "NO_HITTER": {
      const pitcherId = e.type === "NO_HITTER" ? (f.starterId as string | null) : pid;
      if (!pitcherId) return false;
      const pp = playerText(ctx, pitcherId, d.starter ?? d.player);
      // Good pitching ends a pitching slump.
      for (const a of openPlayerArcs(book, pitcherId, ["PITCHING_SLUMP"])) {
        book.resolve(e, a.arcKey, { title: "Back on track", body: `${pp.name} looked like ${pp.name} again.`, direction: "Recovered" });
      }
      const key = `ace:${season}:${pitcherId}`;
      let devTitle: string;
      let body: string;
      let importance = 3;
      let opens = true;
      if (e.type === "DOMINANT_START") {
        const memoKey = `dominant:${pitcherId}`;
        const prev = (book.memo.get(memoKey) as string[] | undefined) ?? [];
        const recent = prev.filter((date) => diffDays(date, e.date) <= 30);
        book.memo.set(memoKey, [...prev, e.date]);
        opens = recent.length >= 1;
        const parts = [
          d.outs != null ? inningsText(Number(d.outs)) : null,
          d.earnedRuns != null ? `${apNumber(Number(d.earnedRuns))} earned run${Number(d.earnedRuns) === 1 ? "" : "s"}` : null,
          d.strikeouts != null ? `${apNumber(Number(d.strikeouts))} strikeout${Number(d.strikeouts) === 1 ? "" : "s"}` : null,
        ].filter(Boolean);
        devTitle = "Dominant start";
        body = `${pp.name} dominated the ${opponentName(d)}${parts.length ? `: ${parts.join(", ")}` : ""}.`;
      } else if (e.type === "QS_STREAK") {
        devTitle = `${num(f, "length")} straight quality starts`;
        body = `${pp.name} has thrown ${num(f, "length")} straight quality starts. Every fifth day, the ${ctx.team.short} know what they're getting.`;
        opens = num(f, "length") >= 5;
      } else if (e.type === "ACE_FORM") {
        devTitle = `${str(d, "era")} ERA through ${num(f, "starts")} starts`;
        body = `${pp.name} carries a ${str(d, "era")} ERA over ${num(f, "starts")} starts and ${str(d, "innings")} innings, counted from complete starting-pitcher records. That's a Cy Young case in the making.`;
        importance = 4;
      } else {
        devTitle = f.perfect ? "Perfect game" : "No-hitter";
        body = `${pp.name} ${f.perfect ? "threw a perfect game" : "no-hit"} the ${opponentName(d)}. Whatever else happens this season, that night belongs in the history books.`;
        importance = 4;
      }
      if (!book.get(key)) {
        if (!opens) return false;
        book.open(e, {
          key,
          type: "ACE",
          title: pick(rng, [`${pp.name}'s Cy Young Case`, `Ace Watch: ${pp.name}`, `${pp.last} Is Dealing`]),
          description: body,
          importance,
          status: "ACTIVE",
          direction: "Dealing",
          possible: ["The run of form continues", "A rough start breaks the spell", "Award-race attention"],
          resolution: "Fades if the form slips for a few weeks; the award vote is the verdict.",
          playerIds: [pitcherId],
          teamIds: [ctx.userTeamId],
          dormantDays: 16,
          fadeDays: 20,
          devTitle,
          devBody: body,
        });
        return true;
      }
      return book.develop(e, key, { kind: importance >= 4 ? "ESCALATED" : "UPDATE", title: devTitle, body, importance: Math.max(book.get(key)!.importance, importance), direction: "Dealing" });
    }
    case "ROUGH_START": {
      if (!p) return false;
      const ace = book.isOpen(`ace:${season}:${p.id}`) ? `ace:${season}:${p.id}` : null;
      const slump = openPlayerArcs(book, p.id, ["PITCHING_SLUMP"])[0];
      const body = `The ${opponentName(d)} got to ${p.name}${d.earnedRuns != null ? ` for ${apNumber(Number(d.earnedRuns))} earned run${Number(d.earnedRuns) === 1 ? "" : "s"}` : ""}${d.outs != null ? ` in ${inningsText(Number(d.outs))}` : ""}.`;
      if (ace) book.develop(e, ace, { kind: "TURN", title: "A rare stumble", body: `${body} One start doesn't erase a run like this, but it's a blemish.` });
      if (slump) book.develop(e, slump.arcKey, { kind: "ESCALATED", title: "Another rough one", body, status: "ESCALATING" });
      return Boolean(ace || slump);
    }
    case "POOR_START_STREAK": {
      if (!p) return false;
      const n = num(f, "length");
      const body = `${p.name} has struggled in ${apNumber(n)} straight starts.`;
      const ace = `ace:${season}:${p.id}`;
      if (book.isOpen(ace)) book.resolve(e, ace, { title: "The form has slipped", body: `The dominant stretch is over. ${body}`, direction: "Slipped" });
      const existing = openPlayerArcs(book, p.id, ["PITCHING_SLUMP"])[0];
      if (existing) {
        book.develop(e, existing.arcKey, { kind: "ESCALATED", title: `${n} rough starts in a row`, body, status: "ESCALATING", importance: 3, description: body });
        return true;
      }
      book.open(e, {
        key: `pitchslump:${season}:${p.id}:${f.startGameId}`,
        type: "PITCHING_SLUMP",
        title: pick(rng, [`What's Wrong With ${p.last}?`, `${p.name} Can't Find It`, `Rotation Worry: ${p.name}`]),
        description: body,
        importance: ctx.players.get(p.id)?.role === "ACE" ? 3 : 2,
        status: "ACTIVE",
        direction: "Struggling",
        possible: ["A bounce-back start", "A skipped turn or a move to the bullpen", "An injured-list stint"],
        resolution: "Ends with a strong start, or fades.",
        playerIds: [p.id],
        teamIds: [ctx.userTeamId],
        dormantDays: 14,
        fadeDays: 14,
        devTitle: `${n} rough starts in a row`,
        devBody: body,
      });
      return true;
    }
    case "SCORELESS_STREAK":
    case "SAVE_STREAK": {
      if (!p) return false;
      for (const a of openPlayerArcs(book, p.id, ["CLOSER"])) {
        book.resolve(e, a.arcKey, { title: "Back in control", body: `${p.name} has steadied: ${e.type === "SAVE_STREAK" ? `${num(f, "length")} straight saves` : `${num(f, "innings")} scoreless innings`}.`, direction: "Steady" });
      }
      const isStarter = ctx.players.get(p.id)?.position === "SP";
      if (isStarter && e.type === "SCORELESS_STREAK") {
        const key = `ace:${season}:${p.id}`;
        const body = `${p.name} has thrown ${num(f, "innings")} straight innings without allowing ${f.earnedOnly ? "an earned run" : "a run"}.`;
        if (!book.get(key)) {
          book.open(e, { key, type: "ACE", title: `${p.name}'s Scoreless Run`, description: body, importance: 3, status: "ACTIVE", direction: "Unhittable", possible: ["The streak keeps growing", "A run finally scores"], resolution: "Fades if the form slips.", playerIds: [p.id], teamIds: [ctx.userTeamId], dormantDays: 16, fadeDays: 20, devTitle: `${num(f, "innings")} scoreless innings`, devBody: body });
        } else {
          book.develop(e, key, { kind: "UPDATE", title: `${num(f, "innings")} scoreless innings`, body });
        }
        return true;
      }
      const key = `pen:${season}:${p.id}`;
      const body = e.type === "SAVE_STREAK" ? `${p.name} has converted ${num(f, "length")} straight save chances.` : `${p.name} has thrown ${num(f, "innings")} straight innings without allowing ${f.earnedOnly ? "an earned run" : "a run"}.`;
      book.open(e, {
        key,
        type: "RELIEF_ACE",
        title: pick(rng, [`Lights Out: ${p.name}`, `${p.last} Owns the Late Innings`]),
        description: body,
        importance: 2,
        status: "ACTIVE",
        direction: "Lockdown",
        possible: ["The streak keeps going", "A blown save ends it", "An All-Star nod"],
        resolution: "Fades if the dominance stops.",
        playerIds: [p.id],
        teamIds: [ctx.userTeamId],
        dormantDays: 14,
        fadeDays: 14,
        devTitle: e.type === "SAVE_STREAK" ? `${num(f, "length")} straight saves` : `${num(f, "innings")} scoreless innings`,
        devBody: body,
      });
      return true;
    }
    case "CLOSER_STRUGGLES": {
      if (!p) return false;
      for (const a of openPlayerArcs(book, p.id, ["RELIEF_ACE"])) {
        book.resolve(e, a.arcKey, { title: "The spell is broken", body: `The lockdown run is over: ${p.name} has blown ${num(f, "count")} of the last few chances.`, direction: "Over" });
      }
      const key = `closer:${season}:${p.id}`;
      const body = `${p.name} has blown ${apNumber(num(f, "count"))} saves in the last ${apNumber(num(f, "windowGames"))} games.`;
      book.open(e, {
        key,
        type: "CLOSER",
        title: pick(rng, [`Is ${p.last} Still the Closer?`, `Ninth-Inning Worries: ${p.name}`]),
        description: body,
        importance: 3,
        status: "ESCALATING",
        direction: "Shaky",
        possible: ["A change at closer", "A confidence-restoring save", "Lower-leverage work for a while"],
        resolution: "Resolves with a run of saves, or a role change.",
        playerIds: [p.id],
        teamIds: [ctx.userTeamId],
        dormantDays: 12,
        fadeDays: 12,
        devTitle: `${num(f, "count")} blown saves in ${num(f, "windowGames")} games`,
        devBody: body,
      });
      return true;
    }
    case "CLUTCH_RUN": {
      if (!p) return false;
      const key = `clutch:${season}:${p.id}`;
      const body = `${p.name} has come up with ${apNumber(num(f, "count"))} big late-game hits in the last ${num(f, "windowGames")} games.`;
      book.open(e, {
        key,
        type: "CLUTCH",
        title: pick(rng, [`${p.last} Keeps Delivering When It Matters`, `Big Moments Belong to ${p.last}`]),
        description: body,
        importance: 2,
        status: "ACTIVE",
        direction: "Clutch",
        possible: ["Another walk-off", "A big September moment"],
        resolution: "Fades if the big moments stop coming.",
        playerIds: [p.id],
        teamIds: [ctx.userTeamId],
        dormantDays: 18,
        fadeDays: 18,
        devTitle: "Clutch again",
        devBody: body,
      });
      return true;
    }
    case "WALK_OFF_WIN": {
      const hero = f.heroId as string | null;
      if (!hero) return false;
      const hp = playerText(ctx, hero, d.hero);
      let touched = false;
      for (const key of [`clutch:${season}:${hero}`, surgeKey(book, hp)]) {
        if (book.isOpen(key)) {
          book.develop(e, key, { kind: "UPDATE", title: "Walk-off", body: `${hp.name} walked it off against the ${opponentName(d)} (${str(d, "score")}).` });
          touched = true;
        }
      }
      return touched;
    }
    case "MILESTONE_APPROACHING": {
      if (!p) return false;
      const stat = f.stat as MilestoneStat;
      const T = num(f, "threshold");
      const body = `${p.name} is ${num(f, "remaining")} away from ${statPhrase(stat, T)} for a career (currently ${num(f, "total").toLocaleString("en-US")}).`;
      book.open(e, {
        key: `chase:${season}:${p.id}:${stat}:${T}`,
        type: "MILESTONE_CHASE",
        title: `${p.last}'s Chase for ${T.toLocaleString("en-US")}`,
        description: body,
        importance: T >= 400 || (stat === "H" && T >= 2500) ? 4 : 3,
        status: "ACTIVE",
        direction: `${num(f, "remaining")} to go`,
        possible: [`${p.last} reaches ${T.toLocaleString("en-US")}`, "The chase stretches on"],
        resolution: "Resolves when the milestone is reached.",
        playerIds: [p.id],
        teamIds: [ctx.userTeamId],
        dormantDays: null,
        fadeDays: null,
        devTitle: `${num(f, "remaining")} to go`,
        devBody: body,
      });
      return true;
    }
    case "MILESTONE_REACHED": {
      if (!p) return false;
      const stat = f.stat as MilestoneStat;
      const T = num(f, "threshold");
      const key = `chase:${season}:${p.id}:${stat}:${T}`;
      const body = f.lowerBound
        ? `${p.name} has now reached at least ${statPhrase(stat, T)} for a career, based on the totals on record.`
        : `${p.name} reached ${statPhrase(stat, T)} for a career against the ${opponentName(d)}.`;
      if (!book.get(key)) {
        book.open(e, {
          key,
          type: "MILESTONE_CHASE",
          title: `${p.last} Reaches ${T.toLocaleString("en-US")}`,
          description: body,
          importance: T >= 400 || (stat === "H" && T >= 2500) ? 4 : 3,
          status: "ACTIVE",
          direction: "Reached",
          possible: [],
          resolution: "Reached.",
          playerIds: [p.id],
          teamIds: [ctx.userTeamId],
          dormantDays: null,
          fadeDays: null,
          devTitle: `${T.toLocaleString("en-US")} ${stat === "RBI" ? "RBI" : ""}`.trim(),
          devBody: body,
        });
      }
      return book.resolve(e, key, { title: "Milestone reached", body, direction: "Reached", arcTitle: `${p.last} Reaches ${T.toLocaleString("en-US")}` });
    }
    case "SEASON_MILESTONE":
    case "CYCLE":
    case "GRAND_SLAM": {
      if (!p) return false;
      const keys = [surgeKey(book, p), `ace:${season}:${p.id}`, `pen:${season}:${p.id}`].filter((k) => book.isOpen(k));
      if (!keys.length) return false;
      const body =
        e.type === "CYCLE"
          ? `${p.name} hit for the cycle against the ${opponentName(d)}.`
          : e.type === "GRAND_SLAM"
            ? `${p.name} hit a grand slam against the ${opponentName(d)}.`
            : `${p.name} has ${f.lowerBound ? "at least " : ""}${statPhrase(f.stat as MilestoneStat, num(f, "total"))} this season.`;
      for (const k of keys) book.develop(e, k, { kind: "UPDATE", title: e.type === "CYCLE" ? "Hit for the cycle" : e.type === "GRAND_SLAM" ? "Grand slam" : `Season mark: ${num(f, "threshold")}`, body });
      return true;
    }
  }
  return false;
}
