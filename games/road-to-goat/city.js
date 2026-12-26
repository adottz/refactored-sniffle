// Road to GOAT: the city. Fifteen places and the people in them. Every place has a story that goes on each time you come back.
// Written with SCN (see pre.js). {barber1}, {cafe1} ... are the first names of the people who work there.
for (const k in NPS) TK[k + '1'] = () => np1(k);
const WBG = () => /beach|sea\b|sands|copacabana|barceloneta/i.test(WK()) ? 'beach' : 'lake', QBG = () => mosq() ? 'mosque' : 'chapel';
const cost = n => () => S.cash < n && `Costs ${money(n)}`, give = (k, d, tr) => () => joinN(k, d, tr), pcs = () => !!(S.tot.g || S.p.pos === 'GK' && S.tot.ap > 2), cityS = (id, n, who, bg, w, t, o, x = {}) => SCN(id, { n, who: 'n_' + who, bg, w, lab: () => SPOT[x.p || who].n, ...x }, t, o);

// ---------- the barber ----------
cityS('t_barber0', 'The chair', 'barber', 'barber', 'The barber’s, a side street in {nb}', `Two chairs, one mirror with a crack in it, and a radio that only gets one station. Every seat along the wall is taken, and nobody on the wall is waiting for a haircut.

{barber1} shakes out the cape like a bullfighter. He looks at your head from three sides.

[{barber1}] "Who did this to you?" he says.

You say it was a man at home.

[{barber1}] "Was he angry?" The wall enjoys that. "So. What do we do?"`, [
  ['"The same as always. Short at the sides."', { mor: 3 }, 0, `He does it in eleven minutes and never once looks at his hands. The same as always turns out to be a little better than always.

He holds up the small mirror behind you. You nod at the back of your own head.

[{barber1}] "The first one is free," he says. "The second one costs double. That way you know I think you are staying."`, { why: 'The second one costs double' }],
  ['"You choose. I will close my eyes."', { aura: 4 }, 0, `Somebody on the wall breathes in.

You hear scissors, then the machine, and then the scissors being put away for a reason that you cannot see. A long time passes. Somebody says "careful", and not to you.

When you open your eyes it is still you. But somebody has turned up the sharpness.

[{barber1}] "There," he says. "Now you look like a person who arrives."`, { why: 'You closed your eyes in a stranger’s chair' }],
  ['"Something that people will talk about."', { fame: 3, aura: 3, mgr: -1 }, 0, `{barber1} turns to the wall. The wall confers. Seven heads nod.

It takes fifty minutes and a ruler.

You walk home past four windows and look into every one of them. In the morning {coach} stops in the middle of a sentence about pressing, looks at you, and never finds the sentence again.`, { grp: [() => S.pals[1], 'who let him leave the house like that. who. I want names'], why: 'The coach lost the end of his sentence' }]
]);
cityS('t_barber1', 'The wall', 'barber', 'barber', 'The barber’s', () => `The seven men along the wall have a subject today, and it stops when the bell on the door rings. You know that kind of quiet. The subject is you.

[A man with a newspaper] "We were only saying," he says, "that ${gkp() ? 'you punch too much. A goalkeeper has hands' : dfp() ? 'you never go forward. The grass up there is the same grass' : 'you do not shoot enough'}."

[{barber1}] "I told them that you have ears," {barber1} says. He is already holding the cape. "They do not believe it. They have only seen you on television."`, [
  ['"How many did you get last season?"', { aura: 3, fans: 2 }, 0, `[A man with a newspaper] "Nine," he says at once.

It goes quiet.

[A man with a newspaper] "Walking football," he says. "Over sixties. But they were good ones."

He shows you one of them, between the two chairs, with a can of hairspray for a post. He does the whole run. You have to admit that it was a good one.`, { do: give('barber', 'Cuts hair, knows everything two days early. Seven old men live on the wall of his shop.'), why: 'Nine goals, walking' }],
  ['Sit down, and let all seven of them finish', { mor: -1, mgr: 2 }, 0, `It takes exactly as long as the haircut. One says you lean back. One says you are too polite. One says nothing, he only shakes his head at the right moments.

On Monday you ask the assistant coach about the leaning back. He puts down his cup.

[The assistant coach] "Who told you that?" he says. "Because he is right."`, { do: give('barber', 'Cuts hair, knows everything two days early. Seven old men live on the wall of his shop.'), att: 'sho', why: 'Seven old men were right about one thing' }],
  ['"Then come and tell me there. All of you. I will get the tickets."', { cash: -700, fans: 5 }, 0, `They sit behind the bench, in a row, in exactly the order they have on the wall.

[{coach}] "Who are those men?" {coach} asks you afterwards.

You think that you are in trouble.

[{coach}] "The third one shouted something about our left side," he says. "It was useful."`, { lk: cost(700), do: give('barber', 'Cuts hair, knows everything two days early. Seven old men live on the wall of his shop.'), why: 'The wall came to the match' }]
]);
cityS('t_barber2', 'Half a head', 'barber', 'barber', 'The barber’s, a Saturday', `There is a boy in your chair, about six years old, and exactly half of his head is finished. He is crying without any noise, the way you cry when you have decided not to.

[{barber1}] "He wanted yours," {barber1} says. He is holding the machine behind his back. "He asked for it by name. Then he met the machine."

The other half is still long. His mother is studying the ceiling. The boy sees you in the mirror, and everything about him stops.`, [
  ['Sit down in the chair next to him. You go first', { mor: 4, fans: 3 }, 2, `You did not need a haircut. You had one nine days ago.

The boy watches the machine go up the side of your head. He watches it come back.

[The boy] "Does it bite?" he asks.

You say that it only hums.

He thinks about that. Then he turns round to face the front, holds on to both arms of the chair, and nods at {barber1} like somebody who is ready to be launched.`, { why: 'It does not bite, it hums' }],
  ['Tell him what you were afraid of', { mor: 4 }, 3, `You tell him about your first real match. How you locked yourself in the toilet and counted the tiles.

[The boy] "How many?" he says.

A hundred and twelve.

[The boy] "That is a lot of tiles," he says. He wipes his face with the cape. And then, to {barber1}, quite sternly: "You can do it now. But no talking."

Nobody in the shop says a word for nine minutes. It is a record.`, { fact: 'Before your first real match you counted 112 tiles in a toilet', why: 'A hundred and twelve tiles' }],
  ['"Leave it like that. And do mine the same."', { aura: 4, fame: 4, mgr: -1 }, 5, `[{barber1}] "No," {barber1} says.

You say yes. The boy says YES.

For one week there are two people in this city with half a haircut. There is a photo of you both, back to back with your arms folded, and it goes round the world twice. {kit} does not speak to you until Thursday, and even then only to ask if you are well.`, { post: ['city', 'half a haircut. his idea'], tw: ['HALF A HAIRCUT 😭 for a KID. protect this person at all costs'], why: 'Two people with half a haircut' }]
]);

// ---------- the corner café ----------
cityS('t_cafe0', 'Say it', 'cafe', 'dinner', 'The café on the corner, 8.40 a.m.', () => talksLike() ? `Four tables, a cake under a glass dome, a machine that sounds like a small train. She puts a cup in front of you before you have opened your mouth.

[{cafe1}] "You are the new one," she says. "My husband wanted to call the dog after you. On the first day! I said we wait."

The dog is lying under table two. It lifts one ear.` : `Four tables, a cake under a glass dome, a machine that sounds like a small train. She speaks nine words of English and has decided not to spend them on you.

You point at the board.

[{cafe1}] "No," she says. She puts her finger under the word. She taps it. "Say."`, [
  [() => talksLike() ? '"How long do you wait, usually?"' : 'Try to say it', { mor: 2 }, 0, () => talksLike() ? `[{cafe1}] "The last one, two years," she says. "Then he went to England. So now the dog is called Dog."

You look at Dog. Dog looks at the cake.

[{cafe1}] "It is nothing personal," she says, and puts a second sugar on your saucer. "We have been hurt."` : `What comes out makes a man at the bar put down his cup.

[{cafe1}] "Again."

You try it again. There are six tries, and she stands through all of them with her arms folded. On the sixth she turns round without a word and makes you the best cup of anything you have ever had.

According to {pal}, who you ask later, the first five times you had ordered a small horse.`, { do: () => { S.lv.lang = Math.max(S.lv.lang || 0, 1); }, why: () => talksLike() ? 'The dog is called Dog' : 'Six tries, one coffee' }],
  [() => talksLike() ? '"What does the dog think?"' : 'Draw it on a napkin', { mor: 4 }, 0, () => talksLike() ? `She bends down and asks him. You had not expected that.

The dog gets up, one leg after the other. He comes over, puts his chin on your shoe, sighs, and goes to sleep there.

[{cafe1}] "Hm," she says. She gets a cloth and wipes a table that was clean. "He did not do that for the last one."` : `You draw a cup. Next to it, because it looks lonely, you draw a sandwich.

She holds the napkin away from her like a lawyer with a contract. She takes the pen out of your hand and corrects the sandwich. Then she makes both, and while you are eating she pins the napkin to the wall behind the till.

It is still there in the spring.`, { why: () => talksLike() ? 'He did not do that for the last one' : 'She corrected the sandwich' }],
  [() => talksLike() ? '"Give me until Christmas. Then you can call him what you like."' : 'Point harder', { aura: 3 }, 0, () => talksLike() ? `[{cafe1}] "Christmas," she says. She takes the calendar off the wall, the one from the butcher, turns to December, and writes something in the square for the 24th.

You lean over to see. It says DOG? with a question mark.` : `She points back.

It goes on for some time: two people pointing at each other over a cake. The man at the bar moves his chair to see better.

You leave with a tea that you did not want. At the door you look round. She is already writing the word out for you, large, in capital letters, and she sticks it on the inside of the window for tomorrow.`, { why: () => talksLike() ? 'The dog has a deadline' : 'The word is waiting in the window' }]
]);
cityS('t_cafe1', 'Four out of ten', 'cafe', 'papers', 'The café on the corner', `There is a man in the corner who gives marks. For the paper. Every Monday, one to ten. You never knew what he looked like, and now you do: he has egg on his tie, and he does the crossword in pen.

{cafe1} carries your cup straight past your table and puts it down on his.

[{cafe1}] "Sit," she says. "I am tired of it. You read him, he looks at you, nobody says good morning."

He takes off his glasses. Without them he looks like somebody’s uncle.`, [
  ['"What is a six?"', { mgr: 2 }, 0, `He is so surprised that he answers.

[The man with the pen] "A six is a professional," he says. "Did the work, gave the ball to his friends. A seven, I remember him in the car home." He thinks. "An eight, I ring my brother."

You ask when he last rang his brother.

He looks out of the window. You can see him counting years.

[The man with the pen] "You are good for that," he says. "That is what makes me so angry on Mondays."`, { fact: 'The man who gives marks in the paper rings his brother for an eight', att: 'men', do: give('cafe', 'Runs the corner café. Says very little and feeds everybody. Her dog decides who stays.'), why: 'He rings his brother for an eight' }],
  ['"You gave me a four."', { aura: 3 }, 0, `[The man with the pen] "It was a three," he says. "My editor is a soft man."

{cafe1} makes a noise behind the machine that might be a cough.

You both look at your cups. Then he turns the crossword round and pushes it to the middle of the table.

[The man with the pen] "Seven letters," he says. "Has a lot of talent and does not track back."

It is your name, if you spell it wrong. You both laugh, and you both pretend that you did not.`, { do: give('cafe', 'Runs the corner café. Says very little and feeds everybody. Her dog decides who stays.'), why: 'Seven letters, does not track back' }],
  ['Say good morning. Drink the coffee. Pay for both', { fans: 2, mor: 2 }, 0, `You talk about the weather. You talk about the egg. At no point does either of you mention football, and it hangs over the table like a lamp.

When you have gone, he asks {cafe1} for the bill, and she tells him.

On Monday you get a five for a match in which you were a four. {pal} reads it out in the dressing room. Nobody can explain it.`, { do: give('cafe', 'Runs the corner café. Says very little and feeds everybody. Her dog decides who stays.'), why: 'One mark extra for good manners' }]
]);
cityS('t_cafe2', 'The empty nail', 'cafe', 'dinner', 'The café on the corner, after closing', `Over the coffee machine there are eleven photos. A singer. A cyclist. The last mayor who was any good. Next to him there is a nail with nothing on it. It was there before you came.

Today {cafe1} is standing on a chair with a hammer in her apron.

[{cafe1}] "That nail," she says, not looking at you, "was for the one who went to England."

She holds out her hand, palm up. She wants a photo.`, [
  ['The first goal. Arms out, mouth open', { fans: 4, aura: 3 }, 4, () => `${gkp() ? 'It is a save, in your case, and your mouth is open even wider.' : 'You look completely mad in it. There is grass on your teeth.'}

[{cafe1}] "This is how you look when you are happy?" she says. She hangs it up. She gets down from the chair, walks to the door, and looks at it from there. She comes back and moves it three millimetres.

[{cafe1}] "Good," she says. "Now nobody can sit under it and be sad."`, { why: 'Eleven photos, and then yours' }],
  ['The napkin. Or the dog. Something from here', { mor: 5 }, 7, `So it is a photo that her husband takes, on the spot, with a phone that has a cracked lens: you, {cafe1}, the machine, and the dog, who is looking the other way.

[{cafe1}] "I was not ready," she says.

It is the worst photo on the wall by some distance. People ask about it more than about the singer.`, { fact: 'The worst photo on the wall of the corner café is you, the owner and the dog', why: 'The worst photo on the wall is yours' }],
  ['"Leave it empty. Not yet."', { aura: 5, mgr: 1 }, 3, `She looks down at you from the chair for so long that the milk boils over behind her.

[{cafe1}] "The last one gave me a photo in his first week," she says. "It was signed."

She hits the nail once more with the hammer, so that it is properly in.

[{cafe1}] "It holds," she says. "It can wait."`, { fact: 'You asked the café to leave the nail on the wall empty for now', why: 'The nail can wait' }]
], { p: 'cafe' });

