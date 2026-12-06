/**
 * The 30 MLB clubs: names, leagues and divisions only. No rosters, records or
 * history are bundled; everything else comes from what the user enters.
 * Names and abbreviations are editable per universe.
 */

export type League = "AL" | "NL";
export type Division = "EAST" | "CENTRAL" | "WEST";

export interface MlbTeam {
  key: string;
  city: string;
  name: string;
  abbr: string;
  league: League;
  division: Division;
  color: string;
}

export const MLB_TEAMS: MlbTeam[] = [
  // American League East
  { key: "BAL", city: "Baltimore", name: "Orioles", abbr: "BAL", league: "AL", division: "EAST", color: "#DF4601" },
  { key: "BOS", city: "Boston", name: "Red Sox", abbr: "BOS", league: "AL", division: "EAST", color: "#BD3039" },
  { key: "NYY", city: "New York", name: "Yankees", abbr: "NYY", league: "AL", division: "EAST", color: "#1E3A6E" },
  { key: "TB", city: "Tampa Bay", name: "Rays", abbr: "TB", league: "AL", division: "EAST", color: "#3E7BC4" },
  { key: "TOR", city: "Toronto", name: "Blue Jays", abbr: "TOR", league: "AL", division: "EAST", color: "#1D5BB8" },
  // American League Central
  { key: "CWS", city: "Chicago", name: "White Sox", abbr: "CWS", league: "AL", division: "CENTRAL", color: "#8A8D8F" },
  { key: "CLE", city: "Cleveland", name: "Guardians", abbr: "CLE", league: "AL", division: "CENTRAL", color: "#C8102E" },
  { key: "DET", city: "Detroit", name: "Tigers", abbr: "DET", league: "AL", division: "CENTRAL", color: "#FA4616" },
  { key: "KC", city: "Kansas City", name: "Royals", abbr: "KC", league: "AL", division: "CENTRAL", color: "#3B6AB3" },
  { key: "MIN", city: "Minnesota", name: "Twins", abbr: "MIN", league: "AL", division: "CENTRAL", color: "#D31145" },
  // American League West
  { key: "HOU", city: "Houston", name: "Astros", abbr: "HOU", league: "AL", division: "WEST", color: "#EB6E1F" },
  { key: "LAA", city: "Los Angeles", name: "Angels", abbr: "LAA", league: "AL", division: "WEST", color: "#BA0021" },
  { key: "ATH", city: "", name: "Athletics", abbr: "ATH", league: "AL", division: "WEST", color: "#2E8B57" },
  { key: "SEA", city: "Seattle", name: "Mariners", abbr: "SEA", league: "AL", division: "WEST", color: "#2A8C8C" },
  { key: "TEX", city: "Texas", name: "Rangers", abbr: "TEX", league: "AL", division: "WEST", color: "#2C5AA0" },
  // National League East
  { key: "ATL", city: "Atlanta", name: "Braves", abbr: "ATL", league: "NL", division: "EAST", color: "#CE1141" },
  { key: "MIA", city: "Miami", name: "Marlins", abbr: "MIA", league: "NL", division: "EAST", color: "#00A3E0" },
  { key: "NYM", city: "New York", name: "Mets", abbr: "NYM", league: "NL", division: "EAST", color: "#FF5910" },
  { key: "PHI", city: "Philadelphia", name: "Phillies", abbr: "PHI", league: "NL", division: "EAST", color: "#E81828" },
  { key: "WSH", city: "Washington", name: "Nationals", abbr: "WSH", league: "NL", division: "EAST", color: "#AB0003" },
  // National League Central
  { key: "CHC", city: "Chicago", name: "Cubs", abbr: "CHC", league: "NL", division: "CENTRAL", color: "#2D57A8" },
  { key: "CIN", city: "Cincinnati", name: "Reds", abbr: "CIN", league: "NL", division: "CENTRAL", color: "#C6011F" },
  { key: "MIL", city: "Milwaukee", name: "Brewers", abbr: "MIL", league: "NL", division: "CENTRAL", color: "#FFC52F" },
  { key: "PIT", city: "Pittsburgh", name: "Pirates", abbr: "PIT", league: "NL", division: "CENTRAL", color: "#FDB827" },
  { key: "STL", city: "St. Louis", name: "Cardinals", abbr: "STL", league: "NL", division: "CENTRAL", color: "#C41E3A" },
  // National League West
  { key: "ARI", city: "Arizona", name: "Diamondbacks", abbr: "ARI", league: "NL", division: "WEST", color: "#A71930" },
  { key: "COL", city: "Colorado", name: "Rockies", abbr: "COL", league: "NL", division: "WEST", color: "#6F5BA7" },
  { key: "LAD", city: "Los Angeles", name: "Dodgers", abbr: "LAD", league: "NL", division: "WEST", color: "#2C6BC5" },
  { key: "SD", city: "San Diego", name: "Padres", abbr: "SD", league: "NL", division: "WEST", color: "#C7A26B" },
  { key: "SF", city: "San Francisco", name: "Giants", abbr: "SF", league: "NL", division: "WEST", color: "#FD5A1E" },
];

export const DIVISION_LABEL: Record<Division, string> = { EAST: "East", CENTRAL: "Central", WEST: "West" };
export const LEAGUE_LABEL: Record<League, string> = { AL: "American League", NL: "National League" };

export function divisionName(league: string, division: string): string {
  return `${league} ${DIVISION_LABEL[division as Division] ?? division}`;
}

export function teamDisplayName(team: { city: string; name: string }): string {
  return team.city ? `${team.city} ${team.name}` : team.name;
}

/**
 * Well-known rivalries, used only to set the starting rivalry heat with the
 * user's club. Values are 0-100 and change as the universe plays out.
 */
const KNOWN_RIVALRIES: Array<[string, string, number]> = [
  ["BOS", "NYY", 90],
  ["LAD", "SF", 85],
  ["CHC", "STL", 78],
  ["NYM", "PHI", 62],
  ["ATL", "NYM", 58],
  ["LAD", "SD", 62],
  ["HOU", "TEX", 58],
  ["ATL", "PHI", 55],
  ["CHC", "MIL", 52],
  ["NYY", "NYM", 50],
  ["CHC", "CWS", 48],
  ["CIN", "STL", 46],
  ["NYY", "TOR", 45],
  ["BAL", "NYY", 42],
  ["BOS", "TB", 40],
  ["HOU", "SEA", 40],
  ["LAD", "LAA", 38],
  ["KC", "STL", 36],
  ["BAL", "WSH", 34],
  ["CLE", "DET", 34],
  ["ATH", "SF", 32],
  ["CWS", "MIN", 30],
  ["PIT", "STL", 28],
];

/** Starting rivalry heat between the user's club and another club. */
export function initialRivalry(userKey: string, other: MlbTeam | { key: string; league: string; division: string }, user: { league: string; division: string }): number {
  for (const [a, b, value] of KNOWN_RIVALRIES) {
    if ((a === userKey && b === other.key) || (b === userKey && a === other.key)) return value;
  }
  if (other.league === user.league && other.division === user.division) return 25;
  if (other.league === user.league) return 8;
  return 3;
}
