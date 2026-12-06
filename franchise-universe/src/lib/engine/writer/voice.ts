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
  /**
   * What the piece covers: a stretch of games (a streak, a trend: the
   * default), one series, or a single game or moment. Lines speak of "a
   * stretch", "a series" or "one game" accordingly.
   */
  scope?: AngleScope;
}

export type AngleScope = "stretch" | "series" | "moment";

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
    (a) => `Somewhere in the stands, someone will remember the stretch when the ${a.team} caught fire.`,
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
  SKEPTIC: [(a) => `The test for ${a.subject} comes when the league adjusts.`, (a) => `Let's see where ${a.subject} is a month from now.`],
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
  OPTIMIST: [(a) => `${a.subject} has the talent to come out of this.`, (a) => `One good night could flip everything for ${a.subject}.`],
  CONTRARIAN: [(a) => `Everyone wants to give up on ${a.subject}. That would be the wrong call.`, (a) => `${a.subject} isn't the problem everyone thinks.`],
  STAT_HEAD: [(a) => `Slumps happen. The question is whether anything in ${a.subject}'s profile has actually changed.`, (a) => `Before anyone panics about ${a.subject}, remember how small the sample is.`],
  OLD_SCHOOL: [(a) => `${a.subject} has to work through it. That's the job.`, (a) => `At some point ${a.subject} has to produce or sit.`],
  INSIDER: [(a) => `the staff is weighing how much longer to stick with ${a.subject}.`, (a) => `there is internal discussion about ${a.subject}'s role.`],
  STORYTELLER: [(a) => `Slumps are lonely. ${a.subject} is living one.`, (a) => `This is the hard part of the job, and ${a.subject} is in the middle of it.`],
  PROVOCATEUR: [(a) => `${a.subject} shouldn't have the job right now. Somebody has to say it.`, (a) => `How long does ${a.manager} keep running ${a.subject} out there?`],
};

// Single games and moments: nothing here speaks of a "stretch" or a "run".

const GOOD_TEAM_MOMENT: Lines = {
  SKEPTIC: [() => "One game is one game. The question is what comes next.", () => "A good night. Now do it again."],
  OPTIMIST: [() => "Games like that are what a season gets remembered for.", (a) => `This is the version of the ${a.team} people hoped they'd see.`],
  CONTRARIAN: [() => "Everyone will call this a turning point. Turning points are only obvious in hindsight.", () => "One game rarely changes as much as it feels like it does."],
  STAT_HEAD: [() => "Single-game results are noisy. Fun, though.", () => "One game won't move the needle much. The trend will."],
  OLD_SCHOOL: [(a) => `Credit where it's due: the ${a.team} played with an edge.`, () => "Winning baseball looks like that: nobody trying to do too much."],
  INSIDER: [() => "the clubhouse enjoyed that one.", () => "the staff liked what it saw."],
  STORYTELLER: [() => "Somewhere in the stands, someone will remember this one for a long time.", () => "Some games stay with you. This could be one of them."],
  PROVOCATEUR: [(a) => `I'll say it: the ${a.team} are better than anybody gave them credit for.`, () => "Nights like that shut people up."],
};

const BAD_TEAM_MOMENT: Lines = {
  SKEPTIC: [() => "Not a shock, if you've been paying attention.", () => "Losses like that have a way of lingering."],
  OPTIMIST: [() => "One bad night. Flush it.", () => "There's another game tomorrow, and that's the good news."],
  CONTRARIAN: [() => "Panic is the popular response. It's also usually the wrong one.", () => "It's one game. Treat it like one."],
  STAT_HEAD: [() => "One game is noise. Watch what happens over the next twenty.", () => "Ugly, but a single game tells you very little."],
  OLD_SCHOOL: [() => "Somebody has to own that one.", () => "That's not how the game is supposed to be played."],
  INSIDER: [() => "that one did not sit well in the clubhouse.", () => "the staff will have words about that one."],
  STORYTELLER: [() => "Nights like these test a clubhouse.", () => "Some losses sting longer than others."],
  PROVOCATEUR: [(a) => `Somebody has to answer for that, and it starts with ${a.manager}.`, () => "Embarrassing. There's no other word for it."],
};