// ---------- lessons ----------
cityS('t_teach0', () => talksLike() ? 'The paper you never handed in' : 'No football', 'teach', 'papers', 'A classroom over a bakery, 5 p.m.', () => talksLike() ? `It smells of bread and chalk. Twelve small chairs, one big desk, and on the desk there is a folder with your name on it.

[{teach1}] "You left school with one paper missing," she says. "One. You were at a tournament." She opens the folder. "It is not very difficult. It is about a poem. You could have it done by October."

The poem is eleven lines long. It is about a horse, as far as you can see.` : `It smells of bread and chalk. Twelve small chairs, one big desk. {teach1} has written a list of words on the board, and all of them are crossed out.

[{teach1}] "Goal. Ball. Offside. Tired. Good game," she reads. "You will not say these here. Everybody who comes from your building can say these. After three years they can say these, and they cannot buy a stamp."

She sits down on a small chair opposite your small chair.

[{teach1}] "So," she says. "Who are you?"`, [
  [() => talksLike() ? '"What does the horse want?"' : 'Tell her. With nineteen words and both hands', { mor: 3 }, 0, () => talksLike() ? `[{teach1}] "THAT," she says, and she hits the desk so hard that a pen jumps off, "is the paper. That is the whole paper."

You stay for an hour. It turns out that the horse wants to go back to a field that is not there any more. You had not planned to have a feeling about it. You have a feeling about it on the bus.` : `You are the street. You are the mother who shouts from the window. You are a train, a ball under a bed, a friend who sits on the kitchen counter. You run out of words by the second street, and do the rest with your arms.

She does not help you once. At the end she writes one sentence on the board, slowly, and you read it out loud. It says: I AM FAR FROM HOME AND I AM FINE.

[{teach1}] "Is it true?" she says.

You say it is nearly true. She teaches you the word for nearly.`, { do: () => { S.lv.lang = Math.max(S.lv.lang || 0, 1); }, att: 'men', why: () => talksLike() ? 'You had a feeling about a horse' : 'You learned the word for nearly' }],
  [() => talksLike() ? '"I am a footballer. Why do I need a poem?"' : 'Ask her who SHE is', { aura: 2 }, 0, () => talksLike() ? `She does not get angry. She takes off her glasses and cleans them.

[{teach1}] "My father was a footballer," she says. "Until a Tuesday. He was twenty-four." She puts the glasses back on, and looks at you through them. "After that he had a lot of evenings."

You take the poem with you. Nobody says anything about it.` : `She laughs. It is a surprised laugh, and it does not get out much.

Then she tells you, slowly, with pictures on the board: a village, a bus, a man who plays the accordion badly, two daughters, one of whom speaks to her. You understand a third of it. You understand the important third.

[{teach1}] "Nobody asks," she says. She wipes the bus off the board. "Come on Thursday. Bring a stamp."`, { do: () => { S.lv.lang = Math.max(S.lv.lang || 0, 1); }, why: () => talksLike() ? 'After that he had a lot of evenings' : 'You understood the important third' }],
  [() => talksLike() ? 'Ask if {pal} can come and do it with you' : '"Can I say tired one last time?"', { team: 2, mor: 2 }, 0, () => talksLike() ? `{pal} has two papers missing, it turns out. He sits on one of the small chairs with his knees next to his ears.

[{teach1}] "And you?" she asks him. "What do you think the horse wants?"

[{pal}] "Somebody to talk to," {pal} says, straight away, and then he goes red to the tips of his ears.

It becomes a thing you do on Thursdays. Nobody in the dressing room is allowed to know.` : `[{teach1}] "Once," she says.

You say it. You mean it, you had a double session. She looks at your legs, and at the clock. She goes down to the bakery and comes back with two rolls, still hot.

You eat them on the small chairs without talking. It is the first lesson, and you learn the words for butter, crumb and stairs.`, { do: () => { S.lv.lang = Math.max(S.lv.lang || 0, 1); }, why: () => talksLike() ? 'Thursdays, with a poem' : 'Butter, crumb and stairs' }]
]);
cityS('t_teach1', () => talksLike() ? 'Three hours, no phone' : 'Homework', 'teach', 'papers', 'A classroom over a bakery', () => talksLike() ? `The exam is in a gym with ninety desks in it. Everybody else is seventeen and has slept. You came straight from the airport with a bruise the size of a plate, and the desk is too low for your knees.

The paper goes face up. The poem is there. It is not the horse. It is a different poem, about a bridge.` : `The homework is one sentence. Go to the market. Come back with one lemon. No pointing, no phone, no English.

[{teach1}] "The woman in row C," she says, "is not patient. That is why I send people to her."

There are six people behind you in row C. The woman has a knife in one hand and a fish in the other. She lifts her chin at you. It means: speak.`, [
  [() => talksLike() ? 'Ask what the bridge wants' : 'Say the sentence you practised all night', { mor: 3 }, 2, () => talksLike() ? `You write for two hours and forty minutes. Your hand hurts in a place where no hand has ever hurt in training.

The bridge wants somebody to cross it. You are quite sure about that.

On the way out a boy with a rucksack stops you. He does not want a photo. He wants to know what you put for question four.` : `You say it. The whole sentence, with the word for please in the right place.

There is a silence. The knife comes down.

[A woman with a fish] "ONE lemon?" she says.

You had not practised a second sentence. You stand there. Then you hear yourself say, in a language that is not yours, that your teacher is very strict.

The whole queue laughs. You get four lemons, some parsley, and a slap on the arm.`, { do: () => { S.lv.lang = Math.max(S.lv.lang || 0, 2); }, att: 'men', fact: () => talksLike() ? 'You sat an exam about a poem with a bridge in it' : 'You bought four lemons without a word of English', why: () => talksLike() ? 'The bridge wants somebody to cross it' : 'Four lemons, no pointing' }],
  [() => talksLike() ? 'Write about somebody you know instead' : 'Panic. Say the only sentence that comes', { mor: 2 }, 1, () => talksLike() ? `You write about your mother. She crosses a bridge in it, with two bags, in the rain, on the way to one of your matches. It has nothing to do with the poem, until the last line, when it does.

You put the pen down. You look up. Eighty-nine heads are bent over eighty-nine desks. It is the quietest full house you have ever played.` : `What comes is: I AM FAR FROM HOME AND I AM FINE.

The woman lowers the fish.

[A woman with a fish] "Oh, sweetheart," she says. You do not know the word, but you know the word.

You leave with a lemon, a bag of tomatoes, half a melon, and an invitation to somebody’s wedding.`, { do: () => { S.lv.lang = Math.max(S.lv.lang || 0, 2); }, why: () => talksLike() ? 'The quietest full house you ever played' : 'Far from home, half a melon' }]
]);
cityS('t_teach2', () => talksLike() ? 'The envelope' : 'The joke', 'teach', 'dressing', () => talksLike() ? 'The training ground, noon' : 'The dressing room', () => talksLike() ? `It comes to the club, because that is the address you gave. {kit} brings it in on top of a pile of socks.

Everybody knows what it is. Nobody was supposed to know. {pal} is standing on one leg.

[{kit}] "Shall I open it?" {kit} says. "I have never opened one of those."` : `You have been working on it for a week with {teach1}. It is a joke about a goalkeeper, a priest and a duck. It is not good. She says that this is important: nobody trusts a foreigner with a good joke.

There is a gap in the noise. It is as wide as a door. You could.`, [
  [() => talksLike() ? 'Let him open it' : 'Go through the door. Tell it', { team: 6, mor: 4 }, 3, () => talksLike() ? `He does it with a boot knife, very carefully. He reads it. He takes off his cap.

[{kit}] "Passed," he says. His voice goes somewhere. "With a mark. A good mark. For a BRIDGE."

Somebody throws a boot in the air. {coach} comes in to see what the noise is, reads the letter, reads it again, and asks if you would perhaps like to do the team talk.` : `It goes well as far as the priest. Then you say the wrong word for duck.

Nobody breathes. {pal2} looks at {pal3}. And then the whole room goes over like a wall. Somebody has to sit down. {kit} is holding on to a shelf.

You never find out what you said. {teach1} goes red when you ask her, and gives you no homework for a week.

But from then on they talk to you at their normal speed.`, { do: () => { S.lv.lang = Math.max(S.lv.lang || 0, 4); joinN('teach', 'Teaches language and literature over a bakery. Strict, funny, brings hot rolls.', 66); }, fact: () => talksLike() ? 'You finished school with a paper about a bridge' : 'You told a joke about a duck in the dressing room and got one word very wrong', why: () => talksLike() ? 'You passed, with a mark, for a bridge' : 'The wrong word for duck' }],
  [() => talksLike() ? 'Take it home and open it with your mother on the phone' : 'Wait. Tell it to {kit} on his own first', { mor: 6 }, 2, () => talksLike() ? `[Mom] "Read it," she says. "No. Wait. Let me sit. Now."

You read it.

There is nothing on the line for a while, only the tap.

[Mom] "I have two things from you on this wall," she says in the end. "One is a shirt. Put the other one in the post tomorrow. Registered."` : `He listens to the end with a sock in each hand.

[{kit}] "Say the last word again," he says.

You say it.

[{kit}] "That is not a duck," says {kit}. He explains what it is. Then he teaches you the right one, and on Friday you tell it to all of them, and it gets a polite laugh. {kit} catches your eye across the room, and has to leave.`, { do: () => { S.lv.lang = Math.max(S.lv.lang || 0, 4); joinN('teach', 'Teaches language and literature over a bakery. Strict, funny, brings hot rolls.', 66); }, why: () => talksLike() ? 'The other thing on the wall' : 'That is not a duck' }]
]);

// ---------- the street court ----------
cityS('t_court0', 'Winner stays', 'uncle', 'court', 'The street court, dusk', `Concrete, one bent goal, one goal painted on a wall. Twenty people on the kerb, and nobody has a watch.

{uncle1} runs it from a camping chair. He has a whistle, but nobody has ever heard it.

[{uncle1}] "Winner stays, loser buys the water," he says. He looks at your trainers, then at your face, then at your trainers again. If he knows who you are, he is keeping it to himself. "You are with those three. They have lost eleven in a row. Do not take it personally."`, [
  ['Play', { fit: -3 }, 0, { mini: ['rondo', { title: 'Winner stays', how: 'Small court. Keep it moving between your three.' }], w: `Your three have been losing for so long that they have forgotten how to stand. After two minutes they remember.

The big one keeps it under his foot for a second longer than he needs to, just to feel it. You win that one. You win the next four. When it is too dark to see the ball the girl on your team plays by ear, and she is better.

[{uncle1}] "Water," {uncle1} says to the other side, with deep satisfaction.`, l: `It is a small court, and there is no referee, and somebody’s little brother takes the ball off you as if you had been holding it for him.

Twelve in a row, then. The big one on your team puts his arm round you.

[The big one] "You get used to it," he says kindly.

You buy the water. Twenty-one bottles. {uncle1} counts them.` }, { roll: [1, { mor: 4, aura: 2 }, {}], att: 'dri', why: 'Nobody had a watch' }],
  ['Say that you should not. The club. The knees', { mgr: 1, mor: -1 }, 0, `[{uncle1}] "Of course," he says. "The knees."

He moves his bag off the other camping chair. You sit in it for an hour, and he tells you about every single player: this one works nights, that one should have been a professional, and she already is, only nobody has told her yet.

You know more about football when you get up than when you sat down.`, { att: 'men', why: 'The best seat on the court' }],
  ['Play, but in goal', { mor: 4, fans: 1 }, 0, () => `${gkp() ? 'It is concrete, so nobody dives. You dive.' : 'You have not been in goal since you were nine. You remember why.'}

You stop one with your face. The whole kerb stands up. Somebody’s grandmother applauds from a balcony with two pan lids.

[{uncle1}] "THAT is a knee," {uncle1} shouts, although it was very clearly your nose. For the rest of the evening, people make you hold the bottle of water against it, and you have never felt so welcome in this city.`, { why: 'You stopped one with your face' }]
], { p: 'court' });
cityS('t_court1', 'The old trick', 'uncle', 'court', 'The street court, Sunday morning', `It is early and the court is empty, apart from {uncle1}, who is sweeping it. He puts the broom against the fence.

[{uncle1}] "You do a thing," he says. "Before you go past somebody, you look at where you are going. For this long." He holds his thumb and one finger a little way apart. "I am sixty-three, and I could take it off you."

You say that he could not.

He rolls the ball out from under the camping chair with the side of his slipper.`, [
  ['Go past him', { mor: -2 }, 0, `He takes it off you.

He gives it back. He takes it off you again. The third time he does it with the broom.

[{uncle1}] "Look at the pigeon," he says. "No, not me. The pigeon." There is a pigeon on the painted goal. You look at the pigeon, and your foot goes the other way on its own, and you are past him, and he is standing there with his arms out like a man who has lost a hat.

[{uncle1}] "There," he says, delighted. "It took my father a year to teach me that. But we had better pigeons."`, { att: 'dri', fact: '{uncle1} from the street court taught you to look at the pigeon', do: give('uncle', 'Runs the street court from a camping chair. Sixty-three, still takes the ball off everybody.'), why: 'Look at the pigeon' }],
  ['Ask him who he used to be', { mor: 2 }, 0, `[{uncle1}] "Nobody," he says. Then he picks up the broom again and sweeps a place that he has already swept.

[{uncle1}] "I had a trial once. I had a letter. I went to the wrong station." He laughs. It is not a sad laugh, he has had forty years to work on it. "There are two with nearly the same name. By the time I got there they were putting away the cones."

He sweeps.

[{uncle1}] "So I made my own station," he says, and he points with the broom at the whole of it: the bent goal, the painted goal, the kerb.`, { fact: '{uncle1} from the street court missed his only trial because he went to the wrong station', do: give('uncle', 'Runs the street court from a camping chair. Went to the wrong station once.'), why: 'He made his own station' }]
], { p: 'court' });
cityS('t_court2', 'The light', 'uncle', 'court', 'The street court, 9 p.m.', `The light went on Tuesday. There was only ever the one. Now everybody is sitting on the kerb in the dark with a ball, being sensible about it.

[{uncle1}] "The city says spring," {uncle1} tells you. "They did not say which."

Two boys have pointed a scooter at the painted goal, with the headlamp on. It lights up a circle the size of a table. They are playing in the circle.`, [
  ['Pay for a new light. Two of them. And do not say who', { cash: -9000, mor: 5 }, 5, `Eleven days later a van comes. Two men with a ladder, no logo. They will not say who sent them, because you asked them not to, and they are very bad at it.

You are on the bench on the other side of the road with your hood up when it goes on. The whole street says the same word at the same time. It is "Oh."

Nobody goes home until midnight. {uncle1} does not come over. He only looks across the road, for a moment, and blows the whistle. Nobody has ever heard it before.`, { lk: cost(9000), fact: 'You paid for the light on the street court, and only {uncle1} knows', do: () => { S.lv.light = 1; }, why: 'The whole street said oh' }],
  ['Put it on Gram. The mayor has a phone, too', { fame: 2, fans: 5 }, 2, `You film the scooter, and the circle, and the two boys. You do not say anything on it. You put the name of the street.

In the morning it has been seen four million times. In the afternoon there is a man from the town hall with a tie and a drill.

[{uncle1}] "Spring came early," {uncle1} says. He holds the ladder for him.`, { post: ['city', 'they are playing by the light of a scooter. one street, one lamp'], do: () => { S.lv.light = 1; }, why: 'Spring came early' }],
  ['Go and play in the circle', { mor: 6, fit: -1 }, 3, `There is room for one touch. That is all. If you take two, you are in the dark.

So it goes tack, tack, tack, from edge to edge, five of you, and then nine, and the scooter boy keeps kicking the starter to keep the battery up. Nobody scores. You cannot see the goal.

A week later the light works again. For a while they all stand under it, and then somebody goes over and switches it off, and starts the scooter.`, { att: 'pas', why: 'One touch, or you are in the dark' }]
], { p: 'court' });

