// Road to GOAT: the people you see. Several at once if you like. Every one of them has a job, a phone, an opinion and somewhere else to be.
// Everybody in here is invented and an adult, and so are you: nothing in this file happens before you're eighteen.

// c.rl = { k who they are, st talk|cas|see|cool|ex|old|frd|gone, a affection, h attraction, f frustration, j jealousy (all 0 to 100), n dates so far,
//          x what's been said out loud: 0 nothing, 1 "we're not exclusive", 2 "only you", 3 "it's fine" (it isn't), w what they want, c city, kn the public knows, lie you've lied, ls last seen, lt last text }
const rlLive = c => !!c?.rl && !/^(gone|ex|frd)$/.test(c.rl.st), RL = () => adult() ? S.chat.filter(c => !c.grp && rlLive(c)) : [];
const rlOf = c => c.rl || (c.id === 'love' ? c.rl = { k: 'gen', st: 'see', a: trOf(c), h: 70, f: 0, j: 0, n: 6, x: 2, w: 'more', c: cyClub(), kn: 1, ls: dnow() } : null), rlAll = () => { const l = ch('love'); if (l && adult()) rlOf(l); return RL(); };
function rlx(c, o, why) { const r = rlOf(c); if (!r) return; for (const k of ['a', 'h', 'f', 'j']) if (o[k]) r[k] = clamp((r[k] || 0) + o[k], 0, 100); for (const k of ['x', 'st', 'kn', 'lie', 'sec']) if (o[k] !== undefined) r[k] = o[k]; if (o.t) return trust(c.id, o.t, why); }
const rgOf = c => !c ? 'f' : c.g || (isHer(c) ? 'f' : 'm'), rc = () => ch(S.rid) || S.mt || oD() || RL()[0], rc2 = () => ch(S.rid2) || RL().find(c => c.id !== S.rid), rp = (c, k) => ({ f: { s: 'she', o: 'her', p: 'her' }, m: { s: 'he', o: 'him', p: 'his' } })[rgOf(c)][k], rn = c => c ? c.id ? nm1(c.id) : c.n.split(' ')[0] : 'Somebody';
Object.assign(TK, { r1: () => rn(rc()), r2: () => rn(rc2()), r2s: () => rp(rc2(), 's'), r2o: () => rp(rc2(), 'o'), rls: () => rp(rc(), 's'), rlo: () => rp(rc(), 'o'), rlp: () => rp(rc(), 'p'), Rls: () => cap1(rp(rc(), 's')), Rlo: () => cap1(rp(rc(), 'o')), Rlp: () => cap1(rp(rc(), 'p')), R2s: () => cap1(rp(rc2(), 's')) });

