/** What is told before the choices of an event are shown, step by step, each with its picture. Keyed by its title. */
export interface TaleStep {
  /** The picture over the whole screen; without one the place itself stays in view. */
  art?: string;
  /** Or what came of a choice, as a moving picture. */
  scene?: import('./raidScenes').Scene;
  text: string;
}

/** The trader is come upon before their wares can be seen. */
export const TRADER: TaleStep[] = [
  { art: 'tale-trader', text: 'A light that is not green glows between the trunks. Under it stands, of all things, a market stall, and somewhere inside it, glass clinks.' },
  { art: 'shop', text: '"Alive? How refreshing." A hooded trader spreads out a row of flasks. "I take obols. The dead all had one."' },
];

/** The one with the wares under their coat. */
export const SHADY: TaleStep[] = [
  { art: 'tale-shady', text: 'Someone clears their throat behind a broken wall. A figure in a wide hat and a very long coat steps out, looks left, looks right, and looks left again.' },
  { art: 'tale-shady-open', text: '"Psst. You. The breathing one." The coat flies open, and steel clinks against the lining. "Hardly used. Never complained about. Obols only, and you never saw me."' },
];

export const TALES: Record<string, TaleStep[]> = {
  "The Last Prisoner": [
    { art: 'tale-prisoner-1', text: "Somebody coughs, politely, the way one does who has had long to practise." },
    { art: 'tale-prisoner-2', text: "A man sits against the rock, irons on both wrists. \"Is it time?\" he asks. What will you do?" },
  ],
  "The Locksmith's Bench": [
    { art: 'tale-bench-1', text: "You hear a file at work, three strokes and a pause. Then nothing." },
    { art: 'tale-bench-2', text: "A workbench, left in a hurry. Keys hang above it in rows, each with a name. What will you do?" },
  ],
  "The Hanging Lantern": [
    { art: 'tale-soullamp-1', text: "The shadows all lean one way, away from something ahead." },
    { art: 'tale-soullamp-2', text: "A lantern on a chain. The light inside presses against the glass toward you. What will you do?" },
  ],
  "The Tally Wall": [
    { art: 'tale-tally-1', text: "The rock ahead is pale with scratches." },
    { art: 'tale-tally-2', text: "Somebody has counted their days here, and then somebody else has, and so on. What will you do?" },
  ],
  "The Open Cage": [
    { art: 'tale-emptycage-1', text: "A hinge creaks, though nothing moves the air." },
    { art: 'tale-emptycage-2', text: "One cage hangs low, its door wide, a blanket folded inside. It looks almost comfortable. What will you do?" },
  ],
  "The Warder's Table": [
    { art: 'tale-wardtable-1', text: "You smell tallow and wine." },
    { art: 'tale-wardtable-2', text: "A table with a candle, a jug and a little pile of coins. The chair is still warm. What will you do?" },
  ],
  "The Forge of Irons": [
    { art: 'tale-hearth-1', text: "The dark turns orange at the edges." },
    { art: 'tale-hearth-2', text: "A small forge still glows. Whoever worked it made irons by the hundred. What will you do?" },
  ],
  "The Counting Scales": [
    { art: 'tale-scales-1', text: "Metal ticks against metal, settling." },
    { art: 'tale-scales-2', text: "A great pair of scales, one pan heaped with obols. The other hangs empty, at the height of your hand. What will you do?" },
  ],
  "The Fallen Climber": [
    { art: 'tale-climber-1', text: "Somebody stands very still on the ledge ahead." },
    { art: 'tale-climber-2', text: "A climber turned to stone mid-reach, a satchel still on their hip. What will you do?" },
  ],
  "The Chain into the Dark": [
    { art: 'tale-chainpull-1', text: "One chain hums louder than the rest." },
    { art: 'tale-chainpull-2', text: "It runs over the edge and ends somewhere far below. Something is on it. What will you do?" },
  ],
  "The Crack in the World": [
    { art: 'tale-crack-1', text: "The ledge is lit from below." },
    { art: 'tale-crack-2', text: "The rock has split. Through the gap you glimpse somewhere else, green and far. What will you do?" },
  ],
  "The Singing Keys": [
    { art: 'tale-keyring-1', text: "A bright jingling, though no one walks." },
    { art: 'tale-keyring-2', text: "The keys turn slowly on their ring. One of them is silver, and silent. What will you do?" },
  ],
  'Sleeping Patient': [
    { art: 'tale-patient-1', text: "Someone snores, very slowly, where no one should be asleep. A cot stands alone among the stalks, its blanket neatly tucked." },
    { art: 'tale-patient-2', text: "A thin man, grey with dust, a cup by his hand. Moss has begun on the blanket. His chest still rises. What will you do?" },
  ],
  'The Cocoon': [
    { art: 'tale-cocoon-1', text: "Something creaks above the path, like a rope with a weight on it." },
    { art: 'tale-cocoon-2', text: "A cocoon, as tall as you and spun with great care. A shape inside turns over, the way a sleeper does. What will you do?" },
  ],
  'Little Shrine': [
    { art: 'tale-bowls-1', text: "Candles, down here. They have been lit within the hour." },
    { art: 'tale-bowls-2', text: "A shepherd carved from dark wood, and before them bowls of small gifts: coins, buttons, a child's ribbon. What will you do?" },
  ],
  'Giant Puffball': [
    { art: 'tale-puffball-1', text: "A pale round thing rises out of the gloom like a moon that has come to rest." },
    { art: 'tale-puffball-2', text: "It is soft, swollen and creaking with whatever is packed inside. What will you do?" },
  ],
  'The Last Nurse': [
    { art: 'tale-nurse-1', text: "A lamp swings between the stalks, and someone is humming as they walk." },
    { art: 'tale-nurse-2', text: "\"Oh, you poor thing, look at the state of you,\" says the nurse. Her eyes stay closed. What will you do?" },
  ],
  'Watching Wall': [
    { art: 'tale-eyewall-1', text: "The rock gives way to something warmer. You have the feeling of being looked at." },
    { art: 'tale-eyewall-2', text: "An eye as wide as a shield, set in the wall. It does not blink. It only follows. What will you do?" },
  ],
  'Lost Lamb': [
    { art: 'tale-lamb-1', text: "A thin bleat, and the tinkle of a little bell." },
    { art: 'tale-lamb-2', text: "It is nearly a lamb. It has too many legs, and it is very pleased to see you. What will you do?" },
  ],
  'Medicine Cabinet': [
    { art: 'tale-cabinet-1', text: "Something square stands among all the round things here: a cupboard, carried down from above." },
    { art: 'tale-cabinet-2', text: "Its door hangs open a finger's width. Bottles, a journal, and a smell of vinegar. What will you do?" },
  ],
  'Bile Pool': [
    { art: 'tale-bilepool-1', text: "You smell it before you see it, sharp enough to sting your eyes." },
    { art: 'tale-bilepool-2', text: "A yellow pool, slowly boiling without any heat. At the bottom, something round and bright. What will you do?" },
  ],
  'Bell on a Stalk': [
    { art: 'tale-stalkbell-1', text: "Something catches the light: brass, polished, in a place where everything else rots." },
    { art: 'tale-stalkbell-2', text: "A bell, hung from a pale stalk at the height of your hand. Somebody keeps it very clean. What will you do?" },
  ],
  'Singing Hollow': [
    { art: 'tale-hollow-1', text: "A lullaby. You know it, though you are sure you have never heard it." },
    { art: 'tale-hollow-2', text: "It comes from a round hole in the rock, warm as a mouth. Two small lights look out. What will you do?" },
  ],
  'Rat Nest': [
    { art: 'tale-ratnest-1', text: "Small claws on stone, and something clinking." },
    { art: 'tale-ratnest-2', text: "A nest of rags and hair, glittering with what its owners have carried home. What will you do?" },
  ],
  'Herb Garden': [
    { art: 'tale-herbs-1', text: "Straight rows. Nothing else in this place grows straight." },
    { art: 'tale-herbs-2', text: "Somebody has planted blue caps here, and weeded them, and put up a little sign that has rotted blank. What will you do?" },
  ],
  'First Grave': [
    { art: 'tale-coffin-1', text: "One grave, apart from everything, with flowers that have been dry for years." },
    { art: 'tale-coffin-2', text: "A shepherd's crook stands at its head. There are names cut into the lid, the later ones in a shaking hand. What will you do?" },
  ],
  'Fallen Raider': [
    { art: 'tale-raider-1', text: 'As you carry on, your boot catches on something half buried in the ash. You stumble, and find yourself staring into the empty eyes of a raider who came this way before you.' },
    { art: 'tale-raider-2', text: 'Their armour is split from shoulder to hip. Whatever did this did not stop to take anything. Their spear lies pointing the way they were running: back.' },
    { art: 'tale-raider-3', text: 'As you kneel to search the body, you notice a heavy purse by one hand and a bulging pack under the other. Somewhere far off, a bell tolls once. What will you do?' },
  ],
  'Old War Shrine': [
    { art: 'tale-shrine-1', text: 'Between the trunks, small green flames flicker in a row. Candles. Someone still lights them, though the bones around them have not moved in a very long time.' },
    { art: 'tale-shrine-2', text: 'They lead you to an old war shrine. A rusted blade stands driven into a mound of rock, and beside it a worn stone, covered in names no one reads any more.' },
    { art: 'tale-shrine-3', text: 'The air grows cold. Something rises from the stone and looks you over, slowly, as one soldier sizes up another. It does not speak. It waits. What will you do?' },
  ],
  'Hexed Path': [
    { art: 'tale-path-1', text: 'The path splits in two. An old signpost stands at the fork, but whatever it once said has been scraped away, deliberately, and with something sharp.' },
    { art: 'tale-path-2', text: 'Both ways pass beneath an arch of carved stone, and both smell of old magic. Behind you the mist has closed like a door. There is no way back. Which way do you take?' },
  ],
  'Sealed Reliquary': [
    { art: 'tale-reliquary-1', text: 'In a hollow ringed with bones rests a small shrine chest, bound in iron and chains. Nothing grows near it. Even the wisps keep their distance.' },
    { art: 'tale-reliquary-2', text: 'You lay a hand on the lid. Something inside knocks back. Twice. The chains are old, and one hard pull would break them. What will you do?' },
  ],
  'Old Woman': [
    { art: 'tale-crone-1', text: 'Coughing, somewhere ahead. On the path stands an old woman, bent almost double under a bundle of dry wood.' },
    { art: 'tale-crone-2', text: '"Kind traveller," she says, without looking up, "my hut is not far, and my back is not what it was." Her smile has many teeth for someone her age. What will you do?' },
  ],
  'Gallows Cage': [
    { art: 'tale-cage-1', text: 'Iron creaks above you. A cage sways from a dead bough, though the air is perfectly still.' },
    { art: 'tale-cage-2', text: '"Please," says the figure inside, fingers wrapped around the bars. "They left me here for the crows. The lock is old." What will you do?' },
  ],
  'Whispering Grave': [
    { art: 'tale-grave-1', text: 'Between the roots lies a single grave, set apart from all others. The earth on it has been turned not long ago.' },
    { art: 'tale-grave-2', text: 'As you come closer you hear it: whispering, from under the soil. It might be a plea. It might be a price. What will you do?' },
  ],
  'Bubbling Cauldron': [
    { art: 'tale-cauldron-1', text: 'You smell it before you see it: herbs, smoke and something sweet. A fire burns low in an empty clearing.' },
    { art: 'tale-cauldron-2', text: 'Above it hangs a great iron cauldron, its green broth slowly turning on its own. Whoever cooks here may not be gone for long. What will you do?' },
  ],
  'Wounded Knight': [
    { art: 'tale-knight-1', text: 'A trail of dark drops leads off the path. At its end sits a knight in battered armour, their sword across their knees.' },
    { art: 'tale-knight-2', text: 'The helmet turns toward you. "Far enough," a hollow voice says. "I can go no further." At their belt hangs a flask. What will you do?' },
  ],
  'Dead Gambler': [
    { art: 'tale-dice-1', text: 'A dry rattle, then a clack of bone on wood. Someone is playing all alone on an old tree stump.' },
    { art: 'tale-dice-2', text: 'The skeleton pushes its hat back and grins, as it cannot help doing. "One throw, friend. It has been such a long, dull century." What will you do?' },
  ],
  'Silent Bell': [
    { art: 'tale-bonebell-1', text: 'No bird, no wind. Then you notice why the air feels so tight: something in front of you is waiting to be heard.' },
    { art: 'tale-bonebell-2', text: 'A little bell, carved from bone and set in silver, hangs at the height of your hand. Its cord is frayed from many pulls. What will you do?' },
  ],
  'Lost Lantern': [
    { art: 'tale-lantern-1', text: 'A warm yellow light appears between the trunks, the first that is not green since you entered.' },
    { art: 'tale-lantern-2', text: 'No hand holds the lantern. It drifts a few steps off the path, stops, and waits, swinging, as if to ask whether you are coming. What will you do?' },
  ],
  'One-eyed Raven': [
    { art: 'tale-raven-1', text: 'Something has been following you from branch to branch. Now it drops onto a post right in your way.' },
    { art: 'tale-raven-2', text: 'A raven with one eye. In its beak something glitters. It looks at your pack, then at you, very deliberately. What will you do?' },
  ],
  'Fairy Ring': [
    { art: 'tale-mushrooms-1', text: 'The ash underfoot gives way to soft moss. For the first time in hours, something here is growing.' },
    { art: 'tale-mushrooms-2', text: 'Pale mushrooms stand in a ring as round as if drawn with a cord. Inside it, the grass is green and the air shimmers. What will you do?' },
  ],
  'Overturned Cart': [
    { art: 'tale-cart-1', text: 'Splintered wood lies across the road, and a trail of spilled goods. A cart has gone over on its side.' },
    { art: 'tale-cart-2', text: 'One wheel is still turning. Sacks and crates are heaped beneath a torn canvas, and something under it might be breathing. What will you do?' },
  ],
  'Black Mirror': [
    { art: 'tale-mirror-1', text: 'You catch movement ahead and reach for your sword. The figure between the trees reaches for theirs.' },
    { art: 'tale-mirror-2', text: 'It is only a mirror, tall and black, standing where no mirror should. Your reflection waits for you to come closer. What will you do?' },
  ],
  'Still Water': [
    { art: 'tale-water-1', text: 'You hear no water, yet there it is: a round pool, black and perfectly still, set in a ring of stone. Your throat is dry with ash.' },
    { art: 'tale-water-2', text: 'You lean over it. The face that looks back up at you is a moment too slow to follow your own. The water smells of iron.' },
    { art: 'tale-water-3', text: 'Deep below, something glints: coins, many of them, and the thin fingers of someone who reached for them before you. What will you do?' },
  ],
};