// ---------- the driving school ----------
cityS('t_drive0', 'The clutch', 'drive', 'carpark', 'A car park behind a supermarket', `The car is white and has been hit on every corner. On the roof there is a sign with an L on it as big as a pizza box. {drive1} gets in on the other side, moves the seat back, crosses himself, and clicks his seat belt twice to be sure.

[{drive1}] "I have taught four of your lot," he says. "Fast feet, all of you. The clutch does not like fast feet. The clutch is a cat."

He gives you the key.`, [
  ['Treat it like a cat', { mor: 3 }, 0, `You let it come to you. It takes for ever. The car begins to roll so slowly that at first neither of you notices.

[{drive1}] "Oh," says {drive1}.

You do one whole lap of the car park at the speed of a lady with a trolley. The lady with the trolley overtakes you. It is one of the ten best moments of your life, and you cannot tell anybody.`, { do: () => { S.lv.dr = 1; }, why: 'The clutch is a cat' }],
  ['How hard can it be', { mor: 1, aura: 1 }, 0, `The car jumps forward, thinks about it, and dies.

It does that nineteen times. On the twentieth {drive1} reaches over and pulls the handbrake, without any hurry.

[{drive1}] "In the match on Saturday," he says, "you hit a ball sixty metres on to somebody’s chest. I saw that. I told my wife, I am teaching him on Monday." He looks through the windscreen for a while. "I am going to have to talk to her."`, { do: () => { S.lv.dr = 1; }, why: 'Nineteen times' }]
], { p: 'drive' });
cityS('t_drive1', 'The roundabout', 'drive', 'carpark', 'The ring road, rush hour', `It has four lanes and six exits, and nobody has ever explained the rules to anybody. You have been going round it for a while now.

[{drive1}] "That was ours," {drive1} says, as an exit goes past.

It goes past again. A van next to you hoots. The driver looks across, looks again, lets go of his wheel with both hands and points at you with all ten fingers.

[{drive1}] "He is not looking at the road," says {drive1}. He sounds quite calm. He has his eyes shut.`, [
  ['Breathe. Look where you want to go, not at the van', { mor: 3 }, 0, () => `${S.lv.pl.court > 1 ? 'It is the pigeon again. It is always the pigeon. ' : ''}You look at the gap, and not at the van, and the gap comes to you.

You are out. There is a street with trees and nobody on it. You stop at the side, both hands on the wheel, and you hear the engine tick.

[{drive1}] "Same as football?" says {drive1}, with one eye open.

You say it is much worse.`, { att: 'men', do: () => { S.lv.dr = 2; }, why: 'Look at the gap, not at the van' }],
  ['Wave at the van driver', { fans: 3, mor: 2 }, 0, `He waves back. He opens his window. You open yours, which takes some finding, and you wash the windscreen first by mistake.

[The van driver] "SATURDAY!" he shouts.

You shout that you will try.

He leans over and stops all four lanes for you with one arm out of the window, like Moses. You sail through. {drive1} salutes him.`, { do: () => { S.lv.dr = 2; }, why: 'He stopped four lanes like Moses' }]
], { p: 'drive' });
cityS('t_drive2', 'The examiner', 'drive', 'carpark', 'The test centre, 7.50 a.m.', `The examiner has a clipboard and no face. She does not say good morning, she says your surname with a full stop after it.

[{drive1}] "I will be over there," {drive1} says. He points at a bench. He has brought a flask. "Whatever happens, do not wash the windscreen."

You have taken penalties in front of forty thousand people. Your left leg is shaking so much that the key chain rattles.`, [
  ['Turn the key', {}, 0, { mini: ['slalom', { title: 'The driving test', how: 'Slide a finger to steer. Do not touch anybody.' }], w: `Twenty-six minutes. A bus, a school, a dog without an owner, a hill start with a lorry breathing down your neck.

She writes something. She turns the page over, and writes something on the back.

[The examiner] "You are very polite to pedestrians," she says at last. It is the first sentence she has said with a verb in it. "Passed."

{drive1} is standing on the bench. He has been standing on it for some time.`, l: `It was going so well. Then there was a cone, and the cone had been there the whole time, everybody agrees on that.

[The examiner] "Next month," she says. She takes the cone out from under the car herself.

{drive1} pours you what is left in the flask.

[{drive1}] "I failed four times," he says. "And look at me now."

You look at him now. You both begin to laugh, in the car park, at ten past eight in the morning.`, wx: { do: () => { S.lv.lic = 1; joinN('drive', 'Driving instructor. Calm, eyes shut, has a flask for everything.', 62); }, roll: [1, { mor: 8, aura: 2 }, {}], fact: 'You passed your driving test', why: 'Very polite to pedestrians', msg: ['mom', 'You are DRIVING now?? In a car?? With other cars??'], post: ['car', 'be careful out there. I am allowed on the road'] }, lx: { do: () => { S.lv.pl.drive = 2; }, roll: [1, { mor: -3 }, {}], why: 'The cone had been there the whole time' } }]
], { p: 'drive' });

// ---------- the studio ----------
cityS('t_studio0', 'The booth', 'prod', 'music', 'A basement, no windows, 9 p.m.', `There are egg boxes on the walls, a sofa that has eaten people, and a fern that is dead or resting. {prod1} spins round on his chair once before he says anything. It is his way of thinking.

[{prod1}] "Everybody from your team comes here once," he says. "They want to sound rich. Then they hear their own voice, and they go home."

He points at the glass box with the microphone in it.

[{prod1}] "Say something. Anything. Not your name."`, [
  ['Say what you had for breakfast', { mor: 4 }, 0, `Two eggs, bread, the end of a cucumber.

He plays it back. He puts a drum under it. He takes the word cucumber, turns it round, and makes it into something that sounds like rain on a tin roof.

You stay on the sofa until two in the morning. At some point the fern moves.

[{prod1}] "You did not try," he says. He seems very pleased about it. "Do you know how rare that is?"`, { why: 'Two eggs, bread, a cucumber' }],
  [() => bfC().id === 'mom' ? 'Read out the last message from home' : 'Read out the last message {bf} sent you', { mor: 3 }, 0, () => `It is long, it has no full stops, and in the middle of it there is a story about a fridge.

{prod1} stops spinning.

[{prod1}] "Again," he says. "The bit with the fridge. As if you were telling it to somebody who is ill."

You do it again. He does not put anything under it at all. He only makes the room around your voice a bit bigger, and then a bit colder, and you are standing at home, in the kitchen, in the dark.`, { why: 'The bit with the fridge' }],
  ['Ask him to go first', { aura: 2, team: 1 }, 0, `[{prod1}] "Me?" says {prod1}. He laughs. You hold the door of the booth open for him.

He goes in. He looks smaller behind the glass. He puts his mouth much too close to the microphone, and then he sings eight bars of something, quite high, and it is so good that you forget to press stop.

[{prod1}] "Delete that," he says when he comes out.

You say yes. You do not say when.`, { fact: '{prod1} the producer can really sing, and nobody is supposed to know', why: 'Eight bars nobody was meant to hear' }]
], { p: 'studio' });
cityS('t_studio1', 'Sixteen bars', 'prod', 'music', 'The basement', () => `He has made something. It is four notes, and it goes round, and each time it goes round you know it a bit better. It sounds like {st} at five in the morning.

[{prod1}] "Sixteen bars are free," he says. "I tried to put a friend of mine on it. He talked about his watch."

He pushes a pencil across the table. It has been chewed by somebody famous.

[{prod1}] "What do you know that he does not?"`, [
  ['Write about the last bus home', { mor: 4, aura: 2 }, 3, () => `You write about the driver who used to wait. Eleven o’clock at night, your bag bigger than you were, him pretending to check his mirrors until you came round the corner.

You read it out. It does not rhyme very much.

{prod1} plays the four notes. He plays them again. He has turned his chair to the wall.

[{prod1}] "Did you ever tell him?" he asks.

You had not thought about that. You think about it all the way home.`, { fact: 'You wrote sixteen bars about the bus driver who used to wait for you', why: 'He pretended to check his mirrors' }],
  ['Write about being the best. Loudly', { aura: 5, fame: 1, team: -1 }, 1, `It rhymes. Everything rhymes. You rhyme your own name with a car, a country, and a kind of cheese.

{prod1} nods along, and the longer he nods the more careful his face gets.

[{prod1}] "It is good," he says. "It is very loud, and it is good." He saves it under a name that you see over his shoulder. The name is WATCH 2.

You go home. At half past three you sit up in bed.`, { do: () => { S.lv.w2 = 1; }, why: 'He saved it as Watch 2' }],
  ['Leave them empty. Let the four notes do it', { aura: 3, mor: 2 }, 4, `You both listen to nothing for sixteen bars. It takes forty seconds. It is astonishing how much is in there: a pipe, his chair, a taxi over your heads.

[{prod1}] "Oh, no," {prod1} says quietly. "That is better. Now I have to do that every time."`, { why: 'Forty seconds of nothing' }]
], { p: 'studio' });
cityS('t_studio2', 'What is it called', 'prod', 'music', 'The basement, very late', `It is finished. It is two minutes and nineteen seconds long. {prod1} has his finger over the key and is not pressing it.

[{prod1}] "Once it is out, it is out," he says. "I need a name for the file. And I need a name for you."`, [
  ['Your own name', { fame: 5, fol: .04, mgr: -1 }, 3, () => `By the morning it has gone round every phone in the country. Half of them love it. The other half love it as well, but as a joke.

{coach} says nothing. In the video room, when the lights go down, somebody has put it under the clips of last week’s mistakes. It fits very well.

[{pal}] "I cried at the second bit," {pal} tells you in the corridor. "If you tell anybody I will deny it."`, { post: ['studio', '2:19. be kind'], tw: ['HE MAKES MUSIC?? and it is GOOD?? this is not fair'], do: give('prod', 'Producer in a basement without windows. Spins on his chair when he thinks. Can sing, denies it.'), fact: 'You put out a song under your own name', why: 'Two minutes and nineteen seconds' }],
  ['A name nobody knows', { mor: 6, aura: 3 }, 5, () => `You take the name of the street you come from.

It gets four hundred plays in the first week. Then it gets nine thousand. In October you are sitting in a taxi, and it comes out of the radio, between the traffic and an advert for sofas, and the driver turns it up.

[The taxi driver] "Who is this?" he says to himself.

You look out of the window. You have never kept a better secret in your life.`, { fact: 'You put out a song under a secret name, and it was on the radio in a taxi', do: give('prod', 'Producer in a basement without windows. Spins on his chair when he thinks. Keeps your secret.'), why: 'The best secret you ever kept' }],
  ['Do not put it out. Send it to one person', { mor: 4 }, 4, () => `You send it to ${bfC().id === 'mom' ? 'your mother' : '{bf}'}. No message with it.

The answer comes after two minutes and nineteen seconds. It is only a photo: a phone on a kitchen table, leaning on a sugar bowl, playing, and round it there are nine chairs.`, { fact: 'You made one song, and only the kitchen at home has heard it', do: () => { trust(bfC().id, 6, 'You sent them the song and nobody else'); joinN('prod', 'Producer in a basement without windows. Spins on his chair when he thinks.', 60); }, why: 'Nine chairs round a sugar bowl' }]
], { p: 'studio' });

