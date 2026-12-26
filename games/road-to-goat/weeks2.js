// Road to GOAT: week to week, part two. Cameras, headlines, the people at the gate, and the things you don't tell anybody.
// ---------- the man behind the bins ----------
Object.assign(TK, { last1: () => last().toUpperCase(), tabn: () => 'THE LATE EDITION' });
WEEK('w_pap', { n: 'The man behind the bins', k: 'drama', who: '', bg: 'paps', w: 'Monday, six in the evening, taking the rubbish out', tg: /\b(paparazzi|paps?|photographers?|cameras?)\b/i, c: () => S.fame > 18 && S.sm.length > 2 && !S.pap }, `There's a man behind your bins. He's sitting on a folding stool, and he's got half a sandwich.

[{cam}] "Don't hit me," he says. "I've got a kid at a private school."

He's called {cam}. He's got a lens as long as your arm, and he turns the back of the camera round to show you, quite proudly, like a man with a baby.

It's you. It's last Thursday, four in the morning, on the kerb outside your own door, with your head in your hands. You remember that night. You'd thought you were on your own in it.

[{cam}] "It's a beautiful picture," says {cam}. "I mean that. From them I get two thousand. From you I'd take three."`, [
  ['Pay him the three', { cash: -3000, mor: -2 }, 0, `He deletes it in front of you. He shows you the empty screen, like a magician.

[{cam}] "Pleasure," says {cam}. He gives you a *card*. It's got a little camera on it.

You're in the shower when it comes to you. You stand there with shampoo in your eyes.

Cameras have got two cards.`, { do: () => { S.pap = 1; npc('cam'); later('w_pap2', 5); }, fact: 'You paid {cam}, the photographer behind your bins, three thousand to delete a picture', why: 'Cameras have got two cards' }],
  ['Hold your hand out. "Give me the card"', { aura: 3, fame: 2, mgr: -1 }, 0, `[{cam}] "That's theft," says {cam}.

"Then call somebody. Tell them where you were sitting."

He thinks about it. He finishes the sandwich first. Then he opens a tiny door in the side of the camera, and he puts the card in your hand, and it's warm.

[{cam}] "I'm good at this, you know," he says while he's folding up the stool. "I did wars. Nobody buys *wars*."

You put the card in the drawer. You haven't looked at the rest of what's on it. You think about that quite a lot.`, { do: () => { S.pap = 2; npc('cam'); later('w_pap2', 5); }, fact: 'You took the memory card off {cam}, the photographer. You have never looked at what else is on it', why: 'He used to do wars' }],
  ['"What if I give you a better one?"', { aura: 4, fans: 2 }, 0, `He stops chewing.

"Every other Friday," you say. "Six o'clock. I walk out of that door and I look up. You get your picture. And you leave my mom alone, you leave my friends alone, and you never sit back here again."

[{cam}] "It doesn't work like that," says {cam}.

"How does it work?"

He looks at his sandwich. He looks at your bins. It's started to rain a bit.

[{cam}] "It works like that," says {cam}.

You shake on it. His hands are freezing. On Friday you bring him a coffee, and it's a really good picture.`, { do: () => { S.pap = 3; npc('cam'); later('w_pap2', 6); }, fact: 'You have a deal with {cam}, the photographer: one good picture every other Friday, and he leaves your people alone', why: 'It works like that' }]
]);
WEEK('w_pap2', { n: 'The folding stool', k: 'drama', nx: 1, who: '', bg: 'paps', w: 'A Friday, six o\'clock', c: () => !!S.pap && S.pap < 4 }, () => S.pap === 3 ? `He's standing there without his camera. You've never seen him without it. He looks like a man who's forgotten his arm.

[{cam}] "I'm not here," says {cam}. "This isn't me."

He's looking down the street.

[{cam}] "There's two new ones. Young. They've got a motorbike and a *drone*. They've been in the tree since lunch. They don't want you, they want ${ch('love') ? '{lov}' : ch('mom') ? 'your mom' : '{f1}'}. They want ${ch('love') ? '{lovo}' : ch('mom') ? 'her' : '{f1o}'} coming out in a dressing gown." He does up his jacket. "I've got a *kid*," he says. "There's things you don't do."` : S.pap === 2 ? `It's on the front page. It's not the kerb. It's your ${ch('mom') ? 'mother' : 'friend'}, with ${ch('mom') ? 'her' : 'the'} shopping, bending down to pick up an orange. They've put a red circle round a hole in the coat.

*MILLIONAIRE'S ${ch('mom') ? 'MOM' : 'BEST MATE'} IN RAGS.* Photo: {cam}.

He's there when you come out. He's not even hiding. He's brought the stool.

[{cam}] "You took my card," {cam} says. "I had three hundred pictures of my daughter on that."` : `[{cam}] "Funny thing," says {cam} from behind the bins.

It's the kerb. It's you, four in the morning. It's the same picture. Of course it is.

[{cam}] "I found it," he says. "On the *other* one. I felt terrible. I thought, I'll go straight to him." He's got the good grace to look at his shoes. "It's gone up a bit," says {cam}. "It's five."`, [
  [() => S.pap === 3 ? 'Go up to the tree' : S.pap === 2 ? 'Give him the card back' : '"Sell it"', () => S.pap === 3 ? { aura: 5, fans: 3, fame: 2 } : S.pap === 2 ? { mor: 3 } : { aura: 5, fans: 6, mor: 2 }, 0, () => S.pap === 3 ? `You bring a ladder. You bring two plates.

There's a boy up there with a helmet on. He's about twenty, he's been there for seven hours, and he really needs the toilet.

"It's rice," you say, and hold the plate up.

He eats it in the tree. It'd be rude not to. Then he comes down, and he uses your bathroom, and he washes the *plate*.

The drone's still up there. It films all of it. That's the picture that goes round: you on a ladder, passing rice into a tree.` : S.pap === 2 ? `You go in and get it. You never put it in anything. You tell him that.

He holds it like it could break. He puts it into the camera right there, on the pavement, and he goes through it, click, click, and you see his face go.

It's a little girl on a beach. It's three hundred times the same little girl.

[{cam}] "She lives with her mother," says {cam}. "I get her in August."

There's a parcel on Monday. It's a coat. It's a really good coat. *For the lady,* it says. *With an orange in the pocket.*` : `[{cam}] "What do you mean, sell it?" says {cam}.

"Sell it. I look tired. I *was* tired."

So he does. Page one. You, on the kerb, with your head in your hands.

You put your own words under it, before anybody else can: *Thursday, 4 a.m. Couldn't sleep. Sometimes it's like that.*

Two hundred thousand people write back. They don't write about football. They write what time it is where *they* are.`, { do: () => { S.pap = 4; }, fact: () => 'You found out who sits behind the bins, and why', why: 'You went out there' }],
  [() => S.pap === 3 ? '"Thanks. I owe you one." Stay inside' : S.pap === 2 ? 'Have a lawyer write to him' : 'Pay the five', () => S.pap === 3 ? { mor: 1 } : S.pap === 2 ? { cash: -4000, mgr: 1 } : { cash: -5000, mor: -4 }, 0, () => S.pap === 3 ? `You draw the curtains. You all eat in the hall, on the floor, where there's no window. It's actually quite nice.

At nine there's a shout, and a branch, and then a lot of swearing. You find a glove in the hedge the next morning.

{cam} doesn't mention it. He's got a scratch all the way down his nose. He takes his Friday picture, and he says, "Chin up. No, *up*."` : S.pap === 2 ? `{law1} is very good. There's a line now. It's painted on the actual pavement, it's fifty metres from your door.

He sets up his stool at fifty metres and ten centimetres. He gets a longer lens.

He never says anything. He waves.` : `He deletes it. He shows you both cards this time. He even turns his pockets out.

[{cam}] "You're a gentleman," says {cam}.

In April there's a book. It's called *4 A.M.* It's got forty footballers in it, on forty kerbs. You're on the cover. You've got to admit it's a beautiful picture.`, { do: () => { S.pap = 4; }, why: () => 'He is just a man with a stool' }]
]);
WEEK('w_lens', { n: 'Two motorbikes', k: 'drama', who: () => cr1(0)?.id || 'pal', bg: 'ride', w: 'After midnight, the ring road', tg: /\b(car chase|motorbikes?|chasing us|followed (?:us|me|by))\b/i, c: () => S.fame > 42 && S.sm.length > 6 && !S.lns }, () => `There's one light in the mirror. Then there's two, and they're very close together, and they're getting bigger.

[Driver] "It's only photographers," says the driver. He's sixty. He's called Bruno. He's gone from ninety to a hundred and thirty without noticing.

A flash. It's white in the whole car. ${crewN() ? `{f1}'s got a hand up in front of {f1p} face.` : `You've got a hand up in front of your face.`} One of them's right next to you now, he's riding with *one hand*, he's got the camera in the other one, and he's shouting your name like you're old friends.

There's a bend coming. It's got a sign with a skull on it.`, [
  ['"Slow down, Bruno. Stop the car"', { aura: 4, mor: 1 }, 0, `[Driver] "Here?" says Bruno.

"Here."

It's so quiet. The two of them stop as well, they don't know what else to do. They get their helmets off. One's a girl. She's got braces.

You get out. You stand on the hard shoulder in your socks, with trucks going past, and you put your arms out: *go on then.*

She takes the picture. She takes one. She looks at it on the little screen, and then she looks at the bend.

[Girl with the helmet] "We were doing a hundred and forty," she says. It's like she's only just read it somewhere.`, { do: () => { S.lns = 1; }, fact: 'Two photographers chased your car at a hundred and forty. You made the driver stop, and stood there and let them take the picture', why: 'They did not know what else to do' }],
  ['"Lose them"', () => S.dl ? { mor: -1, aura: 2 } : { mor: -9, mgr: -2 }, 0, () => S.dl ? `It turns out Bruno drove an ambulance for thirty years.

You've never *felt* anything like it. He goes round that bend like a tray going round a waiter. He switches the lights off. He goes *into* a car wash.

You sit there in the dark with the brushes going round, all of you holding on to each other, and outside there's two motorbikes going past, very fast, in the wrong direction.

[Driver] "Wax?" says Bruno.` : `You make the bend. The first bike makes the bend.

There isn't a bang. There's a long scraping noise, and it goes on for much longer than you think a thing like that could.

You run back. Everybody runs. He's sitting up against the rail with one shoe on. He's got his phone in his hand, and he's trying to dial, and his thumb's pointing the wrong way.

He's twenty-two. He'll walk by the summer. You ring the hospital every day for three weeks, and every day the nurse says: "Are you family?"

"No," you say.`, { do: () => { S.dl = chance(.5) ? 1 : 0; S.lns = 1; }, fact: () => S.dl ? 'Your driver lost two photographers in a car wash. He used to drive an ambulance' : 'A photographer came off his bike while he was chasing your car. You rang the hospital every day', news: ['Crash on the ring road', 'Police are looking into a chase involving photographers and a car carrying {last}. Everybody is asking the same question: for a picture of what?'], why: () => S.dl ? 'Wax?' : '"Lose them," you said' }]
]);
WEEK('w_dms', { n: 'A man with a golden retriever', k: 'drama', who: '', bg: 'home', w: 'The night after the defeat', tg: /\b(haters?|hate (?:comments?|messages?|mail)|(?:my|the) dms|comments|trolls?)\b/i, c: () => S.sm[0]?.w < 0 && S.sm[0]?.mi > 0 && S.fame > 14 }, `Four thousand messages. You know you shouldn't. You're in bed, it's twenty past two, and your thumb's just doing it.

Snake. Fraud. Donkey. A lot of donkeys. Then there's one that makes you sit up.

*i hope your mother gets what mine got,* it says. *and i hope you have to watch.*

You look at the picture. It's a man of about forty-five with a golden retriever. They're both laughing. He's a dentist. He's got *reviews*.`, [
  ['Write back', { mor: 2, aura: 2 }, 0, `You don't know what to say, so you just write: *Hi. I got your message.*

It takes eleven seconds.

*OMG,* he writes. *is this really you?? huge fan!!! sorry about before was just frustrated lol. any chance of a shirt for my lad*

You put the phone down on your chest. You look at the ceiling.

*What did your mother have?* you write.

The three little dots come. They go away. They come back. They go on till ten past three.

It's a long message. It's about a bed by a window, and a match that was on, and that you scored. She'd clapped, he writes.`, { fact: 'A dentist wished your mother dead. You wrote back, and he told you about his own', why: 'She had clapped' }],
  ['Post it. With his name on it', { fans: 3, aura: 2, mor: -3 }, 0, `It takes the internet nine minutes to find his practice.

By breakfast it's shut. There's red paint on the door. By lunch his wife's written to you. By the evening it's his *son*. He's fourteen, he's got your shirt, he isn't allowed to go to school.

It's not that the man didn't deserve anything.

You take it down. It doesn't matter any more, though. It's everywhere. It's got a *song*.`, { fact: 'You posted a hate message with the man\'s name on it. The internet did the rest, and it did too much', tw: ['found the dentist. everyone go say hi 🙂'], why: 'It has got a song' }],
  ['Phone in the freezer. Go to sleep', { mor: 3, fit: 4 }, 0, `Next to the peas.

You lie there and wait for the feeling that you're missing something. It comes. You let it come. After a while it gets bored and goes.

In the morning it takes four minutes to thaw. There's one message on it that you read. It's your mom.

*did you eat*`, { why: 'Next to the peas' }]
]);
WEEK('w_hot', { n: 'You are live', k: 'drama', who: () => cr1(0)?.id || 'pal', bg: 'home', w: 'Sunday, on the couch', tg: /\b(live ?stream|went live|go live)\b/i, c: () => S.fame > 24 && S.sm.length > 3 && !S.hot }, () => `Your phone's propped up against the fruit bowl. You're eating cereal in your underwear, and you're telling {f1} what you *really* think.

You're on a roll. You've done the new away kit ("a fucking *shower curtain*"). You've done the team bus. You've done the song they play after goals. You're just getting started on the president's hair.

[{f1}] "${first()}," says {f1}.

"It's *painted* on. I stood behind him. It's *paint*."

[{f1}] "${first()}. The light's on."

There's a little red light. There's a number next to it. It says 41,206. While you're looking at it, it says 58,000.`, [
  ['Lean in. "And another thing"', { fame: 6, aura: 5, mgr: -4, fans: 5 }, 4, () => `You do twenty more minutes. You take *questions*. {F1} is on the floor.

By midnight there's a shower-curtain company that'd like to talk.

The club rings at nine. There's going to be a fine. There's going to be a *meeting*. The president walks in, looks at everybody, and takes it off.

It's not paint. It's a *wig*. He puts it down on the table.

[President] "Forty years," he says. "You're the first one who's said it to my face. In a manner of speaking."`, { do: () => { S.hot = 1; }, fol: .06, tw: ['41 thousand of us listening to him destroy the president\'s hair in his underwear eating cereal. this is cinema'], fact: 'You went live by accident and told fifty-eight thousand people that the president\'s hair is painted on. It is a wig', why: 'And another thing' }],
  ['Put the bowl over the phone', { mor: -2, fame: 3 }, 2, () => `Milk goes everywhere. It's still live. For four minutes a hundred thousand people watch the inside of a cereal bowl and listen to you both whisper.

[{f1}] "Is it off?" whispers {f1}.

"I think it's off."

[{f1}] "Say something bad and see."

You say something bad and see.`, { do: () => { S.hot = 1; bump('mgr', -3); }, fol: .04, fact: 'A hundred thousand people watched the inside of your cereal bowl', why: 'You said something bad to see' }]
]);
WEEK('w_ult', { n: 'The folding chair', k: 'drama', who: '', bg: 'ultras', w: 'Tuesday, 7.40 a.m., the training ground gate', tg: /\b(ultras|fans? (?:angry|protest)|protest)\b/i, c: () => lost(3) && R(S.club) > 68 }, `They've closed the gate from the outside. There's about forty of them. Nobody's shouting. That's what's wrong with it. Forty men with their arms folded, all in black, and it's so quiet you can hear a flag.

There's a folding chair in the middle of the road. It's empty.

[Man with the megaphone] "It's for you," he says. He doesn't use the megaphone. "We just want to talk."

Behind you there's six cars. Nobody's getting out. You can see {pal} in your mirror. He's studying his dashboard.`, [
  ['Get out and sit down on it', { aura: 7, fans: 9, team: 3, mor: 1 }, 0, `It's a cheap one. It creaks.

He squats down in front of you. He's got a scar through his eyebrow and reading glasses on a string.

[Man with the megaphone] "My father died in March," he says. "I've got his seat. I sat in it on Sunday, and I was *glad* he wasn't there. You understand? I was glad."

You haven't got anything. You had some sentences, you'd got them from the press officer.

"I was shit on Sunday," you say.

There's a sort of breath, all the way down the line.

[Man with the megaphone] "Yeah," he says. "You were."

He folds the chair up. They open the gate, and every one of them puts a hand on your car as it goes past. Not hard. Just flat, like you'd touch a coffin.`, { fact: 'The ultras put a chair in the road for you after the third defeat. You sat down on it and said you had been shit', why: 'He was glad his father was not there' }],
  ['Get out and stand next to it', { aura: 4, fans: 2 }, 0, `[Man with the megaphone] "Sit," he says.

"I'll sit when we've won."

You hear somebody laugh, once, at the back, and stop.

He takes his glasses off. He looks at you for so long that a bird lands on the chair.

[Man with the megaphone] "Saturday, then," he says.

They leave it there. It's still there on Saturday, in the rain, on the grass by the gate, with a scarf tied round it. You drive past it. You don't look at it. Everybody sees you not looking.`, { do: () => { S.chr = 1; }, fact: 'The ultras put a chair in the road for you. You said you would sit when you had won', why: 'You would sit when you had won' }],
  ['Stay in the car', { fans: -7, aura: -4, mor: -3 }, 0, `You look at your phone. There's nothing on it. You scroll up and down on nothing.

After eleven minutes they open the gate. Nobody touches your car. They just turn round, all forty of them, one after the other, and you drive through between two rows of backs.

It would've been so much better if they'd kicked it.`, { fact: 'The ultras wanted to talk to you. You stayed in the car, and they turned their backs', why: 'Two rows of backs' }]
]);
WEEK('w_fake', { n: 'Your mouth', k: 'drama', who: 'mom', bg: 'tv', w: 'Wednesday, everywhere', tg: /\b(deep ?fake|fake video|ai video)\b/i, c: () => S.fame > 28 && !S.fke }, () => `It's your face. It's your voice, it's got your little cough in it. You're sitting in your own car, in your own jacket, and you're telling {city} that it's a dump, that its women are ugly, and that you can't wait to get out.

You've never said it. You've watched it six times now, and on the fifth time you started to wonder.

Nine million.

[Mom] "It *sounds* like you," says your mother.

"It's not me, Mom."

[Mom] "I know it's not," she says. "You'd never say *whom*."`, [
  ['Film the answer in the middle of the market', { fans: 7, aura: 5, mor: 2 }, 3, `At noon. No press officer. There's a woman selling fish who won't look at you.

"It wasn't me," you say into the phone. And then you hold it out. "Ask me something. Something only I'd know."

It's dead quiet. You can hear the ice.

[Woman with the fish] "What did I give you," she says without turning round, "the day after your first goal?"

"Sardines," you say. "And you didn't let me pay, and you said I was too thin."

She puts her knife down. She wipes her hands. And then she comes round the counter, and she's got you by both cheeks, and it all smells of fish, and it's got forty million by the evening.`, { do: () => { S.fke = 1; }, fol: .04, fact: 'Somebody faked a video of you insulting the city. A fishmonger proved it was not you, with sardines', why: 'She said you were too thin' }],
  ['Find out who made it', { mor: -1, cash: -3000 }, 1, () => `It takes ${ch('agent') ? '{agent}' : '{law1}'} two days and three thousand. It's a boy. He's fifteen, he lives nine hours away, and he did it on his mother's laptop.

You ring him. You don't know what you wanted. His voice breaks on *hello*.

[Boy] "I needed your face from the front," he says. "And you're the only one who always looks at the camera."

He's very sorry. He's also, you can hear it, a tiny bit proud.

[Boy] "The cough took me *four days*," he says.`, { do: () => { S.fke = 1; }, fact: 'The fake video of you was made by a fifteen-year-old. The cough took him four days', why: 'The cough took four days' }],
  ['Say nothing. It\'ll go away', { fans: -6, mor: -4 }, -2, `It doesn't go away. It goes *round*.

On Saturday they've got it on the big screen in the bar across the road. Every time you touch the ball there's a noise like a drain. A whole city, whistling, for something you never said.

There's a banner. **WHOM ARE YOU CALLING UGLY?**

You've got to give them that one.`, { do: () => { S.fke = 1; }, fact: 'Somebody faked a video of you insulting the city, you said nothing, and they whistled you for a month', why: 'It does not go away. It goes round' }]
]);
WEEK('w_pod', { n: 'Two old pros and a microphone', k: 'money', who: '', bg: 'studio', w: 'Tuesday, eleven at night', tg: /\bpodcasts?\b/i, c: () => S.fame > 26 && !S.pdc }, () => { const r = scorers(lgOf(S.club)).find(x => !x.me); S.tmp = r?.n || 'the league\'s top scorer'; return `It's called *Studs Up*. It's two retired centre halves in a basement, with a fridge. They've got four knees between them that work, and that's being generous.

They're really nice to you. They're nice for an hour and ten minutes. You've told them about your first boots. You've taken your shoes off.

[Old pro with the beard] "So," says the one with the beard, and tops up his glass, very casually. "${S.tmp}. Overrated?"

The other one's suddenly stopped eating crisps.

They need *one* word. They've already got the picture ready, you can see it on the laptop. It's you, with your mouth open.`; }, [
  ['"Overrated? I\'d carry his bag"', { aura: 2, fans: 3, mgr: 2 }, 0, () => `They both sag, like somebody's let the air out.

[Old pro with the beard] "That's no good to anybody," he says sadly.

So you give them something else. You tell them about the time you scored an own goal at eleven and hid in a shed till it was dark, and that a dog found you. The one with the crisps cries. He had a shed, too.

It's their most-listened-to episode ever. It's called THE SHED.`, { do: () => { S.pdc = 1; }, fol: .015, fact: 'You told two old pros on a podcast about hiding in a shed after an own goal at eleven', why: 'He had a shed, too' }],
  ['"Give me his service and I\'d have forty"', { aura: 6, fame: 5, mgr: -2 }, 0, () => `It's out before you've got your shoes back on.

*"GIVE ME HIS SERVICE AND I'D HAVE FORTY."* It's got a beat under it by midnight.

He hasn't said anything. He's put up a picture. It's a table with a plate on it, and next to the plate there's a very small spoon.

Nobody knows what it means. There's a *three-hour programme* about the spoon.`, { do: () => { S.pdc = 1; }, fol: .03, tw: ['WHAT DOES THE SPOON MEAN'], fact: () => `You said on a podcast that with ${S.tmp}'s service you would have forty goals. He answered with a picture of a spoon`, why: 'Nobody knows what the spoon means' }],
  ['Take a crisp. Look at the laptop', { aura: 5 }, 0, `"Is that me with my mouth open?" you say.

It goes very quiet in the basement.

[Old pro with the beard] "It's just a, it's a *placeholder*," he says.

"What did I say? In the version where I've got my mouth open?"

He turns it round. They've got four. They've written you four different sentences. You read all of them out loud, one after the other, with feeling. That's the episode.`, { do: () => { S.pdc = 1; }, fol: .02, why: 'Four different sentences' }]
]);
WEEK('w_brand', { n: 'The story with the friends', k: 'money', who: () => cr1(0)?.id, bg: 'dinner', w: 'Lunch, a table by the window', tg: /\b(brand (?:deal|ambassador|campaign)|sponsors?(?:hip)?|(?:boot|shoe|sneaker) (?:deal|brand)|campaign|photo ?shoot|commercial)\b/i, c: () => S.fame > 30 && crewN() > 0 && !S.brd }, () => `Three people from a sportswear company. They all say *love*. They *love* your energy. They *love* the hair. It's ${money(brandFee() * 4)}.

{f1}'s at the table, too, in the good shirt. {F1s} hasn't touched the bread, because {f1s} isn't sure if it's for eating.

[Woman from the brand] "The only thing," says the woman, and she puts her hand on your arm. She's got her voice right down. "It's the story with the friends. It's very… *authentic*. We just don't see it in the *campaign*."

{f1} is looking at the bread.`, [
  ['"Then you don\'t see me in it, either"', { aura: 6, mor: 4, fans: 3 }, 12, () => `[Woman from the brand] "Let's not be *emotional*," she says.

You get up. You take the bread. You take the whole basket.

You eat it on the kerb outside, the two of you.

[{f1}] "What was it?" {f1} says after a while. "How much?"

You tell {f1o}.

{F1} stops chewing. {F1s} looks at the restaurant. {F1s} looks at the bread.

[{f1}] "I could've waited in the *car*, {@bro}," says {f1}.

On Thursday they ring. They've had an *idea*. It's you and your friends, on a kerb.`, { do: () => { S.brd = 1; if (chance(.7)) S.cash += brandFee() * 3; }, fact: 'A brand wanted you without your friends. You left with {f1} and the bread basket. On Thursday they rang back', why: '"I could have waited in the car"' }],
  ['"How much more without them?"', () => ({ cash: brandFee() * 5, aura: -3, mor: -3, fame: 3 }), -13, () => `They love that. They *laugh*. It goes up by a quarter, just like that, with a biro, on a napkin.

{F1} laughs too. {F1s} laughs a bit too long.

[{f1}] "I'm going to go look at the, um," says {f1}, and gets up. {F1s} doesn't come back. There's a good shirt hanging on the hook in the gents'. It's been folded over the hook very neatly, by the collar.

It must be nine degrees out.`, { do: () => { S.brd = 1; }, fact: 'You signed with a brand that did not want your friends in it. {f1} left the good shirt in the toilets', why: 'It was nine degrees out' }],
  ['"{F1} does my negotiating. Ask {f1o}"', () => ({ cash: brandFee() * 4.6, team: 0, aura: 4 }), 14, () => `There's three heads turning.

{F1} puts the napkin down. You've known {f1o} all your life, and you've never seen that face before.

[{f1}] "We don't like the number," says {f1}.

You nearly swallow an olive.

[{f1}] "And we want the campaign shot on {st}. All of it. With the people who live there. And you *pay* them. Day rate."

It takes two hours. At the end the woman gives {f1o} her card, and it isn't to be polite.

[{f1}] "Was that okay?" {f1} whispers in the lift. {F1p} hand's shaking. "I got that from *TV*."`, { do: () => { S.brd = 1; }, fact: '{f1} negotiated your brand deal and had it shot on {st}, with the neighbours on a day rate', why: 'From TV' }]
]);

