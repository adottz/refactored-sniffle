// Road to GOAT: how big you are out there, what happens when the legs go, and everything after.

// ---------- five sizes of famous ----------
// S.fs = { v 0-4, at }. Up one at a time; it can shrink, and nobody tells you when it does.
const FSG = [['Unknown prospect', 'You can still buy milk.', 0], ['Emerging', 'Somebody\'s cousin has heard of you.', 20], ['Established', 'They know the face. They\'re trying to find the name.', 38], ['Superstar', 'You haven\'t been in a queue for a year.', 60], ['Global icon', 'There\'s a child in a country you\'ve never been to, and he\'s got your haircut.', 82]];
const fsWant = () => FSG.reduce((a, x, i) => S.fame >= x[2] ? i : a, 0), fsg = () => (S.fs = S.fs || { v: fsWant(), at: prNow() }).v;
function fsStep() { const v = fsg(), w = fsWant(), F = S.fs; if (w === v || prNow() - F.at < 5 || w < v && S.fame > FSG[v][2] - 7) return; F.v += w > v ? 1 : -1; F.at = prNow(); if (SK.on) return; if (w > v) later('fs_' + F.v, 1); else later('fs_dn', 1); }
DAYH.push((d, q) => { if (!q && S.p) fsStep(); });
SCN('fs_1', { n: 'Is it him?', k: 'mates', nx: 1, who: '', bg: 'bus', w: 'The number 27, a Tuesday', c: () => 1 }, `There's two of them, three rows down. They're about twelve. They're looking at a phone, and then at you, and then at the phone.

"It's not," says one.

"It *is*. Look at the ears."

You've had these ears your whole life. Nobody's ever said anything about them.`, [
  [`"It is."`, { mor: 6, fame: 1 }, 0, `They scream. A woman drops her shopping. The driver looks in his mirror, and *he* doesn't know either, but he beeps the horn anyway.

They haven't got a pen. You sign an orange. He writes to you a month later. He's still got it. It's gone a bit green.`, { why: 'You signed an orange', fact: 'The first people who ever recognised you were two kids on a bus. You signed an orange', rx: /yes|it is|me|hello/i }],
  [`"I get that a lot."`, { aura: 3 }, 0, `They're so disappointed. They get off at the next stop.

You see them on the pavement, still arguing. Then the bus goes past them, and one of them looks up, and he *sees the ears*, and he starts to run.`, { why: 'He saw the ears', rx: /no\b|a lot|not me/i }]
]);
SCN('fs_2', { n: 'Aisle four', k: 'mates', nx: 1, who: '', bg: 'market', w: 'The supermarket, nine in the evening', c: () => 1 }, `You've got a basket with toilet paper in it. That's it. That's all that's in there.

There's a man in front of you holding a tin. He's holding it the way you'd hold a tin if you were filming somebody.

By the time you get to the till there's eleven people behind you who don't need anything. The girl on the till's bright red. *Beep*, goes the toilet paper. "Is it for *you*?" she says, and then she shuts her eyes.`, [
  [`"No, I'm holding it for a friend."`, { aura: 4, mor: 3 }, 0, `She laughs so much that she's got to call somebody over. It's on nineteen phones.

*FOR A FRIEND* is on a banner by Saturday. It's a four-metre roll. They let it run down the whole of the lower tier.`, { do: () => { aud('ultra', 8, 'The toilet paper'); aud('online', 7, 'The toilet paper'); }, why: 'A four-metre roll', fact: 'You were filmed buying toilet paper. "I\'m holding it for a friend," you said, and the fans made a banner', rx: /friend|joke|no\b/i }],
  [`Leave it, and order it from now on`, { mor: -4 }, 0, `It comes in a box, with a man. You sign for it. He asks if you'll sign the box as well.

You don't go in a supermarket again for eleven years. You think about that aisle sometimes. There was nothing special about it.`, { why: 'There was nothing special about it', rx: /leave|order|go|run/i }]
]);
SCN('fs_3', { n: 'The other table', k: 'drama', nx: 1, who: () => ch('mom') ? 'mom' : '', bg: 'dinner', w: 'Her birthday. You booked it under a different name', c: () => 1 }, `They've cleared the room. You hadn't asked for that. There's twenty-two empty tables with candles on them, and there's four of you.

A man comes over. He's sorry to disturb. He's *so* sorry. He's got his arm round your neck. Then there's another one. They're lovely, all of them.

[Mom] "I was going to say something," says Mom. She'd stood up. She's got a bit of paper. "It's all right. You finish."`, [
  [`Turn your back to the room. "Say it now."`, { mor: 5, fans: -2 }, 0, `There's a man standing there with a pen. You don't turn round. He's there for the whole of it.

It's four lines. It's about the year of the coat. You'd forgotten the coat. You didn't know that it hadn't been *hers*.

It's in the paper: **RUDE**. You cut it out.`, { do: () => { if (ch('mom')) trust('mom', 10, 'You turned your back on the whole room'); aud('casual', -4, 'You turned your back on a man with a pen'); }, why: 'You didn\'t know that it hadn\'t been hers', fact: 'At her birthday dinner you turned your back on everybody so that your mother could finish her speech. It was about a coat', rx: /back|say it|now|mom|listen/i }],
  [`Sign the last one, and then it's her turn`, { fans: 3, mor: -3 }, 0, `There's always one more. When you turn round, the paper's gone back into her bag.

[Mom] "It was only small," she says. The cake's really nice. It's got *your* number on it.`, { do: () => { if (ch('mom')) trust('mom', -5, 'She put the paper back in her bag'); }, why: 'The cake had your number on it', rx: /sign|last|one more|wait/i }]
]);
SCN('fs_4', { n: 'Forty-one metres', k: 'drama', nx: 1, who: '', bg: 'car', w: 'A city you\'ve never been to. Stuck in traffic', c: () => 1 }, `The car's stopped, and you look up, and it's you. You're forty-one metres high. You're holding a yoghurt.

It covers the whole side of a block. There's about sixty flats behind it. It's got little holes in it, so that they can get some light.

On the ninth floor somebody's cut out one of the holes and made it bigger. There's an arm coming out of your left eye. It's hanging up a shirt.`, [
  [`Go up there`, { mor: 7, fans: 3 }, 0, `There's no lift. It's an old man called Sunil. He doesn't know who you are. He's never seen it from the *front*.

You take him down to look. It takes twenty minutes, with his knees. He looks at it for a long time. "So that's who's been in my window," he says.

There's a new one next year. It goes round him.`, { do: () => { aud('casual', 8, 'The man behind the billboard'); S.sun = 1; }, why: '"So that\'s who\'s been in my window"', fact: 'An old man called Sunil lived behind a forty-one metre picture of you. You went up and met him, and they made the next one go round his window', rx: /go up|visit|climb|him/i }],
  [`Take a photo of the arm`, { fame: 3 }, 0, `It's the most liked thing that you've ever put up. *new contact lenses*, you wrote.

They made him mend the hole on Monday.`, { do: () => aud('online', 9, 'The arm in the billboard'), why: 'They made him mend the hole', rx: /photo|post|picture/i }]
]);
SCN('fs_dn', { n: 'Table for one', k: 'drama', nx: 1, who: '', bg: 'airport', w: 'Gate eleven', c: () => 1 }, `You've got the cap on, and the glasses. You've had them on since the taxi. You're sitting with your face to the wall.

It takes you forty minutes to notice that nobody's looking.

There's a boy two seats down. You catch his eye. He takes out one earphone. "Are you in the queue?" he says.`, [
  [`Take the glasses off`, { mor: 4, aura: -1 }, 0, `It's bright. There's a lot of people, and all of them have got somewhere to be. You buy a coffee. You *queue* for it.

It's the nicest hour you've had in years. You don't tell anybody that. Your agent'd have a stroke.`.replace('Your agent\'d have a stroke.', 'It wouldn\'t be good for business.'), { why: 'You queued for it', rx: /off|coffee|relax|queue/i }],
  [`"Do you know who I am?"`, { aura: -5 }, 0, `He really looks. He wants to help.

"Are you lost?" he says.`, { do: () => bump('mor', -4), why: '"Are you lost?"', rx: /know who|who i am|me\b/i }]
]);

