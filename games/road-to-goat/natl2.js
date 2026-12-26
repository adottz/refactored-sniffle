// Road to GOAT: the scenes around your country. The call, the money, the one who talks you round, your mother's radio, the bag of rice.
// Every text comes in five sizes of country (see ntKd in natl.js), and the ones that matter most have their own.

// ---------- the call ----------
const NTC1 = {
  a: () => `${ntN() === 'DOM' ? `809. You know that code. It's an aunt, or it's somebody who says he's your cousin and needs a phone.

It's neither.` : `It's a number you don't know, with a flag in front of it that you do.`}

[{fed1}] "{@hi}. This is {fed}, from the federation." He waits. You wait. "The football one," he says. "We've got one."

There's a rooster on the line, and a motorbike, and somebody selling avocados through a loudspeaker. He's got the list in front of him. It's got twenty-three lines on it, and twenty-two names.

[{fed1}] "Two games," he says. "{nx1}, and then {nx2}. I'll come and get you from the airport myself." He thinks about it. "The car's got a thing with the window. But it drives."

He's holding a pen. You can hear it. He's waiting for you to spell your last name.`,
  u: () => `It doesn't ring. It's a calendar invite: *Connect. 15 min.* You press the green button, and there's four of them in four little windows, all in the same quarter-zip.

[{fed1}] "First of all, huge fans," says the one in the middle. {fed}, player pathways. "We've been tracking you since you were eleven."

Nobody told you. When you were eleven you took two buses to training with your boots in a shopping bag.

[{fed1}] "So what we'd love to do is walk you through your *pathway*," she says.

There's slides. You're on slide three, in a photo you've never seen. On slide six there's a plane with nobody on it. On slide nine there's a number, and they don't stay on slide nine very long.${ntc('USA').tug0 ? `

[{fed1}] "And we saw the news about the other thing," she says. "We don't comment on that. We're just *thrilled* about it."` : ''}

[{fed1}] "Two games this window," she says. "{nx1}, and then {nx2}. What questions do you have for us?"`,
  b: () => `Half past eleven at night. It's the president. Not *a* president, he says. *The* president. Of the federation.

There's about thirty people behind him trying to be quiet.

[{fed1}] "We've seen it," he says. "All of it. The minister's seen it. My wife's seen it, and she doesn't like anybody."

You're one of theirs, he says. He's got the paper. He's been to the street.

[{fed1}] "Do you know what it's like here when we play?" he says. "The shops shut. The *hospital* shuts. Don't get ill. Two games: {nx1}, and then {nx2}."

He puts his hand over the phone. You hear him say your name to them, very slowly, so that nobody gets it wrong.`,
  c: () => `A landline. There's people who still have them.

[{fed1}] "{fed}, technical director," says a man who's rung forty players today, and you're not the last. "You're on the list for {natn}. Twenty-three men, two matches. {nx1}, and then {nx2}. We meet on Monday at noon. If you're there at five past, you've missed it."

There's paper on the other end. He's ticking something.

[{fed1}] "You're allowed to be happy," he says. "Most people are."`,
  d: () => `They don't ring. That's how it works with the big ones. They put a list on a website at noon, and you're on it or you're not.

It's {pal} who finds you. He stands up in the canteen with his phone and reads the whole thing out, top to bottom, like a priest. Twenty-six names. Yours is between a man who's won everything and a man who's got eleven cars.

Then your own phone goes after all.

[{fed1}] "Monday, noon," says a woman who doesn't say who she is until the end. "Black bag, not blue. We've got your measurements. {nx1} first, then {nx2}."

She isn't asking. You get the feeling nobody's ever been asked.`
};
// Third time, and the fourth, which is the last one they have got in them.
const NTC3 = {
  a: `He doesn't say hello. He says, "I'm not ringing about football."

He's ringing about football. He gets there in about four minutes, by way of his knee, the price of diesel, and a cousin of his who lives two streets from where you grew up and says hi.

[{fed1}] "{Nx1}," he says. "Then {nx2}. I'm only saying it because it'd be strange if I didn't." The rooster's got a friend now. You can hear two.`,
  u: `It's a voice note. It's four minutes long. The first three are thank-yous.

[{fed1}] "So I've been asked to *reset the relationship*," says {fed}. "Honestly? I'm in my car. I've got a dog in the back and I've got to pick up a cake. Do you want to come and play soccer or not?"

It's the first normal thing anybody in that building has ever said to you. {Nx1}, she says, and then {nx2}. The dog agrees. You ring back, because you can't leave a dog on read.`,
  b: `There's nobody behind him this time. That's how you know it's serious.

[{fed1}] "I've sent them home," says {fed}. "They can't hear what I'm about to say. I'm about to say *please*." He waits, so that you've got time to work out what that costs. "{Nx1}, and then {nx2}. I've never said it to a player. I said it to a referee once."`,
  c: `He's got a mobile now. He hates it. He's holding it too far away.

[{fed1}] "This is the third time," says {fed}. "There's no box for a third time. I've had to draw one." {Nx1}, and then {nx2}. You can hear the ruler.`,
  d: `She's downstairs. She's in a black car with the engine running, reading something, and she doesn't get out.

The window goes down as far as her eyes.

[{fed1}] "He asked me if you're stupid or if you're expensive," says {fed}. "I said I'd find out." {Nx1}, then {nx2}. The window's waiting to go back up.`
}, NTC4 = {
  a: `There's a letter. A real one, with a stamp on it, and the stamp's got a bird on it. It took five weeks.

*I haven't got any more ways to ask,* it says, in small handwriting. *So this is the last one. {Nx1}, and then {nx2}. If they've been played when you read this, then it's the next two.* At the bottom there's his number, in case you've lost it, and under the number he's drawn a car window.

You ring. He picks up before it's rung.`,
  u: `*Final check-in!* says the invite. There's five of them, and one's a lawyer. You can tell, because he's the only one who isn't smiling.

[{fed1}] "So this is just to *close the loop*," says {fed}. "If it's a no, it's a no, and we celebrate that." She's holding a very small flag. She's forgotten that she's holding it. {Nx1}, and then {nx2}.`,
  b: `It's a video. It's the street, all of it, old women, a dog, a man with half a haircut, and they're standing completely still and looking at you, and nobody's singing.

It goes on for eleven seconds. Then your phone rings.

[{fed1}] "I told them not to say anything," says {fed}. "I told them to just *stand* there." {Nx1}, and then {nx2}.`,
  c: `*Fourth and last request,* it says. It's a letter. There's a second page to it with a line for your signature, and two boxes. *Yes.* *No.*

There's a third box. Somebody's drawn it in by hand, with a ruler, very small, and next to it, it says: *Ring me.*

You ring him. {Nx1}, says {fed}, and then {nx2}. He sounds almost pleased.`,
  d: `Nobody rings this time. There's a box on your doormat, black, with tissue paper in it, and in the tissue paper there's the shirt. It's got your name on it. There's a card, one line, very good handwriting. *Try it on. Then tell me no.*

You try it on. It's only a shirt. You're standing in your hall at eleven at night in *that* shirt when the phone goes.

[{fed1}] "Does it fit?" says {fed}. "{Nx1}, then {nx2}."`
};
// How often they have asked already. Every time has its own way of asking, its own hour and its own name.
const ntK = () => ntS().kk || 0, NTCT = [() => ntBy(NTC1), () => ntBy(NTC2), () => ntBy(NTC3), () => ntBy(NTC4)];
const NTCN = { a: ['Twenty-two names', 'Your line', 'Not about football', 'A stamp with a bird on it'], u: ['Slide nine', 'Circling back', 'The dog in the back', 'Closing the loop'], b: ['The president', 'He said no to the cake', 'Please', 'Eleven seconds'], c: ['Noon, not five past', 'A hole', 'A box for the third time', 'The third box'], d: ['The list', 'Next to the door', 'Stupid or expensive', 'Try it on'] };
const NTCW = { a: ['Tuesday, ten past nine', 'Tuesday, ten past nine again', 'Wednesday, a quarter to ten', 'A letter, five weeks old'], u: ['Tuesday, six in the evening, on your laptop', 'Tuesday, six in the evening, on your laptop', 'Thursday, a voice note', 'Tuesday, six in the evening, for the last time'], b: ['Half past eleven at night', 'Saturday night', 'Ten to midnight', 'A video, just before midnight'], c: ['Tuesday, after training', 'Tuesday, after training', 'Tuesday, after training', 'A letter, registered'], d: ['Thursday, noon, the canteen', 'Thursday, noon', 'Friday, outside your front door', 'Eleven at night, your hall'] };
const NTC2 = {
  a: `It's {fed} again. He's got a new number. He thinks that might've been the problem.

[{fed1}] "I've still got twenty-two names," he says. "I left your line empty. The printer asked me if it's a mistake. I said no, it's an *invitation*."

{nx1}, and then {nx2}. The window in the car's been fixed, he says. It's the other one now.`,
  u: `*Circling back :)* says the invite. There's only two of them this time, and nobody's made slides.

[{fed1}] "So, no pressure," says {fed}. "We just want to keep the door open. We're in *listening mode*."

They listen. You can see them doing it. {Nx1}, says the calendar on the wall behind her, and then {nx2}.`,
  b: `He's ringing from a wedding. You can hear the band.

[{fed1}] "It's my daughter's," says {fed}. "I've come outside. I've said no to the cake. That's how much I want you to say yes."

{Nx1}, and then {nx2}. He's got the list in his suit. He's already shown it to the priest.`,
  c: `The landline.

[{fed1}] "I've got a hole," says {fed}. "The man who had your place has done his knee. He says hello. He says you can have it."

{Nx1}, {nx2}. Monday, noon. He doesn't mention five past this time.`,
  d: `You read it in the paper first: the coach *hasn't closed the door*. He hasn't opened it either. He's just standing next to it.

Then it rings.

[{fed1}] "He's asking once more," says {fed}. "He doesn't do that. I've worked here for nineteen years, and I had to look up how to write it down."

{Nx1}, and then {nx2}.`
};
// ---------- yes ----------
const NTY1 = {
  a: `It goes quiet. Then he puts the phone down on something hard, and you can hear him shouting it across a street. Somebody honks. Somebody honks back.

[{fed1}] "Spell it for me," he says when he's back, out of breath. "The last name. The man at the printing shop puts an accent on everything."

You spell it. He reads it back to you. And then he doesn't hang up. He just stays on the line for a bit, him and the rooster.`,
  u: `All four of them clap. It arrives late, one after the other, like somebody falling down the stairs.

[{fed1}] "Amazing," she says. "*Amazing.* You're going to get a login for the portal."

You'll never once get into the portal.`,
  b: `There's a second of nothing. Then there's thirty people not being quiet any more, and a chair, and something that sounds like a plate.

[{fed1}] "That was a yes," says {fed}, to you, as if you'd want to know. He's crying. "That was a *yes*."`,
  c: `[{fed1}] "Good," he says. You can hear the pen. "Noon."

You wait for something else. There isn't anything else. You stand in the car park with the phone in your hand, and you're an international, and a man in a van wants you to move your car.`,
  d: `[{fed1}] "Of course you will," she says, and there's a click.

{Pal}'s still up on his chair. He's got as far as the goalkeepers. The whole canteen's looking at you, and the woman who does the soup puts a second egg on your plate and doesn't say why.`
};
const NTY2 = {
  a: `[{fed1}] "I know," he says, before you've finished saying it. "I never rubbed you out. I'd written you in pencil, and then I thought, no, and I did it in pen."`,
  u: `[{fed1}] "That is *so* great," says {fed}. "We never stopped believing in the relationship." You can hear her typing your name into something, and something saying *welcome back*.`,
  b: `He doesn't say anything. He holds the phone out of the window. It's night over there, and there's a street, and somebody must've told the street.`,
  c: `[{fed1}] "I've got a space," says {fed}. "It's yours. It was somebody else's for a day. He was very good about it."`,
  d: `[{fed1}] "I'll tell him," she says. And then, in a completely different voice: "My son's got your shirt. Don't do that to me again."`
};
// ---------- the money ----------
const NTP1 = {
  a: `[{fed1}] "A hundred dollars a day," he says. "And the polo shirt."

It's very quiet. Even the rooster's listening.

[{fed1}] "It's a good polo shirt," he says.`,
  u: `The three who aren't {fed1} go very still.

[{fed1}] "*Love* that question," she says. "So it's eight thousand for every game you're on the list, and ten more if we win it. It's the same for everybody. It's the same for the women. It's in the contract." She scrolls. "There's also a barber."`,
  b: `He's proud of the number. That's what makes it hard.

[{fed1}] "Two thousand a game," he says, quietly, so the thirty don't hear. "Don't tell the ones who play here. They get five hundred and a chicken."`,
  c: `[{fed1}] "Five thousand a game, three more for a win," he says. "You get it in the spring." There's the pen again. "They normally wait till the second camp to ask me that."`,
  d: `It's the kind of quiet you get when somebody's dropped a glass in a church.

[{fed1}] "Ten thousand a game," she says. "Most of them give it to a hospital. They like to tell people which one."`
};
const NTPY = { a: [`"I'll do it for the polo shirt"`, `He laughs so hard that he has to put the phone down. You can hear him telling somebody. You can hear the somebody laughing.

[{fed1}] "What size?" he says. "Don't say medium. I've only got medium."`], u: [`"Is the barber any good?"`, `[{fed1}] "He's *incredible*," she says, and it's the first thing she's said all call that wasn't on a slide.

So that's it. That's the thing that did it. In twenty years you'll have to make up something better.`], b: [`"Keep mine. Get them a second chicken."`, `It takes him a moment. Then he says it to the room, and you can hear it going round the room, chicken, *chicken*, and somebody starts to sing.

You don't get the two thousand. You get a photo on Sunday of eleven men holding up a chicken each, and one of them's holding up a second one, for you.`], c: [`"Spring's fine"`, `[{fed1}] "It's late spring," he says. "Some years it's summer." He ticks you. You can hear it's a good clean tick.`], d: [`"Which hospital?"`, `[{fed1}] "You'll pick one," she says. And then, a bit quieter: "Not the one with the horses. Everybody takes the one with the horses."`] };
const NTPN = {
  a: `It takes him a moment.

[{fed1}] "Before breakfast," he says. "What do you *eat*?"

He isn't being funny. He tells you to look after yourself. He tells you the line stays empty, just in case, and then he says goodbye four times, the way they do.`,
  u: `One of the windows goes dark. Then another one.

[{fed1}] "I mean, honestly?" says {fed}. "That's the most American thing anybody's said to me all day."`,
  b: `They're all looking at him, so he has to say it out loud. He says it in a much smaller voice than you did.

Nobody says anything. A chair falls over. Then, a long way back, there's a woman, and you don't need anybody to translate it.`,
  c: `[{fed1}] "There's no box for that," he says. "I'll put *personal*."

You hear him turn the page. There's somebody else on the next page.`,
  d: `[{fed1}] "I see," she says. "I'll say it's your knee."

"There's nothing wrong with my knee," you say.

[{fed1}] "There is now," says {fed}.`
};
// ---------- not now ----------
const NTL1 = {
  a: `[{fed1}] "The club," he says. "Sure. The club." He isn't angry. He's folding something. "They've got two hundred people over there. One of them only does *grass*. I've got twenty-two, and one of those has got a shop."`,
  u: `[{fed1}] "I *hear* that," she says. There's a word for it on slide eleven. "We'll keep the runway warm."`,
  b: `He breathes in. He's working out how to tell thirty people.

[{fed1}] "The next one, then," he says. "Say *the next one*. Say it to them." He holds the phone out. You say it. There's a sort of cheer, the kind you'd give a bus that's nearly there.`,
  c: `[{fed1}] "Then I've got a space," he says. "Tomorrow I won't have one." You hear him turn the page.`,
  d: `[{fed1}] "I'll pass it on," she says. "The last one who said that to him is a postman now. A good one. He brings mine."`
};
const NTH1 = {
  a: `[{fed1}] "Take your time," he says. "The printer shuts on Thursday."`,
  u: `[{fed1}] "Of course," she says. "Take *all* the time you need, until Thursday, noon, Eastern."`,
  b: `[{fed1}] "We'll wait," he says. You get the feeling he means right there, all of them, standing up.`,
  c: `[{fed1}] "Till noon tomorrow," he says. "Then I'm ringing the next name. He always picks up."`,
  d: `There's a long breath.

[{fed1}] "I'll tell him you're in a tunnel," she says. "You've got until tonight."`
};
// ---------- no ----------
const NTW1 = {
  a: `[{fed1}] "Can I ask why?" he says. "There's a box here. I've got to put something in it."`,
  u: `[{fed1}] "And can I ask what's driving that?" All four of them pick up a pen.`,
  b: `The thirty have gone quiet. He must've made a face.

[{fed1}] "Tell me why," he says. "I've got to tell *them*."`,
  c: `[{fed1}] "Reason," he says. It isn't a question. It's a form.`,
  d: `[{fed1}] "No," she says, as if you'd said it in Finnish. "And what do I tell him?"`
};
const NTWM = { a: `You can hear him write it. He's got small handwriting, or it's a big box.

[{fed1}] "Well," he says. "It fits."`, u: NTPN.u, b: NTPN.b, c: NTPN.c, d: NTPN.d };
const NTWO = {
  a: `[{fed1}] "Everybody's waiting for somebody," he says. "${''}They've got a lot of people over there. They'll spell your name right, and they'll forget your birthday."`,
  u: `They look at each other. One of them types it into something.

[{fed1}] "{Oth}," she says, carefully, like a dish she isn't sure she ordered. "OK. *Wow.* OK."`,
  b: `[{fed1}] "Them," he says. Then he says it to the room: "*Them.*" You can hear thirty people breathe in.`,
  c: `[{fed1}] "Then wait," he says. "They'll ring you when they need you. To the minute, I expect."`,
  d: `[{fed1}] "{Oth}," she says. There's a pause in which you can hear her not laughing.`
};
const NTWL = {
  a: `[{fed1}] "It's two planes," he says. "And it's not a bus, it's me." And then: "Look after them, though. Your legs. I mean it."`,
  u: `[{fed1}] "Totally valid," she says. There's a slide about legs. She goes and gets it. It's a good slide.`,
  b: `[{fed1}] "We'd carry you," he says. He asks the room. The room would carry you.`,
  c: `[{fed1}] "Load management," he says, the way you'd say the name of somebody who owes you money. He writes it down.`,
  d: `[{fed1}] "They've all got legs," says {fed}.`
};
const NTWN = {
  a: `[{fed1}] "No," he says. "You don't. But then I've got to make one up, and I'm a terrible liar." He thinks. "I'll put that you're shy."`,
  u: `[{fed1}] "One hundred per cent," she says. "And we respect that." There's a slide for that as well.`,
  b: `[{fed1}] "No," he says. "You don't. But they're going to ask me in the bakery, for the rest of my life."`,
  c: `[{fed1}] "Correct," he says. Click.`,
  d: `[{fed1}] "Nobody does," she says. "That's why it's interesting when somebody won't."`
};
// The same answers, when the call is a different call: she is in her car this time, he has come outside.
const NTR2 = { u: { 2: {
  Y: `The indicator stops.

[{fed1}] "Wait, *really*?" says {fed}. "Hang on. Hang on, I'm pulling over." She pulls over. You hear a door, and then you hear a grown woman scream in a parking lot, and then the door again. "Fantastic," she says. "I'll send over the forms."`,
  P: `[{fed1}] "I haven't got the slide," she says. "I've got a napkin." You hear her looking for it. "Eight thousand a game. Ten more if you win it. And I've got half a granola bar."`,
  PM: `[{fed1}] "Your *likeness*," she says. "That's a different department. They've got much nicer cars." She writes it on the napkin. "Somebody will reach out."`,
  PN: `[{fed1}] "That's my *rent*," says {fed}. "That's my rent and the dog." She isn't angry. She's writing it on the napkin.`,
  L: `[{fed1}] "Club first," she says. "Sure. My mom says that about church." The indicator starts again. "I'll try you in a couple of months."`,
  H: `[{fed1}] "Take your time," she says. "I've got to be at a six-year-old's birthday till five."`,
  W: `[{fed1}] "OK," she says. You can hear the indicator going. "Can I ask why? As a person. Not as a *pathway*."`,
  WM: `There's a red light. It's a long one.

[{fed1}] "Honestly?" says {fed}. "I've got two degrees and I'm holding a cake. I get it."`,
  WO: `[{fed1}] "{Oth}," she says. The dog growls. "He does that," says {fed}. "It's nothing personal."`,
  WL: `[{fed1}] "It *is* a lot of plane," she says. "I did it in July. When I got back I put my shoes in the fridge."`,
  WN: `[{fed1}] "No," she says. "You don't. That's the first thing we've ever agreed on."`
} }, b: {} }, NTRB = {
  P: `[{fed1}] "Two thousand a game," he says, very quietly, although there's nobody there. "The ones who play here get five hundred and a chicken."`,
  PY: [`"Keep mine. Get them a second chicken."`, `It takes him a moment. Then he laughs so hard that a light goes on somewhere. "*Chicken!*" he shouts, up at a window, and somebody shouts it back, and you can hear it going down the street.

You don't get the two thousand. You get a photo on Sunday of eleven men holding up a chicken each, and one of them's holding up a second one, for you.`],
  PM: `[{fed1}] "There's a man," he says. You can hear him looking round first. "He's in rice. He likes to help."`,
  PN: `He says the number again, as if he'd like to hear what you heard.

[{fed1}] "It's everything there is," he says. "I counted it." And then he says goodnight to you, properly, and asks you to say it to your mother.`,
  L: `[{fed1}] "The next one, then," he says. "I'll tell them you said *the next one*. Did you say the next one?"

You say it.

[{fed1}] "I knew you'd said it," says {fed}.`,
  H: `[{fed1}] "I'll wait," he says. "I've got a chair."`,
  W: `He breathes out for a long time.

[{fed1}] "Tell me why," he says. "There's nobody here. You can tell me the real one."`,
  WM: `He's quiet. You'd thought he'd shout.

[{fed1}] "I sold my car for the last trip," says {fed}. He isn't saying it to hurt you. He's only putting it next to yours, so that the two of them can have a look at each other.`,
  WO: `[{fed1}] "Them," he says. He only says it once. "I'm glad nobody else heard that."`,
  WL: `[{fed1}] "I'd carry you," he says. "Me. On my back. I'm sixty-three."`,
  WN: `[{fed1}] "No," he says. "You don't." Somewhere a dog's barking. "I'll tell them the line was bad."`
};
NTR2.b[2] = NTRB; NTR2.b[1] = { ...NTRB, Y: `He doesn't say anything. He must be running, because the band's getting louder. Then it stops, in the middle of a song, and somebody takes a microphone, and you hear your own name bounce off the walls of a place with two hundred people in it.

They'll have forgotten the bride by midnight. She'll tell you so herself, in four years, at an airport.` };
const ntR = (k, o) => { const z = SCNK === 'nt_call' && NTR2[ntKd()]?.[ntS().kk]?.[k]; return z || ntBy(o); };
const RXM = /\b(?:money|cash|paid|pay|pays|bread|bag|dollars?|euros?|salary|cheques?|checks?|broke|rich)\b/i, RXY = /\b(?:yes|yeah|yep|ok(?:ay)?|sure|i'?m in|let'?s go|i'?ll (?:play|come|go|do it)|count me in|deal|call them|ring them|d[aá]le|vamos)\b/i, RXN = /\b(?:no|nah|nope|never|pass|not (?:going|coming|playing|interested)|i'?m good|won'?t|refuse|decline|reject)\b/i, RXL = /\b(?:not now|later|next (?:time|one|year)|club first|focus\w*|too (?:early|soon)|busy|wait)\b/i;
const ntAway = () => ntFar(ntN());
// Why not? The same four reasons for everybody, and five ways of hearing each of them.
const ntWhy = () => [
  [`"I play for money. That's all I do."`, { aura: 4, mor: 2 }, -8, () => ntR('WM', NTWM), { do: () => ntNo(ntN(), 'money'), why: 'You play for money', rx: RXM }],
  [() => `"I'm waiting for {oth}"`, { aura: 2 }, -6, () => ntR('WO', NTWO), { do: () => ntNo(ntN(), 'other'), lk: () => { const o = ntOth(); return !o ? 'Nobody else can call you' : ntc(o).st === 'no' ? 'You said no to them as well' : ''; }, rx: /\b(?:waiting|other (?:one|country|team)|somebody else|someone else)\b/i }],
  [() => ntAway() ? `"It's three planes and a bus. My legs are my job."` : `"I play sixty games a year. My legs are my job."`, { mgr: 2 }, -3, () => ntR('WL', ntAway() ? NTWL : { ...NTWL, a: `[{fed1}] "Sixty," he says. "Our left-back plays nine and complains." And then: "Look after them, though. Your legs. I mean it."` }), { do: () => ntNo(ntN(), 'legs'), rx: /\b(?:legs?|tired|far|flights?|planes?|travel|body|injur\w*|rest)\b/i }],
  [`"I don't have to give you a reason"`, { aura: 3 }, -7, () => ntR('WN', NTWN), { do: () => ntNo(ntN(), 'none'), rx: /\b(?:reason|none of your|my business|because i said|don'?t have to)\b/i }]
];
const ntPay = () => { const z = ntR('PY', NTPY); return [
  [z[0], { mor: 5, fans: 1 }, 8, z[1], { do: () => ntYes(ntN()), why: 'You said yes', rx: RXY }],
  [`"I make that before breakfast. No."`, { aura: 5, mor: 1 }, -9, () => ntR('PN', NTPN), { do: () => ntNo(ntN(), 'money'), why: 'You play for money', rx: /\b(?:no|nah|not enough|joke|breakfast|parking|keep it|that'?s it)\b/i }],
  [() => /[ab]/.test(ntKd()) ? `"Find me a real number and ring me back"` : `"And what do I get for my face?"`, { aura: 2 }, -2, () => ntR('PM', { a: `There's a pause. It isn't a bad pause. It's the pause of a man who's just thought of somebody.

[{fed1}] "I know a man," he says. "He's in rice."`, b: `[{fed1}] "There's a man," he says, slowly. He's lowered his voice, and thirty people lean in. "He's in rice. He likes to help."`, u: `[{fed1}] "Your *likeness*," she says. "That's a different department." She writes something down, and underlines it, and one of the others raises an eyebrow in his little window. "Somebody will reach out."`, c: `[{fed1}] "Your *face*," he says. "I'm the technical director. I do feet." He gives you a number anyway. It isn't his.`, d: `[{fed1}] "Your face," she says, "is on a stamp if you win." She thinks about it. "And there's a bank. There's always a bank."` }), { do: () => { const c = ntc(ntN()); c.st = 'wait'; c.at = prNow(); ntQ(/[ab]/.test(ntKd()) ? 'nt_rice' : 'nt_deal', ntN(), 1); }, rx: /\b(?:more|real number|better offer|raise|double|image|face|sponsor)\b/i }],
  [`"Let me talk to somebody who can count"`, 0, -1, () => ntR('H', NTH1), { do: () => ntThink(), rx: /\b(?:think|agent|talk|call you back|ring you back)\b/i }]
]; };
const ntThink = () => { const n = ntN(), c = ntc(n); c.st = 'wait'; c.at = prNow(); ntS().md = 'think'; if (ch('agent')) ntNowQ('nt_ag', n); else ntQ('nt_dl', n, 1); };
SCF('nt_call', { n: () => NTCN[ntKd()][ntK()], k: 'mates', who: () => fedId(ntN()), bg: () => /[cd]/.test(ntKd()) ? 'carpark' : homeBG(), w: () => NTCW[ntKd()][ntK()], c: () => !/^(in|shut)$/.test(ntc(ntN()).st) }, () => NTCT[ntK()](), () => [
  [() => ntS().my && ntS().my !== ntN() ? `"I'm in. I'll tell the others myself."` : `"I'm in"`, { mor: 6 }, 9, () => ntS().kk ? ntR('Y', NTY2) : ntBy(NTY1), { do: () => ntYes(ntN()), lk: () => ntSwNo(ntN()), why: 'You said yes', rx: RXY }],
  [`"What does it pay?"`, 0, -2, () => [ntR('P', NTP1), ntPay()], { rx: /\b(?:how much|what(?:'s| does| do| is).{0,20}\bpay|the pay|number|money first)\b/i }],
  [`"Not now. The club comes first."`, { mgr: 3 }, -3, () => ntR('L', NTL1), { do: () => ntNo(ntN(), 'late'), why: 'The club comes first', rx: RXL }],
  [`"No"`, 0, -4, () => [ntR('W', NTW1), ntWhy()], { rx: RXN }],
  [`"I'll ring you back"`, 0, 0, () => ntR('H', NTH1), { do: () => ntThink(), rx: /\b(?:think about it|ring you back|call you back|let me think|talk to my)\b/i }]
]);
// You said you would ring back, and there is nobody at your side to say what to do. So he rings you.
SCF('nt_dl', { n: 'One minute to five', k: 'mates', nx: 1, who: () => fedId(ntN()), bg: () => homeBG(), w: () => ntBy({ a: 'Thursday, 4:59', u: 'Thursday, 11:59 Eastern', b: 'Thursday, still up', c: 'Noon', d: 'That night' }), c: () => ntc(ntN()).st === 'wait' }, () => ntBy({
  a: `He rings at nine, and at noon, and at one minute to five.

[{fed1}] "The printer's got his coat on," he says.`, u: `[{fed1}] "Just surfacing this to the top of your inbox!" says the message. It's the fourth one. There's a little clock on it, and the clock's got a minute left.`, b: `They're still standing up. You can hear that they are.

[{fed1}] "We're not hurrying you," says {fed}. "Somebody's fainted, but we're not hurrying you."`, c: `[{fed1}] "It's noon," says {fed}.`, d: `[{fed1}] "You're out of the tunnel," she says. It isn't a question.`
}), () => [
  [`"Print it"`, { mor: 6 }, 8, () => ntBy(NTY1), { do: () => ntYes(ntN()), lk: () => ntSwNo(ntN()), why: 'You said yes', rx: RXY }],
  [`"Let him take his coat off. It's a no."`, 0, -4, () => [ntR('W', NTW1), ntWhy()], { rx: RXN }],
  [`Let it ring`, { mor: -2 }, -8, () => ntBy({ a: `It rings for a long time. Then it stops, and a minute later there's a message. It's a photo of a list. There's twenty-three names on it. The last one's got the same handwriting as the others, only a bit slower.`, b: `It rings, and it rings. In the end it isn't him who hangs up. It's somebody behind him, very gently.`, d: `It rings four times. She's not the kind who does five.` }) || `It rings. Then it doesn't. Somebody on the next page has picked up on the first go.`, { do: () => ntNo(ntN(), 'none', { q: 1 }) }]
]);

// ---------- the one who talks you round ----------
const ntRs = () => ntBy({
  a: [`You'd be the best player they've ever had by Tuesday`, `There's a phone company, a bank and a beer down there, and all they've got for a face is ${NTSP[ntN()] === 'baseball' ? 'baseball players' : 'other sports'}`], u: [`There's three hundred million people in that country with a credit card, and they're looking for a face`, `They've got a World Cup's worth of stadiums and nobody to put on the side of them`], b: [`They'll name a street after you if you *land* safely`, `Somebody always gets bought off the back of a tournament. Somebody's got to be in the window`], c: [`Every scout who matters watches that shirt, because he's too lazy to watch the league`, `Half the bonuses in your next contract start with the word *international*`], d: [`It puts a third on your price. Not because you're better. Because you've been *stamped*`, `Nobody says no to that shirt. So nobody'll believe you did. They'll think you weren't asked`]
});
const ntBack = lead => () => `${tf(lead)}\n\n${tf(ntBy(NTY2))}`, ntStay = why => { const n = ntN(), c = ntc(n); if (c.st === 'wait' || c.st === 'open') ntNo(n, why || 'none', { q: 1 }); };
// What you can still do once your agent has said it. Asked in every version of the argument.
const ntSub = () => [
  [() => `"OK. Ring them."`, { mor: 4 }, 6, ntBack(`{Ags}'s already dialling. {Ags}'s been dialling since the doorbell.`), { do: () => ntYes(ntN()), lk: () => ntSwNo(ntN()), why: 'Your agent talked you round', rx: RXY }],
  [`"Then find me somebody who pays for it. I'll go when there's a deal."`, { aura: 2 }, 4, `{agent} looks at you for a while. You've seen {ago} look at contracts like that.

[{agent}] "That," says {agent}, "is the first sensible thing anybody's said to me all day."

{Ags} takes the pizza box along. {Ags} takes it *home*.`, { do: () => { const c = ntc(ntN()); c.st = 'wait'; c.at = prNow(); ntQ('nt_deal', ntN(), 1); }, rx: /\b(?:deal|sponsor|find (?:me|somebody|someone)|get (?:me )?(?:paid|a deal)|pays? me|money first)\b/i }],
  [`"What do *you* lose if I stay at home?"`, 0, 0, () => [`It's a good question. You can tell by how long {ags} looks at the fridge.

[{agent}] "Forty thousand," says {agent}, to the fridge. "There's a company. {ntb}. {Ntbs}. They want a face for {nat}, and I might've told them they've got one."`, [
    [`"For forty I'll go. Half of it's mine, tonight."`, { cash: 2e4, aura: 2 }, 5, () => `{Ags} does it on {agp} phone, standing up. It's there before {agp} coat's buttoned.

[{agent}] "And they say I'm the bad influence," says {agent}. Then {ags} rings {nat}.

${tf(ntBy(NTY2))}`, { do: () => ntYes(ntN()), lk: () => ntSwNo(ntN()), fact: () => tf('You found out {agent} had already sold your face for {nat}. You took half of the forty thousand and went'), rx: /\b(?:half|forty|my cut|split|mine)\b/i }],
    [`"You sold my face before I'd said yes?"`, { aura: 3, mor: 2 }, -11, `[{agent}] "I sold the *idea* of your face," says {agent}. {Ags} hears it as well. "All right. I'll ring them. I'll tell them the idea's got a mind of its own."

{Ags} doesn't take the coat off, because {ags} never had. {Ags} looks at you from the lift until the doors shut.`, { do: () => ntStay('none'), fact: () => tf('Your agent {agent} had sold your face to a company in {nat} before you had even been asked'), rm: () => tf('sold your face before you said yes') }],
    [`"Then you play for them"`, { mor: 3, aura: 1 }, 3, `{Ags} doesn't want to laugh. It comes out of the nose.

[{agent}] "I'd be terrible," says {agent}. "I'd be *so* terrible." {Ags} does five metres of the hall like somebody marking a winger, with the laptop bag, and nearly takes the lamp with {ago}.

It's still no. But {ags}'s stopped shouting.`, { do: () => ntStay('none') }]
  ]], { rx: /\b(?:what do you|your cut|how much do you|you lose|in it for you)\b/i }],
  [`"You get ten per cent. You don't get a vote."`, { aura: 4 }, -8, `[{agent}] "No," says {agent}. "I don't." {Ags} does the coat up, all the way to the top, although it was never open. "I only get the phone calls."

It's no, then. {Ags} goes down the stairs. There's a lift.`, { do: () => ntStay('none'), rm: () => 'told you that ten per cent isn\'t a vote', rx: RXN }],
  [() => `"Let {oth} know I'm free"`, { aura: 2 }, 3, () => `{agent} stops with one arm in the coat.

[{agent}] "Now you're talking," says {agent}. "I won't *say* it. I'll have lunch with somebody, and I'll be sad about something, and by the coffee they'll have rung you."`, { do: () => { ntStay('other'); const o = ntOth(); if (o) { ntc(o).tug0 = 1; ntS().nxt = { n: o, at: prNow() + 1 }; } }, lk: () => { const o = ntOth(); return !o ? 'Nobody else can call you' : /^(no|in)$/.test(ntc(o).st) || ntc(o).n ? 'They have already rung' : ''; }, rx: /\b(?:other (?:one|country)|let them know|call the other|tell them i'?m free)\b/i }]
];
SCF('nt_ag', { n: () => ntS().md === 'think' ? 'It\'s never quiet on that line' : 'Eleven missed calls', k: 'money', nx: 1, who: 'agent', bg: () => homeBG(), w: () => ntS().md === 'think' ? 'Ten minutes later' : 'The same evening, your door', c: () => !!ch('agent') && !/^(in|shut)$/.test(ntc(ntN()).st) }, () => { const t = ntS().md === 'think', c = ntc(ntN()); return t ? `You put the phone on the table, on speaker, and you tell {agent} the whole thing.

It's quiet on the other end. It's never quiet on the other end.

[{agent}] "Don't say anything to anybody," says {agent}. "I'm in the car." {Ags}'s at your door in nineteen minutes, with the coat still on.

[{agent}] "So {nat} rang," {ags} says. "And you said *I'll ring you back*. Good. That's a good sentence. Now what do you want?"` : `Eleven missed calls. Then the doorbell.

{agent}'s still got the coat on, and the laptop bag, and the face from the time somebody scratched the car.

[{agent}] "I've just had {fed} on the phone," says {agent}. "You said no to a country. Not to a club. To a *country*. And I've got to hear it from {fedx}?"${c.why === 'other' ? `

You say you're waiting for {oth}.

[{agent}] "And you said that *out loud*?" says {agent}. "For *free*?"` : c.why === 'legs' ? `

You say it's your legs.

{Ags} looks at your legs. {Ags} looks at them like a man looking at a house.` : ''}

{Ags} doesn't sit down.`; }, () => [
  [`"I play for money. That's all I do."`, { aura: 3 }, 1, () => [`[{agent}] "*Good*," says {agent}. "Then sit down, because you don't know where it comes from."

There's an old pizza box on the counter. {Ags} turns it over and writes three numbers on the back.

[{agent}] "That's you today. {ntv}. That's you with ten caps. {ntvb}. And that one," and {ags} underlines it until the pen goes through, "is what they paid in July for a kid nobody'd heard of in May, who scored twice at a tournament in June. You think the flag's the opposite of money? It's a *shop window*, with an anthem."

{Ags} puts the pen down.

[{agent}] "And I get ten per cent of that box. So I'm not going to stand here and tell you I'm crying about the flag."`, ntSub()], { rx: RXM }],
  [`"It's my body, and it's my summer"`, { mor: 1 }, 0, () => [`[{agent}] "I had a client once," says {agent}. "He said no at nineteen. It was his body and it was his summer. He had four lovely summers. I've got the photos. It's always the same beach, and he's always holding the phone himself, because everybody he knows is at the tournament."

{Ags} finally takes one arm out of the coat.

[{agent}] "He rang me last year. He wanted a ticket. Not to *play*. A ticket. Row nineteen, he got."`, ntSub()], { rx: /\b(?:my (?:life|body|summer|choice|decision|career)|holiday|vacation|rest|legs|tired)\b/i }],
  [`"You work for me"`, { aura: 4 }, -5, () => [`{agent} takes that one standing up. You can see where it goes in.

[{agent}] "I do," says {agent}. "That's why it's me who's telling you. Everybody else who works for you rang *me* and asked me to do it."`, ntSub()], { rx: /\b(?:work for me|my agent|boss|do your job|fire you|shut up)\b/i }],
  [`"Go on, then. Talk me into it."`, { mor: 1 }, 5, () => { const r = ntRs(); return [`{agent} sits down. {Ags} looks as if {ags}'s been waiting for somebody to say that since about 2011.

[{agent}] "One. ${r[0]}. Two. ${r[1]}. Three." {Ags} stops. "There isn't a three. Three's that one day you'll be forty-one with a bad hip, and some kid's going to ask you who you played for, and you'll say a *club*. And then the kid asks you what country. I've seen it. They *always* ask what country."`, ntSub()]; }, { rx: /\b(?:why|talk me|convince|go on|tell me|explain|reasons?|what would you)\b/i }]
]);
// Nobody at your side. There is always somebody who would like to be.
const ntHire = () => { ntS().agx = agX(); if (!ch('agent')) { const b = BUF.off; BUF.off = 1; addChar({ id: 'agent', n: agX(), role: 'Your agent', d: 'Rang you two days after you said no to a country, and explained what you should have got for it. Ten per cent. Never before nine. An adult.', tr: 58 }); BUF.off = b; prof().agk = 'pro'; fact(`${agX()} is your agent now. It started with a no you gave away for nothing`); } };
const ntSubN = () => [
  [`"Ten per cent?"`, { aura: 1 }, 0, () => [`[{agx}] "Ten per cent," says {agx}. "And I never ring before nine."

You ask for proof. Twenty minutes later it's {fed1} on the line. {Feds} sounds different. {Feds} sounds like somebody who's been *handled*.

[{fed1}] "Whatever you decide," says {fed}, "we'd like to send a car."`, [
    [`"Tell them yes"`, { mor: 5 }, 0, () => tf(ntBy(NTY2)) + `\n\nThen there's a message from a nice voice. *That's one*, it says.`, { do: () => ntYes(ntN()), lk: () => ntSwNo(ntN()), rx: RXY }],
    [`"Tell them no. Properly this time."`, { aura: 3 }, 0, `It takes four days. There's a statement in it, and the word *currently*, and a photo of you looking at a pitch. At the end of it nobody's angry, and two more people have got your number.

[{agx}] "That's how you say no," says {agx}. "It should cost them something to hear it."`, { do: () => { ntStay('late'); ntc(ntN()).m = clamp(ntc(ntN()).m + 12, 0, 100); ntc(ntN()).nx = prNow() + 7; }, rx: RXN }]
  ]], { do: ntHire, rx: /\b(?:ten|per ?cent|how much|your cut|ok|yes|deal|hired?)\b/i }],
  [`"I'll ring them myself. It's a yes."`, { mor: 4 }, 0, ntBack(`You hang up on the nice voice. You ring {fed1}. You do it standing up, you don't know why.`), { do: () => ntYes(ntN()), lk: () => ntSwNo(ntN()), rx: RXY }],
  [`"It's still no. And I still haven't got an agent."`, { aura: 4 }, 0, `[{agx}] "You haven't," says the voice. "But now you know what one sounds like."

The ice again. He's in no hurry. He's the kind who rings back when it's raining.`, { do: () => ntStay('none'), rx: RXN }]
];
SCF('nt_na', { n: 'A nice voice', k: 'money', nx: 1, who: '', bg: 'car', w: 'Two days later', c: () => !ch('agent') && !/^(in|shut)$/.test(ntc(ntN()).st) }, `You don't know the number. It's a nice voice, though. It sounds like it's sitting in a good chair.

[{agx}] "You don't know me," says the voice. "{agxf}. I look after people. I hear you said no to {nat} this week. On your own, on the phone, for nothing."

"Who told you that?" you say.

[{agx}] "{fed} did, asking me for a left-back." There's ice in a glass. "Do you know what people get for saying no, if it's done right? They get a *dinner*. They get a second number. You gave it away like a coat that doesn't fit any more."`, () => [
  [`"What would you have done?"`, 0, 0, () => { const r = ntRs(); return [`[{agx}] "I'd have said *maybe*," says {agx}. "For three weeks. It's the most expensive word in football, and you didn't use it once."

He lets you have that one.

[{agx}] "And then I'd have said yes. ${r[0]}. ${r[1]}. And one day somebody's going to ask you what country you played for, and you'll have to say you were *busy*."`, ntSubN()]; }, { rx: /\b(?:what would|why|explain|convince|how)\b/i }],
  [`"I play for money. That's all I do."`, { aura: 3 }, 0, () => [`[{agx}] "Then you need me more than the others do," says {agx}. "They've got hobbies."

He tells you what ten caps put on a price. He tells you yours, today, to the euro. {Ntv}. He's right. He tells you the other one as well: {ntvb}.

[{agx}] "It's the same legs," he says. "It's only been photographed in front of a flag."`, ntSubN()], { rx: RXM }],
  [`"I don't need an agent"`, { aura: 2 }, 0, `[{agx}] "Nobody does," says the voice. "And everybody's got one. Isn't that funny?"

He leaves you the number. He leaves it twice, slowly, the way you'd talk to a dog.`, { do: () => ntStay('none'), fact: () => `A man called ${agX()} rang about the country you said no to. He wants to be your agent. He left his number twice`, rx: /\b(?:don'?t need|no thanks|bye|hang up|who are you|leave me|fuck off)\b/i }]
]);
