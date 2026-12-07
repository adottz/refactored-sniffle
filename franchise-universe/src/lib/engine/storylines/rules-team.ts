/**
 * Team arcs: momentum (win streaks), skids (losing streaks), the season's
 * shape against expectations, the division race, rivalries, the bullpen, the
 * offense, home/road splits and October.
 */
import { DESIGNATIONS } from "@/lib/domain/enums";
import { POSTSEASON_ROUND_ORDER, POSTSEASON_ROUNDS, type PostseasonRound } from "@/lib/domain/enums";
import { teamPossessive } from "@/lib/util/grammar";
import type { ArcBook } from "./book";
import { apNumber, num, opponentName, pick, rngFor, str, straight } from "./text";
import type { ArcEvent } from "./types";

const streakImportance = (n: number) => (n >= 15 ? 5 : n >= 10 ? 4 : n >= 7 ? 3 : n >= 5 ? 2 : 1);

/** The season series against one club, through the event's game (or date). */
function seasonSeries(book: ArcBook, opponentId: string, e: ArcEvent | null, upTo?: string): { wins: number; losses: number } {
  const { results, gameOrder } = book.ctx;
  const bound = e?.gameId != null ? gameOrder.get(e.gameId) : undefined;
  const until = e?.date ?? upTo ?? book.ctx.asOfDate;
  let wins = 0;
  let losses = 0;
  for (const r of results) {
    if (r.opponentId !== opponentId) continue;
    const counts = bound != null ? (gameOrder.get(r.gameId) ?? Number.POSITIVE_INFINITY) <= bound : r.date <= until;
    if (!counts) continue;
    if (r.won) wins++;
    else losses++;
  }
  return { wins, losses };
}

function seriesLine(T: string, O: string, wins: number, losses: number): string {
  if (wins > losses) return `The ${T} lead the season series ${wins}-${losses}.`;
  if (wins < losses) return `The ${O} lead the season series ${losses}-${wins}.`;
  return wins + losses > 0 ? `The season series is even at ${wins}-${losses}.` : "";
}

function rivalryDescription(T: string, O: string, wins: number, losses: number, flashpoints: number): string {
  const series = seriesLine(T, O, wins, losses) || `The ${T} and the ${O} have history.`;
  return `${series} ${flashpoints ? `${apNumber(flashpoints)} flashpoint${flashpoints === 1 ? "" : "s"} this season.` : ""}`.trim();
}

function rivalryDirection(T: string, O: string, wins: number, losses: number): string {
  return wins > losses ? `${T} have the upper hand` : wins < losses ? `${O} have the upper hand` : "Even";
}

/**
 * An arc's description is its current summary: the season series in a
 * rivalry arc is brought up to the last game played (or the season's end),
 * including games after its last development. Developments keep the series
 * as it stood when they were written.
 */
export function refreshRivalries(book: ArcBook, upTo: string): void {
  const T = book.ctx.team.short;
  for (const arc of book.all()) {
    if (arc.type !== "RIVALRY") continue;
    const oppId = arc.teamIds.find((t) => t !== book.ctx.userTeamId);
    const opp = oppId ? book.ctx.teams.get(oppId) : undefined;
    if (!opp) continue;
    const { wins, losses } = seasonSeries(book, opp.id, null, upTo);
    const flashpoints = Number((arc.state as { flashpoints?: number }).flashpoints ?? 0);
    arc.description = rivalryDescription(T, opp.name, wins, losses, flashpoints);
    if (arc.status !== "RESOLVED" && arc.status !== "ARCHIVED") arc.direction = rivalryDirection(T, opp.name, wins, losses);
    arc.state = { ...arc.state, wins, losses };
  }
}

