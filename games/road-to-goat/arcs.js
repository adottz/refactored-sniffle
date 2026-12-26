// Road to GOAT: chapters. Six long stories told in episodes between matches. What you say in one episode comes back in the next,
// and each chapter can end in more than one way. Everybody who carries a chapter is invented.
// Episode: n name, bg place, w when, who whose trust moves, g matchdays to wait, t text, o answers [label, effects, trust, next, lock].
// Next: t text, fl flags to keep, rm what they remember, x what follows, tm [seconds, answer when you stay silent], end which ending.
const EPS = new Map(), fl = id => S.arc?.[id]?.f || {}, slot1 = () => S.y * 90 + S.s;
const cn = id => (ch(id)?.n || CAST[id]?.n || (id === 'agent' ? (ch('pal') || bfC())?.n : '') || 'Mom').split(' ')[0];
const need1 = (id, v) => () => trOf(ch(id) || { id, tr: 0 }) < v && `${cn(id)} does not trust you enough (${v})`, stat1 = (k, v) => () => statV(k) < v && `Needs ${STAT[k][0]} ${v}`;
const CAST = {
  elias: { n: 'Unknown number', role: 'No name, no picture', d: 'Writes after every match. Knows things nobody told them.', pic: 'street' },
  dario: { n: 'Dario Quint', role: 'Rival since you were nine', d: 'Grew up across the street from you. Was better than you until you were thirteen. An adult.', pics: ['g8', 'g3', 'g4'] },
  sol: { n: 'Marguerite Sol', role: 'Partner at Halcyon Rights', d: 'Buys names for a living. Never raises her voice. An adult.', pics: ['f9', 'f12', 'f7'] },
  tomas: { n: 'Tomas Reyl', role: 'Washes cars. Used to keep goal.', d: 'Played 212 matches in goal and cannot put his own name above his own door. An adult.', pics: ['co4', 'da2'] },
  anton: { n: 'Anton Vale', role: 'Club physio', d: 'Quiet hands, dry jokes, writes everything down in pencil. An adult.', pics: ['ph1'] },
  kitm: { n: '', role: 'Kit man for thirty-one years', d: 'Has folded every shirt this club has worn since before you were born. An adult.', pics: ['da1'] }
};
function joinCast(id) { if (ch(id)) return; const c = CAST[id], u = used(), n = id === 'kitm' ? (S.kmn = S.kmn || KITMAN()) + ' ' + (genName(DATA.lgNames[lgOf(S.club)] || 'en').split(' ').pop()) : c.n; addChar({ id, n, role: c.role, d: c.d, pic: c.pic || c.pics.find(p => !u.has(p) && HAVE.has(p)) || c.pics[0], tr: id === 'elias' ? 40 : id === 'dario' ? 38 : 50, at: S.y * 100 + S.s }); }
const hT = () => S.p.home || 'your home town';
const farC = () => ['Copenhagen', 'Lisbon', 'Vienna'].find(c => c !== CT());
const rivC = () => { const f = fl('left'); if (f.c && CLUB[f.c] && f.c !== S.club) return f.c; const l = (S.lg[lgOf(S.club)] || []).filter(c => c !== S.club).sort((a, b) => R(b) - R(a)); return l[1] || l[0] || 'Inter'; };
const attk = () => /ST|W|AM|CM/.test(S.p.pos), tally = () => attk() ? S.tot.g : S.sm.filter(m => m.w > 0).length + (S.y - (fl('left').y0 || S.y)) * 40;
// What somebody who only listens would know about your last match.
const heard = () => { const m = S.sm.find(x => x.mi) || S.sm[0], g = m?.gl?.find(x => x[2] === '*'); return !m || !m.mi ? 'They said your name in the warm-up and then not again. You sat down hard. You always sat down hard.' : g ? `${g[0]} minutes. You hit it before they had finished breathing in. The whole ground was a half second behind you.` : m.mi < 46 ? 'You came on and they clapped the man going off, not you. You asked for the ball four times. You got it once. The fourth time you did not ask, you apologised.' : m.r > 7 ? 'You asked for the ball forty-one times. I counted. You got it thirty.' : 'You stopped asking for the ball after the half hour. One bad touch and you went quiet. You did that when you were nine.'; };