/** And the abyss has a locksmith, who sells what they could not use to get out. */
export const LOCKSMITH: TaleStep[] = [
  { art: 'tale-locksmith', text: 'Keys chime, one against another. On a small rock a very old someone sits behind a bench, sorting them by a candle.' },
  { art: 'abyssshop', text: '"A customer with both hands free. Rare, down here." The Locksmith sets out flasks among the keys. "Obols. What else would I count?"' },
];
export const SHADY_ABYSS: TaleStep[] = [
  { art: 'tale-abyssshady', text: 'Something swings past on a chain, lets go, and lands badly. It dusts off a familiar wide hat and a very long coat.' },
  { art: 'tale-abyssshady-open', text: '"Psst. Do you know how hard it is to get out of a cage with all this stock on?" The coat flies open. "Obols. Quickly. I am sort of wanted here."' },
];

/** The deep has a trader of its own, and the one in the long coat has found the way down too. */
export const APOTHECARY: TaleStep[] = [
  { art: 'tale-apothecary', text: 'Two lamps burn green between the ribs of the cave. Between them someone is weighing something on a little pair of scales.' },
  { art: 'deepshop', text: '"Do not breathe on the jars." A long beak lifts from the scales, and two round glasses find you. "You are not yet one of the patients. So you can still pay."' },
];
export const SHADY_DEEP: TaleStep[] = [
  { art: 'tale-deepshady', text: 'Someone sneezes behind a mushroom as tall as a house. Out steps a familiar wide hat and a very long coat, brushing yellow dust off both shoulders.' },
  { art: 'tale-deepshady-open', text: '"Psst. Still breathing? So am I, mostly." The coat flies open. "Followed you down. Business was getting slow upstairs, after you broke their bell."' },
];