// ---------- when the legs go ----------
const old1 = n => age() >= n, LT = (id, m, t, o) => { SCN(id, { who: '', k: 'drama', ...m }, t, o); if (!m.nx) SCENES.push(PSC.get(id)); }, lt0 = k => act(k, '', { quiet: 1 });
LT('lt_step', { n: 'Forty centimetres', bg: 'classroom', w: 'The video room, after everybody\'s gone', c: () => old1(31) && !did('lt_step', 400) }, `{Ana1}'s put two of you on the screen. One's you on Saturday. The other one's you, five years ago, on the same bit of grass. He's lined them up so that you both set off at the same time.

You watch it four times. They go together. They go together. And then *he* gets there.

[{ana1}] "It's forty centimetres," says {ana1}. He can't look at you. "Nobody's asked me. I just thought… you'd want to know before they did."`, [
  [`"Where was the ball going?"`, { mgr: 3 }, 0, `He winds it back. The one from five years ago runs like a dog after a car. He gets there, and there's nothing there. He was *early*, and he was wrong.

You start to laugh. "Show me what I'd have to know to not need the forty centimetres," you say.

It takes all winter. You get very good at standing still in the right place.`, { do: () => { lt0('lt_step'); tgUp('men', 1.6); tgUp('pas', .6); tgUp('pac', -.8); }, why: 'You got very good at standing still in the right place', fact: 'You\'re forty centimetres slower than you were. You\'ve learned to stand in the right place instead', rx: /ball|where|learn|show/i }],
  [`"I'll get it back."`, { fit: 6 }, 0, `Six in the morning. Hills. You get twenty-two of them back. You lose them again in the spring, and it hurts more the second time.`, { do: () => { lt0('lt_step'); tgUp('pac', .7); tgUp('phy', .5); if (chance(.3)) S.p.inj = Math.max(S.p.inj || 0, 2); }, why: 'You got twenty-two of them back', rx: /back|train|harder|run/i }],
  [`"Delete that."`, { mor: -6 }, 0, `He deletes it. You both know that he's got another one.`, { do: () => lt0('lt_step'), why: 'He\'s got another one', rx: /delete|no\b|rid/i }]
]);
LT('lt_kid', { n: 'He had your poster', k: 'mates', bg: 'dressing', w: 'His first day', c: () => old1(32) && !did('lt_kid', 400) }, () => `He's eighteen. He's got the locker next to yours. He's putting his things in it as if it was a church.

He plays where you play. He can't say your name. He's said "you" four times, and "sir" once, and then he went dark red.

There's a picture in his wash bag. It's fallen out. It's you. It's from a magazine, it's got sticky tape on the corners, and it's been on a wall for a long time. You look about twelve in it.

[{acad1}] "I'm not here to…" says {acad1}. "I mean. I *am*. But."`, [
  [`"Give it here. I'll sign it."`, { team: 5, mor: 3 }, 0, `You write on it. He doesn't look till you've gone.

*You've got till May,* it says. *Then it's yours. Don't be early.*

You keep him waiting till May. He's never been so well taught by anybody who was trying so hard to stop him.`, { do: () => { lt0('lt_kid'); trust('gaffer', 5, 'You looked after the one who\'s coming for your place'); S.heir = npc('acad').n; }, why: '*Don\'t be early*', fact: 'The boy who\'s coming for your place had your poster on his wall. You wrote on it: "You\'ve got till May. Then it\'s yours"', rx: /sign|give|poster/i }],
  [`"Nobody gave it to me, either."`, { aura: 5 }, 0, `He nods. He nods for a long time.

He comes in at eight the next day. You're there. He comes in at half past seven. You're there. By October you're both coming in in the dark, and neither of you can stand the other one, and you've never been fitter.`, { do: () => { lt0('lt_kid'); bump('fit', 8); tgUp('phy', .5); S.heir = npc('acad').n; }, why: 'You were both coming in in the dark', rx: /nobody|fight|earn|mine/i }]
]);
LT('lt_bench', { n: 'Two chairs', who: 'gaffer', bg: 'backroom', w: 'His office. He\'s made coffee himself', c: () => old1(33) && !did('lt_bench', 400) && S.sm.length > 5 }, `He's *made coffee*. It's terrible. That's how you know.

[{coach}] "I'm going to say something," says {coach}, "and I'd like you not to hit me." He turns his cup round so that the handle's pointing at you. "Thirty minutes. The last thirty. When they're tired, and you're… *you*. I'd get two more years out of you. If I play you the way you want, I'll get till Christmas."

There's rain on the window. He's drawn the last half hour of a match on a napkin, and there's a little star where you'd come on.`, [
  [`Take the napkin`, { mgr: 9, fit: 8 }, 0, `The first time, you hate it. You're warming up with children.

The second time you hear it. It starts by the corner flag, when you take your top off. It goes all the way round. It's a different noise from the one that you used to get. They used to shout it. Now they *stand up*.`, { do: () => { lt0('lt_bench'); S.con.role = 'Rotation'; aud('ultra', 10, 'The last half hour'); S.nap30 = 1; }, why: 'Now they stand up', fact: 'You agreed to play only the last thirty minutes. The whole ground stands up when you take your top off', rx: /yes|napkin|thirty|ok|take/i }],
  [`"I'd rather have till Christmas."`, { aura: 6, mgr: -3 }, 0, `[{coach}] "I know," says {coach}. "I'd have said it too." He folds up the napkin. He doesn't throw it away.

You play every minute till the nineteenth of December. They're really good minutes.`, { do: () => { lt0('lt_bench'); bump('fit', -15); tgUp('phy', -1); bump('fans', 5); }, why: 'He didn\'t throw it away', rx: /no\b|christmas|start|every/i }]
]);
LT('lt_home', { n: 'The number ends in 44', bg: 'bedroom', w: 'A Sunday, a voice message, two minutes long', c: () => old1(32) && !did('lt_home', 400) && !S.loan }, () => `It's from home. It's a man called Teo's father, or somebody's father. He's got a cough. He says that he's the *president* now, and he laughs at that.

It's the club at the end of your old street. They've got a stand, with a roof, on one side. They're in the fourth division. The pitch slopes. "You'll remember the slope," he says.

"We've got forty-four euros a week and somebody's mother does the washing. I told them you wouldn't. My wife said *ask*." There's a dog. "So. I'm asking."`.replace("It's a man called Teo's father, or somebody's father.", "It's somebody's father."), [
  [`"Not yet. But keep the shirt."`, { mor: 5 }, 0, `They *do*. They take it off the peg and they put it in a frame, with nobody's name on it. The boys aren't allowed to touch it.

You've got somewhere to go, now. It changes how you walk. It's a strange thing, to have a door.`, { do: () => { lt0('lt_home'); S.homec = 1; }, why: 'It\'s a strange thing, to have a door', fact: 'The club at the end of your old street has kept a shirt for you, for when you stop. It\'s in a frame', rx: /not yet|keep|later|one day/i }],
  [`Pay for the other roof`, () => ({ cash: S.cash > 4e5 ? -2e5 : -Math.round(S.cash * .4), fans: 4, mor: 6 }), 0, `It's got a plaque on it. You'd said no plaque.

It's for the woman who does the washing. You'd said that if there had to be one, it'd better be for her.`, { do: () => { lt0('lt_home'); S.homec = 2; aud('casual', 9, 'The roof'); }, why: 'It\'s for the woman who does the washing', fact: 'You paid for a roof on the stand at the end of your old street. The plaque\'s for the woman who does the washing', rx: /pay|roof|money|help/i }],
  [`Don't answer it`, { mor: -5 }, 0, `It says *listened to*. He can see that. He never sends another one.`, { do: () => lt0('lt_home'), why: 'It says *listened to*', rx: /ignore|don'?t|nothing/i }]
]);
LT('lt_body', { n: 'The stairs', bg: () => homeBG(), w: 'Monday, seven in the morning, thirteen stairs', c: () => old1(33) && !did('lt_body', 200) }, `You go down them backwards now. You've done it since the autumn. It's easier on the left one.

Nobody knows. You time it, so that nobody's in the kitchen.

Today somebody's in the kitchen.`, [
  [`"Don't tell anybody."`, { mor: -2 }, 0, `Nobody says anything. There's just a hand, held out, at about the height of the fifth stair.

You take it. You go down the rest of them forwards. It's the first time that you've been *helped* down some stairs. You're still in your thirties.`, { do: () => { lt0('lt_body'); }, why: 'A hand, at about the height of the fifth stair', fact: 'You go down the stairs backwards in the mornings because of your knees', rx: /don'?t tell|secret|nobody/i }],
  [`Go and see {doc1}. For the truth, this time`, { mgr: 1 }, 0, `[{doc1}] "Do you want to pick up your grandchildren?" says {doc1}. No jokes at all.

"I haven't *got* any grandchildren."

"That isn't what I asked." {Doc1} writes a number on a piece of paper and folds it. "That's how many matches I think there are in there. You don't have to open it." You put it in your wallet. You never open it. You count, though.`, { do: () => { lt0('lt_body'); S.dn50 = 1; bump('fit', 7); }, why: 'You never opened it', fact: '{doc1} wrote down how many matches your knees have got left. It\'s in your wallet, and you\'ve never opened it', rx: /doctor|truth|see|check/i }]
]);
LT('lt_next', { n: 'What are you going to do?', bg: 'car', w: 'A taxi, and a driver who\'s known you for four minutes', c: () => old1(32) && !did('lt_next', 400) }, `[Driver] "So what are you going to do *after*?" says the driver.

Everybody asks it. They ask it like they'd ask somebody who was ill.

You're about to say the thing that you always say. But it's raining, and there's a long red light, and he's got a really nice face in the mirror.`, [
  [`"I want to coach. I think I'm scared of it."`, { mor: 3 }, 0, `[Driver] "My wife's a teacher," he says. "She's been sick before every first day for thirty years." The light goes green. "She says that the day she isn't, she'll stop."

You do the first badge that winter, on Mondays, in a school gym, with a man who used to mark you. You're sick in the car park. It's a really good sign.`, { do: () => { lt0('lt_next'); S.aft = 'coach'; tgUp('men', .5); }, why: 'You were sick in the car park. It\'s a really good sign', fact: 'You\'ve started your coaching badges, on Mondays, in a school gym', rx: /coach|manager|scared/i }],
  [`"I'm going to talk about it on television, and be horrible."`, { aura: 4 }, 0, `[Driver] "*Good*," he says. "They're all so nice."

You do one, in a week off. You say that a left back "runs like a man with a tray". It's the best thing that's happened to that programme since 1998. They've sent you a chair with your name on it.`, { do: () => { lt0('lt_next'); S.aft = 'tv'; aud('press', 6, 'You were horrible on television'); }, why: '"Like a man with a tray"', fact: 'You tried television. You said that a left back runs like a man with a tray, and they sent you a chair', rx: /tv|television|pundit|talk/i }],
  [`"I want to own the whole thing."`, { aura: 3 }, 0, `He laughs so hard that he misses the turn.

"What?" you say. "No, no," he says. "It's just that everybody who sits there says *nothing*. They say 'spend time with the family'." He gives you his card. It says ACCOUNTS as well. He's *cheap*.`, { do: () => { lt0('lt_next'); S.aft = 'own'; }, why: 'He missed the turn', rx: /own|buy|club|business/i }],
  [`"I don't know. I don't know how to do anything else."`, { mor: -2, fans: 1 }, 0, `He turns the meter off.

He doesn't say anything clever. He drives you round the ring road, twice. It's nice, the ring road, at night.`, { do: () => { lt0('lt_next'); S.aft = 'dk'; }, why: 'He turned the meter off', fact: 'A taxi driver asked what you\'d do after football, and you told him that you didn\'t know how to do anything else', rx: /know|nothing|idea/i }]
]);

// ---------- after ----------
// S.ep = { i step, c what you chose }. Four scenes on the full screen, and then what's left of you.
const epN = k => tf(k), epHeir = () => S.heir || npc('acad').n, EPW = { coach: 'The bench', tv: 'The chair', own: 'The office', home: 'The slope', dk: 'The ring road' };
const EPLG = [
  () => ({ im: 'stands', n: 'The last one', t: `It's a Sunday. You've got a towel over your head, and you can hear them through the ceiling. They've been singing since two.\n\n${S.tot.ap} games. You'd thought that you'd be thinking about it. You're thinking about your laces.\n\n{Kit} puts the shirt over your knees. He's ironed it. He's never ironed *anything*.\n\n"How do you want to go out?" he says.`, o: [['On your own. Last', 'You let them all go. You stand there in the tunnel until there\'s only the light at the end of it. And then you walk, because there\'s no hurry, and the noise comes down on you like water. You put your hand on the grass. You don\'t kiss it. You just want to know what it feels like, once, when you\'re not running.'], ['With all of them. Everybody who ever carried something', 'The cook. The physio. The woman from the ticket office. The man who does the lines. There\'s ninety-one people in that tunnel. {Kit}\'s got his good shoes on. When you come out, nobody up there knows who half of them are, and they get the biggest cheer of all.'], ['The same as always. It\'s a match', 'Right foot first. You don\'t wave. You track back in the eighty-ninth minute, at two-nil, for a throw-in. A man in row three starts to cry at that. It isn\'t the speech, or the flowers. It\'s the *throw-in*.']] }),
  () => ({ im: 'kitchen', n: 'Monday', t: `You wake up at ten to seven. You've got your legs out of the bed before you remember.\n\nThere's nobody to be late for. The phone hasn't rung. There's a bag by the door, and it's packed. You packed it. You did it in your sleep.\n\n${S.dn50 ? 'You find {doc1}\'s piece of paper in your wallet. You open it now. The number\'s *exactly right*.\n\n' : ''}What do you do with a Monday?`, o: [[S.aft === 'coach' ? 'Ring the man from the school gym' : 'Ring somebody who needs a coach', 'He answers on the first ring. "Under-fourteens," he says. "They\'ve lost eleven in a row." There\'s a pause. "There\'s one who eats grass."', 'coach'], ['Go and sit in the chair, and be horrible', 'They put powder on your nose. There\'s a red light, and there\'s a man counting down on his fingers. "So," says somebody, "what did we just *see*?" And you know. You actually know. You\'ve always known.', 'tv'], ...(worth() > 6e6 ? [['Put a suit on, and buy something', 'It\'s got a leaking roof and a debt, and there\'s a goat on the training pitch that nobody will explain. The keys come in a sandwich bag. You sign for the goat as well.', 'own']] : []), [S.homec ? 'Go home. There\'s a shirt in a frame' : 'Go home, to the pitch with the slope', 'It still slopes. You play on the Sunday. You\'re the slowest man there. In the eleventh minute the ball comes down the hill, and you\'re already standing there, and two hundred people and a dog go completely mad.', 'home']] }),
  () => { const k = S.ep.k; return { im: { coach: 'train', tv: 'studio', own: 'backroom', home: 'court' }[k] || 'street', n: { coach: 'The one who eats grass', tv: 'Eleven seconds', own: 'Page six', home: 'Somebody\'s mother' }[k], t: { coach: `It's six years later. You've got a first team now. You've got a whistle, and it's got tooth marks on it.\n\nHe's nineteen. He still chews things. He's the best that you've ever seen, and he doesn't listen, and he's just told you, in front of twenty-four men, that football was *different in your day*.\n\nIt's gone very quiet. You know this quiet.`, tv: `It's six years later. You've got a programme. It's got your *name* on it.\n\nIt's live, it's a final, and a boy's just missed the last penalty. It was ${epHeir().split(' ')[0]}. He's on his knees. They cut to you, and there's the red light, and everybody's waiting for you to be horrible.\n\nYou've got eleven seconds.`, own: `It's six years later. The roof's fixed. The goat's got a season ticket.\n\nThere's a kid on the other side of the table, with the sun in his eyes. You didn't put that chair there. You just never moved it. He's got nobody next to him. He's turned to page six, and he's frowning.\n\nYour man coughs. He's got the pen ready. It'd save you *millions*.`, home: `It's six years later. There's two roofs now.\n\nYou do the lines on Saturdays. You're quite good at it. There's a woman by the fence, with a boy, and he's got the wrong boots on, and she's got a look on her face. You *know* that look. You ate your dinner opposite it for eighteen years.\n\n"How much is it?" she says. "For him to play?"` }[k], o: { coach: [['Give him the whistle', 'He looks at it. He looks at all of them. He opens his mouth, and nothing comes out, and somebody at the back says "*Go on, then*."\n\nHe lasts four minutes. He gives it back. He listens after that. He doesn\'t stop chewing.'], ['"You\'re right. Show me."', 'He shows you. It takes all afternoon. You\'re fifty per cent sure that he\'s making it up.\n\nIt wins you the league.'], ['Out. Run. Till I\'m tired', 'You used to hate the man who said that to you. You hear his voice come out of your mouth, the exact same voice, and you\'ve got to go and stand behind the shed for a minute.']], tv: [['"I missed one like that. I\'ll tell you what he can hear."', 'You tell them. It\'s nothing. He can\'t hear *anything*. He can hear his own boots.\n\nThey don\'t cut away. It runs for two minutes. He sees it, months later. He doesn\'t write. He sends you a boot.'], ['Say nothing. For eleven seconds', 'It\'s a very long time, on television. They\'re screaming in your ear. You just look at him, on that screen, on his knees, and so does everybody else.\n\nThey teach it now.'], ['Be horrible', '"My mother scores that," you say. It\'s the clip of the year.\n\nShe rings you. "I *wouldn\'t*," she says. "And neither did you, in the cup." She hangs up.']], own: [['"Don\'t sign that. Read it to me first."', 'He reads it out. He\'s got to do it with his finger. You cross it out yourself.\n\nHe plays for you for eleven years. You could\'ve sold him nine times. He never asks. You never tell him.'], ['Move the chair', 'It takes you a second. It\'s heavier than it looks. There\'s four dents in the carpet, from all of the years.\n\nHe can see your face now. "Oh," he says. "It\'s *you*."'], ['Let him sign', 'It\'s only business. He\'s so happy. He rings his mother from the corridor.\n\nHe finds out about page six in three years. You see it in the paper. It\'s got a picture of you, in the good old days, holding up a pen.']], home: [['"It\'s nothing. We\'ve got boots."', 'You haven\'t got boots. You\'ve got yours. They\'re in a glass case in the bar, from the final.\n\nThey\'re a size too big. You put a sock in the toe. He scores on the slope.'], ['"What\'s he like?"', '"He\'s a *nightmare*," she says. And then she tells you, and she can\'t stop, and she\'s laughing, and her eyes are wet.\n\nSomebody should\'ve asked yours that. You ring her when you get in. "What was I like?" you say.\n\nIt takes her two hours.'], ['Give him the frame', 'You take it off the wall. You have to break the glass.\n\nIt comes down to his knees. There\'s never been a name on it. He wants to know whose it is. "Whose do you think?" you say.']] }[k] }; },
  () => ({ im: 'bus', n: 'The number 27', t: `You're old. It's fine. It's got some good bits.\n\nYou take the bus now. There's two kids, three rows down. They're about twelve. They're arguing about who was the best ever. They've got a list. They've got it on a *screen*, and it moves.\n\n${goatMe().a.r <= 10 ? 'You\'re on the list. They\'ve got a picture of you. You\'ve got hair in it.' : 'You\'re not on the list. You lean over a bit, to see. You\'re not on it.'}\n\nOne of them looks up. He looks for quite a long time. He's looking at the ears.`, o: [['"Go on. Who\'s the best?"', '"Well, it isn\'t *you*," he says.\n\nYou laugh till your stop. You laugh so much that the driver looks round.'], ['Tell him about the one nobody remembers', 'It\'s from a park. There was no picture of it. There were bin lids, and it was getting dark, and your mother was shouting out of the window that it was *time*.\n\n"Was it good?" he says.\n\n"It was the best one," you say.'], ['Take an orange out of your pocket', 'You\'ve got a pen. You\'ve always got a pen. He looks at the orange, and he looks at you.\n\n"What am I supposed to do with *that*?" he says.\n\n"It goes a bit green," you tell him.']] })
];
function epShow(res) {
  const E = S.ep = S.ep || { i: 0, c: [] }; over.hidden = false; U.full = { t: 'ep' }; if (E.i >= EPLG.length && !res) return epEnd(); const z = res ? null : EPLG[E.i](), r = res || z;
  over.innerHTML = `<div class="full epf"><div class="art0">${pic1(r.im)}</div><div class="ept"><h1>${esc(r.n)}</h1>${tf(r.t).split('\n\n').map(p => `<p>${emT(p)}</p>`).join('')}</div>${res ? `<button class="btn wide" data-a="epn">${E.i >= EPLG.length ? 'And that\'s it' : 'Go on'}</button>` : `<div class="opts">${z.o.map((o, i) => `<button data-a="epc" data-v="${i}">${esc(tf(o[0]))}</button>`).join('')}</div>`}</div>`; over.scrollTop = 0; save();
}
A.epi = () => { S.over = 1; if (!S.ep || S.ep.done) S.ep = { i: 0, c: [] }; epShow(); }; A.epn = () => epShow();
A.epc = i => { const E = S.ep, z = E && EPLG[E.i]?.(), o = z?.o[+i]; if (!o) return; if (E.i === 1) E.k = o[2] || 'home'; E.c.push(tf(o[0])); E.i++; epShow({ im: z.im, n: z.n, t: o[1] }); };
// What became of everybody. Only from things that really happened in this career.
function epFolk() {
  const l = []; crewL().slice(0, 3).forEach((c, i) => { const t = trOf(c), n = c.n.split(' ')[0]; l.push([c, t > 75 ? [`${n} read something out at your wedding, or somebody's. It went on for forty minutes.`, `${n} still sends you a voice message every single morning. They're never about anything.`, `${n} lives eleven minutes away. You checked before you bought the house.`][i % 3] : t > 45 ? `You see ${n} at funerals, and it's always "we should". You never do, and it's still all right.` : `${n} sold one story, a small one. You never talked about it. You both know which one.`]); });
  const m = ch('mom'); if (m) l.push([m, S.own.mom ? 'She never moved out of the house you bought her. She never used the good room, either. "It\'s for guests," she says.' : 'She\'s still in the old flat. She\'s got every newspaper. She\'s cut out the bad ones, and she\'s burned them.']); const a = ch('agent'); if (a) l.push([a, trOf(a) > 60 ? 'Retired the same week as you. Sent you an invoice for one euro, marked *final*.' : 'Wrote a book. You\'re in it for nine pages. Six of them are about commission.']); if (S.kidw) l.push([{ n: npc('acad').n, pic: npc('acad').pic }, `${npc('acad').n.split(' ')[0]} named a son after you. He says that it's a coincidence.`]); if (S.nem) l.push([{ n: S.nem.n }, S.nem.r > 55 ? `${S.nem.n} rang you the day you stopped. "Who am I supposed to beat now?" he said.` : `${S.nem.n} was asked about you on the radio. "Who?" he said. He laughed first.`]); return l;
}
function epSay() { const a = au0(), T = S.tot, w = (v, h, m, l) => v > 66 ? h : v > 38 ? m : l; return [['Behind the goal', w(a.ultra, `"There's three people I'd stand in the rain for. I've got two children."`, `"He was ours, for a bit. I'd have liked a bit more."`, `"I sold the shirt. I kept the sleeve. Don't ask me why."`)], ['In a taxi', w(a.casual, `"I had him in here once. He tipped, and he sat in the *front*."`, `"Good player. Good player. What was his name again?"`, `"All that money, and he still looked miserable."`)], ['On a screen, at four in the morning', w(a.online, `"${T.g} goals and you want to talk about XG. go outside"`, `"overrated AND underrated. nobody's done that before"`, `"one good season and nine good haircuts"`)], ['In a newspaper', w(a.press, `"He never gave us an easy quote, and we never got a better one."`, `"A career in two halves, and we were rude about both."`, `"He said it was all lies. About a third of it was."`)], ['At the other lot', w(a.rival, `"I hope he's *dead*. I mean that as a compliment."`, `"He was all right. Don't print that."`, `"Who?"`)]]; }
function epEnd() {
  const E = S.ep, G = goatMe(), T = S.tot, bo = S.aw.filter(a => a.k === 'BO').length; E.done = 1; save(); over.innerHTML = `<div class="full epf"><div class="art0">${px('title')}</div><div class="ept"><h1>${esc(S.p.n)}</h1><p class="epk">${esc(GOATW(G.a.r))}. ${esc(cap1(placeT(G.a)))} of all time.</p><p>${T.ap} games. ${T.g} goals. ${S.tro.length} ${S.tro.length === 1 ? 'trophy' : 'trophies'}.${bo ? ` ${bo} Ballon${bo > 1 ? 's' : ''} d'Or.` : ''} ${T.nap} cap${T.nap === 1 ? '' : 's'}. And then: ${esc((EPW[E.k] || 'home').toLowerCase())}.</p><h2>What they say about you</h2>${epSay().map(x => `<p><small>${x[0]}</small><br>${emT(x[1])}</p>`).join('')}<h2>What became of them</h2>${epFolk().map(([c, t]) => `<p><b>${esc(c.n)}</b><br>${emT(t)}</p>`).join('')}<h2>What you remember</h2>${S.mem.filter(m => /[“”"]|\byou\b/i.test(m)).slice(-7).map(m => `<p>${emT(m)}.</p>`).join('').replace(/\.\.<\/p>/g, '.</p>') || '<p>The smell of the grass.</p>'}</div><div class="stack"><button class="btn wide" data-a="past">Go back to any moment</button><button class="btn wide alt" data-a="epx">Look round your career</button><button class="btn wide alt" data-a="title">Start again as somebody else</button></div></div>`; over.scrollTop = 0;
}
A.epx = () => { U.full = null; closeOver(); U.tab = 'legacy'; draw(1); };
const fameH = () => { const v = fsg(), a = au0(), w = x => x > 80 ? 'They\'d fight somebody for you' : x > 60 ? 'They like you' : x > 40 ? 'Undecided' : x > 20 ? 'They\'ve gone off you' : 'They can\'t stand you'; return `<h2 style="margin:24px 0 10px">Out there</h2><div class="slb"><div class="row sp"><b>${FSG[v][0]}</b><span class="mut sm">${v + 1} of 5</span></div><i class="slm" aria-hidden="true">${FSG.map((_, i) => `<b class="${i <= v ? 'on' : ''}"></b>`).join('')}</i><p>${esc(FSG[v][1])}</p></div>${Object.keys(AUD).map(k => `<div class="fxr"><span class="grow"><b>${esc(AUD[k][0])}</b><span class="mut sm">${esc(k === 'rival' ? a[k] > 60 ? 'They hate you. Good' : a[k] > 30 ? 'They\'ve noticed you' : 'They don\'t know who you are' : w(a[k]))}</span></span><b>${Math.round(a[k])}</b></div>`).join('')}`; };
// For Claude, so that whatever it writes fits the money, the staff and the size of the name.
const bizFacts = () => ({ famous: FSG[fsg()][0], in_the_bank_eur: Math.round(S.cash), people_the_player_pays: Object.keys(S.staf || {}).map(k => `${tmC(k)?.n || TMK[k][0]}, ${TMK[k][0]}`), money_put_into: (S.inv || []).map(x => `${INV[x.k]?.[0]}: put in ${money(x.a)}, now worth ${money(x.v)}`), sends_money_every_week_to: Object.keys(S.sup || {}).map(k => ch(k)?.n).filter(Boolean), owns_own_image_rights: S.imgr ? 'yes' : undefined, casino_uses_the_players_face: S.slot ? 'yes' : undefined, after_football: { coach: 'wants to coach, has started the badges', tv: 'has tried television and was good at it', own: 'wants to own a club', dk: 'does not know' }[S.aft] });