const ARCS = {
  // ---------- 1 ----------
  caller: { n: 'No Caller ID', bg: 'pent', tag: 'Somebody is writing to you after every match. They know too much.', c: () => S.sm[0]?.mi || S.sm.length > 4,
    gist: 'An unknown number texts the player after every match with details that can only be heard, never seen. It is Elias Moreau, his first coach, who has gone blind and listens to matches on the radio.',
    ends: {
      row: ['Row one', 'Elias has a seat by the tunnel. He hears you before anybody sees you.', { mor: 10, fans: 4 }, { sho: 1, men: 1 }],
      ears: ['The man who listens', 'The academy has a scout who has never seen a player and has not been wrong yet.', { mgr: 6, team: 4 }, { pas: 1, men: 1 }],
      quiet: ['Silence', 'You fixed the shoulder yourself. Some nights you still check the phone.', { aura: 7, mor: -4 }, { men: 2 }]
    }, eps: [
      { n: 'The shoulder', bg: 'pent', w: 'Eleven minutes past one at night, your kitchen', who: 'elias', g: 0, pl: 1, t: () => `The flat is dark except for the fridge. You are eating cereal out of the box, standing up, because sitting down would mean the night is over.

Your phone lights the ceiling. No name. No picture. A number with too many digits.

[Unknown] "${heard()}"

You read it twice. Then you look at the window, which is stupid. You live on the ninth floor.

Another one arrives before you have put the box down.

[Unknown] "Your left shoulder drops just before you shoot. It always did. One day a goalkeeper will read it."`, o: [
        ['"Who is this?"', { mor: -1 }, 4, { fl: { ask: 1 }, rm: 'You wanted a name before anything else', t: () => `Three dots. They stop. They start again. Whoever it is types slowly, like each letter has to be found.

[Unknown] "Somebody who hears well. Eat something hot."

You look at the cereal box in your hand. You put it down.

In the morning you stand on the training pitch before anybody else is out and prop your phone against a water bottle. Ten shots. You watch them back crouched in the wet grass with your thumb over the sun.

Frame nineteen. There it is. The left shoulder drops, every time, like a door handle.

Nobody has ever told you that. Not the academy, not ${S.mgr.n}, not the man with the three tablets.` }],
        ['"How did you get this number?"', { aura: 1 }, 2, { fl: { ask: 1 }, rm: 'You asked how, not who', t: () => `The answer takes four minutes. You wait for it with your thumb on the glass so the screen does not sleep.

[Unknown] "I asked politely. Nobody does any more, so it works."

And then, because apparently the conversation has been going well:

[Unknown] "Go to bed. You are standing on the cold floor."

You are standing on the cold floor.

In the morning you film ten shots on an empty pitch with your phone propped against a bottle. Frame nineteen. The left shoulder drops, every single time, like a door handle.

Nobody has ever told you that. Not in twelve years of people being paid to tell you things.` }],
        ['Block the number', { aura: 2, mor: -2 }, -6, { fl: { cut1: 1 }, rm: 'You blocked the number on the first night', t: () => `It takes two taps. You feel better for about as long as it takes to rinse a spoon.

The ceiling lights up again. A different number. Just as many digits.

[Unknown] "That was quick. You never liked being told."

You turn the phone face down and it buzzes against the counter, once, and stops.

You do not mean to check. But in the morning, on an empty pitch, you prop the phone against a bottle and film ten shots. Frame nineteen. The left shoulder drops, every time, like a door handle.

You stand there in the wet grass for a while. Somebody on this earth knows that, and it is not you, and it is not anybody you pay.` }]
      ] },
      { n: 'The friend with no name', bg: 'car', w: 'The car park under the training ground', who: 'agent', g: 3, t: () => `[${cn('agent')}] "Give me the phone."

${cn('agent')} reads with one thumb, engine off, glasses pushed up. There are a lot of messages by now. One after every match, never before. You watch the reflection of them slide down the windscreen.

[${cn('agent')}] "I have seen this film. First they are a friend. Then one Thursday they ask if your ankle is sore, just asking, and there is a great deal of money riding on the answer."

The phone buzzes in ${cn('agent')}'s hand. You both look at it.

[Unknown] "They are pressing you from the right because you told them to. You look for the noise. Stop looking for the noise."

It is very quiet in the car.

[${cn('agent')}] "I was at that match," ${cn('agent')} says slowly. "I was in the good seats. I did not see that."`, o: [
        ['"You are right. I am blocking it."', { mor: -3 }, 5, { fl: { cut2: 1 }, rm: 'You listened when it was awkward', t: () => `You do it in front of ${cn('agent')}, who nods like a doctor.

That week you play and nobody writes. You sit on the edge of the bath with your phone on your knee and it stays black.

Saturday passes. Sunday. You catch yourself saying it out loud in the lift, to nobody: what did you hear?

On Monday there is a paper envelope in your place at the training ground. No stamp. Inside, one sheet, the letters big and leaning into each other as if the pen had to be steered by touch.

It says: YOU ARE LIGHTER ON THE LEFT FOOT SINCE TUESDAY. GOOD. I WILL WAIT.` }],
        ['"I will ask him something only home would know."', { aura: 2 }, 1, { fl: { home: 1 }, rm: 'You tested it instead of guessing', t: () => `You type it with ${cn('agent')} leaning over to see. What was behind the goal where I started?

The dots come and go for so long that the light in the garage clicks off and has to be waved back on.

[Unknown] "A wall. Blue up to where the paint ran out. In your second week you broke Mrs Adair's window and sent another boy to say sorry for you. She knew. She gave him a biscuit to bring back. He ate it."

You did not know about the biscuit.

[${cn('agent')}] "Well?" says ${cn('agent')}. "Is it true?"

You are nine years old and there is glass on a kitchen floor in ${hT()}. You have never told that to anyone, not to a journalist, not to your mother.

[${first()}] "Yes," you say. "It is true."` }],
        ['"He has never once asked me for anything."', { mor: 3 }, -4, { fl: { faith: 1 }, rm: 'You trusted a stranger over good advice', t: () => `[${cn('agent')}] "That," says ${cn('agent')}, handing the phone back with two fingers, "is the part that frightens me."

You do not answer for two days. You carry the phone around like something that might wake up.

On the third night it lights the ceiling.

[Unknown] "You did not write. Somebody told you to be careful. Good. Be careful. I will still be here on Saturday."

You lie there with it on your chest, going up and down. It is the first message that does not mention football, and it is the first one you read more than twice.` }]
      ] },
      { n: 'What he never says', bg: 'bus', w: 'The team bus, somewhere after midnight', who: 'elias', g: 4, pl: 1, t: () => `Everybody is asleep. ${pal()} is asleep on your shoulder, in fact, with his mouth open. You have your phone turned down to almost nothing and you are reading all of it from the start.

There is something wrong with the messages. It has been bothering you for weeks, like a word you cannot find.

The crowd held its breath. Your studs were loud on the concrete, heavier on the right. He clapped twice and then stopped. The keeper shouted too early. Somebody near you was afraid.

You scroll. You scroll. Then tonight's one arrives at the bottom.

[Unknown] "Are the new boots loud? They sound loud. What colour are they?"

The whole planet has seen the boots. They are orange. They are on the side of buses. This person has written to you after every match for weeks and does not know what colour your boots are.`, o: [
        ['"You are not watching. You are listening."', { aura: 3 }, 12, { fl: { knew: 1 }, rm: 'You worked it out by yourself', why: 'You heard him properly for once', t: () => `Nothing. A tunnel goes by, all orange and echo. Nothing. Then the phone does something it has never done. It rings.

You hold it against your ear with your hand around it.

[Unknown] "You took your time," says a man.

You know that voice. You do not know the name, not yet, but your stomach knows it, and your legs do. It used to come across a gravel pitch in the wind.

[Unknown] "Radio on the table. Television next to it with the sound up. They are four seconds apart. In the four seconds I put you together. You are orange, are you? I had you in black."

He breathes out, and it is nearly a laugh.

[Unknown] "Above the bakery. In ${hT()}. Ring long, I am slow on the stairs."` }],
        ['"There is a ticket with your name on it. Come."', { mor: 2 }, 7, { fl: { ticket: 1 }, rm: 'You offered a ticket without knowing who it was for', t: () => `The answer comes before the next lamp post.

[Unknown] "A ticket would be wasted on me. Give it to somebody who needs one."

You type: why wasted?

It takes him the length of a whole tunnel.

[Unknown] "Because I would have to keep asking the man next to me what happened. And he would tell me what he saw. I do not want what he saw."

You sit up so fast that ${pal()}'s head hits the window. He says something about a penalty and goes back to sleep.

One more. The letters are uneven, the way they were on the first night.

[Unknown] "Above the bakery, in ${hT()}. Ring long. I am slow on the stairs."` }],
        ['"Tell me who you are or this is the last one."', { aura: 2, mor: -1 }, 2, { fl: { hard: 1 }, rm: 'You gave him one chance to say who he was', t: () => `You regret it as soon as it is gone. You watch the dots like a man watching a penalty.

[Unknown] "You are right. That is fair."

[Unknown] "I should have put my name on the first one. I was afraid you would remember it, and I was afraid you would not."

Rain on the roof of the bus. Somebody at the front coughs.

[Unknown] "Above the bakery, in ${hT()}. Bring nothing. Ring long, I am slow on the stairs. After that you can stop, if you want to stop."` }]
      ] },
      { n: 'Above the bakery', bg: 'kitchen', w: () => `Your day off, ${hT()}`, who: 'elias', g: 3, t: () => { const c = ch('elias'); if (c) { c.n = 'Elias Moreau'; c.pic = 'da2'; c.role = 'Your first coach'; c.d = `Coached you on the gravel in ${hT()} from eight to fourteen. Lost his sight four years ago. Hears every match you play. An adult.`; } return `The stairs smell of bread. You ring long. You hear a chair, a hand along a wall, a lock turned by somebody who does not look at locks.

Grey beard. Flat cap, indoors. A white cane hooked over the back of a kitchen chair like a coat. And it all comes back at once: bibs out of a potato sack, a whistle on a shoelace, a voice saying again, again, again, until the lamps came on.

[Elias] "You still walk on the outside of your feet," says Elias.

He coached you for six years. Then one Monday there was another man with a clipboard, and nobody ever said why.

He pours tea with one finger hooked over the rim to feel it rising. There is a radio on the table as big as a suitcase. Next to it, an envelope.

[Elias] "First the far goal went," he says. "Then the near one. I do not need pity, I have a very good radio. But there is a reason I did not sign my name."

He pushes the envelope across until it touches your hand.

[Elias] "When the academy came, a man in a good coat gave me four thousand to make sure you went there and not somewhere else. That same week your mother asked me what I would do if you were mine. I told her the truth. I did not tell her I had been paid for it."`; }, tm: [22, 3], o: [
        ['"You told her the truth. That is what she asked for."', { mor: 4 }, 14, { fl: { forgave: 1 }, rm: 'You forgave him before the tea was cold', why: 'You put something heavy down', t: () => `He sits very still. In the shop below somebody drops a tray and swears in a friendly way.

[Elias] "I spent it on the eyes," he says. "It did not work. Then it took me nine years to put it back in that envelope. I would like you to be angrier. I had prepared for angrier."

[${first()}] "I can come back on Thursday and be angrier."

It gets out of him before he can stop it, one bark of a laugh, exactly the one that used to mean you could stop running.

[Elias] "Show me the shoulder," says Elias. He gets up, finds you with one hand, and puts his palm flat on your left collarbone. "Now shoot. Slowly. No. Again."

You stay until the bakery starts on tomorrow.`, x: { fact: 'Elias, his blind first coach, was the unknown number. You forgave him for the money.' } }],
        ['"Tell her yourself. Now. I will dial."', { mor: 3, aura: 2 }, 8, { fl: { mom: 1 }, rm: 'You made him tell your mother himself', why: 'Three people know the truth now', t: () => `He goes white under the beard. But he holds his hand out for the phone.

It rings twice. You hear your mother's kitchen, the tap, the radio, the exact same programme.

[Mom] "Who is this?"

He tells her. He tells it badly, with too many numbers in it. The good coat, the four thousand, the question she had asked him by the gate. Then he stops, and there is only the tap.

[Mom] "Elias," says your mother at last. "Are you eating?"

He puts his hand over his face.

[Mom] "You were right about the academy. You were always going to be right about it, you old fool, money or no money. Is my son there? Is he eating? Put him on."`, x: { msg: ['mom', 'I am not angry with him. I am a little angry with him. I am sending soup.'], fact: 'Elias confessed to Mom on the phone and she asked if he was eating.' } }],
        ['Take the envelope and leave', { aura: 3, mor: -7 }, -16, { fl: { took: 1 }, rm: 'You took the envelope and closed the door', why: 'You left somebody sitting in the dark', t: () => `It is not even heavy. That is what you think about on the stairs, how it is not even heavy.

He does not call after you. You hear the chair scrape as he sits back down, and then, before you reach the street, the radio. Somebody else's match. Second division, wind on the microphone.

You sit in the car outside with the engine off. Four thousand, in small notes, held together with a rubber band that has gone hard with age.

A girl comes out of the bakery with a broom and looks at the car, and at you, and goes back in to tell them.

You drive home with it on the seat beside you like a passenger.`, x: { fact: 'You took the envelope from Elias and left without a word.' } }],
        ['Say nothing. Drink the tea', { mor: 1 }, 5, { fl: { quiet: 1 }, rm: 'You stayed, and let him have the silence', t: () => `The tea is too strong. It was always too strong, out of a flask, with sugar at the bottom you were not allowed to have.

You drink it. He listens to you drink it. The clock on the wall is ten minutes fast and has no glass, so that he can feel the hands.

You leave the envelope where it is. After a while he moves it to one side himself, like a plate that is finished.

[Elias] "You always did that," he says. "Everybody else shouted. You went quiet and I had to guess."

At the door he finds your sleeve.

[Elias] "Was that a good quiet or a bad one?"

You think about it all the way down the stairs, and then you go back up and tell him you do not know yet, but you will ring long next time too.` }]
      ] },
      { n: 'Row one', bg: 'tunnel', w: 'Two hours before kick-off, an empty stadium', who: 'elias', g: 4, t: () => { const f = fl('caller'); return `${f.took ? 'He has not written since the day you took the envelope. You have played, and nobody told you what your feet sounded like, and you have hated every quiet minute of it. So you went back up the stairs with the envelope in your jacket and you rang long.' : 'The messages have a name on them now. They still come after every match. Last week he told you that you breathe through your mouth when you are about to do something stupid.'}

And now he is here. Elias, in a tie, with one hand on your arm, standing where the tunnel ends and the light begins. He stops walking. He tilts his head.

[Elias] "Say something," he says.

[${first()}] "Like what?"

It goes out over the empty seats and comes back. He listens to it the whole way round.

[Elias] "Big," says Elias. "Bigger than on the radio."

A steward is watching you both and pretending to check a gate. In two hours there will be more people here than live in the town where he taught you to kick a ball. You have thought about what happens now. You have thought about it a lot.`; }, o: [
        ['Walk him to a seat by the tunnel. "This one is yours."', { mor: 4, fans: 2 }, 14, { end: 'row', rm: 'You gave him the seat nearest to your footsteps', t: () => `He finds the armrest, the number, the cold metal of the rail. He sits the way people sit in church.

[Elias] "Do one thing for me," he says. "I have never heard a crossbar from close."

So you go out in your tracksuit with one ball. It takes you four goes. The fourth one rings the whole goal like a bell, and it goes on ringing, up into the roof, and in row one an old man in a tie claps once and then puts both hands on his knees and does not move for a while.

Two hours later you walk out behind ${pal()} with sixty thousand voices coming down like weather. You cannot hear anything. Nobody could.

But as you pass row one you drag your left studs on the concrete, on purpose, twice.

You do not look. You know he is smiling. You would know that shoulder anywhere.` }],
        ['Take him upstairs to the academy. "He hears what you miss."', { mgr: 2 }, 12, { end: 'ears', rm: 'You found him a job and not a charity', t: () => `The head of the academy is polite in the way of a man who has been asked for a favour by a first-team player.

There is an under-sixteens match on the far pitch. Elias asks for a chair and turns it to face the wrong way. He listens for twelve minutes.

[Elias] "The boy on the right is hurt and has not told you," he says. "Left ankle. Your number six talks too much because he is frightened of your number four. And there is somebody out there who never makes a sound until the ball has already gone. Who is that?"

The head of the academy looks at his sheet for a long time.

It is a kid on trial. They were sending him home on Friday.

On Monday there is a new chair by the academy pitch. It faces the wrong way. There is a small brass plate on the back and nobody will admit to having paid for it.` }, stat1('mgr', 48)],
        ['"I have to do the rest without a voice in my ear."', { aura: 2, mor: -3 }, -2, { end: 'quiet', rm: 'You told him you could manage alone', t: () => `He nods before you have finished. The tie is a little crooked. You nearly fix it.

[Elias] "Good," says Elias. "That was always the job. If I did it right you would stop needing it."

You stand there for a bit, the two of you, in the draught. He asks what the sky is doing and you tell him, and he says he thought so.

Then he wants to know which way is the pitch, exactly, and when you turn him towards it he takes off his cap. Just for a second. Then he puts it back on and holds out his hand to be taken to the car.

That night you play and the phone stays black. You film ten shots in the morning anyway. Frame nineteen. The shoulder does not move.` }]
      ] }
    ] },

  // ---------- 2 ----------
  left: { n: 'Still Going Left', bg: 'street', tag: 'The boy from across the street has a billboard outside your window.', c: () => S.sm.length > 2,
    gist: 'Dario Quint grew up across the street from the player, was the better one until thirteen, and now plays for a rival club. An old secret (Dario cried at the trial, not the player), a bet, his sick father, and the old pitch at home.',
    ends: {
      street: ['Same street', 'You text each other the scores like you used to shout them across the road.', { mor: 9, fans: 3 }, { dri: 1, men: 1 }],
      edge: ['See you out there', 'Nobody makes you better than the one who wants it as badly as you do.', { aura: 7 }, { sho: 1, men: 1 }],
      wall: ['The other side of the street', 'You won. You are still not sure what.', { aura: 9, mor: -7 }, { men: 2 }]
    }, eps: [
      { n: 'The billboard', bg: 'pent', w: () => `Monday morning, ${NB()}`, who: 'dario', g: 2, t: () => { const a = arcS('left'); a.f.c = a.f.c || rivC(); return `There is a crane outside your window. Two men in harnesses are unrolling a face down the side of the building opposite, one strip at a time. First the hair. Then the eyebrows. Then the smile, which takes a while.

By nine o'clock Dario Quint is twelve metres tall and looking straight into your kitchen.

You grew up on opposite sides of the same street in ${hT()}. He was better than you. That is not modesty, it is just what happened: until you were thirteen, he was better than you every single day. Then the academy came for two boys and took one.

He plays for ${a.f.c} now. He sells razors.

Your phone moves.

[Dario] "Nice curtains. Oh wait. Still going left?"`; }, o: [
        ['"Still getting beaten by it?"', { aura: 3, mor: 2 }, 4, { fl: { bant: 1 }, rm: 'You hit back within a minute', t: () => `[Dario] "THERE he is."

[Dario] "I told them to put it there you know. I said find out where he lives and put my teeth in his breakfast."

You laugh, out loud, on your own, in a kitchen. Then you remember that you have not spoken in five years, and that there was a reason for it, and the laugh sort of stays in the room without you.

[Dario] "See you soon neighbour"

At night they light the billboard. You had not thought about that. You lie in bed and his smile comes through the gap in the curtains and goes across your ceiling like a slow car.` }],
        ['"Good to see you made it, Dario. I mean that."', { mor: 2 }, 9, { fl: { warm: 1 }, rm: 'You were kind when he was looking for a fight', t: () => `The dots start straight away. Then stop. Then nothing at all for an hour, which for Dario, as far as you remember, is a personal record.

You are in the car when it comes.

[Dario] "that was annoying of you"

[Dario] "i had like nine jokes ready"

And then, much later, when you have stopped looking:

[Dario] "my dad still has the photo of us with the gravel knees. on the fridge. just so you know"

At night they light the billboard. His smile comes through the gap in your curtains and goes across the ceiling. You let it.` }],
        ['Leave him on read. Buy proper curtains', { aura: 4, mor: -2 }, -7, { fl: { cold: 1 }, rm: 'You read it and said nothing', t: () => `The woman in the shop asks what you want to block out. Light, you say. She has several opinions about light.

They are thick and grey and they cost more than your first car. You hang them yourself, badly, on a chair. For one whole evening there is no Dario Quint.

At two in the morning you get up for water and there is a line of light under them, thin and white, right across the kitchen floor.

One more message, from hours ago.

[Dario] "seen 09:14. wow. ok superstar"

You stand in the dark with your toes in his smile.` }]
      ] },
      { n: 'One of you cried', bg: 'press', w: 'Outside the training ground gate', who: 'dario', g: 3, t: () => `It is a podcast. It is always a podcast. Eleven minutes in, Dario Quint leans back in a big chair and tells the story of the trial.

He tells it well. The rain, the bibs, the man in the good coat. And then, laughing, he says that you cried in the car park. That you begged him to swap bibs with you. He does your voice.

By lunch it has four million views.

Here is what happened. One of you did cry in the car park, and one of you did beg to swap bibs. It was not you. You swapped. You went out in his number and he went out in yours, and you never told anybody, not then, not when it would have been easy, not in five years.

The car window is down because the gate is slow. The microphones come in like birds.

[Reporter] "Is it true? Did you cry?"

Forty lenses. Somebody is already smiling.`, tm: [14, 3], o: [
        ['"Like a fountain. He was very nice about it."', { aura: 1, fans: 4, mor: -1 }, 14, { fl: { shield: 1 }, rm: 'You took the joke that belonged to him', why: 'You covered for somebody who did not deserve it', t: () => `They love it. They laugh, properly, and the one at the front lowers his microphone and says good man. The clip of that does six million.

You drive in. You train. You are fine.

At one in the morning the ceiling lights up.

[Dario] "why did you do that"

You do not answer, because you do not know.

[Dario] "you could have just said"

[Dario] "i have been sitting in my car outside my own house for an hour. why would you DO that"` }],
        ['"One of us cried. Ask him which one."', { aura: 5, fame: 2 }, -5, { fl: { hint: 1 }, rm: 'You told the world to ask him', t: () => `You put the window up on the noise.

By evening there are people on the internet with diagrams. Somebody has found the trial sheet. Somebody has zoomed in on a bib. Dario Quint, who posts four times a day, does not post.

[${pal()}] "What did you do to that guy?" ${pal()} asks, scrolling with his mouth full.

[${first()}] "Nothing," you say. "I asked a question."

It is a good answer. You are pleased with it for almost the entire evening. Then you think about a car park in the rain, and a boy holding out a bib with both hands, and you turn your phone off.` }],
        ['Tell them everything. The bibs, the number, all of it', { fame: 5, aura: 4, fans: -2, mor: -4 }, -18, { fl: { burn: 1 }, rm: 'You told forty cameras the worst day of his life', why: 'It was true. That did not make it light', t: () => `You tell it in fifty seconds, through a car window. You even remember the bib numbers.

It is the biggest thing you have ever said. It is bigger than your debut. Clips, reactions, a man crying with laughter in a studio, a drawing of a bib with tears on it that is on T-shirts by Friday.

Dario says nothing. His club says he has a cold.

On Sunday there is a voice message from a number at home. A woman, older than you remember, with a television on behind her.

It is his mother. She used to cut your sandwiches into triangles because you did not like the squares.

"He was thirteen, love," she says. That is the whole message.` }],
        ['Put the window up and drive in', { mgr: 2, mor: -1 }, 2, { fl: { walk: 1 }, rm: 'You did not say a word about it', t: () => `The glass goes up between you and all of it. Somebody knocks on it, twice, with a knuckle.

They write what they like. That you were embarrassed. That you were furious. One paper has a body language expert who can tell from your ear.

You know a true thing about a person and you have it in your pocket and you leave it there. It is heavier than you would think.

Late, very late:

[Dario] "you didnt say anything"

[Dario] "you still have it dont you. you still have my bib"

You do. It is in a box at your mother's house, under the school reports.` }]
      ] },
      { n: 'The bet', bg: 'car', w: 'Red light, windows up', who: 'dario', g: 3, t: () => `He calls instead of texting. You see the name on the dashboard and you let it ring three times so he does not get ideas.

[Dario] "Do you remember the lamp?" says Dario. No hello.

You remember the lamp. There was one light over the gravel pitch in ${hT()}, and when you were eleven one of you hit it with a volley, and it was dark for the rest of your childhood. You have always said it was him. He has always said it was you.

[Dario] "It is still broken. I drove past at Christmas. There are kids playing with their phones on, for the light. So. A bet. From now until I say stop, ${attk() ? 'most goals' : 'most wins'}. The one who loses pays for floodlights. Real ones. And wears the other one's shirt to training, with the press there."

The light goes green. Somebody behind you leans on the horn.

[Dario] "Unless you are scared," says Dario Quint, who is twelve metres tall and was once four foot nine.`, o: [
        ['"Done. Start practising how my name feels on your back."', { aura: 4, mor: 3 }, 6, { fl: { bet: 1 }, rm: 'You took the bet before the light went green', x: { fact: () => `You have a bet with Dario Quint: ${attk() ? 'most goals' : 'most wins'}, loser pays for floodlights at the old pitch` }, t: () => { arcS('left').f.g0 = tally(); arcS('left').f.y0 = S.y; return `[Dario] "Oh I am going to get it printed small," he says, "so it fits on yours."

You drive the whole way home with the radio off. You feel about eleven.

${pal()} finds out by lunchtime, because you tell him, and the dressing room finds out by quarter past, because he is ${pal()}. There is a chart on the wall by the showers with two columns. Somebody has given Dario a very unkind drawing.

It counts now. Every match counts twice.`; } }],
        ['"Done. But the lights get built whoever loses."', { fans: 2, mor: 4 }, 10, { fl: { bet: 1, kind: 1 }, rm: 'You made sure the kids got their lights either way', x: { fact: () => `You have a bet with Dario Quint: ${attk() ? 'most goals' : 'most wins'}, and the old pitch gets floodlights either way` }, t: () => { arcS('left').f.g0 = tally(); arcS('left').f.y0 = S.y; return `There is a silence, and in it you can hear his indicator ticking, wherever he is.

[Dario] "You always do that," he says. "I come with a knife and you bring a cake."

[${first()}] "Is that a yes?"

[Dario] "It is a yes. It is an annoyed yes."

There is a chart by the showers at the club before the day is over. Two columns. Under it, in small neat letters, somebody has written: FOR THE LAMP.`; } }],
        ['"We are not eleven any more, Dario."', { mgr: 2, aura: -1 }, -8, { fl: { nobet: 1 }, rm: 'You said you were too old for it', t: () => `[Dario] "No," he says, after a bit. "I suppose we are not."

You can hear him wanting to say something else. You have known the sound of it since you were nine. He clicks his tongue, once.

[Dario] "I would have won, you know."

[${first()}] "I know you think so."

The line goes dead. You sit at the next light, and the next. You find out weeks later that he paid for the floodlights himself and told nobody, and that when they asked him for a name for the plaque, he gave them both.` }]
      ] },
      { n: 'The corridor', bg: 'physio', w: 'Ten past three in the morning', who: 'dario', g: 6, t: () => { const f = fl('left'), a = arcS('left'); let s = ''; if (f.bet) { if (a.f.us === undefined) { a.f.us = Math.max(0, tally() - (f.g0 || 0)); a.f.th = Math.max(0, a.f.us + pick([-2, -1, -1, 1, 1, 2])); } s = a.f.us > a.f.th ? `He said stop on Sunday. The chart by the showers says ${a.f.us} to ${a.f.th}, and it says it to you. On Monday Dario Quint walked into training at ${rivC()} in your shirt, ${S.p.num} on the back, turned round slowly for every camera, and bowed. You watched it nine times.` : `He said stop on Sunday. The chart by the showers says ${a.f.th} to ${a.f.us}, and not to you. On Monday you walked past the press in Dario Quint's shirt. It was tight under the arms. He sent you a single crying-laughing face and then, an hour later, a second one.`; } else s = 'You have not heard from him since you turned the bet down. Somebody told you there are lights on the old pitch now. Nobody would say who paid.';
        return `${s}

And now it is ten past three and the phone is ringing and it is him.

You nearly do not. Then you do.

[Dario] "It is my dad," says Dario.

There is a machine beeping somewhere near him, and shoes on a hard floor. He is not doing a voice. You have never heard him without one.

[Dario] "It is his heart. They are, they have him in now. I did not know who to ring. Everybody I know has known me for like two years. I needed somebody who knows him."

His father drove both of you to every match for four years. A white van with no seats in the back. You sat on a tyre each. He called you the visitors.`; }, tm: [18, 1], o: [
        ['"Which hospital. I am getting in the car."', { fit: -7, mor: 3, mgr: -1 }, 20, { fl: { came: 1 }, rm: 'You drove through the night for his father', why: 'You are tired and you would do it again', t: () => `Two hours and forty minutes. You drive it with a coat over your pyjamas and the radio on for company.

He is at the end of a long green corridor, on a plastic chair, with his hood up. He looks up. Neither of you is twelve metres tall.

You sit down. There is a machine that sells soup. You buy two and they are both terrible, and you drink them.

[Dario] "It was me," says Dario, to the cup. "In the car park. It was me who cried."

[${first()}] "I know," you say. "I was there."

He laughs, and then it stops being a laugh, and you look straight ahead at a poster about washing your hands and keep your shoulder where it is.

At six a doctor comes out and she is smiling before she gets to you. The first thing his father says, with a tube in his nose, is: "Is that the visitors?"`, x: { fact: 'You drove through the night to sit with Dario while his father had heart surgery. He lived.' } }],
        ['"I have training at nine. Ring me when you know."', { fit: 1, mor: -6 }, -14, { fl: { later: 1 }, rm: 'You told him you had training', why: 'It was a reasonable answer. It does not feel like one', t: () => `[Dario] "Yeah," he says. "No, yeah. Of course. Sorry. Go back to sleep."

You do not go back to sleep. You lie there and it gets light very slowly around the edges of the curtains.

You train badly. At eleven there is a message, two words. he's ok.

You write three answers. You send the shortest one, and it is a thumb.

For days you keep thinking about a van with no seats. How he used to take the corners slowly, even when you were late, because of the visitors in the back.`, x: { fact: 'Dario rang you from a hospital at three in the morning and you told him you had training.' } }],
        ['Say you cannot come. Then pay for the best heart surgeon in the country', { mor: 1 }, 4, { fl: { paid: 1 }, rm: 'You paid for the surgeon and tried to hide it', why: 'You did it quietly. It got out anyway', t: () => { fx({ cash: -Math.min(45000, Math.max(0, Math.round(S.cash * .4 / 1000) * 1000)) }); return `[Dario] "No, sure," he says. "I just wanted to tell somebody."

You hang up and ring ${cn('agent')}, who answers on the first ring and does not ask why, only how fast.

By seven a woman who has written the book on this, an actual book, is walking down that corridor in a raincoat. The bill comes to you. You ask them to call it an administrative error.

His father lives. He is rude to a nurse by Thursday.

It takes Dario nine days.

[Dario] "you are the worst liar in professional football"

[Dario] "you could have just come though. i would have liked the company more than the surgeon"`; }, x: { fact: 'You secretly paid for the surgeon who saved the father of Dario Quint.' } }]
      ] },
      { n: 'The lamp', bg: 'court', w: () => `The old pitch in ${hT()}, after dark`, who: 'dario', g: 5, t: () => { const f = fl('left'); return `Six tall new lights. You can see them from the motorway. They make the gravel look like the moon.

${f.later ? 'You were not sure he would come. He is sitting on the wall, on his own side of it, picking at the paint.' : 'He is already there, sitting on the wall where the paint runs out, swinging his legs.'} In the corner, in a folding chair, under two blankets, is his father. He has a whistle on a shoelace and he looks extremely alive.

"Best of three," says his father. "One in goal, then you swap. Loser buys the chips. I have waited thirteen years for this and I am not supposed to get excited, so be quick."

[Dario] "Same goal?" says Dario.

[${first()}] "Same goal."

${f.burn ? 'He has not looked at you properly yet. The bib story is still in the air, it will always be a little bit in the air.' : 'He puts the ball down in the exact spot where there used to be a hole.'} Somewhere behind the wall a window opens, and then another one. Word gets round fast here. It always did.`; }, o: [
        ['Take the ball off him', { fit: -2 }, 3, { mini: ['pens', () => ({ duel: 'Dario', title: 'You against Dario', how: 'Best of three. Swipe to shoot. Then you go in goal and tap the side he picks.', gk: 'k' })],
          w: { t: () => `The last one goes in off the wall itself and there is a noise from the windows like a small stadium.

"Visitors win," says his father, and blows the whistle far too hard, and has to be told to sit down.

Dario is on his back in the gravel with his arms out, laughing at the lights.

[Dario] "You went left," he says. "You went LEFT. Thirteen years. I dived right. I dived right because I thought, no, he will have grown."

He gets up with stones stuck to his elbows. For a second you are both looking at the same bit of ground.`, o: [
            ['"Come and play with me one day. Same shirt."', { mor: 3 }, 12, { end: 'street', rm: 'You asked him to play on your side', t: () => `He looks at you sideways to see if it is a joke. He has been looking at you sideways since you were nine.

[Dario] "We would be unbearable," he says.

[${first()}] "We would be so unbearable."

You buy the chips. You both buy the chips, it turns into a small fight about it. The three of you eat them out of the paper on the wall, with your legs hanging down, his father in the middle under his blankets like a king.

Kids start coming out. One, then six. They stand at the edge of the light with a ball and wait to see if you are finished.

[Dario] "All yours," Dario tells them. He nudges you. "Come on, visitor. I will drive you home. You live across the street."` }],
            ['"I needed you to be better than me. I still do."', { aura: 2 }, 6, { end: 'edge', rm: 'You told him the truth about why you run', t: () => `He does not make a joke. It is the second time in your life you have seen him not make a joke.

[Dario] "I read your scores before I read mine," says Dario. "Every week. Since you left. I have never told anybody that, and if you repeat it I will say you cried."

He holds out his hand. It is full of gravel. You shake it anyway.

[Dario] "See you out there," he says.

[${first()}] "Bring somebody to mark me."

His father blows the whistle for full time. The lights stay on. When you drive away you can still see them in the mirror for eleven minutes, and after that you can still sort of see them.` }]
          ] },
          l: { t: () => `The last one goes under you. You hear it hit the wall. You lie there with your face in the gravel and it smells exactly the same.

"Home win," says his father, with enormous satisfaction, and blows the whistle.

[Dario] "Do you want to know?" says Dario, standing over you, blocking out one of the six new lights. "You open your hips. You opened them when you were ten. I have been keeping that for thirteen years."

He pulls you up. You both have stones in your palms.`, o: [
            ['"Keep it. Come and use it on my side one day."', { mor: 3 }, 12, { end: 'street', rm: 'You lost, and asked him to join you', t: () => `[Dario] "What, and pass to you?" he says. But his ears go red. His ears always went red.

You buy the chips. Loser buys the chips. The three of you eat them on the wall with your legs hanging down, his father in the middle under two blankets, taking the big ones.

Kids start coming out. They stand at the edge of the light with a ball under one arm, waiting to see if you are finished.

[Dario] "All yours," Dario tells them, and jumps down. He looks at you. He looks about nine.

[Dario] "Come on, visitor," he says. "I will walk you home. It is only across the street."` }],
            ['"Next time you see me I will have fixed it."', { aura: 3 }, 5, { end: 'edge', rm: 'You promised him a harder match', t: () => `[Dario] "I am counting on it," he says, and he means it, you can hear that he means it. "Do you know how boring it is, being the best one on your own street?"

You buy the chips. He steals most of them.

On the way out his father catches your sleeve with a hand that weighs nothing.

"He reads your scores before his own," he says, quite loudly. "Every week. Do not tell him I told you."

[Dario] "I am RIGHT HERE," says Dario.

You can see the six lights in the mirror for eleven minutes. After that you can still sort of see them.` }]
          ] } }],
        ['"I did not come to play. I came to say it."', { mor: -2 }, 4, { t: () => `The windows go quiet. His father takes the whistle out of his mouth.

[Dario] "Say what?" says Dario. He is holding the ball against his chest with both arms, the way you hold something you might need.

You had it ready on the motorway. It was good on the motorway.`, o: [
          ['"I am sorry. For the parts that were me."', { mor: 3 }, 14, { end: 'street', rm: 'You said sorry first', t: () => `He looks at the ball. He turns it round until he finds the valve, like it might be written there.

[Dario] "I said you cried," he says. "On a podcast. I had a whole chair and everything."

[${first()}] "I saw. It was a big chair."

[Dario] "It was such a big chair."

His father blows the whistle, very softly, for something only he can see. Extra time, maybe.

[Dario] "I still want the best of three," says Dario, wiping his nose on his wrist. "This does not count as winning."

You play until somebody's grandmother shouts from a window that it is a school night. Nobody keeps the score. It is the only time in your lives that nobody has kept the score.` }],
          ['"You were better. Then you were not. That is all it ever was."', { aura: 5, mor: -4 }, -18, { end: 'wall', rm: 'You told him that was all it ever was', t: () => `It is true, probably. It lands on the gravel between you and stays there.

[Dario] "Right," says Dario.

He puts the ball down very carefully on the spot. He does not shoot it. He goes and folds his father's blankets, one, then two, and gives him an arm.

"Visitors," his father says as they pass. Only that. Not unkindly.

You stand there under six lights with a ball you did not bring. After a while the windows close, one at a time.

In the morning there is a crane outside your building. They are taking him down in strips. The smile goes last.` }]
        ] }]
      ] }
    ] },

  // ---------- 3 ----------
  page: { n: 'Page Fourteen', bg: 'papers', tag: 'A lot of money for your name. Thirty-one pages. Nobody mentions page fourteen.', c: () => ch('agent') && S.sm.length > 6 && S.fame > 14,
    gist: 'Marguerite Sol of Halcyon Rights wants to buy the player\'s name. Page fourteen of the contract takes it for life. Tomas Reyl, a former goalkeeper who washes cars, lost his name that way. The agent may or may not have known.',
    ends: {
      name: ['His own name', 'There is a school in the city with REYL over the door in letters a metre high.', { fans: 9, aura: 5, fame: 4 }, { men: 2 }],
      hush: ['Quiet money', 'It is a lot of money. You can hear it in the flat at night.', { aura: 4, mor: -9, fans: -2 }, { men: 1 }],
      clause: ['The small print', 'Your agent reads everything twice now. Out loud. To you.', { mor: 6, fame: 3, team: 2 }, { men: 1, pas: 1 }]
    }, eps: [
      { n: 'Lunch', bg: 'dinner', w: 'One o\'clock, a table with too many glasses', who: 'sol', g: 2, t: () => `The restaurant has no sign outside, which is how you know. ${cn('agent')} is already there and has already ordered, and is smiling a little too much.

[Marguerite] "I do not follow football," says Marguerite Sol, and gives you a dry, cool hand. "I follow names. Yours is going to be a very good one."

She puts a leather folder on the tablecloth, square to the edge. Thirty-one pages. A number on the first one with five zeros in it.

[Marguerite] "Shirts, games, boots, films. Your face, your number, how you sign. We look after all of it, for ever, so that you never have to think about it. You play football. We play everything else."

[${cn('agent')}] "It is a serious house," says ${cn('agent')}. "They do not take everybody."

[Marguerite] "People always read page one," she says pleasantly, unscrewing a pen. "So we make page one lovely."`, o: [
        ['Sign it', { cash: 250000, fame: 2, mor: 2 }, 6, { fl: { signed: 1 }, rm: 'You signed over the starters', why: 'A quarter of a million before the main course', t: () => `The pen is heavy and very smooth. Your signature looks good. She watches you do it, not the paper, you.

[Marguerite] "There," says Marguerite Sol, and blows on the ink, though it is not that kind of pen.

The money is in your account before the main course. You show ${pal()} the screen under the table at training next day and he has to sit down on a ball.

It is only on the way home that you think about it. How she said for ever in the same voice as she had said still or sparkling.` }],
        ['"Leave it with me. I read slowly."', { mgr: 1, aura: 2 }, -2, { fl: { read: 1 }, rm: 'You took the folder home', t: () => `[Marguerite] "How charming," she says, and she does not like it at all.

[${cn('agent')}] "They have a deadline," says ${cn('agent')}, into a napkin.

You read it on your sofa with a biscuit. Page one is lovely. Page two is lovely. By page nine you are reading each line three times with your finger under it, like when you were seven.

Page fourteen. Clause 14.6. The Name, in any spelling, in any language, in connection with any activity whatsoever, for the life of the Player and seventy years thereafter.

You read it out loud to the empty room. For the life of the Player. It sounds like something you say over a grave.` }],
        ['"Which page are you hoping I do not ask about?"', { aura: 5, fame: 1 }, 7, { fl: { read: 1, sharp: 1 }, rm: 'You asked the only question that mattered', t: () => `${cn('agent')} stops chewing.

Marguerite Sol puts the cap back on the pen. She looks at you for the first time as if you were in the room.

[Marguerite] "Fourteen," she says.

You turn to it. Clause 14.6. The Name, in any spelling, in any language, in connection with any activity whatsoever, for the life of the Player and seventy years thereafter.

[Marguerite] "In eleven years nobody has asked me that," says Marguerite Sol. She is almost smiling. "I do hope you will sign. It would be such a pity to have to be on the other side from you."

She pays for lunch. In cash, exactly, without looking at the bill.` }]
      ] },
      { n: 'The car wash', bg: 'street', w: 'Behind the training ground, the smell of soap', who: 'tomas', g: 3, t: () => `You only stop because a bird has made its feelings known on your windscreen. It is a small place, two hoses and a kettle. The sign over it says T.R. CAR WASH, and there is a pale patch in front of the T where longer letters used to be.

The man is about sixty, bald, white moustache, enormous hands. He does the glass in three strokes, corner to corner, without stepping off his line.

You know that movement. You have been trying to beat it your whole life.

[${first()}] "You were a goalkeeper."

[Tomas] "Two hundred and twelve matches," says the man. He wrings out the cloth. "And you had lunch with a lady who smells of violets. She leaves it on people. It took me a year to get it out of my coat."

He holds out a hand, changes his mind because it is wet, holds it out anyway.

[Tomas] "Tomas. I would give you the rest of it," he says, "but it is not mine."`, o: [
        ['"Whose is it?"', { mor: -1 }, 9, { fl: { told: 1 }, rm: 'You asked and then you listened', t: () => `He makes tea first. It takes a while. He is somebody who will not be hurried by a car.

[Tomas] "I signed on the bonnet of a taxi," says Tomas. "I was twenty-four. When I finished, I wanted to open a school. Little goalkeepers. The Reyl school. I had the letters made. Then a letter came the other way."

Halcyon owned Reyl. Not him. The word. They were selling it, on gloves, in a country he had never been to. If he put it above a door they would take the door.

[Tomas] "So I thought, what can a man do that does not need a name?" He nods at your car. It is the cleanest it has ever been. "Everybody has a dirty car."

He will not take the money. On your way out you see them, round the back, leaning against the wall under a sheet of plastic. Four metal letters, a metre high. R. E. Y. L.`, x: { fact: 'Tomas Reyl, an old goalkeeper, lost the right to his own surname to Halcyon' } }],
        ['"Sit in the car. Tell me from the start."', { fit: 1, mor: 1 }, 12, { fl: { told: 1, car: 1 }, rm: 'You gave him the good seat and an hour', t: () => `He does not want to get the leather wet. You tell him it is only leather. He sits like a man in a waiting room and then, little by little, like a man in a car.

[Tomas] "Heated," he says, with suspicion, and moves his back against it.

Twenty-four years old, the bonnet of a taxi, a lovely first page. Then the end of his career, a building he had found with good light, a school for small goalkeepers. He had the letters made for over the door. A metre high. Then a different letter came.

[Tomas] "It turns out Reyl is a brand of glove," says Tomas. "I am a man who happens to be spelled the same."

It rains on the roof. He looks at your hands on the wheel.

[Tomas] "Did you sign?"

${fl('page').signed ? 'You tell him. He closes his eyes for a second and pats the dashboard, gently, as if it were the car that had signed.' : 'You tell him no. He nods for a long time. "Good," he says. "Good. Good. Good."'}`, x: { fact: 'Tomas Reyl, an old goalkeeper, lost the right to his own surname to Halcyon' } }],
        ['Pay him double and go. It is not your problem', { cash: -60, mor: -3 }, -6, { fl: { told: 1, paid1: 1 }, rm: 'You paid him double instead of asking', t: () => `He looks at the note, and then he gives you change. Exact change, out of a tin, counted into your palm by a hand that could hold a football like an orange.

[Tomas] "It was a small wash," says Tomas.

You are at the lights when you see him in the mirror. He is up a ladder with a cloth, cleaning the pale patch on the sign where the letters used to be. It does not need cleaning. He does it corner to corner, in three strokes.

You look him up that night. Two hundred and twelve matches. There is a photo of him at full stretch, horizontal, one hand to a ball that was already in. Underneath, tiny: image rights Halcyon.` }]
      ] },
      { n: 'Did you know', bg: 'pent', w: 'Nearly midnight, your kitchen island', who: 'agent', g: 3, t: () => { const t = trOf(ch('agent') || { id: 'agent' }); arcS('page').f.clean = t >= 58 ? 1 : 0; return `You put page fourteen on the counter, on its own, under the good light. ${cn('agent')} looks at it, and then at the fridge, and then at the clock on the oven.

[${first()}] "Did you know?"

${t >= 58 ? `[${cn('agent')}] "I skimmed it," says ${cn('agent')}.

You wait.

[${cn('agent')}] "I skimmed it. Thirty-one pages, a lunch at one, and I had the football people at three. I saw the number and I thought, this is the number I have been promising for two years. I read the first eight pages and the last one." The voice goes somewhere small. "I have been sick about it since Thursday. I found it on Thursday. I did not know how to come up in your lift."` : `[${cn('agent')}] "Everybody gets eight per cent," says ${cn('agent')}.

You wait.

[${cn('agent')}] "It is standard. It is so standard it has a name. I was going to tell you once it had settled." A hand goes up, palm out, although you have not moved. "I have a mortgage. You have a left foot. We are not in the same business, you and me, we only look like it."`}

The fridge hums. It is a very expensive fridge and you can hear every penny of it.`; }, o: [
        ['"You are going to help me break it."', { aura: 4 }, 10, { fl: { ally: 1 }, rm: 'You gave a second chance and a job to do', t: () => `[${cn('agent')}] "You cannot break Halcyon," says ${cn('agent')}. "People have tried. People with buildings."

[${first()}] "Then read it. All of it. Every page. Out loud."

So that is what you do. You put coffee on. ${cn('agent')} takes off the jacket, then the watch, and starts at page one, in a voice like a man reading in church. You stop at every word neither of you understands. There are a lot of them. You write them on the back of a pizza box.

It is getting light when ${cn('agent')} stops in the middle of a sentence and goes back.

[${cn('agent')}] "Hang on," says ${cn('agent')}. "That is not a comma."` }],
        ['"I am not angry. I am just going to check everything now."', { mgr: 1, mor: -2 }, -4, { fl: { thin: 1 }, rm: 'You said you would check everything from now on', x: { role: 'Your agent, on thin ice' }, t: () => `It would have been easier if you had shouted. You can see it land.

[${cn('agent')}] "Right," says ${cn('agent')}. "That is fair. That is horrible and it is fair."

${cn('agent')} picks up the car keys and puts them down again.

[${cn('agent')}] "I got into this because of a kid called Moss. Fast, funny, knee like a paper bag. Nobody read his either. I swore I would be the one who read it."

The lift comes. You listen to it go all the way down. Then you sit at the island and read page fourteen again, and in the margin, in pencil, so faint you had missed it, somebody has already drawn a small question mark.` }],
        ['Say nothing, and slide the phone over. "Ring her."', { aura: 5, fame: 1 }, 2, { fl: { ally: 1, war: 1 }, rm: 'You made the call happen that same night', t: () => `It is midnight. Marguerite Sol answers on the second ring, fully awake, like something in deep water.

[Marguerite] "I wondered when," she says.

${cn('agent')} opens and closes a mouth that has talked for a living for twenty years.

[${first()}] "Tomas Reyl," you say, leaning in. "Who else?"

The pause is very short. You would miss it if you were not somebody who makes a living out of very short pauses.

[Marguerite] "Forty-one people," says Marguerite Sol. "Since you ask. Two of them are in your dressing room. Shall we meet? I will bring you something nice."

The line goes. ${cn('agent')} is staring at you as if you had just scored from the halfway line.` }]
      ] },
      { n: 'Something nice', bg: 'dinner', w: 'A hotel bar, the last table', who: 'sol', g: 3, t: () => `Violets. You smell them before you see her.

She has brought two pieces of paper this time. She lays them side by side and lines up the corners with one fingernail.

[Marguerite] "On the left," says Marguerite Sol, "is ${fl('page').signed ? 'your contract. I tear it up, here, in front of you. You keep the money, and I add this.' : 'an apology for a rather long lunch.'} Three hundred thousand. In return you have never heard of page fourteen, and you have never had your car washed."

She lets you look at the number.

[Marguerite] "On the right is a letter from our lawyers. There are nineteen of them. They are very thorough and they do not have hobbies. It would cost you two years, and you would lose, and at the end of it an old man with a bucket would still not have a sign."

The pianist finishes something and nobody claps. She slides the pen across. The same one.

[Marguerite] "Be quick," she says kindly. "I have a flight."`, tm: [16, 1], o: [
        ['Take the money', { cash: 300000, aura: 1, mor: -5 }, 8, { fl: { took: 1 }, rm: 'You took the money at the last table', why: 'Rich, and very aware of it', t: () => `It goes through while the pen is still in your hand. She does tear something up. She does it beautifully, in quarters, and leaves it in the ashtray.

[Marguerite] "I was a gymnast, you know," says Marguerite Sol, putting on her gloves. "At sixteen I was on a cereal box. I signed on the bonnet of a car." She looks at you with something that might be pity and might be a mirror. "Somebody has to be on this side of the table. It is warmer."

You have your car washed somewhere else after that. It takes you twenty minutes to get there. You tell yourself it is the traffic.` }],
        ['"Keep both. I will see you in the newspapers."', { aura: 7, fame: 2, mor: 3 }, -10, { fl: { fight: 1 }, rm: 'You turned down three hundred thousand to her face', why: 'It felt enormous. It also felt expensive', t: () => `She does not move for a moment. Then she takes the two pieces of paper and squares them against each other and puts them away, and for the first time something about her is not perfectly lined up.

[Marguerite] "He told you about the letters, I suppose," she says. "The metal ones. He sent me a photograph of them once. I did not enjoy it."

[${first()}] "Then give them back."

[Marguerite] "Darling," says Marguerite Sol, and she sounds tired, actually tired. "If I give back one, I have to give back forty-one."

She leaves the pen on the table. You only notice when she is in the taxi. It is a very good pen. You keep it.` }],
        ['"Your lawyers missed a comma. Page twenty-two."', { aura: 8, mor: 5 }, 3, { fl: { comma: 1, fight: 1 }, rm: 'You found the one mistake in thirty-one pages', why: 'A night with a pizza box paid off', t: () => `You say it the way ${cn('agent')} practised it with you in the car, eleven times, not too fast.

Marguerite Sol opens her own folder. She finds page twenty-two. She reads it. She reads it again with the fingernail.

It says the rights return to the Player if the Company fails to give notice, each year, in writing. It was meant to say something else. There is a comma where there should have been a word.

[Marguerite] "Each year," she says softly.

[${first()}] "Did you? Give notice? To all forty-one?"

The pianist starts something slow. She takes off one glove and puts it back on.

[Marguerite] "Who read this to you?" says Marguerite Sol.

You think about your kitchen at five in the morning.

[${first()}] "Somebody who skimmed it the first time."` }, () => !fl('page').ally && 'You needed help to find this']
      ] },
      { n: 'Page fourteen', bg: 'press', w: 'The press room, every chair taken', who: 'tomas', g: 3, t: () => { const f = fl('page'); return `${f.took ? `You could not leave it alone. You tried. You had the car washed on the other side of the city for weeks, and then one Tuesday you drove in between the two hoses and turned off the engine and told him what you had done. He listened to all of it. Then he said: "So. Now you know how heavy it is." And he finished the windscreen.

` : ''}Tomas has borrowed a suit. It was made for somebody with smaller hands. He is sitting next to you behind the microphones with a glass of water he has not touched, looking at the red light like it is about to take a run-up.

[Tomas] "There are a lot of them," he says out of the corner of his mouth.

[${first()}] "Pick one. Look only at him."

[Tomas] "That is what I used to tell defenders."

In front of you is a single sheet of paper. In the back row, very straight, in grey, there is a woman nobody seems to have invited. You can smell violets from here.

The press officer holds up one finger. The room goes quiet, back row last.`; }, o: [
        ['Push the page to Tomas. "You read it. It is your name."', { fans: 4, aura: 2 }, 16, { end: 'name', rm: 'You gave him the microphone', t: () => `He takes out glasses you did not know he had. He reads badly, with his finger under the line. For the life of the Player. And seventy years thereafter. He stops at the end like a man at the edge of a diving board.

[Tomas] "I had some letters made once," says Tomas Reyl, into forty microphones. "For over a door."

Nobody types. You have never been in a press room where nobody types.

It is on every front page. By the weekend eleven others have stood up, two of them from your own dressing room. By the end of the month there are thirty-nine. In the back row a woman in grey had got up before the end, and on her chair there was a folder, and in the folder there were forty-one letters, signed.

Nobody ever found out why. You think about a cereal box.

You hold the ladder. He puts them up himself, corner to corner. R, E, Y, L. It takes him three strokes to clean each one.`, x: { news: ['The name on the door', () => `${S.p.n} gave the microphone to a man who washes cars. By Friday a rights company had handed back forty-one names.`] } }],
        ['Read it out yourself, then put your agent on stage', { fame: 3, mor: 2 }, 8, { end: 'clause', rm: 'You shared the stage with the one who had let you down', t: () => `You read page fourteen. It takes nineteen seconds. Then you say: "My agent will explain the comma."

There is a horrible pause. ${cn('agent')} comes up from the side in the good jacket, holding the pizza box. It still has the words on the back.

[${cn('agent')}] "I skimmed this contract," says ${cn('agent')}, to the entire football world. "That is my job, not skimming, and I skimmed it. So then I read it. Out loud. It took nine hours. And on page twenty-two there is a comma."

It is the best four minutes of television anybody has seen in weeks. Halcyon's nineteen lawyers find hobbies.

Tomas gets his letters back in a padded envelope, which makes him laugh for a full minute. The pizza box is framed. It hangs in ${cn('agent')}'s office where other people have shirts.` }, () => (!fl('page').ally || !fl('page').comma) && 'Your agent had to earn this first'],
        ['Fold the page. "No statement. Thank you for coming."', { aura: 1, mor: -4 }, -22, { end: 'hush', rm: 'You folded the page with him sitting next to you', t: () => `There is a second where it could still go the other way. You feel it go past.

Chairs scrape. Somebody laughs, confused. Tomas is still looking at the red light, waiting for the kick.

[Tomas] "Ah," he says, when it goes off.

He takes off the jacket and folds it over the back of the chair, because it is not his. He shakes your hand. He means it, and that is the worst part.

There is a transfer that night. It has a lot of zeros in it. The reference field says: with thanks.

You drive past, once, in spring. The place is shut. The four letters are still round the back under the plastic. Somebody has turned them to face the wall.` , x: { roll: 0 } }]
      ] }
    ] }
};