// ---------- the shelter ----------
cityS('t_dogs0', 'Number nine', 'dogs', 'shelter', 'The shelter, at the end of the line', `Everything barks. {dogs1} has a bucket in each hand and shouts over it without seeming to notice.

[{dogs1}] "Visitors take one round the field," she shouts. "The sweet ones are at the front. Everybody wants the sweet ones."

At the far end it is quiet. The last cage is number nine. There is something in it that is part shepherd, part sofa, with one ear up and one ear that has retired. It is not barking. It has turned its back.

[{dogs1}] "Not him," says {dogs1}. "He does not do people."`, [
  ['Sit down in front of number nine. Also with your back to him', { mor: 3 }, 0, `The floor is cold. You eat an apple. You tell the wall about training.

After twenty minutes something breathes on your neck. It breathes in, for quite a long time, and out again. When you turn round he is back in his corner, looking at the ceiling as if nothing had happened.

{dogs1} is standing there with her buckets. She has stopped shouting.

[{dogs1}] "Three years," she says. "He has never done that. What did you say to him?"

You say you told him about the offside line.`, { why: 'He breathed on your neck' }],
  ['Take a sweet one from the front', { mor: 5 }, 0, `It is white and small and so happy to see you that it falls over. You do one lap of the field. It introduces you to every single blade of grass.

By the time you bring it back a family is standing there with a lead that they have just bought. That is how fast it goes, at the front.

On your way out you pass number nine. He has turned round. When he sees that you have seen it, he turns back.`, { why: 'He looked, and pretended he had not' }]
], { p: 'dogs' });
cityS('t_dogs1', 'He waits', 'dogs', 'shelter', 'The shelter', `[{dogs1}] "You are late," {dogs1} says.

You did not know that you had a time.

[{dogs1}] "HE knew," she says. She points with her chin. Number nine is standing at the front of his cage, exactly in the middle, like a doorman. When he sees you he sits down, so that it does not look as if he had been standing.

She puts a lead in your hand. It has never been used.`, [
  ['Walk. Say nothing', { mor: 5, fit: 1 }, 3, `He walks on the outside, between you and the road. You try to change sides, and he changes back.

Halfway round the field a boy kicks a ball over the fence. It lands in front of the two of you. Number nine looks at it. He looks at you. Then he stops it, with one paw, dead, and waits for you to do something about it.

[{dogs1}] "What was THAT?" {dogs1} shouts from the gate.

A holding midfielder, you think.`, { why: 'A holding midfielder with one ear' }],
  ['Let him off the lead', { aura: 2, mor: 4 }, 3, `{dogs1} puts down both buckets.

He stands there. He looks at the field, and the field is very big. He goes ten metres. He looks round. You have not moved. He goes thirty. And then he runs, and he is not part sofa any more, he is all shepherd, with his one good ear flat against his head, round and round and round.

He comes back because he wants to. He puts his head against your knee, hard, like somebody shutting a door.`, { why: 'He came back because he wanted to' }]
], { p: 'dogs' });
cityS('t_dogs2', 'The form', 'dogs', 'shelter', 'The shelter, the office', () => `It is a pink form. There are boxes on it. Garden yes or no. Children yes or no. How many hours a day will the animal be alone.

[{dogs1}] "You are away every third day," says {dogs1}. "You live in ${{ host: 'somebody’s spare room', digs: 'a corridor full of boys', mom: 'a flat with your mother' }[S.lv.home] || 'a flat'}." She is saying it because somebody has to. Number nine is lying across your feet as if he had been delivered there.

[{dogs1}] "Convince me," she says.`, [
  [() => `Call him ${S.lv.dn = S.lv.dn || pick(['Six', 'Lemon', 'Sir', 'Bruno', 'Biscuit'])} and sign`, { mor: 8 }, 6, () => `You have a list. {kit} will take him on match days, he has already bought a bowl. ${{ host: '{host1} says that a dog is less work than you are.', digs: 'The boys in the corridor have voted, and it was eleven to nothing.', mom: 'Your mother says absolutely not. She has knitted something.' }[S.lv.home] || 'The neighbour with the trombone wants him for company.'} There is always somebody.

{dogs1} reads the list twice. She stamps the form.

[{dogs1}] "Name?" she asks.

You say it. The good ear goes up, and then, slowly, like an old lift, so does the other one.`, { do: () => { S.lv.dog = S.lv.dn; joinN('dogs', 'Runs the shelter at the end of the line. Shouts, because of the barking. Cries at adoptions.', 68); }, fact: () => `You have a dog called ${S.lv.dn}, from cage number nine`, post: ['home', 'cage number nine is empty'], msg: ['mom', 'Is it true that the dog has its own towel. I have questions about the towel.'], why: 'The other ear went up as well' }],
  ['"Not yet. But nobody else gets him"', { mor: 2, aura: 2 }, 3, `[{dogs1}] "That is not how it works," she says.

She takes a pen and draws a small nine in the corner of the wall calendar. Then she draws it again in the next month, and the month after that.

[{dogs1}] "It is not how it works," she says again. "He goes out on Tuesdays and Fridays. If you are away, you ring him."

You laugh. She is not laughing.`, { do: () => { S.lv.pl.dogs = 2; joinN('dogs', 'Runs the shelter at the end of the line. Shouts, because of the barking.', 58); }, why: 'If you are away, you ring him' }],
  ['Find him a family with a garden', { mor: -2, fans: 4 }, 4, `You put him on Gram. Eleven thousand people want him. {dogs1} reads every single message, and she says no to ten thousand nine hundred and ninety-nine.

They are called the Ferrys. They have a garden, a pond, and a girl of nine who does not talk much either.

You are there when they fetch him. He gets in the car. Then he gets out again, comes over, puts his head against your knee, and gets back in.

Every Sunday somebody sends you a photo. There is never any text.`, { fact: 'You found a home with a pond for the dog in cage nine, and get a photo every Sunday', do: () => { S.lv.dogx = 1; joinN('dogs', 'Runs the shelter at the end of the line. Shouts, because of the barking.', 70); }, post: ['home', 'cage nine. quiet, loyal, reads the game. needs a garden'], why: 'A photo every Sunday, no text' }]
], { p: 'dogs' });

// ---------- the boxing gym ----------
cityS('t_box0', 'The rope', 'box', 'boxing', 'The boxing gym, up two flights', `It smells of leather and floor polish. There is a clock that rings every three minutes, whether anybody is boxing or not. {box1} has a towel round his neck that is older than you.

[{box1}] "Footballer," he says. It is a diagnosis. "You have legs. You have no feet."

He throws you a rope.

[{box1}] "Three minutes," he says. "The little one there can do twelve." The little one there is about ten, wears glasses, and is doing it backwards.`, [
  ['Skip', { fit: 2, mor: 2 }, 0, `You last fifty seconds. Then the rope has your ankles. You last fifty-five.

[The little one] "You are looking at the rope," she tells you as she goes past, backwards. "It does not need you."

You look at the clock instead. Somewhere in the second minute it becomes quiet, and there are only your feet, and they are talking to the floor very fast in a language that you did not know they spoke.

[{box1}] "There they are," says {box1}.`, { att: 'pac', why: 'The rope does not need you' }],
  ['"I came to hit something."', { aura: 3 }, 0, `[{box1}] "Everybody comes to hit something," {box1} says. He walks you over to the bag. It is brown, it is as tall as you are, and somebody has written TUESDAY on it with chalk.

You hit it. It does not mind.

You hit it for three minutes. Then the bell goes and you find out that your arms are finished, and that you are not angry any more, and that you had been, since about Tuesday.

[{box1}] "Now the rope," he says.`, { att: 'phy', why: 'You were angry, and now you are not' }]
], { p: 'box' });
cityS('t_box1', 'Three minutes', 'box', 'boxing', 'The boxing gym', `He has put you in the ring with somebody called Pilar. She is a postwoman. She has headgear on, a gumshield with stars on it, and very kind eyes.

[{box1}] "You do not hit," {box1} tells you. "She hits. You go away. That is the exercise."

[Pilar] "I am sorry in advance," says Pilar. The bell rings.`, [
  ['Go away', { fit: -3 }, 0, { mini: ['reflex', { title: 'Three minutes with Pilar', how: 'Watch where it is coming from. Tap there before it lands.' }], w: `Left. Left. Under. You are not there. You are not there, either. By the second minute you can see it in her shoulder before she knows it herself, and there is all the time in the world.

The bell. She takes out the stars.

[Pilar] "I have never delivered so little," she says.

{box1} is wiping the ring post, which is clean. He is humming.`, l: `She is so quick, and she apologises every time.

[Pilar] "Sorry. Sorry. Oh! Sorry."

When the bell rings you are sitting on the floor with your back against the ropes and your ears singing. She pulls you up with one hand.

[Pilar] "You blink," she says kindly. "Everybody blinks. Come on Thursday, I will throw letters at you."

She means it. She throws letters at you. It works.` }, { att: 'men', roll: [1, { mor: 3, aura: 1 }, {}], why: 'You learned not to blink' }]
], { p: 'box' });
cityS('t_box2', 'The photo by the stairs', 'box', 'boxing', 'The boxing gym, lights half out', `You have gone past it every time. It hangs by the stairs: a young man with his arms up and one eye shut, on somebody’s shoulders. The date underneath is older than your mother.

[{box1}] "Eleven thousand people," says {box1} behind you. He is mopping. "I was twenty-three. I thought, now it begins."

He wrings out the mop.

[{box1}] "It was the last one," he says. "Ask me why."`, [
  ['"Why?"', { mor: 2 }, 4, `[{box1}] "Nothing happened," he says. "That is what nobody believes. No injury, no scandal. I went home. I had a bath. I looked at my hands, and I thought: that was very beautiful, and I do not need it again."

He leans on the mop.

[{box1}] "I have trained people for forty years who could not hear that when it came. They went on for six fights too long, because they thought that the quiet was a mistake." He looks at you with the good eye. "It will not come for a long time, for you. But when it does, do not argue."`, { fact: '{box1} the boxing trainer stopped after his best night because he did not need it again', att: 'men', do: give('box', 'Boxing trainer. Stopped after his best night. Has a clock that rings every three minutes.'), why: 'That was beautiful, and I do not need it again' }],
  ['"You do not have to tell me."', { aura: 2, mor: 3 }, 6, `He mops for a while. The clock rings. Nobody is boxing.

[{box1}] "People always want it to be a sad story," he says. "It is not a sad story."

He goes over to the wall, takes the photo off its nail, and looks for something behind it. There is a second photo there, a small one. It is the same young man, the next morning, asleep on a train, with his mouth open and his hat on his chest.

[{box1}] "THAT is the good one," he says.`, { fact: 'Behind the photo of the fight, {box1} keeps the one where he is asleep on the train', do: give('box', 'Boxing trainer. Keeps the good photo behind the famous one.'), why: 'The good photo is behind the other one' }]
], { p: 'box' });