/** What is heard of each before it shows itself. */
export const LURKING: [string, string][] = [
  ['You stop. Somewhere close, dry bone grinds against dry bone, and a blade is drawn across stone.',
    'A slow scraping comes from between the trunks. Steel, dragged through ash. It is getting closer.'],
  ['A hiss, like rain on embers. The air turns warm, though there is no fire anywhere.',
    'You smell smoke. Someone whispers your name from a direction you cannot place.'],
  ['A low growl rolls out of the dark. Then silence. Then the same growl, much nearer.',
    'A chain rattles behind the fallen trees. Something sniffs the air, long and patient.'],
  ['Heavy steps, one after another, without any hurry. Metal rings against the ground with each of them.',
    'The whispering of the wisps stops. In the silence you hear an axe being lifted off the earth.'],
];

/** What the narrator says as a creature of the first raid rises, in the order of its monsters. */
export const MONSTERS: [string, string][] = [
  ['Bones scrape against stone. A heap at the roadside draws itself upright, ribs clicking into place, and a Bone Reaver raises its blade at you.',
    'You hear it before you see it: the slow drag of steel through ash. A Bone Reaver steps out between the trunks and bars your way.'],
  ['The embers at your feet lift against the wind. They gather, twist, and open two burning eyes. A Cinder Wraith has noticed you.',
    'The air turns hot and bitter. Out of a drift of grey ash rises a Cinder Wraith, whispering the names of those it has burned.'],
  ['Something is pacing you through the dead wood. The growl comes from behind a fallen tree, and then the Ossuary Hound is in the open, jaws wide.',
    'A chain of vertebrae rattles. An Ossuary Hound lowers its skull to the ground, catches your scent and breaks into a run.'],
  ['A tall figure waits in the middle of the path, both hands resting on an axe. It has been waiting a long time. The Pale Executioner lifts its head.',
    'The wisps flee all at once. Where they were, a Pale Executioner stands, and drags its axe up onto its shoulder.'],
];