const L = () => nm1('love'), Pr = () => PRN('love');
Object.assign(ARCS, {
  // ---------- 4 ----------
  two: { n: 'Two Cities', bg: 'airport', tag: 'The person you love has been offered the thing they always wanted. It is not here.', c: () => ch('love') && trOf(ch('love')) > 52 && S.sm.length > 4,
    gist: 'The player\'s partner has been offered a dream job for two years in another city. They try to make two cities work.',
    ends: {
      keys: ['Two keys', 'Two toothbrushes in two cities, and a wall calendar with more ink than paper.', { mor: 11, team: 2 }, { men: 2 }],
      ring: ['The question', 'You asked. You will be telling people about the answer for the rest of your life.', { mor: 14, fans: 3 }, { men: 2 }],
      kind: ['Kindly', 'You still know what the other one takes in their coffee. That is allowed.', { mor: -5, aura: 3 }, { men: 2 }]
    }, eps: [
      { n: 'The letter under the magnet', bg: 'kitchen', w: 'A Tuesday, nearly dinner', who: 'love', g: 2, t: () => `There is a letter on the fridge, under the magnet shaped like a prawn. It was not there this morning.

${L()} is cooking. ${Pr().S} is cooking very carefully, which is how you know. ${Pr().S} has cut the same onion about four times.

[${L()}] "You can read it," says ${L()}, without turning round. "I would rather you read it than ask me."

You read it standing up. It is one page. It is the job. Not a job. The one ${Pr().s} told you about on the second night, with ${Pr().p} feet on the dashboard, the way other people talk about being an astronaut. Two years. A start date with a circle round it.

And a city at the top of the paper, and it is ${farC()}.

The pan spits. Neither of you turns it down.

[${L()}] "I have not said yes," says ${L()}. "I want you to know that I have not said yes."`, o: [
        ['"Say yes."', { mor: -3 }, 12, { fl: { yes: 1 }, rm: 'You said yes before you said anything else', why: 'It was the right thing and it hurt', t: () => `The knife stops.

[${L()}] "You did not even think about it."

[${first()}] "I thought about it for the whole page."

${Pr().S} turns round then, with onion on ${Pr().p} hands and ${Pr().p} eyes running, and says it is the onion, and you say you know, and ${Pr().s} says it really is the onion.

You eat at the counter, side by side. Neither of you can remember afterwards what it was. ${L()} reads the letter out loud, twice, in the voice of a news presenter, and on the second time ${Pr().p} voice goes on the word pleased.

[${L()}] "We are going to need a better calendar," says ${L()}.` }],
        ['"What do you want to do?"', { mor: -1 }, 6, { fl: { ask: 1 }, rm: 'You asked, and then you kept quiet', t: () => `It is a good question. It is what everybody tells you to ask. ${L()} looks at you as if you had handed ${Pr().o} something heavy and very politely let go.

[${L()}] "I want it," ${Pr().s} says. "I want it so much I feel sick. And I want to be the person who is here on a Tuesday. And I cannot find the place where those two go together."

The timer goes. You turn off the gas, because somebody has to.

[${L()}] "I was hoping you would be selfish," says ${L()}, quite quietly. "Then I could have been angry, and that would have been easier."

You put your arms round ${Pr().o} from behind. ${Pr().S} smells of onion and clean shirts. On the fridge the prawn holds the letter up with both claws.` }],
        ['"I need you here. I am not going to pretend."', { mor: 1 }, -8, { fl: { stay: 1 }, rm: 'You asked for it to be you', t: () => `It is honest. You are proud of it for one full second.

[${L()}] "Okay," says ${L()}.

${Pr().S} scrapes the onions into the pan. All of them. It is far too many onions.

[${L()}] "When you went to that trial in the rain," ${Pr().s} says to the wall, "did anybody say that to you? I need you here?"

You think about it. You think about your mother at a bus stop, holding up a bag of sandwiches, smiling so hard that it must have hurt.

[${first()}] "No," you say.

[${L()}] "No," says ${L()}.

${Pr().S} takes the job. Of course ${Pr().s} takes it. ${Pr().S} tells you on Thursday, by the front door, with ${Pr().p} coat already on.` }]
      ] },
      { n: 'Boxes', bg: 'pent', w: 'Two in the morning, the last night', who: 'love', g: 3, t: () => `Eleven boxes. ${L()} has written on them in green pen. BOOKS. MORE BOOKS. WHY DO I OWN THIS. The last one says THINGS I STOLE FROM YOU, and there are at least four of your jumpers in it.

The taxi is at five. There did not seem to be any point in going to bed, so you are on the floor, backs against the sofa, sharing a spoon and a tub of something that used to be ice cream.

[${L()}] "Rules," says ${L()}. "We need rules. My cousin did two cities. They lasted until March."

[${first()}] "What happened in March?"

[${L()}] "Nothing. That was the problem. Nothing happened, and nobody rang to say so."

A lift goes by behind the wall. You listen to it not stop.

${Pr().S} holds the green pen out to you, and the lid of the last box, blank side up.`, o: [
        ['Write: EVERY NIGHT, EVEN IF IT IS BORING', { mor: 3 }, 9, { fl: { rule: 'night' }, rm: 'You promised to ring every night, even the boring ones', x: { fact: () => `You promised ${L()} to ring every single night, even if it is boring` }, t: () => `[${L()}] "Especially if it is boring," says ${L()}, and adds a box around it, and then a star.

You both sign it. ${Pr().S} makes you do it properly, with a date, and says it is the only autograph of yours that has ever been worth anything.

At five the taxi is there with its lights on. You carry nine boxes and drop one. WHY DO I OWN THIS goes all the way down the stairs and turns out to be a lamp.

${Pr().S} laughs so much that ${Pr().s} has to sit on the kerb. Then ${Pr().s} is in the car, and the window comes down, and a hand comes out of it and stays out until the corner.

You take the lid upstairs and put it on the fridge. The prawn holds it.` }],
        ['Write: WHEN IT IS BAD, WE GET ON A PLANE', { mor: 2, aura: 1 }, 8, { fl: { rule: 'plane' }, rm: 'You promised to get on a plane when it goes bad', x: { fact: () => `You promised ${L()}: when it is bad, you get on a plane` }, t: () => `${L()} reads it with ${Pr().p} chin on ${Pr().p} knees.

[${L()}] "Not when it is over. When it is bad."

[${first()}] "When it is bad."

[${L()}] "That is a lot of planes," ${Pr().s} says. But ${Pr().s} cuts the lid in half with the bread knife, carefully, right through the word BAD, and gives you your half.

The taxi is early. Taxis are never early. You carry the boxes down in your socks because there is no time for shoes, and stand on the wet pavement, and ${L()} takes your face in both hands and looks at it for a while, like somebody checking they have packed everything.

You stand there until your feet hurt. Then you go up. Your half of the lid says WHEN IT IS B, and it stays on the fridge like that.` }],
        ['Give the pen back. "No rules. We just do not become March."', { aura: 3 }, 3, { fl: { rule: 'none' }, rm: 'You said you would not need rules', t: () => `[${L()}] "That is either the most romantic thing you have ever said," says ${L()}, "or the laziest."

[${first()}] "Can it be both?"

${Pr().S} hits you with the spoon.

You talk until the windows go grey. About nothing. About the prawn, and where it came from, and neither of you knows. When the taxi rings from downstairs you both look at the phone as if it had said something rude.

After ${Pr().s} has gone you find the green pen on the kitchen floor, without its lid. It has already started to dry out.

You put it in the drawer with the batteries. You will remember later that you noticed that.` }]
      ] },
      { n: 'Nineteen missed minutes', bg: 'party', w: 'After the match, somebody\'s birthday, far too loud', who: 'love', g: 4, t: () => `It is ${pal()}'s party, or his cousin's. There is a cake shaped like a boot. You have been here since ten and somebody has just put a hat on you.

You take your phone out to film the cake.

Four missed calls. ${L()}. 22:41, 22:46, 22:52, 23:00.

You had known, this morning. You had known it while you brushed your teeth. Tonight was ${Pr().p} first big evening, the one ${Pr().s} had been preparing for since the boxes, a room full of people in good shoes, and ${Pr().s} had said: can you ring me at quarter to eleven, because I am going to want to run away.

It is nineteen minutes past eleven.

There is one message. It has been read by nobody.

[${L()}] "its fine. went on without the pep talk. dont ring now im with people x"

The x looks like it was added later. Behind you they start to sing.`, tm: [17, 2], o: [
        ['Ring anyway. From the street. In the hat', { mor: 1 }, 8, { fl: { rang: 1 }, rm: 'You rang anyway, in a hat, from the street', t: () => `It rings for ever. It is raining a bit. You are standing between two bins with a gold paper crown on, and a taxi driver is trying not to look.

[${L()}] "I said do not ring," says ${L()}. There are glasses behind ${Pr().o}, and people being clever.

[${first()}] "I know. I forgot. I do not have a reason. I was looking at a cake."

Nothing. Glasses.

[${L()}] "What kind of cake?"

[${first()}] "A boot."

A breath comes down the line, and it is not a laugh, but it knows where laughs are kept.

[${L()}] "I was good tonight," says ${L()}. "I was really good. And I kept looking at the door like an idiot."

You stay on the phone until the rain gets into the crown. It goes soft and comes down over one ear.` }],
        ['Book the first flight. It leaves at six', { fit: -8, mgr: -4, mor: 3 }, 16, { fl: { flew: 1 }, rm: 'You got on the first plane with no luggage', why: 'You trained on two hours of sleep and did not care', t: () => `You do not even go home. You sleep on a row of seats with your coat over your head, and a cleaner wakes you by hoovering very close to your shoes.

It is snowing a little in ${farC()}. You only have the address on a box label. When the door opens ${L()} is in a dressing gown with one eye of last night's make-up still on, or a crease from the pillow, or both, and does not say anything at all for quite a long time.

[${L()}] "You have a hat on," says ${L()}.

You have a hat on. You have crossed Europe in it.

You get two hours and eleven minutes. You eat toast. You hear the whole evening from the beginning, with voices. Then you fly back and train with your eyes shut, and ${S.mgr.n} asks you if you slept, and you say yes, and he writes something down.` }],
        ['Text back a heart and stay at the party', { mor: -3 }, -14, { fl: { heart: 1 }, rm: 'You sent a heart', why: 'It took you one second to send', t: () => `You send the red one. It goes with a small swoosh. Two grey ticks.

They cut the cake. You get the heel.

At two in the morning you check. The ticks are blue. There is no answer, and there is no reason there would be, because it was not a question.

[${pal()}] "You okay?" says ${pal()}, with icing on his collar.

[${first()}] "Yeah," you say.

That night nobody rings to say that nothing happened. You lie there in the dark and you count on your fingers which month it is.` }]
      ] },
      { n: 'The other toothbrush', bg: 'airport', w: () => `${farC()}, a Sunday off`, who: 'love', g: 4, t: () => { const f = fl('two'); return `${f.heart ? 'It took you weeks to ask if you could come. It took a whole day for the answer: "ok".' : 'You have been counting the days on a calendar with a green pen.'} Now you are here, and the arrivals hall smells of cinnamon, and there is ${L()}, waving with a whole arm.

${Pr().S} is different. It is nothing you could point at. ${Pr().S} knows which tram. ${Pr().S} says good morning to the man in the kiosk and he says something back, and ${Pr().s} laughs, and you do not know what it was.

The flat is small and full of light. There is a second toothbrush in the glass.

You look at it for longer than you mean to.

[${L()}] "That is Ines," says ${L()} from the doorway, folding ${Pr().p} arms. "From work. Her boiler broke. She slept on the sofa for three nights and she snores like a boat."

The tap drips.

[${L()}] "You could just have asked."`; }, o: [
        ['"I am asking now. I got scared. That is all it was."', { mor: 3 }, 12, { fl: { open: 1 }, rm: 'You said you were scared instead of angry', t: () => `You expected it to feel like losing. It feels like putting a bag down.

${L()} comes in and sits on the edge of the bath. After a moment ${Pr().s} moves up so there is room.

[${L()}] "I bought it for you," says ${L()}.

[${first()}] "What?"

[${L()}] "The green one. I bought it for you in the first week. I put it in the glass so that it would look like you lived here. Then Ines' boiler broke, and I did not have a spare, and I was furious about it. I gave your toothbrush to a woman who snores like a boat."

You look at the toothbrush. It is, now that you look, exactly the kind you like.

You spend the whole of Sunday in the flat. You see nothing of ${farC()}. It is supposed to be beautiful.` }],
        ['"You say good morning to people I will never meet."', { mor: -2 }, 4, { fl: { true1: 1 }, rm: 'You said the true thing, not the easy one', t: () => `${Pr().S} does not get angry. It would be easier if ${Pr().s} got angry.

[${L()}] "Yes," says ${L()}. "And you know a man who irons your socks. And sixty thousand people know what you had for breakfast. I have been the one waving at the arrivals for two years, you know. You have just never been on this side of it."

It has never once crossed your mind. You stand there in your coat with your bag still on your shoulder.

[${L()}] "It is horrible, isn't it?" ${Pr().s} says, not unkindly.

[${first()}] "It is really horrible."

${Pr().S} takes the bag off you. You go for a walk along the water. ${Pr().S} introduces you to the man in the kiosk, who has no idea who you are, and sells you a map.` }],
        ['Say it is fine. Be quiet at dinner', { mor: -5 }, -12, { fl: { sulk: 1 }, rm: 'You said it was fine, and it was not', t: () => `You are very polite. You are polite through the soup. You ask questions about the trams.

[${L()}] "Stop it," says ${L()}, halfway through the fish.

[${first()}] "Stop what?"

[${L()}] "You are doing an interview. You are giving me one game at a time."

A waiter arrives, looks at both of you, and goes away again with the bread.

In the morning you have an early flight, and ${Pr().s} has an early meeting, and you kiss in the doorway like two people who are late. On the plane you find it in your coat pocket. A toothbrush. New, green, still in its packet, with a label in green pen: YOURS, IDIOT.` }]
      ] },
      { n: 'The last tram', bg: 'city', w: () => `${CT()}, a warm night`, who: 'love', g: 4, t: () => { const f = fl('two'), v = trOf(ch('love') || { id: 'love' }); return `${f.rule === 'night' ? 'The lid is still on the fridge. EVERY NIGHT, EVEN IF IT IS BORING. You kept it, mostly. Some of the boring ones were the best ones.' : f.rule === 'plane' ? 'You have a drawer full of boarding passes. Both halves of the lid are on your fridge now, side by side, and they do not quite fit.' : 'You never did write any rules. The green pen is in the drawer with the batteries, completely dry.'}

${L()} is here for three days. You have walked the whole evening without deciding where, and you have ended up at ${WK()}, because you always do.

[${L()}] "They have asked me to stay on," says ${L()}. "After the two years. They want me to run it."

Music from somewhere. A dog with a stick too big for the gate.

[${L()}] "I am not asking you what I should do. I am never asking you that again, the onions were terrible." ${Pr().S} takes a breath. "I am asking you what we are."

${v > 78 ? `${Pr().S} is looking at you the way ${Pr().s} looked at the letter, before ${Pr().s} had read it.` : v > 50 ? `${Pr().S} looks tired, and very beautiful, and like somebody who would be all right.` : `${Pr().S} is already holding ${Pr().p} own hand, inside ${Pr().p} sleeve.`}`; }, o: [
        ['"Two cities. Two keys. For as long as it takes."', { mor: 4 }, 10, { end: 'keys', rm: 'You chose the difficult version of it', x: { role: 'Your partner, two cities' }, t: () => `You had been carrying it around for a month. It is only a key. You had it cut by a man who asked if you wanted it on a football keyring, and you said no, and then you went back and said yes.

${L()} turns it over. Then ${Pr().s} puts a hand in ${Pr().p} own pocket, and starts to laugh, and cannot stop, and holds out the other one.

It is on a ribbon. There is a label on it, in green. TRAM 11. THIRD FLOOR. DO NOT BE SCARED OF TOOTHBRUSHES.

[${L()}] "We are going to be so tired," says ${L()} into your shoulder.

[${first()}] "We are going to be exhausted."

You miss the last tram. You walk home. It takes two hours and you go the long way.` }],
        ['Get down on one knee, next to the dog', { mor: 5, aura: 2 }, 16, { end: 'ring', rm: 'You asked in front of a dog', x: { role: 'Engaged to you', fact: () => `You asked ${L()} to marry you and the answer was yes`, msg: ['mom', 'I KNEW IT. I have told nobody. I have told your aunt. I have told the bakery.'] }, t: () => `You have not planned it. You have a ring, you have had one since ${farC()}, it has been in your washbag in a sock. The sock is at home. You are on one knee on the gravel with nothing in your hand.

[${first()}] "I have a ring," you say. "It is in a sock."

The dog puts the stick down in front of ${L()}. It is a very good stick.

[${L()}] "Is he with you?" says ${L()}. ${Pr().P} voice is all over the place.

[${first()}] "I have never seen him before in my life."

${Pr().S} is crying and laughing, and picks up the stick, and says yes. Says it to you, then to the dog, then to an old couple on a bench, who were not going to ask.

Two cities. One prawn. ${Pr().S} wears the sock on ${Pr().p} hand the whole way home.` }, () => trOf(ch('love') || { id: 'love' }) < 80 && `Trust with ${L()} has to be 80`],
        ['"I think we are the best thing that is already over."', { mor: -4 }, -4, { end: 'kind', rm: 'You were the one who said it, and you said it gently', x: { role: 'Someone you loved. Still rings.', msg: ['mom', 'Come home on Sunday. I will make too much and we will not talk about it.'] }, t: () => `It is out before you know that you are going to say it. ${L()} does not move. A tram goes by, all lit up, with nobody in it.

[${L()}] "I have been trying to say that since Easter," says ${L()}.

You sit down on the wall. ${Pr().S} sits down next to you. You talk for hours, and it is the best talk you have had for a year. You laugh about the lamp on the stairs. You both cry a bit, taking turns, like people sharing an umbrella.

At the end ${Pr().s} gives you back a jumper. Only one.

[${L()}] "I am keeping the other three," says ${L()}. "I earned those."

You keep the prawn. It has nothing to hold up any more. You cannot throw it away, so it just hangs there on the empty fridge, both claws open.` }]
      ] }
    ] },

  // ---------- 5 ----------
  knee: { n: 'The Right Knee', bg: 'physio', tag: 'Something in there has started to click. Only one other person has noticed.', c: () => S.sm.filter(m => m.mi).length > 5 && !S.p.inj,
    gist: 'The player has a hidden cartilage problem in the right knee. Physio Anton Vale noticed first. Playing on is risky.',
    ends: {
      honest: ['Honest legs', 'You lost some weeks. You got back years.', { mgr: 8, mor: 6, fit: 8 }, { phy: 2, men: 1 }],
      tape: ['Held with tape', 'It clicks on every stair. You have stopped hearing it, which is not the same as it stopping.', { aura: 9, fans: 5, fit: -10 }, { men: 2, pac: -1 }],
      long: ['The long corridor', 'You know the name of every nurse on the third floor. You walked out on your own.', { mor: 4, team: 5 }, { men: 3, phy: 1 }]
    }, eps: [
      { n: 'The stairs', bg: 'physio', w: 'Treatment room, eight in the morning', who: 'anton', g: 2, t: () => `You take the stairs one at a time. You have done it for nine days. You hold your phone while you do it so that it looks like you are reading.

The treatment room smells of eucalyptus and burnt coffee. Anton Vale is sharpening a pencil over the bin.

[Anton] "Morning," says Anton. He does not look up. "Which one?"

[${first()}] "Which one what?"

[Anton] "Which knee."

He blows on the point of the pencil.

[Anton] "You used to come down those stairs like a dropped tray. Everybody on this floor hated it. It has been quiet since last Monday." Now he looks at you. "So. I can be a man who sharpens pencils, or I can be a physio. You choose. But choose before the others get in."

There is a click when you straighten it. There, on the inside, small and clean, like somebody closing a pen. You both hear it.`, o: [
        ['"The right one. It started nine days ago."', { mgr: 2, mor: -2 }, 12, { fl: { told: 1 }, rm: 'You told him the truth at the first time of asking', t: () => `He writes it down. Only that: R, 9. He pats the bench.

His hands are warm and they do not hurry. He bends the knee and turns it and listens to it with his head on one side, like a man buying a radio.

[Anton] "Good news, it is not a ligament," says Anton. "Bad news, I do not like the pen noise. You are having a picture taken. Today. I will tell the boss you have a dentist."

[${first()}] "You would lie to the boss?"

[Anton] "I will tell him the truth on Friday, with a picture in my hand. Men are much calmer when there is a picture."

He throws you a biscuit from a tin marked STERILE. On your way down you take the stairs normally, once, out of pride. You regret it on every step.` }],
        ['"I slept badly. It is nothing."', { aura: 1, fit: -3 }, -7, { fl: { hide: 1 }, rm: 'You lied to a man who had already heard it click', t: () => `[Anton] "Right," says Anton. He writes something down. It is longer than nothing.

You train. You are good, even. The thing about it is that it does not hurt when you run, it hurts when you stop, and nobody ever watches you stop.

In the evening you sit on the edge of the bath with a bag of frozen peas and look at the knee as if it might explain itself. It is a perfectly normal knee. You straighten it.

Click.

There is a message when you get into bed. A number from the club.

[Anton] "Peas are fine. Twenty minutes, not forty. You do not have to answer this."` }],
        ['"If I tell you, does it stay in this room?"', { mor: -1 }, 5, { fl: { told: 1, secret: 1 }, rm: 'You asked him to keep a secret that could cost him his job', t: () => `He puts the pencil down. He puts it down parallel to the edge of the table.

[Anton] "Until Friday," says Anton. "On Friday I am a member of staff again."

So you tell him, and he examines it with the blinds shut, and the radio on so that nobody will hear the click. It feels like doing something illegal. It feels a bit like being nine, and showing somebody a tooth.

[Anton] "I had one like this at twenty-six," he says, turning your foot. "I told nobody. I was very brave." He bends his own left leg, slowly. It stops about halfway. "You see how brave I was."

There is a scan booked under the name of a groundsman. You never find out if the groundsman knew.` }]
      ] },
      { n: 'The picture', bg: 'papers', w: 'Friday, a room with the lights off', who: 'anton', g: 2, t: () => { const f = fl('knee'); return `${f.hide ? 'It locked on Wednesday, in the car park, with your hand on the door. You stood there on one leg for four minutes pretending to look for your keys. When you looked up, Anton was standing at the window. He held up a pencil. So here you are.' : 'The picture is up on the light box. Your own knee, in black and grey, looks like the surface of a planet.'}

[Anton] "That is you," says Anton, and circles something with the wrong end of the pencil. It is tiny. It is about as big as a grain of rice. "A bit of cartilage. It has come loose and it goes where it likes. Some days it is on holiday. Some days it is in the door."

[${first()}] "What do we do?"

[Anton] "One, we go in and take it out. Tiny thing, two holes. You miss ${opN()} and a couple more. Two, a needle on match days. You will feel like a god for ninety minutes, and it will go on sanding away in there, and you will not know it, because of the needle. Three, we rest it and hope. I do not like hope. I have never seen it on a scan."

He lets you look for as long as you want. Down the corridor they are laughing about something. It sounds like ${pal()}.`; }, o: [
        ['"Take it out. Tell the coach."', { mgr: 5, mor: -4 }, 12, { fl: { op: 1, hide: 0 }, inj: 3, rm: 'You gave up three matches to do it properly', why: 'Out for three matches, on purpose', t: () => `${S.mgr.n} listens to all of it with folded arms, looks at the picture for a long time, and says: "Three weeks now is better than a season in April. Go."

You had an argument ready. You do not know where to put it.

You count backwards from ten and get to seven. When you wake up there is a small glass jar on the bedside table with something in it like a grain of rice.

[Anton] "Souvenir," says Anton, who is in the chair with a crossword. "Do not lose it. The last fellow swallowed his."

You have two tiny holes and a bandage with a face drawn on it. ${pal()} did the face. It looks like you, and it looks quite worried.` }],
        ['"Give me the needle."', { aura: 3, mor: 2 }, -6, { fl: { needle: 1, hide: 1 }, rm: 'You asked for the needle', why: 'Nothing hurts. That is what worries him', t: () => `[Anton] "I will do it," says Anton. "Because if I do not, you will find somebody who will, and he will not wash his hands."

It is cold, and then warm, and then it is not there. You stand up. You jump. You come down the stairs like a dropped tray.

[Anton] "Hey," he says from the top. "That feeling. Do you know what that is? That is not a good knee. That is a smoke alarm with the battery taken out."

You laugh. You feel wonderful. On the pitch you turn on a coin, and turn back, and ${pal()} ends up sitting on the grass with his hands out.

In his little book, in pencil, Anton Vale writes the date and the dose and one word. You see it when he goes to answer the phone. It says: mine. As in, my fault.` }],
        ['"Rest it. Two weeks. I will take hope."', { mor: -1, fit: 4 }, 2, { fl: { rest: 1 }, inj: 2, rm: 'You picked hope over the needle and the knife', why: 'Out for two matches. It might be enough', t: () => `He shrugs with his whole face. But he plans it like a bank robbery. Pool on Monday. Bike on Wednesday. A list of stairs you are allowed to use.

It is the pool you remember afterwards. Seven in the morning, nobody else, steam on the water. You walk up and down in it up to your chest like an old man who has lost a ring.

[Anton] "How does it feel?" says Anton from the side, in his coat.

[${first()}] "Quiet."

[Anton] "Hm," he says.

He writes that down as well. After two weeks there is no click. You both listen for it. You both look away at the same time, like two people who have decided not to mention a noise in the engine.` }]
      ] },
      { n: 'The tunnel', bg: 'tunnel', w: 'Four minutes before kick-off', who: 'anton', g: 4, t: () => { const f = fl('knee'); return `${f.op ? 'It is your first proper start since the jar. The scars are two pink full stops. The knee is strong, everybody says so, there is a graph.' : f.needle ? 'It is the sixth needle. Or the seventh. You have started to need it a little earlier each time.' : 'It came back on Tuesday. Small, clean, on the inside. You told nobody, and then you told Anton, because he was already looking at you.'}

You are standing in the line behind ${pal()}. You can hear them out there. The boy holding your hand is staring at your face with his mouth open.

And you bend down to say something to him, and you straighten up, and there it is.

Click.

Anton is by the wall with his bag. He has heard it. Over that crowd, in that tunnel, he has heard it. He does not come over. He looks at you, and very slowly he raises his eyebrows, and he leaves them up.

The referee looks at his watch. ${S.mgr.n} is two metres away with his back to you.

There is one substitute warming his hands under his arms, who has not started for two months.`; }, tm: [13, 1], o: [
        ['Tap the coach on the shoulder. "Not today."', { mgr: 6, mor: -5, fans: -1 }, 14, { fl: { stop: 1, hide: 0 }, rm: 'You stopped yourself in the tunnel with four minutes to go', why: 'The hardest two words you have said all season', t: () => `He turns round. You see him start to be angry, and you see him look at Anton, and you see it go.

[Coach] "Sure?"

[${first()}] "Sure."

It takes nine seconds. The boy looks up at you, then at the other man who is suddenly taking his hand, and he looks as if somebody has swapped his ice cream.

You sit on the bench in a big coat. ${out1()} runs himself empty. He makes one tackle that you would not have made, and one pass that you would.

Afterwards he comes and finds you. He does not say thank you. He says: "My hands are still shaking, you know." And he laughs, and shows you, and he hugs you, all sweat and grass.

[Anton] "That," says Anton Vale later, wrapping ice, "I have waited eleven years to see somebody do."` }],
        ['Wink at Anton. Walk out', { aura: 5, fans: 2, fit: -9 }, -9, { fl: { risk: 1, hide: 1 }, rm: 'You winked and walked out', why: 'You got away with it. This time', t: () => `The light hits you, and the noise, and for eleven minutes there is no such thing as a knee.

Then there is. It is not pain, exactly. It is like walking downstairs in the dark and finding there is one step fewer than you thought.

You play the rest of it on your left leg and your face. Nobody notices. The man in the television studio says that you look sharp.

Afterwards you cannot get your boot off. Anton does it. He kneels on the wet tiles and unlaces it very slowly, all the way to the bottom, as if it belonged to a child.

[Anton] "You are extremely good at this," he says. He does not mean football.` }],
        ['Ask the boy to hold your hand tighter, and play one half', { mgr: 1, fit: -4 }, 4, { fl: { half: 1 }, rm: 'You made a deal: one half, then out', t: () => `You hold up one hand to Anton with the fingers half closed. Half. He thinks about it. He taps his watch and holds up his own fingers: forty-five, and not forty-six.

You play it like somebody carrying a full glass. You do not sprint. You stand in the right place instead, and it turns out that there is a right place, and that you had been running past it for years.

At half-time you sit down and hold up your hands before anybody asks.

[Coach] "Smart," says ${S.mgr.n}, going by. That is all. From him it is a parade.

The knee has gone up like a small loaf. Anton puts both hands round it and shuts his eyes.

[Anton] "It is talking," he says. "At least now we are both listening."` }]
      ] },
      { n: 'The step that was not there', bg: 'physio', w: 'Late, the light over the bench', who: 'anton', g: 3, t: () => { const f = fl('knee'), bad = f.hide || f.risk; return bad ? `It is not even a match. It is a Thursday. You are walking to get a ball that has rolled under a hedge.

You put your foot down and the ground is not where you left it.

You do not shout. That is what they all say later, how quiet it was. You sit on the grass and you look at your knee, and it is pointing somewhere else, and you think, quite calmly: oh, so that is what he meant.

Then ${pal()} is there, holding your head so that you cannot look.

Now it is dark outside. There is a light over the bench, and a machine that breathes. Anton has not taken off his jacket. He has the little book open on his knee.

[Anton] "I have been writing down everything since the first day," he says. "Dates. Doses. What I said, and what I did not say. If somebody asks who let you play, I would like you to know that I am going to tell them it was me."` : `It is only a check. You lie on the bench, and Anton bends your leg and turns it, and listens. The rain is coming down on the skylight.

[Anton] "Nothing," he says. He sounds almost disappointed. "It is a boring knee. I have made you a boring knee."

He sits down on the wheeled stool and rolls back a little.

[Anton] "They want my notebook," says Anton. "Upstairs. There is a new man, he has a system. Every player gets a number, red or green, how likely he is to break. They will use it when they do the contracts." He taps the cover with the pencil. "Your page is eleven pages long. It is all in there. The stairs, the peas, what you told me with the blinds shut."

He holds it for a moment, over the bin, as if he were weighing it.

[Anton] "I have never lost a notebook in twenty years," he says.`; }, o: [
        ['"It was me. I am the one who lied. Write that down."', { mgr: 3, team: 4, mor: -2 }, 16, { fl: { own: 1 }, rm: 'You took the blame before he could', why: 'You could look at yourself in the mirror again', t: () => `He looks at you over his glasses. Then he turns to a clean page and he does write it down. You hear the pencil. He turns the book round so that you can read it.

It says: Told me himself. And the date.

[Anton] "In twenty years," says Anton, "that is the first time I have ever got to write that one."

The story goes round the building in a day. Nobody says anything about it. But on Friday there are three young players outside the treatment room, sitting in a row on plastic chairs, looking at their shoes. One of them has had a bad hip since September.

[Anton] "What did you DO?" he whispers to you, round the door. He looks thrilled.` }],
        ['"Lose the notebook."', { aura: 2, mor: -3 }, -10, { fl: { lost: 1 }, rm: 'You asked him to lose twenty years of being careful', t: () => `He does not say yes and he does not say no. He puts the book into his jacket, and buttons the jacket.

[Anton] "Do you know why it is pencil?" says Anton. "Everybody asks. They think it is so that I can rub things out." He switches off the lamp. "It is because ink runs when it gets wet, and in this job it always gets wet."

On Monday he tells them that he left it on a train.

They believe him. Why would they not, he has never lost anything in his life. You see him at lunch, on his own. He has a new notebook, with nothing in it. He keeps opening it, and closing it again.` }],
        ['Tell the dressing room everything. Out loud', { team: 7, aura: 3, mor: 2 }, 9, { fl: { own: 1, room: 1 }, rm: 'You told the whole room what you had been hiding', why: 'You are not the only one, it turns out', t: () => `You do it standing up, before the video, with your trouser leg rolled up like an idiot. The clicking. The peas. The stairs.

For a while there is only the projector.

[Somebody] "I cannot feel two of my toes," says a voice from the corner. "Since August."

There is a laugh. Then somebody else says shoulder. Somebody says, I get so scared before I play that I cannot see out of the sides. It goes round the room like a plate of food. Men who have showered next to each other for four years say things that you could tell they had never said to anybody.

${S.mgr.n} stands by the door with the remote control in his hand. He never does show the video.

In the corner Anton Vale is writing as fast as he can. He has to stop to sharpen the pencil.` }, () => S.rel.team < 50 && 'Needs Squad 50']
      ] },
      { n: 'Down the stairs', bg: 'dressing', w: 'Early, nobody else in yet', who: 'anton', g: 4, t: () => { const f = fl('knee'), bad = f.hide || f.risk; return `${bad ? 'Forty-one days. You have counted them. You know which nurse hums, and which lift is quicker. You have learned to walk three separate times.' : 'It has been weeks since anybody asked about it. You have to look twice to find the scars.'}

There is a flat grey envelope on your seat in the dressing room, under your shirt. Inside there are three sheets of paper, all with your name on them.

Anton is leaning in the door with two coffees.

[Anton] "One for each kind of man," he says. "The first one is my plan. Two days a week you do not play with a ball, you do what I say, in the pool, in the gym, like a pensioner. For ever. It is so boring that I fell asleep typing it." He gives you your coffee. "The second one is a list of tapes and needles, and who does them, and does not ask. You would have three, four enormous years. And the third is blank. That is for if you have a better idea."

You sit with the papers on your knees.

You straighten your leg. You both wait.`; }, o: [
        ['Sign the boring one', { mgr: 3, fit: 6 }, 14, { end: () => fl('knee').hide || fl('knee').risk ? 'long' : 'honest', rm: 'You signed up to be bored for ever', t: () => `[Anton] "Really?" says Anton.

[${first()}] "What time?"

[Anton] "Seven. In the pool. Bring a hat."

It is as boring as he promised. You walk up and down in the water. You stand on one leg and throw a ball at a wall. You do it in the rain, and on your birthday, and on the morning after you win something.

A year from now you will be the only one in the team who has not missed a match, and a journalist will ask you for the secret, and you will not be able to think of a single interesting thing to say.

But that is later. This morning you finish your coffee and go down for training, and halfway down you notice the noise. Every step. Like somebody dropping a tray.

Upstairs a door opens. "Oh, for God's sake," shouts somebody from the third floor, and Anton Vale laughs so much that he has to hold on to the wall.` }],
        ['Take the list of tapes', { aura: 4 }, -14, { end: 'tape', rm: 'You took the list and thanked him for the coffee', t: () => `He nods. He had known. He typed it, after all.

[Anton] "I will not do them," says Anton. "The needles. But I will do the tape. If somebody is going to do the tape, it should be somebody who can do tape."

He kneels down and does it there and then. Under, over, round, a strip like a spoke, a strip like a brace. It is beautiful, really. It looks like something holding up a bridge.

You play that weekend, and you are enormous. Everybody says so. They put you on the front page, in the air, one leg stretched out and white with tape from the thigh to the shin.

You keep the picture. You notice that, as time goes by, when you look at it, you do not look at the ball any more, or your face.` }],
        ['Write on the blank one. "You teach me. I teach the kids."', { team: 4, fans: 3, mor: 4 }, 18, { end: () => fl('knee').hide || fl('knee').risk ? 'long' : 'honest', rm: 'You gave him a classroom', x: { fact: 'You and physio Anton Vale run a weekly class for academy kids: how to say that it hurts' }, t: () => `He reads it with his glasses pushed up. He reads it for much longer than it takes.

[Anton] "Tuesdays," says Anton at last. "I would need a room."

They give you the old video room, the one with the broken blind. Fourteen academy kids on plastic chairs. Anton draws a knee on the board. It is a terrible drawing. It looks like a duck.

[${first()}] "Lesson one," you say. "Who in here has something that hurts, and has not told anybody?"

Nobody moves. You wait. You have learned how to wait. You roll up your trouser leg and show them two pink full stops, and tell them about the peas.

At the back, very slowly, a hand goes up. Then another one.

Anton Vale turns round to the board, and for some time he is very busy with the duck.` }, need1('anton', 62)]
      ] }
    ] },

  // ---------- 6 ----------
  kit: { n: 'Thirty-One Years', bg: 'dressing', tag: 'The man who folds your shirt has a letter in his pocket. He is not going to mention it.', c: () => S.sm.length > 9,
    gist: () => `${S.kmn || 'The kit man'} has been the kit man at the club for thirty-one years. A company is going to replace the laundry at the end of the season and nobody has told the players.`,
    ends: {
      stay: ['Thirty-two', 'There is a machine in the basement now. He has given it a name and he does not trust it.', { team: 10, mor: 7, fans: 3 }, { men: 1, phy: 1 }],
      send: ['The last one out', 'Sixty thousand people sang the name of a man who folds socks.', { fans: 10, team: 6, aura: 4 }, { men: 2 }],
      door: ['The side door', 'Your shirt still hangs there on match days. It is perfectly clean. It smells of nothing.', { mor: -8, team: -4, aura: 2 }, { men: 1 }]
    }, eps: [
      { n: 'The wrong sock', bg: 'dressing', w: 'Ninety minutes before anybody else', who: 'kitm', g: 2, t: () => `There is something wrong with your place in the dressing room. It takes you a while to see it.

Shirt, collar to the left. Shorts, folded in three. Boots, laces out. And two left socks.

${cn('kitm')} has laid out your things since your first day. ${cn('kitm')} knows that you put the right boot on first. He knows that ${pal()} needs two towels and would rather die than ask. In thirty-one years he has not put out two left socks.

He is in the laundry with his back to you. Eight drums going round, a radio playing something older than you are. He is ironing a shirt that is already ironed.

[${cn('kitm')}] "You are early," he says.

There is an envelope sticking out of his back pocket. Club paper. It has been folded and unfolded so many times that it has gone soft, like cloth.`, o: [
        ['Hold up the socks. "Two left feet. Something you want to tell me?"', { mor: 1 }, 9, { fl: { asked: 1 }, rm: 'You noticed the socks', t: () => `He looks at the socks. He goes red right up into his hair.

[${cn('kitm')}] "Well, that has never," he says. He takes them out of your hand and turns them over, as if one of them might change its mind.

You do not say anything. The drums go round.

[${cn('kitm')}] "There is a company," says ${cn('kitm')}. "They come with a van. Everything goes in the van and comes back in plastic, with a code on it. It is very good. They showed me a film." He finds a right sock. He pulls it straight over his fist. "End of the season. They have been very decent. There is a dinner."

[${first()}] "Who else knows?"

[${cn('kitm')}] "Nobody. And nobody is going to. You have a match."

He gives you the socks. One left, one right. He goes back to a shirt that is already ironed.` }],
        ['Read the letter when he goes for the towels', { aura: -1 }, -5, { fl: { read: 1 }, rm: 'You read a letter that was not yours', t: () => `He has hung his jacket on the door. It is half out of the pocket. You tell yourself that it is practically open.

Dear Colleague. They have not even used his name. As part of a wider programme. Laundry and match-day textiles. A partner of international standing. We would like to thank you for your 13 years.

Thirteen. Somebody typed it the wrong way round. Nobody checked.

[${cn('kitm')}] "It is thirty-one," says ${cn('kitm')}, from the door, with a tower of towels up to his chin.

You could sink through the tiles.

[${cn('kitm')}] "I did think of writing to them about it," he says, coming past you, and putting the towels down one by one. "But then I thought, no. It would only be a bother for somebody."` }],
        ['Say nothing. Find a right sock yourself', { mor: -1 }, 2, { fl: { quiet: 1 }, rm: 'You fixed the socks and did not mention it', t: () => `There is a drawer. You have never opened it. There is a compartment for every number, with a strip of tape, and the names on the tape have been changed so often that they are thick as a finger.

You peel up a corner of yours. There is another name under it. And another one. Men you had on your wall. One of them died when you were in school. All the way at the bottom, in the same handwriting, but younger, with more of a hurry in it, a name that you do not know at all.

You press it back down with your thumb.

That afternoon, in the warm-up, you look over at the tunnel. ${cn('kitm')} is standing there with his arms folded, counting you all, like someone at the door of a school bus.` }]
      ] },
      { n: 'The cupboard', bg: 'dressing', w: 'Under the main stand, after training', who: 'kitm', g: 3, t: () => `You did not know there was a door here. It is behind the boiler, and it is painted the same green as the wall.

[${cn('kitm')}] "Mind your head," says ${cn('kitm')}. "Everybody forgets. Once."

The light takes a moment. Then it goes back, and back, and back.

Shirts. Hundreds of them, in rows, in paper. One from every season since he started. Every hole has been darned and every darn is dated in tiny stitches on the inside of the hem. There is mud on one of them, under glass, and he says do not touch that, that is from a final.

[${cn('kitm')}] "They wanted me to throw them out," he says. "When they did the new stand. I said that I had."

He has a sandwich in his pocket and gives you half without asking.

[${cn('kitm')}] "So you see it is a bit of a problem," says ${cn('kitm')}, with his mouth full, looking down the rows. "I have only got a small flat."`, o: [
        ['"Which one is your favourite?"', { mor: 3 }, 11, { fl: { fav: 1 }, rm: 'You asked him which one he loved', t: () => `He does not have to think. He goes to the third row, and he puts his hand straight on it.

It is a very bad shirt. It is a shade of green that should never have been allowed. There is no name on the back.

[${cn('kitm')}] "A lad on trial," says ${cn('kitm')}. "Eighteen. He had two days, and on the first one somebody had already told him no. I had not got a shirt for him, so I sewed him that out of two others. He played the best match I ever saw anybody play. In front of nobody. Me and a dog." He strokes the sleeve flat. "Then he got the bus home. I never knew his surname. I always thought, one of these days he will come and ask for it."

He folds it back into the paper.

[${cn('kitm')}] "They cannot put a code on that," he says.` }],
        ['Film it. The world has to see this', { fame: 3, fans: 3 }, 1, { fl: { film: 1 }, rm: 'You filmed the cupboard', x: { tw: ['who is the old guy with the shirts and why am i crying on a bus'] }, t: () => `[${cn('kitm')}] "Am I on it?" says ${cn('kitm')}, and pats his hair down.

You post it with four words: thirty-one years, one man.

By the evening it has been seen by more people than live in the country. Old players write. Widows of old players write. Somebody recognises the mud. A museum rings.

Next morning a young woman from upstairs is standing outside the green door with a tablet and a frightened smile. She wants to make an inventory. She has been asked to find out who owns all this.

[${cn('kitm')}] "Well," says ${cn('kitm')}, slowly. It has never occurred to him. "I suppose it was only ever me that knew it was here."` }],
        ['Take off the shirt you are wearing and give it to him', { mor: 2, aura: 2 }, 13, { fl: { gave: 1 }, rm: 'You gave him your shirt for the row', t: () => `It is only a training top. It is wet through. He takes it in both hands anyway.

[${cn('kitm')}] "Not washed?" he says.

[${first()}] "You said the mud one was better."

He laughs down his nose. He finds a sheet of paper, and a hanger. He writes the date on a scrap of tape, and your number, and then he stops, with the pen in the air.

[${cn('kitm')}] "I never do the name until they have gone," says ${cn('kitm')}. "It is a superstition. I do not know what to do, this time. If it is me that is going."

You stand there in the cold with no shirt on and half a sandwich. After a while he writes it. He writes it very small.` }]
      ] },
      { n: 'The fourth floor', bg: 'papers', w: 'Carpet, glass, a bowl of green apples', who: 'kitm', g: 3, t: () => `You have never been on the fourth floor. Your trainers do not make any noise up here.

Mrs Ostrander runs the money. She is not a monster, and you had been hoping for a monster. She has a cardigan, and a photograph of two boys in shin pads, and she has got the file open before you have sat down.

[Mrs Ostrander] "It is forty-one per cent cheaper," says Mrs Ostrander. "I do not enjoy it. I have closed the staff nursery this year and I did not enjoy that either. Do you know what your left boot costs?"

You do not.

[Mrs Ostrander] "About what he does," she says. "Per month."

The apples are plastic. You realise it when you are already holding one.

[Mrs Ostrander] "So. You are here. People do not usually come up. What is it that you want?"`, o: [
        ['"Take it out of my wages."', { cash: -36000, mor: 2 }, 12, { fl: { paid: 1 }, rm: 'You offered to pay his wages out of yours', t: () => `She writes it down. Then she puts the pen across the page.

[Mrs Ostrander] "It is a kind thought," says Mrs Ostrander. "I am going to tell you something, and I want you to hear that I am not being clever. If you pay him, he works for you. He has worked for this club for thirty-one years. Do you want to be the one to tell him that he does not any more?"

You put the apple back in the bowl.

[Mrs Ostrander] "I can give you the season," she says. "With your money. To the last match. After that I need a reason that I can write in a box."

You go down by the stairs. On every landing there is a team photograph, and in every one of them, at the far left, half cut off by the frame, there is the same man, holding a bucket.` }],
        ['"Have you ever been down there? Come with me. Now."', { mgr: 1, aura: 3 }, 9, { fl: { down: 1 }, rm: 'You brought the fourth floor down to the basement', t: () => `She looks at the clock. She looks at her two boys in their shin pads. She changes her shoes.

${cn('kitm')} nearly irons his own hand.

He does not know what to say to her, so he shows her how it works. Eight drums. Which stain needs vinegar, and which one needs time. Why the goalkeeper's gloves go in the fridge. He shows her that ${pal()}'s left cuff is taken in by four millimetres, and that nobody has ever told ${pal()}, because he would worry.

She does not take a note for the whole of the hour.

[Mrs Ostrander] "There is no box for this," she says at the end, to nobody. She is holding a sock. "I have a box for detergent."

[${cn('kitm')}] "Will you have a cup of tea?" says ${cn('kitm')}.` }],
        ['"I want you to spell his name right. It is thirty-one."', { aura: 2 }, 6, { fl: { name: 1 }, rm: 'You made them correct the number', t: () => `You had not known that you were going to be so angry. It comes out quite quietly.

She does not understand. You tell her about the letter. Dear Colleague. Thirteen.

You watch her find it on the screen. You watch her read it, and then put a hand flat against her mouth.

[Mrs Ostrander] "I signed four hundred of these," says Mrs Ostrander.

The new one comes down the next day. She has written it by hand. It has his whole name on it, and the number, in words. It says the same thing. But he reads it standing up, by the window, and then he does not put it into his back pocket. He puts it in the inside one.

[${cn('kitm')}] "That is a proper letter," says ${cn('kitm')}.` }]
      ] },
      { n: 'Inside out', bg: 'dressing', w: 'Match day, the door locked', who: 'kitm', g: 4, t: () => `${pal()} has locked the door and put a chair against it. ${cn('kitm')} has been sent to look for a ball pump that does not exist.

Everybody knows. You did not tell them, or perhaps you told ${pal()}, which comes to the same thing.

[Somebody] "We could just not go out," says somebody from the back. "What can they do? Sixty thousand people, and no team."

[${pal()}] "They fine us," says ${pal()}. "They fine us, and they win, and he gets the blame. He would never forgive us. He would iron us to death."

There is a proper silence. In the middle of the floor there is a basket with twenty-three shirts in it, still warm.

You look at the clock. Eleven minutes. They are all looking at you. You had not noticed when that started to happen.`, tm: [20, 1], o: [
        ['"Everybody wears it inside out. Until the whistle."', { team: 5, fame: 3, fans: 3 }, 12, { fl: { act: 2 }, rm: 'You had the whole team wear their shirts inside out', why: 'It was seen in a hundred and ninety countries', t: () => `For a moment nobody understands it. Then ${pal()} pulls his over his head and turns it, and there they are, along the hem. Little stitches. Every repair, with a date.

You walk out like that, all eleven, seams and threads and labels. The noise in the stadium goes strange. You can see them leaning forward. The cameras come in close. They have to. They have nowhere else to go.

Eleven hems. Eleven rows of tiny stitches in the same hand.

In the tunnel ${cn('kitm')} is standing with a ball pump he has bought himself, at a petrol station, because he could not find one. He looks at the screen over the door. He sees his own needlework, four metres high.

[${cn('kitm')}] "They have got them on inside out," he says. "Oh, the silly," and then nothing at all.` }],
        ['"We play. We win. Then I will say his name on television."', { aura: 3, fame: 2, mor: 1 }, 7, { fl: { act: 1 }, rm: 'You said his name in the interview', t: () => `They put the microphone under your chin while you are still breathing hard. They ask about the match.

[${first()}] "There is a man here called ${ch('kitm')?.n || cn('kitm')}," you say. "He has been here for thirty-one years. He has washed the shirts of everyone you have ever loved. He is being replaced by a van."

The man with the microphone looks at somebody behind the camera.

[${first()}] "That is all," you say. "The match was fine."

It is on every phone in the ground before you have reached the tunnel. By the time you have showered there is a scarf tied to the railings by the laundry door. Then five. On Monday morning you cannot see the railings.

[${cn('kitm')}] "Somebody is going to have to wash those," says ${cn('kitm')}, looking at them all with real worry.` }],
        ['"It is not our business. Eleven minutes. Focus."', { mgr: 3, team: -6, mor: -3 }, -14, { fl: { act: 0, cold: 1 }, rm: 'You told the room that it was not your business', t: () => `[${pal()}] "Right," says ${pal()}. He takes the chair away from the door.

Everyone gets dressed. You hear it: velcro, studs, somebody's necklace. It is all very professional.

You play well. The team plays well. It does not matter who won it, afterwards nobody can remember.

${cn('kitm')} comes round with the basket, the way he always does, and the shirts go in one after the other. Nobody throws them. That is the only thing. Usually everybody throws them. Today they each stand up, and walk across, and put them in.

[${cn('kitm')}] "Has somebody died?" says ${cn('kitm')}.` }]
      ] },
      { n: 'The last wash', bg: 'tunnel', w: 'The lights going off, one stand at a time', who: 'kitm', g: 4, t: () => { const f = fl('kit'); return `${f.act === 2 ? 'The photograph of the eleven hems has been on the front of a magazine that does not write about football.' : f.act === 1 ? 'You can still not see the railings.' : 'Nobody talks about it any more. The van came on Tuesday, to measure the door.'} And there is a box, now. It has been in all the emails. Mrs Ostrander has asked you to come and see her. She has asked you to bring somebody.

But first he wants to show you something, so here you are, the two of you, in the mouth of the tunnel, with the sprinklers on and the lights going out.

[${cn('kitm')}] "I come out here every time," says ${cn('kitm')}. "After. When it is all done. Thirty-one years, and I have never once set foot on it." He nods at the grass. "It is not for us. It is for you lot."

He has a shirt over his arm. He always has a shirt over his arm.

[${cn('kitm')}] "Whatever she says up there," he says, "you are not to make a fuss."`; }, o: [
        ['"I am going to make such a fuss."', { team: 3, mor: 3 }, 12, { end: 'send', rm: 'You made a fuss', x: { news: ['The man at the end of the row', () => `${S.club} said goodbye to ${ch('kitm')?.n || 'their kit man'} after thirty-one years. He walked to the centre circle in his good shoes and sixty thousand people sang.`] }, t: () => `You do not tell him. You tell him that he is needed, for a stain.

He comes up out of the tunnel at half-time of the last home match with a bucket and a cloth, looking at the grass in front of his feet for whatever it is. And he goes one step too far, and there he is. On it.

It takes him a moment to hear it.

They are all standing. All of them, right up to the roof. Down the touchline on both sides there are men in overcoats, men with sticks, men with bellies, in shirts that they can hardly get on. Thirty-one years of them. They have come from everywhere. One, in the third row, is wearing a terrible green thing with no name on it.

[${cn('kitm')}] "Oh," says ${cn('kitm')}.

You take the bucket from him. He walks all the way to the middle by himself. He looks at his shoes the whole time, in case he is leaving marks.` }],
        ['Take him up to the fourth floor. With the entire squad', { team: 5, mgr: 2 }, 14, { end: 'stay', rm: 'You filled the fourth floor with footballers', t: () => `Twenty-three men in socks, on a very pale carpet. Somebody has already eaten a plastic apple, or tried to. ${S.mgr.n} is at the back, with his arms folded, and says that he is only here for the lift.

[Mrs Ostrander] "I said bring somebody," says Mrs Ostrander.

She turns the screen round. There is a box on the form. She has had it made. It says: What would be lost. And there is nothing in it yet, just the little line, going on and off.

[Mrs Ostrander] "I am not allowed to leave it empty," she says. "And I do not know how to put it."

So they tell her. One after the other. The cuffs. The towels. The time that somebody's father died, and there was a black thread sewn inside the collar, on the Saturday, and nobody ever said a word about it. She types until it is dark outside.

It is the longest answer that has ever been put in a box. The van goes back. They keep one machine.

[${cn('kitm')}] "He pulls to the left," says ${cn('kitm')}, watching it go round. "But he means well."` }, () => (S.rel.team < 58 || !fl('kit').act) && (S.rel.team < 58 ? 'Needs Squad 58' : 'The squad has to stand behind him first')],
        ['Promise. No fuss', { mor: -3 }, -3, { end: 'door', rm: 'You kept a promise that you should have broken', t: () => `[${cn('kitm')}] "Good lad," says ${cn('kitm')}.

There is a dinner. There is a glass thing, with his name on it, spelled right. Somebody makes a speech with the word journey in it. He says thank you to everybody, twice, and he is home by ten.

He goes out by the side door. It is nearer for the bus. You only know because you come back for your phone, and there he is at the end of the corridor, with his coat on, turning off the lights in the laundry, one switch after another.

You could say something. There is a good ten seconds in which you could.

He pats the door frame. Twice. The way that you would pat a horse.

On the first day of the new season your shirt comes in a plastic bag. It is perfect. You turn it inside out and look along the hem, all the way round. There is nothing there.` }]
      ] }
    ] }
});
const out1 = () => { const p = depth().riv || {}; return p.n ? sn(p.n) : 'The substitute'; };