export function applyTeamEvent(book: ArcBook, e: ArcEvent): boolean {
  const ctx = book.ctx;
  const T = ctx.team.short;
  const season = ctx.seasonId;
  const f = e.facts as Record<string, unknown>;
  const d = e.display;
  const rng = rngFor(e, "team");

  switch (e.type) {
    // ---------------------------------------------------------------- momentum
    case "WIN_STREAK": {
      const n = num(f, "length");
      const key = `momentum:${season}:${f.startKey}`;
      // A new winning streak means any open skid is over.
      for (const skid of book.openArcs((a) => a.type === "SKID")) {
        book.resolve(e, skid.arcKey, {
          title: "Skid buried",
          body: `The ${T} have now won ${straight(n)}, and the losing stretch that defined this storyline is firmly in the rearview mirror.`,
          direction: "Over",
        });
      }
      const record = str(d, "record");
      // A second run in the same season gets its own title rather than repeating the first.
      const again = book.all().some((a) => a.type === "MOMENTUM" && a.arcKey !== key);
      const title =
        n >= 15
          ? `${apNumber(n)} and Counting: The ${teamPossessive(T)} Historic Run`
          : n >= 10
            ? again ? `Another Double-Digit Run for the ${T}` : `The ${T} Can't Stop Winning`
            : n >= 7
              ? `Red-Hot ${T} Run Streak to ${n}`
              : n >= 5
                ? again ? `The ${T} Are Rolling Again` : `The ${T} Are Rolling`
                : again ? `The ${T} Are Back on a Roll` : `The ${T} Find a Groove`;
      const direction = n >= 10 ? "Historic run" : n >= 7 ? "Red-hot" : n >= 5 ? "Building momentum" : "Early momentum";
      const status = n >= 7 ? "ESCALATING" : n >= 5 ? "ACTIVE" : "DEVELOPING";
      const recordNote = f.franchiseRecord ? ` That's a new franchise record, topping the old mark of ${f.previousRecord}.` : "";
      const possible = [
        `The streak reaches ${n >= 10 ? n + 5 : n >= 7 ? 10 : n >= 5 ? 7 : 5}`,
        "A loss ends the run",
        n >= 7 ? "The streak changes the shape of the standings" : "A statement series against a contender",
      ];
      const body = pick(rng, [
        `A ${str(d, "score")} win over the ${opponentName(d)} made it ${straight(n)} for the ${T}, now ${record}.${recordNote}`,
        `The ${T} beat the ${opponentName(d)} ${str(d, "score")} for win number ${n} in a row, moving to ${record}.${recordNote}`,
        `${apNumber(n).replace(/^./, (c) => c.toUpperCase())} straight. The latest: ${str(d, "score")} over the ${opponentName(d)}. Record: ${record}.${recordNote}`,
      ]);
      if (!book.get(key)) {
        book.open(e, {
          key,
          type: "MOMENTUM",
          title,
          description: `The ${T} have won ${straight(n)} and sit at ${record}.`,
          importance: streakImportance(n) + (f.franchiseRecord ? 1 : 0),
          status,
          direction,
          possible,
          resolution: "Ends with the next loss.",
          state: { length: n, startKey: f.startKey },
          teamIds: [ctx.userTeamId],
          dormantDays: null,
          fadeDays: null,
          devTitle: `${n} straight`,
          devBody: body,
        });
      } else {
        book.develop(e, key, {
          kind: n >= 7 ? "ESCALATED" : "UPDATE",
          title: `${n} straight`,
          body,
          status,
          importance: streakImportance(n) + (f.franchiseRecord ? 1 : 0),
          direction,
          arcTitle: title,
          description: `The ${T} have won ${straight(n)} and sit at ${record}.`,
          possible,
          state: { length: n },
        });
      }
      return true;
    }
    case "WIN_STREAK_ENDED": {
      const key = `momentum:${season}:${f.startKey}`;
      const n = num(f, "length");
      return book.resolve(e, key, {
        title: `Streak ends at ${n}`,
        body: pick(rng, [
          `The run is over. A ${str(d, "score")} loss to the ${opponentName(d)} snapped the ${teamPossessive(T)} ${n}-game winning streak. They're ${str(d, "record")}.`,
          `All streaks end, and this one stopped at ${n}: the ${opponentName(d)} won ${str(d, "score")}. The ${T} are ${str(d, "record")}.`,
        ]),
        direction: "Over",
        description: `The ${T} won ${straight(n)} before a loss to the ${opponentName(d)} ended it.`,
      });
    }
    case "LOSING_STREAK": {
      const n = num(f, "length");
      const key = `skid:${season}:${f.startKey}`;
      for (const m of book.openArcs((a) => a.type === "MOMENTUM")) {
        book.resolve(e, m.arcKey, { title: "Momentum gone", body: `Whatever momentum there was has evaporated: the ${T} have now lost ${straight(n)}.`, direction: "Over" });
      }
      const record = str(d, "record");
      const title =
        n >= 10 ? `Free Fall: The ${T} Have Lost ${n} Straight` : n >= 7 ? `Crisis Mode for the ${T}` : n >= 5 ? `The ${T} Can't Buy a Win` : `The ${T} Hit a Rough Patch`;
      const direction = n >= 10 ? "Free fall" : n >= 7 ? "Crisis" : n >= 5 ? "Sliding" : "Wobbling";
      const status = n >= 7 ? "ESCALATING" : n >= 5 ? "ACTIVE" : "DEVELOPING";
      const body = pick(rng, [
        `A ${str(d, "score")} loss to the ${opponentName(d)} made it ${straight(n)} defeats. The ${T} are ${record}.`,
        `Loss number ${n} in a row came against the ${opponentName(d)}, ${str(d, "score")}. Record: ${record}.`,
        `The ${opponentName(d)} won ${str(d, "score")}, and the ${teamPossessive(T)} skid is now ${n} games deep at ${record}.`,
      ]);
      const possible = ["A win stops the bleeding", n >= 5 ? "Lineup or roster changes" : "The skid reaches five", n >= 7 ? "Questions about the manager's job" : "A players-only meeting"];
      if (!book.get(key)) {
        book.open(e, {
          key,
          type: "SKID",
          title,
          description: `The ${T} have lost ${straight(n)} and sit at ${record}.`,
          importance: streakImportance(n) + (f.franchiseRecord ? 1 : 0),
          status,
          direction,
          possible,
          resolution: "Ends with the next win.",
          state: { length: n, startKey: f.startKey },
          teamIds: [ctx.userTeamId],
          dormantDays: null,
          fadeDays: null,
          devTitle: `${n} straight losses`,
          devBody: body,
        });
      } else {
        book.develop(e, key, {
          kind: n >= 7 ? "ESCALATED" : "UPDATE",
          title: `${n} straight losses`,
          body,
          status,
          importance: streakImportance(n) + (f.franchiseRecord ? 1 : 0),
          direction,
          arcTitle: title,
          description: `The ${T} have lost ${straight(n)} and sit at ${record}.`,
          possible,
          state: { length: n },
        });
      }
      return true;
    }
    case "LOSING_STREAK_ENDED": {
      const key = `skid:${season}:${f.startKey}`;
      const n = num(f, "length");
      return book.resolve(e, key, {
        title: `Skid snapped at ${n}`,
        body: pick(rng, [
          `Finally. A ${str(d, "score")} win over the ${opponentName(d)} ended the ${teamPossessive(T)} ${n}-game losing streak. They're ${str(d, "record")}.`,
          `The ${T} stopped the slide at ${n} with a ${str(d, "score")} win against the ${opponentName(d)}, improving to ${str(d, "record")}.`,
        ]),
        direction: "Over",
        description: `The ${T} lost ${straight(n)} before beating the ${opponentName(d)} to end it.`,
      });
    }

    // ---------------------------------------------------- the season's shape
    case "HOT_START":
    case "COLD_START":
    case "UNDERPERFORMING":
    case "OVERPERFORMING":
    case "BACK_TO_500":
    case "ABOVE_500":
    case "COLLAPSE":
    case "SURGE":
    case "GAMES_OVER_500":
    case "GAMES_UNDER_500":
    case "WIN_MILESTONE":
    case "LOSS_MILESTONE":
      return applySeasonShape(book, e);

    // ------------------------------------------------------------- the race
    case "DIVISION_LEAD_TAKEN":
    case "DIVISION_LEAD_LOST":
    case "DIVISION_CLINCHED":
    case "DIVISION_ELIMINATED":
    case "SERIES_WIN_VS_CONTENDER":
    case "SWEPT_BY_CONTENDER":
      return applyRace(book, e);

    // ------------------------------------------------------------ rivalries
    case "RIVALRY_SERIES":
    case "SWEEP":
    case "SWEPT":
    case "GAME_MOMENT": {
      const oppId = (f.opponentId as string) ?? e.teamIds.find((t) => t !== ctx.userTeamId);
      const opp = oppId ? ctx.teams.get(oppId) : undefined;
      if (!opp) return false;
      const isRivalMoment = e.type === "GAME_MOMENT" && (f.moment === "BENCHES_CLEARED" || f.moment === "RIVALRY_HEAT");
      const isRival = opp.rivalryIntensity >= 45 || e.type === "RIVALRY_SERIES";
      if (!isRivalMoment && !(isRival && (e.type === "SWEEP" || e.type === "SWEPT" || e.type === "RIVALRY_SERIES"))) return false;
      const key = `rivalry:${season}:${opp.id}`;
      const O = opp.name;
      const state = (book.get(key)?.state ?? {}) as { flashpoints?: number };
      // Every game against the club counts, not only the ones in a series event.
      const { wins, losses } = seasonSeries(book, opp.id, e);
      const flashpoints = (state.flashpoints ?? 0) + (isRivalMoment ? 1 : 0);
      const ahead = seriesLine(T, O, wins, losses);
      let title: string;
      let body: string;
      if (isRivalMoment) {
        title = f.moment === "BENCHES_CLEARED" ? "Benches clear" : "Tempers flare";
        body =
          f.moment === "BENCHES_CLEARED"
            ? `The benches emptied during the ${str(d, "score")} ${d.win ? "win" : "loss"} against the ${O}. Bad blood between these clubs now has a moment to point to. ${ahead}`.trim()
            : `It got heated in the ${str(d, "score")} ${d.win ? "win" : "loss"} against the ${O}, the kind of game that keeps a rivalry simmering. ${ahead}`.trim();
      } else if (e.type === "SWEEP") {
        title = `Sweep of the ${O}`;
        body = `The ${T} swept a ${apNumber(num(f, "wins"))}-game set from the ${O}, about as loud a statement as a rivalry series allows. ${ahead}`;
      } else if (e.type === "SWEPT") {
        title = `Swept by the ${O}`;
        body = `The ${O} swept the ${T}, ${apNumber(num(f, "losses"))} games to none, and they'll hear about it until the next meeting. ${ahead}`;
      } else {
        title = f.result === "WON" ? `Series win over the ${O}` : f.result === "LOST" ? `Series loss to the ${O}` : `Split with the ${O}`;
        // The winner's games come first: "The Yankees took the series, 2-1."
        const score = f.result === "LOST" ? `${num(f, "losses")}-${num(f, "wins")}` : `${num(f, "wins")}-${num(f, "losses")}`;
        body = `${f.result === "WON" ? `The ${T} took the series` : f.result === "LOST" ? `The ${O} took the series` : "The teams split the series"}, ${score}. ${ahead}`;
      }
      const opened = book.open(e, {
        key,
        type: "RIVALRY",
        title: `${T} vs. ${O}`,
        description: rivalryDescription(T, O, wins, losses, flashpoints),
        importance: isRivalMoment ? 3 : 2,
        status: isRivalMoment ? "ESCALATING" : "ACTIVE",
        direction: rivalryDirection(T, O, wins, losses),
        possible: ["The next series between the clubs", "Another flashpoint on the field", "A September meeting with the standings at stake"],
        resolution: "Runs through the end of the season series.",
        state: { wins, losses, flashpoints },
        teamIds: [ctx.userTeamId, opp.id],
        dormantDays: 21,
        fadeDays: null,
        devTitle: title,
        devBody: body,
      });
      return Boolean(opened);
    }

    // --------------------------------------------------------- bullpen, bats
    case "BULLPEN_TROUBLE": {
      const key = `bullpen:${season}`;
      const blown = num(f, "blown");
      const games = num(f, "games");
      const names = ((d.pitchers as Array<{ lastName: string }>) ?? []).map((p) => p.lastName);
      const who = names.length ? ` ${names.join(" and ")} ${names.length === 1 ? "has" : "have"} been in the middle of it.` : "";
      book.open(e, {
        key,
        type: "BULLPEN",
        title: `Late-Inning Trouble for the ${T}`,
        description: `The bullpen has let ${blown} of the last ${games} games slip late.${who}`,
        importance: 3,
        status: "ACTIVE",
        direction: "Leaking late",
        possible: ["A change at closer", "A bullpen trade target", "A stretch of shutdown relief"],
        resolution: "Resolves when the late innings settle down.",
        teamIds: [ctx.userTeamId],
        playerIds: e.playerIds,
        dormantDays: 12,
        fadeDays: 12,
        devTitle: `${blown} late letdowns in ${games} games`,
        devBody: `The ${T} have blown ${blown} late leads or saves over their last ${games} games.${who} The question isn't whether the bullpen is a problem anymore; it's what gets done about it.`,
      });
      return true;
    }
    case "BLOWN_SAVE": {
      const key = `bullpen:${season}`;
      if (!book.isOpen(key)) return false;
      const who = (d.pitcher as { name?: string } | null)?.name;
      return book.develop(e, key, {
        kind: "ESCALATED",
        title: "Another one slips away",
        body: `${who ? `${who} was charged with` : "The bullpen suffered"} another blown save, this time against the ${opponentName(d)} (${str(d, "score")} ${d.win ? "win" : "loss"}).`,
        importance: 3,
        addPlayerIds: e.playerIds,
      });
    }
    case "OFFENSE_SLUMP": {
      const key = `offense:${season}:${e.gameId}`;
      book.open(e, {
        key,
        type: "OFFENSE",
        title: `The ${teamPossessive(T)} Bats Go Quiet`,
        description: `The offense has scored ${num(f, "runs")} runs over its last ${num(f, "games")} games.`,
        importance: 2,
        status: "ACTIVE",
        direction: "Cold",
        possible: ["A lineup shake-up", "A breakout game to snap out of it", "A bat added at the deadline"],
        resolution: "Resolves when the offense gets going again.",
        teamIds: [ctx.userTeamId],
        dormantDays: 10,
        fadeDays: 10,
        devTitle: `${num(f, "runs")} runs in ${num(f, "games")} games`,
        devBody: pick(rng, [
          `Runs have been scarce: ${num(f, "runs")} over the last ${num(f, "games")} games. The ${T} are ${f.wins}-${f.losses}.`,
          `The ${T} have managed just ${num(f, "runs")} runs in their last ${num(f, "games")} games, and it's showing in the standings (${f.wins}-${f.losses}).`,
        ]),
      });
      return true;
    }
    case "OFFENSE_SURGE": {
      const open = book.openArcs((a) => a.type === "OFFENSE");
      for (const a of open) {
        book.resolve(e, a.arcKey, {
          title: "The bats wake up",
          body: `So much for the slump: the ${T} have scored ${num(f, "runs")} runs over their last ${num(f, "games")} games.`,
          direction: "Thawed",
        });
      }
      return open.length > 0;
    }
    case "HOME_DOMINANCE":
    case "HOME_STRUGGLES":
    case "ROAD_WARRIORS":
    case "ROAD_STRUGGLES": {
      const key = `split:${season}:${e.type}`;
      const home = e.type.startsWith("HOME");
      const good = e.type === "HOME_DOMINANCE" || e.type === "ROAD_WARRIORS";
      const split = str(d, "split");
      const title = good ? (home ? `A Fortress at Home` : `The ${T} Travel Well`) : home ? `No Place Like Home? Not for the ${T}` : `Road Woes for the ${T}`;
      book.open(e, {
        key,
        type: "SPLITS",
        title,
        description: `${home ? "Home" : "Road"} record: ${split}.`,
        importance: 2,
        status: "ACTIVE",
        direction: good ? "Strength" : "Weakness",
        possible: good ? ["A long stretch the other way tests it"] : ["A long stretch that has to be survived", "A turnaround"],
        resolution: "Resolves when the split evens out.",
        teamIds: [ctx.userTeamId],
        dormantDays: 25,
        fadeDays: 20,
        devTitle: `${home ? "Home" : "Road"}: ${split}`,
        devBody: good
          ? `The ${T} are ${split} ${home ? "at home" : "on the road"}, one of the steadier things about this team.`
          : `The ${T} are ${split} ${home ? "at home" : "on the road"}, and it's becoming a pattern rather than a blip.`,
      });
      return true;
    }

    // -------------------------------------------------------------- October
    case "POSTSEASON_APPEARANCE": {
      book.open(e, {
        key: `october:${season}`,
        type: "POSTSEASON_RUN",
        title: `October: The ${teamPossessive(T)} Postseason Run`,
        description: `The ${T} are in the postseason after a ${str(d, "record")} regular season.`,
        importance: 4,
        status: "ACTIVE",
        direction: "Alive",
        possible: ["A series win", "An early exit", "A championship"],
        resolution: "Ends with elimination or a title.",
        teamIds: [ctx.userTeamId],
        dormantDays: null,
        fadeDays: null,
        devTitle: "October baseball",
        devBody: `The ${T} are playing October baseball. Everything that happened over the regular season (${str(d, "record")}) is now prologue.`,
      });
      return true;
    }
    case "POSTSEASON_WIN":
    case "POSTSEASON_LOSS": {
      const key = `october:${season}`;
      const win = e.type === "POSTSEASON_WIN";
      const round = str(d, "roundLabel");
      const elim = Boolean(f.facingElimination);
      const body = win
        ? `${elim ? "Facing elimination, the " : "The "}${T} beat the ${opponentName(d)} ${str(d, "score")} in Game ${num(f, "gameNumber")} of the ${round}. Series: ${str(d, "seriesRecord")}.`
        : `The ${opponentName(d)} took Game ${num(f, "gameNumber")} of the ${round}, ${str(d, "score")}. Series: ${str(d, "seriesRecord")}.`;
      const lossesAfter = num(f, "lossesAfter");
      const length = num(d as Record<string, unknown>, "length") || 7;
      const facingNow = !win && lossesAfter === Math.floor(length / 2);
      return book.develop(e, key, {
        kind: facingNow ? "ESCALATED" : "UPDATE",
        title: `${round} Game ${num(f, "gameNumber")}: ${win ? "W" : "L"} ${str(d, "score")}`,
        body: facingNow ? `${body} One more loss and the season is over.` : body,
        status: facingNow ? "ESCALATING" : "ACTIVE",
        direction: facingNow ? "On the brink" : win ? "Rolling" : "Fighting",
      });
    }
    case "POSTSEASON_SERIES_WON": {
      const round = f.round as PostseasonRound;
      const next = POSTSEASON_ROUND_ORDER[POSTSEASON_ROUND_ORDER.indexOf(round) + 1];
      const comeback = num(f, "cameBackFrom") >= 2 ? ` They came back from ${num(f, "cameBackFrom")} games down to do it.` : "";
      return book.develop(e, `october:${season}`, {
        kind: "TURN",
        title: `${str(d, "roundLabel")} won`,
        body: `The ${T} beat the ${opponentName(d)} ${str(d, "seriesRecord")} to win the ${str(d, "roundLabel")}.${comeback}${next ? ` Next: the ${POSTSEASON_ROUNDS[next]}.` : ""}`,
        importance: round === "LCS" ? 5 : 4,
        status: "ACTIVE",
        direction: next ? `On to the ${POSTSEASON_ROUNDS[next]}` : "Advancing",
      });
    }
    case "CHAMPIONSHIP": {
      const key = `october:${season}`;
      const body = `The ${T} are champions. They beat the ${opponentName(d)} ${str(d, "seriesRecord")} in the World Series to finish a season that began with a ${str(d, "record")} regular season.`;
      if (!book.isOpen(key)) return false;
      return book.resolve(e, key, { title: "Champions", body, importance: 5, direction: "Champions", arcTitle: `Champions: The ${teamPossessive(T)} Title Run`, description: `The ${T} won the World Series.` });
    }
    case "ELIMINATED": {
      const big = Boolean(f.bigRegularSeason);
      return book.resolve(e, `october:${season}`, {
        title: `Out in the ${str(d, "roundLabel")}`,
        body: `The ${opponentName(d)} ended the ${teamPossessive(T)} season, ${str(d, "seriesRecord")} in the ${str(d, "roundLabel")}.${big ? ` After a ${str(d, "record")} regular season, this one will sting for a long time.` : ""}`,
        direction: "Eliminated",
        importance: big ? 5 : 4,
        description: `The ${teamPossessive(T)} postseason ended in the ${str(d, "roundLabel")}.`,
      });
    }
  }
  return false;
}