// ---------- the children's ward ----------
cityS('t_ward0', 'Room 12', 'nurse', 'ward', 'The children’s ward, visiting time', () => `The club sends somebody every month. There is usually a photographer. You came on a day when there is not one.

{nurse1} gives you a gown with elephants on it. It is the only size they have.

In room 12 there is a boy with a broken everything and a commentary running. He fell off a garage. His name is ${wardN()}, he is eight, and he is lying there like a letter in an envelope, with one arm free.

[${wardN()}] "You are not the one I asked for," he says. He looks at the elephants. "But okay."`, [
  [() => `"What do you want, then?"`, { mor: 3, fans: 2 }, 0, () => `[${wardN()}] "${gkp() ? 'A match with no goals in it' : 'A goal'}," he says at once. "And then you have to do the thing."

You ask what the thing is.

He shows you with the arm that works. It is a kind of wave, and then the hand goes flat on the head, like somebody holding on to a hat in the wind.

[${wardN()}] "So that I know it is for me, and not for your mother or your bank," he says.

{nurse1} is looking at you over his head. She has seen a lot of people promise things in this room.`, { do: () => { S.lv.prom = { n: wardN(), at: S.y * 100 + S.s, y: S.y }; }, fact: () => `You promised ${wardN()} in room 12 ${gkp() ? 'a clean sheet' : 'a goal'}, with the hat in the wind`, why: 'The hat in the wind' }],
  ['"Who did you ask for?"', { mor: 4 }, 0, () => `[${wardN()}] "${sn(S.pals[1])}," he says. "He is better than you."

You get out your phone. You ring {pal2}. You say nothing, you only turn the screen round.

It is quiet for a second. Then {pal2} says his name, his whole name, like an announcer in a stadium, and ${wardN()} forgets that he cannot sit up.

When it is over he looks at you for some time.

[${wardN()}] "Okay," he says. "Now I want something from you as well. ${gkp() ? 'A match with no goals in it' : 'One goal'}. And then you do like this." He puts his flat hand on his head, like somebody holding on to a hat.`, { do: () => { S.lv.prom = { n: wardN(), at: S.y * 100 + S.s, y: S.y }; }, fact: () => `You promised ${wardN()} in room 12 ${gkp() ? 'a clean sheet' : 'a goal'}, with the hat in the wind`, why: 'He wanted {pal2}, he got you both' }]
], { p: 'ward' });
cityS('t_ward1', 'The wall', 'nurse', 'ward', 'The children’s ward', () => `You can hear room 12 from the lift. ${wardN()} is explaining the ${gkp() ? 'match' : 'goal'} to a girl with a drip, a man who came to mend the window, and a doctor who has other rooms to go to. He is doing it with a spoon and two peas.

There is a drawing on the wall over his bed. It is you. You can tell because of the ${gkp() ? 'gloves' : 'boots'}. You have eleven fingers, and an enormous hat.

[${wardN()}] "You took long enough," he says.`, [
  ['Sign the drawing', { mor: 4 }, 3, () => `He gives you the pen. Then he takes it back.

[${wardN()}] "Not there," he says. "That is sky."

You sign on the grass. He looks at your signature the way that {dir} looks at an invoice.

[${wardN()}] "I cannot read it," he says. "But that is good. So it is real."

In the corridor {nurse1} walks next to you as far as the lift.

[{nurse1}] "Everybody promises," she says. "I do not count the promises any more. I count the others." She presses the button for you. "You are number four."`, { do: give('nurse', 'Nurse on the children’s ward. Counts the promises that were kept. You were number four.'), why: 'You were number four' }],
  ['Ask him to sign something for YOU', { mor: 6, aura: 2 }, 6, () => `He has never been asked. He thinks about it very seriously. You take off your boot, because that is what you have, and he writes on the side of it, with his tongue between his teeth: ${wardN().toUpperCase()}. The last letter goes round the heel.

You wear it on Saturday. In the tunnel {pal} bends down to look.

[{pal}] "Who is ${wardN()}?" he asks.

You put your hand flat on your head.`, { do: () => { bag(`A boot signed by ${wardN()}`, 'Room 12. The last letter goes round the heel')(); joinN('nurse', 'Nurse on the children’s ward. Counts the promises that were kept.', 66); }, why: 'He signed your boot' }]
], { p: 'ward' });
cityS('t_ward2', 'Shoes', 'nurse', 'ward', 'The children’s ward, a Friday', () => `Room 12 is empty, and the bed has been made.

You stand in the door. For one second you do not think anything at all.

[{nurse1}] "Down there," says {nurse1} quickly. She takes you by the elbow and turns you to the window.

Two floors below, on the path, between two crutches, there is ${wardN()}. His father is walking backwards in front of him with his arms out. There is a ball on the grass. ${wardN()} looks at the ball. He looks at his father. He looks at the ball.`, [
  ['Knock on the window', { mor: 6 }, 3, () => `He looks up. It takes him a moment to find you, one window out of sixty.

He cannot wave, because of the crutches. So he does the only thing that is left. He bends his head, and he tips it, slowly, like a man who is taking off a hat.

{nurse1} blows her nose for quite a long time.

[{nurse1}] "The elephants need washing," she says.`, { fact: () => `${wardN()} from room 12 walked out on two crutches, and took off his hat to you`, why: 'He took off his hat to you' }],
  ['Run down the stairs. That ball needs somebody to pass it', { mor: 8, fit: 1 }, 5, () => `You come out of the side door in a gown with elephants on it.

[${wardN()}] "It is a trap," he tells his father. "He is going to be nice to me."

You are not nice to him. You put it past his left crutch. There is a terrible silence, and then he laughs so loudly that windows open, all the way up, sixty of them, and he plays it back to you with the rubber end of the right one. It is a perfect pass.`, { fact: () => `You played football against ${wardN()} and his crutches in a gown with elephants on it`, why: 'A perfect pass with a crutch' }]
], { p: 'ward' });

// ---------- the market ----------
cityS('t_market0', 'Do not squeeze', 'market', 'market', 'The covered market, row C, 7 a.m.', `The nutritionist has given you a list. {market1} reads it at arm’s length. She has a pencil in her hair, and a second one that she has forgotten about.

[{market1}] "Two hundred grams of this," she reads out. "Ninety grams of that." She lowers it. "Is this for a person or for a machine?"

You pick up a tomato and press it with your thumb.

The whole of row C goes quiet.

[{market1}] "Put it down," she says, very gently, "and take one step back."`, [
  ['Put it down. Take one step back', { mor: 3 }, 0, `[{market1}] "You do not squeeze," says {market1}. "You would not like it either." She holds one up next to your ear. She flicks it. "Listen."

You listen to a tomato.

[{market1}] "And this one," she says. She flicks another.

It takes you a moment, and then you hear it: the second one is full.

You go home with two bags. You left the list on the counter, and she has wrapped a mackerel in it.`, { att: 'phy', why: 'You can hear a good tomato' }],
  ['"What would you give a person?"', { mor: 4, fit: 2 }, 0, `She looks you up and down, like a tailor. Then she starts to put things in front of you without asking: beans, a bunch of something green and bitter, two oranges, a fish that is still surprised.

[{market1}] "Monday, Tuesday, Wednesday," she says, pointing. "Thursday you are tired, Thursday is soup. Friday you eat nothing new. Saturday you ring me and tell me how the legs were."

You ring her on Saturday. You tell her how the legs were. She says "Of course", and hangs up.`, { att: 'phy', why: 'Thursday is soup' }]
], { p: 'market' });
cityS('t_market1', 'Eleven for dinner', 'market', 'market', 'The covered market, row C', `You said it at training without thinking: come round, I will cook. You had thought of {pal}. There are eleven of them coming. One of them is bringing his mother.

[{market1}] "Can you cook?" asks {market1}.

You say that you can make eggs.

She closes her eyes. She opens them. She takes off her apron, and hands it to the boy from row D.

[{market1}] "We have four hours," she says.`, [
  ['Do exactly what she says', { team: 7, cash: -240, mor: 3 }, 4, `You cut onions for a year. You are not allowed near the salt. At seven there is a pot on the stove that you could bathe a child in, and {market1} takes her coat and goes out down the back stairs.

[{market1}] "You did it," she says. "Alone. Do you hear me?"

They eat for three hours. The mother that somebody brought asks for the recipe, and you look her in the eye, and you say that it is all about how you treat the tomato.`, { lk: cost(240), do: give('market', 'Fish and vegetables, row C. Two pencils in her hair. Went down the back stairs so that you could take the credit.'), why: 'You did it alone. Do you hear me' }],
  ['Do it your way. Eggs for eleven', { team: 5, mor: 4, cash: -40 }, 2, `Forty-four eggs. {pal3} is on toast. {pal2} says that he has eaten in places with three stars, and that he was never once allowed to break anything there.

There are not enough plates. Two of them share a lid. The mother that somebody brought goes into the kitchen, looks at what you are doing to the pan, and quietly moves you to one side with her hip.

At midnight there is one egg left. They play for it, with bread, on the floor.

In the morning {market1} wants to know everything. She makes you tell her about the lid twice.`, { lk: cost(40), do: give('market', 'Fish and vegetables, row C. Two pencils in her hair. Wants to know everything.'), why: 'Forty-four eggs and a lid' }]
], { p: 'market' });
cityS('t_market2', 'The recipe', 'market', 'kitchen', 'Your kitchen, a Sunday', () => `You want {food}. Not something like it. That.

You have your mother on the phone, leaning against the wall, and {market1} next to you, because you did not trust yourself with row C. They cannot understand each other. It is going very well.

[Mom] "Tell her a handful," says Mom.

[{market1}] "Whose hand?" says {market1}.

They both look at your hand. They both say the same word, in two languages, and it is not a compliment.`, [
  ['Translate. All of it, also the rude bits', { mor: 6 }, 3, () => `It takes the whole afternoon. By four o’clock you are no longer needed. They have gone over to holding things up to the camera and making noises.

At six it is on the table. You take a forkful, and you are nine years old, and it is a Thursday.

Nobody says anything. {market1} looks at your face. Then she turns the phone round, so that your mother can see it, too.`, { do: () => trust('mom', 5, 'You made it properly, with a stranger'), fact: 'Your mother and {market1} from row C ring each other now, without you', why: 'You were nine years old, and it was a Thursday' }],
  ['Hang up on both of them. Find it by yourself', { mor: 3, aura: 1 }, 1, () => `The first one tastes of smoke. The second one tastes of the first one. The third one is not bad.

You stand at the stove in the dark with the spoon. Something is missing. You go through it in your head: the kitchen, the radio, the window. The window. She always had the window open.

You open the window.

[Mom] "And?" says the phone. You had not hung up properly. She had been there the whole time.`, { do: () => trust('mom', 3, 'She was on the line the whole time'), why: 'She always had the window open' }]
], { p: 'market' });

// ---------- the empty stadium ----------
cityS('t_ground0', 'The last row', 'ground', 'stands', 'The stadium, a day without a match', () => `There is a small door next to gate 9, and it is open, because {ground1} is carrying things through it. He looks after the grass. He has looked after it since before the roof.

[{ground1}] "Players come in down there," he says. He means the tunnel. "They see it from inside, like fish." He nods at the stairs. There are a lot of stairs. "Have you ever been up?"`, [
  ['Go all the way up', { fit: -1, mor: 4 }, 0, () => `A hundred and forty-one steps. In the last row there is a seat that has been sat on so often that it has a shape. You sit down in it.

It is so far away. The penalty spot is a crumb. You think of the ones who sit up here in November, with a thermos, and shout something at you, every week, and you had honestly believed that you could not hear it because it was not important.

Far below, {ground1} says something to himself about the weather. You hear every single word.`, { why: 'You could hear every word from up there' }],
  ['Take off your shoes', { mor: 5 }, 0, `He looks at your socks. He looks at the sky, as if somebody up there could be asked. Then he unhooks the little chain.

It is cool, and it is shorter than you thought, and it pushes back. You have run over it with six studs in each foot, and slid on it, and spat on it. You have never met it.

[{ground1}] "Everybody says it is green," says {ground1}. He is standing at the edge in his own bare feet. You had not noticed that. "Well. Now you know."`, { why: 'You had never met the grass' }]
], { p: 'ground' });
cityS('t_ground1', 'Straight lines', 'ground', 'stands', 'The stadium, 6 a.m.', `The mower is as wide as a car and as old as you are. He walks behind it. He has never once looked at the ground while he does it.

[{ground1}] "You look at a seat on the other side," he says. "You walk to the seat. If you look at your feet it goes crooked, and forty thousand people get a headache and do not know why."

He lets go of the handle. He steps to the side. He has gone quite pale.

[{ground1}] "One," he says. "One line."`, [
  ['Row 14, seat 22. Walk to it', { mor: 4 }, 2, `You look at the seat. There is only the seat. The machine hums up through your arms into your teeth, and the smell is the smell of every morning you have ever loved.

At the other end you turn round.

It is straight. It is as straight as a ruler for ninety metres, and then right at the end there is a small bend to the left, where you thought: I am doing it.

[{ground1}] "Everybody does that," he says.

He leaves it in. You can see it on television on Saturday, if you know.`, { fact: 'There is a line in the stadium grass with a small bend at the end, and you mowed it', att: 'men', do: give('ground', 'Head groundsman. Barefoot when nobody looks. Lets one person a year mow one line.'), why: 'A small bend at the end' }],
  ['Walk next to him instead. It is his line', { mor: 2, aura: 1 }, 5, `You go up and down with him, eleven times, without a word. By the sixth you have the same step.

[{ground1}] "My boy did this with me," he says somewhere near the halfway line. "He is in Canada now. He does something with computers."

At the edge of the box he stops, bends down, and pushes a bit of turf back into its hole with his thumb, the way you would close somebody’s eyes. Then he does it again, because it was not quite right.

[{ground1}] "He rings on Sundays," he says.`, { do: give('ground', 'Head groundsman. Has a son in Canada who rings on Sundays.'), why: 'He rings on Sundays' }]
], { p: 'ground' });
cityS('t_ground2', 'Under the spot', 'ground', 'stands', 'The stadium, in the rain', () => `They have rolled half of the pitch back, like a carpet. There is a problem with a pipe. {ground1} is standing at the place where the penalty spot was. He has an old biscuit tin under his arm.

[{ground1}] "It has always been here," he says. "The one before me showed me. And the one before him, him."

He opens it. There is a coin in it, a tooth, a ring that somebody threw, a rosary, half a cigar, a wedding photo, a folded paper that nobody has unfolded.

[{ground1}] "One each," says {ground1}. "It does not have to be anything."`, [
  [() => (S.things || [])[0] ? `Put in ${(S.things[0].n[0].toLowerCase() + S.things[0].n.slice(1)).slice(0, 60)}` : 'Put in the lace from your left boot', { aura: 5, mor: 3 }, 6, `He does not ask what it is. He makes room for it, between the tooth and the ring.

Then he puts the lid on, gets down on both knees in the mud, and sets it back in its place. He pats it, twice.

On Saturday there is a penalty. You put the ball on the spot, and you take a little longer over it than usual. Nobody in the entire stadium knows what you are standing on. Except one man at the corner flag, with his hands behind his back, who is looking at the weather.`, { do: () => { if (S.things?.length) S.things.shift(); }, fact: 'Something of yours is in a biscuit tin under the penalty spot', why: 'You know what you are standing on' }],
  ['"Can I read the paper?"', { mor: 2 }, 1, `[{ground1}] "Nobody has," he says. "Everybody has asked."

You hold it. It is folded in eight. It is very soft at the edges, like cloth. You can feel that there is writing on it.

You put it back.

[{ground1}] "Yes," {ground1} says. He sounds satisfied, and a little sorry. "That is what everybody does, too."`, { fact: 'There is a folded paper under the penalty spot that nobody has ever read', att: 'men', why: 'Everybody asks, nobody reads it' }]
], { p: 'ground' });