export const KEEPER: TaleStep[] = [
  { text: 'The last toll still hangs in the air. Before the gate stands the one who rang it: horns like dead branches, bells hanging from its arms.' },
  { text: '"Another one," the Bellwarden says, and every skull in the arch turns to look at you. "Come, then. I have a bell that will carry your name."' },
];

/** The same for the deep: what is heard of each, what is said as it rises, and the Shepherd's welcome. */
export const DEEP_LURKING: [string, string][] = [
  ['Something heavy shifts in the dark, and the air fills with dust. It breathes like an old man with bad lungs.',
    'The stalks ahead bend aside, one after another. Whatever is pushing through them does not need a path.'],
  ['A wet clicking runs along the wall, then along the roof, then stops right above you.',
    'Little stones skitter past your boots. Behind them comes a sound like many teeth, trying each other out.'],
  ['Somebody is praying. The words are nearly right, and they are in the wrong order.',
    'A small bell rings twice. A voice asks kindly whether you are feeling unwell.'],
  ['A thousand tiny noises at once, like rain indoors. Then one deep sigh.',
    'The floor trembles. Somewhere close, something soft bursts, and then another, and many small things begin to cry.'],
];
export const DEEP_MONSTERS: [string, string][] = [
  ['A hill of fungus stands up on two legs. There are still patches of a farmer\'s shirt on it. The Spore Brute lowers its cap at you.',
    'You took it for a toadstool as tall as a door. Then it turns round, and the Spore Brute opens its arms.'],
  ['It drops from the roof and lands on more legs than you can count. The Maw Crawler is mostly mouth, and the mouth is mostly hunger.',
    'The ground splits and a ring of teeth comes up through it. A Maw Crawler has smelled you walking.'],
  ['A figure in rotted vestments raises a hand in blessing. Where its fingers point, the moss blackens. The Rot Priest will pray for you.',
    '"Be still, child," says the Rot Priest, and swings its censer. The smoke is green, and it follows you.'],
  ['She is as wide as the passage, and everything about her is moving. The Hive Mother has a great many children to feed.',
    'Something pale and swollen heaves itself out of the dark. The Hive Mother clucks, and her brood looks at you.'],
];
export const DEEP_KEEPER: TaleStep[] = [
  { text: 'The humming stops. At the far end of the fold somebody very tall is sitting among the sleepers, a crook across his knees. He rings his little bell, once.' },
  { text: '"There you are," says the Plague Shepherd, and holds out his hand. "Such a long way to stray. Come and lie down with the others. I do not lose any of them."' },
];

