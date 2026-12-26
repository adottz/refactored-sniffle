// Road to GOAT: long scenes with real choices. Each one is a small tree: t the prose, o the answers [label, effects, trust, next], x what follows.
// A line that starts with [Name] is spoken by that person and shows their picture.
const CITYL = `Real Madrid|Madrid|Chamberí|the Retiro;Atlético Madrid|Madrid|La Latina|Madrid Río;Barcelona|Barcelona|Gràcia|the Barceloneta sand;Espanyol|Barcelona|Poblenou|the Barceloneta sand;Arsenal|London|Islington|the canal;Chelsea|London|Fulham|the river;Tottenham|London|Crouch End|the marshes;West Ham|London|Hackney|Victoria Park;Crystal Palace|London|Dulwich|the park;Fulham|London|Fulham|the river;Brentford|London|Chiswick|the river;Manchester City|Manchester|Ancoats|the canal;Manchester United|Manchester|the Northern Quarter|the canal;Liverpool|Liverpool|the Baltic Triangle|the docks;Everton|Liverpool|Bold Street|the docks;Newcastle United|Newcastle|Ouseburn|the quayside;Aston Villa|Birmingham|the Jewellery Quarter|the canal;Leeds United|Leeds|Headingley|the canal;Inter|Milan|Navigli|the canal;AC Milan|Milan|Brera|Parco Sempione;Juventus|Turin|San Salvario|the Po;AS Roma|Rome|Trastevere|the Tiber;Lazio|Rome|Monti|the Tiber;Napoli|Naples|the Spanish Quarter|the seafront;Fiorentina|Florence|Oltrarno|the Arno;Bayern Munich|Munich|Glockenbach|the Isar;Borussia Dortmund|Dortmund|Kreuzviertel|the canal;Bayer Leverkusen|Cologne|the Belgian Quarter|the Rhine;Paris Saint-Germain|Paris|the Marais|the Seine;Marseille|Marseille|Le Panier|the old port;Lyon|Lyon|Croix-Rousse|the Rhône;Benfica|Lisbon|Alfama|the Tagus;Sporting CP|Lisbon|Bairro Alto|the Tagus;FC Porto|Porto|Ribeira|the Douro;Ajax|Amsterdam|De Pijp|the canal;Inter Miami|Miami|Wynwood|South Beach;Galatasaray|Istanbul|Karaköy|the Bosphorus;Fenerbahçe|Istanbul|Moda|the Bosphorus;Sevilla|Seville|Triana|the river;Real Betis|Seville|the Alameda|the river;Valencia|Valencia|Ruzafa|the old riverbed;Villarreal|Vila-real|the old town|the orange groves`.split(';').reduce((o, l) => { const a = l.split('|'); o[a[0]] = a.slice(1); return o; }, {});
const cityX = () => CITYL[S.club] || ['the city', 'the old town', 'the river'], CT = () => cityX()[0], NB = () => cityX()[1], WK = () => cityX()[2];
const nm1 = id => (ch(id)?.n || (id === 'agent' ? S.pals?.[0] && sn(S.pals[0]) : 0) || 'Mom').split(' ')[0], PRN = id => { const c = ch(id), f = c ? FCE(picOf(c))?.[0] !== 'm' : true; return f ? { s: 'she', S: 'She', o: 'her', p: 'her', P: 'Her' } : { s: 'he', S: 'He', o: 'him', p: 'his', P: 'His' }; };
const pal = () => sn(S.pals[0]), opN = () => { const f = nextFixtures(1)[0]?.f; return f ? tname(f.h === (f.nat ? S.p.nat : S.club) ? f.a : f.h) : 'the next one'; }, bigNext = () => { const f = nextFixtures(1)[0]?.f; return f && bigOne(f); };
const homeT = () => S.p.home || 'your old street', KITMAN = () => nmNew(DATA.lgNames[lgOf(S.club)] || 'en').split(' ')[0];
// Nobody in your world shares a first name with somebody else you know.
const nmFree = f => { const z = nzz(f), o = x => x && nzz(x.split(' ')[0]) === z; return !(/^(pilar|milo|benny|elsa|dario|elias|marguerite|tomas|anton)$/.test(z) || o(S.p.n) || o(S.kmn) || (S.chat || []).some(c => o(c.n)) || Object.values(S.npc || {}).some(x => o(x.n))); };
const FEMN = Object.fromEntries(`en~Grace Ellie Poppy Naomi Ruby Hazel Imogen Tessa Bridget Maeve;es~Valeria Lucía Carmen Marisol Pilar Noelia Rocío Inés Ximena Daniela Paloma Consuelo;pt~Beatriz Larissa Inês Teresa Jussara Marlene Catarina Luana Rosângela Matilde;it~Chiara Giulia Ornella Caterina Silvia Donatella Martina Rosalba Ilaria Mirella;de~Hannah Lena Greta Ute Marlene Frieda Annika Sabine Johanna Katrin;fr~Camille Inès Margaux Solène Aïcha Mireille Clémence Nadège Élodie Yasmine;nl~Sanne Fleur Marijke Lotte Anouk Femke Ineke Roos Saskia Jolanda;tr~Elif Zeynep Defne Ayşe Selin Gülay Nermin Melis Derya Sevgi;ar~Layla Noura Salma Hanan Rania Samira Yasmin Dalal Amal Zineb;wa~Efua Aminata Adaeze Fatou Ama Ngozi Mariama Abena Khady Folake;no~Ingrid Sigrid Astrid Maja Solveig Tuva Freja Elin Karin Marit;sl~Ivana Katarzyna Milena Olena Jelena Zuzana Danica Marta Vesna Agnieszka;gr~Eleni Katerina Despina Sofia Noa Ioanna Maria Zoe Vasiliki Anna;jp~Yuki Aiko Hana Sakura Emi Naoko Haruka Michiko Rin Mei;kr~Ji-woo Soo-jin Min-seo Hye-jin Eun-ji Yuna Seo-yeon Mi-sook;as~Putri Linh Ananya Mai Dewi Nisa Priya Siti Thuy Kavya`.split(';').map(l => { const [k, v] = l.split('~'); return [k, v.split(' ')]; })), FEMS = new Set();
const isFemN = f => { if (!FEMS.size) Object.values(FEMN).flat().forEach(n => FEMS.add(nzz(n))); return FEMS.has(nzz(f)); };
function nmNew(nm, nat, g) { let n = ''; for (let i = 0; i < 60; i++) { n = genName(nm); if (g === 'f') n = pick(FEMN[nm] || FEMN.en) + ' ' + n.split(' ').slice(1).join(' '); const f = n.split(' ')[0]; if (nmFree(f) && !(nat && nat !== 'ESP' && f === 'Iker')) break; } return n; }
// The room before anything is said. One is added in front of the short events so they land somewhere real.
const AIR = {
  dressing: ['Steam from the showers, tape on the floor, three songs playing at once from three different phones. Somebody has hung a wet towel over your name.', 'The dressing room after training: mud drying on the tiles, the physio shouting a surname, a tub of protein with a spoon standing up in it.', 'Boots knock together in the bin by the door. The kit man is folding tomorrow before today has finished.', 'It is loud in here in the way only a good week is loud. Your shirt hangs under the light with the collar turned the wrong way.'],
  train: ['Sprinklers are still ticking over the far pitch. The grass smells cut and cold and the cones throw long shadows.', 'Grey morning, breath in the air, twenty-two pairs of studs on the concrete path. The goalkeepers have been out since eight.', 'The session is done and the sun is low behind the stand. Nobody has gone in yet, which is how you know it was a good one.', 'Wind comes across the training pitches sideways. Balls roll on their own. The coach likes days like this.'],
  bus: ['The motorway slides past in orange stripes. Half the bus is asleep with their mouths open and somebody at the back is losing at cards.', 'Rain runs sideways along the window. Your headphones are on with nothing playing.', 'Row nine, left side, your seat. The heater is too hot on your ankle and nobody has ever worked out how to turn it down.'],
  home: ['The flat is quiet. One lamp, one plate in the sink, the television on with the sound off.', 'Your kitchen at night: the hum of the fridge, a bowl of keys, the city blinking on the other side of the glass.', 'You have been home for an hour and still have your jacket on.'],
  street: ['It has rained and the street has kept the lights. Scooters hiss past. A bar door opens, lets out a chorus, and closes again.', 'The market is packing up. Oranges in crates, a man hosing the pavement, somebody whistling the club song slightly wrong.', 'Hood up, cap down, and it works for about four hundred metres.'],
  physio: ['The treatment room smells of eucalyptus and old carpet. A machine clicks on your thigh every two seconds.', 'White light, paper on the bed, a skeleton in the corner wearing the club scarf.'],
  phone: ['Your phone moves across the table on its own. Then again. Then it falls off.', 'Twelve unread, then thirty, then you stop counting and turn it face down. It keeps buzzing against the wood.'],
  dinner: ['Candles, low ceiling, a waiter who pretends not to know who you are and gives you the good table anyway.', 'The restaurant is the size of a corridor. Bread lands on the table before you have sat down.'],
  press: ['Forty chairs, one table, a wall of sponsor logos and that small red light. The room goes quiet in the wrong order, back row last.', 'The microphones lean towards you like plants. Somebody is still typing the last answer.']
};
const EVBG = { bet: 'dressing', late: 'home', extra: 'train', brand: 'phone', kid: 'train', love: 'home', rumour: 'phone', gaffer: 'train', veteran: 'dressing', party: 'dressing', hood: 'phone', loss: 'home', hater: 'phone', capt: 'dressing', free: 'train', invest: 'phone', doc: 'phone', rest: 'physio', rival: 'press', crossbar: 'train', song: 'dressing', rank: 'bus', tactic: 'dressing', chef: 'dressing', debut2: 'home', lang: 'home', boot: 'dressing', agentcall: 'phone', mentor: 'train', shirtfight: 'train', reserves: 'train', latetext: 'home', keeperbet: 'train', nutmeg: 'train', swap: 'dressing', nick: 'phone', roomie: 'bus', momcooks: 'home', letter: 'dressing', dinnerclash: 'phone', sleep: 'physio', mural: 'phone', pod: 'street', derby: 'street' };
const AIRP = { dressing: 'dressing', train: 'train', bus: 'bus', home: 'pent', street: 'street', physio: 'physio', phone: 'bus', dinner: 'dinner', press: 'press' };
const air = k => fresh1('air' + k, AIR[k]);