// ---------- what you don't tell anybody ----------
WEEK('w_lift', { n: 'Between two floors', k: 'fam', who: '', bg: 'tunnel', w: 'Tuesday, eleven in the morning', tg: /\b(panic|anxiety|anxious|can'?t breathe|therap\w+|psycholog\w+|mental)\b/i, c: () => S.sm.length > 5 && !S.lft && (S.mor < 60 || lost(2) || S.fame > 45) }, `It's just a lift. You've been in it four hundred times.

Between the second and the third floor somebody sits down on your chest.

You look, and there isn't anybody. Your hands have gone. They're there, but they're somebody else's. You think: *okay, so this is how I die, in a lift, in my slippers.* Your heart's doing a hundred and seventy. You've never had a hundred and seventy standing still.

The door opens. It's {kit}, with a trolley full of towels. He looks at you for about one second.

[{kit}] "Sit down," says {kit}. "On the floor. Like that. What can you see that's blue?"`, [
  ['"The towels"', { mor: 3 }, 0, `[{kit}] "Good," he says. "What else?"

You tell him. The button. The stripe on your sock. A pen in his pocket. He makes you do green, as well. He sits down opposite you with his back against the trolley, and the door keeps trying to close on it: *bing. Bing.*

After a while there's air again. It just comes back, like nothing's happened.

[{kit}] "Nineteen ninety-eight," says {kit}. "I was in a supermarket. I thought I'd been *shot*." He's folding a towel that was already folded. "There's a woman on the first floor. She's got a plant. She's good. I've been going for twenty years. I tell people it's my back."

You go on Thursday. You tell people it's your back.`, { do: () => { S.lft = 1; S.psy = 1; later('w_lift2', 7); }, fact: 'You had a panic attack in a lift. {kit} made you count the blue things, and sent you to the woman on the first floor', why: 'What can you see that is blue?' }],
  ['"I\'m fine. I just didn\'t have breakfast"', { mor: -4 }, 0, `[{kit}] "Right," says {kit}.

He pushes the trolley in. He presses the button for you. You go up together and look at the numbers.

[{kit}] "I didn't have breakfast for eleven years," says {kit} when he gets out.

You take the stairs now. You tell everybody it's for your calves.`, { do: () => { S.lft = 1; later('w_lift2', 4); }, fact: 'You had a panic attack in a lift and told {kit} you had not had breakfast. You take the stairs now', why: 'You take the stairs now' }]
]);
WEEK('w_lift2', { n: 'The tunnel', k: 'fam', nx: 1, who: '', bg: 'tunnel', w: 'Saturday, four minutes before kick-off', c: () => S.lft === 1 }, () => `It comes back. Of course it comes back. It's picked its moment.

Eleven of you in a line. There's a kid holding your hand, he's about six, he's got your number on. You can hear sixty thousand people through the wall, and they're *under water*.

${S.psy ? `*It's a wave,* said the woman on the first floor. *You can't stop it. You're a surfer, not a wall.* She's got a plant and a clock with no numbers on it.

You look for something blue.` : `Not here. Please. Not *here*.

You look at the back of the shirt in front of you. The letters are moving.`}`, [
  [() => S.psy ? 'Ask the kid what he can see that\'s blue' : 'Tell the kid', () => S.psy ? { mor: 7, aura: 3 } : { mor: 4 }, 0, () => S.psy ? `He takes it very seriously. He looks up, he looks down.

[Mascot] "Your *vein*," he says, and points at your hand.

You laugh. It comes out of you like a cork. And the noise comes back, all of it at once, and it's got *edges* again.

[Mascot] "Are you scared?" says the kid.

"Yeah. Are you?"

[Mascot] "Yeah," he says, and squeezes. "It's good, though."

It's good, though.` : `"Can I tell you something?" you say. You've got to bend down.

He nods.

"I think I'm going to faint."

He thinks about it. He's got a tooth missing.

[Mascot] "I threw up in the *van*," he whispers.

And he holds your hand with both of his, the whole way out, all the way to the line, like you're the one who's six. You don't faint.

On Monday you knock at the door on the first floor. She's got a plant.`, { do: () => { S.lft = 2; S.psy = 1; }, fact: 'You nearly fainted in the tunnel. A six-year-old mascot held your hand with both of his', why: 'It is good, though' }],
  ['Bite the inside of your cheek and walk', { aura: 2, mor: -5, fit: -4 }, 0, `It tastes of metal. It works.

You play ninety minutes and you don't remember a single one. They show you afterwards. There's somebody with your number on, and he's running about.

[{coach}] "Good game," says {coach}.

"Was it?" you say.`, { do: () => { S.lft = S.psy ? 2 : 1; if (!S.psy) later('w_lift3', 5); }, why: 'You do not remember a single minute' }]
]);
WEEK('w_lift3', { n: 'First floor', k: 'fam', nx: 1, who: '', bg: 'studiof', w: 'Thursday, ten past two', c: () => S.lft === 1 && !S.psy }, `There's a plant. There's a clock with no numbers on it. There's a box of tissues, and it's been put exactly where you can pretend you haven't seen it.

You've told them it's your back.

[Woman on the first floor] "How's your back?" she says.

"Fine."

She nods. She waits. She's better at waiting than any goalkeeper you've ever met.`, [
  ['Tell her about the lift', { mor: 8 }, 0, `You start with the lift. You're only going to tell her about the lift.

When you look up it's ten past three. You've told her about the lift, and the kerb, and the noise your mother used to make when the post came. You've got a whole nest of tissues in your lap. You've no idea how they got there.

[Woman on the first floor] "Same time next week?" she says. "For the back?"

There's somebody in the corridor when you come out. It's one of the big names, he's sitting there, waiting, with a magazine. You both look at each other.

"Back?" he says.

"Back," you say.`, { do: () => { S.psy = 1; S.lft = 2; }, att: 'men', fact: 'You talk to the woman on the first floor every Thursday now. You tell people it is your back', why: '"Back?" "Back"' }],
  ['Talk about your back', { mor: 1 }, 0, `You do forty minutes on your back. You make up a *disc*.

[Woman on the first floor] "It sounds heavy," she says at the end. "Whatever it is you're carrying with it."

You're in the car park before you get it.

You book for next Thursday.`, { do: () => { S.psy = 1; S.lft = 2; }, fact: 'You spent forty minutes telling a psychologist about a made-up disc. She was not fooled', why: 'It sounds heavy' }]
]);
WEEK('w_ward', { n: 'Ward four', k: 'fam', who: '', bg: 'ward', w: 'Wednesday. No cameras, you asked', tg: /\b(hospital|charity|sick kids?|children'?s ward)\b/i, c: () => S.sm.length > 5 && !S.wrd && !!S.sm[0]?.mi }, () => `You always bring the same bag. Shirts, pens, a ball. Everybody's always very *nice*.

Then there's bed nine. He's twelve. He's got no hair, a drip and a notebook, and he's called {tee}.

[{tee}] "You were shit on ${S.sm[0].h === S.club ? 'Saturday' : 'Sunday'}," says {tee}.

The nurse makes a small noise.

[{tee}] "I'm just *saying*," he says. "I'm on morphine, I can say what I want." He opens the notebook. It's got arrows in it. It's got *so* many arrows. "You always come short. Everybody knows you're coming short. My *gran* knows. Sit down."`, [
  ['Sit down', { mor: 6 }, 0, `It takes an hour and a half. He draws you from above. He's got a red pen for what you did and a green one for what you should've done. There's a lot of red.

[{tee}] "Here," he says. "Go *long*. One time. Just to see his face."

"I'm not that quick."

[{tee}] "He doesn't *know* that," says {tee}, like you're really thick.

You take the page with you. You fold it up and put it in your sock on match day. You'll never tell anybody. But you go long.`, { do: () => { S.wrd = 1; npc('tee'); later('w_ward2', 6); }, att: 'men', fact: '{tee}, twelve, bed nine, told you that you always come short. You keep his drawing in your sock', why: 'He does not know that' }],
  ['"Next goal\'s for you. What do you want me to do?"', { mor: 4, aura: 2 }, 0, `He thinks about it for a really long time. Then he shuts one eye.

[{tee}] "Everybody does hearts," says {tee}. "Hearts are for *dead* people."

"Okay. No hearts."

[{tee}] "Yawn," he says. "Just stand there and yawn. Like it was *easy*. Like you're so bored."

He shows you. It's a fantastic yawn. It's got an arm in it. The boy in bed eight starts to laugh and has to hold his stitches.`, { do: () => { S.wrd = 1; S.yawn = 1; npc('tee'); later('w_ward2', 6); }, fact: 'You promised {tee}, twelve, bed nine, that you would yawn after your next goal', why: 'Hearts are for dead people' }],
  ['"What are you in for?"', { mor: 3 }, 0, `The nurse stops breathing. Nobody ever asks that.

{tee} looks at you. And then his whole face changes. It gets younger.

[{tee}] "It's in my blood," he says. "It's got a really long name. I can spell it." And he does. "Everybody says *how are we feeling today*. I'm not a *we*."

He tells you everything. He tells you the percentages. He knows them like you know the table.

[{tee}] "It's fifty-eight," he says at the end. "That's not bad. You'd take fifty-eight, away."

You would. You'd take fifty-eight away.`, { do: () => { S.wrd = 1; npc('tee'); later('w_ward2', 6); }, fact: '{tee}, twelve, has a fifty-eight per cent chance. "You\'d take fifty-eight, away," he said', why: 'He is not a "we"' }]
]);
WEEK('w_ward2', { n: 'Bed nine', k: 'fam', nx: 1, who: '', bg: 'ward', w: 'Six weeks later', c: () => !!S.wrd }, `You bring the same bag. You go past seven. You go past eight.

Nine's empty.

It's been made. It's got clean sheets on it, really tight, with the corner folded back. There's nothing on the little table. There's no notebook.

You stand there. You've got a ball under your arm. Somewhere there's a machine going *beep*, and somebody's laughing on television.

You didn't know your legs could do that.

[Nurse] "Oh," says the nurse behind you. "Oh *no*, no, no. He's *downstairs*. He's having a fight with the vending machine."`, [
  ['Run', { mor: 11, aura: 1 }, 0, `You take the stairs four at a time.

He's kicking it. He's got a hat on and a drip on wheels and one slipper, and he's giving that machine the best side-foot you've ever seen.

[{tee}] "It *took* my *money*," says {tee}. Then he sees your face. "What's wrong with *you*?"

"Nothing," you say. "I've got something in my eye."

[{tee}] "Both of them?"

You put your shoulder against the thing. You both kick on three. Eleven chocolate bars come down at once, like a goal in the ninety-fourth minute.

[{tee}] "Seventy-one now," he says with his mouth full. "I'm at seventy-one."`, { do: () => { S.wrd = 2; }, fact: 'Bed nine was empty. {tee} was downstairs, fighting a vending machine. He is at seventy-one per cent', why: 'You take the stairs four at a time' }]
]);
WEEK('w_tat', { n: 'It says what?', k: 'party', who: () => cr1(0)?.id, bg: 'barber', w: 'Friday, ten to one, a neon sign', tg: /\b(tattoo|ink|tatted)\b/i, c: () => adult() && crewN() > 0 && !S.tat }, () => `You've had two beers. {f1}'s had more than two beers.

The needle's going. It sounds like a very small angry motorbike. You're lying on your front with your chin on your hands, and it's your ribs, and nobody told you about *ribs*.

It's going to say your mother's name. You had the idea in the taxi. It was a *beautiful* idea, everybody cried.

[{f1}] "Hold on," says {f1} from behind you. Then {f1s} doesn't say anything else for a while.

"What?"

[{f1}] "How does she spell it?"

The motorbike stops.`, [
  ['"Finish it. It\'s funny"', { mor: 5, aura: 2, cash: -300 }, 6, () => `She sees it at the beach. She puts her glasses on. She leans in, and you can feel her reading.

[Mom] "Who's *that*?" says your mother.

It's one letter. It's just one letter. It's a completely different woman.

[Mom] "You wrote another woman on your ribs," she says. She's told everybody. She's told the *priest*.

She calls herself that now, on the phone. She does a different voice for it.`, { do: () => { S.tat = 1; }, fact: 'You have your mother\'s name tattooed on your ribs, with one letter wrong. She answers to it now', why: 'It is a completely different woman' }],
  ['Make it into something else', { cash: -900, mor: 2 }, 3, () => `It takes him till four. He's an artist, he says, he can do *anything* with a bad letter.

It's a bird now. It's quite a nice bird. If you know, you can still see the first four letters in the wing.

[{f1}] "It looks like a chicken," says {f1} in the taxi.

"It's a swallow."

[{f1}] "It's got a *leg* like a chicken," says {f1}.

It's on the poster when they do the summer campaign. They've lit it beautifully. *What does the chicken mean?* somebody writes.`, { do: () => { S.tat = 1; }, fact: 'You have a swallow on your ribs that everybody thinks is a chicken. It used to be your mother\'s name', why: 'It has got a leg like a chicken' }]
]);
WEEK('w_gas', { n: 'Pump four', k: 'mates', who: '', bg: 'carpark', w: 'One in the morning, a petrol station', c: () => !!S.npc?.room && !!S.rmk && S.sm.length > 12 && !S.gsr }, () => `It's just you and the hum. You're standing at pump four with your hood up, and you look over at the little window.

It's {room}.

You shared a room all summer. You know what he sounds like when he's dreaming. You had the next bed, and then there was the list, and he wasn't on it.

He's got a green polo shirt on, and a badge. The badge says TRAINEE.

He's seen you. There's that half-second when you could both still pretend.`, [
  ['Go in. Buy something. Buy everything', { mor: 4, cash: -80 }, 0, `You put it all down on the counter. Crisps, a road map, an air freshener, a bucket.

[{room}] "Would you like a *bag*, sir?" says {room}, and his voice goes on *sir*, and that's it, you're both gone. You're holding on to the counter. There's a lorry driver waiting, and he's got no idea what's going on.

He's got a trial. It's the third division, on a Thursday. His boots are split.

You're a size bigger than him. You take yours out of the car, you stuff two car-wash sponges into the toes. He tries them on behind the counter, up and down, past the magazines.

[{room}] "Pump four, was it?" he says. "That's sixty-one fifty. I'm not *allowed* to let you off."`, { do: () => { S.gsr = 1; later('w_gas2', 9); }, fact: 'You met {room}, who was cut in the summer, behind the till of a petrol station. You gave him your boots, with sponges in the toes', why: 'Would you like a bag, sir?' }],
  ['Pay at the machine. Wave', { mor: -5 }, 0, `He waves back. He's got a cloth in his hand, so it looks like he's cleaning the glass.

You drive off. You get as far as the roundabout. You go round it, and you go round it again, and there's nobody on the road, there's only you, going round and round with your indicator on.

You go home.`, { do: () => { S.gsr = 1; }, fact: 'You saw {room}, who was cut in the summer, behind the till of a petrol station. You paid at the machine and waved', why: 'You went round the roundabout twice' }]
]);
WEEK('w_gas2', { n: 'Third division', k: 'mates', nx: 1, who: '', bg: 'bus', w: 'Sunday night', c: () => !!S.npc?.room && !!S.gsr }, `It's a photo of a league table. It's the *third* division. He's drawn a circle round something with his finger.

It's him. *4 goals.*

Under that there's a photo of a pair of boots. They're your boots. They've been glued twice. If you zoom in, you can see a bit of yellow sponge sticking out of the toe.

*dont ever ask for these back,* {room} writes.`, [
  ['*what boots*', { mor: 7 }, 0, `*exactly,* he writes.

And then, a minute later: *got sacked from the garage. kept giving people buckets*`, { why: 'What boots?', fact: '{room} has four goals in the third division, in your boots' }]
]);
WEEK('w_ref', { n: 'The last yoghurt', k: 'drama', who: '', bg: 'market', w: 'Monday, the supermarket, aisle nine', tg: /\b(ref(?:eree)?|supermarket)\b/i, c: () => S.sm.length > 3 && !S.rfe && (S.p.yc || 0) + (S.ss?.L?.yc || 0) > -1 }, `There's one left. It's the good one, with the cherries. You reach for it, and somebody else does, too, and you've both got it.

You know that hand. That hand's been in your face.

He looks smaller without the whistle. He's got a cardigan on, and a basket with one fish finger dinner in it. *One.*

[Referee] "It was a dive," says the referee.

"He had my *shirt*."

[Referee] "He had your shirt, and *then* you dived," he says. Neither of you has let go of the yoghurt.`, [
  ['Let go', { mor: 3, aura: 2 }, 0, `He looks at it. He looks at you. He's clearly not used to it.

[Referee] "I watched it back," he says after a bit. "Saturday night. Forty times. I live on my own." He turns the yoghurt round and reads the back of it. "It was a penalty," he says to the yoghurt.

You walk to the tills together. He tells you people spit in his letter box.

He never gives you anything after that. Not once. But he always, *always* says "Watch the shirt" to the other guy.`, { do: () => { S.rfe = 1; }, fact: 'You met a referee in a supermarket. He told a yoghurt that it had been a penalty', why: 'He told the yoghurt' }],
  ['Go down holding your ankle', { aura: 5, mor: 4 }, 0, `You do it beautifully. You take two tins with you. You roll.

It's very quiet in aisle nine. There's an old lady with a trolley. She's looking at him.

[Old lady] "I saw that," she says. "That was a disgrace. *Off*."

He's got his hand in his top pocket. He takes it out, slowly. It's his shopping list. He holds it up in the air, over your head, with a completely straight face.

You're both barred from that shop. You both think it was worth it.`, { do: () => { S.rfe = 1; }, fol: .02, fact: 'You dived in a supermarket, and a referee sent you off with a shopping list', why: 'He used his shopping list' }]
]);
WEEK('w_nick', { n: 'What they call you', k: 'mates', who: '', bg: 'dressing', w: 'Tuesday', tg: /\bnickname\b/i, c: () => !S.nick && S.tot.ap > 8 }, () => `The supporters' page is having a vote. It's already got out of hand. "Goaty McGoatface" is on nine per cent, and {pal2} won't say how many times he's voted.

You've got till midnight. After that it's on a scarf, and once it's on a scarf it's on your *grave*.`, [
  [() => '"The Kid"', { fans: 4, team: 1 }, 0, 'It sticks by Sunday. They\'ve got a song for it by Wednesday. You\'ll be thirty-six one day, with two bad knees and a mortgage, and somebody\'ll shout it at you across a car park.', { do: () => { S.nick = 'The Kid'; }, fact: 'The fans call you The Kid', why: 'It was on a scarf by Sunday' }],
  [() => '"' + S.p.num + '"', { aura: 5, fans: 2 }, 0, 'Just the number. It\'s on walls by the weekend, in spray paint, on bridges. Your mother rings. She thinks it\'s a gang.', { do: () => { S.nick = 'Number ' + S.p.num; }, fact: () => `The fans just call you ${S.p.num}`, why: 'Your mother thinks it is a gang' }],
  [() => '"El ' + last() + '"', { fans: 3, aura: 2, mor: 2 }, 0, 'Your grandmother says it louder than anybody. She says it to the *bus driver*. "That\'s his seat," she says. "He\'s not here. He\'s in the league."', { do: () => { S.nick = 'El ' + last(); }, fact: () => `The fans call you El ${last()}`, why: 'She says it to the bus driver' }]
]);
WEEK('w_mur', { n: 'Four floors high', k: 'fam', who: '', bg: 'tenem', w: 'A photo from home', tg: /\bmural\b/i, c: () => S.fame > 46 && S.p.home && !S.mur }, () => `Somebody's painted you on a wall in {home}. You're four floors high. You've got a window in your left eye, and there's washing hanging out of it.

The chin's wrong. The chin's *really* wrong.

There's a woman on the third floor who opens your mouth every morning to let the air in.`, [
  ['Fly home and knock at your own mouth', { fans: 7, aura: 5, fit: -5, cash: -4000 }, 0, () => `She's eighty-one. She's called Mrs Ferrer. She's not impressed.

[Woman on the third floor] "You're smaller than your chin," she says.

She makes you coffee. You drink it sitting in your own mouth, looking out over {st}, and there's three hundred people down there, and a guy with a ladder who won't stop saying sorry about the chin.

You sign it. You sign it on the windowsill, in pencil, where only she can see it.`, { do: () => { S.mur = 1; }, fact: 'There is a mural of you in {home}. An old woman lives behind your mouth. You had coffee in it', post: ['city', 'they got the chin wrong. i love it'], why: 'You are smaller than your chin' }],
  ['Send the painter a photo of your chin', { aura: 4, team: 2, mor: 3 }, 0, `She writes back. She's nineteen, she did it at night, with a harness and a head torch, and she used the only picture she had. You were eating an apple in it.

She can't change it. It's got a *following*. People stand under it and stick their chins out. There's a bus tour.

{pal} has got it as his screen.`, { do: () => { S.mur = 1; }, fact: 'There is a mural of you in {home} with the wrong chin. You were eating an apple in the photo', why: 'You were eating an apple' }]
]);
// What the promises turn into once you score.
function weekAfter(M) {
  if (!M.s.min || M.fx.nat) return; if (S.sgn === 1 && M.s.g) { S.sgn = 2; npc('cuz'); joinN('cuz', 'Your cousin. Nineteen months inside, seven to go. Rings on Sundays at four.', 74); msg('n_cuz', 'THEY SAW IT. two fingers on the wrist. sixty guys stood UP. the guard stood up. i got the pillowcase guy crying on my shoulder'); fact(tf('You scored and put two fingers on your wrist, and sixty men in a prison stood up')); bump('mor', 6); }
  if (S.yawn === 1 && M.s.g) { S.yawn = 2; paper('Bored already', tf('{last} scored, walked to the corner flag and yawned. The internet has decided it is arrogance. A children\'s ward has decided it is the best thing that has ever happened.')); fact(tf('You scored and yawned, with an arm in it, for {tee} in bed nine')); fanChirp('he scored and he YAWNED. with a STRETCH. who hurt him'); bump('mor', 5); }
  if (S.chr === 1 && M.win > 0) { S.chr = 2; tell(`{kit}'s standing at the gate when you drive out. He points.

It's the folding chair. It's still there, on the wet grass, with the scarf round it. There's about forty of them behind it, all in black. Nobody's saying anything.

You stop the car. You get out. You sit down on it.

It's so cold it goes straight through your trousers. And then forty men start to clap, very slowly, all at the same time.`.replace(/\{(\w+)\}/g, (m, k) => TK[k] ? TK[k]() : m), 'An hour after the final whistle', null, { shot: 'ultras', bg: 'ultras', fx: fx({ fans: 9, aura: 5, mor: 4 }) }); fact('You sat down on the ultras\' chair after you had won, like you said you would'); }
}
SCENES.length = 0; SCENES.push(...WKS);
