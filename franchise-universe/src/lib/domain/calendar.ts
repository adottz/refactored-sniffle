/**
 * Calendar marks the user enters from the game (clinches, elimination): the
 * wording used for the mark itself, its news story and the social reaction.
 * Also the season's phases on the calendar.
 */
import { addDays } from "@/lib/util/dates";

export const CALENDAR_MARK_TEXT: Record<string, { title: string; text: (team: string) => string; headline: (team: string) => string }> = {
  CLINCHED_PLAYOFFS: { title: "Clinched a Playoff Spot", text: (t) => `The ${t} have clinched a playoff spot.`, headline: (t) => `${t} Clinch a Playoff Spot` },
  CLINCHED_DIVISION: { title: "Clinched the Division", text: (t) => `The ${t} have clinched the division.`, headline: (t) => `${t} Clinch the Division` },
  CLINCHED_BYE: { title: "Clinched a First-Round Bye", text: (t) => `The ${t} have clinched a first-round bye.`, headline: (t) => `${t} Clinch a First-Round Bye` },
  ELIMINATED: { title: "Eliminated From Contention", text: (t) => `The ${t} have been eliminated from postseason contention.`, headline: (t) => `${t} Eliminated From Contention` },
};

/** The headline for a mark: the preset one, or the user's own title when they wrote one. */
export function markHeadline(kind: string | null | undefined, team: string, title: string | null | undefined): string | null {
  const preset = kind ? CALENDAR_MARK_TEXT[kind] : undefined;
  if (preset && (!title || title === preset.title)) return preset.headline(team);
  return title?.trim() || null;
}

/** Spring training opens this many days before opening day. */
export const SPRING_TRAINING_DAYS = 42;

/**
 * The phase of the active season on a date. Before spring training it is the
 * offseason (when a season came before this one); after the regular season
 * it is the postseason only once the user logs a postseason game, otherwise
 * the regular season is over but not yet wrapped up.
 */
export function phaseOn(
  season: { startDate: string; regularSeasonEnd: string },
  date: string,
  opts: { hasPreviousSeason: boolean; postseasonGames: number },
): "OFFSEASON" | "PRESEASON" | "REGULAR_SEASON" | "POSTSEASON" {
  if (opts.postseasonGames > 0) return "POSTSEASON";
  if (date >= season.startDate) return "REGULAR_SEASON";
  if (opts.hasPreviousSeason && date < addDays(season.startDate, -SPRING_TRAINING_DAYS)) return "OFFSEASON";
  return "PRESEASON";
}