// ---------- who they are ----------
// at where you'd run into them, ct only there, jl how jealous, ju how much they hate being looked at, w wants fun|more|fame|slow, d what the phone says about them, meet and o the first time,
// hi out of nowhere, go after a night, saw when there's a picture of you with somebody, ign when you don't answer, inv asks you out, fin moves on
const RLA = {
  nur: { r: 'Nurse, night shift', at: 'late din', w: 'slow', jl: .4, ju: .8, d: 'Emergency ward, four nights a week. Smells of hand gel. Hates being kept waiting, because somebody\'s always waiting for {rlo}.',
    meet: `The person in front of you in the queue's asleep. Standing up. In scrubs, with a coat on top and a fork in one hand.\n\nThe queue moves. {Rls} doesn't. You could go round.`,
    o: [[`"You're next."`, 2, `{Rls} opens one eye.\n\n[{r1}] "I know," {rls} says. "I could hear it."\n\nYou eat on the same bit of wall. {Rls} had a man in tonight who'd swallowed a key. {Rls} asks what you do, and you say it, and {rls} says "oh, *legs*", the way you'd say it about a car.\n\n{Rls} writes the number on your hand, in pen, very clearly, like a dose.`, /next|wake|you'?re|turn/i], [`Order for both of you`, 1, `When {rls} wakes up there's a paper bag in {rlp} hand.\n\n[{r1}] "How did you know I don't like onions?" {rls} says.\n\nYou didn't. They'd run out. You take the credit, and a phone number.`, /order|buy|pay|both/i], [`Go round`, 0, `You get your food. {Rls} wakes up, sees your back, sees the empty tray.\n\n[{r1}] "That was the *last one*," {rls} says. {Rls}'s been on {rlp} feet for thirteen hours. You offer it. {Rls} looks at it, and at you, and goes home hungry on principle.`, /round|past|skip|go/i]],
    hi: [`just got off. a man thanked me for saving his life and then asked if I was single. he was 84. I said it's complicated`, `do you know what people put in their ears. do you want to know`, `I've got 40 minutes before I fall asleep. entertain me`, `somebody on the ward has your shirt on. I didn't say anything. he's got a bad heart, I didn't want to finish him`], go: [`I slept eleven hours. I don't know what you did but thank you`, `that was nice. I kept waiting for somebody to bleed`],
    saw: [`a patient showed me a photo of you tonight. with somebody. I was holding his drip at the time. I'd like you to picture that`, `nice picture. I was at work.`], ign: [`it's fine. I just work in a place where not answering means something`, `are you alive. professionally speaking`], inv: `I've got {w} off. it happens about as often as a comet. {p}?`, fin: `I've met somebody who's awake in the daytime. I'm not even sad about it. be careful with your knee` },
  mod: { r: 'Model', at: 'club fashion roof gala', w: 'fame', jl: .5, ju: .1, d: 'Forty shoots a year, a flat with nothing in the fridge, and a very exact memory.',
    meet: `{Rls}'s taller than you. {Rls}'s eating chips out of a very small designer handbag. Everybody in the room's pretending not to look at {rlo}, and {rls}'s pretending not to notice, and the chips are getting cold.\n\n[{r1}] "If you tell anybody," {rls} says, "I'll say they were yours."`,
    o: [[`"They ARE mine. Give them back."`, 2, `{Rls} thinks about it. {Rls} gives you one. One.\n\n[{r1}] "That's a loan," {rls} says.\n\nAt four in the morning you're on a kerb, and {rls}'s got {rlp} shoes in {rlp} hand, and {rls}'s telling you what {rls} earned at nineteen and what {rls} was left with. You swap numbers. {Rls} saves you as *Chips.*`, /mine|give|back|share/i], [`"You're the most beautiful person in here."`, 0, `[{r1}] "I know," {rls} says. {Rls} isn't being vain. {Rls} looks tired. "It's my *job*. Would you like it if I told you you'd got lovely shins?"\n\nThe bag shuts. It's got a very small, very expensive click.`, /beautiful|pretty|hot|gorgeous|look/i], [`Fetch some ketchup`, 2, `It takes you nine minutes and forty euros to get a sachet of ketchup in a place like this. You put it down next to the bag without a word.\n\n{Rls} looks at it the way people look at flowers.\n\n[{r1}] "Who *are* you?" {rls} says. {Rls} really wants to know.`, /ketchup|sauce|fetch|get/i]],
    hi: [`they've put me in a fridge. it's a real fridge. it's *concept*. how's your day`, `a man just told me to look hungrier. I haven't eaten since Tuesday, Marco`, `I'm in an airport. ask me which one. I don't know either`, `my face is on a bus and the bus is stuck behind my taxi. I can't get away from me`], go: [`you didn't take one photo of me all night. I noticed. thank you`, `I've got a 6am call and your jacket. one of those is your fault`],
    saw: [`she's pretty. shoes are last season but she's pretty`, `so there's a picture. I've been in enough of them to know when somebody's standing *that* close`], ign: [`I've got 2 million people who answer me in four seconds. you're refreshing. stop being refreshing`, `hello? is this the man with the shins`], inv: `I'm in town {w}. I don't want a party. I want {p} and nobody talking about my skin`, fin: `I'm seeing a dentist now. not like that. well, like that. he's very normal. I'd like to try normal` },
  law: { r: 'Law student, bar job at night', at: 'roof club din', w: 'more', jl: .3, ju: .6, d: 'Criminal law, third year. Pours your drink and reads your contract upside down while doing it.',
    meet: `{Rls}'s behind the bar with a book open under the counter. It's got more yellow in it than white. A guy in a suit's snapping his fingers at {rlo}.\n\n[{r1}] "He's snapping," {rls} says to you, without looking up. "Under section nine I can drown him."`,
    o: [[`"What do I get if I hold his legs?"`, 2, `[{r1}] "Accessory. Three to five," {rls} says. "Two with good behaviour."\n\n"I'm never good."\n\n{Rls} looks up. It's worth the wait.\n\nWhen the place shuts {rls} asks you questions off a card till six in the morning. You now know what *mens rea* means. You've got {rlp} number, and the wrong idea about property law.`, /legs|hold|help|accomplice/i], [`Tell the guy to stop snapping`, 1, `[{r1}] "I had it," {rls} says when he's gone.\n\n"I know."\n\n[{r1}] "I've *always* got it."\n\nBut there's a drink in front of you that you didn't order. Under it there's a beer mat. There's a number on the beer mat, and *do NOT rescue me again.*`, /stop|tell|leave|respect/i], [`Snap your fingers as well. For a joke.`, 0, `It isn't a joke yet when it lands. {Rls} looks at your fingers till you put them away.\n\nYour drink takes forty minutes. It's got something in it. It's just salt. It's so much salt.`, /snap|joke/i]],
    hi: [`did you know that you can't legally sell a haunted house without saying so. thinking of you`, `I read your contract. the bit that was in the paper. whoever did clause 11 should be in prison`, `exam in nine hours. tell me something stupid so I stop crying`, `a man tipped me with a business card tonight. a BUSINESS card`], go: [`objection. you left. (I'm hilarious. I'm so tired.)`, `I failed to study because of you. I'm billing you for it one day`],
    saw: [`exhibit A: a photo. exhibit B: your FACE in the photo. the defence may speak`, `I'm not angry. I'm just writing everything down with dates`], ign: [`silence can be taken as an admission. just so you know`, `four days. in some countries that's abandonment`], inv: `nobody's got an exam {w}. {p}? I'll pay for mine. it's a thing I've got`, fin: `I'm closing the file. no hard feelings. you'll need a good lawyer one day and I'm going to be SO expensive` },
  dj: { r: 'DJ', at: 'club home beach', w: 'fun', jl: .15, ju: .4, d: 'Sleeps from eight to four. Knows every door in the city, and most of the men on them.',
    meet: `You've been leaning on something for ten minutes. It turns out that it's a speaker, and it turns out that the person behind it wants it back.\n\n[{r1}] "You've got no rhythm," {rls} shouts, with one headphone on. "I've been *watching*. It's incredible. It's like a horse on a stair."`,
    o: [[`"Then teach me."`, 2, `{Rls} pulls you behind the desk by the belt. {Rls} puts the other headphone on you. There's only that, then: one click, over and over, in the middle of all that noise.\n\n[{r1}] "That's all it is," {rls} says into your neck. "Find the click. Shut up. Wait."\n\nYou hold down one button for four thousand people. It's the best thing you've done with your hands all year. {Rls} puts {rlp} number in as *CLICK.*`, /teach|show|learn/i], [`Dance worse. On purpose.`, 1, `You give {rlo} the horse. You give {rlo} the *stairs*. {Rls} has to turn round with {rlp} back to four thousand people, because {rls}'s laughing and you're not supposed to do that in {rlp} job.\n\n{Rls} throws something at you. It's a cable tie with a phone number round it.`, /dance|worse|horse|joke/i], [`Ask for a song`, 0, `{Rls} looks at you for as long as it takes for the song that's playing to finish.\n\n[{r1}] "Security," {rls} says into the microphone. {Rls}'s joking. The security guy doesn't know that.`, /song|request|play/i]],
    hi: [`it's 4pm good MORNING`, `a groom asked me for a slow one and then he left his own wedding. I played the whole thing. it's 9 minutes`, `somebody's dog is asleep on my decks and I'm not going to move it. this is a dog party now`, `I've made a track out of your voicemail. it's quite good. you sound like a sad lift`], go: [`you snore on the beat btw`, `last night was a 128. solid. no notes`],
    saw: [`I saw you two from the booth. you can't dance with her either lol`, `cute photo. who's that. do I play at her wedding or what`], ign: [`ok ghost 👻`, `I'm not chasing. I've got a set`], inv: `I'm playing {w}, {p}. come stand behind the desk and don't TOUCH anything`, fin: `I'm moving to Lisbon with a drummer. I KNOW. don't. it was fun, horse` },
  dan: { r: 'Dancer. Teaches kids on Saturdays', at: 'club walk carnival late beach', ct: ['sdo', 'nyc', 'mia'], fx: 'sdo', w: 'fun', jl: .7, ju: .3, vo: 'dr', d: 'From Los Mina. Three brothers, all of them called Junior. Says exactly what {rls} thinks, at the volume {rls} thinks it.',
    meet: `[{r1}] "You're standing like a *tourist*," says somebody behind you.\n\n{Rls}'s got a towel round {rlp} neck and a plastic cup, and {rls}'s looking at your hips as if they'd been put in the wrong way.\n\n[{r1}] "You're *Dominican*? With THAT? No. No, mi amor. Who raised you? A bank?"`,
    o: [[`Put the cup down for {rlo}, and hold out your hand`, 2, `It's four minutes. {Rls} leads. {Rls} moves you about like furniture. By the end there's a circle, and an old man's banging a table, and something in your back that's been shut since you were about eleven's come open.\n\n[{r1}] "OK," {rls} says. {Rls}'s hardly breathing. "It's *in* there. It's very far down. Call me."`, /hand|dance|cup|yes/i], [`"My mother did her best."`, 1, `{Rls} puts {rlp} hand on {rlp} heart. {Rls}'s stopped laughing.\n\n[{r1}] "I take it back about the mother," {rls} says. "Never about the hips."\n\n{Rls} makes you phone her. Right then. The two of them talk for eleven minutes. You're not in the conversation. At the end you've got a number, and an aunt you didn't know about.`, /mother|mom|best/i], [`"I play for millions with these hips."`, 0, `[{r1}] "And they still sold them to you *stiff*," {rls} says, and the whole corner goes up.\n\n{Rls} dances off backwards, looking straight at you, with a delivery boy who earns four hundred pesos a day and has got everything you haven't.`, /million|money|play|pay/i]],
    hi: [`oye. eat something. I dreamed you were thin`, `one of my little ones asked me if you're real. I said not very`, `the power's gone again. I'm on the roof. there's a moon. you're missing it, that's your problem`, `my brother says you should've passed. I said don't talk about his work at my table. but you should've passed`], go: [`you left your chain on my chair. my nephew's wearing it. he's four. he looks better`, `mi amor your FEET. we've got work to do`],
    saw: [`AND WHO IS THAT. no, no, tell me. slowly. I've got time and I've got a bus ticket`, `I'm not jealous. my brother's jealous. all three of them`], ign: [`did you die. because if you didn't die you're about to`, `ah ok. ok. so that's how it is. OK`], inv: `{w}. {p}. put on shoes you can turn in. I'm not asking`, fin: `I've got a boyfriend now. he's got a moto and no money and he calls me when he says he's going to. bendición` },
  fly: { r: 'Cabin crew, long haul', at: 'late roof din walk', w: 'fun', jl: .2, ju: .5, d: 'In your city two nights a week, and nobody knows which two. Can sleep anywhere, and leave anywhere.',
    meet: `You know {rlo} from somewhere. It takes you a minute. It's the voice.\n\n[{r1}] "*In the unlikely event*," {rls} says when {rls} sees you working it out. {Rls} does the arms as well, both exits. "Seat 2A. You asked for tomato juice, and you slept with your mouth open from Newfoundland."`,
    o: [[`"Did I say anything?"`, 2, `[{r1}] "You said 'offside'," says {r1}. "Twice. And then somebody's name." {Rls} doesn't tell you which one. {Rls} *enjoys* not telling you.\n\nYou get till five. {Rls} knows how to say goodbye in eleven languages, and {rls} says {rls}'s never once been good at it. Then {rls} looks at {rlp} watch and goes, just like that, with one small wheeled bag. There's a number on your napkin, and a list of dates.`, /say|asleep|sleep|name/i], [`Do the arms back`, 1, `You do both exits and the oxygen mask. You do *your own mask first*. {Rls} watches with a professional face.\n\n[{r1}] "You forgot the whistle," {rls} says. "There's a light and a whistle for attracting attention."\n\nYou whistle. It attracts attention.`, /arms|exit|mask|joke/i], [`"I'd have remembered you."`, 0, `[{r1}] "You didn't, though," {rls} says, quite kindly. "Nobody does. We've got the same hair on purpose."\n\n{Rls} pats your hand. {Rls}'s got a 6.40.`, /remember|forget|know you/i]],
    hi: [`Newark. 11 degrees. a man tried to bring a live lobster`, `I'm on the ground for 19 hours. is that anything to you`, `turbulence over the Azores. a nun held my hand. I'M the one with the uniform`, `can you see a plane right now. that might be me. wave`], go: [`I woke up and for four seconds I knew which country I was in. new record`, `left at 5. you were asleep. you said offside again`],
    saw: [`you're in the seat pocket. page 41. with somebody. I've had to look at it for eight hours`, `it's in the inflight magazine babe. all 280 of them have seen it`], ign: [`I've got a roster. you've got a phone. meet me halfway`, `ok. cabin crew, arm doors`], inv: `I land {w}. I leave the day after. {p}, or I'll go to bed like a decent person`, fin: `they've given me the Asia route. I said yes before I'd thought about you, and then I thought about you, and it was still yes. x` },
  tat: { r: 'Tattoo artist', at: 'cage late walk gymb shop', w: 'slow', jl: .35, ju: .9, d: 'No television. Thinks you do "something with sport". Has never googled you, and you\'d like it to stay that way.',
    meet: `Somebody's drawing you. It's on the back of a receipt, and {rls}'s not hiding it. {Rls}'s got ink up to both elbows.\n\n[{r1}] "Keep your chin there," {rls} says. "You've got a really sad jaw. What do you do, are you in *insurance*?"`,
    o: [[`"Sort of. Risk."`, 2, `[{r1}] "I *knew* it," {rls} says.\n\nYou're an insurance man for three hours. You've never been so interesting. {Rls} asks you what the worst thing is that you've ever had to pay out for, and you think about it, and you tell {rlo} something true.\n\nYou get the receipt. On the front it says one coffee. On the back it's you, a bit sadder than you'd like, and a number.`, /risk|sort of|yes|insurance/i], [`"I'm a footballer."`, 1, `[{r1}] "What, all *day*?" says {r1}.\n\nNobody's asked you that before.\n\n{Rls} gives you the drawing. {Rls} doesn't ask for a photo, a ticket or a shirt. {Rls} asks if it hurts, and {rls} means all of it.`, /footballer|soccer|play|truth/i], [`Ask what {rls}'d charge for it`, 0, `[{r1}] "Oh," {rls} says. {Rls} looks at the drawing and tears it up, not angrily, along the fold. "You're one of *those*."`, /charge|buy|how much|pay/i]],
    hi: [`did a whole back today. eleven hours. it's a map of a place that isn't there`, `a boy came in and wanted your face on his leg. I said who's that. he CRIED. what do you DO`, `the cat's had four kittens in the ink drawer. one of them's blue`, `I looked at the moon and it looked like your jaw`], go: [`I drew you asleep. you look less like insurance`, `stay longer next time. I'd only done one ear`],
    saw: [`a customer had you on his phone. you and a person. you were smiling the way you do. I hadn't known that was the way you do it with everyone`, `I don't mind. I just wish you'd said it before a man with a skull on his neck did`], ign: [`the kitten's opened its eyes. thought you'd want to know. apparently not`, `I'm not good at waiting. I ink things`], inv: `{w}? {p}. no phones. I'll draw on the tablecloth`, fin: `I've started drawing somebody else. I wanted to say it before you saw it on a wall` },
  inf: { r: 'Creator. 1.4 million followers', at: 'club roof beach shop fashion streams', w: 'fame', jl: .55, ju: 0, d: 'Films {rlp} breakfast. Is much cleverer than the breakfast. Nothing happens to {rlo} by accident.',
    meet: `[{r1}] "Don't move," says {r1}. "The *light*."\n\nThere's a phone twenty centimetres from your face. {Rls} hasn't said hello. {Rls} looks at the screen, tilts {rlp} head and shows you. It's the best picture anybody's ever taken of you.\n\n[{r1}] "So," {rls} says. "Do I post it, or do you owe me one?"`,
    o: [[`"I owe you one."`, 2, `The thumb stays where it is for a second. Then {rls} deletes it, in front of you, and out of the bin as well.\n\n[{r1}] "Nobody says that," {rls} says. "Everybody says post it."\n\n{Rls} puts the phone in {rlp} bag, and it's like somebody's turned a machine off. {Rls}'s *funny* without it. {Rls} takes your number down on paper.`, /owe|don'?t|delete|no/i], [`"Post it."`, 1, `It takes four seconds. It takes nine more for your own phone to start.\n\n[{r1}] "Six hundred thousand by midnight," {rls} says. "Eight if we stand closer." {Rls} stands closer.\n\nYou get a number. Everybody else gets the picture.`, /post|yes|go on|fine/i], [`Take {rlp} phone and turn it round`, 1, `You take one of {rlo}, laughing, with something in {rlp} teeth. {Rls} goes white under all that.\n\n[{r1}] "If you post that I'll *end* you," {rls} says. Then {rls} looks at it again. "Send it to me, though."`, /take|phone|turn|her/i]],
    hi: [`I've eaten the same croissant nine times today. it's not even a croissant any more it's a colleague`, `my mum called me by my username`, `they want to know who the hand in my story belongs to. 40 thousand of them. it's my BROTHER'S hand`, `off camera: I'm tired and I want soup`], go: [`I didn't post anything last night. I want you to understand what that COST me`, `you've got good knees. on screen. and generally`],
    saw: [`she's got 11k followers. ELEVEN. I'm not saying anything. I'm just reading the number out`, `I've seen it, my followers have seen it, my GRAN'S seen it. so what's the caption, babe`], ign: [`seen 21:14. I LIVE on this app, I know what seen means`, `ok I'm going to post a song lyric now and you'll know`], inv: `{p}, {w}? no filming. ok ONE. ok we'll talk about it there`, fin: `so I'm launching a relationship on Thursday. with somebody else. I wanted you to hear it before the trailer` },
  phy: { r: () => `Physio at ${rivalOf(S.club) ? tname(rivalOf(S.club)) : 'a rival club'}`, at: 'late gymb walk din', only: 1, w: 'slow', jl: .3, ju: 1, d: 'Works for the other lot. If anybody finds out, one of you loses a job, and it isn\'t you.',
    meet: () => `[{r1}] "Your left hamstring's shorter than your right," says somebody next to you, eating.\n\nYou look round. {Rls}'s got a coat buttoned right up, and at the neck, where the button's come open, there's a bit of a crest. It's ${rivalOf(S.club) ? tname(rivalOf(S.club)) : 'the other lot'}'s. {Rls} sees you see it. {Rls} does the button up.\n\n[{r1}] "You didn't see that," {rls} says.`,
    o: [[`"See what? My hamstring?"`, 2, `{Rls}'s got a laugh that {rls} tries to keep in, and it comes out of {rlp} nose.\n\nYou walk for an hour with four metres between you, like two spies who've been told off. At the corner {rls} stops.\n\n[{r1}] "This is a very bad idea," {rls} says. "What's your number?"`, /what|see|nothing|hamstring/i], [`"So who's injured at yours?"`, 0, `The face shuts like a door.\n\n[{r1}] "There it is," says {r1}. "Four minutes. I'd given you ten." {Rls} picks up {rlp} tray, and stops. "Stretch it," {rls} says. "The left one. I'm not a monster."`, /who|injured|tell|secret/i], [`"Which exercise fixes it?"`, 1, `{Rls} shows you, there, against a wall, at that hour, with people walking past. It hurts like hell. It works.\n\n[{r1}] "Every morning. Two minutes," {rls} says. "And if we beat you in the spring, it wasn't me."`, /exercise|fix|show|how/i]],
    hi: [`did you stretch it. the LEFT one`, `I had my hands on your next opponent's calf today. that's all I'm saying. it's a calf`, `they put your picture up in the meeting. I had to write down your weaknesses. I left one out`, `a man at work called you a word today. I dug my thumb in. nobody can prove it`], go: [`wipe this chat. I'm serious. and also: hi`, `I went to work smelling of your kitchen. I said it was a new cream`],
    saw: [`I can't even be angry out loud. do you know what that's like. I was in the staff canteen`, `well. at least nobody'd ever think it was me`], ign: [`fine. safer. (it isn't fine)`, `I check your phone's still on by looking at your warm-ups. that's not healthy is it`], inv: `{p}, {w}. you go in first. I'll come eleven minutes later. wear a hat`, fin: `they've offered me the head job. I can't have a secret and that job. I picked the job. you'd have picked the job` },
  jou: { r: 'Reporter. Real newspaper', at: 'din roof late', w: 'more', jl: .35, ju: .9, d: 'Investigations desk. Isn\'t allowed to write about you, and isn\'t allowed to tell anybody why.',
    meet: `There's one seat left, and it's opposite {rlo}. There's a recorder on the table. {Rls} sees you look at it. {Rls} picks it up, takes out the batteries and lines them up next to the salt.\n\n[{r1}] "I do ministers," {rls} says. "And a man with eleven petrol stations. You're not interesting enough. Sit down."`,
    o: [[`"What did the man with the petrol stations do?"`, 2, `Nobody asks. You can see it. {Rls} looks left, looks right, leans over the table, and it takes an hour and it's *better than any film*.\n\n[{r1}] "You listen," {rls} says at the end. {Rls} sounds suspicious about it. "Footballers don't listen."\n\n{Rls} gives you a card. {Rls} crosses out the paper's number, and writes another one.`, /what|petrol|story|tell/i], [`"Off the record?"`, 1, `[{r1}] "Nothing's off the record until I say it is," says {r1}. {Rls} moves the batteries one centimetre further away. "It's off the record."\n\nYou talk. It's strange, saying things to somebody who knows how to spell.`, /record|off|quote/i], [`Eat standing up`, 0, `You eat at the bar with your back to {rlo}. When you turn round {rls}'s gone. The batteries are still there. There's a note under them. *Paranoid suits you. It doesn't last, though.*`, /stand|leave|no|bar/i]],
    hi: [`I've been sitting outside a car wash for nine hours. ask me anything`, `my editor wants 800 words on you. I said I had a conflict. he asked what kind. I said dental`, `I got a source to cry today. I bought him a sandwich after. am I a bad person`, `there's a typo in your statement. "defiantly". you meant definitely. or you didn't`], go: [`none of last night is for publication. most of it's unprintable`, `I looked you up when I got home. I'd held out for so long`],
    saw: [`the picture desk's got you and a friend. I had to stand there and say "crop it tighter"`, `I got sent a photo of you today. at WORK. to VERIFY. I verified it`], ign: [`no comment? that's what we're doing?`, `I'll put: "did not respond to several requests"`], inv: `{w}, {p}. the table in the corner, no windows. I'll explain never`, fin: `there's a story coming with your club in it, and I'm going to write it, so I can't do this. I'd have liked to do this` },
  act: { r: 'Actor. Just about famous', at: 'roof film awards gala club', ct: ['la', 'lon', 'can', 'mad', 'mil', 'par', 'nyc'], w: 'fame', jl: .45, ju: .2, d: 'Died in the second episode of something everybody\'s seen. Is funny about it. Isn\'t *that* funny about it.',
    meet: `[{r1}] "You've seen me," {rls} says. "Go on. I'll wait."\n\nYou have. You *have*. {Rls}'s got the kind of face that's always just behind your tongue. {Rls} rolls {rlp} eyes back, slides down the wall and lies there with one arm out.`,
    o: [[`"You're the one who gets eaten!"`, 2, `[{r1}] "EATEN!" shouts {r1} from the floor. "Season one, episode two! By the *eel*!"\n\nPeople are looking. {Rls} takes a bow lying down.\n\nYou find out that they don't pay you much for being eaten. You find out that the eel was a man called Gary. You find out that {rls} says lines in {rlp} sleep, and that nobody's ever stayed long enough to say the next one.`, /eaten|eel|episode|show|series/i], [`Lie down next to {rlo}`, 2, `The ceiling's quite nice. Nobody ever sees it.\n\n[{r1}] "What did *you* die of?" says {r1} after a bit.\n\n"Away game."\n\nYou lie there for a quarter of an hour. Waiters step over you. It's the best conversation either of you's had all week.`, /lie|down|floor|next/i], [`"No idea. Sorry."`, 0, `[{r1}] "No, no. *No*. It's good for me," {rls} says, getting up. {Rls} brushes off {rlp} knees for rather a long time. "It's very, very good for me."`, /no|idea|sorry|don'?t know/i]],
    hi: [`I've got an audition for "woman or man at bus stop". I've been practising. I'm *devastating* at a bus stop`, `they've offered me the eel's cousin`, `ran my lines with the plumber. he was better. he got emotional`, `I got recognised! by a man who thought I was his nurse!`], go: [`that was a good scene. I'd have cut the kebab`, `I told my agent about you. I said "nobody". my agent said "oh no"`],
    saw: [`I'm an ACTOR. I know a real smile. that was a real smile. who's directing you`, `lovely photo! gorgeous! I'm fine! that's me being fine! I'm *very* good`], ign: [`"and then he never wrote again." end of season one`, `is this a pause or is this the end. they feel the same from in here`], inv: `{w}! {p}! I'll be myself. or I can be somebody else, I've got a list`, fin: `I got the part. four months in New Zealand. I cried, and then I noticed I was watching myself cry. goodbye, away game` },
  nie: { r: 'The owner\'s niece', at: 'din gala boat casino art', w: 'fun', jl: .4, ju: .6, d: 'Twenty-nine. Runs the family\'s art collection, and most of the family. Everybody at the club\'s scared of {rlo} except {rlp} uncle, who should be.',
    meet: () => `[{r1}] "My uncle bought you," {rls} says. {Rls}'s holding two glasses, and one's for you. "I've been wanting to look at the receipt."\n\nIt takes you a second. You've seen that nose. It's upstairs at the club, in oil, in a gold frame.`,
    o: [[`"Is there a returns policy?"`, 2, `[{r1}] "Twenty-eight days," {rls} says. "You're past it." {Rls} clinks your glass. "We'd have to sell you at a loss."\n\nBy the end of the night you know which director steals the biscuits, and which one steals. {Rls} puts {rlp} number in your phone under *Accounts Dept.*\n\n[{r1}] "If he asks, we talked about *sculpture*," {rls} says.`, /return|refund|policy|receipt/i], [`Take the glass. Say thank you. Leave.`, 0, `It's the clever thing to do. Every sensible bone in your body says so, and you've got a contract with most of them.\n\n[{r1}] "He *said* you were careful," says a voice behind you. It isn't a compliment.`, /leave|thank|careful|no/i], [`"He got a bargain."`, 1, `[{r1}] "That's what the last one said," {rls} says. "He's in Bursa now."\n\nBut {rls}'s smiling, with one side. {Rls} takes your phone out of your jacket as if it was hers, types something in it, and puts it back.`.replace('was hers', 'was {rlp} own'), /bargain|cheap|worth/i]],
    hi: [`lunch with my uncle. he said your name and I said "who?" and I was WONDERFUL`, `I've bought a painting of nothing. it's enormous. I need somebody with a van and no questions`, `the board's meeting. they're talking about you. I'm in the room as "the art person"`, `do you want to know what you're worth this month or shall I let you sleep`], go: [`I had to climb over a gate at 6am in heels. I haven't felt this young since I WAS`, `nobody knows. the driver knows. I pay the driver`],
    saw: [`my uncle put a newspaper down in front of me at breakfast. he doesn't KNOW. he just wanted the crossword. you were on the back of the crossword`, `she's sweet. does she know who signs your cheques? does she know who has breakfast with him?`], ign: [`people don't not answer me. it's quite interesting. I don't like it`, `shall I send it on headed paper`], inv: `my driver's got {w} off. nobody'd know. {p}`, fin: `I'm getting married. it's half love, half a shipping company. don't come. well. come, and stand at the back` },
  old: { r: () => `From ${homeName().replace(/^The /, 'the ')}. From before`, at: '', w: 'more', jl: .5, ju: .5, d: 'You signed, you left, and you didn\'t ring. {Rls} remembers the number of days.', hi: [`they're knocking down the wall. OUR wall. thought you'd want to know`, `your mom looked good at the market. she asked me if I'm eating. she ALWAYS asks me if I'm eating`, `I passed the exam. nobody else would get why that's funny. you would`, `somebody's kid was wearing your shirt on the 4 train and I nearly said something. what would I even say`], go: [`that wasn't fair. you can't just be the same`, `I'm going to be normal about this. starting tomorrow`],
    saw: [`she's pretty. everybody sent it to me. EVERYBODY. your aunt sent it to me`, `I had you first is what I'd say, if I was somebody who said things like that`], ign: [`you're doing it again. the thing you did`, `I counted last time. I'm not counting this time. it's four`], inv: `you're home {w} right. {p}. like people`, fin: `I'm seeing Danny. yes. THAT Danny. he stayed. I'm not saying it to hurt you. ok I'm saying it a bit to hurt you` },
  gen: { r: '', at: '', w: 'more', jl: .5, ju: .5, d: '', hi: [`what are you doing. I'm doing nothing. do nothing with me`, `I made too much food. I always make too much food. who am I cooking for, an army?`, `your side of the bed's cold. I put the laundry on it`], go: [`I had a good time. don't get used to me saying it`, `we should do that more. before it gets weird again`], saw: [`there's a picture. I'm looking at it. you've got until I've finished my coffee`, `do you want to tell me, or do you want me to keep reading`], ign: [`hello? I LIVE with you. sort of`, `you're online. I can see you being online`], inv: `{p}, {w}. just us. I mean it. just US`, fin: `I can't do this any more. I've written it nine different ways and this is the shortest` }
};
const RLK = Object.keys(RLA).filter(k => RLA[k].at), RLP = ct => ({ mad: 'es', bcn: 'es', ibz: 'es', sdo: 'es', nyc: 'en', la: 'en', lv: 'en', mia: 'es', lon: 'en', dxb: 'ar', par: 'fr', mco: 'fr', can: 'fr', mil: 'it', rio: 'pt' })[ct] || DATA.lgNames[lgOf(S.club)] || 'en', rlG = () => S.rlg || (ch('love') ? (isHer(ch('love')) ? 'f' : 'm') : S.exg === 'he' ? 'm' : 'f'), rlOk = () => adult() && !prof().nolove;
// Somebody you haven't met yet, for the place you're in.
const rlCan = P => rlOk() ? RLK.filter(k => { const A = RLA[k]; return A.at.split(' ').includes(P.k) && (!A.ct || A.ct.includes(P.ct)) && (!A.only || P.ct === cyClub()) && (k !== 'nie' || P.ct === cyClub()) && !(S.rlu || []).includes(k); }) : [];
function rlMt() { const o = S.o; if (!o) return S.mt; if (S.mt && S.mt.o === o.d + o.id) return S.mt; const P = plO(o.id) || { k: 'club', ct: o.ct }, l = rlCan(P), k = l.length ? pick(l) : pick(RLK.filter(k => !(S.rlu || []).includes(k))) || 'dj', G = rlG(), g = G === 'b' ? pick(['f', 'm']) : G; S.mt = { k, g, n: nmNew(RLA[k].vo === 'dr' ? 'es' : RLP(o.ct), '', g), o: o.d + o.id, ct: o.ct }; (S.cast = S.cast || {})[nzz(S.mt.n)] = rlPic(S.mt); return S.mt; }
function rlAdd(m, a, h) {
  const A = RLA[m.k], id = 'rl_' + m.k, tk = { rls: { f: 'she', m: 'he' }, rlo: { f: 'her', m: 'him' }, rlp: { f: 'her', m: 'his' } }, sub = t => t.replace(/\{(R?)(r?ls|r?lo|r?lp)\}/g, (z, R, w) => { const v = tk['r' + w.replace(/^r/, '')][m.g]; return R ? cap1(v) : v; }); if (ch(id)) return ch(id);
  const c0 = A.fx || (m.ct && m.ct !== 'x' ? m.ct : cyClub()); S.rlu = (S.rlu || []).filter(x => x !== m.k).concat(m.k); if (S.rlu.length > RLK.length - 3) S.rlu.shift(); BUF.off = 1; addChar({ id, n: m.n, role: val(A.r), d: sub(A.d) + ' An adult.', pic: rlPic(m), tr: 40 + a / 3, at: S.y * 100 + S.s, vo: m.vo || A.vo || vCity(), g: m.g }); BUF.off = 0; const c = ch(id); c.rl = { k: m.k, st: 'talk', a, h, f: 0, j: 0, n: 0, x: 0, w: A.w, c: c0, kn: 0, ls: dnow(), lt: dnow() }; if (m.d) c.d = m.d; return c;
}
const RLF = { nur: 'f14', dj: 'f15', tat: 'f16', dan: 'f17', jou: 'f18', nie: 'f19' }, rlPic = m => { const u = used(), l = (m.g === 'f' ? [...new Set([RLF[m.k], 'f1', 'f2', 'f6', 'f9', 'f11', 'f12', 'f3', 'f4', 'f5', 'f7', 'f8', 'f10', 'f13'].filter(Boolean))] : ['g4', 'g3', 'g8', 'g2', 'g5', 'g9', 'g7', 'g6', 'g1', 'y9', 'y11']).filter(p => HAVE.has(p)), f = l.filter(p => !u.has(p)); if (m.g === 'f' && f[0] === RLF[m.k] && f[0]) return f[0]; const z = (f.length ? f : l).slice(0, 5); return z[(hsh(m.n) >>> 3) % z.length]; };
OUT('rl_meet', 'club roof din late home beach walk cage gymb shop carnival fashion film awards gala boat casino art streams', { n: () => pick(['Somebody', 'Not looking for anybody', 'The one you remember']), bg: () => plO(S.o?.id)?.im || 'party', w: () => { const P = plO(S.o?.id); return P ? `${plN(P)}, late` : 'Late'; }, c: P => !S.rid && rlCan(P).length > 0 && !oD() && RL().length < 6, wt: 3.4, cd: 9 }, () => { const m = rlMt(); return tf(val(RLA[m.k].meet)); }, () => { const m = rlMt(); return RLA[m.k].o.map(a => [a[0], a[1] ? { mor: 3 } : { mor: -1 }, 0, () => tf(a[2]), { do: () => { if (a[1]) { const c = rlAdd(m, 22 + a[1] * 9 + S.aura / 10, 40 + a[1] * 12); rlx(c, { h: S.stx ? S.stx : 0 }); remember(c.id, `You met at ${plN(plO(S.o?.id) || { n: 'a party' })}, ${cyN(m.ct)}`); S.rid = c.id; } else { S.rlu = (S.rlu || []).concat(m.k).slice(-9); } }, who: a[1] ? 'rl_' + m.k : undefined, why: a[1] ? () => `You've got ${tf('{r1}')}'s number` : 'You didn\'t get a number', fact: a[1] ? () => `You met ${tf('{r1}')} (${val(RLA[m.k].r).toLowerCase()}) in ${cyN(m.ct)}` : undefined, rx: a[3] }]).concat([[`Smile, and leave it there`, {}, 0, `It's allowed. You go back to where you were. Later, on the way home, you think of the thing you should've said. It was really good.`, { rx: /leave|smile|nothing|go back|taken|girlfriend|boyfriend/i }]]); });

// ---------- what happens between you ----------
// Scenes that wait for their day: { id, c who, c2 the other one, d not before }
const rlQ = (id, c, o = {}) => { const L = S.rq = S.rq || []; if (!L.some(x => x.id === id && x.c === c.id)) L.push({ id, c: c.id, c2: o.c2, d: dnow() + (o.n ?? 1) }); }, rsay = (c, k, w) => { const A = RLA[rlOf(c)?.k] || RLA.gen, l = A[k] || RLA.gen[k]; if (!l) return; let z = tf(Array.isArray(l) ? fresh1('rl' + (rlOf(c).k) + k, l) : l); if (w && rgOf(w) === 'm') z = z.replace(/\bshe\b/g, 'he').replace(/\bShe\b/g, 'He').replace(/\bher\b/g, 'him').replace(/\bshoes\b/g, 'shoes'); msg(c.id, z); c.rl.lt = dnow(); c.rl.wt = 1; };
const RSC = (id, m, t, ans) => SCF(id, { nx: 1, who: () => S.rid, bg: 'phone', ...m, c: () => !!ch(S.rid) }, t, ans);
// The night was good. Whether anybody stays is up to both of you, and it's nobody's business how.
function rlOut(o, P) {
  if (S.rid && !o.w.includes(S.rid) && S.rid !== 'rl_' + S.mt?.k) S.rid = ''; const D = o.w.map(ch).filter(isDate); for (const c of D) { const r = rlOf(c), W = r.w, k = P.k, q = W === 'fun' ? /club|home|roof|carnival|beach|gig|boat/.test(k) : W === 'slow' ? /din|walk|late|cage|gymb|art/.test(k) : W === 'fame' ? !!P.tv || /club|roof|fashion|gala|awards|film/.test(k) : /din|walk|late|block|tennis|gig/.test(k); r.n++; if (r.st === 'talk') r.st = 'cas'; r.ls = dnow(); r.lt = dnow(); r.wt = 0; rlx(c, { a: q ? 9 : 4, h: q ? 5 : 2, f: -12 }); if ((RLA[r.k]?.ju || .4) > .7 && o.pub) rlx(c, { f: 12 }); }
  if (D.length === 1) { const c = D[0], r = c.rl; if (o.p === 2 && r.h > 46 && r.f < 45 && c.id !== 'love' && chance(.55) && !did('rlmorn', 1)) { act('rlmorn', '', { quiet: 1 }); rlQ('rl_morn', c, { n: 1 }); } else if (chance(.7)) r.gs = 1; if (r.n >= 3 && !r.x && !r.wh) { r.wh = 1; rlQ('rl_what', c, { n: 2 }); } if (r.n >= 6 && r.a > 55 && !r.ky) { r.ky = 1; rlQ('rl_key', c, { n: 3 }); } }
}
// It's in the paper, or everybody's got the video. The ones who weren't there can read too.
function rlSeen(f) { if (!adult()) return; const W = f.w || []; for (const c of W.map(ch).filter(isDate)) { const r = rlOf(c); if (!r.kn) { r.kn = 1; if (r.k !== 'inf' && r.k !== 'mod' && r.k !== 'act' && c.id !== 'love' && S.fame > 26) rlQ('rl_hate', c, { n: 2 }); } } const w1 = W.map(ch).find(isDate); if (!w1) return; for (const c of rlAll()) if (!W.includes(c.id) && chance(c.rl.c === f.c ? .9 : .7)) rlHear(c, w1, f.src || 'paper'); }
// One of them finds out about another. What that means depends on what was ever said out loud.
function rlHear(c, w, src) {
  const r = rlOf(c), J = RLA[r.k]?.jl ?? .4; if (!r || r.hr && dnow() - r.hr < 6) return; r.hr = dnow(); S.rlw = { c: c.id, w: w?.id, n: w ? nm1(w.id) : '', src }; if (r.x === 2) { rlx(c, { f: 38, j: 40, t: -12 }, `Found out about ${w ? nm1(w.id) : 'somebody'}`); rlQ('rl_chea', c, { n: 0, c2: w?.id }); return; }
  if (r.x === 1) { rlx(c, { j: 14 * J, f: r.a > 60 ? 9 : 2 }); if (r.a > 66 && chance(.4)) { r.x = 3; rlQ('rl_fine', c, { n: 2, c2: w?.id }); } else if (chance(.6)) msg(c.id, tf(fresh1('rltease', [`saw the picture. you stood on her foot didn't you. I can see it in her face`, `you look happy. I'm only slightly going to be sick`, `rules are rules 👍 (I made up the thumb)`, `cute. we said what we said. I'm still allowed to hate her shoes`]).replace(/\bher\b/g, w ? rp(w, 'p') : 'her'))); return; }
  rlx(c, { j: 26 * J + 8, f: 14 + J * 12, t: -4 }, `Saw you with ${w ? nm1(w.id) : 'somebody'}`); rsay(c, 'saw', w); rlQ('rl_saw', c, { n: 1, c2: w?.id });
}
const rlOther = c => { const l = RL().filter(x => x !== c && x.id !== c?.id && x.rl.a > 20); return l.length ? nm1(l[(dnow() >>> 0) % l.length].id) : ''; }, rlHint = (c, n) => { const r = rlOf(c); r.sus = n; if (r.x === 2) rlQ('rl_chea', c, { n: 1 }); else if (!r.wh) { r.wh = 1; rlQ('rl_what', c, { n: 1 }); } }, rlPub = c => { rlOf(c).kn = 1; };
function rlBack(t) { for (const id of t.w) { const c = ch(id); if (c && c.rl) rlx(c, { a: 8, h: 4 }); } }
// When a scene about the two of you is over, the next one may come.
function rlEnd(id) { if (/^rl_/.test(id)) { if (S.mt && S.cast && !S.chat.some(c => c.n === S.mt.n) && id === 'rl_meet') delete S.cast[nzz(S.mt.n)]; S.rid = S.rid2 = ''; S.mt = null; } if (S.rlv) { const c = ch(S.rlv); S.rlv = ''; if (c && !ch('love') && c.rl?.x === 2) rlLove(c); } }
// Only you: from here on that's your girlfriend or your boyfriend, in every story there is.
function rlLove(c) {
  const a = c.id; c.id = 'love'; c.role = `${isHer(c) ? 'Your girlfriend' : 'Your boyfriend'}. ${val(RLA[c.rl.k]?.r || '')}`.replace(/\. $/, ''); c.rl.st = 'see'; c.rl.x = 2; c.tr = Math.max(trOf(c), 62); if (S.rem?.[a]) { S.rem.love = S.rem[a]; delete S.rem[a]; } if (U.chat === a) U.chat = 'love';
  const sw = l => l && l.forEach((x, i) => { if (x === a) l[i] = 'love'; }); for (const o of S.cal || []) if (o.w === a) o.w = 'love'; for (const f of S.kn || []) sw(f.w); for (const o of S.outs || []) sw(o.w); sw(S.trip?.w); sw(S.o?.w); for (const x of S.rq || []) { if (x.c === a) x.c = 'love'; if (x.c2 === a) x.c2 = 'love'; } if (S.rlw) { if (S.rlw.c === a) S.rlw.c = 'love'; if (S.rlw.w === a) S.rlw.w = 'love'; }
  for (const s of S.story) for (const x of s.x || []) if (x.id === a) x.id = 'love';
}

// ---------- every day, whether you're there or not ----------
DAYH.push((d, q) => {
  if (!adult() || !S.chat.some(c => c.rl)) return; if (S.rid && !S.q.some(x => /^rl_/.test(x.id || '')) && pend() < 0) S.rid = S.rid2 = ''; const L = RL(), out1 = c => !!c.un && c.m.length && !c.m[c.m.length - 1].me, n = L.length || 1;
  for (const c of L) {
    const r = c.rl, A = RLA[r.k] || RLA.gen, gap = d - (r.ls || d), me1 = c.m.length && c.m[c.m.length - 1].me; if (me1) { r.wt = 0; r.ig = 0; } r.f = clamp(r.f - 1.1, 0, 100); r.j = clamp(r.j - .8, 0, 100); if (gap > 6) r.a = clamp(r.a - .35, 0, 100); if (r.st === 'cool' && r.f < 22) { r.st = r.n > 3 ? 'see' : 'cas'; if (!q) msg(c.id, pick([`ok. I'm done being angry. it was getting expensive`, `I deleted your number and then I remembered I know it by heart. hi`])); } if (q || c.id === 'love') continue;
    // left on read
    if (r.wt && c.un > 0 && d - (r.lt || d) > 4) { r.wt = 0; r.ig = (r.ig || 0) + 1; rlx(c, { f: 9, a: -5 }); if (r.ig < 3) rsay(c, 'ign'), r.wt = 1; }
    // gone
    if (r.f > 84 || r.ig > 2 || r.a < 9 && r.n > 0 || gap > 34 && r.c === cyClub() && chance(.06) || gap > 60 && chance(.05)) { rlGone(c); continue; }
    if (r.gs) { r.gs = 0; rsay(c, 'go'); r.wt = 0; continue; } if (r.st === 'cool') continue;
    if (chance(.15 / Math.sqrt(n)) && !out1(c)) { if (chance(.42) && r.h > 34 && !tripOn() && !CAL().some(o => o.w === c.id && /^(ask|yes)$/.test(o.st))) rlInv(c, d); else { rsay(c, 'hi'); if (r.wt && chance(.5)) r.wt = 0; } }
  }
  rlPop(d);
});
function rlPop(d) { const Q = S.rq; if (!Q?.length || S.rid || /^(match|camp)$/.test(dkind(d)) || S.q.some(x => x.t === 'sc') || pend() >= 0) return; const nr = d - (S.rqd || 0) < 3, i = Q.findIndex(x => x.d <= d && (!nr || /^rl_(morn|chea|jour)$/.test(x.id))); if (i < 0) return; S.rqd = d; const x = Q.splice(i, 1)[0]; if (!ch(x.c) || !rlLive(ch(x.c)) && x.id !== 'rl_sold') return; if (d - x.d > 12 || x.id === 'rl_gc' && !rlLive(ch(x.c2)) || x.id === 'rl_chea' && ch(x.c).rl.x !== 2) return; S.rid = x.c; S.rid2 = x.c2 && ch(x.c2) ? x.c2 : ''; S.q.push({ t: 'sc', id: x.id }); }
// They ask you out. It goes into the calendar, and it's a real evening that you can really miss.
function rlInv(c, d) { const r = c.rl, A = RLA[r.k] || RLA.gen, ct = r.c === cyClub() || /^(fly|mod|act|inf)$/.test(r.k) ? cyClub() : r.c; if (ct !== cyClub()) return rsay(c, 'hi'); const l = [0, 1, 2, 3, 4, 5].map(i => d + i).filter(x => !/^(match|camp|last|after)$/.test(dkAt(x)) && !CAL().some(o => o.d === x && /^(yes|ask)$/.test(o.st))), P = plO(({ fun: pick(['club', 'roof']), slow: pick(['walk', 'late', 'din']), fame: pick(['roof', 'club', 'din']), more: 'din' }[r.w] || 'din') + '.' + ct); if (!l.length || !P) return; const x = pick(l); calAdd({ k: 'out', d: x, p: 2, n: plN(P), pl: P.id, c: P.ct, w: c.id }); msg(c.id, tf(A.inv || RLA.gen.inv).replace('{w}', dyWhen(x)).replace('{p}', plN(P).replace(/^(The|A|An|Your) /, m => m.toLowerCase()))); r.lt = d; }
// They leave. Some of them quietly, and one of them with a lawyer and a photographer.
function rlGone(c, how) { const r = c.rl; if (how !== 'you') rsay(c, r.f > 60 ? 'ign' : 'fin'); const mad = r.f > 60 || r.lie; r.st = mad ? 'gone' : 'ex'; r.wt = 0; c.at1 = dnow(); trust(c.id, mad ? -18 : -6, mad ? 'It ended badly' : 'It ended'); for (const o of CAL()) if (o.w === c.id && /^(yes|ask)$/.test(o.st)) o.st = 'no'; fact(`${c.n.split(' ')[0]} and you: it's over`); if (mad && r.lie && S.fame > 34 && !/^(phy|jou|nur|nie|old)$/.test(r.k) && chance(.55)) { S.rq = S.rq || []; S.rq.push({ id: 'rl_sold', c: c.id, d: dnow() + 4 }); } }

// ---------- the scenes ----------
RSC('rl_morn', { n: 'Ten past eight', bg: 'bedroom', w: 'The morning after' }, () => tf(`{Rls}'s already up. {Rls}'s sitting on your kitchen counter in your shirt, the match one, eating cereal out of a saucepan because {rls} couldn't find a bowl.

[{r1}] "You own four coffee machines," {rls} says, "and no bowls."

There's sun on the floor. ${dyWork(dkind()) && !dyX(dnow()) ? 'You\'ve got to be on the grass in two hours, and you can feel every one of last night\'s in your calves.' : 'You\'ve got nowhere to be. You\'d forgotten what that feels like.'}`), () => [
  [`"Stay. I'll make you breakfast."`, { mor: 4 }, 5, () => tf(`You can do eggs. It's the one thing. {Rls} watches you do them as if it was a magic trick.

[{r1}] "Who taught you?" {rls} says.

You tell {rlo}. It's a longer story than you thought. The eggs go cold. Neither of you says anything about it, and nobody leaves till gone eleven.`.replace('gone eleven', dyWork(dkind()) && !dyX(dnow()) ? 'you really have to' : 'gone eleven')), { do: () => rlx(ch(S.rid), { a: 11, h: 4 }), why: 'You cooked', rx: /stay|breakfast|eggs|cook/i }],
  [`"I've got to go. There's a key under the… there's no key. Just pull the door."`, {}, 0, () => tf(`[{r1}] "Romantic," {rls} says with {rlp} mouth full.

When you get back the saucepan's washed, and there's a bowl on the table. One bowl. {Rls} must've gone out and bought it. There's a receipt in it: €3.50. *You owe me.*`), { do: () => rlx(ch(S.rid), { a: 3, h: 3 }), rx: /go|training|leave|late|door/i }],
  [`Ask for the shirt back`, { mor: -1 }, -4, () => tf(`{Rls} looks down at it. {Rls} looks at you. {Rls} takes it off over {rlp} head, there, folds it in four, puts it on the counter next to the saucepan, puts {rlp} coat on over nothing much and does it up to the chin.

[{r1}] "It didn't even fit," {rls} says.

The door doesn't slam. You'd have preferred it.`), { do: () => rlx(ch(S.rid), { a: -12, f: 18, h: -6 }), why: 'You asked for the shirt', rx: /shirt|back|mine/i }]
]);
RSC('rl_what', { n: 'What is this?', bg: 'car', w: 'In the car, outside {rlp} building, the engine off' }, () => tf(`{Rls}'s got one hand on the door. {Rls} hasn't opened it. It's been a minute and a half.

[{r1}] "I'm going to ask you something," {rls} says to the glove box, "and I want you to know I practised it, and it was much cooler in the shower."

A bus goes past.

[{r1}] "What is this?"${rlOther(ch(S.rid)) ? `

Your phone lights up between the seats. It says ${rlOther(ch(S.rid))}. You both look at it till it goes out.` : ''}`), () => [
  [`"I'm seeing other people. I'm not going to lie to you about it."`, { aura: 1 }, 1, () => { const J = RLA[ch(S.rid)?.rl.k]?.jl || .4, w = ch(S.rid)?.rl.w; return tf(w === 'fun' || J < .33 ? `[{r1}] "Oh, thank *God*," {rls} says.

"What?"

[{r1}] "So am I. There's a guy with a boat. He cries." {Rls} opens the door. {Rls}'s smiling. "I thought I was going to have to break your heart in a hatchback."` : w === 'slow' ? `{Rls} nods. {Rls} goes on nodding for a while, like somebody listening to directions.

[{r1}] "OK," {rls} says. "Then I know where I'm standing. I don't love the view."

{Rls} kisses you on the cheek, near the ear. {Rls} says goodnight in a perfectly normal voice. You sit there till the light goes on upstairs.` : `[{r1}] "How many people?" {rls} says. Then, quickly: "No. Don't. I don't want a *number*."

{Rls} laughs, but only with the front of {rlp} face.

[{r1}] "It's fine," says {r1}. "It's completely fine. I'm a modern person."`); }, { do: () => { const c = ch(S.rid), J = RLA[c.rl.k]?.jl || .4, w = c.rl.w, soft = w === 'more' || w === 'fame'; rlx(c, { x: w === 'fun' || J < .33 || w === 'slow' ? 1 : 3, f: soft ? 10 : 3, j: J * 14, a: w === 'fun' ? 5 : -3 }); if (soft) rlQ('rl_fine', c, { n: 9 }); }, why: 'You said it out loud. Nobody can say you didn\'t', fact: () => tf(`You told {r1} that you're seeing other people`), rx: /other people|not exclusive|seeing|honest|not (?:my|your)|do what|free|casual|fun/i }],
  [`"It's you. Only you."`, { mor: 5 }, 9, () => tf(`{Rls} finally looks at you.

[{r1}] "Say it again," {rls} says. "Without looking at the steering wheel."

You say it again.

${rlOther(ch(S.rid)) ? `The phone lights up again. You turn it over. {Rls} sees you turn it over. That's a promise too, turning it over. Now you've made two.` : `{Rls} lets go of the door. You don't go upstairs for another hour. You just sit there in a cold car like two people waiting for a ferry.`}`), { do: () => { const c = ch(S.rid); rlx(c, { x: 2, a: 16, h: 6, f: -20, st: 'see' }); if (!ch('love')) S.rlv = c.id; }, why: 'You promised', fact: () => tf(`You promised {r1}: only {rlo}`), rx: /only you|just you|exclusive|together|girlfriend|boyfriend|us|love/i }],
  [`"I don't know. Can I not know for a bit?"`, {}, 0, () => tf(`[{r1}] "How long's a bit?" says {r1}.

"I don't know that either."

{Rls} opens the door at last. The little light comes on, and you both look terrible in it.

[{r1}] "You know what I like about you?" {rls} says. "You're a very honest coward." {Rls} says it like a compliment. You think about it till Thursday.`), { do: () => { const c = ch(S.rid); rlx(c, { f: 8, a: 1 }); c.rl.wh = 0; c.rl.n = Math.max(0, c.rl.n - 2); }, why: 'You didn\'t answer', rx: /don'?t know|not sure|time|later|maybe/i }]
]);
RSC('rl_saw', { n: () => tf('{Rls}\'s seen it'), bg: 'phone', w: 'The phone, eleven at night', }, () => tf(`{Rls} rings. {Rls} never rings. When you pick up there's no hello, just a tap running somewhere, and then no tap.

[{r1}] "So I'm looking at a picture," says {r1}. "You're in it. There's a ${rgOf(rc2()) === 'm' ? 'man' : 'woman'} in it as well. ${cap1(rp(rc2(), 's'))}'s got ${rp(rc2(), 'p')} hand on your back like ${rp(rc2(), 's')} *lives* there."

You can hear {rlo} zooming in. You didn't know you could hear that.

[{r1}] "Who's that?"`), () => [
  [`"We never said we were exclusive. I do what I want."`, { aura: 2 }, -2, () => { const c = ch(S.rid), h = (c?.rl.a || 0) > 62; return tf(h ? `It's quiet for so long that you look at the screen to see if {rls}'s still there.

[{r1}] "No," says {r1}. "We never said it. I noticed that you never said it. I thought that was you being shy."

{Rls} breathes out.

[{r1}] "OK. That's a rule, then. Then it's a rule for me as well. I hope you're good at it."` : `[{r1}] "I *know* that," {rls} says. "I'm not asking for a ring. I'm asking so I don't hear it from a man on a *bus*."

That's fair. You hate how fair that is.

[{r1}] "Next time, you tell me first," says {r1}. "Then you can do what you want, and I can decide what I want. Deal?" {Rls} hangs up before you've said deal.`); }, { do: () => { const c = ch(S.rid), h = c.rl.a > 62; rlx(c, { x: 1, f: h ? 14 : -6, j: h ? 10 : -8, a: h ? -8 : 2 }); if (h && chance(.5)) rlQ('rl_date', c, { n: 5 }); }, why: 'It\'s cleared up. You\'re both free, and that\'s both of you', fact: () => tf(`You cleared it up with {r1}: you're not exclusive, either of you`), rx: /exclusive|not my|never said|what i want|free|single|own me|do what|together/i }],
  [`"A friend. That's all."`, {}, 3, () => tf(`[{r1}] "A friend," says {r1}.

"A friend."

[{r1}] "OK." The tap goes on again. "I believe you. I want you to know that I'm *deciding* to believe you. It's not that it's believable."

You lie there in the dark. It worked. It worked so well that you feel a bit sick.`), { do: () => { rlx(ch(S.rid), { lie: 1, f: -14, j: -6 }); if (S.rid2) rlQ('rl_gc', ch(S.rid), { n: 7, c2: S.rid2 }); }, why: 'You lied, and it worked. For now', fact: () => tf(`You told {r1} that ${rc2() ? nm1(rc2().id) : 'the other one'} is just a friend. It's a lie`), rx: /friend|cousin|nobody|nothing/i }],
  [`"You should've heard it from me. I'm sorry."`, { mor: -1 }, 5, () => tf(`[{r1}] "Yeah," says {r1}. It comes out smaller than {rls} wanted.

Nobody hangs up. You hear a chair. You hear a fridge open and nothing being taken out of it.

[{r1}] "Is ${rp(rc2(), 's')} nice?" says {r1}.

"Yeah."

[{r1}] "I hate that," {rls} says. "I'd have liked ${rp(rc2(), 'o')} to be awful."`), { do: () => { const c = ch(S.rid); rlx(c, { f: -18, j: 4, a: 4, x: Math.max(c.rl.x, 1) }); }, why: 'You said sorry, and you meant the right thing', rx: /sorry|should'?ve|my fault|right|truth/i }],
  [`Let it ring out next time. Say nothing now.`, {}, -9, () => tf(`[{r1}] "Hello?" says {r1}. "Are you… Oh, you're *there*. I can hear you breathing. You're just not saying anything."

You count. You get to nineteen.

[{r1}] "Wow," {rls} says, and the line goes. In the morning there's a song lyric on {rlp} page. It isn't subtle. Forty thousand people know it's about you by lunch.`.replace('Forty thousand people know', rlOf(ch(S.rid))?.kn ? 'Forty thousand people know' : 'Nobody else knows').replace("it's about you by lunch", rlOf(ch(S.rid))?.kn ? "it's about you by lunch" : "who it's about. You do")), { do: () => { const c = ch(S.rid); rlx(c, { f: 26, a: -10, st: 'cool' }); }, why: 'You said nothing at all', rx: /nothing|ignore|silent|hang|ring out/i }]
]);
RSC('rl_chea', { n: 'You said only me', bg: 'kitchen', w: 'Your own kitchen, no lights on' }, () => tf(`{Rls}'s sitting at the table with {rlp} coat on. {Rls}'s got a key, or {rls} had one. It's on the table now, in the exact middle, like something in a museum.

[{r1}] "I'm not going to shout," says {r1}. "I did that in the car. I did it for forty minutes. A man knocked on the window."

There's the picture, next to the key.

[{r1}] "You said *only me*," {rls} says. "I didn't even ask you to. You just *said* it."`), () => [
  [`"I did it. It wasn't a mistake, and it's not your fault."`, { mor: -5 }, 0, () => tf(S.dyr ? `{Rls} looks at the key for a very long time.

[{r1}] "That's the first true thing," says {r1}, "and I hate you for being good at it."

{Rls} picks the key up. {Rls} doesn't give it to you, and {rls} doesn't put it in {rlp} pocket. {Rls} just holds it.

[{r1}] "I'm going to my sister's," {rls} says. "Don't ring me. If I ring you, pick up."

It takes eight days.` : `[{r1}] "No," says {r1}. "It isn't."

{Rls} gets up. {Rls}'s remembered the scarf, the charger, the book. {Rls}'s got it all in one bag already, by the door. {Rls} did that first. Then {rls} sat down to wait for you.

You stand there after the door's closed. The key's still turning a little on the table.`), { do: () => { const c = ch(S.rid); S.dyr = chance(clamp((c.rl.a - 30) / 80, .1, .6)) ? 1 : 0; if (S.dyr) { rlx(c, { f: 10, a: -14, st: 'cool', t: -8 }); } else rlDrop(c); }, why: () => S.dyr ? 'It isn\'t over. It isn\'t anything' : 'It\'s over', rx: /did it|truth|yes|true|fault|cheat/i }],
  [`"It's not what it looks like."`, { mor: -6, aura: -3 }, 0, () => tf(`[{r1}] "What does it look like?" says {r1}.

You open your mouth.

[{r1}] "No, go on. I want to hear what you think it looks like."

There isn't a sentence. There's never been a sentence. {Rls} waits for it, politely, for about a minute, and then {rls} does up {rlp} top button.`), { do: () => { const c = ch(S.rid); c.rl.lie = 1; rlDrop(c); }, why: 'It was exactly what it looked like', rx: /not what|looks? like|lie|friend|nothing/i }],
  [`"Then hit me. Say something. Do something."`, { mor: -4 }, 0, () => tf(`[{r1}] "You'd like that," {rls} says. "Then we'd be even."

{Rls} goes to the sink. {Rls} washes up. Your cup, {rlp} cup. {Rls} dries them. {Rls} puts yours away, and {rls} puts {rlp} own one in {rlp} bag, wrapped in a tea towel.

It's your tea towel. You never see it again. You never, ever stop noticing that it's gone.`), { do: () => { rlDrop(ch(S.rid)); }, why: 'It\'s over', rx: /hit|shout|something|angry/i }]
]);
// The end of it, whoever it is.
function rlDrop(c) { if (!c) return; S.mt = { k: c.rl?.k || 'gen', n: c.n, g: rgOf(c) }; if (c.id === 'love') { byeLove(); return; } rlGone(c, 'you'); }
RSC('rl_fine', { n: 'It\'s fine', bg: 'walk', w: 'A walk that was supposed to be nice' }, () => tf(`It's been fine for weeks. {Rls}'s said so. {Rls}'s said it on the phone, and in the lift, and once with a mouthful of toast.

[{r1}] "I'm just asking," says {r1}, "what ${rc2() ? rp(rc2(), 's') : 'she'}'s *like*. As a person. I'm interested."

{Rls} kicks a stone. It goes a really long way.

[{r1}] "I bet ${rc2() ? rp(rc2(), 's') : 'she'}'s tidy."`), () => [
  [`"You said it was fine. It's not fine, is it?"`, { mor: 1 }, 5, () => tf(`{Rls} stops walking.

[{r1}] "It's *horrible*," says {r1}. "It's so horrible. I've been so cool about it. I told my friends about how cool I am about it. One of them started crying."

You laugh, both of you, and then only one of you's laughing.

[{r1}] "I can't do it," {rls} says. "I thought I could. So you've got to pick something. You don't have to pick me. But pick."`), { do: () => { const c = ch(S.rid); rlx(c, { x: 0, a: 6, f: 6 }); c.rl.wh = 0; rlQ('rl_pick', c, { n: 4 }); }, why: 'It was never fine', rx: /not fine|said|truth|really|okay/i }],
  [`"{R2s}'s nice. You'd like {r2o}."`, {}, -5, () => tf(`[{r1}] "I'm sure I would," says {r1}, in the voice of somebody signing for a parcel.

{Rls} takes your arm. {Rls}'s got a really strong grip, it turns out. You walk like that all the way to the station, and nobody says one word that you could put your finger on.`), { do: () => rlx(ch(S.rid), { f: 20, j: 18, a: -4 }), rx: /nice|like|tidy|lovely/i }],
  [`"We agreed. I'm not talking about this."`, { aura: 1 }, -3, () => tf(`[{r1}] "We did," says {r1}. "We did agree."

{Rls} lets it go. You can see {rlo} letting it go: {rls} puts it down very carefully, somewhere {rls}'ll find it again.`), { do: () => rlx(ch(S.rid), { f: 14, a: -5 }), rx: /agreed|not talking|rules?|stop/i }]
]);
RSC('rl_pick', { n: 'Pick', bg: 'stands', w: 'An empty stand, a Tuesday, two coffees' }, () => tf(`{Rls} asked you to meet {rlo} here. Row nineteen. You've never sat up here. It's so much further away than it feels.

[{r1}] "So *this* is what you look like," says {r1}. {Rls} holds up a finger and thumb. "This big."

{Rls} gives you the coffee. {Rls} doesn't let go of it straight away.

[{r1}] "I'm not going to cry in a football ground," {rls} says. "So say it quick."`), () => [
  [`"You. I pick you."`, { mor: 6 }, 10, () => tf(`{Rls} doesn't say anything. {Rls} looks at the pitch. Somebody down there's painting the penalty spot, one very small man with one very small brush.

[{r1}] "Even if you lose on Saturday?" says {r1}.

"What's that got to do with it?"

[{r1}] "Nothing," {rls} says. "It was a test. You passed. Drink your coffee."

That evening you've got ${RL().length > 1 ? 'some phone calls to make. They\'re not nice ones.' : 'a very quiet phone. You don\'t mind.'}`), { do: () => { const c = ch(S.rid); rlx(c, { x: 2, st: 'see', a: 18, f: -40, j: -30 }); if (!ch('love')) S.rlv = c.id; for (const o of RL()) if (o !== c && o.id !== 'love') { rlGone(o, 'you'); msg(o.id, pick([`thanks for ringing. most people don't ring`, `ok. ok. she'd better be worth it`, `I knew when I saw the number. you never call`])); } }, why: 'You picked', fact: () => tf('You picked {r1}, up in row nineteen'), rx: /you|pick you|only|yes/i }],
  [`"I can't give you that."`, { mor: -3 }, 2, () => tf(`{Rls} nods. {Rls} nods as if you'd told {rlo} the time.

[{r1}] "I know," says {r1}. "I just needed to have been told."

{Rls} leaves the coffee on the seat. You sit there till the man with the brush has gone home. You drink yours, and then you drink {rlp} one.`), { do: () => { const c = ch(S.rid); rlGone(c, 'you'); c.rl.st = 'ex'; }, why: 'It\'s over, and nobody lied', rx: /can'?t|no|sorry|not/i }]
]);
RSC('rl_date', { n: 'The rule works both ways', bg: 'street', w: 'Friday, through a restaurant window' }, () => tf(`You weren't looking for it. You were looking for a taxi.

{r1}'s in there. {Rls}'s got the green thing on, the one you like. Opposite {rlo} there's a guy with rolled-up sleeves, and he's saying something, and {rls}'s laughing with {rlp} whole head back. You know that laugh. You'd thought it was yours.

It's your rule. You made it. You said it out loud.`), () => [
  [`Walk on`, { mor: -5 }, 3, () => tf(`You get about forty metres. You stand in a doorway like a man in a film. It isn't like a film. It smells of bins.

At one in the morning there's a message. *Saw you. Thanks for not coming in.* And then: *it hurts, doesn't it. OK. Now we both know. x*`), { do: () => rlx(ch(S.rid), { a: 7, f: -14, j: -10 }), why: 'You kept to your own rule', rx: /walk|leave|go on|nothing/i }],
  [`Go in, and sit down at their table`, { aura: -3 }, -9, () => tf(`"Hi," you say. "I'm—"

[Guy with rolled-up sleeves] "Oh my God," he says. "You're—" He's a *fan*. He gets his phone out. He wants a photo of the three of you.

[{r1}] "Take it," says {r1} to you, very quietly, with a face like a shut knife. "Go on. *Smile.*"

You smile. It's on his fridge to this day.`), { do: () => { rlx(ch(S.rid), { f: 30, a: -10 }); aud('online', 5); }, why: 'You broke your own rule in front of a witness', rx: /in|sit|table|interrupt|fight/i }],
  [`Send a bottle over. No name.`, { aura: 2 }, 0, () => tf(`You watch it arrive. The guy looks round, delighted. {Rls} doesn't look round. {Rls} looks straight at the window.

{Rls} pours it into the plant. Slowly. All of it. {Rls} never takes {rlp} eyes off the glass.`), { do: () => { S.cash = Math.max(0, S.cash - 210); rlx(ch(S.rid), { h: 8, f: 6 }); }, rx: /bottle|send|wine|drink/i }]
]);
RSC('rl_gc', { n: 'You\'ve been added', bg: 'phone', w: 'Quarter past two, a Wednesday' }, () => { const c = ch(S.rid), l = [c, rc2(), ...RL()].filter((x, i, a) => x && a.indexOf(x) === i); return tf(`*{r1} created the group "his friends". {r1} added ${l.slice(1).map(x => nm1(x.id)).join(', ') || 'two people you know'}. {r1} added you.*

There's nothing for a minute. Then all of them are typing.

[{r1}] "hi everybody!! so we're all *just friends* of his," says {r1}. "I thought it'd be nice to meet"

${rc2() ? '[{r2}] "I\'m the friend from the photo," says {r2}. "hi"' : '[Somebody] "hi. I\'m the friend from the photo"'}

[{r1}] "he told me you were a friend"

${rc2() ? '[{r2}] "he told me YOU were a friend"' : '[Somebody] "he told me YOU were a friend"'}

They've both put the same emoji. It's a rat.`); }, () => [
  [`"OK. You've got me. I lied. To all of you."`, { mor: -3 }, -3, () => tf(`Typing. No typing. Typing.

[{r1}] "that's so annoying," says {r1}. "we had like NINE screenshots ready"

They keep the group. You get taken out of it in the morning. They still go to the cinema together. One of them comes to a match with the other one's scarf on, and sits where you can see it.`), { do: () => rlGroup(-6, 14, 0), why: 'You owned up in front of all of them', rx: /lied|sorry|got me|truth|true/i }],
  [`Leave the group`, { aura: -4 }, -8, () => tf(`*You left.*

*{r1} added you.*

*You left.*

*{r1} added you. {r1} changed the group name to "he keeps leaving".*

By the weekend somebody's cousin's got the screenshots, and by Monday there are shirts.`), { do: () => { rlGroup(-12, 34, 1); kn('spot', 'Two women you were seeing found each other and made a group chat about you', { st: 2, n: 12, r: .8, h: 44 }); }, why: 'There are screenshots', rx: /leave|exit|out|block/i }],
  [`"Dinner. All of us. I'm paying."`, { aura: 3 }, 0, () => tf(S.dyr ? `[{r1}] "is he serious"

${rc2() ? '[{r2}] "I could eat"' : '[Somebody] "I could eat"'}

It's the worst dinner of your life. It's also quite a good dinner. They order everything. They order things *to look at*. They ask you questions in turns, like a parole board, and at the end they vote, and you're not told the result.` : `They say yes. They give you a time and a place. You put a jacket on.

Nobody comes. There's a table for you with three empty chairs and a card on one plate. *We're across the road.* They are. They're in the window, with chips. They wave.`), { do: () => { S.dyr = chance(.45) ? 1 : 0; rlGroup(S.dyr ? 3 : -5, S.dyr ? -8 : 12, 0); S.cash = Math.max(0, S.cash - 700); if (!S.dyr) aud('online', 3); }, why: () => S.dyr ? 'They voted' : 'They were across the road, with chips', rx: /dinner|pay|all of us|meet/i }]
]);
function rlGroup(t, f, gone1) { for (const c of [ch(S.rid), rc2()].filter(Boolean)) { rlx(c, { f, t, x: Math.max(1, c.rl?.x === 2 ? 1 : c.rl?.x || 0), lie: 0 }, 'The group chat'); if (gone1 && c.rl) c.rl.st = 'cool'; } }
OUT('rl_both', 'club roof gala awards fashion film', { n: 'Same list', bg: 'party', w: 'One in the morning, one door', c: P => !!oD() && RL().some(c => !S.o.w.includes(c.id) && c.rl.c === P.ct && c.rl.st !== 'cool'), wt: 4, cd: 60 }, () => { const D = oD(), w = RL().find(c => c !== D && !S.o.w.includes(c.id) && c.rl.c === S.o.ct && c.rl.st !== 'cool') || RL().find(c => c !== D); S.rid = D?.id || ''; S.rid2 = w?.id || ''; return tf(`{r1}'s gone to get {rlp} coat. You're by the stairs, feeling quite good about things, and somebody puts their hands over your eyes from behind.

[{r2}] "Guess," says {r2}.

You'd know that voice anywhere. You were just hoping not to know it *here*.

Over there, past the bar, {r1}'s coming back. {Rls}'s got two coats. One of them's yours.`); }, () => [
  [`"{r2}, this is {r1}. {r1}, {r2}."`, { aura: 4 }, 0, () => tf(`There. It's out. It's just three names in the air.

They look at each other. It takes about as long as a penalty.

[{r2}] "Your earrings are *insane*," says {r2}.

[{r1}] "They're my grandmother's," says {r1}.

And then they're off, and it's grandmothers, and markets, and what that street used to be, and you're standing there holding three coats. When you leave, they've got each other's numbers. You haven't been this frightened since the youth cup.`), { do: () => { for (const c of [ch(S.rid), ch(S.rid2)].filter(Boolean)) rlx(c, { x: Math.max(1, c.rl?.x || 0), f: c.rl?.x === 2 ? 40 : 3, j: 6, t: c.rl?.x === 2 ? -14 : 2 }, 'You introduced them'); oHot(16, 'You were out with one date when another one walked in, and you introduced them'); }, why: 'They know about each other', rx: /this is|introduce|meet|both|honest/i }],
  [`Behind the curtain. Now.`, { aura: -4 }, 0, () => tf(`It's a big curtain. There's a wall behind it, a mop, and a busboy on his break.

[Busboy] "Two of them?" he says.

You nod.

[Busboy] "Everybody comes in here," he says. He gives you a crisp.

When you come out, forty minutes later, your coat's on the floor, very neatly laid out, as if there was a person in it. They've drawn round it in lipstick.`), { do: () => { for (const c of [ch(S.rid), ch(S.rid2)].filter(Boolean)) rlx(c, { f: 26, a: -7, t: -8, lie: 1 }, 'You hid behind a curtain'); oHot(34, 'You hid behind a curtain in a club because two of your dates were in the room'); }, why: 'They found each other. They didn\'t find you', rx: /curtain|hide|run|toilet|leave/i }],
  [`Kiss {r2} on the cheek. Take your coat from {r1}. Act normal.`, {}, 0, () => tf(`It holds for eleven seconds.

[{r1}] "Who was that?" says {r1} in the taxi.

"Somebody from work."

[{r1}] "You work with *men in shorts*," says {r1}.

It's a very long taxi ride. Every light's red. {Rls} looks out of the window, and you can see {rlp} face in the glass, and it's doing the sums.`), { do: () => { const c = ch(S.rid); if (c) { rlx(c, { f: 16, j: 16, lie: 1 }); if (S.rid2) rlQ('rl_gc', c, { n: 5, c2: S.rid2 }); } }, why: '"Somebody from work"', rx: /normal|kiss|coat|nothing|act/i }]
]);
RSC('rl_key', { n: 'A toothbrush', bg: 'kitchen', w: 'Sunday, your bathroom' }, () => tf(`There's a toothbrush in your bathroom. It's yellow. It's been there for eleven days, and neither of you has said a word about it. It's like a cat that's moved in.

Tonight there's a drawer open. There's a jumper in it. It's folded.

[{r1}] "It was *cold*," says {r1} from the door, very quickly. "I can take it home. It's only a jumper."`), () => [
  [`Empty the whole drawer for {rlo}`, { mor: 5 }, 9, () => tf(`You tip it out on the bed. Old boots' laces, a broken watch, eleven chargers, your first contract. {Rls} picks that up. {Rls} reads what they paid you.

[{r1}] "You signed with a smiley face," says {r1}.

"I was sixteen."

{Rls} puts the jumper back. It looks very small in there. By the end of the month you can't shut it.`), { do: () => rlx(ch(S.rid), { a: 14, st: 'see', f: -12 }), why: 'There\'s a drawer now', fact: () => tf('{r1} has a drawer at your place'), rx: /drawer|empty|stay|keep/i }],
  [`"Leave it. It's just a jumper."`, {}, 0, () => tf(`[{r1}] "Exactly," says {r1}. "It's just a jumper."

You both look at it. You've never heard two people work so hard on a jumper.`), { do: () => rlx(ch(S.rid), { a: 2, f: 5 }), rx: /just|leave|jumper|whatever/i }],
  [`Give {rlo} a bag for it`, { mor: -2 }, -7, () => tf(`It's a good bag. It's from a really good shop. That makes it worse.

{Rls} puts the jumper in, and then, after a moment, the toothbrush.

[{r1}] "It's a nice bag," says {r1}.

The glass on the shelf's got one toothbrush in it. It leans over to one side all night.`), { do: () => rlx(ch(S.rid), { a: -16, f: 20 }), why: 'You gave them a bag', rx: /bag|take|home|space/i }]
]);
RSC('rl_hate', { n: 'Four thousand strangers', bg: 'phone', w: 'Three days after the picture' }, () => tf(`{Rls} hands you the phone without a word. It's {rlp} own page. It used to be a dog, a beach, somebody's birthday.

Now it's *who's THIS*. It's *he can do better*. It's {rlp} old school photo. It's somebody who's found out where {rls} works, and somebody who's rung there.

[{r1}] "They wrote to my *mother*," says {r1}. "She's seventy. She answered them. She answered *all* of them. She said thank you for your message."`), () => [
  [`Post one line: *Leave her alone. You've got me to shout at.*`.replace('her', '{rlo}'), { aura: 3 }, 8, () => tf(`It gets nine hundred thousand likes. For two days it's a lot worse, and then it stops, quite suddenly, like rain.

{Rlp} mother gets a letter. A real one, with a stamp. It says sorry. It's from a boy of fourteen, and she writes back to him as well.`), { do: () => { rlx(ch(S.rid), { a: 12, f: -10, kn: 1 }); aud('casual', 5, 'You told people to leave somebody alone'); aud('online', 3); act('stand', '', { quiet: 1 }); }, why: 'You stood in front of it', post: ['phone', () => tf('Leave {rlo} alone. You\'ve got me to shout at.')], rx: /post|leave|stop|say|statement|alone/i }],
  [`"Don't read it. It goes away."`, {}, -4, () => tf(`[{r1}] "It goes away for *you*," says {r1}. "You've got a stadium. I've got a dentist's appointment, and the receptionist looked at my shoes."

{Rls} takes the phone back. {Rls} turns the page private. The dog, the beach, the birthday. All gone behind a small grey lock.`.replace(`The dog, the beach, the birthday. All gone`, 'The dog, the beach and the birthday, all gone')), { do: () => rlx(ch(S.rid), { f: 16, a: -5 }), why: 'It doesn\'t go away for everybody', rx: /don'?t read|away|ignore|forget/i }],
  [`"Do you want out? I'd get it."`, { mor: -1 }, 4, () => tf(`{Rls} thinks about it. {Rls} really does; you can see it, and it's not a nice minute.

[{r1}] "Ask me again when my mother's stopped enjoying it," says {r1}.`), { do: () => { const c = ch(S.rid); rlx(c, { a: 5, f: -4 }); if (c.rl.a < 34 && chance(.6)) { rlGone(c, 'you'); c.rl.st = 'ex'; } }, rx: /out|leave|end|want/i }]
]);
RSC('rl_sold', { n: '€40,000 and a good photographer', bg: 'papers', w: 'Sunday, everywhere' }, () => tf(`Four pages. There's a sofa, and a cup held with both hands, and {rlp} hair done by somebody else.

*"HE TOLD ME I WAS THE ONLY ONE."*

{r1}'s told them about the curtain. The snoring. What you say about ${sn(S.mgr.n)} when you've had a drink. There's a box in the corner of the page, *His Five Worst Excuses*, and the awful thing is that they're real. You'd forgotten number three.`), () => [
  [`"It's {rlp} story as well. I earned that one."`, { aura: 4 }, 4, () => tf(`You say it outside the training ground, through the car window, and then you drive off. That's it. That's all they get.

They'd had a second part ready for next Sunday. There isn't a second part. You can't fight somebody who's agreeing with you.

A week later: *that was annoyingly decent. I bought a car.*`), { do: () => { aud('press', 9, 'You didn\'t fight it'); aud('casual', 5); aud('online', 5); }, why: 'There was no part two', rx: /story|earned|right|true|deserve/i }],
  [`Get the lawyer`, {}, -10, () => tf(`{law1} reads all four pages with a pencil. {law1} puts a small tick next to each thing. There are thirty-one ticks.

"What are the ticks?" you say.

[{law1}] "Those are the ones that are true," says {law1}.

It costs €9,000 to find that out. The paper prints the letter as well. On page one.`), { do: () => { S.cash = Math.max(0, S.cash - 9000); aud('press', -8, 'You sent a lawyer after a love story'); storm('two', { t: 'You sent lawyers after somebody you used to see', h: 40 }); }, why: 'Now it\'s two Sundays', rx: /lawyer|sue|court|legal/i }],
  [`Read number three out loud to the dressing room`, { team: 5, mor: 3 }, 0, () => tf(`You stand on the bench in your socks. You do the voice. By number four there are grown men lying on the floor.

Somebody's had it printed on a mug before lunch. You drink out of it for two years. It's a good mug.`), { do: () => { aud('press', 2); bump('team', 3); }, why: 'You got there first', rx: /read|laugh|dressing|joke|three/i }]
]);
RSC('rl_mom', { n: 'Which one?', who: 'mom', bg: 'kitchen', w: 'Lunch, everybody at the table' }, () => tf(`It was going so well. {r1}'s brought a cake. {r1}'s had two plates. Your mother's got the good glasses out.

[Mom] "And tell me, ${rlOther(ch(S.rid)) || 'Vanessa'}," she says, passing the rice, "how's your sister?"

It's extremely quiet. You can hear the rice.

{r1} hasn't got a sister.`), () => [
  [`"Mom. This is {r1}."`, {}, 0, () => tf(`[Mom] "Of course it is," she says. "What did I say?"

Nobody tells her what she said.

[{r1}] "It's fine," says {r1}. "What's {r2} like? *Does* {r2s} eat?"

And your mother, God help you, tells {rlo}. She's got photos. She's got *opinions*. By the coffee they're holding hands across the table, and they're both looking at you the way you look at a referee.`.replace(/\{r2\}/g, rlOther(ch(S.rid)) || 'Vanessa')), { do: () => { const c = ch(S.rid); rlx(c, { x: Math.max(1, c.rl.x === 2 ? 1 : c.rl.x), f: c.rl.x === 2 ? 34 : 6, a: 4, j: 8 }); trust('mom', 2); }, why: 'She knows. And your mother likes her', rx: /this is|mom|name|r1/i }],
  [`Knock over the good glasses`, { mor: -1 }, 0, () => tf(`They were your grandmother's. All six go. It works; nobody's thinking about sisters.

[Mom] "Those came on a *boat*," she says, on her knees with a dustpan.

{r1} helps her. {Rls} doesn't look at you. Under the table {rls} holds up one piece of glass, and through it, very big, there's one eye.`), { do: () => { trust('mom', -5, 'Your grandmother\'s glasses'); rlx(ch(S.rid), { f: 12, j: 10 }); }, why: 'Six glasses that came on a boat', rx: /knock|glass|spill|distract/i }]
]);
RSC('rl_jour', { n: 'It\'s on my desk', bg: 'backroom', w: 'A car park, level minus three' }, () => tf(`{r1} doesn't get into the car. {Rls} talks through the window, looking at the lift.

[{r1}] "Somebody's sent us something about you," says {r1}. "It's a photo, and it's got a time on it. It's not me who's writing it. I'm not supposed to *know* about it."

{Rls}'s shaking a bit. It might be the cold.

[{r1}] "It runs on Sunday. If you ring them today and say it yourself, it's page nine. If you don't, it's page one. And I was never here."`), () => [
  [`Ring them. Say it yourself.`, { aura: 1 }, 6, () => tf(`"I was out. It was late. It was stupid. I trained the next day." That's the whole call.

Page nine. Under an advert for hearing aids.

On Sunday night there's a message with no words in it, only a photo of a hearing aid.`), { do: () => { aud('press', 7, 'You rang them first'); rlx(ch(S.rid), { a: 10 }); }, why: 'Page nine', fact: () => tf('{r1} risked {rlp} job to warn you about a story'), rx: /ring|call|say it|myself/i }],
  [`"Can't you kill it?"`, {}, -8, () => tf(`{Rls} takes a step back. The lift light goes on, and off.

[{r1}] "Do you know what you've just asked me?" says {r1}.

You do, a second too late.

[{r1}] "I came here to give you something," {rls} says. "And you asked for the rest of the drawer."`), { do: () => { rlx(ch(S.rid), { f: 40, a: -18 }); kn('night', 'You were out late, and there\'s a photo with a time on it', { st: 3, n: 20, h: 40 }); }, why: 'Page one', rx: /kill|stop|bury|can'?t you|delete/i }],
  [`"You shouldn't have come. Go. I'll be fine."`, { mor: 1 }, 7, () => tf(`[{r1}] "It'll be page one," says {r1}.

"I've been on page one."

{Rls} puts two fingers on the edge of the window. {Rls} leaves them there for a moment. You can see the prints on the glass all the way home.`), { do: () => { rlx(ch(S.rid), { a: 14, h: 5 }); kn('night', 'You were out late, and there\'s a photo with a time on it', { st: 3, n: 20, h: 40 }); }, why: 'Page one. But nobody lost a job', rx: /go|shouldn'?t|fine|safe|protect/i }]
]);
RSC('rl_post', { n: 'By accident', bg: 'phone', w: 'Nine minutes past noon' }, () => tf(`It was up for four minutes. That's what {rls} says. Four minutes.

It's a plate of pasta. It's a nice plate of pasta. And in the back of the spoon, upside down, very small, with no shirt on, there's you.

[{r1}] "I didn't *see* it," says {r1}. "I swear on my dog."

You've had two hundred thousand messages. ${rlOther(ch(S.rid)) ? `One of them's from ${rlOther(ch(S.rid))}. It just says *spoon.*` : 'One of them\'s from your mother. It just says *put a shirt on.*'}

{r1} has gained four hundred thousand followers since breakfast.`), () => [
  [`"You don't do anything by accident."`, { aura: 1 }, -2, () => tf(`It's quiet. Then the voice changes. It's lower, and there's nobody watching it.

[{r1}] "No," says {r1}. "I don't. I looked at that spoon for ten minutes. I wanted *one person* to know. And then I pressed it, and it's never one person."

It's the first time you've ever heard {rlo} say something that wouldn't make a good caption.`), { do: () => { rlx(ch(S.rid), { a: 7, kn: 1 }); rlSpoon(); }, why: 'It wasn\'t an accident', rx: /accident|know|liar|on purpose|meant/i }],
  [`Repost it. *Good spoon.*`, { aura: 4, fame: 2 }, 6, () => tf(`The internet has to lie down.

A cutlery company from Solingen writes to ${ch('agent') ? '{agent}' : 'you'}. They're completely serious. They want to know about *forks*.`), { do: () => { rlx(ch(S.rid), { a: 8, kn: 1 }); S.cash += 25e3; aud('online', 9, 'The spoon'); aud('brand', 5); rlSpoon(); }, why: 'You\'re official. In a spoon', rx: /repost|spoon|share|laugh/i }],
  [`"Take it down, and don't call me for a while."`, {}, -8, () => tf(`[{r1}] "It *is* down," says {r1} in a very small voice.

It's down. It's also on eleven thousand other pages, on a T-shirt, and on the side of a van.`), { do: () => { rlx(ch(S.rid), { f: 24, a: -9, st: 'cool', kn: 1 }); rlSpoon(); }, why: 'It\'s on a van', rx: /down|delete|don'?t call|over|done/i }]
]);
function rlSpoon() { const c = ch(S.rid); if (!c) return; kn('date', `Everybody's seen you in the back of ${nm1(c.id)}'s spoon`, { st: 3, n: 80, h: 24, w: [c.id], src: 'post' }); for (const o of rlAll()) if (o !== c) rlHear(o, c, 'post'); }
// Home, and the one you didn't ring.
RSC('rl_old', { n: 'Aisle three', bg: 'market', w: 'The supermarket at home, a Tuesday sort of light', }, () => tf(`You're holding two kinds of rice. It's been years since anybody's asked you to choose rice.

[{r1}] "The left one," says somebody. "She only ever uses the left one."

You know before you turn round. {Rls}'s got a basket on {rlp} arm and {rlp} hair's different, and {rls}'s looking at you as if you were a street {rls} used to live in.

[{r1}] "Four hundred and twelve days," says {r1}. "I'm not saying that I counted."`), () => [
  [`"I should've called."`, { mor: 1 }, 8, () => tf(`[{r1}] "Yeah," says {r1}.

{Rls} waits. There's normally a *but* after that. You don't put one.

[{r1}] "Huh," {rls} says. {Rls} takes the right-hand rice out of your hand and puts it back on the shelf. "You going to walk me home, or have you got people for that now?"

It's nine blocks. You do it in an hour and a half. {Rls}'s an electrician now. {Rls} points out every light that's hers.`.replace("that's hers", "that's {rlp} work")), { do: () => { rlx(ch(S.rid), { a: 22, h: 14, st: 'cas' }); }, who: 'rl_old', why: 'You didn\'t say "but"', fact: () => tf('You ran into {r1} at home. {Rls} said it had been 412 days'), rx: /should|sorry|called|call/i }],
  [`"You look good."`, {}, 1, () => tf(`[{r1}] "I look like somebody who's come from *work*," says {r1}. "You look good. You look like somebody ironed you."

It isn't quite an insult. {Rls} pays for {rlp} things. At the door {rls} turns round.

[{r1}] "I'm at the place on the corner Thursdays," says {r1}. "If you're somebody who does Thursdays."`), { do: () => rlx(ch(S.rid), { a: 6, h: 8 }), who: 'rl_old', rx: /good|beautiful|great|look/i }],
  [`"It's complicated now. My life."`, { mor: -2 }, -8, () => tf(`[{r1}] "Is it?" says {r1}. "That must be hard."

{Rls} looks at your watch. {Rls} looks at the rice.

[{r1}] "My dad died in March," {rls} says. "I sent you a message. It's fine. It must have been a *complicated* week."

You find it that night. It's there. It's got the little grey tick on it: seen.`), { do: () => { rlx(ch(S.rid), { a: -10, f: 24 }); ch(S.rid).rl.st = 'frd'; }, who: 'rl_old', why: 'You\'d seen it, and you hadn\'t answered', fact: () => tf('{r1}\'s father died. {Rls} wrote to you, and you never answered'), rx: /complicated|busy|life|different/i }]
]);
DAYH.push((d, q) => { const t = tripOn(); if (q || !t || !t.home || d === t.a || S.rold || !rlOk() || RL().some(c => c.rl.k === 'old') || S.rid || S.q.some(x => x.t === 'sc')) return; if (age() < 20) return; S.rold = 1; const G = rlG(), g = G === 'b' ? 'f' : G, c = rlAdd({ k: 'old', g, n: nmNew(/^(DOM|ESP|MEX|ARG|COL)$/.test(S.p.nat) ? 'es' : 'en', '', g), ct: t.c, vo: vMe() }, 40, 60); c.rl.c = t.c; c.rl.n = 1; S.rid = c.id; S.q.push({ t: 'sc', id: 'rl_old' }); });
// Things that only happen to some of them, once there's something to lose.
DAYH.push((d, q) => { if (q || !adult() || S.rid || !(wdn(d) === 2 || wdn(d) === 5)) return; const L = RL().filter(c => c.rl.n > 1 && c.id !== 'love' && c.rl.st !== 'cool'), o = L.find(c => c.rl.k === 'jou' && !c.rl.sp && c.rl.a > 40 && (S.outs || []).some(x => x.nt && d - x.d < 12)) || L.find(c => c.rl.k === 'inf' && !c.rl.sp) || L.find(c => c.rl.n > 3 && !c.rl.mm && ch('mom') && tripOn()?.home); if (!o || !chance(.4)) return; const id = o.rl.k === 'jou' && !o.rl.sp ? 'rl_jour' : o.rl.k === 'inf' && !o.rl.sp ? 'rl_post' : 'rl_mom'; if (id === 'rl_mom') o.rl.mm = 1; else o.rl.sp = 1; rlQ(id, o, { n: 0 }); });
// You end it.
RSC('rl_end', { n: 'How do you say it?', bg: 'phone', w: 'You, a phone, and {r1}\'s name on it' }, () => tf(`You've typed it four times. *Hey, can we talk.* Everybody on earth knows what that means.

{r1}'s last message is still there above it. It's a photo of a dog in a hat.`), () => [
  [`Go there, and say it to {rlp} face`, { mor: -3 }, 8, () => tf(`{Rls} opens the door in socks. {Rls} looks at you, and {rls} knows, and {rls} lets you say it anyway, because you came.

[{r1}] "Did you rehearse in the lift?" says {r1}.

"Yeah."

[{r1}] "It was good," {rls} says. {Rls}'s leaning on the door frame quite hard. "Seven. You lost me a bit in the middle."`), { do: () => { const c = ch(S.rid); rlGone(c, 'you'); c.rl.st = c.rl.a > 40 ? 'ex' : 'frd'; c.rl.lie = 0; }, why: 'You went there', rx: /go|face|door|person/i }],
  [`Send it as a text`, { mor: -1 }, -6, () => tf(`It says *delivered*. Then it says *read*. Then for eleven hours it doesn't say anything.

[{r1}] "k," says {r1}.

You've been fined by leagues. You've been spat on by grandmothers. Nothing's ever been as cold as that one letter.`), { do: () => { const c = ch(S.rid); rlx(c, { f: 24 }); rlGone(c, 'you'); }, why: 'By text', rx: /text|message|send|write/i }],
  [`Just stop answering`, { aura: -1 }, -12, () => tf(`It's the easiest thing in the world. It's nothing. You just do nothing, every day.

There's a message on the second day, and on the fourth. On the ninth there's one that starts *I hope you're OK, I mean that*, and you don't open the rest. It stays there. You can see the first line every time you look for something else.`), { do: () => { const c = ch(S.rid); c.rl.lie = 1; rlx(c, { f: 60 }); rlGone(c, 'you'); }, why: 'You disappeared', rx: /stop|ghost|nothing|ignore|block/i }]
]);
A.rlend = id => { const c = ch(id); shut(); if (!c?.rl || !canGo0()) return; snap({ k: 'day' }); S.rid = id; startScene('rl_end'); save(); draw(1); };
A.rltalk = id => { const c = ch(id); shut(); if (!c?.rl || !canGo0()) return; snap({ k: 'day' }); S.rid = id; c.rl.wh = 1; startScene(c.rl.x === 2 && c.id !== 'love' ? 'rl_key' : 'rl_what'); save(); draw(1); };

// ---------- the phone ----------
const RLT = [
  ['not', /\b(?:not|never|ain'?t|aren'?t)\b.{0,26}\b(?:exclusive|together|a couple|official|my (?:girl|man|woman|wife|bitch|girlfriend|boyfriend|wifey)|your (?:man|boyfriend|girlfriend))\b|\bdo what(?:ever)? i want\b|\bdon'?t own me\b|\bjust (?:having fun|casual|vibing)\b|\bi'?m single\b|\bseeing other people\b/i],
  ['frd', /\b(?:just|only) (?:a |my |an old )?(?:friend|cousin|homie)\b|\bnothing (?:happened|going on)\b|\bsh?e'?s nobody\b|\bmy cousin\b/i], ['exc', /\bonly you\b|\bjust you and me\b|\bbe (?:exclusive|official|my (?:girl|girlfriend|boyfriend|man))\b|\bmake it official\b|\byou'?re the only one\b/i],
  ['end', /\b(?:it'?s|we'?re) (?:over|done|finished)\b|\bbreak(?:ing)? up\b|\b(?:don'?t|stop) (?:text|call|writ)\w* me\b|\bleave me alone\b|\bend this\b/i], ['who', /\bwho (?:was|is|'?s) (?:that|he|she|the guy|this guy)\b|\bwho (?:are|r) (?:you|u) with\b|\bseeing (?:somebody|someone|anybody|anyone) else\b/i],
  ['nud', /\b(?:nudes?|naked|undress\w*|lingerie|what are you wearing|sexy pic\w*)\b/i], ['bad', /\b(?:stupid|dumb|crazy|psycho|ugly|hoe|slut|whore|bitch|puta|shut up|fuck you|annoying)\b/i],
  ['out', /\b(?:come (?:over|out|through)|link(?: up)?|pull up|hang ?out|see (?:you|u) (?:tonight|tomorrow)|let'?s (?:go|get|meet|eat)|take you (?:out|to)|dinner|drinks?|free (?:tonight|tomorrow)|date night|wanna go|want to go|see you)\b/i], ['luv', /\bi love (?:you|u)\b|\blove (?:you|u)\b|\bte amo\b|\bmiss (?:you|u)\b/i], ['sry', /\b(?:sorry|my bad|apolog\w+|forgive)\b/i]
];
function rlTalk(c, t) {
  const r = c.rl; if (!r) return null; const k = RLT.find(x => x[1].test(t))?.[0], J = RLA[r.k]?.jl ?? .4, R = (l, tr = 0) => ({ m: [].concat(l).map(x => ({ t: vMsg(tf(x), c), o: hsh(x) })), tr }), F = (key, l) => fresh1('rlt' + key, l); r.lt = dnow(); r.wt = 0; r.ig = 0;
  if (!rlLive(c)) { if (k === 'out') return R(F('xo', [`no. but thank you for asking like a person`, `I've got somebody. you know I've got somebody`, `we did that. we were bad at it`])); if (k === 'sry') { rlx(c, { f: -20 }); return R(F('xs', [`ok. thanks. it's late but it's not nothing`, `I needed that in the spring. but ok`]), 4); } return R(F('x', [`what do you want`, `new phone who's this. (I know who it is)`, `I'm at work. be quick`, `this is weird. is it weird? it's weird`, `I hope you're good. I mean it. I'm going to put the phone down now`])); }
  if (k === 'not') { const x0 = r.x; rlx(c, { x: 1, f: x0 === 2 ? 44 : r.a > 60 ? 14 : 2, a: x0 === 2 ? -20 : r.a > 60 ? -6 : 0 }); if (/\bbitch\b/i.test(t)) { rlx(c, { f: 12 }); return R(F('nb', [`first of all: NOBODY'S bitch. second of all: agreed. third of all, say it like that again and you'll be talking to the wall`, `"not my bitch". wow. did you practise that. ok. same to you, then. you're not mine either. enjoy your evening`]), -5); } fact(tf(`You told ${nm1(c.id)} you're not exclusive`)); return R(x0 === 2 ? [`you said ONLY ME`, `in the car. with your mouth`] : r.w === 'fun' ? F('nf', [`babe I KNOW. I've got a date in like an hour`, `correct. and neither am I. we're so healthy`]) : r.a > 60 ? F('na', [`ok`, `ok. I heard you. I'm just going to need a minute with that one`]) : F('n', [`fair. then don't get weird when you see me with somebody`, `cool. good. just say it before a newspaper does, that's all I ask`]), x0 === 2 ? -14 : r.a > 60 ? -4 : 1); }
  if (k === 'frd') { const n = S.rlw?.c === c.id && dnow() - (r.hr || 0) < 9; rlx(c, { f: n ? -10 : 0, lie: n ? 1 : r.lie }); if (n && S.rlw.w && ch(S.rlw.w)) rlQ('rl_gc', c, { n: 8, c2: S.rlw.w }); return R(n ? F('fr', [`a friend. ok. do all your friends hold you by the belt`, `ok. I'm choosing to believe that. remember that I CHOSE`]) : F('f0', [`who's a friend? I didn't ask. now I'M asking`, `why are you telling me that. what happened`]), n ? 1 : -1); }
  if (k === 'exc') { if (r.a > 44 && r.w !== 'fun' && r.f < 50) { rlx(c, { x: 2, a: 12, st: 'see', f: -15 }); if (!ch('love')) S.rlv = c.id; fact(tf(`You promised ${nm1(c.id)}: only ${rp(c, 'o')}`)); return R(F('e', [`don't say that if you're bored. are you bored?`, `ok. OK. I'm going to go and scream into a cushion and then I'm going to answer you like an adult`]).concat ? [F('e', [`don't say that if you're bored`, `ok wait. let me sit down`]), `yes. fine. yes. only you`] : [], 8); } return R(r.w === 'fun' ? F('ef', [`noooo. no. you're lovely. no. don't ruin it`, `I'm not built for that, babe. you're not either. look at your WEEK`]) : F('en', [`you've known me for like nine minutes`, `ask me that when I'm not angry with you`]), 0); }
  if (k === 'end') { rlx(c, { f: 10 }); rlGone(c, 'you'); return R(r.a > 50 ? F('gd', [`by TEXT`, `you couldn't even ring`]) : F('g0', [`ok lol`, `yeah I think so too. take care of your knees`]), -8); }
  if (k === 'who') return R(r.x === 1 ? F('w1', [`somebody who's got a car and asks before he orders for me. your rule, remember?`, `you don't get to ask that. you had that clause REMOVED`]) : r.x === 2 ? F('w2', [`my brother. are you jealous of my BROTHER`, `there's nobody. there's you and there's a cat`]) : F('w0', [`why. what are we?`, `is that a question or are you worried`]), r.x === 1 ? -1 : 1);
  if (k === 'nud') return R(F('nu', [`no. my phone's got my mother's photos on it and yours has got four lawyers`, `best I can do is this: 🧦`, `buy me dinner first. a real dinner. with a starter`, `absolutely not. it'd be on a van by Friday`]), 0);
  if (k === 'bad') { rlx(c, { f: 22, a: -8, h: -4 }); if (r.f > 70) { rlGone(c, 'you'); r.st = 'gone'; return R([`ok. we're done. don't write to me again`], -14); } return R(F('b', [`say that again and it's the last thing you ever say to me`, `wow. ok. phone down. call me when you've found your manners`, `I'm going to screenshot this and frame it as a WARNING to other people`]), -7); }
  if (k === 'out') { if (r.st === 'cool') return R(F('oc', [`I'm still angry. ask me when I'm not`, `no. (ask me again on Sunday)`]), 0); const l = [0, 1, 2, 3].map(i => dnow() + i).filter(x => (x > dnow() || dyLeft() > 0) && !/^(match|camp|after)$/.test(dkAt(x)) && !goNo(c, x, { ct: cyClub() }) && !calTaken(x, 2)); if (r.c !== cyMe() && !/^(fly|mod|act|inf)$/.test(r.k)) return R(F('of', [`I'm in ${cyN(r.c)}. you've got a jet or a friend with a jet. come HERE`, `there's an ocean in the way. or a train. either way it's your turn`]), 1); if (!l.length) return R(F('on', [`can't this week. I've got a life, you should see it, it's exhausting`, `I'm working. all of it. every day. next week?`]), 0); const ks = /\bclub|danc|party/i.test(t) ? 'club' : /\bwalk|park/i.test(t) ? 'walk' : /\bdrinks?|bar\b/i.test(t) ? 'roof' : 'din', P = plO(ks + '.' + cyMe()) || plO('din.' + cyMe()); if (!P) return null; const x = l[0]; const o = calAdd({ k: 'out', d: x, p: 2, n: plN(P), pl: P.id, c: P.ct, w: c.id, st: 'yes' }); rlx(c, { h: 2, a: 1 }); return R([F('oy', [`ok. {w}. {p}`, `{w}. {p}. if you're late I'm ordering without you`, `took you long enough. {p}, {w}`]).replace('{w}', dyWhen(x)).replace('{p}', plN(P).replace(/^(The|A|An) /, m => m.toLowerCase()))], 2); }
  if (k === 'luv') return R(r.a > 70 ? F('l1', [`don't. I'm at work. now I'm crying at WORK`, `yeah. me too. it's really annoying`]) : r.a > 40 ? F('l2', [`that's a big word for a Tuesday`, `careful. I might believe you`]) : F('l0', [`you don't know my middle name`, `are you drunk`]), r.a > 40 ? 3 : -1);
  if (k === 'sry') { const f0 = r.f; rlx(c, { f: -16 }); return R(f0 > 40 ? F('s1', [`ok. I'm still angry but it's got smaller`, `say what for. I want to hear you say what for`]) : F('s0', [`it's ok. idiot`, `for what. what did you DO`]), 3); }
  if (Math.random() < .4) { const l = (RLA[r.k] || RLA.gen).hi, u = c.m.slice(-26).map(m => m.o), z = l.filter(x => !u.includes(hsh(x))); if (z.length) return R(z[Math.floor(Math.random() * z.length)], 1); } return null;
}
// For the contact sheet and for the page that has all of them on it.
const RLST = { talk: 'You\'re texting', cas: 'You see each other', see: 'You\'re seeing each other a lot', cool: 'Not talking to you right now', ex: 'It\'s over', old: 'From before', frd: 'A friend now', gone: 'It ended badly' }, RLX = ['Nobody\'s said what this is.', 'You\'ve both said it: you\'re not exclusive.', 'You promised: nobody else.', 'It\'s "fine". That\'s the word that was used.'];
const rlMood = r => r.f > 60 ? 'Furious with you' : r.f > 34 ? 'Annoyed with you' : r.j > 40 ? 'Suspicious' : r.a > 72 ? 'In deep' : r.a > 48 ? 'Likes you' : r.a > 25 ? 'Curious' : 'Drifting off', rlWhere = r => { const n = dnow() - (r.ls || dnow()); return `${cap1(cyN(r.c))}. ${n < 1 ? 'You saw each other today' : n === 1 ? 'You last saw each other yesterday' : n < 40 ? `You last saw each other ${n} days ago` : 'You haven\'t seen each other for a long time'}.`; };
const rlSheet = c => { const r = c.rl; if (!r) return ''; const lv = rlLive(c); return `<div class="rlb"><p><b>${esc(lv ? r.st === 'cool' ? RLST.cool : RLST[r.st] : RLST[r.st])}</b>${lv ? `<span>${esc(rlMood(r))}</span>` : ''}</p><p>${esc(lv ? RLX[r.x || 0] : '')} ${esc(rlWhere(r))}${r.lie && lv ? ' You\'ve told a lie that hasn\'t come out yet.' : ''}${r.sec ? ` When ${rp(c, 's')} was nine, ${rp(c, 's')} ${esc(r.sec)}.` : ''}</p>${lv ? `<div class="g2"><button class="btn alt" data-a="rltalk" data-v="${esc(c.id)}">What are we?</button><button class="btn alt" data-a="rlend" data-v="${esc(c.id)}">End it</button></div>` : ''}</div>`; };
A.dates = () => {
  const L = S.chat.filter(c => c.rl).sort((a, b) => rlLive(b) - rlLive(a) || b.rl.a - a.rl.a), G = rlG(); if (!adult()) return toast('That starts at eighteen.'); sheet('Dating', `${L.length ? L.map(c => `<button class="nw flat" data-a="who" data-v="${esc(c.id)}"><span class="nw-i">${cav(c)}</span><span class="grow"><b>${esc(c.n)}</b><small>${esc(rlLive(c) ? `${rlMood(c.rl)}. ${['Nothing said yet', 'Not exclusive', 'Only you two', '"It\'s fine"'][c.rl.x || 0]}. ${cap1(cyN(c.rl.c))}` : RLST[c.rl.st])}</small></span>${ic('fwd', 18)}</button>`).join('') : '<p>Nobody at the moment. You meet people by going places: a roof, a club, a front row, the queue at a van at four in the morning.</p>'}<h3 class="oh">Who you're into</h3><div class="seg">${[['f', 'Women'], ['m', 'Men'], ['b', 'Both']].map(x => `<button data-a="rlg" data-v="${x[0]}" aria-pressed="${G === x[0]}">${x[1]}</button>`).join('')}</div><button class="btn wide" style="margin-top:16px" data-a="tray" data-v="out">Go out</button>`);
};
A.rlg = v => { S.rlg = v; save(); A.dates(); };
const rlFact = c => { const r = c?.rl; return r ? `YOU AND THE PLAYER: ${RLST[r.st]}. ${RLX[r.x || 0]} You've been on ${r.n} dates. Affection ${Math.round(r.a)}, attraction ${Math.round(r.h)}, frustration ${Math.round(r.f)}, jealousy ${Math.round(r.j)} of 100. You want: ${{ fun: 'fun, nothing heavy', more: 'something real', fame: 'to be seen, and to be taken seriously', slow: 'something slow and private' }[r.w]}. You live in ${cyN(r.c)}.${S.rlw?.c === c.id && r.hr && dnow() - r.hr < 14 ? ` You found out the player was seen with ${S.rlw.n}.` : ''} You're an adult with a job, other options and self-respect: you can say no, get angry, go quiet, see somebody else or end it. You only know what the player told you, what's been in the papers and what you saw yourself. Nothing sexual in writing.` : ''; };
const rlFacts = () => adult() ? S.chat.filter(c => c.rl).slice(0, 8).map(c => `${c.n}, ${c.role}: ${RLST[c.rl.st]}. ${rlLive(c) ? RLX[c.rl.x || 0] + ' ' + rlMood(c.rl) + '.' : ''}`) : [];
NOWS.push(() => { if (!S || !adult()) return; const c = RL().find(c => c.rl.f > 46 && c.id !== 'love'); return c && { p: 44, img: cav(c), h: `${nm1(c.id)}'s angry with you`, t: S.rlw?.c === c.id && S.rlw.n ? `${cap1(rp(c, 's'))} knows about ${S.rlw.n}.` : 'You should probably say something.', a: 'openc', v: c.id }; });
// Typed: "I want to meet a girl", "break up with Noa", "call my ex".
function rlSay(t) {
  if (!rlOk() || t.length > 160 || S.must) return; const c = whoIn(t), L = S.chat.filter(x => x.rl);
  if (/\b(?:break(?:ing)? up|split up|end (?:it|things)|dump|leave|finish) (?:with )?\w/i.test(t) && c?.rl && rlLive(c)) return { run: () => A.rlend(c.id) };
  if (/\b(?:what are we|define|make (?:it|us|her|him) (?:official|exclusive)|ask \w+ (?:out|to be) )/i.test(t) && c?.rl && rlLive(c)) return { run: () => A.rltalk(c.id) };
  if (/\b(?:call|text|hit up|see|link|meet(?: up with)?) (?:my|an?|the|one of my) (?:old |ex)\b|\bmy ex\b|\bold (?:flame|fling|girl|bitch|shorty)\b/i.test(t)) { const x = L.find(x => x.rl.k === 'old') || L.find(x => !rlLive(x)); if (x) return { run: () => A.openc(x.id) }; if (tripOn()?.home || cyMe() === cyHome()) return; return { n: 'Nobody has picked up', w: 'On your phone', bg: 'phone', fx: {}, t: `You scroll down a long way. There are names in there from three phones ago. The one you're looking for's from home, and you'd have to go home for that. Some people you can't text. You've got to run into them.` }; }
  if (/\b(?:meet|find|get|pull|bag|look(?:ing)? for|pick up) (?:me )?(?:a |some |some? ?new |another |somebody|someone|new )[\w ]{0,14}\b(?:girls?|shorty|shorties|bitch(?:es)?|women|woman|guys?|man|men|one|body|people|date|boyfriend|girlfriend)\b|\bmeet (?:somebody|someone|new people|girls|women|guys)\b/i.test(t)) { const me = cyMe(), P = ['club.', 'roof.', 'late.', 'din.'].map(k => plO(k + me)).find(P => P && P.p.some(pOk) && rlCan(P).length); if (!P) return { run: () => { toast('Too late for today. Try tomorrow evening.'); } }; return { run: () => { if (!canGo0()) return; const c = outCost(P, [], fitBest(P)); if (S.cash < c) return toast(`That's ${eur(c)}. You haven't got it.`); snap({ k: 'say', v: t }); S.rid = ''; S.mt = null; S.story.push({ me: 1, t, i: S.s, y: S.y }); outGo(P, { sc: 'rl_meet' }); save(); draw(1); } }; }
}