const SCENES = [
  // ---------- love ----------
  { id: 'goodbye', who: 'love', tg: /see|visit|go to|meet|last time|goodbye/i, bg: 'pent', w: 'Late evening', c: () => ch('love'), t: () => { const p = PRN('love'); return `The car drops you two streets early because you asked it to. ${NB()} is still warm from the day. Somebody is frying garlic behind an open window, a dog barks once and gives up, and you walk the last part with your hands in your pockets like a person nobody photographs.

${nm1('love')} opens the door in an oversized shirt with the sleeves pushed up. It is one of yours. ${p.S} looks at you for a long second, at the club jacket, at the bag you forgot to leave in the car.

[${nm1('love')}] "You came straight from training. You smell like grass and somebody else's shampoo."

The flat is small and full of lamps. There are two bowls on the table already, so ${p.s} knew. On the counter ${p.p} phone lights up with your own face on a sports page, and ${p.s} turns it over without looking at it.`; }, o: [
    ['Take the bowl and sit on the floor with your back to the sofa', { mor: 4 }, 4, { t: () => { const p = PRN('love'); return `You eat with the balcony door open. ${p.S} tells you about ${p.p} week: the neighbour who plays trumpet, the boss who says "circle back", the plant that is either dying or resting. You realise you have not talked about football for forty minutes. You realise ${p.s} did that on purpose.

Down in the street a group of kids goes past singing your song. The one with your name in it. Neither of you says anything until the end of the verse.

[${nm1('love')}] "Does it ever feel like they are singing about some other person?"

${p.S} asks it lightly, but ${p.s} has put the spoon down to hear the answer.`; }, o: [
      ['"Every time. Then I come here and it is me again."', { mor: 6 }, 7, { t: () => { const p = PRN('love'); return `${p.S} does not answer. ${p.S} puts ${p.p} head on your shoulder and leaves it there, heavy and real, and you watch the lights on the hill go out one window at a time.

Around one in the morning you should go. You both say so. You say it again at half past one. When you finally stand by the door with your shoes in your hand, ${p.s} fixes the collar of your jacket with two fingers, slowly, like it matters how you look on an empty street.

[${nm1('love')}] "Go be famous. Text me when you are in."`; }, x: { msg: ['love', 'you left your watch here. I am wearing it. it is mine now'], fact: () => `${nm1('love')} asked if the songs feel like they are about someone else` }, why: 'Two hours with nobody asking for a photo' }],
      ['"No. I love it. I want them louder."', { aura: 3, mor: 3 }, 1, { t: () => { const p = PRN('love'); return `That makes ${p.o} laugh, properly, head back.

[${nm1('love')}] "At least you are honest. Most people would have said something humble and I would have had to pretend."

${p.S} throws a cushion at you. You catch it and bow to the balcony. Down below, one of the kids looks up, sees a shape in the window, and you hear it start: is that, no, it cannot be, it IS. You pull the curtain. You are both on the floor, crying with laughter, whispering shut up at each other while a chant starts under the window.

You leave by the back stairs at midnight with the hood up and a tupperware box under your arm.`; }, x: { tw: ['I SWEAR ON MY LIFE he is in the building opposite my cousin. he closed the curtain. we sang for ten minutes', 1], fact: () => `Fans once sang under ${nm1('love')}'s window` }, why: 'You laughed until it hurt' }]
    ] }],
    ['"I only have an hour. They are flying us out at six."', { mgr: 2, mor: -1 }, -4, { t: () => { const p = PRN('love'); return `${p.S} nods as if ${p.s} had already counted it. The second bowl goes back in the oven.

[${nm1('love')}] "An hour. Okay. Then we are not going to spend it being sad about the hour."

So you do it fast. You dance badly in the kitchen to half a song. ${p.S} makes you taste something and asks what is missing and you say salt and ${p.s} says wrong, it was love, and it was definitely salt. At the fifty-minute mark ${p.s} goes quiet and holds on to the front of your jacket with both hands.

[${nm1('love')}] "Tell me this gets easier, or tell me it doesn't. Just do not tell me 'we will see'."`; }, o: [
      ['"It does not get easier. I am still coming back every time."', { mor: 5 }, 8, { t: () => { const p = PRN('love'); return `${p.S} breathes out, long, against your neck.

[${nm1('love')}] "That. That is all I wanted. Somebody who does not sell me something."

The driver flashes his lights once in the street. ${p.S} walks you down barefoot, four floors, and stands in the doorway with ${p.p} arms crossed against the cold until the car turns the corner. You know because you watched through the back window the whole way.`; }, x: { msg: ['love', 'safe flight. score for me. or don\'t, but look handsome doing it'] }, why: 'The truth went down better than a promise' }],
      ['"We will see." You hear it as it leaves your mouth', { mor: -5 }, -8, { t: () => { const p = PRN('love'); return `The hands let go of your jacket. It is a small movement and you feel it all the way down the stairs.

[${nm1('love')}] "Goodnight, number ${S.p.num}."

${p.S} has never called you by the number before. In the car you write four messages and delete four messages. The driver has the radio on low, two men arguing about whether you should start on the left. You ask him to turn it off.`; }, x: { msg: ['love', 'home?'], fact: () => `You told ${nm1('love')} "we will see" and it hurt` }, why: 'The wrong three words' }]
    ] }]
  ] },
  { id: 'fight', who: 'love', tg: /fight|argue|sorry|apolog|mad|angry/i, bg: 'car', w: 'After midnight', c: () => ch('love') && S.fame > 24, t: () => { const p = PRN('love'); return `You are parked outside ${p.p} building with the engine off. The windows have fogged at the edges. There is a photo going round tonight: you, a rooftop, a stranger leaning in to say something in your ear because the music was loud. That is all it was. It has forty thousand likes.

${nm1('love')} is in the passenger seat looking straight ahead at a parked van.

[${nm1('love')}] "I am not angry about the photo. I know what music sounds like. I am angry because I found out where you were from an account called Goal Daddy."

A tram goes by and lights up both your faces. ${p.S} has been crying, earlier, not now.`; }, o: [
    ['"You are right. I should have called you before I went in."', { mor: 2 }, 7, { t: () => { const p = PRN('love'); return `${p.S} turns round for the first time.

[${nm1('love')}] "Say it again, but slower, I want to enjoy it."

There it is, one corner of a smile. You say it again slower. ${p.S} wipes a circle clear on the window with ${p.p} sleeve and draws a tiny goal in the fog next to it, two posts and a bar, and then a stick person missing from a metre out.

[${nm1('love')}] "That is you tonight. Tomorrow you can have another go."`; }, x: { msg: ['love', 'I have unfollowed Goal Daddy. for my health.'], fact: () => `${nm1('love')} wants to hear things from you first, not from an account` }, why: 'You owned it before you explained it' }],
    ['"It is my job to be seen. You knew that."', { aura: 2, mor: -6 }, -10, { t: () => { const p = PRN('love'); return `You can hear how it sounds. The keys, the leather, the watch on your wrist.

[${nm1('love')}] "No. It is your job to kick a ball. The rest you started doing because you like it."

${p.S} says it without heat, which is worse. The door opens, cold air comes in, and ${p.s} leans back down before closing it.

[${nm1('love')}] "Call me when you want to talk and not when you want to win."

The light on the second floor goes on. You sit there until it goes off again.`; }, x: { fact: () => `You and ${nm1('love')} had a real fight about the photo` }, why: 'You won the sentence and lost the night' }],
    ['Say nothing. Start the car and drive the two of you up the hill', { mor: 3 }, 4, { t: () => { const p = PRN('love'); return `${p.S} does not ask where. You climb past the last bus stop, past the water tower, to the place where the road just ends and the whole of ${CT()} lies there like spilled sugar.

You sit on the warm bonnet. It takes ten minutes for anybody to speak.

[${nm1('love')}] "Which one is the stadium?"

You point. A dark oval, one red light on the roof for the planes.

[${nm1('love')}] "It looks so small from here." And then, a little later: "Good."`; }, x: { msg: ['love', 'next time the hill first, then the rooftop'], fact: () => `You and ${nm1('love')} have a hill above ${CT()}` }, why: 'Some things go better without words' }]
  ] },
  { id: 'mommeets', who: 'love', tg: /meet.*(mom|family)|introduce/i, bg: 'kitchen', w: 'Sunday, two o\'clock', c: () => ch('love') && ch('mom'), t: () => { const p = PRN('love'); return `Mom has been cooking since yesterday. There are eleven dishes for three people and she keeps apologising that there is not more. Steam on the windows, the good tablecloth, the radio on the station she only turns off for funerals.

${nm1('love')} stands in the doorway holding flowers in one hand and a cake in the other, with no hand left to shake.

[Mom] "So this is the one. Come here. You are too thin. Both of you are too thin. Sit."

You look at ${nm1('love')}. ${p.S} looks at you. Under the table a foot finds your ankle and presses once: help.`; }, o: [
    ['Let Mom bring out the baby photos', { mor: 5 }, 5, { t: () => `It is a shoebox. It has always been a shoebox. You at four in a bin bag because it was the only waterproof thing in the house. You at seven, no front teeth, holding a trophy for fair play and furious about it.

[${nm1('love')}] "Why are you crying in every single one?"

[Mom] "Because in every single one it was time to go home."

They look at each other and you see it happen, the exact second they become a team. By the time you come back with the coffee they are on the stories you made her swear never to tell, and nobody moves over to let you sit.`, x: { msg: ['mom', 'I like this one. I have saved the number myself. You two do not need to be involved.'], fact: () => `Mom and ${nm1('love')} text each other without you now` }, why: 'Two people you love, on the same side' }],
    ['Rescue the moment: "Mom, tell the story about the window"', { mor: 4 }, 3, { t: () => `She has been waiting for somebody to ask for years. The window, the butcher, the penalty you took from the pavement at nine years old. She does the butcher's voice. She does the walk.

[Mom] "And this one says, very serious: put it on my account. His account! He had two marbles and a bus ticket."

${nm1('love')} laughs with a hand over the mouth, then reaches across for more rice without being told, and that settles it. In that kitchen nothing you win will ever count as much as a second plate.`, x: { msg: ['mom', 'Bring the flowers person again.'] }, why: 'Second plates all round' }]
  ] },
  { id: 'someone', who: 'new', tg: /somebody new|someone new|meet (a|some)|date|flirt|girl|boy|single|shorty/i, bg: 'party', w: 'Friday night', c: () => adult() && !ch('love') && !prof().nolove, t: () => `It is somebody's birthday on a roof and you do not know whose. String lights, warm beer, the bass coming up through your shoes. Your team-mates have already been swallowed by the dance floor.

You go to the rail for air. ${CT()} is all red tail lights and glass. When you turn round, two people are arguing at the drinks table about whether tomatoes belong in a sandwich, properly arguing, and both of them look at you at the same moment.

"You," one of them says. "Neutral judge. Decide."`, o: [
    ['Take the woman\'s side', { mor: 5, aura: 1 }, 0, { t: () => meetNew('f'), nx: 1, x: { fact: () => `You met ${nm1('love')} on a roof, arguing about tomatoes` }, why: 'A night that went somewhere' }],
    ['Take the man\'s side', { mor: 5, aura: 1 }, 0, { t: () => meetNew('m'), nx: 1, x: { fact: () => `You met ${nm1('love')} on a roof, arguing about tomatoes` }, why: 'A night that went somewhere' }],
    ['"Tomatoes are a scam." Walk away before midnight', { aura: 3, mgr: 2, fit: 3 }, 0, { t: () => `They both boo you. It is a good exit line and you take the stairs two at a time so nothing can spoil it.

At home you drink a litre of water standing at the sink. At nine the next morning you are first on the grass, and the coach looks at his watch, then at you, then writes something down.`, why: 'Early night, sharp morning' }]
  ] },
  // ---------- family and home ----------
  { id: 'kitchen', who: 'mom', tg: /\b(mom|mum|mama|mother|home|family)\b/i, bg: 'kitchen', w: 'Sunday at home', c: () => ch('mom'), t: () => `The key still sticks. You have to lift the door a little and push with your knee, the way you did at twelve. Inside it smells of onions and floor polish and the same soap.

Mom does not turn round from the stove.

[Mom] "Shoes. And do not tell me you ate on the plane, plane food is not food."

Your shirt is framed in the hallway now, the ${S.club} one with the ${S.p.num}, between your grandmother and a saint. She has hung it slightly higher than the saint. On the chair by the door there is a folded uniform with a name badge on it. Hers. She has a shift tonight.`, o: [
    ['"Mom. Why are you still working nights?"', { mor: 1 }, 2, { t: () => `The spoon stops, then starts again.

[Mom] "Because the building does not clean itself. And because on Thursdays Mrs Ferrer saves me the crossword."

She turns the flame down and finally looks at you, all of you, the way she checks fruit.

[Mom] "You think I am tired. I was tired when you were nine and I had two jobs and your boots cost more than the electricity. Now I am just busy. It is different."`, o: [
      ['"I can pay for everything. Let me."', { mor: 3, cash: -9000 }, 4, { t: () => `[Mom] "I know you can. I have seen your car, it looks like a shoe."

She dries her hands. She takes a very long time over it.

[Mom] "Pay for the roof. The roof I accept. My job, I will tell you when I am finished with it. You will hear it from me and not from a newspaper."

You shake on it, properly, over the sink. Then she hits you on the arm with the tea towel for making her emotional before a shift.`, x: { msg: ['mom', 'The roof man came. He asked for a photo of ME. I said yes.'], fact: () => 'Mom keeps her night job on her own terms. You paid for the roof' }, why: 'She let you help, a little' }],
      ['Say nothing. Iron the uniform for her', { mor: 6 }, 7, { t: () => `You are bad at it. There is a line down one sleeve that was never there before. She watches from the door with her arms folded and does not correct you, which has never happened in your life.

[Mom] "Your grandmother used to say you know a person by how they do the boring things."

You walk her to the bus in the dark. She shows the driver a photo of you on her phone while you are standing right there. He looks at it, looks at you, and lets her on for free, and she is furious about it.`, x: { msg: ['mom', 'Everybody at work liked the sleeve.'], fact: () => 'You ironed Mom\'s uniform and walked her to the bus' }, why: 'You did a boring thing well' }]
    ] }],
    ['Sit down and eat until you cannot move', { mor: 7, fit: -3 }, 3, { t: () => `Three plates. She stands while you eat because she has always stood while you eat. She tells you who got married, who should not have, whose son says he taught you to dribble.

[Mom] "And your cousin wants tickets. And the priest. And the dentist, but he was rough with you, so no."

Afterwards you fall asleep in your old bed with your feet over the end. You wake up at dusk under a blanket you did not fetch. In the kitchen the light is on, and she is playing your last goal on her phone with the sound off, again, and again, and again.`, x: { msg: ['mom', 'You left without the food I packed. It is on the roof of your car. Drive slowly.'] }, why: 'Nothing fixes you like this table' }]
  ] },
  { id: 'court', who: 'new', tg: /street|court|cage|block|kids|hood|old (street|neighbou?r)/i, bg: 'court', w: 'Saturday, last light', c: () => 1, t: () => `There is a cage under the bridge where the floodlight only works if you kick the pole. You stop because you hear the ball first, that flat slap of rubber on concrete that sounds like being ten.

Five against four. They see you at the fence and the game dies in the middle of a pass. A kid of about nineteen with a scar through one eyebrow bounces the ball twice and looks you up and down, the shoes, the coat.

"You lost?" he says. "Stadium is that way."

Somebody behind him whispers your name. He shrugs. "I know who he is. I asked if he is lost."`, o: [
    ['Take your coat off. "Next goal wins"', { aura: 5, fit: -4, mor: 5 }, 0, { t: () => `The ground is terrible. There is glass by the far post and a dip on the left that swallows the ball whole. He knows the dip. You find out about the dip.

He goes past you the first time, clean, and the whole cage makes a sound like a kettle. The second time you wait. You let him come, you show him the same gap, and when the ball drops into the hollow you are already there. Turn, toe, against the fence, and the pole light goes out at exactly that moment as if you had paid for it.

He is laughing when it comes back on. He holds out his hand and pulls you in by it.

"Alright," he says. "You are not lost."`, x: { tw: ['number ' + 'on the shirt means nothing, bro came to OUR cage and got megged first. then he won it. respect', 1], fact: () => `You played in the cage under the bridge in ${CT()} and lost the ball first` }, why: 'Football with nobody keeping score' }],
    ['Ask him to show you the move he just did', { mor: 4, mgr: 1, aura: 1 }, 0, { t: () => `That is not what he expected. He looks for the joke and does not find one.

He shows you. Sole, drag, a stop that is almost a stumble, and then gone. It is ugly and it works every time, and it takes you eleven tries before your hips believe it. The others sit on the wall and give you marks out of ten. Your best is a six.

It is dark when you put your coat back on. You leave the ball you had in the car, the good one, and tell them it was here when you arrived.`, x: { fact: () => 'A kid in the cage taught you a stop-turn you now use' }, att: 'dri', why: 'You learned something from someone with nothing to sell' }],
    ['Nod, smile, and walk on', { fans: -2, mor: -2 }, 0, { t: () => `The ball starts again before you reach the corner. Slap, slap, a shout, a laugh that might be about you.

You used to be the one who never let people walk past. You think about that all the way home.`, why: 'You walked past your old self' }]
  ] },
  // ---------- the job ----------
  { id: 'firsttunnel', who: 'club', bg: 'tunnel', w: 'Ten minutes before kick-off', c: () => S.tot.ap === 0 && S.sm.length < 6, t: () => `The tunnel is narrower than on television. Low ceiling, blue rubber floor, a smell of deep heat and wet concrete. You can hear the ground through the wall. Actually you can feel it, in your back teeth.

${pal()} is next to you, tying his boots for the third time. The mascot in front keeps turning round to check you are real.

A steward with grey hair and a radio leans in. He has stood in this exact spot for thirty-one years.

"First one?" he says. "Do me a favour. When you get out there, look up once. Just once. They all forget to, and then they are thirty-five and they ask me what it looked like."`, o: [
    ['Look up', { mor: 8, aura: 2 }, 0, { t: () => `You come out of the dark and it opens on top of you. Four walls of people, higher than you thought anything went. Flags moving slowly, like something breathing. A smear of moon over the far stand. One woman in the third row holding a baby in ear defenders.

You keep it. You put it somewhere nobody can reach.

Then somebody shouts your surname and the ball comes at you too hard, and you kill it dead on your thigh, and it begins.`, x: { fact: () => `Before your first match a steward told you to look up, and you did` }, why: 'You will have this one forever' }],
    ['Eyes down. Listen to your own studs', { mgr: 2, fit: 2, mor: 3 }, 0, { t: () => `Clack. Clack. Clack. You count them the way you did in the academy corridor. Twenty-two steps to the grass.

You do not see the flags. You see a bald patch near the centre spot, a loose stud mark in the six-yard box, the way the ball holds up on the left side where the shade is. When the whistle goes, you already know more about this pitch than the man marking you.`, x: { fact: () => 'Before your first match you kept your eyes down and counted your steps' }, why: 'Ice in the right places' }]
  ] },
  { id: 'kitman', who: 'club', tg: /bench|bored|frustrat|not playing|sit alone|dressing room/i, bg: 'bench', w: 'An hour after the final whistle', c: () => S.sm.length > 3 && S.sm.slice(0, 4).filter(m => m.st !== 'start').length > 2, t: () => { S.tmp = S.kmn = S.kmn || KITMAN(); return `Everybody has gone. The sprinklers come on over an empty pitch and you are still on the bench in a bib with somebody else's number on it.

${S.tmp} the kit man comes along the touchline with his trolley. He has been here longer than the roof. He does not ask how you are. He sits down, takes half a sandwich out of his pocket, and gives you the smaller half.

"I will tell you who sat there," he says, and pats the seat you are in. "I will not say the name, you would not believe me. Fourteen matches. He cried in my laundry room. Two years later I was washing his shirt with a gold ball stitched on it."`; }, o: [
    ['"What did he do in the fourteen matches?"', { mor: 5, mgr: 2 }, 0, { t: () => `He chews for a while. He is enjoying this.

"He learned everybody's job. Mine too. By the tenth week he knew where the ball would go before it went, because he had nothing to do except look." He stands up, knees cracking. "Most of them only watch themselves not playing."

He leaves you the end of the sandwich and the lights on. You stay twenty minutes more. You walk the pitch in your trainers from where the full-back stood to where the pass should have gone. Then you do it again, faster.`, att: 'men', x: { fact: () => `${S.kmn} the kit man told you about the star who sat on the bench for fourteen matches` }, why: 'You found something to do with the waiting' }],
    ['"I am not waiting fourteen matches."', { aura: 4, mor: 2, mgr: -1 }, 0, { t: () => `He laughs so suddenly that he has to put the sandwich down.

"Good. He said that as well."

He throws you a clean shirt out of the trolley. Yours, with the ${S.p.num}, still warm from the dryer. You had not noticed it was gone. "I iron yours last," he says. "It is a habit. I like to finish with one that is going to get dirty."`, x: { fact: () => `${S.kmn} the kit man irons your shirt last` }, why: 'Somebody in the building believes it' }]
  ] },
  { id: 'nightbefore', who: 'club', tg: /hotel|can'?t sleep|nervous|night before/i, bg: 'pent', w: 'Team hotel, 02:10', c: () => bigNext(), t: () => `The curtains do not close all the way and a line of light from the car park lies across your bed like a referee's flag. ${opN()} tomorrow. You have been awake since midnight, playing it. In the last version you missed from two metres.

You put a hoodie on and go down in socks. The lobby is empty except for a night porter with a tiny television, and in the corner, at a table with a chessboard, ${S.mgr.n} in a tracksuit, playing against himself.

He does not look surprised.

[${S.mgr.n}] "White is losing. Sit."`, o: [
    ['Sit down and play white', { mgr: 5, mor: 5 }, 0, { t: () => `You are not good at chess. It does not seem to be about chess. He moves, you move, the porter turns his television down.

[${S.mgr.n}] "You know why you cannot sleep? You are trying to play it all at once. Nobody can. Tomorrow you get a ball, and then you get another ball. That is all it ever is."

You lose in nineteen moves. He sets the pieces up again without a word, for the next person who cannot sleep. Upstairs you lie down on top of the covers, and the next thing you know it is morning and there is a tray outside the door.`, x: { fact: () => `The night before ${opN()} you played chess with ${S.mgr.n}` }, why: 'One ball, then another ball' }],
    ['"I keep missing, in my head."', { mgr: 3, mor: 6 }, 0, { t: () => `He nods slowly, as if you had told him the time.

[${S.mgr.n}] "Good. Miss them all tonight. Then there are none left."

He gets up, goes to the porter's desk, and comes back with two glasses of warm milk, which is the last thing you expected to see him carry. You drink them in silence like two people waiting for a train.

[${S.mgr.n}] "If you tell the others about the milk, you are on the bench."`, x: { fact: () => 'The coach brought you warm milk at two in the morning and denies it' }, why: 'You said it out loud and it got smaller' }],
    ['Go back up and watch the video one more time', { mor: -1, fit: -3, mgr: 1 }, 0, { t: () => `You watch their left-back until you could draw him. He steps out early. He always steps out early, half a second before the pass, like somebody afraid of missing a bus.

You sleep for three hours. Your eyes feel like sand at breakfast. But when the coach asks who has noticed anything about their left side, yours is the only hand that goes up.`, att: 'men', why: 'Tired legs, sharp eyes' }]
  ] },
  { id: 'agentdinner', who: 'agent', tg: /\bagent|contract|money|deal|transfer|sponsor/i, bg: 'dinner', w: 'Tuesday, a private table', c: () => ch('agent') && S.fame > 18, t: () => { const a = ch('agent'), n = nm1('agent'), p = PRN('agent'); return `${a.n} always picks restaurants where the menu has no prices, then orders for both of you. Tonight ${p.s} has two phones face up on the tablecloth, and that means something is happening.

[${n}] "I am going to say a sentence, and you are going to keep eating like a normal person."

The candle leans. A waiter pours water from very high up.

[${n}] "A club asked me what it would take. Not a letter, not a rumour. A man with a very quiet voice asked me for a number. I told him I would ask you what you want first. So. What do you want?"

${p.S} has never asked you that before. ${p.S} looks slightly embarrassed about it.`; }, o: [
    ['"I want to win here first."', { fans: 4, mgr: 3 }, 4, { t: () => { const n = nm1('agent'), p = PRN('agent'); return `${p.S} looks at you for a while, then turns one phone over.

[${n}] "Do you know how much that sentence costs me?" A pause. "I respect it. I hate it, but I respect it. My first client said the same thing. He has a statue."

[${n}] "He also has three ex-wives and a bakery, so do not copy everything."

The quiet voice gets a no before dessert. You watch ${p.o} type it. ${p.S} adds a word at the end, reads it back, and shows you the screen: *yet*.`; }, x: { fact: () => `You told ${nm1('agent')} you want to win at ${S.club} first`, msg: ['agent', 'He took the no very well. That worries me.'] }, why: 'You said out loud what you want' }],
    ['"I want to be the best paid player in the league."', { aura: 3, fans: -1 }, 5, { t: () => { const n = nm1('agent'), p = PRN('agent'); return `[${n}] "Finally."

${p.S} raises a glass of sparkling water as if it were champagne, and takes a pen out of a jacket that costs more than your first car. On the back of the menu ${p.s} writes a figure, looks at it, adds a bonus line, looks at it again, and underlines goals.

[${n}] "This is what we ask for. This, underneath, is what you have to do so nobody laughs when I ask. Can you do the second one?"

You read the second number twice. It is a lot of goals. You fold the menu and put it in your pocket, and the waiter is too polite to say anything.`; }, x: { fact: () => `There is a menu in your drawer with a salary and a goal target on it`, msg: ['agent', 'You stole that menu. They have added it to the bill.'] }, why: 'Now there is a number to chase' }],
    ['"Who did you tell him you would ask? Because you already said yes, didn\'t you."', { aura: 4 }, -6, { t: () => { const n = nm1('agent'), p = PRN('agent'); return `The bread stops halfway to ${p.p} mouth.

[${n}] "I said we would listen." The voice is a shade too light. "Listening is free."

You wait. You learned that from defenders: do not dive in, let them show you the ball.

[${n}] "Fine. I said you were open. I should have asked first. It will not happen again." ${p.S} puts both phones in ${p.p} bag, zips it, and for the first time in a year the two of you eat a whole meal without a screen on the table.`; }, x: { fact: () => `${nm1('agent')} once told a club you were open to a move without asking` }, why: 'They know you are paying attention' }]
  ] },
  { id: 'reporter', who: 'new', tg: /journalist|reporter|interview|press/i, bg: 'press', w: 'After the press conference', c: () => S.fame > 22 && !S.chat.some(c => c.id === 'journo'), t: () => `The room empties fast. Cables, coffee cups, one glove. You are looking for your other headphone under the table when you notice that one chair is still taken.

She closes her notebook before she speaks, and you notice that too.

"I am not going to ask about the goals," she says. "Everybody has the goals. I want to write the other one. Who drives you to training when the car is broken. What your mother says when you lose. Two thousand words, no photographers, and you read it before I print it."

She puts a card on the table and slides it across with one finger. It only has a name and a number on it. No newspaper.`, o: [
    ['Take the card. "Tuesday. Bring comfortable shoes"', { fame: 3, aura: 3 }, 0, { t: () => { addPerson('journo', 'f', 'Reporter', 'Patient, exact, dry sense of humour. Writes long pieces and keeps her word.', 'jo1'); return `On Tuesday you make her walk. The cage, the bus stop, the bakery that gave you yesterday's bread. She writes almost nothing down.

[${nm1('journo')}] "You keep saying 'we' when you talk about being poor and 'I' when you talk about being good. Did you know that?"

You did not know that. You think about it for two stops on the tram.

The piece comes out ten days later. There is no headline about goals. Your mother buys nine copies and the bakery puts it in the window.`; }, x: { who: 'journo', news: ['The long way to number ' + 'one', () => `He says "we" when he talks about having nothing. A walk through ${homeT()} with ${S.p.n}, who would rather show you a bakery than a trophy.`], fact: () => 'A reporter wrote a long, honest piece about where you come from' }, why: 'People met the person behind the number' }],
    ['"Everything I have to say, I say out there."', { aura: 4, fame: -1 }, 0, { t: () => `She smiles as if you had given her the first line.

"That is a good quote," she says, picking up her coat. "It is also what people say when nobody has ever asked them properly. The number works all season."

She leaves the card on the table. You leave it there too. Then you go back for the headphone, and when you check your pocket later in the car, the card is in it, and you honestly do not remember.`, x: { fact: () => 'You kept the reporter\'s card without meaning to' }, why: 'Mystery has a price and a value' }]
  ] },
  { id: 'physio', who: 'club', tg: /physio|massage|recover|injur|pain|rest|ice/i, bg: 'physio', w: 'Treatment room', c: () => S.p.fit < 74 || S.p.inj, t: () => `The lamp hums. You are face down on a paper sheet looking at the physio's trainers through the hole in the bed. They are very old trainers.

"This one is talking to you," he says, and puts a thumb into the back of your leg, and it is as if somebody has switched on a light inside it. "How long?"

You think about lying. Everybody lies on this bed. There is a match in a few days, and two people in the corridor who play in your position.

"I have to write a number down," he says. "Nought to ten. The coach reads it. I only write what you tell me."`, o: [
    ['"Seven."', { mgr: 3, fit: 12, mor: -1 }, 0, { t: () => `The pen stops. He comes round to the front of the bed and crouches so he can see your face.

"Do you know how many people have told me the real number this year?" He holds up two fingers, and then folds one of them down. "Now I can actually help you."

It is three boring days. Needles, bands, a pool with a grandmother doing lengths next to you who asks what you do for a living. On the fourth morning you stand up out of bed and wait for it to talk to you, and it does not say a word.`, x: { fact: () => 'You told the physio the real number' }, why: 'Honest number, proper treatment' }],
    ['"Two. It is nothing."', { fit: -4, mor: 2, mgr: 1 }, 0, { t: () => `He writes the two. He writes it slowly, so that you have the whole length of the number to change your mind.

"Two," he says. He tapes it anyway, much more tape than anybody needs for a two, and at the door he puts a hand on your shoulder. "I play the lottery as well," he says. "I just do not do it with my legs."

You run on it that afternoon. It holds. You hear it every step, very quietly, like a tap in another room.`, x: { fact: () => 'You hid the pain from the physio' }, why: 'You are playing, for now' }]
  ] },
  { id: 'aftertitle', who: 'club', bg: 'dressing', w: 'Four in the morning', c: () => S.tro.some(t => t.y === S.y || t.y === S.y + 1) && S.lastTro !== S.tro.length, t: () => { S.lastTro = S.tro.length; const t = S.tro[S.tro.length - 1]; return `The party is somewhere above you. Down here the dressing room looks as if a very happy storm went through it. Champagne has dried to glue on the floor. Somebody has put a traffic cone in the ice bath.

The trophy is on the bench in your place, on its own, wearing a bucket hat.

You came down for your phone. You sit next to it instead. ${t ? t.n + '. ' : ''}It is smaller than you thought and heavier than you thought. In the curved side you can see yourself, wide and gold and ridiculous, with confetti stuck to your neck.`; }, o: [
    ['Call Mom. It is four in the morning. She will pick up', { mor: 10 }, 0, { t: () => `One ring.

[Mom] "I was not asleep. How could I be asleep? The whole street is on the balcony. Your uncle fell off a chair."

You turn the camera round so she can see it. She does not say anything for a moment. You hear pots being hit with spoons, somewhere, your street, hundreds of them.

[Mom] "Take the hat off it," she says finally, and her voice is not steady. "Have some respect." And then: "Put it back on. I want a photo like that."`, x: { fact: () => 'You called Mom from the empty dressing room with the trophy next to you' }, why: 'The first person you wanted to show' }],
    ['Read the names engraved on it, one by one', { aura: 5, mor: 6 }, 0, { t: () => `You find the year you were born. You find the year your mother says you kicked all through the night. Every line was somebody's whole life for ten months, and each one is only as long as your finger.

There is an empty space under the last one. It is still smooth. By next week somebody with a tiny drill will have fixed that.

You put your thumb on the blank part and leave a print there. Then the door bangs open, ${pal()} sees you, sees the hat, and says, very quietly, "Were you talking to it?"`, x: { fact: () => 'You put your thumb on the empty space on the trophy' }, why: 'Your line is on there now' }]
  ] },
  { id: 'palride', who: 'pal', tg: /drive|ride|team-?mate|extra|finish(ing)? with/i, bg: 'car', w: 'After training', c: () => 1, t: () => `${S.pals[0]} is in your passenger seat because his car is "being looked at", which everybody knows means he has lost the key again. He has moved your mirror. He has changed the station. He is eating something that is shedding.

[${S.pals[0]}] "Question. Honest answer. Last match, second half, I am free at the far post, waving like a man on an island. Did you see me?"

The light turns red. He is smiling, but he has turned the radio down to ask.`, o: [
    ['"I saw you. I thought I could score."', { team: 5, aura: 1 }, 5, { t: () => `He thinks about it for the whole of the red light.

[${S.pals[0]}] "Okay. Good. Because if you had said no, I was going to buy you glasses, live, on the internet."

He holds out his fist without looking and you bump it without looking.

[${S.pals[0]}] "Next time you see me, you pass. Next time I see you, I pass. And if it goes wrong, we both blame the grass."

At the next light he has a new idea for a celebration. It needs two people and a corner flag. By the time you drop him off you have agreed to it, and you are already sorry.`, x: { fact: () => `You and ${S.pals[0]} have a deal: whoever sees the other one, passes`, grp: [() => pal(), 'new celebration loading. it is dangerous and it is beautiful'] }, why: 'A straight answer between team-mates' }],
    ['"Did not see you. Wave harder."', { team: 1, mor: 3 }, 2, { t: () => `[${S.pals[0]}] "WAVE HARDER," he repeats, to the traffic, to the sky, to a woman on a bicycle who waves back.

He narrates your driving for the rest of the way as if it were a match. You take a roundabout and he calls it "a brave run with no support". You park and he appeals for a corner.

He gets out, leans back in through the window, and leaves his rubbish in your cup holder.

[${S.pals[0]}] "Same time tomorrow, driver."`, x: { grp: [() => pal(), 'official review of the ride home: two stars. driver does not see people'] }, why: 'Laughing the whole way home' }],
    ['Turn the car round. "Come on. We are going back to practise it"', { fit: -6, mgr: 4, team: 5 }, 5, { t: () => `He stares at you. Then he starts laughing, and then he is already taking his jacket off.

The gate guard lets you in without a word. Forty crosses from the left, forty from the right, the same run, the same wave. The first ten are awful. Around thirty something clicks and you stop having to look.

It is dark when the coach's office light goes off upstairs. Neither of you had noticed that it was on.`, att: 'pas', x: { fact: () => `You and ${S.pals[0]} went back to the pitch to fix one run`, msg: ['gaffer', 'The far-post run. Again tomorrow.'] }, why: 'Eighty crosses, one shared idea' }]
  ] },
  { id: 'oldfriend', who: 'friend', tg: /friend|cousin|brother|sister|boys|crew/i, bg: 'street', w: 'Thursday night', c: () => S.chat.some(c => /^p\d/.test(c.id)), t: () => { const c = frnd(), n = c.n.split(' ')[0]; S.tmpf = c.id; return `${n} is waiting outside your building with a rucksack and two coffees, one of them cold. You have not seen each other since the summer. The hug goes on for a bit too long, and then you both pretend it did not.

[${n}] "So this is it. The door has a man. You have a door man."

You walk down towards ${WK()}. It is easy at first, the old stories in the old order. Then ${n} goes quiet and starts peeling the lid off the coffee cup.

[${n}] "I am going to ask you for something, and I need you to be able to say no. I have been practising it on the train."`; }, o: [
    ['"Ask me."', { mor: 2 }, 3, { t: () => { const c = ch(S.tmpf) || frnd(), n = c.n.split(' ')[0]; return `[${n}] "Not money. Everybody asks you for money." A breath. "A job. A real one, with a start time and somebody who shouts at me if I am late. I am good with people and I know when you are lying. That is a job, no?"

A tour boat goes by with nobody on it. ${n} is looking at the water.

[${n}] "At home I am 'the one who knows you'. I am twenty-something, and that is my whole name."`; }, o: [
        ['Hire your friend. Run the days, the tickets, the phone', { mor: 6, cash: -3000 }, 12, { t: () => { const c = ch(S.tmpf) || frnd(), n = c.n.split(' ')[0]; return `[${n}] "Do not say it if you are being nice."

You say it again, not nicely. Eight o'clock on Monday. Late once is a warning, late twice is a train ticket.

${n} is at your door on Monday at twenty past seven, in a shirt with the fold lines still in it, holding a list. The list has headings. By Friday the family tickets are in envelopes, the fridge has labels, and ${ch('agent') ? 'your agent' : 'the club secretary'} has rung to ask who this person is and why they keep saying no.`; }, x: { role: 'Your friend and right hand', fact: () => `${(ch(S.tmpf) || frnd()).n} works for you now and runs your days`, msg: ['agent', 'Your friend put me on hold today. ME. I like them.'] }, why: 'Somebody from before is on the inside now' }],
        ['"Not with me. But I will make a call for you."', { mor: 2, aura: 1 }, 5, { t: () => { const c = ch(S.tmpf) || frnd(), n = c.n.split(' ')[0]; return `It takes a second to land. Then ${n} nods, slowly, and keeps nodding.

[${n}] "Okay. Yes. Actually, that is better. If you were my boss I would have to stop telling you when you play badly."

You call the community team at the club, then and there, sitting on the wall. They need somebody for the Tuesday kids. ${n} mouths a word at you while you talk: *shoes?* You look down. One of the soles is held on with tape.

You walk home the long way, past a shop you happen to know.`; }, x: { role: 'Friend from home, coaches the Tuesday kids', fact: () => `${(ch(S.tmpf) || frnd()).n} coaches kids at ${S.club} thanks to your phone call` }, why: 'You helped without owning it' }]
      ] }],
    ['"If it is money, how much?"', { mor: -2 }, -8, { t: () => { const c = ch(S.tmpf) || frnd(), n = c.n.split(' ')[0]; return `The lid tears.

[${n}] "It was not money."

You both watch the cup for a while. A scooter goes by. You start a sentence and ${n} stops you with one hand, and it is gentle, which is the worst part.

[${n}] "It is fine. Honestly. It is just the first time you have ever sounded like them."

You ride with ${n} to the station. On the platform you hug again, shorter. The train takes a long time to leave and neither of you finds anything to say through the window.`; }, x: { fact: () => `You assumed ${(ch(S.tmpf) || frnd()).n} came for money, and it was not that` }, why: 'You sounded like somebody else' }]
  ] },
  { id: 'emptyflat', who: 'club', tg: /apartment|flat|house|move in|new place/i, bg: 'pent', w: 'First night in the new place', c: () => adult() && S.car.length < 2 && !S.flat && !(S.prof && S.vow?.k === 'room') && /flat|house/.test(homeH()), t: () => { S.flat = 1; return `The estate agent leaves and the echo stays. White walls, a kitchen nobody has ever burnt anything in, a window the size of a goal. You own one chair. You carry it to the middle of the room and sit down on it.

${CT()} is doing its Friday thing twelve floors down. You can see the stadium from here, just the top ring of it. Somebody has left the lights on.

Your voice sounds wrong when you say hello, to test it.`; }, o: [
    ['Invite the whole squad. No furniture, all pizza', { team: 8, mor: 6, fit: -3 }, 0, { t: () => `Nineteen people sit on your floor in their coats. ${pal()} brings a plant with the price still on it. ${sn(S.pals[1])} finds out that the hallway is exactly long enough for a penalty, and that the lamp was not attached to anything.

At some point there is a quiet minute, everyone chewing, looking out at the lit ring of the stadium.

"Good view," somebody says.

"You can see where you miss from here," says somebody else, and the noise starts again, and the flat never echoes after that.`, x: { grp: [() => sn(S.pals[1]), 'who do I talk to about the lamp'], fact: () => 'Your first flat was christened with nineteen pizzas and one dead lamp' }, why: 'It is a home now' }],
    ['Hang up one thing: the photo of your first team', { mor: 5, aura: 1 }, 0, { t: () => `You do not have a hammer. You use a boot. The nail goes in crooked and so does the picture, eleven children in shirts down to their knees and one coach who smoked during matches.

You are third from the left. You are the only one looking at the ball and not at the camera.

You straighten it. It slides back. You leave it crooked, turn the light off, and for the first time tonight the room has somebody in it.`, x: { fact: () => 'The photo of your first team hangs crooked in your flat, on purpose' }, why: 'One thing on the wall is enough' }]
  ] },
  { id: 'studio', who: 'new', tg: /music|studio|song|record|rap|sing/i, bg: 'studio', w: 'A basement, very late', c: () => S.fame > 30 && !S.chat.some(c => c.id === 'dj'), t: () => `You were told there would be a photo shoot. There is no photo shoot. There is a basement with carpet on the walls, a sofa older than you, and a person behind a desk who takes off one side of the headphones to look at you.

"You are the footballer," the producer says. "Do not worry, I am not going to make you rap. Everyone who has ever rapped in that chair regrets it."

A button is pressed. Drums come out of the dark, slow, huge, and underneath them there is something you know. It takes you four bars. It is the stand. It is your own stand, singing your name, stretched out until it sounds like the sea.`, o: [
    ['"Where did you get that?"', { aura: 4, fame: 2, mor: 4 }, 0, { t: () => { addPerson('dj', 'm', 'Music producer', 'Calm, funny, awake at the wrong hours. Collects sounds from stadiums.', 'g7 g5 g2'.split(' ').find(k => HAVE.has(k))); return `[${nm1('dj')}] "Row K. I put a microphone in my hat. You had just scored, there is a man near me who cries, you can hear him, listen."

The fader goes up. There he is. One voice, cracked right down the middle, holding on to the last syllable of your surname.

You listen to it nine times. By the ninth your throat is doing something stupid.

[${nm1('dj')}] "I am not going to release it without you. I only wanted you to know what it sounds like from the other side."`; }, x: { who: 'dj', msg: ['dj', 'sent you the file. track is called "row K". no words. the crying man gets a credit'], fact: () => 'There is a track made from your stand singing your name. It is called Row K' }, why: 'You heard it from the other side' }],
    ['Ask for five minutes in the booth anyway', { mor: 5, team: 2, aura: -2 }, 0, { t: () => `"No," says the producer. "No, no. Okay. Five."

The booth smells of dust and mint. You put the big headphones on. You have never been so bad at anything in your life, and there is a moment around the second minute where you both stop laughing because it is almost good, and then it is terrible again.

You are sworn to secrecy. The file is deleted in front of you, twice. The next morning it is playing in the dressing room when you walk in, and the captain knows all the words.`, x: { grp: [() => pal(), 'chart position of the new single: last'], fact: () => 'A recording of you singing exists and the squad has it' }, why: 'The squad has new material' }]
  ] },
  { id: 'airport', who: 'club', tg: /airport|flight|travel|plane|fly/i, bg: 'airport', w: 'Gate 14, delayed', c: () => S.sm.length > 4, t: () => `Fog. Every line on the board has turned yellow. The squad is spread out over forty metres of carpet like luggage, and you have found the last plug socket, behind a machine that sells socks.

An old man is sitting next to it with a hat on his knee and a scarf of the wrong club. He watches you plug in.

"I know you," he says. "You put two past us. My wife threw a slipper at the television." He considers it. "She was a good shot. She is the reason I watch. She was. It will be a year on Sunday."

He is on his way to a match. He has two tickets in his hand.`, o: [
    ['Sit down on the floor and ask about her', { mor: 5, fans: 5, aura: 4 }, 0, { t: () => `Her name was Amparo. She knew every offside before the flag. She once followed a referee to his car to explain a throw-in, politely, for twenty minutes.

He talks for an hour and ten. Your phone charges to a hundred and you do not look at it. When they call his flight he stands up, puts his hat on, and holds out the second ticket.

"I was going to leave it on the seat," he says. "But it is a silly thing, a ticket on a seat."

You cannot go, you both know it. You take it anyway. It is in your boot bag now, and it stays there.`, x: { fact: () => 'You carry a ticket that belonged to a stranger\'s wife called Amparo in your boot bag', news: ['The hour at gate 14', () => `A supporter of a rival club has written to say thank you. "He sat on the floor," the letter says. "He did not look at his phone once."`] }, why: 'An hour that had nothing to do with you' }],
    ['Sign the scarf of the wrong club', { fans: 3, aura: 2 }, 0, { t: () => `"She will haunt me," he says, delighted, and holds it flat on his knee for you.

You write your name very small, in a corner, under the badge, and next to it you write: sorry about the two.

He reads it without his glasses, then with his glasses. "One of them was offside," he says. "Amparo always said so." You have seen the replay a hundred times. You tell him she was right.`, x: { fact: () => 'You signed a rival scarf: "sorry about the two"' }, why: 'A small thing, done properly' }]
  ] },
  { id: 'beach', who: 'love', tg: /beach|holiday|vacation|sea|swim/i, bg: 'beach', w: 'One free day', c: () => ch('love'), t: () => { const p = PRN('love'); return `One day off in twenty-three. You drive until the road runs out of ideas, and then there is a beach, long and flat and nearly empty, with the sun going down into it like something on purpose.

${nm1('love')} walks along the edge with ${p.p} shoes in one hand. You are carrying everything else. Your legs do not know what to do with sand after a year of perfect grass.

[${nm1('love')}] "What happens after?"

"After dinner?"

[${nm1('love')}] "After football. You are going to stop one day. You will be thirty-something with bad knees and all that time. Who are you then?"`; }, o: [
    ['"I will coach the kids nobody picks."', { mor: 5, aura: 2 }, 6, { t: () => { const p = PRN('love'); return `${p.S} stops walking. A wave comes up and covers both your feet, and it is freezing, and neither of you moves.

[${nm1('love')}] "You did not even think about it."

"I have thought about it since I was nine and nobody picked me."

${p.S} puts one of the shoes down in the sand, then the other one, two metres apart, and walks back twelve steps with a very serious face.

[${nm1('love')}] "Then practise. Pick me."`; }, x: { fact: () => `You told ${nm1('love')} that after football you want to coach the kids nobody picks`, post: ['beach', 'One day off. Used all of it.'] }, why: 'You said it before you knew you knew it' }],
    ['"I do not think about after. It scares me."', { mor: 3 }, 8, { t: () => { const p = PRN('love'); return `You have never said that to anybody. It comes out smaller than you meant, and the wind takes half of it.

${p.S} does not make it better. ${p.S} does not say anything clever at all. ${p.S} sits down in the sand and pulls you down by the sleeve, and you watch the last orange piece go.

[${nm1('love')}] "Me too," ${p.s} says after a long time. "Then we will be scared of it together. We have about fifteen years to practise."`; }, x: { fact: () => `You told ${nm1('love')} that life after football scares you`, msg: ['love', 'there is sand in my entire life. worth it'] }, why: 'You put something heavy down' }]
  ] },
  { id: 'club', who: 'club', tg: /club|party|drink|night out|dance|turn up/i, bg: 'party', w: '01:30, somewhere loud', c: () => adult() && S.fame > 20, t: () => `The rope opens before you reach it. Inside, everything is purple and sweating. There is a table with your name on a little card and a bottle with a sparkler in it, and at least four phones pointed at you from below the edge of the table, where people think you cannot see them.

You are having a good time. That is the annoying part.

Then a hand on your arm. A guy in a very shiny jacket, shouting over the bass: "Bro. BRO. Ten grand if you say hello to the camera. Just say you love the place. Ten seconds."`, o: [
    ['Take the ten seconds and the ten grand', { cash: 10000, fame: 3, mgr: -4, fit: -5 }, 0, { t: () => `"I love this place," you tell the camera, and your thumb goes up on its own, like something in an advert for soup.

It is online before you are out of the toilet. By the time you get home it has a soundtrack. By breakfast it is a sticker in the squad chat. At nine, the coach's assistant is standing at the entrance to the training ground, holding the door for you and saying it, very softly, as you walk past: "I love this place."`, x: { grp: [() => pal(), 'I LOVE THIS PLACE 👍'], fact: () => 'There is a sticker of you saying "I love this place"', tw: ['"I love this place" is going to be my personality until the summer', 1] }, why: 'Easy money, expensive sticker' }],
    ['Say no, dance for one song, leave through the kitchen', { mor: 5, aura: 4, fit: -3 }, 0, { t: () => `One song. You pick a good one. For three and a half minutes nobody is anybody, and you are just an arm and a leg in the dark with all the others.

Then the kitchen: white light, steam, a cook with a cigarette behind her ear who points at the back door with a ladle and hands you a sandwich wrapped in foil without being asked.

You eat it on the kerb by the bins. It is the best thing that happens to you all night, and there is no picture of it anywhere.`, x: { fact: () => 'The best part of the night out was a sandwich by the bins' }, why: 'You left while it was still good' }]
  ] },
  { id: 'watchback', who: 'club', tg: /watch (the|it|my)|video|replay|goal back|study|tape|analy/i, bg: 'tv', w: 'Your sofa, 23:15', c: () => S.sm.some(m => m.mi), t: () => { const m = S.sm.find(m => m.mi), o = tname(m.h === S.club || m.h === S.p.nat ? m.a : m.h); return `You said one time. This is the sixth. ${o}, frozen on the screen, your own body in the middle of a stride with one foot off the ground.

At normal speed you look good. At quarter speed you look like somebody making a series of small decisions, some of them wrong. There: you check your shoulder a beat late. There: you ask for it to your feet when the space is behind him.

The tablet the club gave you has a button that draws your heat map. It looks like a weather warning.`; }, o: [
    ['Send the clip to the coach with one question', { mgr: 6, mor: 1 }, 0, { t: () => `You write: "Here, do I go or do I wait?" You read it eleven times and send it at 23:40, and regret it at 23:41.

The answer comes at 23:43. It is a photo of a napkin with two arrows and a circle on it, and under it one word.

[${S.mgr.n}] "Wait."

And then, at 23:44, when you have already put the phone down:

[${S.mgr.n}] "Good question."`, att: 'men', x: { fact: () => 'The coach answers your tactical questions with drawings on napkins' }, why: 'You asked the right thing at the wrong hour' }],
    ['Turn it off. You will feel it, not study it', { mor: 4, aura: 2, fit: 3 }, 0, { t: () => `The screen goes black and there you are in it, on a sofa, holding a remote like a trophy.

You close your eyes and run the same move without the video. The weight on the left foot. The smell. The defender's breath, he had been eating mint. And this time you hear the space behind him before you see it.

You sleep eight hours. In the morning session you do it without thinking, and somebody on the side says: "Where did that come from?"`, att: 'dri', why: 'Your body did the homework' }]
  ] },
  { id: 'coachoffice', who: 'gaffer', tg: /coach|gaffer|manager|boss|office/i, bg: 'papers', w: 'The coach\'s office', c: () => 1, t: () => { const r = depth().riv; return `You knock. There are magnets on the board in the shape of a team, and it takes you half a second to find yours. ${S.rel.mgr > 60 ? 'It is where you hoped it would be.' : 'It is at the bottom, next to the box of spare magnets.'}

${S.mgr.n} has reading glasses on, and that makes him look like somebody's uncle. He pushes a chair out with his foot.

[${S.mgr.n}] "You have two minutes and then I have a video. Speak."

${r ? `Upside down on his desk you can read a list. ${r.n}'s name is on it, and yours, and between the two there is a question mark in red pen.` : 'On the desk there is a list, and your name has a circle round it in red pen.'}`; }, o: [
    ['"What do you need to see from me?"', { mgr: 6 }, 0, { t: () => `He takes the glasses off. It is the right question, you can tell by how long he takes.

[${S.mgr.n}] "When we lose it, count to three." He taps the table: one, two, three. "In those three seconds you are the best defender I have, or you are on holiday. I never know which one is coming."

He gives you a magnet. Yours. He does not say what for.

[${S.mgr.n}] "Bring it back when you have decided."`, att: 'def', x: { fact: () => `${S.mgr.n} gave you your own magnet: "three seconds after we lose it"` }, why: 'One clear thing to work on' }],
    ['"Play me and I will show you."', { aura: 4 }, 0, { t: () => `[${S.mgr.n}] "Everyone who has ever sat in that chair has said that sentence." He is nearly smiling. "Some of them were even right."

He gets up, takes your magnet, and puts it in the team. He looks at it for a moment. Then he moves it two centimetres to the left.

[${S.mgr.n}] "There. If you stand where I put you and not where the cameras are, we can talk about more."

You are at the door when he adds, already looking at the video: "That was one minute and forty. Good."`, roll: [.6, { mgr: 5, mor: 4 }, { mgr: -3 }], x: { fact: () => `You told ${S.mgr.n}: play me and I will show you` }, why: 'You asked for it out loud' }],
    ['"Nothing. I just came to say thank you."', { mgr: 4, mor: 3, aura: 1 }, 0, { t: () => `The pen stops. In twenty years of this office, you are fairly sure, he does not have an answer ready for that one.

[${S.mgr.n}] "For what?"

"For shouting at me on Tuesday."

He looks at the door as if somebody might be listening. Then he opens a drawer, takes out a biscuit, breaks it, and gives you half.

[${S.mgr.n}] "Get out of my office," he says. It is the nicest thing he has ever said to you.`, x: { fact: () => 'You thanked the coach for shouting at you. He gave you half a biscuit' }, why: 'Nobody ever says thank you in there' }]
  ] }
];
const frnd = () => ch(S.tmpf) || S.chat.find(c => /^p\d/.test(c.id)) || ch('pal');
function addPerson(id, g, role, d, pic) { if (ch(id)) return ch(id); const n = nmNew(DATA.lgNames[lgOf(S.club)] || 'en', '', g); addChar({ id, n, role, d: d + ' An adult.', pic }); const c = ch(id); if (!pic) guessPic(c); picOf(c); c.at = S.y * 100 + S.s; return c; }
function meetNew(g) {
  const c = addPerson('love', g, 'Somebody you just met', pick(['Quick, warm, impossible to impress. Studies architecture and argues about sandwiches.', 'Paramedic on nights, laughs with the whole face, hates being late.', 'Runs a tiny bookshop, knows everybody in the street, terrible at whispering.'])), n = nm1('love'), p = PRN('love'); c.tr = 46;
  return `"Thank you," ${p.s} says, to you and to the whole roof. "Finally, somebody with standards."

The other one leaves in protest with the entire bowl of crisps. So it is the two of you, the rail, and the city.

[${n}] "I am ${n}. And before you do the face, yes, I know who you are. My brother has you on his wall. It is a bad photo. You look like you are about to sneeze."

You laugh so hard that you have to put your cup down. ${p.S} asks what you would be if you were not this, and does not let you get away with the first answer, or the second. At some point the music stops and neither of you notices.

At the bottom of the stairs ${p.s} takes your phone out of your hand, types, and gives it back.

[${n}] "Do not text me tonight. That is what everybody does. Text me when you have thought of a better answer."`;
}
// Walks the tree. The path of picks is kept on the card, so a save can continue in the middle of a scene.
// A step in a path is the number of an answer, or 'w' and 'l' for how a game inside the scene ended.
const sceneOf = id => SCENES.find(s => s.id === id) || EPS.get(id) || PSC.get(id), whoOf = s => s && (SCNK = s.id || SCNK, 1) && ({ love: 'love', mom: 'mom', agent: 'agent', gaffer: 'gaffer', friend: S.tmpf, pal: 'pal' }[s.who] || (s.arc || s.any) && val(s.who)) || '', stepN = (n, k) => typeof k === 'number' ? n.o[k][3] : n[k], nodeAt = c => c.sn[1].reduce(stepN, sceneOf(c.sn[0]));
const val = (f, ...a) => typeof f === 'function' ? f(...a) : f;
function playNode(id, path) {
  SCNK = id;
  const s = sceneOf(id), n = path.reduce(stepN, s), t = val(n.t); const w = path.length ? S.story.slice().reverse().find(z => z.sn?.[0] === id)?.w || val(s.w) : val(s.w), b0 = val(s.bg), c = { sn: [id, path], bg: b0 }; if (!path.length) { c.shot = b0; const who = whoOf(s); if (who && ch(who)) c.x = [{ k: 'who', id: who }]; } if (n.bg) c.shot = c.bg = val(n.bg); if (n.o) { c.o = n.o.map(o => val(o[0])); const lk = {}; n.o.forEach((o, i) => { const z = o[4] && val(o[4]); if (z) lk[i] = z; }); if (Object.keys(lk).length) c.lk = lk; if (n.tm) c.tm = n.tm; } return { t, w, c, n };
}
function startScene(id) { const { t, w, c } = playNode(id, []); S.scs = S.scs || []; if (!PSC.has(id)) S.scs.push(id); if (S.scs.length > SCENES.length - 4) S.scs.shift(); tell(t, w, null, c); return 1; }
function chooseScene(c, i) {
  SCNK = c.sn[0];
  const n = nodeAt(c), o = n.o[i], id = c.sn[0], s = sceneOf(id), who = s.who === 'gaffer' ? undefined : whoOf(s) || undefined, gm = o[3].mini, won = gm ? U.mres || (chance(.5) ? 'w' : 'l') : '', path = c.sn[1].concat(i, gm ? [won] : []), z = gm ? o[3][won] : o[3]; U.mres = ''; c.ch = c.o[i]; delete c.o; delete c.tm; delete c.lk; const had = !!ch(who || ''); z.do?.(); const r = playNode(id, path); let out = fx(val(o[1])); if (z.roll) out = out.concat(fx(chance(z.roll[0]) ? z.roll[1] : z.roll[2])); if (o[2] && who && had) { const q = trust(who, o[2], z.rm ? val(z.rm) : c.ch); if (q) out.push(q); } if (z.att) S.p.a[z.att] = clamp(S.p.a[z.att] + .35, 20, 99);
  const x = z.x || {}; tell(r.t, r.w, null, { ...r.c, fx: out, why: tf(val(z.why)) }); const cd = S.story[S.story.length - 1]; if (x.who || z.nx) cd.x = [{ k: 'who', id: x.who || 'love', nw: 1 }]; if (x.role && ch(who)) ch(who).role = x.role; if (x.fact) fact(val(x.fact)); if (x.msg) msg(val(x.msg[0]), tf(val(x.msg[1]))); if (x.post) post(x.post[0], tf(val(x.post[1]))); if (x.news) paper(tf(val(x.news[0])), tf(val(x.news[1]))); if (x.tw) fanChirp(tf(val(x.tw[0]))); if (x.grp) gsay(val(x.grp[0]), tf(val(x.grp[1]))); if (x.say) x.say.forEach(q => msg(val(q[0]), tf(val(q[1])))); if (s.arc) arcStep(s, z, c.ch); return {};
}
const sceneOk = s => (!S.scs || !S.scs.includes(s.id)) && (!s.c || s.c());
// A scene that fits what was typed, or a surprise when nothing was.
function findScene(t, who) { const l = SCENES.filter(sceneOk); if (who) { const z = l.filter(s => s.who === who); return z.length ? pick(z).id : null; } if (t) { const names = S.chat.filter(c => !c.grp && nzz(t).split(/[^\p{L}]+/u).includes(nzz(c.n.split(' ')[0]))).map(c => c.id), nid = names[0] && (/^p\d/.test(names[0]) ? 'friend' : names[0]); const z = l.filter(s => s.tg?.test(t) && (!nid || s.who === nid)); if (nid === 'friend') S.tmpf = names[0]; if (z.length) return z.sort((a, b) => (b.who === nid) - (a.who === nid))[0].id; if (nid) { const y = l.filter(s => s.who === nid); if (y.length) return y[0].id; } return null; } return l.length ? pickD(l, catS).id : null; }
