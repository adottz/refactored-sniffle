/**
 * Simulated social reaction. Each situation (a game, a notable event, an
 * article, a press quote) gets a handful of posts from accounts whose
 * archetype shapes the tone. Posts state opinions; the only facts they use
 * are the ones in the situation (score, names, record), and the manager is
 * only ever quoted verbatim.
 */
import { createRng, type Rng } from "@/lib/util/rng";
import { polishText } from "@/lib/util/grammar";

export interface SocialAccountInfo {
  id: string;
  handle: string;
  archetype: string;
  followers: number;
  reputation: number;
  rivalTeamId: string | null;
  playerId: string | null;
  journalistId: string | null;
}

export interface SocialWorld {
  seed: string;
  teamName: string;
  teamAbbr: string;
  managerName: string;
  accounts: SocialAccountInfo[];
  /** 0-100 slider. */
  fanIntensity: number;
  /** 0-100 current fan sentiment; tilts how fans read neutral news. */
  fanSentiment: number;
  /** Template ids anyone used in the last few days (steered away from). */
  recentTemplates: Set<string>;
  /** Template ids each account used in its own recent posts (never repeated by that account). */
  accountRecent?: Map<string, Set<string>>;
  /**
   * Top-level posts per account and date (`accountId|date`). A fan account
   * posts once a day, replies aside: on a busy day (a walk-off that completes
   * a sweep and extends a streak) other fans speak up instead of one account
   * saying the same thing three times.
   */
  dayPosts?: Map<string, number>;
  /**
   * What was said lately, as text (see `lineKey`): the same words can come
   * from different banks, so lines are also steered away from by what they say.
   */
  recentTexts?: Set<string>;
}

