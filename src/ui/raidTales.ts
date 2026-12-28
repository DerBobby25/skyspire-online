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

/** A line for the way between two stops, in the forest and nearer the gate. */
export const WAY = {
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
  chest: 'As the last of it crumbles, something heavy strikes the ground. A chest, bound in iron, with a skull for a lock.',
  sage: 'Someone left a bundle of grave sage by the stones. The old raiders burned it to smoke out whatever had crept into them on the road, though one who breathes it coughs all night and finds no rest.',
  campfire: 'A ring of stones and a little dry wood: someone made camp here before you. For once, nothing is watching. You let your sword arm rest.',
  shop: '"Look all you like. I have nothing but time."',
  shady: '"Quality goods. The last owners had no further use for them."',
  gate: 'The bell cracks, and its voice dies in the stone. Slowly the gate swings open. Beyond it, the dark goes further down.',
};