// ---------- the engine ----------
const arcReg = k => ARCS[k].eps.forEach((e, i) => { e.arc = k; e.ix = i; e.id = `arc.${k}.${i}`; EPS.set(e.id, e); }); Object.keys(ARCS).forEach(arcReg);
// ARC(id, { n, bg, tag, c, gist, ends }, [[name, { bg, w, who, g, pl }, text, answers], …]): written like a scene (SCN), so {words} work everywhere.
const RUNS = [], ARC = (id, m, eps) => { RUNS.push(id); ARCS[id] = { ...m, eps: eps.map(([n, x, t, o]) => ({ n, g: 1, ...x, w: () => tf(x.w), t: () => tf(t), o: optsN(o) })) }; arcReg(id); };
const arcS = id => { S.arc = S.arc || {}; return S.arc[id] = S.arc[id] || { e: 0, f: {}, at: slot1(), log: [] }; };
const arcLive = id => S.arc?.[id] && !S.arc[id].end && !S.arc[id].off, arcRun = id => { const c = S.story.find(c => c.o && c.sn && EPS.get(c.sn[0])?.arc === id); return c; };
const arcOrder = () => { const l = [...RUNS, 'caller', ...Object.keys(ARCS).filter(k => k !== 'caller' && !RUNS.includes(k)).sort((a, b) => hf(S.cid || S.p.n, a) - hf(S.cid || S.p.n, b))]; return S.arcq ? [S.arcq, ...l.filter(k => k !== S.arcq)] : l; };
const arcWait = id => { const a = S.arc[id], e = ARCS[id].eps[a.e]; return e ? Math.max(0, a.at + e.g - slot1()) : 0; };
// Some episodes need a match you really played in. If the coach leaves you out for long enough they come anyway.
const arcPl = (id, e) => !e.pl || S.sm[0]?.mi || slot1() - (S.arc[id].at + e.g) > 3;
// The episode that is ready right now: the next one of a chapter you are in, or the first one of a new chapter.
function arcReady(any) {
  if (!S || !any && pend() >= 0 || S.must) return null; const on = Object.keys(ARCS).filter(arcLive), gone = id => id === 'two' && !ch('love'); const l = on.filter(id => !gone(id) && !arcRun(id) && !arcWait(id) && arcPl(id, ARCS[id].eps[S.arc[id].e])).sort((a, b) => S.arc[a].at - S.arc[b].at); if (l.length) return ARCS[l[0]].eps[S.arc[l[0]].e]; if (S.arcq && !S.arc?.[S.arcq] && arcCan(S.arcq)) return ARCS[S.arcq].eps[0]; const n1 = Object.keys(S.arc || {}).length; if (on.filter(id => !gone(id)).length >= (S.sm.length > 14 ? 3 : 2) || n1 && slot1() - (S.arcN || 0) < 4) return null; const id = arcOrder().find(k => !S.arc?.[k] && !arcNo(k) && ARCS[k].c()); return id ? ARCS[id].eps[0] : null;
}
function arcPlay(e) { if (!e) return 0; const a = arcS(e.arc); if (!e.ix) S.arcN = slot1(); if (e.who && CAST[e.who]) joinCast(e.who); if (e.arc === 'page' && e.ix > 0) joinCast('sol'); S.arcT = slot1(); return startScene(e.id); }
// One chapter scene after a match, never two in the same week.
const arcBeat = () => S.arcT !== slot1() && arcPlay(arcReady());
A.arcgo = () => { const e = arcReady(); shut(); if (!e || U.busy) return toast('Not yet. Play the next match first.'); snap(); arcPlay(e); save(); draw(1); };
function arcStep(e, z, label) {
  const a = arcS(e.arc), cd = S.story[S.story.length - 1]; if (z.fl) Object.assign(a.f, z.fl); (a.log = a.log || []).push([e.ix, String(label).slice(0, 90)]); if (z.inj && !S.p.inj) { S.p.inj = z.inj; } if (z.o) return; a.e = e.ix + 1; a.at = slot1(); const end = z.end && val(z.end); if (!end) return;
  a.end = end; const E = ARCS[e.arc].ends[end], up = fx(E[2]); cd.fx = mergeFx((cd.fx || []).concat(up)); for (const k in E[3]) S.p.a[k] = clamp(S.p.a[k] + E[3][k], 20, 99); fact(`${ARCS[e.arc].n}, how it ended: ${E[0]}. ${E[1]}`); S.scs = (S.scs || []).filter(x => !x.startsWith('arc.' + e.arc));
}
const ATTX = k => (S.p.pos === 'GK' ? GKN : ATTN)[k];
// What the end card says about the chapter you are in.
function arcEndH(e) {
  const k = e.arc, a = arcS(k), R1 = ARCS[k], E = a.end && R1.ends[a.end], n = R1.eps.length, run = a.e <= e.ix; if (run) return ''; const up = E ? Object.entries(E[3]) : [], w = E ? 0 : arcWait(k); return `<div class="c-arc"><span>${esc(R1.n)}</span><h1>${E ? esc(E[0]) : 'End of part ' + (e.ix + 1)}</h1>${E ? `<p>${esc(E[1])}</p>` : ''}<div class="a-pg" aria-label="Part ${a.e} of ${n}">${R1.eps.map((_, i) => `<i class="${i < a.e ? 'on' : ''}"></i>`).join('')}</div>${E ? `${up.length ? `<p class="a-up">${up.map(([q, v]) => `<b class="${v > 0 ? 'up' : 'dn'}">${ATTX(q)} ${v > 0 ? '+' : ''}${v}</b>`).join('')}</p>` : ''}<p class="mut">One of ${Object.keys(R1.ends).length} endings. The others depend on who you are next time.</p>` : `<p class="mut">It goes on in ${w} matchday${w > 1 ? 's' : ''}. What you just did will count.</p>`}</div>`;
}
// Chapters on the home screen.
const arcImg = (k, c = '') => { const a = S.arc?.[k], e = ARCS[k].eps[Math.min(a ? a.e : 0, ARCS[k].eps.length - 1)], w = e.who && ch(e.who); return `<span class="a-im ${c}">${pic1(e.bg || ARCS[k].bg)}${w && !isRealC(w) ? `<span class="a-fc">${cav(w, 'rd')}</span>` : ''}</span>`; };
function arcsH() {
  const r = arcReady(), on = Object.keys(ARCS).filter(arcLive).filter(k => k !== r?.arc), l = (r ? [r.arc] : []).concat(on); if (!l.length && !S.arc) return '';
  return `<section class="sec"><div class="row sp"><h2>Your chapters</h2><button class="lk1" data-a="arcs">All of them</button></div><div class="arcs">${l.map(k => { const a = S.arc?.[k], R1 = ARCS[k], go = r?.arc === k, w = a ? arcWait(k) : 0, run = arcRun(k), ln = go ? (a ? 'Part ' + (a.e + 1) + ' is ready' : 'A new chapter') : run ? 'Waiting for your answer' : `Goes on in ${w || 1} matchday${w > 1 ? 's' : ''}`; return `<button class="${go || run ? 'rdy' : ''}" data-a="${go ? 'arcgo' : run ? 'cineat' : 'arcs'}" data-v="${run ? S.story.indexOf(run) : k}">${arcImg(k)}<span class="a-tx"><small>${ln}</small><b>${esc(R1.n)}</b><em>${esc(go ? (a ? R1.eps[a.e].n : R1.tag) : a?.log?.length ? 'You: ' + a.log[a.log.length - 1][1] : R1.tag)}</em><span class="a-pg">${R1.eps.map((_, i) => `<i class="${a && i < a.e ? 'on' : ''}"></i>`).join('')}</span></span></button>`; }).join('') || `<p class="mut">Nothing is running right now. Something always starts again.</p>`}</div></section>`;
}
A.arcs = () => sheet('Chapters', `<p class="mut" style="margin-bottom:14px">Long stories that run between your matches. Each one can end in different ways. You choose which one comes next.</p><div class="stack">${arcOrder().map(k => { const a = S.arc?.[k], R1 = ARCS[k], E = a?.end && R1.ends[a.end], r = arcReady(); return `<div class="a-c ${a ? '' : 'off'}">${a ? arcImg(k) : `<span class="a-im">${ic('lock', 26)}</span>`}<div class="grow"><b>${esc(R1.n)}</b><p>${esc(E ? E[0] + '. ' + E[1] : R1.tag)}</p>${a ? '' : `<div class="pk" style="margin-top:8px">${k === 'two' && !adult() ? '<span class="mut sm">From your 18th birthday</span>' : `<button data-a="arcq" data-v="${k}" aria-pressed="${S.arcq === k}">Start this next</button><button data-a="arcx" data-v="${k}" aria-pressed="${arcNo(k)}">Not for me</button>`}</div>${S.arcq === k && !arcCan(k) ? `<p class="mut sm">${k === 'two' && !ch('love') ? 'It needs somebody you love in your phone first.' : k === 'page' && !ch('agent') ? 'It needs an agent first.' : 'It starts after your first match.'}</p>` : ''}`}${a?.log?.length ? `<ol>${a.log.map(l => `<li><span>${esc(R1.eps[l[0]].n)}</span>${esc(l[1])}</li>`).join('')}</ol>` : ''}${a && !E ? a.off ? `<p class="mut sm">It stayed behind at ${esc(a.off)}.</p>` : r?.arc === k ? '<button class="btn" data-a="arcgo">Go on</button>' : `<p class="mut sm">${arcRun(k) ? 'It is waiting for your answer.' : `Goes on in ${arcWait(k) || 1} matchday${arcWait(k) > 1 ? 's' : ''}.`}</p>` : ''}${E ? `<p class="mut sm">One of ${Object.keys(R1.ends).length} endings.</p>` : ''}</div></div>`; }).join('')}</div>`);
// For the live narrator: what is going on, so that chats and scenes can mention it and never contradict it.
const arcFacts = () => Object.keys(S.arc || {}).map(k => ({ story: ARCS[k].n, about: val(ARCS[k].gist), what_the_player_did: (S.arc[k].log || []).map(l => ARCS[k].eps[l[0]].n + ': ' + l[1]).slice(-6), ended: S.arc[k].end ? ARCS[k].ends[S.arc[k].end].slice(0, 2).join('. ') : undefined }));

