/**
 * The universe's fictional media: outlets and the journalists who work for
 * them, each with a persistent personality, stance toward your club and a
 * voice the deterministic writer draws on. Outlet names are invented and are
 * not meant to resemble any real publication or broadcaster.
 */
import { createRng } from "@/lib/util/rng";
import { personName } from "../names";

export type OutletFocus = "NEWS" | "STATS" | "HOT_TAKES" | "RUMORS" | "INTERVIEWS" | "FAN";
export type JournalistRole = "BEAT_WRITER" | "COLUMNIST" | "ANALYST" | "INSIDER" | "NATIONAL_REPORTER" | "BROADCASTER" | "BLOGGER";
export type JournalistPersonality = "SKEPTIC" | "OPTIMIST" | "CONTRARIAN" | "STAT_HEAD" | "OLD_SCHOOL" | "INSIDER" | "STORYTELLER" | "PROVOCATEUR";

export const JOURNALIST_PERSONALITIES: Record<JournalistPersonality, string> = {
  SKEPTIC: "Skeptic: believes it when the standings say so",
  OPTIMIST: "Optimist: always finds the silver lining",
  CONTRARIAN: "Contrarian: takes the other side on purpose",
  STAT_HEAD: "Stat head: trusts the numbers over the narrative",
  OLD_SCHOOL: "Old school: grit, fundamentals, accountability",
  INSIDER: "Insider: sources first, opinions second",
  STORYTELLER: "Storyteller: chases the human side",
  PROVOCATEUR: "Provocateur: loud, sharp, built for clicks",
};

export const JOURNALIST_ROLES: Record<JournalistRole, string> = {
  BEAT_WRITER: "Beat writer",
  COLUMNIST: "Columnist",
  ANALYST: "Analyst",
  INSIDER: "Insider",
  NATIONAL_REPORTER: "National reporter",
  BROADCASTER: "Broadcaster",
  BLOGGER: "Blogger",
};

export interface OutletSeed {
  key: string;
  name: string;
  scope: "NATIONAL" | "LOCAL";
  focus: OutletFocus;
  tagline: string;
  description: string;
  credibility: number;
  accent: string;
}

export interface JournalistSeed {
  outletKey: string;
  name: string;
  role: JournalistRole;
  personality: JournalistPersonality;
  bio: string;
  baseStance: number;
  baseRelationship: number;
  credibility: number;
  voice: string[];
}

// Each journalist gets four of these as signature phrases. INSIDER phrases
// lead into a sourced clause; everyone else's close a piece (see writer/voice.ts
// for which ones fit good or bad news, or only a big moment).
const VOICE: Record<JournalistPersonality, string[]> = {
  SKEPTIC: ["Color me unconvinced.", "Ask again in a month.", "The schedule had something to do with it.", "Let's not print the playoff tickets yet.", "Show me it lasts.", "Proceed with caution.", "I'll believe it when I see more of it."],
  OPTIMIST: ["There's a lot to like here.", "This is what it looks like when it clicks.", "Enjoy it.", "The arrow is pointing up.", "Keep the faith.", "Better days are ahead.", "Believe it."],
  CONTRARIAN: ["Everyone has this backwards.", "Here's the take nobody wants to hear.", "The consensus is wrong again.", "Look closer.", "Think about it.", "Don't believe the noise.", "Hear me out."],
  STAT_HEAD: ["The underlying numbers tell a different story.", "Sample size matters.", "Run differential doesn't lie for long.", "Context is everything.", "Trust the larger sample.", "Numbers first, narratives second.", "The process matters more than the result."],
  OLD_SCHOOL: ["Games are won between the white lines.", "Fundamentals win in September.", "Somebody has to be accountable.", "That's how the game is supposed to be played.", "Play the game the right way.", "Hustle never slumps.", "Respect the game."],
  INSIDER: ["I'm told", "According to people familiar with the club's thinking,", "Word around the league is", "Sources say"],
  STORYTELLER: ["Some nights are about more than the box score.", "Remember where you were.", "Behind every number is a person.", "This one will be told for years.", "Every season writes its own story.", "That's baseball.", "The game keeps its own memory."],
  PROVOCATEUR: ["I said what I said.", "Somebody has to say it.", "Hot take? It's the truth.", "Fight me.", "Bookmark this.", "You heard it here first.", "Don't @ me."],
};

function cityOrTeam(city: string, name: string): string {
  return city.trim() ? city.trim() : name.trim();
}