const GOOD_PLAYER_MOMENT: Lines = {
  SKEPTIC: [(a) => `Big night for ${a.subject}. Let's see it again.`, (a) => `One game doesn't make a season, but it's a start for ${a.subject}.`],
  OPTIMIST: [(a) => `${a.subject} is fun to watch, and nights like this are why.`, (a) => `This is the ${a.subject} the club believed in.`],
  CONTRARIAN: [(a) => `Everyone will overreact to ${a.subject}'s night. One game is one game.`, (a) => `Don't crown ${a.subject} yet. Just enjoy it.`],
  STAT_HEAD: [(a) => `A single game is a tiny sample, even for ${a.subject}. A fun one, though.`, (a) => `Nights like ${a.subject}'s are part skill, part variance.`],
  OLD_SCHOOL: [(a) => `${a.subject} came ready to play.`, (a) => `You can't teach what ${a.subject} showed in that one.`],
  INSIDER: [(a) => `teammates were buzzing about ${a.subject} afterward.`, (a) => `the coaching staff loved what it saw from ${a.subject}.`],
  STORYTELLER: [(a) => `${a.subject} will remember this one.`, (a) => `Somewhere, a young fan just picked a favorite player: ${a.subject}.`],
  PROVOCATEUR: [(a) => `${a.subject} is the best story in baseball right now. I said what I said.`, (a) => `Nights like that change the conversation about ${a.subject}.`],
};

const BAD_PLAYER_MOMENT: Lines = {
  SKEPTIC: [(a) => `Rough night for ${a.subject}. The question is whether it's a blip.`, (a) => `${a.subject} will want that one back.`],
  OPTIMIST: [(a) => `${a.subject} will bounce back. Count on it.`, (a) => `One bad night for ${a.subject}. That's all.`],
  CONTRARIAN: [(a) => `Don't pile on ${a.subject} over one game.`, (a) => `${a.subject} isn't the problem everyone will say.`],
  STAT_HEAD: [(a) => `One game says very little about ${a.subject}.`, (a) => `Before anyone panics about ${a.subject}, remember how small the sample is.`],
  OLD_SCHOOL: [(a) => `${a.subject} has to shake it off. That's the job.`, (a) => `That wasn't good enough from ${a.subject}, and it's fine to say so.`],
  INSIDER: [(a) => `the staff isn't worried about ${a.subject} after one game.`, (a) => `the coaches will talk it through with ${a.subject}.`],
  STORYTELLER: [(a) => `This is the hard part of the job, and ${a.subject} lived it.`, (a) => `Some nights the game wins. This was one of them for ${a.subject}.`],
  PROVOCATEUR: [(a) => `That was ugly from ${a.subject}. Somebody has to say it.`, (a) => `How long does ${a.manager} stick with ${a.subject}?`],
};

// One series (a sweep, a series win against a contender or a rival).

const GOOD_TEAM_SERIES: Lines = {
  SKEPTIC: [() => "One series doesn't make a season. It's a start.", () => "A good series. The next one will say more."],
  OPTIMIST: [(a) => `This is the version of the ${a.team} people hoped they'd see.`, () => "Win the series, move on to the next one. That's how good seasons get built."],
  CONTRARIAN: [() => "Everyone will read a lot into one series. Don't.", () => "A series win always feels bigger than it is. Ask again in a month."],
  STAT_HEAD: [() => "A few games is a small sample. A fun one, though.", () => "Series results swing on a bounce or two. The trend matters more."],
  OLD_SCHOOL: [(a) => `Credit where it's due: the ${a.team} played with an edge all series.`, () => "Win every series. That's the job, and this was the job done."],
  INSIDER: [() => "the clubhouse enjoyed that series.", () => "the staff liked what it saw all series."],
  STORYTELLER: [() => "Some series stay with you. This could be one of them.", () => "Somewhere in the stands, someone will remember this series for a long time."],
  PROVOCATEUR: [(a) => `I'll say it: the ${a.team} are better than anybody gave them credit for.`, () => "Series like that shut people up."],
};

