/**
 * Journalist voice: the opinion line each personality adds to a piece, and
 * the sign-off drawn from the journalist's own phrases. Opinions are framed
 * as opinions and never introduce numbers or events that weren't logged.
 */
import type { Composer } from "./compose";
import type { JournalistInfo } from "./types";

export type Mood = 1 | 0 | -1;

interface AngleArgs {
  team: string;
  manager: string;
  /** Last name of the player the piece is about, if any. */
  subject?: string | null;
}

type Lines = Record<string, Array<(a: AngleArgs) => string>>;

const GOOD_TEAM: Lines = {
  SKEPTIC: [
    (a) => `A caution flag, though: a hot stretch is a sample, not a verdict. The ${a.team} still have to prove this is who they are.`,
    () => "Stretches like this have a way of ending abruptly. The test is what comes after.",
  ],
  OPTIMIST: [
    (a) => `This is the version of the ${a.team} people hoped they'd see.`,
    () => "Enjoy it. Stretches like this are what a season gets remembered for.",
  ],
  CONTRARIAN: [
    () => "The easy read is that everything is fixed. The harder question is whether anything actually changed.",
    () => "Everyone will call this a turning point. Turning points are only obvious in hindsight.",
  ],
  STAT_HEAD: [
    () => "The question is whether the process behind the results is real, or whether the bounces simply went their way.",
    () => "Results run ahead of the underlying production all the time. Watch the run differential to see if this lasts.",
  ],
  OLD_SCHOOL: [
    (a) => `Credit where it's due: the ${a.team} are playing with an edge.`,
    () => "Winning baseball looks like this: nobody trying to do too much, everybody doing their job.",
  ],
  INSIDER: [() => "the mood around the club has shifted noticeably.", () => "the front office has taken note of the turnaround."],
  STORYTELLER: [
    () => "Seasons are made of stretches like this one, the kind people talk about later.",
    (a) => `Somewhere in the stands, someone will remember the summer the ${a.team} caught fire.`,
  ],
  PROVOCATEUR: [
    (a) => `I'll say it: the ${a.team} are better than anybody gave them credit for.`,
    (a) => `Doubters, take a seat. The ${a.team} are for real.`,
  ],
};

const BAD_TEAM: Lines = {
  SKEPTIC: [() => "None of this should surprise anyone who was paying attention.", () => "The warning signs were there for a while."],
  OPTIMIST: [() => "It's a long season, and good teams go through stretches like this.", () => "There's still plenty of time to turn it around."],
  CONTRARIAN: [() => "Panic is the popular response. It's also usually the wrong one.", () => "Everyone wants a scapegoat. Sometimes baseball is just baseball."],
  STAT_HEAD: [
    () => "Slumps like this are often noise. The real question is whether the underlying numbers have changed too.",
    () => "Small samples make for loud headlines. A bigger one will tell us more.",
  ],
  OLD_SCHOOL: [() => "At some point, somebody has to be accountable.", () => "This is where the veterans have to step up and set the tone."],
  INSIDER: [() => "patience inside the organization is being tested.", () => "the front office is watching this closely."],
  STORYTELLER: [() => "Nights like these test a clubhouse.", () => "Every season has a stretch that tests everyone's faith. This is it."],
  PROVOCATEUR: [
    (a) => `Somebody has to answer for this, and it starts with ${a.manager}.`,
    () => "If this keeps up, changes have to come. Simple as that.",
  ],
};