// ---------- the quiet place ----------
const mosq = () => S.lv?.pr ? S.lv.pr === 'm' : /MAR|ALG|TUN|EGY|SEN|MLI|GUI|GAM|TUR|KSA|IRN|IRQ|JOR|UAE|QAT|SYR|LBN|PLE|IDN|UZB|BHR|OMA|KOS|ALB|BIH/.test(prof().her || S.p.nat);
cityS('t_quiet0', 'A weekday', 'priest', QBG, () => mosq() ? 'The small mosque behind the market' : 'The small church behind the market', () => `There is nobody here at eleven in the morning, apart from an old man asleep, and {priest1}, who has the keys. She is standing on a ladder with a light bulb in her teeth.

She takes it out.

[{priest1}] "We are open," she says. "Nobody ever believes it."

You had not planned to come in. You were on the way to buy socks. It smells of ${mosq() ? 'carpet and rose water' : 'wax and cold stone'}, exactly as it does at home, and your shoulders came in before you did.`, [
  ['Sit down at the back', { mor: 6 }, 0, () => `You sit there. You do not ask for anything. You had thought that you would.

Up on the ladder there is a small squeak, and then another small squeak, and then there is light. {priest1} climbs down and looks at it, with her head on one side.

After some time the old man wakes up, sees you, sees who you are, thinks about it, and goes back to sleep.

It is eleven minutes. You buy the socks afterwards. You could not say what is different, but you sleep nine hours.`, { why: 'Your shoulders came in before you did' }],
  ['Hold the ladder', { mor: 4, fans: 1 }, 0, `[{priest1}] "They send me young men to paint the wall," says {priest1} from above. "Nobody ever sends me one who holds the ladder."

You hold it. There are nineteen bulbs. By the tenth you have told her about the match that you cannot stop thinking about, the one with the mistake, and she has said nothing except "left" and "a bit more left".

[{priest1}] "Is it still there?" she asks when she is down again. She does not mean the ladder.

You look. It is still there. It is a good deal smaller.`, { att: 'men', why: 'Nineteen bulbs, and one mistake' }]
], { p: 'quiet' });
cityS('t_quiet1', 'For somebody', 'priest', QBG, 'The same place, in the evening', () => `${mosq() ? 'They are giving out soup in the yard. It is Thursday. There are long tables, and a queue that goes out into the street.' : 'They are giving out soup in the side room. It is Thursday. There are long tables, and a queue that goes out into the street.'} {priest1} sees you and does not say hello. She throws you an apron.

[{priest1}] "Ladle or bread?" she says.`, [
  ['Ladle', { mor: 5, fans: 2 }, 3, `You are not good at it. You give the first ten people too much, and {priest1} has to add water.

[A man with two coats] "I know you," says a man with two coats on. He looks at you over the bowl. "You are the one who missed on Saturday."

You say yes.

[A man with two coats] "I have missed as well," he says, and he goes and sits down, and leaves a place next to him.

You eat with him. Neither of you talks about it any more.`, { fact: 'On Thursdays you give out soup behind the market', do: give('priest', 'Has the keys to the quiet place behind the market. Changes the bulbs herself. Says little, notices all of it.'), why: 'He had missed as well' }],
  ['Bread. And put in something for next Thursday', { mor: 4, cash: -2500 }, 4, `You leave the envelope under the bread knife, where nobody will see it.

[{priest1}] "There is an envelope under the bread knife," says {priest1}, loudly, to the whole room.

She takes it out. She looks inside, and she looks at the ceiling, where there is one bulb that is still flickering.

[{priest1}] "Thank you," she says, up there, and not to you. Then she does look at you. "And you. Same time on Thursday. You cut it too thick."`, { lk: cost(2500), do: give('priest', 'Has the keys to the quiet place behind the market. Says you cut the bread too thick.'), why: 'You cut the bread too thick' }]
], { p: 'quiet' });

// ---------- the under-nines ----------
cityS('t_kids0', 'Fourteen of them', 'kids', 'train', 'The academy, the small pitch, 5 p.m.', `{kids1} coaches the under-nines. He has a whistle, a bag of balls, a bag of plasters, and the look of somebody who has been outnumbered for years.

[{kids1}] "They have been told that you are coming," he says. "I thought it would make them concentrate."

There are fourteen of them. Two are fighting over a cone. One is lying on his back looking at a plane. One comes straight up to you, with his hands behind him.

[The smallest one] "I can burp my name," he says.`, [
  ['"Go on, then."', { mor: 5, fans: 2 }, 0, `He can. It is a long name, too. It has a hyphen.

For the next hour nobody plays any football, strictly speaking. They play something in which everybody is a dinosaur, and the ball is an egg. You are the mother. You lose the egg eleven times.

[{kids1}] "Interesting," says {kids1} at the end. He is looking at his stopwatch. "That is the longest they have ever run."`, { why: 'The ball was an egg' }],
  ['"Can you do it with the ball at your feet?"', { mgr: 2, mor: 3 }, 0, `He looks at the ball. He looks at you. You can see something being born.

By the end of the hour they can all dribble round six cones and burp at the turn. They are extremely focused. A mother on the touchline has taken out her phone, and then slowly put it away again.

[{kids1}] "I am going to have to write that up," says {kids1}. "I do not know how I am going to write that up."`, { why: 'Six cones, and a burp at the turn' }]
], { p: 'kids' });
cityS('t_kids1', 'Nil-nine', 'kids', 'bench', 'Saturday, 9 a.m., an away match', `You are standing on the touchline next to {kids1}, in a coat that belongs to the club and is too short in the arms. It is nil-nine. There are still twelve minutes to go.

The smallest one is in goal, because everybody else has already been. He has his back to the game. He is talking to a ladybird.

[{kids1}] "I have used up everything that I know how to say," {kids1} says quietly. He holds out the whistle to you, by the string. "Half-time was my last idea."`, [
  ['Call them together. "We want ONE corner"', { mor: 5, fans: 3 }, 4, `[The smallest one] "A corner?" he says. "Not a goal?"

Only a corner. That is all. Nobody has ever wanted anything as badly.

They run like fourteen people whose house is on fire. In the last minute it bounces off somebody’s knee, and off somebody’s head, and trickles over the line next to the post. The referee points at the flag.

The other team has no idea what is going on. The parents have no idea. There are fourteen children in a heap at the corner flag, screaming, and {kids1} is lying on top.

Nobody ever does take the corner.`, { fact: 'Your under-nines lost nil-nine and celebrated a corner', do: give('kids', 'Coaches the under-nines. Outnumbered for years. Lay on top of the heap at the corner flag.'), why: 'Only a corner' }],
  ['Go behind the goal and ask about the ladybird', { mor: 4 }, 5, `[The smallest one] "She has five dots," he tells you. "So she is five."

You ask what she thinks of the match.

He holds his finger up to his ear for a while.

[The smallest one] "She says that they are all running to the same place," he says. "It is silly. There is so much room over there."

You look. There is so much room over there. You have been coached by nine professionals, and nobody has ever put it better.

You tell the left-back. It ends nil-nine. Not ten.`, { fact: 'A ladybird explained space to you', att: 'pas', do: give('kids', 'Coaches the under-nines. Outnumbered for years. Has a goalkeeper who talks to ladybirds.'), why: 'So much room over there' }]
], { p: 'kids' });
cityS('t_kids2', 'The team talk', 'kids', 'dressing', 'The academy, a very small dressing room', `The pegs are at the height of your hip. They have a final. It is only the final of the small pitch on a Sunday, but nobody has told them that, and three of them have been sick.

They are all looking at you. The smallest one has his gloves on the wrong hands.

[{kids1}] "Say something big," {kids1} whispers.`, [
  ['Tell them how scared you are before every match', { mor: 4, fans: 2 }, 4, `[The smallest one] "YOU?" he says.

Every time. You tell them where it sits: here, under the ribs, like a bird in a box. Everybody feels for it. Everybody has one.

[The smallest one] "Mine is quite big," he says.

You say that the big ones fly best.

They go out on to the grass with one hand under their ribs, all fourteen of them, like a very small and very solemn army. They lose on penalties. On the way home the bus is so loud that the driver has to stop.`, { fact: 'You told fourteen children about the bird under the ribs', att: 'men', why: 'The big ones fly best' }],
  ['Swap his gloves over. That is all', { mor: 3, aura: 2 }, 5, `You kneel down. You take off the left one, and the right one, and you put them on again. You do it slowly. Nobody makes a sound. You pull the straps tight and knock twice on each palm.

[The smallest one] "Now?" he asks.

Now.

He saves four. You will never find out if they were hard ones, because he tells you about it for three weeks, and they get harder.`, { why: 'Left, right, two knocks' }]
], { p: 'kids' });

// ---------- where you live ----------
const HM1 = () => S.lv.home || 'flat';
SCN('t_home0', { n: () => ({ host: 'The rules of the house', digs: 'The corridor', mom: 'Two people, one kitchen' }[HM1()] || 'Boxes'), who: () => ({ host: 'n_host', mom: 'mom' }[HM1()] || ''), bg: () => ({ host: 'kitchen', digs: 'bedroom', mom: 'kitchen' }[HM1()] || 'bedroom'), w: 'Home, evening', lab: 'Where you live' }, () => ({
  host: `{host1} has put up a list on the fridge. She says it was always there. The ink is wet.

It says: SHOES. It says: NO BALL IN THE HALL. It says: IF YOU ARE SAD, SEE ME. It says: WHO ATE THE PEAR.

[{host1}] "I am not saying that it was you," she says. She has her back to you, and she is drying a plate that is already dry.`,
  digs: `There are fourteen doors on your corridor and two showers that work. Somebody has written a timetable on the wall, and somebody else has written a better one over it.

At eleven at night there is a knock, very quiet, all the way down the corridor, on all fourteen doors, one after the other.

[A voice in the dark] "Toast," it says.`,
  mom: `Your mother has moved the sofa. She has moved it back. ${nearT() ? 'She knows the names of all the neighbours, and what is wrong with them this week.' : 'She has found out the names of all the neighbours, and what is wrong with them.'}

[Mom] "The lady under us says you walk like a horse," she says. She hands you a pair of slippers. They have rabbits on them. "I told her, my child is an athlete. She said: which kind."`
}[HM1()] || `You have a bed, a kettle, one chair, and eleven boxes. You have lived here for a while. You have not opened a single one of them.

At night there is a trombone downstairs. It plays the same four bars, and it always gets the third one wrong.

You are eating cereal on the floor with a serving spoon. The bell rings. It is {pal}, and he has a second chair on his head.`), [
  [() => ({ host: 'Confess about the pear', digs: 'Go. Bring butter', mom: 'Put on the rabbits' }[HM1()] || 'Open the boxes together'), { mor: 5 }, 3, () => ({
    host: `[{host1}] "I know that it was you," she says. "I wanted to see if you would say it."

She opens the cupboard. There is a whole box of pears in there.

[{host1}] "My son never said it," she says. "Twenty-six years. He would look me in the eye with juice on his chin." She puts one on the table in front of you, and a small knife. "He rings when he needs something. You eat."`,
    digs: `Nine people, one toaster, one candle, because the light would show under the door. The one who burns his has to tell a story about home.

You burn yours. You did not mean to.

You tell them about the window on the third floor. When you have finished nobody says anything, and then the biggest one, who has not said a word since July, holds out his toast to you. He has cut it in half.`,
    mom: `[Mom] "They suit you," she says.

You go up and down the kitchen in them, on tiptoe. From below there comes one knock on the ceiling. It is a knock that says thank you.

Your mother is sitting at the table with her hand over her mouth. She does not make a sound. Her shoulders are going.`
  }[HM1()] || `There is a lamp. There is a towel from a hotel. There are nine left socks, and a photo in a frame that has a crack across it, exactly between you and your mother.

{pal} holds up a trophy the size of an egg cup.

[{pal}] "Under tens?" he says. "Fair play award?"

You say that you would rather he did not tell anybody.

By midnight it looks as if somebody lives here. Downstairs, for the first time, the trombone gets the third bar right. You both stand up and clap at the floor.`), { do: () => { if (S.lv.home === 'host') joinN('host', 'You rent a room from her. Strict about shoes, soft about pears.', 70); }, why: () => ({ host: 'A whole box of pears', digs: 'He had cut it in half', mom: 'The rabbits suit you' }[HM1()] || 'The trombone got the third bar right') }],
  [() => ({ host: '"Maybe it was the ball. In the hall."', digs: 'Pull the pillow over your head. Training at nine', mom: '"The other kind," you tell her' }[HM1()] || '"I like it like this. I might not stay."'), { aura: 2, fit: 1 }, 1, () => ({
    host: `She turns round, very slowly, with the plate.

[{host1}] "What ball," she says.

You eat dinner in complete silence. When you go upstairs there is a new line at the bottom of the list. It says: THE BALL HAS BEEN TAKEN INTO CUSTODY.

It is on your pillow in the morning. She has pumped it up.`,
    digs: `You sleep. In the morning there is something in front of your door, on a sheet of paper, cold and hard as a roof tile.

It is a slice of toast. There is a face on it, in jam. It looks disappointed.

You eat it on the way to training.`,
    mom: `[Mom] "Ha," she says.

She puts the slippers in the oven, for some reason. It turns out that this is so they will be warm. Nobody has ever explained it to you, and you have never asked, and you have had warm feet every winter of your life.`
  }[HM1()] || `{pal} looks at the boxes. He looks at you. He puts his chair down, exactly opposite yours, and he takes the serving spoon out of your hand.

[{pal}] "Nobody stays," he says with his mouth full. "I have been not staying for six years. I have curtains."`), { why: () => ({ host: 'The ball has been taken into custody', digs: 'A disappointed slice of toast', mom: 'Warm feet, every winter' }[HM1()] || 'He has been not staying for six years') }]
]);
SCN('t_room', { n: 'The room', who: () => S.vow?.w || bfC().id, bg: 'bedroom', w: 'Your own place, a Saturday', lab: 'A promise' }, () => `You said it on a wall in {crt}, with one light working. When I have my own place there is a room in it with your name on.

{bf} is standing in the hall with a bag. {Bfs} thinks that {bfs} is staying on the sofa.

There is a door at the end. You had a man come with a small brass sign, and he asked you twice if that was really what you wanted on it.`, [
  ['Say nothing. Let {bfo} find it', { mor: 9 }, 10, () => `{Bfs} finds the bathroom. {Bfs} finds a cupboard. Then it is very quiet at the end of the hall.

You go and look. {bf} is standing in front of the door with one finger on the letters. {Bfs} goes along them from left to right, and then goes back to the beginning.

[{bf}] "It is spelled right," {bfs} says. {Bfp} voice comes out wrong.

There is a bed in there, and a lamp, and on the wall the four of you are squinting at the sea.

[{bf}] "I collect them, you know," {bfs} says after a while. "Promises. I have a lot. This is the first one that has a window."`, { do: () => { S.vow.done = 1; }, fact: '{bf} has a room in your place, with a brass sign on the door, as you promised', why: 'The first promise with a window' }]
]);