const BAD_TEAM_SERIES: Lines = {
  SKEPTIC: [() => "Not a shock, if you've been paying attention.", () => "Series like that have a way of lingering."],
  OPTIMIST: [() => "One bad series. Flush it.", () => "There's another series right around the corner."],
  CONTRARIAN: [() => "Panic is the popular response. It's also usually the wrong one.", () => "It's one series. Treat it like one."],
  STAT_HEAD: [() => "A few games is noise. Watch what happens over the next twenty.", () => "Ugly, but one series tells you very little."],
  OLD_SCHOOL: [() => "Somebody has to own that series.", () => "That's not how the game is supposed to be played."],
  INSIDER: [() => "that series did not sit well in the clubhouse.", () => "the staff will have words about that series."],
  STORYTELLER: [() => "Series like these test a clubhouse.", () => "Some series sting longer than others."],
  PROVOCATEUR: [(a) => `Somebody has to answer for that, and it starts with ${a.manager}.`, () => "Embarrassing. There's no other word for it."],
};

function lines(mood: Mood, player: boolean, scope: AngleScope): Lines | null {
  if (mood === 0) return null;
  // A series is a team result: player pieces about one fall back to the single-game lines.
  if (scope === "series" && !player) return mood > 0 ? GOOD_TEAM_SERIES : BAD_TEAM_SERIES;
  if (scope === "moment" || scope === "series") {
    if (player) return mood > 0 ? GOOD_PLAYER_MOMENT : BAD_PLAYER_MOMENT;
    return mood > 0 ? GOOD_TEAM_MOMENT : BAD_TEAM_MOMENT;
  }
  if (player) return mood > 0 ? GOOD_PLAYER : BAD_PLAYER;
  return mood > 0 ? GOOD_TEAM : BAD_TEAM;
}