const GOOD_PLAYER: Lines = {
  SKEPTIC: [(a) => `The test for ${a.subject} comes when pitchers adjust.`, (a) => `Let's see where ${a.subject} is a month from now.`],
  OPTIMIST: [(a) => `${a.subject} is fun to watch right now, and there's no reason it has to stop.`, (a) => `This is the ${a.subject} the club believed in.`],
  CONTRARIAN: [(a) => `Everyone is lining up to crown ${a.subject}. Pump the brakes, or don't; just know hot streaks end.`, (a) => `The hype around ${a.subject} is getting ahead of the evidence.`],
  STAT_HEAD: [(a) => `The question is whether ${a.subject}'s production holds over a bigger sample.`, (a) => `A run like ${a.subject}'s is part skill, part variance. Time will sort out the split.`],
  OLD_SCHOOL: [(a) => `${a.subject} is doing it the right way: showing up and producing.`, (a) => `You can't teach what ${a.subject} is showing right now.`],
  INSIDER: [(a) => `teammates have noticed what ${a.subject} is bringing.`, (a) => `the coaching staff is thrilled with ${a.subject}.`],
  STORYTELLER: [(a) => `For ${a.subject}, this is the stretch that changes how people say the name.`, (a) => `Behind ${a.subject}'s run is a lot of work nobody saw.`],
  PROVOCATEUR: [(a) => `${a.subject} is the best story in baseball right now. I said what I said.`, (a) => `If ${a.subject} keeps this up, the conversation changes.`],
};

const BAD_PLAYER: Lines = {
  SKEPTIC: [(a) => `${a.subject}'s struggles didn't come out of nowhere.`, (a) => `The question for ${a.subject} is whether this is a slump or a decline.`],
  OPTIMIST: [(a) => `${a.subject} has come out of rough patches before.`, (a) => `One good night could flip everything for ${a.subject}.`],
  CONTRARIAN: [(a) => `Everyone wants to bench ${a.subject}. That would be the wrong call.`, (a) => `${a.subject} isn't the problem everyone thinks.`],
  STAT_HEAD: [(a) => `Slumps happen. The question is whether anything in ${a.subject}'s profile has actually changed.`, (a) => `Before anyone panics about ${a.subject}, remember how small the sample is.`],
  OLD_SCHOOL: [(a) => `${a.subject} has to work through it. That's the job.`, (a) => `At some point ${a.subject} has to produce or sit.`],
  INSIDER: [(a) => `the staff is weighing how much longer to stick with ${a.subject}.`, (a) => `there is internal discussion about ${a.subject}'s role.`],
  STORYTELLER: [(a) => `Slumps are lonely. ${a.subject} is living one.`, (a) => `This is the hard part of the job, and ${a.subject} is in the middle of it.`],
  PROVOCATEUR: [(a) => `${a.subject} shouldn't be playing every day right now. Somebody has to say it.`, (a) => `How long does ${a.manager} keep running ${a.subject} out there?`],
};

function lines(mood: Mood, player: boolean): Lines | null {
  if (mood === 0) return null;
  if (player) return mood > 0 ? GOOD_PLAYER : BAD_PLAYER;
  return mood > 0 ? GOOD_TEAM : BAD_TEAM;
}

/** The opinion line a journalist adds. INSIDER lines are attributed to sources. */
export function angleLine(c: Composer, author: JournalistInfo | null, mood: Mood, args: AngleArgs): string | null {
  if (!author) return null;
  const set = lines(mood, Boolean(args.subject));
  if (!set) return null;
  const options = set[author.personality] ?? set.SKEPTIC;
  const id = `angle.${author.personality}.${mood > 0 ? "up" : "down"}.${args.subject ? "p" : "t"}`;
  const text = c.choose(
    id,
    options.map((f, i) => [String(i), f(args)] as const),
  );
  if (author.personality === "INSIDER") {
    const lead = insiderLead(c, author);
    return `${lead} ${text}`;
  }
  return text;
}

function insiderLead(c: Composer, author: JournalistInfo): string {
  const leads = author.voice.length ? author.voice : ["I'm told"];
  const lead = c.choose(
    "insider.lead",
    leads.map((l, i) => [String(i), l] as const),
  );
  // "Sources say" / "I'm told" read naturally before a clause; ensure no double punctuation.
  return lead.replace(/[.]$/, "");
}

/** A sign-off from the journalist's own phrases (insiders don't sign off). */
export function signOff(c: Composer, author: JournalistInfo | null): string | null {
  if (!author || author.personality === "INSIDER" || !author.voice.length) return null;
  return c.choose(
    `signoff.${author.id}`,
    author.voice.map((v, i) => [String(i), v] as const),
  );
}