/** And for the abyss, where the Jailer keeps those who would climb no further. */
export const ABYSS_LURKING: [string, string][] = [
  ['Iron drags over stone, slowly, and stops. Then it drags again, closer.',
    'Somebody is counting links under their breath. At the end of the chain they begin again.'],
  ['A lantern passes behind the rocks. Nobody carries it, and it knows your name.',
    'Keys chime softly overhead. Something is choosing the one that fits you.'],
  ['The rock under you splits with a violet light, and something on the other side breathes in.',
    'Claws tick along the underside of the ledge. Whatever it is, it does not mind which way is up.'],
  ['A cage groans. Inside it something very large says it is sorry, over and over.',
    'Each step shakes the chains above you. The one coming carries its own prison and is not tired yet.'],
];
export const ABYSS_MONSTERS: [string, string][] = [
  ['It comes down on its chain and lands bent, as in a cell too low to stand in. The Chain Ghoul swings what used to hold it.',
    'A prisoner with a sewn mouth lifts a spiked weight over its head. The Chain Ghoul does not want company. It wants you to stay.'],
  ['An empty hood hangs in the air, a lantern in one hand and the keys in the other. The Void Warder has been expecting you.',
    'The Void Warder looks you over without eyes to do it with, and chooses a key.'],
  ['It pulls itself out of the crack, shoulders first, a broken collar round its neck. The Rift Stalker got away once, and only once.',
    'Six eyes open in the light under the floor. The Rift Stalker is hungry for anything that still moves freely.'],
  ['A giant welded into his own cage is lowered before you. The Iron Penitent asked for this, and thinks you should have it too.',
    'He is all weights and bars and glowing seams. "It is so much easier," says the Iron Penitent, "when you cannot go anywhere."'],
];
export const ABYSS_KEEPER: TaleStep[] = [
  { text: 'Every chain in the abyss draws tight at once. Before the portal something vast is let down out of the dark, wrapped in its own wings, a crown of keys above its single eye.' },
  { text: '"You are tired," says the Jailer, and it sounds almost kind. "Everyone who climbs is tired. I never let them fall again. Hold out your hands."' },
];