// ---------- between the episodes ----------
// Elias writes after a match, and only ever about what can be heard. Dario keeps count.
function arcAfter(m) {
  const a = S.arc?.caller, s = m.s, L1 = l => l[hsh(m.stad + S.s + m.r) % l.length]; if (a && a.e && ch('elias') && !a.f.took && a.end !== 'quiet' && s.min && !m.wrm && (a.e < 5 ? 1 : chance(.45))) {
    const T = s.rc ? ['You shouted before you did it. I heard the shout first. You knew.'] : s.g > 1 ? ['Twice. The second time they knew before you hit it. The noise went up early, like birds.', 'I had to turn it down for the second one. My neighbour came up. I made him a coffee and told him about you.'] : s.g ? ['You did not celebrate with your voice. You ran away from the noise. Good. Enjoy it now.', 'There was a click before the net. Inside of the post. You will say you meant it.', 'I heard the ball leave your foot. Clean. Like a cork.'] : s.a ? ['You passed before they shouted for it. That is the whole game. That is all of it.', 'Somebody else scored and they sang your name. Work out why.'] : m.r >= 7.2 ? ['Your feet were quick tonight. Four small steps, then a long one. Keep that.', 'You called for it early and often. I could have drawn you a map.'] : m.r < 6.2 ? ['Heavy. You were half a second behind your own name all night. Sleep.', 'You stopped talking after the first hour. When you go quiet, they stop looking for you.'] : m.win < 0 ? ['It went quiet at the end, but nobody left. That is worth something. Listen for that next time.'] : ['An ordinary one. You need those. Nobody ever got good at the wedding.', 'Wet pitch. I could hear it in the ball. You took one touch too many, and only one.']; msg('elias', L1(T));
  }
  const d = S.arc?.left; if (d && d.e && ch('dario') && !d.f.burn && !d.f.later && chance(s.g ? .45 : .16)) { const f = d.f, T = d.e > 4 ? s.g ? ['dad says that was offside. dad says a lot of things. good goal', 'saw it. fine. FINE. it was good'] : ['you looked tired. eat something visitor', 'dad blew the whistle at the tv when they fouled you'] : s.g ? ['lucky', f.bet ? 'ok ok i am counting. chart is updated. dont get excited' : 'my nan scores those', 'keeper was asleep. i know him. he is always asleep'] : m.win < 0 ? ['tough one neighbour', 'i also hate that ground if it helps'] : ['watched your match on the bus. fell asleep. the bus did not', 'left foot looking heavy superstar']; msg('dario', L1(T)); }
  const k = S.arc?.knee; if (k && !k.end && !k.off && k.f.hide && s.min > 30) { S.p.fit = clamp(S.p.fit - 5, 15, 100); if (ch('anton') && chance(.5)) msg('anton', L1(['Ice. Now. Not after the interviews.', 'You came down the tunnel steps sideways. I have eyes.', 'Twenty minutes with the leg up. I will know if you did not.'])); }
}