function applySeasonShape(book: ArcBook, e: ArcEvent): boolean {
  const ctx = book.ctx;
  const T = ctx.team.short;
  const key = `expectations:${ctx.seasonId}`;
  const f = e.facts as Record<string, unknown>;
  const d = e.display;
  const rng = rngFor(e, "shape");
  const record = str(d, "record") || `${f.wins}-${f.losses}`;
  const designation = DESIGNATIONS[ctx.designation] ?? "team";
  const contender = ctx.designation === "CONTENDER" || ctx.designation === "WIN_NOW";
  const prev = book.get(key);
  const prevMode = (prev?.state as { mode?: string } | undefined)?.mode;

  type Shape = { mode: string; title: string; direction: string; kind: "OPENED" | "UPDATE" | "ESCALATED" | "TURN"; devTitle: string; body: string; importance: number; status: "DEVELOPING" | "ACTIVE" | "ESCALATING" };
  let s: Shape | null = null;

  switch (e.type) {
    case "HOT_START":
      s = {
        mode: "OVER",
        title: contender ? `The ${T} Look the Part` : `The ${T} Are Ahead of Schedule`,
        direction: "Fast start",
        kind: "UPDATE",
        devTitle: `Hot start: ${record}`,
        body: contender
          ? `A ${record} start (${str(d, "pct")}) is exactly what a ${designation.toLowerCase()} is supposed to do. Now the bar is set.`
          : `Nobody had the ${T} at ${record} this early. A ${designation.toLowerCase()} isn't supposed to look like this, and that's the fun of it.`,
        importance: 2,
        status: "ACTIVE",
      };
      break;
    case "COLD_START":
      s = {
        mode: "UNDER",
        title: contender ? `A Slow Start Puts the ${T} on Notice` : `Growing Pains for the ${T}`,
        direction: "Slow start",
        kind: "UPDATE",
        devTitle: `Slow start: ${record}`,
        body: contender
          ? `${record} (${str(d, "pct")}) is not how a ${designation.toLowerCase()} is supposed to open a season. It's early, but early is when the questions start.`
          : `A ${record} start is rough, though nobody expected a ${designation.toLowerCase()} to run away with anything.`,
        importance: contender ? 3 : 2,
        status: "ACTIVE",
      };
      break;
    case "UNDERPERFORMING":
      s = {
        mode: "UNDER",
        title: contender ? `Pressure Mounts on the ${T}` : `The ${T} Are Falling Short`,
        direction: "Underachieving",
        kind: prevMode === "OVER" ? "TURN" : prevMode === "UNDER" ? "ESCALATED" : "UPDATE",
        devTitle: `Below expectations at ${record}`,
        body: pick(rng, [
          `At ${record} (${str(d, "pct")}), the ${T} are well below the pace expected of a ${designation.toLowerCase()} (around ${str(d, "expectedPct")}). ${contender ? `That puts ${ctx.managerName} and the front office in the spotlight.` : "Patience has limits, even in a down year."}`,
          `The numbers don't lie: ${record}, a ${str(d, "pct")} clip, against the ${str(d, "expectedPct")} or so a ${designation.toLowerCase()} should manage. ${contender ? "The grace period is over." : "The development story needs some wins attached to it."}`,
        ]),
        importance: contender ? 4 : 3,
        status: contender ? "ESCALATING" : "ACTIVE",
      };
      break;
    case "OVERPERFORMING":
      s = {
        mode: "OVER",
        title: contender ? `The ${T} Are Exceeding Even High Hopes` : `The Surprise ${T}`,
        direction: contender ? "Exceeding expectations" : "Surprise contender",
        kind: prevMode === "UNDER" ? "TURN" : "UPDATE",
        devTitle: `Ahead of schedule at ${record}`,
        body: contender
          ? `${record} (${str(d, "pct")}) is better than even the optimists projected for this ${designation.toLowerCase()}.`
          : `${record} (${str(d, "pct")}) and counting. A ${designation.toLowerCase()} playing like this changes what the front office does next.`,
        importance: 3,
        status: "ACTIVE",
      };
      break;
    case "BACK_TO_500":
      s = {
        mode: "TURNAROUND",
        title: `The ${T} Climb Back`,
        direction: "Turnaround",
        kind: "TURN",
        devTitle: `Back to .500 (${record})`,
        body: pick(rng, [
          `From ${num(f, "deepest")} games under to even at ${record}. The hole the ${T} dug is filled in.`,
          `The ${T} were ${num(f, "deepest")} games below .500. Now they're ${record}. The story of this season just changed.`,
        ]),
        importance: 3,
        status: "ACTIVE",
      };
      break;
    case "ABOVE_500":
      s = {
        mode: prevMode === "TURNAROUND" || prevMode === "UNDER" ? "ON_TRACK" : "OVER",
        title: prevMode === "TURNAROUND" || prevMode === "UNDER" ? `The Turnaround Is Real` : `The ${T} Above Water`,
        direction: "Winning record",
        kind: prevMode === "UNDER" ? "TURN" : "UPDATE",
        devTitle: `Above .500 at ${record}`,
        // Detected only after the club had been at least three games under .500.
        body: `At ${record}, the ${T} have a winning record again after a stretch below .500.`,
        importance: 3,
        status: "ACTIVE",
      };
      break;
    case "COLLAPSE":
      s = {
        mode: "COLLAPSE",
        title: `The ${T} Are Coming Apart`,
        direction: "Collapse",
        kind: "ESCALATED",
        devTitle: `Collapse: ${num(f, "last15Wins")} wins in 15`,
        body: `This team was playing ${str(d, "peak")} ball at its best. Now it has won ${num(f, "last15Wins")} of its last 15 and sits at ${record}. Strong starts are supposed to buy cushion; this one is being spent fast.`,
        importance: 4,
        status: "ESCALATING",
      };
      break;
    case "SURGE":
      s = {
        mode: prevMode === "UNDER" || prevMode === "COLLAPSE" ? "TURNAROUND" : "OVER",
        title: `The ${T} Are Surging`,
        direction: "Surging",
        kind: prevMode === "UNDER" || prevMode === "COLLAPSE" ? "TURN" : "UPDATE",
        devTitle: `${num(f, "last15Wins")} wins in 15`,
        body: `${num(f, "last15Wins")} wins in the last 15 games. The ${T} are ${record} and playing their best baseball of the season.`,
        importance: 3,
        status: "ACTIVE",
      };
      break;
    case "GAMES_OVER_500":
      s = {
        mode: "OVER",
        title: prev?.title ?? `The ${T} Are Rolling Up Wins`,
        direction: "Winning",
        kind: "UPDATE",
        devTitle: `${num(f, "over")} games over .500`,
        body: `At ${record}, the ${T} are ${num(f, "over")} games over .500 for the first time this season.`,
        importance: num(f, "over") >= 20 ? 4 : 3,
        status: "ACTIVE",
      };
      break;
    case "GAMES_UNDER_500":
      s = {
        mode: "UNDER",
        title: prev?.title ?? `The ${T} Keep Sinking`,
        direction: "Sinking",
        kind: num(f, "under") >= 15 ? "ESCALATED" : "UPDATE",
        devTitle: `${num(f, "under")} games under .500`,
        body: `At ${record}, the ${T} have hit ${num(f, "under")} games under .500.${contender ? " For a team built to contend, that's a number that gets people's attention upstairs." : ""}`,
        importance: contender ? 4 : 3,
        status: contender ? "ESCALATING" : "ACTIVE",
      };
      break;
    case "WIN_MILESTONE":
      s = {
        mode: prevMode ?? "OVER",
        title: prev?.title ?? `The ${teamPossessive(T)} Season`,
        direction: prev?.direction ?? "Winning",
        kind: "UPDATE",
        devTitle: `Win No. ${num(f, "wins")}`,
        body: `Win No. ${num(f, "wins")} came against the ${opponentName(d)} (${str(d, "score")}). The ${T} are ${record}.`,
        importance: num(f, "wins") >= 100 ? 5 : num(f, "wins") >= 90 ? 4 : 3,
        status: "ACTIVE",
      };
      break;
    case "LOSS_MILESTONE":
      s = {
        mode: "UNDER",
        title: prev?.title ?? `A Long Season for the ${T}`,
        direction: "Lost season",
        kind: "ESCALATED",
        devTitle: `Loss No. ${num(f, "losses")}`,
        body: `Loss No. ${num(f, "losses")}: the ${opponentName(d)} won ${str(d, "score")}. The ${T} are ${record}.`,
        importance: num(f, "losses") >= 100 ? 5 : 3,
        status: "ESCALATING",
      };
      break;
  }
  if (!s) return false;
  const possible =
    s.mode === "UNDER" || s.mode === "COLLAPSE"
      ? ["A turnaround back to .500", "Roster changes or a shake-up", "The owner weighs in", "The deadline turns into a sell-off"]
      : s.mode === "TURNAROUND" || s.mode === "ON_TRACK"
        ? ["The climb continues into the race", "A relapse below .500", "The front office adds at the deadline"]
        : ["The pace holds into the summer", "A slump tests the hot start", "Buying at the deadline"];
  if (!prev) {
    book.open(e, {
      key,
      type: "SEASON_EXPECTATIONS",
      title: s.title,
      description: s.body,
      importance: s.importance,
      status: s.status,
      direction: s.direction,
      possible,
      resolution: "Runs all season; the final record is the verdict.",
      state: { mode: s.mode },
      teamIds: [ctx.userTeamId],
      dormantDays: null,
      fadeDays: null,
      devTitle: s.devTitle,
      devBody: s.body,
    });
    return true;
  }
  return book.develop(e, key, {
    kind: s.kind,
    title: s.devTitle,
    body: s.body,
    status: s.status,
    importance: s.importance,
    direction: s.direction,
    arcTitle: s.title,
    description: s.body,
    possible,
    state: { mode: s.mode },
  });
}