/** A line for the way between two stops, in the forest and nearer the gate. */
export const WAY = {
  abyss: [
    ['The steps end in nothing and begin again a jump away. Someone has tied a ribbon where they turned back.', 'A banner still flies from a broken pillar. No wind moves it.', 'Far below, something glows like a forge.', 'Your boots ring on the stone, and a long way off a chain answers.'],
    ['The cages turn as you pass. Some of those inside look up, most do not.', '"Stay," someone whispers. "It does not hurt after a while."', 'An empty cage stands open. It is about your size.', 'Irons lie heating in a brazier, and nobody tends them.'],
    ['The chains all run the same way now, down to one place.', 'Violet light spills over the rocks ahead. It smells of rain and grass.', 'Two stone watchers bow their heads as you go by.', 'You can see it now: a way out, locked from this side.'],
  ],
  /** The deep, one list for each of its stretches. */
  deep: [
    ['The passage narrows. Somebody has scratched days into the wall, and stopped at forty.', 'A blanket lies folded on a ledge, waiting for whoever left it.', 'Water drips. Somewhere below, something hums along.', 'The air grows warm, and every breath tastes of earth.'],
    ['Caps as wide as roofs close over you. Something soft drifts down and stays on your skin.', 'A little bell hangs from a stalk. It has been polished lately.', 'The cocoons turn slowly as you pass, all the same way.', '"Such a long way you have strayed," says a voice, very kindly.'],
    ['The floor gives under your boots and rises again, like breathing.', 'The eyes in the walls follow you, and they are not unkind.', 'Ribs arch overhead. You have been inside for some time now.', 'Ahead, somebody is singing the flock to sleep.'],
  ],
  forest: [
    'The path winds on between dead trunks. Nothing here has grown for a very long time.',
    'Wisps drift ahead of you, then behind. You are not sure they are showing the way.',
    'Skeletons hang from the branches and turn slowly, though there is no wind.',
    'Your steps sound too loud. Somewhere in the dark, something stops to listen.',
  ],
  gate: [
    'The trees thin out. Ahead, green light marks the arch of the gate.',
    'The ground is more bone than soil now. Each toll of the bell shakes it.',
    'Old banners lie trampled in the ash. Many came this far. None of them went home.',
    'The gate fills more of the sky with every step.',
  ],
};