/** A post's words for comparison: no leading mentions, no hashtags, case and spacing ignored. */
export function lineKey(text: string): string {
  return text
    .replace(/^(?:@\S+\s+)+/, "")
    .replace(/(?:\s+#[\p{L}\p{N}_]+)+\s*$/u, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export type SituationKind =
  | "GAME"
  | "STREAK"
  | "SKID"
  | "PLAYER_UP"
  | "PLAYER_DOWN"
  | "MILESTONE"
  | "FIRST"
  | "TRADE"
  | "INJURY"
  | "RUMOR"
  | "HOT_SEAT"
  | "CLINCH"
  | "ELIMINATED"
  | "CHAMPION"
  | "PRESS"
  | "ARTICLE"
  | "TEAM_TREND"
  /** Clubhouse life and the universe's unexpected events (fiction). */
  | "CLUBHOUSE";

export interface Situation {
  key: string;
  date: string;
  kind: SituationKind;
  /** -2 (disaster) .. 2 (euphoria) from a fan's point of view. */
  mood: number;
  /** Short factual description ("Walk-off win over the Yankees, 5-4"). */
  what: string;
  eventId?: string | null;
  playerId?: string | null;
  /** Player's last name for posts that mention the player. */
  player?: string | null;
  opponentId?: string | null;
  opponent?: string | null;
  record?: string | null;
  score?: string | null;
  /** Runs for minus runs against over the logged season. */
  runDiff?: number | null;
  tags?: string[];
  /** Verbatim manager quote for PRESS situations. */
  quote?: string | null;
  /** Article headline (ARTICLE situations), posted by its author's account. */
  headline?: string | null;
  authorJournalistId?: string | null;
  /** 0-100. */
  significance: number;
  /** Official team account posts the final for games. */
  final?: string | null;
  /** First minute to use (orders posts within a day). */
  minuteBase?: number;
}

export interface PostDraft {
  dedupeKey: string;
  accountId: string;
  date: string;
  minute: number;
  body: string;
  parentKey: string | null;
  eventId: string | null;
  subjectPlayerId: string | null;
  sentiment: number;
  likes: number;
  reposts: number;
  hashtags: string[];
  templateId: string;
}

type Line = (s: Situation, w: SocialWorld) => string | null;
type Bucket = "great" | "good" | "bad" | "awful";
type MoodBank = Record<Bucket, Line[]>;

const T = (w: SocialWorld) => w.teamName;
const rd = (s: Situation) => (s.runDiff == null ? null : `${s.runDiff > 0 ? "+" : ""}${s.runDiff}`);
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/**
 * Reactions to a result: game situations, and streaks and skids (which are
 * results too). Every bank, the rival's included, is keyed by how the result
 * went for the user's team; the rival's lines are the rival's take on it.
 */
const RESULT: Record<string, MoodBank> = {
  DIEHARD: {
    great: [
      (s) => `WHAT. A. NIGHT. ${s.what}. Never, ever doubt this team.`,
      (s, w) => `I have been a ${T(w)} fan my whole life and THIS is why. ${s.what}.`,
      () => `Hug the person next to you. We earned this one.`,
      () => `Nights like this are why I never miss a game.`,
      (s, w) => `What a night to be a ${T(w)} fan. Let's go!`,
    ],
    good: [
      (s, w) => `Good ${T(w)} win. ${s.record ? `${s.record} and climbing.` : "Keep it rolling."}`,
      () => `That's how you play the game. Love this group.`,
      (s) => `Another one in the books. ${s.score ? s.score + "." : ""}`.trim(),
      (s, w) => `Win secured. Let's go ${T(w)}!`,
      () => `Business handled. On to the next one.`,
    ],
    bad: [
      () => `Tough one. Shake it off, we go again tomorrow.`,
      (s, w) => `Not our night. Still ${T(w)} til I die.`,
      () => `Frustrating, but I'm not jumping off the bandwagon. I built the bandwagon.`,
      () => `We'll get them next time. We always do.`,
      (s, w) => `Win or lose, I'm wearing my ${T(w)} hat tomorrow.`,
    ],
    awful: [
      () => `That one hurt. Going to bed.`,
      (s, w) => `I love the ${T(w)} but that was painful to watch.`,
      () => `Somebody tell me it gets better. Please.`,
      () => `Not going to lie, that one stung. Back at it tomorrow.`,
      () => `Rough. Real rough. Still here though.`,
    ],
  },
  CASUAL: {
    great: [
      (s) => `wait did we really just do that?? ${s.what.toLowerCase()}`,
      () => `ok that was actually awesome`,
      (s, w) => `didn't watch but my group chat is losing it about the ${T(w)}`,
      () => `ok i'm invested now`,
      () => `that was so fun omg`,
    ],
    good: [() => `nice win tonight`, (s, w) => `${T(w)} won, good vibes`, () => `fun game, good night`, () => `W`, (s, w) => `${T(w)} W, love to see it`],
    bad: [() => `oh well, there's always tomorrow`, () => `lost but the hot dogs were good`, () => `not great lol`, () => `L but whatever`, () => `can't win em all i guess`],
    awful: [() => `yikes`, () => `turned it off in the 6th, good call apparently`, (s, w) => `the ${T(w)} are giving me a headache`, () => `oof`, () => `that was rough to watch`],
  },
  ANGRY: {
    great: [
      () => `Fine. FINE. That was good. Now do it again.`,
      () => `Now THAT is how you play. Keep it up.`,
      () => `About time. That's the effort I want every night.`,
      () => `See? They CAN do it. So why don't they?`,
      () => `Good. Don't get comfortable.`,
    ],
    good: [
      () => `A win. Great. Do it consistently and maybe I'll calm down.`,
      () => `One win doesn't fix the problems.`,
      () => `Took longer than it should have, but a win's a win.`,
      () => `I'll take it. I'm still not happy.`,
      () => `Fine, a win. The bar was on the floor and they stepped over it.`,
    ],
    bad: [
      (s) => `${s.what}. Unacceptable.`,
      () => `Same mistakes, different night. Somebody has to answer for this.`,
      (s, w) => `How many more of these before ${w.managerName} makes a change?`,
      () => `I'm tired of saying the same thing every night.`,
      () => `No urgency. None.`,
    ],
    awful: [
      (s, w) => `${s.what}. Embarrassing. Everyone in this organization should be on notice, starting with ${w.managerName}.`,
      () => `I want answers. Real ones.`,
      () => `I paid money to watch that. Never again. (I'll be there tomorrow.)`,
      () => `That was a disgrace.`,
      () => `Somebody explain that to me. Anybody.`,
    ],
  },
  OPTIMIST: {
    great: [
      (s, w) => `THIS is the ${T(w)} team I believed in all along!`,
      () => `Told you. Told ALL of you.`,
      (s) => `${s.what}! What a time to be a fan.`,
      () => `This team is special. I can feel it.`,
      () => `Best fans, best team, best night.`,
    ],
    good: [
      () => `Good teams win games like that. We're a good team.`,
      (s) => `${s.record ? `${s.record}. ` : ""}Arrow pointing up.`,
      () => `Momentum is real and we have it.`,
      () => `Another step forward. Love it.`,
      () => `Wins like that build confidence.`,
    ],
    bad: [
      () => `Long season. We'll be fine.`,
      () => `Lots of positives in that one, honestly.`,
      () => `Can't win them all. Tomorrow's a new day.`,
      () => `Honestly? Still feeling good about this team.`,
      () => `Bounce-back game tomorrow. Calling it.`,
    ],
    awful: [
      () => `Rough night, but this team has bounced back before.`,
      () => `Deep breaths everyone. It's one game.`,
      () => `Forget it and move on. Better days are coming.`,
      () => `Every good team has a night like that. Onward.`,
      () => `Chin up. Long way to go.`,
    ],
  },
  PESSIMIST: {
    great: [
      () => `Enjoy it now. You know what usually comes next.`,
      () => `Great. Now the expectations are too high again.`,
      () => `Fun. Don't get used to it.`,
      () => `Sure, but they'll find a way to give it back.`,
      () => `I'll believe it when I see it in the standings.`,
    ],
    good: [
      () => `A win, sure. I still didn't love what I saw.`,
      () => `This is how they suck you back in.`,
      () => `A win is a win. I'm still worried.`,
      () => `Survived that one. Don't ask me how.`,
      () => `Nice. Now watch them give it back tomorrow.`,
    ],
    bad: [() => `And there it is.`, () => `Called it. Again.`, () => `This is the team. This is who they are.`, () => `Same old story.`, () => `I could have told you this would happen.`],
    awful: [
      () => `I'd say I'm surprised, but I'm not.`,
      (s, w) => `Every year the ${T(w)} find a new way.`,
      () => `Wake me up when it's over. Actually, don't.`,
      () => `Nothing about that surprised me.`,
      () => `And people wonder why I'm like this.`,
    ],
  },
  ANALYST: {
    great: [
      (s) => `${s.what}. ${s.runDiff != null ? `Season run differential now ${rd(s)}.` : "Fun, but one game is one game."}`,
      () => `Huge leverage swing there. The kind of win that shows up in the standings twice.`,
      () => `Signature win. One game doesn't change the big picture much, but it was a good one.`,
      () => `Sustainable? Hard to say. Fun? Absolutely.`,
      () => `Everything clicked tonight. Rare to see it all work at once.`,
    ],
    good: [
      (s) => `${s.record ? `${s.record}` : "Win"}${s.runDiff != null ? `, run differential ${rd(s)}` : ""}. The process looks sound.`,
      () => `Solid. Nothing fluky about that one.`,
      () => `Quietly efficient. That's how you rack up wins.`,
      () => `Workmanlike. Those count the same.`,
      () => `Clean game. Nothing to overreact to either way.`,
    ],
    bad: [
      (s) => `${s.runDiff != null ? `Run differential ${rd(s)}. ` : ""}Single games are noise. Watch the trend.`,
      () => `Not a disaster. Bad games happen to good teams.`,
      () => `Losses like this happen. Look at the larger sample.`,
      () => `One-game samples tell you very little.`,
      () => `File it and move on. The trend matters more than the night.`,
    ],
    awful: [
      (s) => `${s.runDiff != null ? `Run differential is ${rd(s)} now. ` : ""}That one stung.`,
      () => `Ugly. One game, but ugly.`,
      () => `Bad night. Don't let it skew the read on the season.`,
      () => `Outliers happen. This was one.`,
      () => `Not much to learn from a game like that except to forget it.`,
    ],
  },
  OVERREACTOR: {
    great: [
      () => `WORLD SERIES. BOOK IT. PRINT THE TICKETS.`,
      (s, w) => `The ${T(w)} are the best team in baseball and it's not close.`,
      () => `I'm getting this game tattooed.`,
      () => `Best team I've ever seen. Not up for debate.`,
      () => `Retire every number on this roster. Right now.`,
    ],
    good: [() => `Undefeated from here on out. Calling it.`, (s, w) => `${T(w)} in six. Doesn't matter who.`, () => `We're never losing again. I can feel it.`, () => `Dynasty loading.`, () => `Book the parade route.`],
    bad: [
      () => `Season's over. Pack it up.`,
      () => `Trade everyone. I mean it this time.`,
      () => `Worst loss in franchise history. (I say this every week.)`,
      () => `I can't do this anymore. (I'll be back tomorrow.)`,
      () => `Fire everyone. The bat boy too.`,
    ],
    awful: [
      () => `BLOW IT UP. ALL OF IT.`,
      (s, w) => `Sell the team. Sell the stadium. Sell the ${T(w)} name.`,
      () => `I have never been this upset. Until tomorrow.`,
      () => `This is the worst day of my life.`,
      () => `Cancel the season.`,
    ],
  },
  HISTORIAN: {
    great: [
      (s) => `File this one away: ${lower(s.what)}. Nights like this are why you keep a scorebook.`,
      () => `Years from now, people will still bring this game up.`,
      () => `One for the archives.`,
      () => `Somewhere, a scorekeeper just underlined this one.`,
      () => `The kind of game that ends up in the highlight reel for years.`,
    ],
    good: [
      () => `A tidy win. The kind that adds up over a season.`,
      (s) => `${s.record ? `${s.record}. ` : ""}Every win is a line in the ledger.`,
      () => `Another entry in the win column. Steady.`,
      () => `Quiet wins matter as much as loud ones by season's end.`,
      () => `The ledger likes this one.`,
    ],
    bad: [
      () => `Every season has nights like this. The good ones survive them.`,
      () => `A loss to note and move past.`,
      () => `Long seasons have valleys. This is one of them.`,
      () => `Noted, filed, forgotten by next week.`,
      () => `Even the great teams drop games like this.`,
    ],
    awful: [
      () => `For the record books, though not the kind you frame.`,
      () => `History is full of teams that recovered from worse. Some didn't.`,
      () => `Not one for the highlight reel.`,
      () => `Some games are best left in the box score.`,
      () => `The archives will keep this one. Nobody will look it up.`,
    ],
  },
  RIVAL: {
    great: [
      (s, w) => `Enjoy it, ${T(w)} fans. It won't last.`,
      () => `Lucky. That's all that was.`,
      () => `Even a broken clock is right twice a day.`,
      (s, w) => `${T(w)} fans acting like they won the World Series.`,
      () => `Don't get used to it.`,
    ],
    good: [(s, w) => `Wake me when the ${T(w)} beat somebody good.`, () => `Cute win.`, () => `Big deal.`, (s, w) => `${T(w)} fans are insufferable after one win.`, () => `Call me when it matters.`],
    bad: [(s, w) => `LOL. ${T(w)} gonna ${T(w)}.`, () => `Same old story over there.`, () => `Business as usual over there.`, () => `Called it.`, (s, w) => `The ${T(w)} never disappoint. Wait.`],
    awful: [
      (s, w) => `Thoughts and prayers to ${T(w)} fans. Just kidding.`,
      (s) => `${s.what}. I'm framing this.`,
      () => `Couldn't have happened to a nicer fanbase.`,
      () => `This is the best thing I've seen all week.`,
      () => `Somebody check on their fans.`,
    ],
  },
};

/** The player of the game was that game's standout, whatever the result. */
// Standout lines name a player who may be a hitter or a pitcher: nothing here
// is specific to either, and nothing is gendered.
const STANDOUT: Record<string, { win: Line[]; loss: Line[] }> = {
  DIEHARD: {
    win: [(s) => `${s.player} is ELITE. I don't care who disagrees.`, (s) => `Put ${s.player} on the cover of everything.`, (s) => `${s.player}, you are appreciated.`, (s) => `Somebody get ${s.player} a raise.`, (s) => `${s.player} came to play tonight.`],
    loss: [(s) => `At least ${s.player} showed up.`, (s) => `${s.player} deserved a better result.`, (s) => `Nothing but respect for ${s.player} after that one.`],
  },
  CASUAL: {
    win: [(s) => `${s.player} was fun to watch ngl`, (s) => `${s.player} is my new favorite player`, (s) => `ok ${s.player} was cooking tonight`],
    loss: [(s) => `${s.player} was good at least`, (s) => `at least ${s.player} looked good`],
  },
  ANGRY: {
    win: [(s) => `${s.player} showed up. Now the rest of them.`, (s) => `${s.player} did the work. Everyone else, take notes.`, (s) => `More of that from ${s.player}, please. Every night.`],
    loss: [(s) => `${s.player} was the only one who showed up.`, (s) => `${s.player} can't do it alone.`, (s) => `Wasting a game like that from ${s.player} should be illegal.`],
  },
  OPTIMIST: {
    win: [(s) => `${s.player} is just getting started.`, (s) => `The ${s.player} show. Get used to it.`, (s) => `${s.player}! That's what I'm talking about!`],
    loss: [(s) => `${s.player} was great. Build on that.`, (s) => `Lots to like from ${s.player} tonight.`, (s) => `${s.player} gives me hope, even on a night like this.`],
  },
  PESSIMIST: {
    win: [(s) => `Great game from ${s.player}. Don't get used to it.`, (s) => `Good for ${s.player}. Do it again and I'll believe it.`, (s) => `${s.player} was great. It won't happen every night.`],
    loss: [(s) => `Wasted a great game from ${s.player}. Typical.`, (s) => `${s.player} deserved better than this team.`, (s) => `Of course they lose the night ${s.player} plays like that.`],
  },
  ANALYST: {
    win: [(s) => `${s.player} was the difference in this one.`, (s) => `Big night from ${s.player}. Plenty of value there.`, (s) => `${s.player} moved the needle more than anyone tonight.`],
    loss: [(s) => `${s.player} did the work. Not enough help.`, (s) => `${s.player}'s game deserved a win. Baseball doesn't always pay out.`, (s) => `Strong night for ${s.player}. The team result didn't follow.`],
  },
  OVERREACTOR: {
    win: [(s) => `${s.player} is a first-ballot Hall of Famer. Yes, already.`, (s) => `Build the statue. ${s.player}. Now.`, (s) => `${s.player} for MVP. I'm not taking questions.`],
    loss: [(s) => `Give ${s.player} the keys to the franchise. Everyone else, out.`, (s) => `${s.player} is the only one on this team who deserves the uniform.`],
  },
  HISTORIAN: {
    win: [(s) => `A game to remember for ${s.player}.`, (s) => `${s.player}'s line tonight belongs in the scrapbook.`, (s) => `Remember the date. ${s.player} had one of those nights.`],
    loss: [(s) => `A fine game from ${s.player}, lost in the result.`, (s) => `The box score will remember ${s.player}, even if the standings won't.`],
  },
  RIVAL: {
    win: [(s) => `${s.player} got lucky. Happens.`, (s) => `One good game from ${s.player}. Relax.`, (s) => `${s.player} won't do that against us.`],
    loss: [(s) => `Not even ${s.player} could save them.`, (s) => `${s.player} played great and they still lost. Brutal.`],
  },
};

type KindLines = Line[] | { up: Line[]; down: Line[] };

/** Lines for every situation that isn't a single game, by kind and archetype. */
const BY_KIND: Partial<Record<SituationKind, Partial<Record<string, KindLines>>>> = {
  STREAK: {
    DIEHARD: [(s) => `${s.what}. Don't you dare wake me up.`, () => `Ride the wave!`, () => `Keep it rolling. Nobody touch anything.`, () => `Don't change a thing. Not the lineup, not my socks.`],
    CASUAL: [(s) => `wait how many in a row now?? ${s.what.toLowerCase()}`, () => `ok this winning thing is fun`, () => `are we good now? we seem good`],
    ANGRY: [() => `Fine, the streak is nice. Let's see it last.`, () => `Don't get comfortable. Keep stacking wins.`, () => `Nice streak. Wake me when they beat somebody good.`],
    OPTIMIST: [(s) => `${s.what}. This is who we are.`, () => `Can't stop, won't stop.`, () => `This is the team I knew we had.`],
    PESSIMIST: [() => `Streaks end. Usually at the worst moment.`, () => `The longer it goes, the harder the fall.`, () => `Enjoy it. I'm bracing for the other shoe.`],
    ANALYST: [() => `Streaks are fun. The run differential will tell us if it's real.`, () => `Fun streak. Check the opponents before getting carried away.`, () => `Streaks are partly luck. Good teams make their own.`],
    OVERREACTOR: [(s) => `NEVER LOSING AGAIN. ${s.what.toUpperCase()}.`, () => `UNDEFEATED THE REST OF THE WAY. BOOK IT.`, () => `Cancel the rest of the regular season and hand us the trophy.`],
    HISTORIAN: [(s) => `${s.what}. Streaks like this get remembered.`, () => `Runs like this are what the scrapbook is for.`, () => `Write the dates down. Streaks are easy to forget and hard to repeat.`],
    RIVAL: [() => `All streaks end. Can't wait.`, () => `Enjoy the streak. We'll see you soon.`, () => `Nobody's scared of a streak.`],
  },
  SKID: {
    DIEHARD: [(s) => `${s.what}. It'll turn. Stay with them.`, () => `Rough patch. Still wearing the cap.`, () => `Down, not out. Never out.`],
    CASUAL: [() => `how many is that in a row now? yikes`, () => `ok this is getting rough`, () => `might take a little break from watching lol`],
    ANGRY: [(s) => `${s.what}. Somebody has to answer for this.`, (s, w) => `How long does ${w.managerName} get to fix this?`, () => `Same mistakes every night. Every. Night.`, () => `No fight. None.`],
    OPTIMIST: [() => `Every skid ends. The next one's ours.`, () => `Bad stretch. Good teams have them too.`, () => `One win flips this whole mood.`],
    PESSIMIST: [() => `And it'll get worse before it gets better.`, () => `I've seen this movie. I know how it ends.`, () => `Told everyone. Nobody listened.`],
    ANALYST: [() => `Skids happen to good teams too. Check the underlying numbers before panicking.`, () => `Some of this is bad luck. Some of it isn't. Hard to tell which yet.`, () => `The losing streak is real. Whether the team is this bad is another question.`],
    OVERREACTOR: [(s) => `BLOW IT UP. ${s.what.toUpperCase()}.`, () => `TRADE EVERYONE. EVEN THE MASCOT.`, () => `This is rock bottom. (It is not rock bottom.)`],
    HISTORIAN: [(s) => `${s.what}. Every season has a stretch like this; the good ones survive it.`, () => `Skids end. They always do. The question is the damage.`, () => `How a club comes out of a skid is the story, not the skid.`],
    RIVAL: [() => `Keep it going, folks.`, () => `Beautiful. Just beautiful.`, () => `Somebody check on their fans.`, () => `Love this for them.`],
  },
  PLAYER_UP: {
    DIEHARD: [(s) => `${s.player} is ELITE. I don't care who disagrees.`, (s) => `${s.what}. Put ${s.player} on the cover of everything.`, (s) => `${s.player} is carrying us right now. Thank you.`, (s) => `${s.player}. That's it. That's the post.`],
    CASUAL: [(s) => `${s.player} is fun to watch ngl`, (s) => `${s.player} keeps doing cool stuff`, (s) => `everyone's talking about ${s.player} in my group chat`],
    ANGRY: [(s) => `${s.player} is the only one I trust right now.`, (s) => `${s.player} is the only one earning a paycheck right now.`, (s) => `More ${s.player}, less everybody else.`],
    OPTIMIST: [(s) => `${s.player} is just getting started.`, (s) => `${s.player} is the real deal.`, (s) => `Get used to hearing ${s.player}'s name.`],
    PESSIMIST: [(s) => `${s.player} is great right now. Regression is coming.`, (s) => `Somebody will figure out ${s.player} eventually.`, (s) => `Great, now the expectations for ${s.player} are sky high.`],
    ANALYST: [(s) => `${s.what}. Let's see if it sticks.`, (s) => `${s.player}'s run looks real. Mostly.`, (s) => `Some of ${s.player}'s run is luck. Not all of it.`],
    OVERREACTOR: [(s) => `${s.player} is a first-ballot Hall of Famer. Yes, already.`, (s) => `${s.player} is the best player in baseball. Fight me.`, (s) => `Retire ${s.player}'s number. Right now. Mid-season.`],
    HISTORIAN: [(s) => `${s.what}. Worth writing down.`, (s) => `${s.player} is putting together a run worth remembering.`, (s) => `Years from now, people will ask where they were during ${s.player}'s run.`],
    RIVAL: [(s) => `${s.player} is overrated and I'll die on this hill.`, (s) => `${s.player} won't keep this up.`, (s) => `Wait until ${s.player} sees real competition.`],
  },
  PLAYER_DOWN: {
    DIEHARD: [(s) => `Hang in there, ${s.player}. We believe in you.`, (s) => `${s.player} will figure it out. Patience.`, (s) => `Everybody slumps. ${s.player} will come out of it.`],
    CASUAL: [(s) => `is ${s.player} ok?`, (s) => `${s.player} seems off lately`, (s) => `rough times for ${s.player}`],
    ANGRY: [(s) => `Why is ${s.player} still out there?`, (s) => `${s.player} needs a break. Simple.`, (s) => `How much longer do we watch ${s.player} struggle?`],
    OPTIMIST: [(s) => `${s.player} is one good game away from turning it around. Watch.`, (s) => `${s.player} has too much talent to stay down for long.`, (s) => `${s.player} will be fine. Watch.`],
    PESSIMIST: [(s) => `${s.player} is done. Sorry, but it's true.`, (s) => `${s.player} isn't coming out of this anytime soon.`, (s) => `I saw this coming with ${s.player}.`],
    ANALYST: [(s) => `${s.player}: slumps like this are often noise. Give it a few weeks.`, (s) => `${s.player}'s rough patch is worth watching, not worth panicking over yet.`, (s) => `Small samples are cruel. ${s.player} is living in one.`],
    OVERREACTOR: [(s) => `Release ${s.player}. Today.`, (s) => `${s.player} should never play again.`, (s) => `${s.player} is the worst player I've ever seen. (Ask me again next week.)`],
    HISTORIAN: [(s) => `Every career has a valley. We'll see if this is ${s.player}'s.`, (s) => `Plenty of good players have gone through stretches like ${s.player}'s.`],
    RIVAL: [(s) => `${s.player} has been exposed.`, (s) => `${s.player} looks lost. Love to see it.`, (s) => `Keep running ${s.player} out there. Please.`],
  },
  MILESTONE: {
    DIEHARD: [(s) => `${s.what}. Congrats, ${s.player ?? "legend"}!`, (s) => `${s.what}! What a moment.`],
    CASUAL: [(s) => `congrats ${s.player ?? ""}!!`.replace(" !!", "!!"), () => `that's a big number right?? congrats`],
    ANGRY: [(s) => `Credit where it's due: congrats${s.player ? `, ${s.player}` : ""}.`, () => `Nice moment. Even I'm happy about this one.`],
    OPTIMIST: [(s) => `${s.what}. Many more to come.`, (s) => `Love this. ${s.what}.`],
    PESSIMIST: [() => `Nice moment. Enjoy it while it's here.`, () => `Happy for the milestone. Still worried about the rest.`],
    ANALYST: [() => `Moments like this are what the long season is for. Well earned.`, () => `Milestones are arbitrary. This one's still impressive.`],
    OVERREACTOR: [(s) => `${s.player ?? "This one"} to Cooperstown. Book it.`, (s) => `Put it in a museum. ${s.what}.`],
    HISTORIAN: [(s) => `${s.what}. Add it to the record book.`, (s) => `Milestones outlast seasons. ${s.what}.`],
    RIVAL: [() => `Congrats on the stat-padding.`, () => `Cool. Anyway.`],
  },
  FIRST: {
    DIEHARD: [(s) => `${s.what}. Many more where that came from${s.player ? `, ${s.player}` : ""}!`, (s) => `Remember this day. ${s.what}.`],
    CASUAL: [(s) => `${s.what}!! love to see it`, () => `first of many 🙌`],
    ANGRY: [(s) => `Finally some good news. ${s.what}.`, () => `Nice. Now let's see more.`],
    OPTIMIST: [(s) => `${s.what}. First of many.`, (s) => `${s.player ?? "That one"} is going to be a problem for the rest of the league.`],
    PESSIMIST: [() => `Nice moment. Let's not crown anyone yet.`, () => `Good start. The league adjusts fast.`],
    ANALYST: [(s) => `${s.what}. One data point, but a fun one.`, () => `Firsts are fun. The tenth one tells you more.`],
    OVERREACTOR: [(s) => `${s.player ?? "That one"} is the future of the franchise. Building starts now.`, () => `Start engraving the Hall of Fame plaque.`],
    HISTORIAN: [(s) => `${s.what}. Everybody's career starts somewhere.`, (s) => `Firsts get remembered. ${s.what}.`],
    RIVAL: [() => `Cute. Wake me up when it matters.`, () => `Congrats, I guess.`],
  },
  TRADE: {
    DIEHARD: [(s) => `Welcome to town${s.player ? `, ${s.player}` : ""}! ${s.what}.`, () => `New faces, same colors. Welcome aboard.`],
    CASUAL: [() => `wait who did we get`, () => `oh we made a trade? nice`],
    ANGRY: [() => `About time the front office did something.`, () => `Better be worth it.`],
    OPTIMIST: [() => `Love the move. The front office means business.`, () => `Huge move. Huge.`],
    PESSIMIST: [() => `Watch, the players we gave up will be All-Stars in two years.`, () => `We'll regret this. We always do.`],
    ANALYST: [() => `Need to see how the new arrival fits before grading it. Early read: interesting.`, () => `Interesting fit. The price is the question.`],
    OVERREACTOR: [() => `THIS TRADE WINS US A TITLE. Or ruins us. No in-between.`, () => `GREATEST TRADE IN FRANCHISE HISTORY.`],
    HISTORIAN: [() => `Trades have a way of defining seasons. We'll see how this one ages.`, () => `Every trade gets judged twice: now, and years from now.`],
    RIVAL: [() => `That trade won't save them.`, () => `Desperation looks good on them.`],
  },
  INJURY: {
    DIEHARD: [(s) => `Heal up${s.player ? `, ${s.player}` : ""}. We need you.`, () => `Get well soon. We'll hold it down until you're back.`],
    CASUAL: [() => `oh no, hope it's not serious`, () => `ugh, injuries are the worst`],
    ANGRY: [() => `This roster has no margin for injuries. That's on the front office.`, () => `Training staff, what is going on?`],
    OPTIMIST: [() => `Next one up. This team has depth.`, () => `A chance for someone else to shine.`],
    PESSIMIST: [() => `Of course. Of course this happens.`, () => `And so it begins.`],
    ANALYST: [() => `The drop-off to the replacement matters more than people think.`, () => `The timeline matters more than anything. Waiting on it.`],
    OVERREACTOR: [() => `SEASON OVER. (Please let me be wrong.)`, () => `I'm going to need a minute.`],
    HISTORIAN: [() => `Injuries have derailed plenty of seasons. Depth decides this.`, () => `Every season tests a club's depth. This is the test.`],
  },
  RUMOR: {
    DIEHARD: [(s) => `${s.player ? `Please don't trade ${s.player}.` : "Rumors, rumors. I'll believe it when it's official."}`, () => `Not reading into it. Not yet.`],
    CASUAL: [() => `is this real or just twitter stuff`, () => `is anyone actually confirming this?`],
    ANGRY: [() => `Somebody in that front office loves talking to reporters.`, () => `Either make a move or don't. Enough talk.`],
    OPTIMIST: [() => `If it happens, it happens. Trust the front office.`, () => `Could be interesting! Let's see.`],
    PESSIMIST: [() => `Rumors like this usually mean the worst outcome.`, () => `We'll overpay. Mark it.`],
    ANALYST: [() => `It's a rumor. Wait for an actual deal before reacting.`, () => `Consider the source before getting worked up.`],
    OVERREACTOR: [(s) => `If this rumor is true I'm ${s.mood >= 0 ? "throwing a parade" : "rioting"}.`, () => `TEXTING EVERYONE I KNOW ABOUT THIS.`],
    HISTORIAN: [() => `Most rumors never become deals. Remember that.`, () => `Rumor season comes every year. Few rumors survive it.`],
    RIVAL: [() => `Rumors already? Must be fun over there.`, () => `Good luck with that.`],
  },
  HOT_SEAT: {
    DIEHARD: [(s, w) => `Stand by ${w.managerName}. Changing managers won't fix this.`, () => `Back the manager. Back the team.`],
    CASUAL: [() => `are they really thinking about a new manager?`, () => `manager drama? great`],
    ANGRY: [(s, w) => `Fire ${w.managerName}. I've been saying it for weeks.`, () => `Change has to start at the top.`],
    OPTIMIST: [(s, w) => `Give ${w.managerName} time. It's not all on the manager.`, () => `Patience. This turns around.`],
    PESSIMIST: [() => `This only ends one way.`, () => `A new manager won't fix the roster.`],
    ANALYST: [() => `Managers get too much blame and too much credit. Still, the record is the record.`, () => `A managerial change rarely moves the needle much. The roster does.`],
    OVERREACTOR: [(s, w) => `${w.managerName} should be gone by tonight.`, () => `NEW MANAGER BY MORNING OR I RIOT.`],
    HISTORIAN: [() => `Managers on the hot seat have turned it around before. Not often.`, () => `Mid-season changes in the dugout have a mixed record.`],
    RIVAL: [(s, w) => `Keep ${w.managerName}, please. Asking for a friend.`, () => `Grabbing the popcorn.`],
  },
  CLINCH: {
    DIEHARD: [() => `CHAMPAGNE TIME! WE DID IT!`],
    CASUAL: [() => `wait we clinched?? lets goooo`],
    ANGRY: [() => `Okay. Fine. Good job. Now don't blow it in October.`],
    OPTIMIST: [() => `Told you so. Told ALL of you.`],
    PESSIMIST: [() => `OK, I'll admit it. This feels good.`],
    ANALYST: [() => `Earned over a long season. Enjoy it.`],
    OVERREACTOR: [() => `CHAMPIONSHIP OR BUST. NO PRESSURE.`],
    HISTORIAN: [(s) => `${s.what}. Write it down.`],
    RIVAL: [() => `Congrats on clinching. See you in October, where it actually counts.`],
  },
  CHAMPION: {
    DIEHARD: [() => `CHAMPIONS. I'm crying. I'm not ashamed.`],
    CASUAL: [() => `WE WON THE WHOLE THING??`],
    ANGRY: [() => `...Okay. I take back everything. Mostly.`],
    OPTIMIST: [() => `I believed. I always believed.`],
    PESSIMIST: [() => `I have nothing negative to say. First time ever.`],
    ANALYST: [() => `Sometimes the process and the results line up. Champions.`],
    OVERREACTOR: [() => `GREATEST TEAM IN THE HISTORY OF SPORTS.`],
    HISTORIAN: [() => `Write it down. Remember everything about tonight.`],
    RIVAL: [() => `Fine. Congrats. I'm logging off for a month.`],
  },
  ELIMINATED: {
    DIEHARD: [() => `Proud of this team. It hurts, but proud.`],
    CASUAL: [() => `oh well, there's always next year`],
    ANGRY: [() => `Changes. Need. To. Happen.`],
    OPTIMIST: [() => `What a ride. Next year is our year.`],
    PESSIMIST: [() => `Same ending, different year.`],
    ANALYST: [() => `Time for an honest look at what went wrong.`],
    OVERREACTOR: [() => `BLOW IT UP. Start over.`],
    HISTORIAN: [() => `Another season into the books. Not the ending anyone wanted.`],
    RIVAL: [() => `Enjoy your October off.`],
  },
  TEAM_TREND: {
    DIEHARD: { up: [() => `This team is rolling. Don't wake me up.`, () => `Everything's clicking. Love this team.`], down: [() => `Rough stretch. We'll get through it.`, () => `Bad stretch. Still here, still loud.`] },
    CASUAL: { up: [() => `we're actually good??`, () => `this team is fun right now`], down: [() => `what happened to us lol`, () => `what is going on with this team`] },
    ANGRY: { up: [() => `About time.`, () => `Fine. They're playing better. I'll allow it.`], down: [(s) => `${s.what}. Something has to change.`, () => `This isn't good enough. Not even close.`] },
    OPTIMIST: { up: [(s) => `${s.what}. Told you.`, () => `Momentum is ours.`], down: [() => `Every team has a bad stretch. We'll bounce back.`, () => `It'll turn. It always does.`] },
    PESSIMIST: { up: [() => `Enjoy it. It won't last.`, () => `It's a mirage.`], down: [() => `This is who they are.`, () => `Right on schedule.`] },
    ANALYST: { up: [() => `The trend is real until the numbers say otherwise.`, () => `The numbers back it up so far.`], down: [() => `The trend is getting hard to ignore.`, () => `Not panicking, but the trend is real.`] },
    OVERREACTOR: { up: [() => `BEST TEAM IN BASEBALL.`, () => `PLAYOFFS. DEEP PLAYOFFS.`], down: [() => `SEASON OVER.`, () => `PACK IT UP. SEE YOU NEXT YEAR.`] },
    HISTORIAN: { up: [() => `Stretches like this make seasons.`, () => `Good stretches make good stories later.`], down: [() => `Every season has a valley. This is ours.`, () => `Valleys come before peaks. Usually.`] },
    RIVAL: { up: [() => `Enjoy it while it lasts.`, () => `Peaking too early.`], down: [() => `Love to see it.`, () => `Music to my ears.`] },
  },
  CLUBHOUSE: {
    DIEHARD: { up: [() => `Love this team. Love this clubhouse.`, (s) => (s.player ? `${s.player} gets it. That's what this team is about.` : `That's what this team is about.`)], down: [() => `Keep it in the clubhouse. Win games.`, () => `Every team has drama. Stick together.`] },
    CASUAL: { up: [() => `this team seems like a fun group`, () => `ok this is wholesome`], down: [() => `uh oh, clubhouse drama?`, () => `wait what is going on over there`] },
    ANGRY: { up: [() => `Nice story. Now win some games.`, () => `Feel-good stuff is great. Wins are better.`], down: [() => `This is what happens when nobody's held accountable.`, () => `A mess. Top to bottom.`] },
    OPTIMIST: { up: [() => `Good people, good team. It shows.`, () => `This is the kind of stuff that wins in September.`], down: [() => `Teams that clear the air come out stronger. Watch.`, () => `Growing pains. They'll sort it out.`] },
    PESSIMIST: { up: [() => `Cute. Let's see how it looks after a losing week.`, () => `Wake me up when it shows up in the standings.`], down: [() => `Here we go. It always unravels like this.`, () => `This is how seasons fall apart.`] },
    ANALYST: { up: [() => `Chemistry is hard to measure. Doesn't mean it isn't real.`, () => `Nice to see. The results will say how much it matters.`], down: [() => `Clubhouse noise rarely moves the numbers. Rarely.`, () => `Hard to quantify, easy to overreact to.`] },
    OVERREACTOR: { up: [() => `BEST CLUBHOUSE IN SPORTS. NOT CLOSE.`, () => `Ride or die with this group. Forever.`], down: [() => `IT'S OVER. THE CLUBHOUSE IS FINISHED.`, () => `BLOW. IT. UP.`] },
    HISTORIAN: { up: [() => `The great teams usually had rooms like this one.`, () => `Stories like this end up in the season retrospective.`], down: [() => `Clubhouses have survived worse. Some didn't.`, () => `Every franchise has a chapter like this. How it ends matters.`] },
    RIVAL: { up: [() => `Wholesome. Still not scared.`, () => `Nice. Anyway.`], down: [() => `Trouble in paradise? Love to see it.`, () => `Getting the popcorn ready.`] },
  },
  PRESS: {
    DIEHARD: [() => `Always good to hear from the skipper.`, () => `Trust the skipper.`, () => `Love having that voice in the dugout.`],
    CASUAL: [() => `did anyone watch the presser?`, () => `didn't watch the presser, anything good?`],
    ANGRY: [() => `Words are cheap. Win games.`, () => `Less talking, more winning.`, () => `Same speech, different day.`],
    OPTIMIST: { up: [() => `Liked what I heard.`, () => `Great answers. This team is in good hands.`, () => `That's a leader.`], down: [() => `Not the best answers, but I trust the process.`, () => `Rough presser. Results matter more.`] },
    PESSIMIST: [() => `Heard it all before.`, () => `They all say that.`, () => `Talk is talk.`],
    ANALYST: [() => `Press conferences tell you nothing. Watch the lineup card.`, () => `Interesting comments. Results will tell us more.`, () => `Noted. Lineup decisions matter more than quotes.`],
    OVERREACTOR: { up: [() => `THAT PRESSER CHANGED EVERYTHING.`, () => `BEST PRESS CONFERENCE OF ALL TIME.`], down: [() => `THAT PRESSER WAS A DISASTER.`, () => `Somebody take the microphone away. Immediately.`] },
    HISTORIAN: [() => `Managers' words get remembered when the season ends.`, () => `Quotes like these age one way or the other.`],
    RIVAL: [() => `Cute speech.`, () => `Nice words. Shame about the team.`],
  },
};

function kindLines(kind: SituationKind, archetype: string, mood: number): Line[] | null {
  const entry = BY_KIND[kind]?.[archetype];
  if (!entry) return null;
  return Array.isArray(entry) ? entry : mood >= 0 ? entry.up : entry.down;
}

/** Situations whose posts can draw a reply (not somber or one-sided news). */
const REPLY_KINDS = new Set<SituationKind>(["GAME", "STREAK", "SKID", "PLAYER_UP", "PLAYER_DOWN", "TEAM_TREND", "HOT_SEAT", "TRADE", "RUMOR", "CLUBHOUSE"]);

const REPLY_TO_HAPPY: Record<string, Line[]> = {
  PESSIMIST: [() => "Talk to me in a month.", () => "We'll see.", () => "Not getting my hopes up.", () => "I've been burned before.", () => "Call me when it lasts.", () => "Fun while it lasts, I guess."],
  ANGRY: [() => "Relax. Nothing's fixed yet.", () => "Don't get comfortable.", () => "One good day doesn't erase the rest.", () => "Let's not throw a parade yet.", () => "The problems are still there.", () => "Still not happy with the front office."],
  RIVAL: [() => "Enjoy it while it lasts.", () => "Wake me up when it matters.", () => "Cute.", () => "Nobody's scared.", () => "Ask me again in a few weeks.", () => "Same old story. You'll see."],
  ANALYST: [() => "Small sample.", () => "The truth is somewhere in the middle, as usual.", () => "Good result. The process matters more.", () => "Nice, but check the run differential.", () => "Somebody's due for some regression.", () => "One data point. A fun one."],
};
const REPLY_TO_UPSET: Record<string, Line[]> = {
  OPTIMIST: [() => "Glass half full, friend.", () => "Deep breaths. This team can turn it around.", () => "Long season. Hang in there.", () => "Tomorrow's another game.", () => "Bad nights happen to every team.", () => "Trust it. Better days are coming."],
  DIEHARD: [() => "Real fans stick around for the bad nights too.", () => "Have some faith.", () => "Through thick and thin.", () => "Win or lose, I'm here.", () => "Still wearing the cap tomorrow.", () => "Fair-weather talk. Not from me."],
  ANALYST: [() => "Watch the trend, not the night.", () => "The truth is somewhere in the middle, as usual.", () => "One result barely moves the needle.", () => "Noise, mostly.", () => "Overreaction season, I see.", () => "Check back in a couple of weeks."],
};
/** A fan staying upbeat (or calm) after bad news: the skeptics push back. */
const REPLY_TO_HOPEFUL: Record<string, Line[]> = {
  PESSIMIST: [() => "Must be nice to be this calm.", () => "I admire the optimism. I don't share it.", () => "Sure. If you say so.", () => "Wish I could see it that way."],
  ANGRY: [() => "Easy to say. Harder to watch.", () => "Calm? After that?", () => "No. This one deserves some anger.", () => "How? Genuinely, how?"],
  RIVAL: [() => "Cope.", () => "Keep telling yourself that.", () => "That's the spirit. Lose with a smile.", () => "Adorable."],
  ANALYST: [() => "Optimism isn't a projection.", () => "The underlying numbers aren't quite as kind.", () => "Maybe. The trend says otherwise.", () => "Possible. Not likely, but possible."],
};
/** A rival gloating after a loss: the home fans answer. */
const REPLY_TO_GLOAT: Record<string, Line[]> = {
  DIEHARD: [() => "We'll see who's laughing at the end.", () => "Enjoy it. It won't happen often.", () => "Come back when you've won something.", () => "Bold talk for one game."],
  OPTIMIST: [() => "One game. Relax.", () => "Talk to me after the next series.", () => "Long season, friend.", () => "Cute. See you next time."],
  ANGRY: [() => "Nobody asked you.", () => "Not in the mood. Go away.", () => "Even I don't need to hear it from you.", () => "Get out of here."],
};
/** Someone negative while the news is good: a grumbling fan, or a rival. */
const REPLY_TO_GRUMP: Record<string, { rival: Line[]; fan: Line[] }> = {
  DIEHARD: {
    rival: [() => "Scoreboard.", () => "Mad about it?", () => "Stay mad.", () => "Keep watching."],
    fan: [() => "Can we enjoy a good day for once?", () => "Not today. Today was good.", () => "Some people are never happy.", () => "Smile. It's a good day."],
  },
  OPTIMIST: {
    rival: [() => "Somebody's bitter.", () => "Jealousy is a bad look.", () => "Must be tough watching from over there.", () => "Sounds like someone's worried."],
    fan: [() => "Let us have this one.", () => "Come on, enjoy it.", () => "It's okay to be happy sometimes.", () => "Good day! Take the win."],
  },
};

/** What a line must not repeat: lines already used in this thread, and the poster's own recent lines. */
interface LineGuard {
  used: Set<string>;
  /** The words already posted in this thread. */
  usedText: Set<string>;
  accountId: string;
}

/**
 * Picks a line for an account. Never a line already used in the same thread
 * or one the account posted recently; lines anyone used in the last few days
 * are avoided when possible. Null when nothing fresh is left (no post).
 */
function pickLine(rng: Rng, lines: Line[], s: Situation, w: SocialWorld, prefix: string, guard: LineGuard): { text: string; id: string } | null {
  const own = w.accountRecent?.get(guard.accountId);
  const usable = lines
    .map((f, i) => ({ id: `${prefix}.${i}`, text: f(s, w) }))
    .filter((x): x is { id: string; text: string } => Boolean(x.text && x.text.trim()))
    .filter((x) => !guard.used.has(x.id) && !guard.usedText.has(lineKey(x.text)) && !own?.has(x.id));
  if (!usable.length) return null;
  const fresh = usable.filter((x) => !w.recentTemplates.has(x.id) && !w.recentTexts?.has(lineKey(x.text)));
  return rng.pick(fresh.length ? fresh : usable);
}

function moodBucket(m: number): Bucket {
  return m >= 1.5 ? "great" : m >= 0 ? "good" : m > -1.5 ? "bad" : "awful";
}

/** Fans read things through their archetype; sentiment tilts neutral news. */
function perceivedMood(archetype: string, mood: number, fanSentiment: number): number {
  const tilt = (fanSentiment - 50) / 100; // -0.5 .. 0.5
  switch (archetype) {
    case "OPTIMIST":
      return mood + 0.7;
    case "PESSIMIST":
      return mood - 0.7;
    case "ANGRY":
      return mood - 0.4 + tilt;
    case "OVERREACTOR":
      return mood * 1.6;
    case "RIVAL":
      // Rival lines are keyed by the user team's result already.
      return mood;
    default:
      return mood + tilt * 0.5;
  }
}

function hashtagsFor(s: Situation, w: SocialWorld, rng: Rng): string[] {
  const tags = new Set<string>();
  if (rng.chance(0.55)) tags.add(w.teamName.replace(/[^A-Za-z0-9]/g, ""));
  for (const t of s.tags ?? []) if (rng.chance(0.6)) tags.add(t);
  return Array.from(tags).slice(0, 3);
}

function engagement(rng: Rng, a: SocialAccountInfo, intensity: number): { likes: number; reposts: number } {
  const base = Math.sqrt(a.followers) * (a.reputation / 50) * (0.4 + Math.abs(intensity));
  const likes = Math.max(0, Math.round(base * rng.float(0.4, 2.2)));
  return { likes, reposts: Math.max(0, Math.round(likes * rng.float(0.05, 0.3))) };
}

const FAN_ARCHETYPES = ["DIEHARD", "CASUAL", "ANGRY", "OPTIMIST", "PESSIMIST", "ANALYST", "OVERREACTOR", "HISTORIAN", "RIVAL"];

/** How many fan posts a situation draws, scaled by the fan-intensity slider. */
export function fanPostCount(sig: number, intensity: number, rng: Rng): number {
  const base = sig >= 85 ? rng.int(6, 9) : sig >= 60 ? rng.int(4, 6) : sig >= 40 ? rng.int(2, 4) : rng.int(1, 2);
  return Math.max(0, Math.round(base * (intensity / 60)));
}

/** The line a fan posts about a situation, or null when the archetype has nothing fitting to say. */
const PRESS_REACTIONS: Record<"up" | "down" | "flat", string[]> = {
  up: ["Love this.", "That's the right message.", "Good answer."],
  down: ["Come on.", "Not what I wanted to hear.", "Really?"],
  flat: ["Interesting.", "We'll see.", "Fair enough."],
};

function fanLine(rng: Rng, a: SocialAccountInfo, s: Situation, w: SocialWorld, perceived: number, guard: LineGuard): { text: string; id: string } | null {
  const arch = a.archetype;
  if (s.kind === "PRESS" && s.quote && rng.chance(0.7)) {
    // The manager's words are quoted exactly (shortened at a word boundary, marked with "...").
    const q = s.quote.length > 120 ? `${s.quote.slice(0, 117).replace(/\s+\S*$/, "")}...` : s.quote;
    const tone = perceived >= 0.5 ? "up" : perceived <= -0.5 ? "down" : "flat";
    const line = pickLine(rng, PRESS_REACTIONS[tone].map((r) => () => `${w.managerName}: "${q}" ${r}`), s, w, `press.${tone}`, guard);
    if (line) return line;
  }
  // Rival banks are keyed by the user team's result; everyone else by how they read it.
  const bucket = moodBucket(arch === "RIVAL" ? s.mood : perceived);
  if (s.kind === "GAME") {
    const standout = STANDOUT[arch];
    if (s.player && standout && rng.chance(0.45)) {
      const won = s.mood > 0;
      const line = pickLine(rng, won ? standout.win : standout.loss, s, w, `${arch}.standout.${won ? "win" : "loss"}`, guard);
      if (line) return line;
    }
    const bank = RESULT[arch];
    return bank ? pickLine(rng, bank[bucket], s, w, `${arch}.${bucket}`, guard) : null;
  }
  const lines = kindLines(s.kind, arch, s.mood);
  if ((s.kind === "STREAK" || s.kind === "SKID") && (!lines || !rng.chance(0.7))) {
    // A streak or skid is also the latest result.
    const bank = RESULT[arch];
    return bank ? pickLine(rng, bank[bucket], s, w, `${arch}.${bucket}`, guard) : null;
  }
  return lines ? pickLine(rng, lines, s, w, `${s.kind}.${arch}`, guard) : null;
}

/**
 * What a fan post says about the team, from the archetype and how it read the
 * news. Replies answer the stance, not just the result: an optimist staying
 * upbeat after a loss draws a skeptic, not a pep talk.
 */
type Stance = "happy" | "grump" | "rivalGrump" | "upset" | "hopeful" | "gloat";

function postStance(arch: string, s: Situation, perceived: number): Stance | null {
  if (arch === "RIVAL") return s.mood < 0 ? "gloat" : "rivalGrump";
  if (s.mood < 0) {
    if (arch === "OPTIMIST") return "hopeful";
    // These voices stay steady after an ordinary loss and are hurt by a bad one.
    if (arch === "DIEHARD" || arch === "ANALYST" || arch === "HISTORIAN") return moodBucket(perceived) === "awful" ? "upset" : "hopeful";
    return "upset";
  }
  // Angry and pessimistic fans grumble even through good news.
  if (arch === "ANGRY" || arch === "PESSIMIST") return "grump";
  // Measured voices (an analyst, a historian) don't celebrate; nobody tells them to calm down.
  if (arch === "ANALYST" || arch === "HISTORIAN") return null;
  return perceived > 0 ? "happy" : null;
}

const STANCE_REPLIES: Record<Stance, Record<string, Line[]>> = {
  happy: REPLY_TO_HAPPY,
  hopeful: REPLY_TO_HOPEFUL,
  upset: REPLY_TO_UPSET,
  gloat: REPLY_TO_GLOAT,
  grump: Object.fromEntries(Object.entries(REPLY_TO_GRUMP).map(([k, v]) => [k, v.fan])),
  rivalGrump: Object.fromEntries(Object.entries(REPLY_TO_GRUMP).map(([k, v]) => [k, v.rival])),
};

/** How the poster feels: fans about their team, a rival about the team's bad luck. */
function stanceSentiment(stance: Stance, perceived: number, s: Situation): number {
  switch (stance) {
    case "gloat":
    case "rivalGrump":
      return -s.mood / 2;
    case "hopeful":
      return 0.2;
    default:
      return perceived / 2;
  }
}

export function generatePosts(w: SocialWorld, s: Situation): PostDraft[] {
  const rng = createRng(w.seed, "social", s.key);
  const out: PostDraft[] = [];
  let minute = s.minuteBase ?? 0;
  const byId = new Map(w.accounts.map((a) => [a.id, a]));
  /** Lines used in this thread: no two posts in it say the same thing. */
  const used = new Set<string>();
  const usedText = new Set<string>();
  const guardFor = (accountId: string): LineGuard => ({ used, usedText, accountId });
  const add = (a: SocialAccountInfo, text: string, templateId: string, sentiment: number, parentKey: string | null = null) => {
    const n = out.length + 1;
    const tags = parentKey ? [] : hashtagsFor(s, w, rng);
    const fixed = polishText(text);
    const body = tags.length ? `${fixed} ${tags.map((t) => `#${t}`).join(" ")}` : fixed;
    const { likes, reposts } = engagement(rng, a, sentiment);
    out.push({
      dedupeKey: `post:${s.key}:${n}`,
      accountId: a.id,
      date: s.date,
      minute: (minute += rng.int(2, 25)),
      body,
      parentKey,
      eventId: s.eventId ?? null,
      subjectPlayerId: s.playerId ?? null,
      sentiment: Math.max(-1, Math.min(1, sentiment)),
      likes,
      reposts,
      hashtags: tags,
      templateId,
    });
    used.add(templateId);
    usedText.add(lineKey(fixed));
    w.recentTexts?.add(lineKey(fixed));
    if (!parentKey) w.dayPosts?.set(`${a.id}|${s.date}`, (w.dayPosts.get(`${a.id}|${s.date}`) ?? 0) + 1);
    w.recentTemplates.add(templateId);
    const mine = w.accountRecent?.get(a.id);
    if (mine) mine.add(templateId);
    else w.accountRecent?.set(a.id, new Set([templateId]));
    return out[out.length - 1];
  };

  // Official account: finals and big confirmed news.
  const team = w.accounts.find((a) => a.archetype === "TEAM");
  if (team && s.final) add(team, s.final, "team.final", 0.3 * Math.sign(s.mood));
  if (team && (s.kind === "TRADE" || s.kind === "CLINCH" || s.kind === "CHAMPION") && s.what) add(team, `${s.kind === "TRADE" ? "Roster update: " : ""}${s.what}.`, `team.${s.kind}`, Math.sign(s.mood) * 0.5);

  // Journalist teaser for an article.
  if (s.kind === "ARTICLE" && s.headline && s.authorJournalistId) {
    const j = w.accounts.find((a) => a.journalistId === s.authorJournalistId);
    if (j) add(j, `New: ${s.headline}`, "journalist.teaser", 0);
    return out;
  }

  // Players with a public persona react to their own good moments (generic,
  // no claims about the result).
  if (s.playerId && (s.kind === "PLAYER_UP" || s.kind === "MILESTONE" || s.kind === "FIRST")) {
    const pa = w.accounts.find((a) => a.playerId === s.playerId);
    if (pa && rng.chance(0.6)) {
      const lines: Line[] =
        s.kind === "FIRST"
          ? [() => "Dream come true. Thank you to everyone who got me here.", () => "Never forgetting this one.", () => "Just the beginning. Grateful."]
          : [() => "Grateful. On to the next one.", () => "Couldn't do it without everyone behind me.", () => "Long way to go. Keep stacking days.", () => "Just trying to help the team."];
      const line = pickLine(rng, lines, s, w, s.kind === "FIRST" ? "player.first" : "player.up", guardFor(pa.id));
      if (line) add(pa, line.text, line.id, 0.7);
    }
  }

  // Fans: each chosen account posts at most once per situation, and once a day.
  const fans = w.accounts.filter((a) => FAN_ARCHETYPES.includes(a.archetype) && (a.archetype !== "RIVAL" || !s.opponentId || a.rivalTeamId === s.opponentId || rng.chance(0.3)));
  const fresh = fans.filter((a) => (w.dayPosts?.get(`${a.id}|${s.date}`) ?? 0) === 0);
  const count = Math.min(fresh.length, fanPostCount(s.significance, w.fanIntensity, rng));
  const posted: Array<{ post: PostDraft; stance: Stance | null }> = [];
  for (const a of rng.sample(fresh, count)) {
    const perceived = perceivedMood(a.archetype, s.mood, w.fanSentiment);
    const line = fanLine(rng, a, s, w, perceived, guardFor(a.id));
    if (!line) continue;
    const stance = postStance(a.archetype, s, perceived);
    const sentiment = stance ? stanceSentiment(stance, perceived, s) : a.archetype === "RIVAL" ? -s.mood / 2 : perceived / 2;
    posted.push({ post: add(a, line.text, line.id, sentiment), stance });
  }

  // A reply or two: somebody pushes back. Only on clearly good or bad news
  // (a rumor or a mild note draws no argument).
  if (!REPLY_KINDS.has(s.kind) || Math.abs(s.mood) < 1) return out;
  const replied = new Set<string>(posted.map((p) => p.post.accountId));
  for (const { post: p, stance } of posted.slice(0, 2)) {
    if (!stance || !rng.chance(0.45)) continue;
    const author = byId.get(p.accountId);
    if (!author) continue;
    const bank = STANCE_REPLIES[stance];
    // Nobody answers their own kind (a rival doesn't needle a rival, a pessimist doesn't argue with a pessimist).
    const responders = fans.filter((a) => !replied.has(a.id) && a.id !== author.id && a.archetype !== author.archetype && a.archetype in bank);
    if (!responders.length) continue;
    const r = rng.pick(responders);
    const line = pickLine(rng, bank[r.archetype], s, w, `reply.${stance}.${r.archetype}`, guardFor(r.id));
    if (!line) continue;
    replied.add(r.id);
    // A reply answers the post: it pushes the other way. A rival feels the opposite of the home fans.
    const pushback = stance === "happy" || stance === "hopeful" ? -0.3 : 0.3;
    add(r, `@${author.handle} ${line.text}`, line.id, r.archetype === "RIVAL" ? -Math.sign(s.mood) * 0.3 : pushback, p.dedupeKey);
  }
  return out;
}
