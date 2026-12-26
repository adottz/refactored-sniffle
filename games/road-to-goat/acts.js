// Road to GOAT: answers to whatever you type when Claude is not writing. Each one is a small scene, and somebody always talks back.
// [what it reacts to, what it moves, place, scenes, { app, sp: special, c: when, tr: [who, trust] }]
const mt = i => { const l = squadOf(S.club).filter(p => p.n !== S.p.n); return sn((l[(hsh(S.y + '.' + S.s + '.' + S.story.length) + i * 7) % l.length] || { n: S.pals[0] }).n); };
const pl0 = () => sn(S.pals[0]), ag0 = () => nm1('agent'), lv0 = () => ch('love') ? nm1('love') : null, kn0 = () => S.kmn || (S.kmn = KITMAN());
const ACT = [
  // ---- things that would otherwise be read as something else ----
  [/\b(?:team|squad|boys|lads|everybody|everyone|crew)\b.{0,24}\b(?:dinner|food|meal|barbecue|bbq|lunch|steak)\b|\b(?:dinner|meal|barbecue|bbq|lunch|steaks?)\b.{0,24}\b(?:team|squad|boys|lads|everybody|everyone|crew)\b/i, { team: 6, mor: 3, cash: -3500 }, 'dinner', [
    () => `You book the back room and tell them it's on you. Nobody believes it till the bread comes.
Twenty-four footballers can eat a cow. You sit there and watch them do it.
[{pal}] "Speech," says {pal}, and bangs a spoon on a glass, and then they're all doing it.
You haven't got a speech. You get up anyway. "You're all ugly," you say, "and I'd die for about nine of you."
They spend the next hour working out which nine. Then the bill comes, in a folder. {pal2} looks at it over your shoulder, and very gently puts a hand on your back.`,
    () => `The ones who never talk to each other end up sitting next to each other. That was the idea. You'd swapped the name cards round before anybody came, like a maniac.
[{pal3}] "Did you do this?" says {pal3}.
"Do what?"
He's next to the guy he hasn't spoken to since that thing in October. For two courses they pass each other the salt like it's evidence.
By the coffee they're showing each other pictures of their kids.
You pay at the bar so nobody sees it. {kit} sees it. {kit} always sees it.`
  ]],
  [/\b(?:cook|cooking|bake|baking|recipe)\b/i, { mor: 5 }, 'home', [
    () => `[Mom] "Put the phone where I can see the pot," says Mom.
She's leaning into the camera like it's a window she can climb through.
[Mom] "Not like that. Who taught you to hold a knife? Did I teach you that?"
You burn the first one. You burn the second one differently. The third one tastes like your kitchen on a Sunday with the radio on, and you've got to put the spoon down for a second.
[Mom] "What?" she says. "What happened? Did you cut yourself?"
No. You didn't cut yourself.`,
    () => `It's rice. That's all it is. People have been making rice for nine thousand years.
[{f1}] "What did you do to it?" says {f1}. {F1s}'s holding the pot upside down over the sink. Nothing's falling out.
You order in. You eat out of the box on the kitchen floor, next to the pot, and you both agree to bury it.
[{f1}] "There's a thing you can't do," says {f1}. {F1s}'s delighted. "I found one. I'm telling *everybody*."`
  ]],
  [/\b(?:read|check|scroll\w*|look(?:ing)? (?:at|through)|refresh)\b.{0,18}\b(?:comments|mentions|replies|dms|notifications|timeline|feed)\b/i, { mor: -3 }, 'phone', [
    () => `You said you wouldn't. Everybody says they wouldn't. It's ten to one in the morning, and you're four thousand deep.
Three thousand nine hundred and ninety of them love you. You couldn't quote one of them.
There's a guy called *saltydave_88*. He says you run like you need the toilet. In his picture he's pushing a little girl on a swing. She's got a {club} hat on.
You look at the hat for a long time.
Next morning, on the pitch, you catch yourself thinking about how you run.`,
    () => `[{f1}] "Give it," says {f1}, and holds out a hand.
"I'm just checking the—"
[{f1}] "Give it." {F1s} reads one out, in a voice like the news. "'Sell him, he's finished.' You're {age}, bro. *Finished*." {F1s} scrolls. "'I'd die for this kid.'" {F1s} stops. {F1s} looks closer. "That's the same guy. Look at the times. That's *four minutes* later."
You look at the times. It's the same guy.
[{f1}] "What happened in four minutes?" says {f1}.
You'd scored.`
  ]],
  [/\b(?:arrest\w*|locked up|jail|handcuff\w*|police station|in a cell|mug ?shot|bail)\b/i, { mor: -8, mgr: -7, fans: -3, fame: 3, cash: -2500 }, 'papers', [
    () => `You've seen it on television. On television there's less waiting. They take your laces, your belt and your chain, and they write them down on a form. *1 chain, yellow metal.*
[Duty officer] "Occupation?" he says. He knows. His kid's got your poster. He's got to ask.
"Footballer."
He types it with one finger.
It was a shove outside a door, and then it was a mouth, yours, that didn't know when to stop. You're in there for six hours. Somebody two doors down sings the whole time.
{kit}'s outside at half past five in the morning, in the club van, with the heater on.
[{kit}] "Eleven times I've done this drive," says {kit}. He gives you a clean tracksuit and a banana. "The picture's already out. He wants you at eight. Don't say sorry till he's finished."`
  ], { news: ['{last1} released after a night in custody', 'No charges were filed. The club says that it knows about the incident and will deal with it internally. A witness said that it was "handbags, honestly".'] }],
  [/(?:^|\b(?:i|we|let'?s|gonna|to)\b.{0,14})\b(?:steal|rob|hijack|break into|burn (?:down|his|her|their)|smash (?:his|her|their|the) (?:car|window|house)|mug|kidnap)\b/i, { mor: -3 }, 'street', [
    () => `You're in it for eleven seconds. You count them, later.
It's easy. That's the thing nobody tells you. It's a door, and it's open, and nobody's looking.
[{f1}] "Get out of the car," says {f1}. {F1s} isn't shouting. You've never heard {f1o} not shout.
"It's a joke."
[{f1}] "I know guys doing six years for that joke," {f1s} says. "And they didn't have a *left foot*. Get out of the fucking car."
You get out. You walk a long way without talking. There's a camera on the corner, up on a pole, with a little red light. For a week, every time the phone rings, you think about that little red light.`,
    () => `You've got the whole plan. You lay it out at one in the morning on the back of a pizza box. There's arrows.
{F1} lets you get all the way to the end.
[{f1}] "So you," says {f1}, "with your face on the side of a *bus*, are going to walk in there with a mask on."
"Yeah."
[{f1}] "And then what do we buy with it? A car? You've got a car."
You look at the pizza box. It was a really good arrow.
You both know somebody who had a plan like that. You still send his kid a shirt every Christmas. He signs the thank-you card from inside.`
  ]],
  // ---- people ----
  [/\b(mom|mum|mama|mother|family|dad|papa|brother|sister|grandma|abuela|go home|visit home|hometown)\b/i, { mor: 7 }, 'home', [
    () => `She's got the door open before you're out of the lift. She heard the car. The whole building heard the car.
[Mom] "You're too thin," she says. "And that car's too loud. Come in before somebody asks you for something."
There's a pile of letters by the toaster, all to her, all from people you went to school with. She's opened every one. She's answered the first six by hand.
[Mom] "This one needs a kidney," she says. "I told him you need yours."
You eat standing up, like you always did. When you leave there's four hundred euros in your jacket that you put in *her* drawer last month.`,
    () => `You ring at eleven at night. It's the only time she's not doing something.
[Mom] "What's wrong?" she says. She never says hello any more.
Nothing's wrong. You just wanted to hear the television in the background.
She tells you who's sick, who's getting divorced, and who came to the door pretending to be your friend. She tells it all in the same voice.
[Mom] "And you?" she says. "Not the player. You."
It takes you a second. She waits. She doesn't help you with it. She never has.`,
    () => `Your old room's got an ironing board in it now, and forty shirts with your name on. Neighbours bring them. You sign them on Sundays, and she hands them out like the priest.
You lie down on the bed. Your feet hang over the end of it. Through the wall somebody's arguing about money, the same two people as ten years ago.
"I can get you a house," you say.
She sits down on the edge of the bed.
[Mom] "And who'd listen to those two?" she says.`
  ]],
  [/\b(sex|hook(?:ing)? ?up|smash|one[- ]night|sleep with|spend the night|take (?:her|him|them) home|netflix and chill|sneaky link)\b/i, { mor: 4, fit: -4 }, 'pent', [
    () => lv0() ? `[{lov}] "Phone," says {lov}, and holds out a hand.
You put it in the hand. It goes in the fridge, next to yours. That's the rule in this flat now, since the photos.
The door closes. That part's nobody's business.
At seven your alarm goes off from behind the milk. You've slept three hours. You've got sprints at nine.
[{lov}] "Worth it?" says {lov}, from under the pillow.
Ask your hamstrings.` : `It's somebody from a party. Funny, sharp, didn't ask for a photo. That was the whole reason.
The door closes. That part's nobody's business.
In the morning there's half a coffee on the side and a note on the back of a parking ticket. *You talk in your sleep. You said "man on".* There's a number under it.
You stand there in your socks. You've got sprints at nine. You honestly can't remember if you gave a last name, and then you remember that you don't need to any more.`,
    () => lv0() ? `You've been away nine days. You get as far as the hallway.
Later on, a long time later, {lov}'s lying across the bed the wrong way, eating cereal out of the box.
[{lov}] "You've got a bruise shaped like a boot," {lovs} says. "Actual studs. I can count them."
{Lovs} counts them.
You miss breakfast at the club. It's the first time. {coach} doesn't fine you. He looks at the empty chair, he looks at you, and he moves you to the group with the extra runs.` : `[{f1}] "Don't," says {f1}. {F1s}'s reading it over your shoulder. "Look at the account. Four posts. Made in June. That's not a person, that's a newspaper."
You look at the account.
It's a very good photo.
[{f1}] "I'm serious," {f1s} says. "You bring that home and by Friday your mother's reading about your *boxers*."
You put the phone down. You pick it up. You put it in the drawer with the takeaway menus and you go and have the coldest shower of your life.`
  ], { c: () => adult(), tr: ['love', 2] }],
  [/\b(dates?(?! of)|my girl|girl(?:friend)?|boyfriend|kiss\w*|in love|love (?:her|him|life)|shorty|babe|wife|husband|marry|propos\w+|flowers|romantic|dinner (?:with|for) (?:her|him|my (?:wife|man|love|husband))|(?:her|him) (?:out )?(?:to|for) dinner)\b/i, { mor: 8, aura: 1, cash: -600 }, 'dinner', [
    () => lv0() ? `Corner table, backs to the wall. {lov} picks it now without thinking. {Lovs} knows where the windows are in every restaurant in this city.
[{lov}] "Two o'clock," says {lov}, not looking up from the menu. "Grey jacket. He's pretending to film his soup."
He is. You wave. He waves back, and he's got the decency to go red.
[{lov}] "I had a whole thing I wanted to tell you," {lov} says. "It's gone. I've been doing the windows."
So you take the plates, actually take them, and you eat on the back step next to the bins with a chef smoking over you. And {lovs} remembers what it was.` : `You get there first, which is a mistake. You've got ten minutes alone with a candle and a room full of people pretending they haven't noticed.
Then a text. *so sorry. my sister says you're famous?? i thought you did something with IT.* Then another one. *it's too much for me. you seem lovely.*
The waiter's seen it a hundred times. He takes the second glass away without a word.
[Waiter] "Kitchen's a season ticket," he says. "They'd like to know if you want the good steak or the one on the menu."
You eat the good steak in the kitchen. The pot washer thinks you should track back more.`,
    () => lv0() ? `It's been a bad week and you've been a bastard in it. So you stand outside {lov}'s work at six o'clock with no cap on, where everybody can see you, which is the only thing you've got that costs anything.
[{lov}] "What did you do?" says {lov}.
Nothing. That's the point. You did nothing, for about ten days.
{Lovs} looks at you. There's already two people filming.
[{lov}] "You're going to walk me to the train," {lovs} says. "The whole way. And you're going to ask me things. And you're going to *listen* to them."
It's forty minutes. You learn more than you did since the summer.` : `[{f1}] "What do you even say to them?" says {f1}.
{F1s}'s on your sofa with your phone, going through your messages like a lawyer.
[{f1}] "'Hey', 'hey', 'wyd', 'hey'. You do this for a living? You stand up in front of a whole stadium and you've got 'hey'?"
You throw a shoe.
But you delete the lot, and you write one proper thing to one actual person, about something they said two weeks ago that you've been thinking about. You put it down. It takes an hour and four minutes. {F1s}'s timing it.
*finally*, it says.`
  ], { c: () => adult(), tr: ['love', 3], tag: 'love' }],
  [/\b(kids?|children|hospital|school|charity|donat\w*|give back|community|orphan\w*|shelter)\b/i, { fans: 4, aura: 3, mor: 3, cash: -3000 }, 'classroom', [
    () => `No cameras. You say it to the club three times, and there's still a guy with a camera, and you take him by the elbow and walk him back to his van.
It's a gym hall. It smells like every gym hall. Sixty kids on the floor, and one at the back with his hood up who isn't clapping.
[Kid] "My cousin says you got lucky," he says.
The teacher wants to die.
"He's right," you say. "Four of us were better than me."
[Kid] "So where are they?"
You tell him where they are. All four. One's dead, one drives a van, one's inside, one's got twins. Nobody told you to say it. The hood comes down about halfway through.`,
    () => `They tell you which rooms to skip. You don't skip them.
There's a girl in the last one, about nine, no hair, with a tablet propped up on her knees. She's watching somebody else's highlights.
[Girl] "You can sit down," she says. "But I'm not a fan. I'm just saying it now, so it's not weird."
So you watch somebody else's highlights with her for an hour. She's got good opinions. She thinks you dive.
Her dad walks you to the lift. He gets as far as "thank you", and then he puts his forehead on your shoulder, a man twice your size, and you hold him up while the doors open and close and open and close.`,
    () => `You put the money in a proper way this time, through a proper person, because the last lot went to a guy who bought a boat.
Boxes. That's what it turns out they need. Somebody to carry boxes. You carry boxes for three hours with {f1} and a retired bus driver who thinks you're here on community service.
[Bus driver] "What did you get?" he says. "I got two hundred hours."
{F1} has to go and stand behind the van.
"Till June," you tell him. "With an option."`
  ]],
  [/\b(fans?|autographs?|signing session|shirts? for|season ticket)\b/i, { fans: 6, mor: 3, fit: -1 }, 'street', [
    () => `There's always the same twenty at the gate. Half of them sell what you sign. You know which half.
You sign for them anyway, quickly. Then you go down to the end, to the old woman with the shopping trolley who's never once asked.
[Old woman] "I don't want anything," she says. "I just like to see that you've all come out."
She's been here since before the wall was built. She tells you who used to stop and who didn't. You'd be surprised. One of the ones who didn't is a statue now.
You sign the trolley.`,
    () => `He's got your name on his back and your number on his calf, in ink, permanent. He's about forty. He's shaking.
[Fan] "I had something to say," he says. "I had it all ready."
You wait. It's cold and there's people pushing.
[Fan] "My brother and me didn't speak for six years," he says. "Then you scored that one. And I rang him. I didn't even say hello, I just screamed." He wipes his nose on the scarf. "That's it. He's parking."
You wait till he's parked.`
  ]],
  // ---- nights, and what they cost ----
  [/\b(smoke|smoking|weed|blunt|joint|get high|vape|hookah|shisha|lean|edibles?)\b/i, { mor: 2, fit: -7, mgr: -3 }, 'pent', [
    () => `Balcony, half past one. It goes round, and it gets to you.
[{f1}] "You good?" says {f1}. "They test you, no?"
They test you. Any morning, any door, a woman with a clipboard and a man who has to *watch*. It stays in you for weeks. You know the exact number of weeks. That's how you know that you've thought about it.
You take it anyway. It's nice for eleven minutes.
Then you lie awake till five doing sums on the ceiling, and in the morning every car door in the street's got a clipboard in it.`,
    () => `Two in the afternoon and you can't feel your face. It seemed like a good idea at noon.
[{f1}] "Your phone," says {f1}.
It's the club. It's the *doctor*. Bloods at four, routine, they're just moving some people round.
{F1} looks at you. You look at {f1}. Nobody's laughing now.
You drink three litres of water in the car, like that's ever worked for anybody. It turns out he only wants iron levels. You sit in the car park afterwards for twenty minutes with your hands on the wheel, and you're wet through.`
  ], { c: () => adult() }],
  [/\b(party|club|drinks?|drunk|wasted|night out|turn up|dance|celebrate|bottles?|pregame|lit)\b/i, { mor: 6, team: 1, fit: -9, mgr: -3 }, 'party', [
    () => `One drink. That's what you say in the car, and everybody in the car laughs.
By two there's nineteen people at a table for eight and you know four of them. Somebody's filming the bottles. Somebody's asked you to invest in a car wash. A girl's crying in the toilets, and {f1}'s holding her bag and her shoes.
[{f1}] "You wanna go?" says {f1}.
"You wanna go?"
[{f1}] "I wanted to go at *midnight*," {f1s} says.
The bill comes to you. It's always been coming to you. It's three thousand one hundred, and nobody at the table looks up from their phone.`,
    () => `There's a moment, there's always one, when it's perfect. The song comes in, somebody's got you round the neck, and nobody in the whole room wants anything.
It lasts about four minutes.
Then a guy bumps you on purpose. He's got two friends with him, and one of them's already holding his phone up, sideways, for the good format.
[Guy] "Do something," he says. "Go on, superstar. *Do* something."
It's worth about forty thousand to him if you do. You can see him doing the maths.
You pat him on the cheek, very gently, and you're in the car before the drop.`,
    () => `You wake up on your own bathroom floor with a towel over you. Somebody's put a glass of water by your head and a bucket by the glass.
It's ten past eight. You train at nine.
[{f1}] "You sang," says {f1} from the hall. "On the bar. In front of about two hundred phones."
You check. It's got ${compact(Math.max(9e3, S.fol * 3))} views. You're not even *bad*.
You run it off with your teeth clamped shut. {coach} makes you do the last one twice. He never says why. He stands next to you while you're bent over, looking at the sky, and he says, "Beautiful morning."`
  ], { c: () => adult() }],
  [/\b(gambl\w*|casino|poker|blackjack|roulette|slots|parlay|odds)\b/i, { mor: -2, cash: -4000 }, 'party', [
    () => `The room's got no clock and no windows. That should tell you.
You're up two thousand. Then you're up five. Then somebody brings you a sandwich on a silver plate, and you're down nine, and you don't remember the sandwich.
[Man at the table] "You've got the face for it," says the man next to you. "I had the face for it." He's got a suit on that used to fit. He played, he tells you. Second division, eleven years. "I had a house," he says. "I had it on red."
He laughs. You wait for him to finish laughing.
You leave your chips with him. It's the wrong thing to do. You do it anyway.`
  ], { c: () => adult() }],
  // ---- trouble ----
  [/\b(fight|punch|slap|beat (?:him|them) up|swing|headbutt|jump (?:him|them)|square up|knock (?:him|them) out)\b/i, { aura: 2, team: -4, mgr: -4, mor: -2 }, 'dressing', [
    () => `It's about nothing. It's about a towel. It's about a tackle on Tuesday that was half a second late, and both of you know which half.
You go in chest first. It gets loud, and then it gets very quiet and close, and you can smell the coffee on him.
{pal}'s suddenly in between, with one hand flat on each of you.
[{pal}] "Walk," he says to you. "Go round the pitch. Before you do something you've got to say sorry for on television."
You go round the pitch. You go round it twice. Your hands don't stop shaking till the second time.
There's a brown envelope on your seat when you get back. It's a fine. It's already got the date on.`,
    () => `He says it outside the shop, with his kid holding his hand. He says it about your mother.
You've got the bag down before you know it. {F1}'s got you round the waist from behind, both feet off the floor.
[{f1}] "He *wants* it," {f1}'s saying in your ear. "He wants it, he wants it, look at the car, there's a guy in the car."
There's a guy in the car. With a long lens.
The man's stopped smiling. His kid's looking up at him. The kid's got your shirt on, under the coat. You can see the collar.
You pick the bag up. The eggs are gone.`
  ]],
  [/\b(angry|mad|furious|pissed|scream|yell|rage|revenge|diss|trash|hate|clown|expose|call (?:him|them) out|argue)\b/i, { mor: 3, aura: 2, team: -2 }, 'gym', [
    () => `There's a bag in the corner of the gym that nobody uses. You use it.
You don't wrap your hands. That's stupid, and you find out why after about a minute.
[Physio] "Who is it today?" she says from the door.
You tell her. You tell her all of it, the whole thing, in language that'd get you sent off, with your knuckles bleeding on the mat. She eats an apple.
[Physio] "Right," she says when you're done. "Now you've said it to me. So you don't need to say it to a phone." She holds out her palm. It takes you a second. Then you give her the phone.`,
    () => `You write it. All of it. Names, dates, screenshots. You've got your thumb over the button and your whole neck's hot.
[{f1}] "Read it to me," says {f1}.
You read it to {f1o}. Out loud it's four minutes long. By the third minute you sound like somebody's ex.
[{f1}] "It's all true, though," {f1s} says.
"It's all true."
[{f1}] "So send it when you've scored."
You put it in your notes. There's eleven others in there. You scroll through them. You can't even remember who two of them are.`
  ]],
  [/\b(gun|knife|strap|robbed|cops?|police|sirens?)\b/i, { mor: -3 }, 'street', [
    () => `You know the sound a car makes when it slows down for no reason. Everybody from where you're from knows it.
It's nothing. It's a guy looking for a number. But you're all standing behind something, all of you, and nobody decided to.
[{f1}] "Look at us," says {f1}. {F1s}'s got half {f1p} body behind a bin. "You're on *television*, and you're behind a bin."
You laugh till it hurts. Then you go home, and you check the lock, and you check it again.
You ring your mother and ask her what she's watching. She tells you. You don't say why you rang, and she doesn't ask.`
  ]],
  // ---- work ----
  [/\b(train|practi[cs]e|gym|work ?out|extra|drills?|sprints?|weights|lift(?:ing)?(?! the| a| it)|free kicks?|finishing)\b/i, { fit: -5, mgr: 3 }, 'train', [
    () => `Everybody's gone in. The lights are on a timer and you've got forty minutes of them.
You put twelve balls on the edge of the box. The first five are rubbish. The sixth's good, and that's the one that annoys you, because you did nothing different.
[{pal}] "You're leaning," says {pal}. He's on the wall with his laces undone. "When you want it too much you lean."
You hit thirty more. Around the twentieth you stop wanting it. That's when they start going in.
The lights go off while the last one's in the air. You both stand there in the dark and wait. You hear the net.`,
    () => `Six in the morning, and the gym's so cold that the bar sticks to your hands.
It's you and the under-nineteens' keeper, who doesn't know where to look. He's got no contract after June. Everybody knows it. He's doing pull-ups like it's a hostage situation.
You spot him. He spots you. Nobody talks for an hour.
[Young keeper] "Does it get easier?" he says at the end, on the floor.
You think about lying to him.
"No," you say. "You just get more stuff to lose."
He nods. He gets back up on the bar.`,
    () => `[{kit}] "One bag," says {kit}. "One. I've got a wife."
You take three.
It's raining sideways and there's nobody to impress. That's the only time you ever really learn anything. You do the thing you're worst at, for an hour, with your wrong foot, and you'd be embarrassed if anybody saw it.
Somebody sees it. There's a light on up in the offices, and a shape at the window with a cup.
{coach} never mentions it. But on Thursday he puts you on the left, in the drill, on your wrong foot, and he watches it like he's paid for it.`
  ], { tag: 'train' }],
  [/\b(rest(?! of)|sleep|recover|massage|ice bath|chill|relax|nap|lie down|movie|netflix|play ?station|video games?|day off)\b/i, { fit: 9, mor: 2 }, 'home', [
    () => `Four degrees. You get in up to your neck and say a word that echoes.
{pal2}'s in the next one with his eyes shut. He's been in there so long that you check he's breathing.
[{pal2}] "You fight it," he says without opening them. "Everybody fights it the first two minutes. Then it's just cold."
You fight it for two minutes. Then it's just cold.
You sleep eleven hours. You wake up with the pillow stuck to your face, and for about three seconds you don't know what you do for a living.`,
    () => `Phone off. Actually off, not face down.
There's an hour where your thumb keeps going to a phone that isn't there. After that it's just a day. You watch two films about divorce. You eat toast in the bath. You look at your own feet for a while, and Christ, they're ugly, they look like somebody's dug them up.
{F1} lets {f1x} in around six, sits down on the other end of the sofa, and doesn't say one single word about football.
You turn it on at ten. There's ninety-one messages. Not one of them couldn't have waited.`
  ], { tag: 'rest' }],
  [/\b(coach|gaffer|manager|boss|staff|tactics|playing time|(?:more|my) minutes|start me|bench)\b/i, { mgr: 3 }, 'dressing', [
    () => `His door's always open about a hand's width. It isn't friendliness. It's so he can hear who's walking past.
[{coach}] "Shut it," says {coach}. "No. With you on this side."
He's got you up on the screen. Minute sixty-three. He doesn't press play. You both look at yourself, standing still, hands on your hips, with the ball forty metres away.
[{coach}] "What are you waiting for there?" he says.
You've got no answer. You had a whole speech for him, and it's gone.
[{coach}] "Good," he says. "Neither did I."`,
    () => `You catch him in the car park, with his keys in his mouth and a laptop under each arm.
"What do I have to do?" you say. "To play. Just tell me. I'll do it."
He takes the keys out of his mouth. He looks tired. You forget that they're allowed to be tired.
[{coach}] "Everybody asks me that," he says. "You know what nobody asks? What they have to *stop* doing."
You wait.
[{coach}] "Stop looking at the bench when you lose the ball," he says. "I'm not going to help you from there." He gets in the car. He winds the window down. "Nine o'clock," he says.`
  ], { tag: 'gaffer' }],
  [/\b(agent|transfer|contract|move club|leave the club|new club|raise|wages|sponsor\w*|deal|brand|endorse\w*)\b/i, { aura: 1 }, 'phone', [
    () => !ch('agent') ? `You've got nobody to ring, so you ring the club yourself. You put a clean shirt on for it. It's a phone call.
[Woman at the club] "And who's speaking for the player?" she says.
"The player."
[Woman at the club] "No, sorry, I meant who's dealing with—"
"Still him," you say.
There's a gap. You can hear her put her hand over the phone, and somebody laughs, and she doesn't.
[Woman at the club] "Good for you," she says quietly. "Get everything in writing. Even this." When there's a real offer, it'll be on your phone under Deals.` : `{agent} picks up on the first ring. That's never a good sign. It means somebody else was about to.
[{agent}] "Who have you talked to?" {agent} says.
Nobody.
[{agent}] "Keep it like that. Not your mother, not the barber, not the guy who does the barber's car. I've had a four-million deal die in a *barber's*." You hear a door shut. "Now tell me what you want. Not what's fair. What you *want*."
You tell {agent}. You surprise yourself a bit.
[{agent}] "Okay," comes the answer. "Score at the weekend. I'll do the rest." Anything real lands in the Agent app.`,
    () => !ch('agent') ? `There's a man in the hotel lobby with two phones and very good shoes. He isn't staying there.
[Man in the lobby] "I represent nobody in particular," he says. "But I know what they pay the guy next to you."
He tells you. He writes it down on a napkin, so you can see the noughts.
You look at it for a long time.
[Man in the lobby] "He's got the same goals," the man says. "He's got somebody who asks." He leaves you the napkin. He takes the pen.` : `The brand people have got a mood board. You're on it, and so's a wolf.
[Brand woman] "We love the *story*," she says. "The struggle. The street. We'd just want to lose the, uh." She waves at your neck, your friends, your general direction.
{agent}'s gone very still.
[{agent}] "Lose the what?" says {agent}.
Nobody says it. There's eleven people in the room and nobody says it.
[{agent}] "Then it's double," {agent} says, getting up. "Or you can have the wolf." Real offers come through the Agent app. This one might.`
  ], { app: 'phone', tag: 'agent' }],
  [/\b(post|insta(gram)?|tweet|selfie|livestream|go live|tiktok|caption|chirp|subtweet)\b/i, { fame: 2, aura: 1 }, 'phone', [
    () => `You type it. You take one word out. You put it back in. You press it before the sensible part of you gets home.
It's up for forty seconds before the first one. *who's this about.* Then two hundred of them, all asking who it's about.
It's not about anybody. It was about a sandwich.
By four there's a panel discussing it. A man with a very serious tie has circled one of the emojis.
[{f1}] "Take it down," says {f1}.
"Now it looks like it was about somebody."
{F1} thinks about it.
[{f1}] "Post another sandwich," {f1s} says.`,
    () => `You go live for five minutes and stay on for fifty.
It's mostly people telling you to say their name. You say their names. A guy in Manila's crying. Somebody offers you a goat, an actual goat, they send a photo of the goat.
Then you see one go past. No picture, no name, eleven followers. *my brother passed last week he watched every game. he had your poster over the bed.*
It's gone in half a second, under all the hearts.
You stop talking. You scroll back up for it, with ${compact(Math.max(700, S.fol * .03))} people watching you do it.`
  ], { app: 'phone', sp: 'post' }],
  [/\b(interview|press|media|reporter|journalist|podcast|statement)\b/i, { fame: 2, aura: 2 }, 'press', [
    () => `Eleven chairs, nine of them full. The press officer's told you three things not to say, and now they're the only three things in your head.
[Reporter] "Simple question," she says. It's never a simple question. "Are you happy here?"
If you say yes, it's a headline. If you say nothing, it's a bigger one.
"Ask me after I've eaten," you say.
You get a laugh out of it. She doesn't laugh. She writes it down, and she looks at you over her glasses for a second longer than the others, and you think: that one's going to be a problem.`,
    () => `He's got a ring light and a neck tattoo of a microphone. It's his own podcast. There's three million people on it.
[Host] "No bullshit," he says. "What do you really earn?"
"Less than you think," you say. "More than I should."
He likes that. He goes quiet and leans in, the way they do.
[Host] "And who'd you lose?" he says.
You weren't ready for it. You look at the little red light. There's a name in your mouth, and you've never said it to anybody with a camera, and you can feel how much he wants it.
"Next question," you say.`
  ]],
  // ---- things ----
  [/\b(buy|car|watch|chain|house|drip|jewel\w*|shop|shopping|shoes|sneakers|clothes|designer|fit check|outfit)\b/i, { aura: 2 }, 'street', [
    () => `They lock the door behind you, so you can shop in peace. It feels like the opposite of peace.
[Salesman] "This one chose you," he says. He's got white gloves on, for a jacket.
{F1}'s found the price. {F1s} turns the tag round so you can see it, with {f1p} thumb over the last nought, and then {f1s} takes the thumb away.
[{f1}] "That's my mom's car," says {f1}. "That's my mom's car *and* the crash."
You put it on. You look unbelievable. That's the bastard of it.
Think it over. It's in the Store app too, and there's nobody there in gloves.`,
    () => `You used to look at these through the glass. You know exactly which bit of glass. There's still a mark on the wall where you all used to sit and get moved on.
The guard's the same guard. He holds the door open for you.
He doesn't recognise you. I mean, he recognises *you*. He doesn't recognise the kid.
[Guard] "Big fan, sir," he says.
You buy something small and ugly that you don't need, and you give it to him on the way out. He'll never know why. {F1} knows why. {F1} doesn't stop laughing for two streets.`
  ], { app: 'car' }],
  [/\b(money|cash|rich|spend|broke|invest\w*|business|crypto|savings|bank)\b/i, { mor: 1 }, 'papers', [
    () => `The woman at the bank's got a private room for you now, with a bowl of mints in it.
[Banker] "So this is what you earn," she says, and draws a tall box. "This is tax. This is your agent. This is the flat, the cars, the people." The box gets smaller each time. She's got a very neat hand. "And this is how many years you'll do it for."
She draws a line. It's about as long as your thumbnail.
[Banker] "And this," she says, and she keeps drawing, off the edge of the paper and onto the desk, "is how long you're going to be alive."
You take a mint.`,
    () => `He's got a deck. Everybody's got a deck. This one's got a palm tree on it.
[Man with a deck] "Forty per cent a year," he says. "Guaranteed. Two of your team-mates are already in."
{F1}'s at the end of the table with {f1p} feet up, eating your crisps.
[{f1}] "Guaranteed by who?" says {f1}.
The man keeps smiling. It gets a bit tighter round the edges.
[{f1}] "I'm just asking," {f1s} says. "'Cause I guaranteed a guy once."
The man's got another meeting, it turns out. He leaves the palm tree.`
  ]],
  [/\b(eat|food|dinner|restaurant|breakfast|lunch|hungry|order in|takeaway|takeout)\b/i, { mor: 4, fit: -1 }, 'dinner', [
    () => `The club's got a woman who weighs your rice. She's nice about it. She's got a little scale.
So at eleven at night you're in {f1}'s car outside the only place in the city that does it right, with the seat back and grease down to your elbows.
[{f1}] "If she smells you tomorrow, I was never here," says {f1}.
You don't talk for ten minutes. You just eat, like two animals, with the windows steaming up.
[{f1}] "You remember when this was a birthday?" {f1s} says.
You remember. One portion, two forks. You'd count the pieces.`,
    () => `It's got two stars and no prices on your menu. There's something on the plate under a leaf. It's the size of a thumb. It's looking at you.
[Waiter] "The chef recommends one bite," he says.
You do it in one bite. It's incredible. It's gone. It was sixty euros.
There's nine more of them, and three hours, and you've got to know what to do with each fork, and everybody at the next table's watching to see if you do.
On the way home you stop at a petrol station and eat two sandwiches in the car, in a four-thousand-euro suit, happier than you've been all night.`
  ]],
  // ---- places ----
  [/\b(block|hood|old neighbou?rhood|courts?|cages?|the streets?|where i grew up|corner store|bodega)\b/i, { mor: 6, fans: 2, fit: -2 }, 'court', [
    () => `You go back without telling anybody. By the second corner everybody knows.
Same court. Same bent rim. Somebody's little brother's got the good spot by the fence now, and he looks you up and down.
[Kid] "Shoes off," he says. "If you're real."
You play in your socks on wet concrete, and it's stupid, those feet are half a city's Saturday. You nutmeg one of them. He nutmegs you back, and the whole fence goes off.
On the wall by the hoop there's a new name in black paint, with a date on it. You knew him. Nobody'd told you. They thought you'd seen it.`,
    () => `The guy at the shop still won't let you pay. It pisses you off, and he knows it does.
[Shopkeeper] "You owed me two-forty," he says. "From when you were eight. I'm waiting till you're *really* rich."
There's a photo of you over the till now, next to the one of his son. His son's in uniform in it. His son didn't come back.
You stand there with a carton of juice.
[Shopkeeper] "He said you were the real one," he says. "All of them out there, and he said, that one." He gives you the change you didn't have coming. "Two-forty," he says.`
  ]],
  [/\b(church|mosque|pray\w*|god|temple|faith)\b/i, { mor: 6 }, 'chapel', [
    () => `You sit at the back. You always sat at the back. It's the only room left where nobody turns round.
You don't really ask for anything. You did that when you were a kid, every night, the same list, and then you got the whole list, all of it, and now you don't know what you're supposed to say.
An old man shuffles along the row and sits down one seat away. He's got his eyes shut.
[Old man] "Knee?" he says after a bit.
"No," you say. "Just thanks."
[Old man] "Huh," he says. He opens one eye. "Most of you come for the knee."`
  ]],
  [/\b(sing|song|music|studio|guitar|rap|freestyle|album|dj)\b/i, { mor: 4, aura: 1 }, 'studio', [
    () => `You've got four lines. You've had them since you were fourteen. You say them into a microphone that costs more than your first flat, and then there's a silence with a lot of glass in it.
[Producer] "Yeah," he says through the speaker. "Yeah, yeah. So what are you like with the *feet*?"
{F1}'s crying. {F1s} has to lie down on the studio floor.
But then the guy plays it back with something under it. It isn't good. It's just true, and you sound about twelve.
"Don't put it anywhere," you say.
[Producer] "Bro," he says kindly. "Where would I put it?"`
  ]],
  [/\b(holiday|vacation|trip|travel|fly|flight|island|ibiza|dubai|miami|beach|sea)\b/i, { mor: 7, fit: -3, cash: -4000 }, 'beach', [
    () => `Three days. That's all the calendar's got. You sleep through the first one with your mouth open.
On the second you swim out until you can't hear the bar. There's nobody out there. There's no number on your back. You float with your ears under, and all you can hear's your own blood going round.
Then a pedalo comes past, very slowly, with a family of five on it.
[Man on a pedalo] "You need to shoot earlier," says the father.
"I know," you say.
[Man on a pedalo] "Just saying," he says, and they pedal off.`,
    () => `{F1} has never been on a plane where you lie down. {F1s} presses every button. {F1s} says yes to everything they come round with. {F1s}'s wearing the pyjamas.
[{f1}] "What's this cost?" says {f1}.
You tell {f1o}, and you watch {f1p} face change. You wish you hadn't.
{F1s}'s quiet for about an hour. There's sea under you, the whole way down.
[{f1}] "That's my dad's year," {f1s} says to the window. Then {f1s} holds up the little salt cellar. "I'm stealing this," {f1s} says.`
  ]],
  [/\b(walk|run|drive|street|city|alone|beach|park|outside|explore|coffee|cafe|bookshop|harbou?r)\b/i, { mor: 4 }, 'street', [
    () => `Hood up, cap down, glasses on. You look exactly like somebody famous who doesn't want to be recognised.
You get about nine hundred metres.
But it's nine hundred good metres. Somebody's frying onions. Two people are breaking up in a doorway, quietly, holding hands. A guy on a scaffold's singing something filthy.
Then a boy drops his ice cream, points at you, and forgets how to talk.
You buy him another one. By the time you've paid there's a queue behind you, and it's not for ice cream.`,
    () => `You drive at night. No music, no phone, just the ring road, round and round it. It's the only thing they can't put a vest on you for.
At a red light there's a taxi next to you. The driver looks over. He looks again. His window comes down.
[Taxi driver] "Saturday," he says. "Are we winning or not? I've got money on it."
"How much?"
He tells you. It isn't a lot. You can see from the car that it's a lot.
The light goes green, and neither of you goes.
"We're winning," you say. And now you've got to drive home with that.`,
    () => `The café on the corner's got four tables, and the owner's decided that you're not special. He's told everybody.
[Café owner] "You took your eye off him," he says and puts the coffee down so it spills. "Second goal. I saw it from *here*."
He's right. You did.
[Café owner] "My son does that," he says. "He's six."
You leave too much money under the cup. He runs down the street after you with it, in his apron, shouting, furious, until you take it back.`
  ]],
  // ---- the room ----
  [/\b(prank|joke|wind ?up|mess with|troll)\b/i, { team: 5, mor: 4, mgr: -1 }, 'dressing', [
    () => `It takes you, {pal2}, two rolls of cling film and a man from the kitchen. By nine o'clock {pal}'s car's a parcel.
He comes out. He walks round it once. He's got his keys in his hand and a flight to catch.
Forty people are lying on the floor of the canteen, below the windows, trying not to breathe.
He doesn't shout. He gets his phone out and takes a photo. Then he looks up at the building, along every window, slowly, and he holds up one finger.
[{pal2}] "Oh, no," {pal2} whispers. "He's going to be *patient* about it."`
  ]],
  [/\b(team|boys|lads|squad|team-?mates?|dressing room|captain)\b/i, { team: 5, mor: 2, cash: -500 }, 'dinner', [
    () => `You pay. That's the rule when you're the one who asks. Twenty-two come, which is good, and four don't, which everybody notices.
It's loud, then it's louder, then somebody starts a story about a bus in the snow that they've all heard fifty times, and they all do the voices.
Late on, {pal} moves down and sits next to you.
[{pal}] "First year I was here I didn't say one word till Christmas," he says. "Nobody told me. I thought everybody hated me." He turns his glass round. "So I'm telling you."
He doesn't say telling you what. He puts his napkin down and goes home to his kids.`,
    () => `There's a new kid in the corner with his boots still in the box. He's been sitting there for ten minutes, because he doesn't know which peg's free and he's scared to ask.
Nobody's being a dick about it. They just haven't seen him. That's worse, you remember that.
"That one," you say. "The guy who had it went to Italy."
He says thank you about six times. He's got a stammer. He's *quick*, though, you saw him on Tuesday. He plays where you play.
[{pal2}] "You know he's after your shirt," {pal2} says afterwards, not moving his lips.
Yeah. You know.`
  ]],
  [/\b(goal|score|match|game|screamer|banger|hat ?trick|win|trophy|goat|best|champion|legend|dream|ballon)\b/i, { mor: 3, aura: 2 }, 'dressing', [
    () => `You say it out loud, with one sock on. Which corner. Which foot. What you're going to do afterwards, and in front of who.
It goes quiet. It isn't a nice quiet.
[{pal}] "Say it again," says {pal}.
You say it again.
He's taping his ankle. He finishes taping it. He takes his time.
[{pal}] "Then make the run early," he says. "I'm not going to look for you. I'm just going to put it there. And if you're not there, I'm going to tell people about this."`,
    () => `[{f1}] "The best," says {f1}. "Like, the *best* best. That's what you want."
You're on the roof with your feet over the edge and a bag of something between you.
"Is it stupid?"
{F1s} thinks about it properly. A siren goes by, eight floors down.
[{f1}] "Name me one of them that's happy," {f1s} says.
You think about it. You go through them, one by one. It takes a while.
[{f1}] "That's what I'm saying," says {f1}. "I'll still wear the shirt, though."`
  ], { app: 'goal' }]
];
// Somebody by name, when nothing else in the text says what you do together.
const WITHF = [
  c => `[${c}] "What do you want?" says ${c}.
Nothing. You just wanted to see who picked up.
[${c}] "It's Tuesday," ${c} says. "You never ring on a Tuesday. Who died?"
Nobody died. You drive over. You sit on the front step with your backs against the door, and the step's smaller than it used to be. ${c} tells you about work, and a leak, and a woman at the bank, and doesn't ask you for one single thing.
It takes you an hour to notice. You could cry.`,
  c => `You've known ${c} so long that you argue in shorthand.
[${c}] "Don't do the voice," says ${c}.
"What voice?"
[${c}] "The interview voice. 'We take it game by game.' I asked you if you wanted *fries*."
You didn't know there was a voice. Now you hear it, and you can't stop hearing it. You spend the rest of the night saying things to ${c} in it, about the ketchup, about the weather, until there's Coke coming out of somebody's nose.`,
  c => `[${c}] "Can I say something?" says ${c}. "And you don't get to be famous about it."
You wait.
[${c}] "You didn't ask about my mom," ${c} says. "She was in for four days. I texted you. You sent a thumb."
You look. You scroll up, and there it is. It's a thumb.
There's nothing you can say. You say it anyway, badly, and ${c} lets you get all the way to the end of it.
[${c}] "She's fine," ${c} says. "She asked how *you* were."`,
  c => `${c} drives. ${c} always drives, it's a pride thing. The heating's stuck on and the window's held up with a fork.
You go nowhere, for hours. You go past the school, and the place where the pitch was, it's flats now. You go past the corner, and you both stop talking till you're past it.
[${c}] "You ever think about if it was me?" says ${c}. "If I'd been the one with the feet?"
"All the time," you say.
[${c}] "I'd have been *awful*," ${c} says. "I'd have bought a tiger."`
];
const ANY = [
  () => `So you do it. You've never once been able to leave a thing alone.
[{f1}] "Is this for real, or are you bored?" says {f1}.
Both. It's usually both.
It goes a bit wrong, then a lot wrong, and then somebody you've never met helps you fix it and doesn't ask who you are. You'd nearly forgotten that people do that.
[{f1}] "Nobody's going to believe this one," {f1s} says on the way home.
"Then don't tell it."
{F1s}'s already typing.`,
  () => `It takes all afternoon. It isn't what you thought it'd be, and it costs you a shirt.
There's one minute in the middle of it, though. You couldn't say what was so good about it. The light was nice. Nobody was holding a phone.
[Mom] "Where are you?" she says when you ring. "You sound like you're somewhere."
"I'm somewhere," you say.
[Mom] "Stay there a bit," she says.`,
  () => `By lunch the whole training ground knows, and none of them know it right. In one version there's a lawyer in it. In another one you cried.
[{pal2}] "So which is it?" says {pal2}.
"The one with the lawyer."
He nods slowly. He's going to tell everybody. He's going to add a second lawyer.
You put your boots on. It was honestly about ten minutes long, and it was the best part of your week.`,
  () => `You don't tell anyone, and that's most of the fun. There's so little left that's only yours.
{coach} looks at you a second longer than usual next morning.
[{coach}] "Something's different," he says.
You shrug. He looks at your legs, your eyes, your boots. He's looking for a hangover, and he can't find one.
[{coach}] "Whatever it is," he says, "don't tell the others."`
];
// You put something to somebody's face: "Dame owes me money", "my cousin lied to me".
const WITHN = [
  (c, q) => `*${q}.* You've been carrying that sentence round all week, and it's got heavier.
You say it in the car, looking straight ahead, because that's the only way either of you can talk.
[${c}] "Who told you that?" says ${c}. That isn't a no.
You go through two sets of lights.
[${c}] "Okay," comes from the other seat. "Okay. I was going to tell you on Sunday."
And then you hear it, all of it. It's smaller than you'd thought, and it's worse, and you turn the engine off for the end.`,
  (c, q) => `*${q}.* You type it. You don't send it. You drive over there instead, because you've got one friendship left that isn't mostly in your phone.
[${c}] "You drove," says ${c}, in the doorway. "Shit. It's serious."
You say it standing up. It takes about nine seconds, and then it's just in the room, with the two of you.
[${c}] "Yeah," says ${c}. No excuse. You'd got an answer ready for the excuse. "Yeah. That's fair."
There's a long bit where nobody knows what to do with their hands. Then there's coffee. It isn't fixed. But it's got a cup.`
];
// You said something out loud, in quotation marks.
const SAID = [
  () => `It goes very quiet. There's a tap running somewhere, and nobody goes to turn it off.
[{pal2}] "Say that again," says {pal2}, "but say it to *him*." He nods past you.
You don't turn round straight away. You already know who's in the door.
[{coach}] "I heard it the first time," says {coach}.
He holds the door open for you with one arm. You've got about six metres to decide if you still mean it. You still mean it.`,
  () => `[{f1}] "You practised that," says {f1} afterwards.
You didn't practise it.
[{f1}] "You practised it in the *mirror*. You did the pause. You had a whole fucking pause in it."
You might've done the pause.
Somebody filmed it, of course. Somebody always films it. By midnight it's got a beat under it, and it's honestly pretty good.`,
  () => `You hear it come out of you, and for a second you think somebody else said it.
Nobody laughs. That's how you know.
[{kit}] "Well," says {kit} in the end, to the socks. "It took you long enough."`
];
const HUSH = [
  () => `You don't say anything. You just let it sit there, and you look at him.
It's amazing what people will put into a silence.
[{pal2}] "What?" says {pal2}. You haven't moved. "What? I didn't mean it like *that*." You drink some water. "Okay, fine, I did say it. But I only said it to two people."
You hadn't heard about it. You hadn't heard about any of it.
You nod, slowly, like you'd known since Tuesday.`,
  () => `You've got the perfect answer. You've got it right there, behind your teeth. It'd finish him.
You swallow it. It goes down like a stone.
[{f1}] "You didn't say anything," says {f1} in the car. {F1s} can't believe it. "You just *stood* there."
"Yeah."
[{f1}] "That was so much worse for him," says {f1}.`
];
const SMALL = {
  hi: [() => `[{f1}] "{@hi}," says {f1}.
And that's it, that's the whole conversation. You've known each other so long that it covers everything.
Then {f1s} puts {f1p} feet up on your table, and neither of you says a word for an hour. It's the best hour of the week.`,
    () => `[{kit}] "Morning," says {kit}. He looks at you, and then he looks at his watch, and then at you again. "What did you do?"
You didn't do anything. You said hello.
[{kit}] "Nobody says hello at this hour," he says. "They want something, or they've done something." He holds out a coffee, though. It was already in his hand. It's got your number on the lid.`],
  ok: [() => `[{kit}] "Who are you talking to?" says {kit}.
You'd been having the argument in the shower, the one from Tuesday, and you'd just got to the good bit.
[{kit}] "Did you win?"
You were winning.
[{kit}] "Everybody wins in there," he says. "It's the echo."`,
    () => `One word. You send it, and you watch it sit there on its own.
[{f1}] "who are you mad at," says {f1}. It comes in four seconds.
You're not mad at anybody.
[{f1}] "that was a FULL STOP," says {f1}. "you put a full stop. i'm coming over"`]
};
// Words in quotation marks are what you say out loud, so they are spoken in the scene.
const spoken = t => { const m = /["“]([^"”]{3,160})["”]/.exec(t) || /\b(?:say|tell (?:him|her|them|everyone|everybody|the \w+|\w+))\s+(?:that\s+)?(i .{3,120})$/i.exec(t); if (!m) return ''; const s = m[1].trim(); return `[${first()}] "\u2063${s[0].toUpperCase() + s.slice(1).replace(/\bi\b/g, 'I')}${/[.!?]$/.test(s) ? '' : '.'}"\n`; };
const ASHOT = { dressing: 'dressing', train: 'train', bus: 'bus', street: 'street', physio: 'physio', phone: 'bus', dinner: 'dinner', press: 'press', party: 'party', pent: 'pent', court: 'court', chapel: 'chapel', studio: 'studio', beach: 'beach', papers: 'papers', classroom: 'classroom', gym: 'boxing' };
// The scene for a tag that other rules ask for: extra training, a real rest.
const actText = tag => { const a = ACT.find(x => x[4]?.tag === tag); return fresh1('ac_' + tag, a[3])(); };
function offline(t) {
  const w = whoIn(t), cr = crewL(); CRX.id = w && cr.includes(w) ? w.id : cr.length > 1 ? cr[hsh(t + S.story.length) % cr.length].id : ''; try { offl1(t, w); } finally { CRX.id = ''; }
}
function offl1(t, w) {
  const q1 = asked(t); if (q1) return tell(tf(q1), null, null, { fx: fx({ mor: 1 }), bg: 'dressing' });
  const tt = t.trim().replace(/[.!…]+$/, ''), qt = /["“][^"”]{3,}["”]/.test(t), wn = w && !w.grp && !isRealC(w) && w.n.split(' ')[0], say1 = (x, o) => tell(spoken(t) + tf(x), null, null, o);
  const small = /^(?:yo+|hey+|hi+|hello|sup|what'?s (?:up|good)|wsg|hola|klk|ayo|wagwan)(?: \w+)?$/i.test(tt) ? 'hi' : /^(?:no+|nah|yes|yeah|yep|ok(?:ay)?|sure|fine|maybe|whatever|lol|haha\w*|wow|damn|bruh|bro|why|really|true|facts|bet|cool|nice|good|great|thanks?)$/i.test(tt) ? 'ok' : ''; if (small) return say1(fresh1('sm' + small, SMALL[small])(), { fx: fx({ mor: 1 }), bg: small === 'hi' ? homeBG() : 'dressing' });
  if (/^(?:i |we |just |i just )?(?:say nothing|don'?t say (?:anything|a word)|do nothing|stay (?:quiet|silent)|keep (?:quiet|my mouth shut)|ignore (?:him|her|them|it|that|this)|walk away|shrug)\b/i.test(tt)) return say1(fresh1('hush', HUSH)(), { fx: fx({ aura: 2 }), bg: 'dressing' });
  if (wn && new RegExp('^(?:my \\w+ )?' + nzz(wn).replace(/\W/g, '') + "(?:'s| is| has| was| owes| keeps| wants| said| told| did| does\\w*| won't| lied| stole| left| never| always| needs| acts| looks| talks| talked| took| broke| hates| cheated| forgot| ruined)\\b", 'i').test(nzz(tt))) { const q = trust(w.id, 1, 'You said it to their face'); return say1(fresh1('wn', WITHN)(wn, cap1(tt)), { fx: fx({ mor: -1, aura: 1 }).concat(q ? [q] : []), bg: 'ride', x: [{ k: 'who', id: w.id }] }); }
  // A soft match ("the team", "a walk") gives way to what you said in detail. A hard one (a fight, the police) never does.
  const ec = echoed(t), byW = { gaffer: 'gaffer', agent: 'agent', love: 'love' }[w?.id], hit = ACT.find(a => a[0].test(t) && (!a[4]?.c || a[4].c())) || byW && ACT.find(a => a[4]?.tag === byW && (!a[4].c || a[4].c())), soft = hit && /^\/\\b\((?:mom|kids|fans|buy|money|eat|walk|holiday|team|goal|block|sing)\b/.test(String(hit[0])), long = ec && inf1(t).split(' ').length > 7 && soft, m = hit && !long ? hit : null, ai = ACT.indexOf(m), had = (S.acd = S.acd || []).includes(ai); if (m && !had) S.acd.push(ai);
  if (qt && !m) return say1(fresh1('said', SAID)(), { fx: fx({ aura: 2 }), bg: 'dressing' });
  const f1 = (!m && !ec || /^(?:i(?:'m|’m| am| feel| was| have been)|feeling|im|so|i miss|i hate)\b/i.test(tt)) ? felt(t) : null; if (f1) return say1(f1.t, { fx: fx(f1.fx), bg: 'dressing' });
  const pers = !m && wn && !/^(mom|agent|gaffer|love)$/.test(w.id), out = [];
  let x = pers ? fresh1('wi', WITHF)(wn) : !m && ec ? ec : !m && !inf1(t) ? fresh1('hear', HEAR)() : (m && (!had || m[3].length > 1) ? fresh1('ac' + ai, m[3]) : fresh1('any', ANY))();
  const sp = m?.[4]?.sp; if (/\bbet\b/i.test(t) && /\b(goals?|score|hat ?trick|assists?|win)\b/i.test(t) && !S.bet) { const g = clamp(+(/(\d)\s*(goal|g\b)/i.exec(t)?.[1] || { two: 2, three: 3, hat: 3 }[/two|three|hat/i.exec(t)?.[0]?.toLowerCase()] || 1), 1, 4); S.bet = { g, t: numw(g) + (g > 1 ? ' goals' : ' goal') + ' next match', cost: 5e3 * g }; x = `You say it in front of all of them, with one sock on. The room goes quiet, and then it goes the opposite of quiet.\n[{pal}] "Write it down," says {pal}. "Somebody write that down."\nIt goes on the tactics board, over the pressing triggers, with a date and two witnesses. If you do it, they're buying. If you don't, it's you, for all of them, and the staff, and {kit}'s bringing his wife.\nThe bet: ${S.bet.t.toLowerCase()}.`; }
  if (sp === 'post') post(pick(['city', 'train', 'goal']), t.replace(/^(i )?(post|tweet)( a| an| that)?/i, '').trim().slice(0, 100) || 'no caption');
  const e = m ? m[1] : pers ? { mor: 4 } : { mor: 2 }, fxs = fx(e), tr = m?.[4]?.tr; if (tr && ch(tr[0])) { const q = trust(tr[0], tr[1]); if (q) out.push(q); } if (pers) { const q = trust(w.id, 4, 'You made time'); if (q) out.push(q); }
  const bg = ASHOT[m ? m[2] : 'street'] || homeBG(); say1(x, { fx: fxs.concat(out), shot: bg, bg, x: pers ? [{ k: 'who', id: w.id }] : undefined }); if (m?.[4]?.news) paper(tf(m[4].news[0]), tf(m[4].news[1]));
}