/** The opinion line a journalist adds. INSIDER lines are attributed to sources. */
export function angleLine(c: Composer, author: JournalistInfo | null, mood: Mood, args: AngleArgs): string | null {
  if (!author) return null;
  const scope = args.scope ?? "stretch";
  const set = lines(mood, Boolean(args.subject), scope);
  if (!set) return null;
  const options = set[author.personality] ?? set.SKEPTIC;
  const id = `angle.${author.personality}.${mood > 0 ? "up" : "down"}.${args.subject ? "p" : "t"}${scope === "stretch" ? "" : `.${scope}`}`;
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

/**
 * Opinion lines for transactions and front-office stories. Kept apart from the
 * game banks above: a trade or a call-up is not a "hot stretch", and a news
 * item (an injury report, a signing) carries no opinion line at all.
 */
export type ActionAngle = "TRADE_UP" | "TRADE_DOWN" | "CALL_UP" | "ROLE_UP" | "ROLE_DOWN" | "SEAT_HOT" | "SEAT_EASED" | "CREDIBILITY";

const ACTION_LINES: Record<ActionAngle, Lines> = {
  TRADE_UP: {
    SKEPTIC: [() => "On paper it works. Paper doesn't win games, though.", () => "Deals that look clean today have a way of getting messy later."],
    OPTIMIST: [(a) => `This is the kind of move that tells the clubhouse the ${a.team} mean it.`, () => "Give the front office credit: it saw a need and filled it."],
    CONTRARIAN: [() => "Everyone will praise this deal. Ask again in a year.", () => "The consensus says it's a win. The consensus is wrong more often than it admits."],
    STAT_HEAD: [() => "The numbers like it. Numbers also change.", () => "The value is in the projections, and projections are only estimates."],
    OLD_SCHOOL: [() => "Good teams add pieces when they get the chance. This was a chance.", () => "You don't win by standing still."],
    INSIDER: [() => "people inside the club see this as a real upgrade.", () => "the front office is pleased with how this came together."],
    STORYTELLER: [() => "Trades change lives on both sides. Somebody's world just turned over in an afternoon.", () => "Every deal starts a new chapter. This one starts with the fan base feeling good."],
    PROVOCATEUR: [(a) => `If the ${a.team} don't win with this roster, there are no more excuses.`, () => "Fleeced. And I mean that as a compliment."],
  },
  TRADE_DOWN: {
    SKEPTIC: [() => "It's hard to see what problem this solves.", () => "The price looks steep from here."],
    OPTIMIST: [() => "This could still age well. Plenty of deals do.", () => "There may be more to this one than shows up today."],
    CONTRARIAN: [() => "The instant reaction is bad. Instant reactions often are.", () => "Everyone will hate this deal. That's usually when it's worth a second look."],
    STAT_HEAD: [() => "The talent coming back doesn't obviously match what went out.", () => "Run the numbers and this one is hard to love."],
    OLD_SCHOOL: [() => "You don't give up that much unless you're sure. Let's hope they're sure.", () => "Somebody in that front office had better be right about this."],
    INSIDER: [() => "opinions around the league are mixed.", () => "rival executives were surprised by the price."],
    STORYTELLER: [() => "Years from now, this deal will look either bold or bad.", () => "Some trades become cautionary tales. Some become surprises. This one could go either way."],
    PROVOCATEUR: [() => "What was the front office thinking?", (a) => `The ${a.team} just paid too much, and everybody knows it.`],
  },
  CALL_UP: {
    SKEPTIC: [(a) => `The big leagues are a different game. ${a.subject} will find that out quickly.`, (a) => `A call-up is a chance, not a promise. ${a.subject} has to earn the stay.`],
    OPTIMIST: [(a) => `${a.subject} has earned this. Now comes the fun part.`, (a) => `A new face can give a club a lift. ${a.subject} could be that.`],
    CONTRARIAN: [(a) => `Don't expect ${a.subject} to fix everything overnight.`, (a) => `The hype will run ahead of ${a.subject} for a while. That's normal.`],
    STAT_HEAD: [(a) => `First impressions in the majors are mostly noise. Give ${a.subject} a real sample before judging.`, () => "Minor-league numbers translate, but never one for one."],
    OLD_SCHOOL: [(a) => `${a.subject} gets a chance. Make the most of it.`, (a) => `Keep it simple, ${a.subject}. Same game, bigger crowds.`],
    INSIDER: [(a) => `teammates are eager to see what ${a.subject} can do.`, (a) => `the coaching staff likes ${a.subject}'s makeup.`],
    STORYTELLER: [(a) => `Somewhere, a phone rang, and ${a.subject}'s week got a lot more interesting.`, () => "A call-up is what every minor-league bus ride is for."],
    PROVOCATEUR: [(a) => `About time. ${a.subject} should have been here already.`, (a) => `If ${a.subject} plays well, somebody's job is in trouble.`],
  },
  ROLE_UP: {
    SKEPTIC: [(a) => `A bigger role means a bigger spotlight. Let's see how ${a.subject} handles it.`, () => "Getting the job is the easy part. Keeping it is harder."],
    OPTIMIST: [(a) => `${a.subject} has earned this.`, (a) => `Good on ${a.manager} for rewarding the work.`],
    CONTRARIAN: [() => "This could just as easily backfire.", (a) => `Role changes get more attention than they deserve. ${a.subject} still has to perform.`],
    STAT_HEAD: [() => "The question is whether the move follows the numbers or the narrative.", (a) => `The next month of ${a.subject}'s numbers will judge this decision.`],
    OLD_SCHOOL: [(a) => `You earn your role in this game. ${a.subject} did.`, (a) => `${a.manager} is managing to win. You can't argue with that.`],
    INSIDER: [() => "the coaching staff is confident in the decision.", (a) => `teammates are happy for ${a.subject}.`],
    STORYTELLER: [(a) => `Careers turn on moments like this. This could be ${a.subject}'s.`, (a) => `For ${a.subject}, the job just got bigger, and so did the story.`],
    PROVOCATEUR: [(a) => `About time, ${a.manager}.`, (a) => `${a.subject} should have had this job a long time ago.`],
  },
  ROLE_DOWN: {
    SKEPTIC: [(a) => `The question now is whether ${a.subject} can win the job back.`, (a) => `How ${a.subject} responds will say a lot.`],
    OPTIMIST: [(a) => `A change of role can be a reset. ${a.subject} has time to bounce back.`, (a) => `This doesn't have to be permanent for ${a.subject}.`],
    CONTRARIAN: [(a) => `Not everyone will agree with ${a.manager} on this one.`, () => "This is the easy move. Easy isn't always right."],
    STAT_HEAD: [() => "Roles should follow performance. Time will tell whether this one did.", () => "The numbers over the next month will judge this decision."],
    OLD_SCHOOL: [(a) => `${a.subject} has to take it like a pro and get back to work.`, (a) => `${a.manager} made a tough call. That's the job.`],
    INSIDER: [(a) => `the staff still believes in ${a.subject}.`, () => "the conversation behind closed doors was a frank one."],
    STORYTELLER: [(a) => `What ${a.subject} does next is the story.`, (a) => `Nobody wants that conversation with the manager. ${a.subject} had it anyway.`],
    PROVOCATEUR: [(a) => `Took long enough, ${a.manager}.`, (a) => `${a.subject} lost this job, plain and simple.`],
  },
  SEAT_HOT: {
    SKEPTIC: [(a) => `Pressure has a way of compounding. ${a.manager} needs results soon.`, () => "Owners rarely stay patient for long when expectations go unmet."],
    OPTIMIST: [(a) => `There's still time for ${a.manager} to steady things.`, () => "A few good weeks would change this conversation fast."],
    CONTRARIAN: [() => "Blaming the manager is easy. The roster deserves a look too.", () => "Firing the manager is what teams do when they don't know what else to do."],
    STAT_HEAD: [() => "Managers get too much credit when things go well and too much blame when they don't.", () => "The record and the underlying numbers don't always tell the same story."],
    OLD_SCHOOL: [() => "It's a results business. Always has been.", (a) => `${a.manager} knows the deal: win, or someone else will.`],
    INSIDER: [() => "ownership's patience is not unlimited.", (a) => `the front office is keeping a close eye on ${a.manager}.`],
    STORYTELLER: [() => "Every manager's chair gets a little warmer in a season like this.", (a) => `${a.manager} took this job knowing days like these would come.`],
    PROVOCATEUR: [() => "If things don't change soon, someone else will be filling out the lineup card.", (a) => `How much longer does ownership wait on ${a.manager}?`],
  },
  SEAT_EASED: {
    SKEPTIC: [() => "Cooler isn't cold. One bad week and the talk comes back.", () => "The pressure hasn't gone away. It's just quieter."],
    OPTIMIST: [(a) => `${a.manager} deserves credit for steadying the ship.`, (a) => `The ${a.team} look like a club that believes in its manager.`],
    CONTRARIAN: [() => "The manager was never really the problem.", () => "The heat was always louder outside the building than inside."],
    STAT_HEAD: [() => "Results improved. How much the manager had to do with it is harder to measure.", () => "Winning fixes a lot of perceptions."],
    OLD_SCHOOL: [() => "Winning takes care of everything.", (a) => `${a.manager} stuck to the plan, and it's paying off.`],
    INSIDER: [(a) => `ownership is more comfortable with ${a.manager} than it was.`, () => "the mood upstairs has improved."],
    STORYTELLER: [(a) => `Not long ago, the talk was about ${a.manager}'s future. Baseball moves fast.`, () => "Seasons turn quickly. This one may have."],
    PROVOCATEUR: [(a) => `Everyone who wanted ${a.manager} gone is suddenly very quiet.`, () => "Funny how winning changes the conversation."],
  },
  CREDIBILITY: {
    SKEPTIC: [() => "Words are cheap. Players notice when they don't match the actions.", () => "This is how trust erodes: one small gap at a time."],
    OPTIMIST: [() => "One slip doesn't define a manager. How it's handled next will.", () => "Plans change in a long season. Explaining why goes a long way."],
    CONTRARIAN: [() => "Managers change their minds. That's not a scandal; it's the job.", () => "The outrage will outlast the actual impact."],
    STAT_HEAD: [() => "There's no stat for credibility. There probably should be.", () => "Hard to measure, but trust shows up in the results eventually."],
    OLD_SCHOOL: [() => "Your word is everything in a clubhouse.", () => "Say what you mean, and mean what you say. Simple."],
    INSIDER: [() => "some players noticed.", () => "the gap didn't go unnoticed in the clubhouse."],
    STORYTELLER: [() => "Every manager says things that come back around. The good ones own it.", () => "Trust takes a season to build and a sentence to lose."],
    PROVOCATEUR: [(a) => `${a.manager} owes everyone an explanation.`, (a) => `If you can't trust ${a.manager}'s word, what can you trust?`],
  },
};

/** The opinion line for a transaction or front-office story. */
export function actionAngleLine(c: Composer, author: JournalistInfo | null, kind: ActionAngle, args: AngleArgs): string | null {
  if (!author) return null;
  const set = ACTION_LINES[kind];
  const options = set[author.personality] ?? set.SKEPTIC;
  const text = c.choose(
    `angle.action.${kind}.${author.personality}`,
    options.map((f, i) => [String(i), f(args)] as const),
  );
  return author.personality === "INSIDER" ? `${insiderLead(c, author)} ${text}` : text;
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

/**
 * When a stock phrase fits. Phrases not listed fit anywhere. "up"/"down":
 * only after good or bad news; "moment": only about a single game or moment;
 * "big": only for a major one.
 */
const PHRASE_FIT: Record<string, { mood?: "up" | "down"; moment?: boolean; big?: boolean }> = {
  "Color me unconvinced.": { mood: "up" },
  "Let's not print the playoff tickets yet.": { mood: "up" },
  "There's a lot to like here.": { mood: "up" },
  "This is what it looks like when it clicks.": { mood: "up" },
  "Enjoy it.": { mood: "up" },
  "The arrow is pointing up.": { mood: "up" },
  "Somebody has to be accountable.": { mood: "down" },
  "That's how the game is supposed to be played.": { mood: "up" },
  "Some nights are about more than the box score.": { moment: true },
  "Remember where you were.": { moment: true, big: true },
  "This one will be told for years.": { moment: true, big: true },
  "Show me it lasts.": { mood: "up" },
  "I'll believe it when I see more of it.": { mood: "up" },
  "Better days are ahead.": { mood: "down" },
  "Believe it.": { mood: "up" },
};

export interface SignOffContext {
  /** Above 0 after good news for the club, below 0 after bad. */
  mood: number;
  /** The piece is about a single game or moment. */
  moment?: boolean;
  /** A major moment (a title, a no-hitter, a record). */
  big?: boolean;
}

/** A sign-off from the journalist's own phrases that fits the piece (insiders don't sign off). */
export function signOff(c: Composer, author: JournalistInfo | null, ctx: SignOffContext): string | null {
  if (!author || author.personality === "INSIDER" || !author.voice.length) return null;
  const fits = author.voice
    .map((v, i) => [String(i), v] as const)
    .filter(([, v]) => {
      const f = PHRASE_FIT[v];
      if (!f) return true;
      if (f.mood === "up" && !(ctx.mood > 0)) return false;
      if (f.mood === "down" && !(ctx.mood < 0)) return false;
      if (f.moment && !ctx.moment) return false;
      if (f.big && !ctx.big) return false;
      return true;
    });
  if (!fits.length) return null;
  // A signature phrase is a signature, not a tic: when every fitting phrase
  // closed one of the author's recent pieces, this one goes without.
  return c.chooseFresh(`signoff.${author.id}`, fits) || null;
}