// ---------- going home for a day ----------
cityS('t_fly0', 'The bell', 'priest', 'street', () => cap1(homeName()) + ', on a free day', () => `You did not tell anybody. {Way}, the corner, the stairs. You stand in front of the door and hear the television. You hear her laugh at something. She is laughing on her own.

You ring.

[Mom] "It is open!" she shouts. "If it is about the meter, I have already paid!"`, [
  ['"It is about the meter," you say', { mor: 8 }, 0, () => `The television goes off. You hear slippers. The slippers stop.

The door opens by the width of a hand, and there is one eye. The eye fills up, immediately, right to the top.

[Mom] "The meter," she says, "is very thin."

Then she has you by the ears. She does not let go for the whole length of the corridor. There is {food} on the table before you have your jacket off, and you will never know how, because she had not known that you were coming.`, { do: () => { trust('mom', 8, 'You rang the bell and said it was about the meter'); }, why: 'It is about the meter' }],
  ['Say nothing. Wait until she comes', { mor: 7 }, 0, () => `She comes in the end, with a purse in her hand and her glasses on her forehead.

She looks at you for as long as it takes a kettle to boil. She does not say your name. She puts her hand flat on the middle of your chest, like somebody checking that a wall is really there.

[Mom] "You could have rung," she says.

You say that you did ring. You are both still standing in the doorway. Upstairs a neighbour comes out to see, and goes back in again on tiptoe.`, { do: () => { trust('mom', 8, 'You stood at the door on a free day'); }, why: 'Like checking that a wall is there' }]
], { p: 'fly', who: '' });
cityS('t_fly1', 'One of two', 'uncle', 'court', () => cap1(homeName()) + ', the old pitch', () => `{bf} is sitting on the wall with {bfp} feet hanging, exactly where you left {bfo}. {Bfs} does not get up.

[{bf}] "${S.vow?.k === 'home' ? 'That is one,' : 'Oh, look,'}" {bfs} says. "${S.vow?.k === 'home' ? 'I said two.' : 'It is off the television.'}"

They have painted new lines on {crt}. The light still does not work. There are some kids on it who were too small to be allowed on, when it was yours, and they have all stopped.`, [
  ['Ask them if you two can have next', { mor: 7, fit: -1 }, 7, () => `They have to discuss it.

[A girl with a headband] "One of you," she says. "He looks tired." She means you.

So you play, and {bf} plays, and it turns out that {bfs} has not forgotten anything either: when you go left without looking, the ball is already there. You are nineteen passes in before anybody touches it.

You lose anyway. It is somebody’s birthday, and nobody had told you that this counts double.`, { do: () => { S.lv.hv = (S.lv.hv || 0) + 1; if (S.vow?.k === 'home' && S.lv.hv > 1) S.vow.done = 1; }, why: 'The ball was already there' }],
  ['Sit up on the wall next to {bfo}', { mor: 6 }, 8, () => `You sit there. Your feet hang down as well. {Bfs} tells you who has moved, who is having a baby, who bought the shop.

[{bf}] "And you?" {bfs} asks. "Really."

It takes you a while. You tell {bfo} about the bench. About the quiet in the car after a bad one. You have not told anybody that.

{Bfs} does not say that it will be fine. {Bfs} takes half of whatever {bfs} was eating and puts it in your hand.

[{bf}] "Okay," {bfs} says.`, { do: () => { S.lv.hv = (S.lv.hv || 0) + 1; if (S.vow?.k === 'home' && S.lv.hv > 1) S.vow.done = 1; }, why: 'You told {bf} how it really is' }]
], { p: 'fly', who: '' });
cityS('t_fly2', 'The man who used to wait', 'drive', 'bus', () => cap1(homeName()) + ', the last stop', () => `It is the same bus. It has a new number on it, but the third seat still has your initials in it, and they are still not deep enough.

And it is the same driver. He has got old, all at once, the way people do when you are not looking. He is doing something to his mirror.

[The driver] "Ticket," he says. He has not turned round.`, [
  ['Give him the oldest one you have. The one from your bag', { mor: 7 }, 0, () => `He looks at it. It is so old that the price on it makes no sense.

He looks at the date. Then he does look round.

[The driver] "Big bag," he says. "Used to run round that corner like somebody was after you."

You ask him if he used to wait. On purpose.

[The driver] "Me?" he says. He turns back to the front, and it takes him a long time to close the doors. "I had a problem with the mirror."`, { do: () => { S.things = (S.things || []).filter(x => !/^A bus ticket/.test(x.n)); }, fact: 'The bus driver at home really did wait for you. He says it was the mirror', why: 'He had a problem with the mirror' }],
  ['Say thank you. Eight years late', { mor: 6, aura: 1 }, 0, `You say it. It comes out much too loud, in a bus with four people in it.

He nods. He gives the nod to the windscreen.

[The driver] "My wife has every one of your matches on a stick," he says. "She says, that is the one you were always late for." The engine is running. He is not driving. "I had to explain a lot of dinners."

At your stop he gets out with you. He has never done that before. He shakes your hand, and gets in again, and then he waits until you are round the corner.`, { fact: 'You thanked the bus driver who used to wait for you, eight years late', why: 'He had to explain a lot of dinners' }]
], { p: 'fly', who: '' });

// ---------- the water ----------
cityS('t_water0', 'The bench', 'priest', WBG, 'By the water, phone off', `There is one bench that does not have the wind. A woman of about eighty is sitting on it, right in the middle. She moves over by four centimetres.

You sit down. For ten minutes neither of you says anything. A boat goes past, very slowly, as if it had been told to be quiet.

[A woman with a red hat] "You breathe like somebody who has to be somewhere," she says.`, [
  ['"I always have to be somewhere."', { mor: 4 }, 0, `[A woman with a red hat] "So did I," she says. "I was very important. I had two telephones."

She takes a paper bag out of her coat, and holds it out to you without looking. They are cherries.

[A woman with a red hat] "The trick is the stone," she says. She shoots hers out over the water, high, in a beautiful curve. It is further than you could throw it.

You stay until the bag is empty. She wins by eleven to two.`, { why: 'She wins by eleven cherry stones to two' }],
  ['Breathe differently', { mor: 5, fit: 2 }, 0, `It is harder than it sounds. You count in, you count out. The boat goes on being slow.

When you open your eyes the light has moved from one side of the water to the other. The woman has gone. There is a red hat on your knees, folded, and somebody has put a stone on it so that it does not blow away.

You bring it back the next day. She is not there. You leave it on the bench, with the stone.`, { att: 'men', why: 'Somebody left you a red hat' }]
], { p: 'water', who: '' });
cityS('t_water1', 'A letter', 'priest', WBG, 'By the water, early', `Dr. Kovac says that you should write it down. Not for anybody. She gave you an envelope, already stamped, and it has your own address on it.

[Dr. Kovac] "I post it in a year," she said. "Tell yourself something you will have forgotten."

You have a pen, a page, and the sun coming up in your eyes.`, [
  ['Write down what you are afraid of', { mor: 3 }, 0, `It fits on nine lines. You had thought that it would be much longer.

When it is on the paper it looks like something that belongs to somebody else, and you feel quite sorry for them. You would like to tell them that it is all right.

So you do. You write that underneath. You lick the envelope before you can change your mind.`, { do: () => { S.lv.let = { y: S.y, s: S.s, k: 'fear' }; }, fact: 'You wrote yourself a letter about what you are afraid of, to be posted in a year', att: 'men', why: 'It only fills nine lines' }],
  ['Write down what this morning looks like', { mor: 5 }, 0, `The colour of it. The man with the net. That your left knee clicks. What is on the radio. What {pal} said yesterday, and that you were still laughing about it on the stairs. What a coffee costs.

You fill both sides, and the edges.

You do not write a single word about football. You only notice that at the postbox, when it has already gone in.`, { do: () => { S.lv.let = { y: S.y, s: S.s, k: 'day' }; }, fact: 'You wrote yourself a letter about one ordinary morning, to be posted in a year', why: 'You forgot to mention football' }]
], { p: 'water', who: '' });
SCN('t_letter', { n: 'The letter', who: '', bg: 'papers', w: 'A year later, the doormat', lab: 'By the water' }, () => `It is lying between an electricity bill and a pizza menu. It is your own handwriting. You had completely forgotten.

${S.lv.let?.k === 'fear' ? 'Nine lines. You read them standing up, with your keys still in your hand. You have to read them twice, because you do not know at first who that is.' : 'Both sides, and the edges. The colour of the water. The man with the net. What a coffee costs. You sit down on the stairs with your coat on, and for a while it is that morning.'}`, [
  ['Keep it', { mor: 6 }, 0, () => `${S.lv.let?.k === 'fear' ? 'Of the nine things, two have happened. You are still here. At the bottom it says IT IS ALL RIGHT, underlined, in your writing, and you say thank you out loud, in an empty hall.' : 'At the very end, up the side, where there was hardly any room left, it says: YOU WERE HAPPY. IN CASE YOU DO NOT REMEMBER.'}`, { do: () => { delete S.lv.let; bag('A letter from yourself', 'Read it when it is bad')(); }, why: 'It was from you' }],
  ['Write the next one', { mor: 4, aura: 2 }, 0, `You take a new page before you have even got your shoes off.

It turns out that there is a lot to say to somebody who does not know any of it yet.`, { do: () => { S.lv.let = { y: S.y, s: S.s, k: S.lv.let?.k === 'fear' ? 'day' : 'fear' }; }, why: 'There is a lot to tell somebody who does not know yet' }]
]);

// ---------- the night, from eighteen ----------
cityS('t_night0', 'The rope outside', 'uncle', 'party', 'A door with a rope in front of it, 11.40 p.m.', `{pal2} knows somebody who knows the door. The bass comes up through the pavement and into your knees. There is a queue all the way to the corner, and you are being walked past it, and you can feel it looking at the back of your neck.

[{pal2}] "One hour," {pal2} says. "In, hello, out. Training at ten."

Inside somebody has already put a bucket with sparklers on your table. You did not order it. It costs more than your father’s car.`, [
  ['One hour. In, hello, out', { mor: 4, team: 3, fit: -2 }, 0, `You dance to three songs, badly. You have a cola with a slice of lemon in it, and everybody assumes that it is something else.

At 12.40 {pal2} taps his watch. He is as surprised as you are.

Outside it has rained. You eat chips out of paper with the man from the door. He has a daughter who plays on the left. You go home on foot, and your ears are ringing, and it was exactly enough.`, { why: 'In, hello, out' }],
  ['Stay. You are young, and it is Tuesday', { mor: 6, fit: -11, mgr: -4, cash: -1800 }, 0, `At two it is the best night of your life. At three it is still quite good. At four you are sitting in a corridor with somebody’s shoes in your hand, and you are trying to remember where you know the ceiling from.

Your head in the morning has edges. You throw up behind the physio’s car. In the first sprint your legs are somebody else’s, and that person is ill.

{coach} says nothing at all. He writes something down. It takes him longer to write than it takes to write your name.`, { lk: cost(1800), tw: ['saw him at 3am on a TUESDAY. training is at 10 btw'], att: 'men', why: 'The coach wrote something down' }],
  ['Send the bucket to the people in the queue', { fans: 6, aura: 4, fame: 2 }, 0, `The man with the bucket thinks that he has not heard you properly.

It goes out through the front door, sparklers and all, along the whole queue. There is a noise out there like a goal. You go out after it, because now you want to see their faces, and then somehow you do not go back in.

[A girl in the queue] "Are you not cold?" she says. You are standing there in a shirt, and you have been talking to forty strangers for an hour.`, { tw: ['he sent his whole table outside to US. in the QUEUE. I am never washing this sparkler'], why: 'The whole queue got sparklers' }]
], { p: 'night', who: '' });
cityS('t_night1', 'The man at table nine', 'uncle', 'party', 'The same place, another night', `There is a man at table nine who is friends with everybody. He has very white teeth. He puts a hand on your shoulder as if he had left it there earlier.

[The man at table nine] "Friday’s team," he says into your ear. "Who starts, who has a sore knee. That is all. Nobody gets hurt. It is only information." Something is pushed under the edge of your saucer. It is folded, and it is thick.

He pats your shoulder. He goes over to the bar and does not look back, because he does not have to.`, [
  ['Take it to the club. Tonight. Ring {dir} out of bed', { mgr: 5, aura: 3, mor: -1 }, 0, `[{dir}] "Do not touch it," he says. You can hear him looking for his trousers. "Do not touch the money, do not touch your phone. Sit where there are people."

There are two hours in an office with bad light and good coffee. A woman from the league writes down everything, and asks about the teeth.

[{dir}] "I have had that phone call four times in nineteen years," he says at the door. It is getting light. "Two of them rang me afterwards. When it was too late." He shakes your hand, and holds it for a moment.`, { fact: 'A man at table nine offered you money for the team news, and you reported him the same night', why: 'You rang before it was too late' }],
  ['Leave it there. Walk out', { aura: 2, mor: -3 }, 0, `You take your jacket. You do not run. The envelope stays there under the saucer, like a tooth.

You do not sleep. It goes round and round: the hand on the shoulder, how light it was. How he had known which knee.

Two weeks later you see him in a photo in the newspaper. He has a coat over his hands. They write that three players did not walk out. You put the paper down, and you find that you are holding on to the table.`, { fact: 'You walked away from a man who wanted to buy team news', why: 'He had known which knee' }]
], { p: 'night', who: '' });