function applyRace(book: ArcBook, e: ArcEvent): boolean {
  const ctx = book.ctx;
  const T = ctx.team.short;
  const key = `race:${ctx.seasonId}`;
  const f = e.facts as Record<string, unknown>;
  const d = e.display;
  const simNote = f.source === "SIMULATED" || f.standingsSource === "SIMULATED" ? " (Other clubs' records come from the simulated background league.)" : "";
  const other = (d.other as { short?: string } | undefined)?.short ?? "the field";
  const record = str(d, "record");
  switch (e.type) {
    case "DIVISION_LEAD_TAKEN": {
      const ahead = num(d as Record<string, unknown>, "gamesAhead");
      const body = `At ${record}, the ${T} moved into first place in the division${ahead > 0 ? `, ${ahead} game${ahead === 1 ? "" : "s"} ahead of the ${other}` : `, tied with the ${other}`}.${simNote}`;
      if (!book.get(key)) {
        book.open(e, {
          key,
          type: "PENNANT_RACE",
          title: `The ${T} in the Division Race`,
          description: body,
          importance: 3,
          status: "ACTIVE",
          direction: "In first",
          possible: ["The lead grows", "The lead changes hands", "A clinching celebration"],
          resolution: "Ends with a clinch, an elimination, or the season's end.",
          teamIds: [ctx.userTeamId],
          dormantDays: null,
          fadeDays: null,
          devTitle: "Into first place",
          devBody: body,
        });
        return true;
      }
      return book.develop(e, key, { kind: "TURN", title: "Back in first", body, direction: "In first", importance: 4, status: "ESCALATING" });
    }
    case "DIVISION_LEAD_LOST": {
      const behind = -num(d as Record<string, unknown>, "gamesAhead");
      const body = `The ${other} have taken over first place; the ${T} (${record}) are ${behind > 0 ? `${behind} game${behind === 1 ? "" : "s"} back` : "now in a tie for the lead"}.${simNote}`;
      if (!book.get(key)) {
        book.open(e, {
          key,
          type: "PENNANT_RACE",
          title: `The ${T} in the Division Race`,
          description: body,
          importance: 3,
          status: "ACTIVE",
          direction: "Chasing",
          possible: [`The ${T} retake the lead`, "The gap widens", "A head-to-head showdown"],
          resolution: "Ends with a clinch, an elimination, or the season's end.",
          teamIds: [ctx.userTeamId],
          dormantDays: null,
          fadeDays: null,
          devTitle: "Out of first",
          devBody: body,
        });
        return true;
      }
      return book.develop(e, key, { kind: "TURN", title: "Out of first", body, direction: "Chasing", importance: 4, status: "ESCALATING" });
    }
    case "DIVISION_CLINCHED": {
      const body = `It's official: at ${record}, nobody in the division can catch the ${T}. Division champions.${simNote}`;
      if (!book.get(key)) {
        book.open(e, { key, type: "PENNANT_RACE", title: `Division Champion ${T}`, description: body, importance: 4, status: "ACTIVE", direction: "Clinched", possible: [], resolution: "Clinched.", teamIds: [ctx.userTeamId], dormantDays: null, fadeDays: null, devTitle: "Division clinched", devBody: body });
      }
      return book.resolve(e, key, { title: "Division clinched", body, direction: "Clinched", importance: 4, arcTitle: `Division Champion ${T}` });
    }
    case "DIVISION_ELIMINATED": {
      const body = `The math caught up: at ${record}, the ${T} can no longer win the division.${simNote}`;
      if (!book.get(key)) return false;
      return book.resolve(e, key, { title: "Eliminated from the division race", body, direction: "Eliminated" });
    }
    case "SERIES_WIN_VS_CONTENDER":
    case "SWEPT_BY_CONTENDER": {
      if (!book.isOpen(key)) return false;
      const won = e.type === "SERIES_WIN_VS_CONTENDER";
      return book.develop(e, key, {
        kind: "UPDATE",
        title: won ? `Series win over the ${opponentName(d)}` : `Swept by the ${opponentName(d)}`,
        body: won
          ? `Taking ${f.wins} of ${num(f, "wins") + num(f, "losses")} from the ${opponentName(d)} (${str(d, "oppRecord")} entering the series) is the kind of result that matters in a race.${simNote}`
          : `The ${opponentName(d)} (${str(d, "oppRecord")} entering the series) swept the ${T}. A measuring-stick series, and the ${T} came up short.${simNote}`,
      });
    }
  }
  return false;
}