export function generateMedia(seed: string, team: { city: string; name: string }) {
  const rng = createRng(seed, "media");
  const place = cityOrTeam(team.city, team.name);
  const outlets: OutletSeed[] = [
    {
      key: "LEDGER",
      name: "The Diamond Ledger",
      scope: "NATIONAL",
      focus: "NEWS",
      tagline: "Baseball's paper of record.",
      description: "A national outlet known for measured, thorough reporting.",
      credibility: 85,
      accent: "#c8a24a",
    },
    {
      key: "SIXTY",
      name: "Sixty Feet, Six Inches",
      scope: "NATIONAL",
      focus: "STATS",
      tagline: "The numbers behind the noise.",
      description: "An analytics site that trusts the data over the narrative.",
      credibility: 80,
      accent: "#4ea8de",
    },
    {
      key: "FULLCOUNT",
      name: "Full Count Live",
      scope: "NATIONAL",
      focus: "HOT_TAKES",
      tagline: "Two strikes. No filter.",
      description: "A loud national debate show built on hot takes.",
      credibility: 45,
      accent: "#ef476f",
    },
    {
      key: "WIRE",
      name: "The Dugout Wire",
      scope: "NATIONAL",
      focus: "RUMORS",
      tagline: "What the league is whispering.",
      description: "An insider outlet that lives on sources and rumors. Its rumors are rumors.",
      credibility: 65,
      accent: "#9b5de5",
    },
    {
      key: "COURIER",
      name: `The ${place} Daily Courier`,
      scope: "LOCAL",
      focus: "NEWS",
      tagline: `Covering the ${team.name} every day.`,
      description: `The local paper with a full-time beat on the ${team.name}.`,
      credibility: 78,
      accent: "#e9ecef",
    },
    {
      key: "FAITHFUL",
      name: `${team.name} Faithful`,
      scope: "LOCAL",
      focus: "FAN",
      tagline: "By fans, for fans.",
      description: `A passionate fan blog. Loves the ${team.name}, hates their opponents, and says so.`,
      credibility: 40,
      accent: "#ffd166",
    },
    {
      key: "HOUR",
      name: `${place} Sports Hour`,
      scope: "LOCAL",
      focus: "INTERVIEWS",
      tagline: "The voices behind the games.",
      description: "A local broadcast built around interviews and long conversations.",
      credibility: 62,
      accent: "#06d6a0",
    },
  ];

  const plan: Array<{ outletKey: string; role: JournalistRole; personalities: JournalistPersonality[]; stance: [number, number] }> = [
    { outletKey: "LEDGER", role: "NATIONAL_REPORTER", personalities: ["SKEPTIC", "STORYTELLER"], stance: [-10, 10] },
    { outletKey: "LEDGER", role: "COLUMNIST", personalities: ["OLD_SCHOOL", "CONTRARIAN"], stance: [-20, 10] },
    { outletKey: "SIXTY", role: "ANALYST", personalities: ["STAT_HEAD"], stance: [-5, 5] },
    { outletKey: "FULLCOUNT", role: "BROADCASTER", personalities: ["PROVOCATEUR"], stance: [-35, 5] },
    { outletKey: "FULLCOUNT", role: "BROADCASTER", personalities: ["CONTRARIAN", "OPTIMIST"], stance: [-10, 25] },
    { outletKey: "WIRE", role: "INSIDER", personalities: ["INSIDER"], stance: [-5, 5] },
    { outletKey: "COURIER", role: "BEAT_WRITER", personalities: ["SKEPTIC", "STORYTELLER", "OLD_SCHOOL"], stance: [-10, 15] },
    { outletKey: "COURIER", role: "COLUMNIST", personalities: ["CONTRARIAN", "OLD_SCHOOL", "PROVOCATEUR"], stance: [-25, 5] },
    { outletKey: "FAITHFUL", role: "BLOGGER", personalities: ["OPTIMIST"], stance: [30, 60] },
    { outletKey: "HOUR", role: "BROADCASTER", personalities: ["STORYTELLER", "OPTIMIST"], stance: [0, 25] },
  ];

  const used = new Set<string>();
  const journalists: JournalistSeed[] = plan.map((slot) => {
    const name = personName(rng, used).full;
    const personality = rng.pick(slot.personalities);
    const stance = rng.int(slot.stance[0], slot.stance[1]);
    const outlet = outlets.find((o) => o.key === slot.outletKey)!;
    const years = rng.int(3, 24);
    return {
      outletKey: slot.outletKey,
      name,
      role: slot.role,
      personality,
      bio: bioFor(name, slot.role, personality, outlet.name, team.name, years),
      baseStance: stance,
      baseRelationship: 50 + Math.round(stance / 3),
      credibility: Math.round((outlet.credibility + rng.int(-8, 8)) / 1),
      voice: rng.sample(VOICE[personality], personality === "INSIDER" ? 3 : 4),
    };
  });
  return { outlets, journalists };
}

function bioFor(name: string, role: JournalistRole, personality: JournalistPersonality, outlet: string, team: string, years: number): string {
  const first = name.split(" ")[0];
  const roleText: Record<JournalistRole, string> = {
    BEAT_WRITER: `has covered the ${team} beat for ${outlet} for ${years} seasons`,
    COLUMNIST: `writes a column for ${outlet} and has for ${years} years`,
    ANALYST: `runs the numbers for ${outlet}`,
    INSIDER: `breaks news and rumors for ${outlet}`,
    NATIONAL_REPORTER: `covers the whole league for ${outlet}`,
    BROADCASTER: `is a host on ${outlet}`,
    BLOGGER: `writes for ${outlet} and has had season tickets for ${years} years`,
  };
  const trait: Record<JournalistPersonality, string> = {
    SKEPTIC: `${first} doesn't buy a hot streak until it's lasted a month.`,
    OPTIMIST: `${first} tends to see the bright side, sometimes to a fault.`,
    CONTRARIAN: `${first} enjoys arguing the other side, especially when everyone agrees.`,
    STAT_HEAD: `${first} would rather cite a split than a cliché.`,
    OLD_SCHOOL: `${first} values effort, fundamentals and accountability above all.`,
    INSIDER: `${first} has sources in front offices around the league, and guards them closely.`,
    STORYTELLER: `${first} looks for the people behind the box score.`,
    PROVOCATEUR: `${first} is loud on purpose and knows exactly which buttons to push.`,
  };
  return `${name} ${roleText[role]}. ${trait[personality]}`;
}