// ---------- a day off in another city ----------
const awayS = (id, n, bg, t, o, w) => SCN(id, { n, who: '', bg, w: w || (() => `{tour}, a free day`), lab: () => 'A day off in {tour}' }, t, o);
awayS('a_roof', 'Up', 'pent', `{pal} read somewhere that you can see the sea from it. You go up in a lift that makes your ears close. There is a fence, a telescope that eats coins, and a wind that wants your cap.

You cannot see the sea.

[{pal}] "It is behind that," he says. He points at another building.`, [
  ['Put a coin in the telescope anyway', { mor: 4 }, 0, `You get two minutes. You find a woman hanging up washing on a roof, eleven streets away. She has a sock over. She looks at it for a long time. She looks at the sky. Then she throws it over the edge.

Click. The coin is gone.

[{pal}] "What?" says {pal}. "What did you see? WHAT?"

You tell him it was the sea.`, { why: 'A woman threw a sock off a roof' }],
  ['Ask the guard where he goes on his day off', { mor: 5, team: 1 }, 0, `[The guard] "Me?" he says. "Down."

He writes it on the back of a ticket. It is four stops on the wrong line. It is a hall with neon lights and plastic chairs, there is one dish, and there is a grandfather singing into a microphone in the corner with his eyes shut.

You are the only two people there who are not somebody’s cousin. By the end of the evening you are.`, { fact: 'In {tour} a guard sent you to a hall with plastic chairs, and you left as somebody’s cousin', why: 'You left as somebody’s cousin' }]
]);
awayS('a_mom', 'Something for her', 'street', () => `You promised to bring her something from {tour}. You have been in nine shops. Everything in them has {tour} written on it.

In the tenth there is an old man behind a glass counter, repairing a watch. He does not look up.

[The watchmaker] "For whom?" he says.

You tell him: for your mother.

[The watchmaker] "What does she do with her hands?" he asks.`, [
  ['"She irons. She is always ironing"', { mor: 5, cash: -180 }, 0, `He takes his time. He goes into the back, and you hear drawers.

He comes out with a radio. It is the size of a loaf of bread, it is red, and it has one button. He turns it on. It has already found something with a trumpet in it.

[The watchmaker] "It stays warm if you put it next to an iron," he says. "It likes that."

You carry it through three airports in your arms. They want to X-ray it everywhere, and everywhere it starts to play.`, { lk: cost(180), do: () => { trust('mom', 6, 'A red radio from the other side of the world'); }, msg: ['mom', 'It plays by itself when I iron. I have not ironed this much since 2009. There is nothing left to iron.'], why: 'It likes to stand next to an iron' }],
  ['"Everything. I do not know. Everything"', { mor: 3 }, 0, `[The watchmaker] "Ah," he says. He puts the watch down. "Then you do not need anything."

He tears a page from a notebook and slides it over to you with a pencil.

It takes you half an hour at his counter. Customers come and go. When you look up he has a stamp ready, and a very beautiful envelope.

[The watchmaker] "The shop with the T-shirts is next door," he says, "in case you lose your nerve."`, { do: () => { trust('mom', 8, 'You wrote her a letter in a watchmaker’s shop'); }, msg: ['mom', 'I got a LETTER. With a stamp. I have read it to the whole staircase. Not the last bit. The last bit is mine.'], why: 'The last bit is hers' }]
]);
awayS('a_park', 'Next goal wins', 'court', () => `There is a park, there are jumpers for goalposts, and there are twenty people who have all come from somewhere else. You asked if they needed one more. They always need one more.

[A man in a chef’s jacket] "We have a dishwasher, two taxis, and a dentist," he says. "What are you?"`, [
  ['"I am a footballer." They will not believe it', { mor: 5 }, 0, `[A man in a chef’s jacket] "So is he," he says. He points at the dentist.

You try not to do too much. You do a little bit. The dentist takes it off you, fair and square, and there is a roar, and nobody in the whole park knows why your two friends on the bench are lying on the ground.

At the end the chef shakes your hand.

[A man in a chef’s jacket] "Not bad," he says. "You should have tried to do it properly."`, { why: 'You should have tried to do it properly' }],
  ['"The goalkeeper. If you have not got one."', { mor: 4, fans: 1 }, 0, { mini: ['reflex', { title: 'Between two jumpers', how: 'Tap where the ball is going.' }], w: `The dentist hits them hard. You stop the dentist. You stop both taxis. The dishwasher crosses himself before his, and you stop that, too, and then you feel bad about it, and leave the next one.

[A man in a chef’s jacket] "WHERE have you been?" he shouts. He has you round the neck. "We have been losing for ELEVEN YEARS!"

They give you a key to the place where he cooks. You have still got it.`, l: `The dishwasher scores. It is his first in four years. He runs right round the lake with his shirt over his head, and everybody has to wait.

You could not have stopped it. You are almost completely sure of that.

They give you a plastic cup with something warm in it, and somebody’s jacket, because you are the goalkeeper, and the goalkeeper gets cold.` }, { why: 'They always need one more' }]
]);
awayS('a_lake', 'Nineteen degrees', 'lake', `There is a lake at the end of the valley, and it is so clear that it looks as if there were nothing in it. {kit} is sitting at the end of the jetty in his work trousers with his feet in the water.

[{kit}] "Nineteen degrees," he says. "The board says so. The board has been saying so since 1994."

There is a splash. {pal} comes up again with his mouth open. No sound is coming out of it.`, [
  ['Jump', { fit: 5, mor: 4 }, 0, `It is not nineteen degrees.

Everything you have ever thought is gone. There is only a white noise with you in the middle, and then you come up, and the mountains are standing around you as if somebody had just put them there.

You are all lying on the hot planks afterwards, like laundry. Nobody says anything for an hour. It is the best team meeting of the summer.`, { why: 'It was not nineteen degrees' }],
  ['Sit down next to {kit}', { mor: 4, team: 1 }, 0, `He moves the bucket. You put your feet in, and take them out again, and put them in.

[{kit}] "They all jump," he says, watching. "Thirty-one years. Every one of them thinks that he is the first." He laughs. "I jumped as well. I was nineteen. I lost my trousers."

You look down. It is very clear. A long way below there is something blue on the stones.

[{kit}] "No," says {kit}. But he leans forward, all the same.`, { fact: '{kit} lost his trousers in a mountain lake at nineteen', why: 'There was something blue on the stones' }]
], 'The valley, a free day');
awayS('a_cards', 'The farmer’s game', 'dinner', `It is raining over the whole valley at once. In the inn there is one table, and at it there is a farmer with hands like shovels, playing cards against himself. He is losing.

[The farmer] "Four," he says. "It needs four." He looks at you, at {pal}, at {pal2}. He shuffles. "The one who loses milks."`, [
  ['Sit down', { team: 4, mor: 4 }, 0, `Nobody ever explains the rules. There is one card that beats everything, and it is never the same one.

{pal2} loses. You all go out in the rain with a lamp to watch, and he sits down on the little stool, and talks to the cow for a while, and then to everybody’s surprise he is excellent.

[{pal2}] "My grandmother," he says, without turning round. "Forty of them. Before school." The milk goes into the bucket like a drum. In all these years nobody had ever asked him.`, { fact: '{pal2} can milk a cow, and nobody in the team knew', why: 'Forty of them, before school' }],
  ['Ask what happens to the one who wins', { mor: 5 }, 0, `[The farmer] "I do not know," he says. "It has never come up."

You win. You have no idea how. He stands up. He goes out into the rain, and he stays away for quite a long time.

He comes back with a bell. It is as big as your head, it is a hundred years old, and there is a date on it.

You ring it in the bus. You ring it in the hotel. On the second day {coach} asks you, in writing, to stop.`, { do: () => { bag('A cowbell from 1926', 'The coach has asked you in writing to stop')(); }, why: 'The coach asked in writing' }]
], 'The valley, a free day, rain');

// ---------- things that come back to you ----------
SCN('l_vow', { n: 'Pointing properly', who: () => S.vow?.w || bfC().id, bg: 'phone', w: 'After the final whistle', lab: 'A promise' }, () => `You had seen the camera. There was all that noise, and somebody’s knee in your back, and you looked for the little red light, and you pointed. With the whole arm.

You have forty-one messages. You only look for one.

It is a video. It is dark, and it shakes. A kitchen, a television, too many people on one sofa. And in front of the television there is {bf}, and {bfs} is not jumping. {Bfs} is standing completely still, with {bfp} finger on the glass, exactly where yours is.`, [
  ['Ring {bfo}', { mor: 8 }, 9, `[{bf}] "Properly," {bfs} says.

You say yes.

[{bf}] "Not one of those little ones."

No. The whole arm.

There is a long noise on the line, like somebody dragging a chair.

[{bf}] "My aunt saw it," says {bf}. And then, a lot more quietly: "I am going to go and stand on the balcony for a bit, okay? Do not hang up."

You do not hang up. You both stand there.`, { do: () => { S.vow.done = 1; }, fact: 'Your first goal was for {bf}, and you pointed properly', why: 'The whole arm' }],
  ['Write one word: "Promised."', { mor: 6, aura: 3 }, 7, `The dots come. They go again. They come.

[{bf}] "ok," {bfs} writes. "ok ok ok"

Then, eleven minutes later, there is a photo. {Bfs} has cut the picture out of somebody’s newspaper before the newspaper has even been printed: it is a photo of the television, with your arm on it, stuck to the fridge with a lemon.`, { do: () => { S.vow.done = 1; }, fact: 'Your first goal was for {bf}, and you pointed properly', why: 'Stuck to the fridge with a lemon' }]
]);
SCN('l_agent', { n: 'The man with one card', who: '', bg: 'dinner', w: 'After training, the car park', lab: 'On your own' }, () => `There is a person leaning on the fence who does not wave. No folder, no second phone. A coat that was good once.

[${newAg()}] "I have read your contract," the person says. "All of it. Somebody has put a comma in the wrong place on page six, and it is costing you four thousand a year."

You say that you do not have an agent.

[${newAg()}] "I know," says ${newAg().split(' ')[0]}. "That is why I came on the bus."`, [
  ['"Show me the comma."', { mor: 2 }, 0, [() => `It is there. You read that page yourself, twice, with your finger under the words.

[${newAg()}] "It is not a trick," says ${newAg().split(' ')[0]}. "Somebody was tired. That is all that I do: I am the one who is not tired."

There is one card. It is a bit bent at the corner.`, [
    ['"Seven per cent. And you never tell me what to sign."', { mor: 3, aura: 2 }, 0, () => `[${newAg()}] "Six," says ${newAg().split(' ')[0]}. "I would have said five, but there is the bus."

You shake hands on it. On the way home you find that you are humming. You had not known how heavy it was, until somebody took the other handle.`, { do: () => { const n = newAg(); prof().agk = 'pro'; addChar({ id: 'agent', n, role: 'Your agent', d: 'Came on the bus. Reads commas. Never tells you what to sign. Six per cent. An adult.', tr: 62 }); S.con.w = Math.round((S.con.w + .1) * 10) / 10; }, fact: () => `${newAg()} is your agent now. It started with a comma on page six`, why: 'Somebody took the other handle' }],
    ['"Thank you for the comma. I will do the rest myself."', { aura: 5, mor: 2 }, 0, () => `[${newAg()}] "Good," says ${newAg().split(' ')[0]}. It does not sound like a word for losing.

You keep the card. You fix the comma on Monday, alone, in the office with the good carpet. {dir} has to take his glasses off to find it.

[{dir}] "Who told you?" he says.

You say that you can read.`, { do: () => { S.con.w = Math.round((S.con.w + .1) * 10) / 10; S.lv.noag = 1; }, fact: 'You found a comma worth four thousand a year, and you still speak for yourself', why: 'You can read' }]
  ]], {}],
  ['"I speak for myself."', { aura: 3 }, 0, () => `[${newAg()}] "I heard," says ${newAg().split(' ')[0]}. "It is very elegant. Page six."

The person puts a card on the bonnet of your car, looks at the sky, puts a small stone on the card, and walks off towards the bus stop.

You read page six that night. You read it again. You say a word that your mother does not like.`, { do: () => { S.con.w = Math.round((S.con.w + .1) * 10) / 10; S.lv.noag = 1; }, fact: 'You speak for yourself, and you read page six', why: 'Page six' }]
]);
SCN('l_two', { n: 'You owe me two', who: () => S.vow?.w || bfC().id, bg: 'phone', w: 'Late, the phone', lab: 'A promise' }, () => `[{bf}] "I am not saying anything," writes {bf}. "I am only sending you a picture of a wall."

It is the wall at {crt}. There is a place on it with nobody sitting there. Next to it, {bfs} has drawn a ${(S.lv?.hv || 0) ? 'one, and then a line, and a question mark' : 'two, in chalk, and crossed out nothing'}.`, [
  ['"Next free day. I mean it"', { mor: 1 }, 2, `[{bf}] "I know you mean it," {bfs} writes. "You always mean it. That is what is so annoying."

And then: "Bring socks. I am not joking. You left with all of mine."`, { do: () => { S.vow.at = S.y * 90 + S.s; }, why: 'You always mean it' }],
  ['"I cannot. You know how it is here"', { mor: -2, mgr: 1 }, -6, `The dots come, and they stay for a long time. You put the phone on your chest and look at the ceiling.

[{bf}] "ok," {bfs} writes.

Only that. There is no joke behind it. You keep the light on for a while, in case one comes.`, { do: () => { S.vow.at = S.y * 90 + S.s; }, why: 'There was no joke behind it' }]
]);