export const STOPS = {
  abysscamp: 'A tent of old sailcloth and a bowl of fire, out on a rock of its own. Someone left their anvil here, and the hammer with it.',
  anvil: 'What the chains hold, the anvil gives back. It is loud work, and there is no rest after it.',
  abyssgate: 'Link after link the chains give way and fall into the dark. Only the lock still holds the portal. Through the ring comes warm air and the smell of grass.',
  chest: 'As the last of it crumbles, something heavy strikes the ground. A chest, bound in iron, with a skull for a lock.',
  sage: 'Someone left a bundle of grave sage by the stones. The old raiders burned it to smoke out whatever had crept into them on the road, though one who breathes it coughs all night and finds no rest.',
  spring: 'A spring runs clear out of the rock, the one clean thing down here. Washing takes the spores off you, but there is no rest in cold water.',
  deepcamp: 'Someone dragged dry stalks together and made a fire that still smoulders. The spores keep their distance from the smoke.',
  campfire: 'A ring of stones and a little dry wood: someone made camp here before you. For once, nothing is watching. You let your sword arm rest.',
  shop: '"Look all you like. I have nothing but time."',
  shady: '"Quality goods. The last owners had no further use for them."',
  abyssshop: '"Every key here opened something once. Every flask still does."',
  abyssshady: '"No refunds. Where would you even find me?"',
  deepshop: '"Every bottle tried on someone. Some of them are still grateful."',
  deepshady: '"Fresh stock. Well. Freshly wiped."',
  deepgate: 'The song breaks off in the middle of a line. All round the fold the sleepers sigh and lie still. Behind his seat the rock stands open, and cold air comes up.',
  gate: 'The bell cracks, and its voice dies in the stone. Slowly the gate swings open. Beyond it, the dark goes further down.',
};
