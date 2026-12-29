/** What the raids are made of: their places, potions and events. Everything here is plain data, so a run can be saved. */
import { CURSES, curseDef } from './dungeonEvents';
import { buffDef } from './dungeonBuffs';

/** How a gatekeeper's blows are answered: one press, two presses, or holding and letting go. */


export interface RaidDef {
  name: string;
  /** The tower floor its enemies are measured by. */
  floor: number;
  gatekeeper: string;
  /** The gatekeeper's three blows, one more for every phase. */
  blows: string[];
  /**
   * For each blow the moments to answer, in seconds after it is announced. Without, there is one moment, RAID.windUp.
   */
  rhythms?: number[][];
  /** For each blow the places in its rhythm that are held and let go rather than pressed. */
  holds?: number[][];
  /** Seconds each change of shape takes, where its sounds are not those of RAID.phasePause. */
  pauses?: number[];
  monsters: [string, string, string, string];
  /** The one special attack of each monster, in their order; how each is answered is MONSTER_BEATS. */
  specials: [string, string, string, string];
  /** The air is thick with spores, and what strikes leaves poison behind. */
  festering?: boolean;
  /** Failed answers lay a sword art or a potion in chains here. */
  chains?: boolean;
  /** Its keeper holds a portal to the next world: the last of three raids, with a fourth phase and a fourth blow. */
  portal?: boolean;
  /** How much more health this gatekeeper has than the common measure. */
  gatekeeperHealth?: number;
  /** Each hit of a monster here takes at least this share of max HP, however well the hero blocks. */
  monsterBite?: number;
}

/**
 * The moments to press for a monster's special attack, one rhythm per place among the four: a single press, a quick
 * double one, two apart, and a single late one. Simple on purpose, to learn the gatekeeper's lesson on.
 */
export const MONSTER_BEATS: [number[], number[], number[], number[]] = [[1.4], [1.4, 1.62], [1.3, 2], [1.7]];

export const RAIDS: RaidDef[] = [
  { name: 'Ashen Ossuary', floor: 104, gatekeeper: 'The Bellwarden', blows: ['Third Toll', 'Grave Quake', 'Death Knell'],
    // Three even strokes; two double knocks; one stroke, a long breath and then three at once.
    rhythms: [[1.4, 1.95, 2.5], [1.2, 1.45, 2.1, 2.35], [1.3, 2.3, 2.55, 2.8]], monsters: ['Bone Reaver', 'Cinder Wraith', 'Ossuary Hound', 'Pale Executioner'], specials: ['Cleaving Arc', 'Ember Kiss', 'Twin Fangs', "Headsman's Drop"] },
  { name: 'The Festering Deep', floor: 126, gatekeeper: 'The Plague Shepherd', festering: true, gatekeeperHealth: 1.3, monsterBite: 0.01, blows: ['Swarm', 'Bile Flood', 'Black Harvest'],
    // Every stroke is a double one: two knocks; one; three.
    rhythms: [[1.3, 1.56, 2.4, 2.66], [1.5, 1.76], [1.3, 1.56, 2.2, 2.46, 3.1, 3.36]], monsters: ['Spore Brute', 'Maw Crawler', 'Rot Priest', 'Hive Mother'], specials: ['Spore Slam', 'Double Bite', 'Twin Hex', 'Brood Burst'] },
  { name: 'The Chained Abyss', floor: 150, gatekeeper: 'The Jailer', chains: true, portal: true, gatekeeperHealth: 1.6, monsterBite: 0.012, blows: ['Shackle', 'Falling Chains', 'Final Sentence', 'Portal Rend'],
    // Taps, holds and double strokes strung together: a tap and a hold; two taps and a double; two taps, a hold and a
    // double; a double, a hold and a double.
    rhythms: [[1.2, 2.6], [1.2, 1.9, 2.9, 3.15], [1.2, 1.9, 3.5, 4.4, 4.65], [1.2, 1.45, 2.9, 3.8, 4.05]],
    holds: [[1], [], [2], [2]], pauses: [4.4, 6, 8], monsters: ['Chain Ghoul', 'Void Warder', 'Rift Stalker', 'Iron Penitent'], specials: ['Chain Lash', 'Void Pulse', 'Rift Pounce', 'Iron Sentence'] },
];

export type PotionId = 'heal' | 'regen' | 'strength' | 'dodge' | 'guard' | 'antidote' | 'key';

export const POTIONS: Record<PotionId, { name: string; text: string; seconds: number; price: number }> = {
  key: { name: 'Rusted Key', text: 'Opens every chain at once', seconds: 0, price: 55 },
  heal: { name: 'Healing Potion', text: 'Heals 40% of max HP at once', seconds: 0, price: 50 },
  regen: { name: 'Regeneration Potion', text: 'Heals 5% of max HP per second for 10s', seconds: 10, price: 50 },
  strength: { name: 'Strength Potion', text: '+60% attack for 12s', seconds: 12, price: 55 },
  dodge: { name: 'Dodge Potion', text: '+40% chance to evade attacks for 12s', seconds: 12, price: 45 },
  guard: { name: 'Warding Potion', text: 'Take half damage for 10s, heavy blows too', seconds: 10, price: 60 },
  antidote: { name: 'Bitter Antidote', text: 'Ends all poison and clears 10 spores', seconds: 0, price: 55 },
};
export const POTION_IDS = Object.keys(POTIONS) as PotionId[];
/** What can be found or bought outside the festering deep, where there is nothing for the antidote to cure. */
export const COMMON_POTIONS: PotionId[] = POTION_IDS.filter((id) => id !== 'antidote');
export const potionDef = (id: string) => POTIONS[id as PotionId] as (typeof POTIONS)[PotionId] | undefined;

/** The dungeon buffs a raid event can give, at half their strength. */
export const BOONS = ['edge', 'heart', 'quick', 'instinct', 'savage', 'skin'];
export const BOON_POWER = 0.5;

/**
 * What the shady trader carries under their coat. Each is one of the small buffs of the events, keyed by it, and lasts
 * for the run.
 */
export const WARES: Record<string, { name: string; price: number }> = {
  edge: { name: 'Notched Cleaver', price: 90 },
  skin: { name: 'Dented Buckler', price: 90 },
  heart: { name: 'Warm Locket', price: 80 },
  quick: { name: 'Thief\'s Stiletto', price: 80 },
  savage: { name: 'Bone Saw', price: 70 },
  instinct: { name: 'Cracked Monocle', price: 70 },
};
export const WARE_IDS = Object.keys(WARES);
/** How many of them hang in the coat at one visit. */
export const WARES_SHOWN = 4;

export type RaidEffect =
  | { type: 'boon'; id: string }
  | { type: 'curse'; id: string }
  | { type: 'potion'; id: PotionId }
  | { type: 'glint'; amount: number }
  | { type: 'hp'; share: number }
  /** Spores breathed in, or washed off if negative. */
  | { type: 'spores'; amount: number }
  | { type: 'poison' }
  /** What was trusted turns on the hero. */
  | { type: 'fight' };

/** What an option leads to is rolled when the event appears, and is not told before it is taken. */
export interface RaidOption {
  label: string;
  effects: RaidEffect[];
  /** What is told once it is taken. */
  after?: string;
}

export interface RaidEvent {
  title: string;
  story: string;
  options: RaidOption[];
}

export function describeRaid(effect: RaidEffect): string {
  if (effect.type === 'boon') return `${buffDef(effect.id)!.name}: ${buffDef(effect.id)!.text(BOON_POWER)}`;
  if (effect.type === 'curse') return `${curseDef(effect.id)!.name}: ${curseDef(effect.id)!.text}`;
  if (effect.type === 'potion') return `${POTIONS[effect.id].name}: ${POTIONS[effect.id].text}`;
  if (effect.type === 'fight') return 'Something attacks you';
  if (effect.type === 'spores') return effect.amount > 0 ? `Breathe in ${effect.amount} spores` : `Shake off ${-effect.amount} spores`;
  if (effect.type === 'poison') return 'Poisoned';
  if (effect.type === 'glint') return effect.amount > 0 ? `Gain ${effect.amount} Obols` : `Pay ${-effect.amount} Obols`;
  return effect.share > 0 ? `Heal ${Math.round(effect.share * 100)}% HP` : `Lose ${Math.round(-effect.share * 100)}% HP`;
}

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;
const walk: RaidOption = { label: 'Move on', effects: [] };
/** Walking on, where there is something to say about it. */
const leave = (after: string): RaidOption => ({ ...walk, after });
/** What may come of a choice: what it does and what is told of it. */
type Fate = [effects: RaidEffect[], after: string];
/** One of two fates: the first with this chance. */
const chance = (label: string, odds: number, good: Fate, bad: Fate): RaidOption => {
  const [effects, after] = Math.random() < odds ? good : bad;
  return { label, effects, after };
};
const curse = (): RaidEffect => ({ type: 'curse', id: pick(CURSES).id });
const hp = (share: number): RaidEffect => ({ type: 'hp', share });
const boon = (...ids: string[]): RaidEffect => ({ type: 'boon', id: pick(ids) });
const potion = (): RaidEffect => ({ type: 'potion', id: pick(COMMON_POTIONS) });
const glint = (amount: number): RaidEffect => ({ type: 'glint', amount });
const fight: RaidEffect = { type: 'fight' };

const EVENTS: (() => RaidEvent)[] = [
  () => ({
    title: 'Fallen Raider',
    story: 'Someone came this far before you. Their pack is still here.',
    options: [
      chance('Open the pack', 0.7,
        [[potion()], 'Under a torn blanket you find a flask, still sealed. They never had the chance to drink it.'],
        [[curse()], 'As the buckle gives way, a cold breath escapes the pack and settles on your skin. It was not empty.']),
      chance('Take the purse', 0.75,
        [[glint(60)], 'The purse is heavy with Obols. You weigh it in your hand, nod to the dead, and take it.'],
        [[hp(-0.2)], 'The dead hand does not let go. It closes on your wrist and grinds until you tear yourself free.']),
      walk,
    ],
  }),
  () => ({
    title: 'Old War Shrine',
    story: 'A rusted blade and a worn stone. Something still listens here.',
    options: [
      chance('Draw the blade', 0.7,
        [[boon('edge', 'savage', 'instinct')], 'The blade comes free with a sigh. For a moment you stand as its last owner stood, and some of it stays with you.'],
        [[curse()], 'The rust bites into your palm. A voice laughs: you are not the one it was waiting for.']),
      chance('Kneel at the stone', 0.7,
        [[boon('heart', 'skin', 'quick')], 'You speak no words, yet something answers. A warmth settles into your bones.'],
        [[hp(-0.2)], 'The stone takes its offering without asking. You rise dizzy, with blood under your nails.']),
      walk,
    ],
  }),
  () => ({
    title: 'Hexed Path',
    story: 'Two ways lead on, and both smell of old magic. There is no way back.',
    options: ['Take the left way', 'Take the right way'].map((label) => chance(label, 0.3,
      [[], 'The mist parts and closes again. Nothing follows you. Perhaps you chose well.'],
      Math.random() < 0.6
        ? [[curse()], 'Halfway through, whispers wrap around your head. When they fade, something of them remains.']
        : [[hp(-0.25)], 'Roots lash out of the dark and tear at your legs before you break through.'])),
  }),
  () => ({
    title: 'Sealed Reliquary',
    story: 'Something shifts inside when you touch it.',
    options: [
      chance('Open it', 0.65,
        [[potion()], 'The chains fall. Inside, bedded in velvet gone grey, lies a single flask.'],
        [[hp(-0.3)], 'The lid flies open and something with too many teeth takes its bite before crumbling to ash.']),
      leave('You take your hand from the lid. Behind you, something knocks once more.'),
    ],
  }),
  () => ({
    title: 'Still Water',
    story: 'A pool without a ripple. It smells of iron.',
    options: [
      chance('Drink', 0.7,
        [[hp(0.35)], 'Cold and clean, against all reason. Your wounds begin to close.'],
        [[hp(-0.2)], 'It tastes of rust and worse. You retch until your sides ache.']),
      chance('Search the bottom', 0.6,
        [[glint(70)], 'Your arm goes in to the shoulder and comes back with a fistful of Obols.'],
        [[hp(-0.15)], 'Fingers close around yours from below. You win the tug of war, barely.']),
      walk,
    ],
  }),
  () => ({
    title: 'Old Woman',
    story: 'She asks for your help with her bundle of firewood.',
    options: [
      chance('Help her', 0.5,
        [[potion()], 'At her hut she laughs, pulls a kettle from the fire and fills a flask. "A witch pays her debts, child," she says.'],
        [[fight], 'You bend for the bundle. Behind you, joints crack. When you turn, her skin hangs empty on the path, and what wore it rises.']),
      leave('"No time for an old woman," she mutters. Her eyes follow you long after the path has turned.'),
    ],
  }),
  () => ({
    title: 'Gallows Cage',
    story: 'Someone alive, or close to it, rattles the bars.',
    options: [
      chance('Break the lock', 0.6,
        [[glint(70)], 'The prisoner stretches, presses a pouch into your hand and is gone between the trees without a word.'],
        [[fight], 'The lock drops. The prisoner smiles far too widely: the cage was never there to keep them safe.']),
      leave('The rattling stops as you turn your back. That is somehow worse.'),
    ],
  }),
  () => ({
    title: 'Whispering Grave',
    story: 'The earth on it is fresh, and it whispers.',
    options: [
      chance('Dig it up', 0.55,
        [[glint(85)], 'A little iron box, full of Obols. The whispering thanks you for taking the weight off.'],
        [[fight], 'Your blade strikes something soft. It opens its eyes and begins to climb out.']),
      chance('Pay your respects', 0.7,
        [[boon('heart', 'skin')], 'You bow your head until the whispering falls quiet. You feel watched over.'],
        [[], 'You wait. The whispering goes on, as if you were not there at all.']),
      walk,
    ],
  }),
  () => ({
    title: 'Bubbling Cauldron',
    story: 'Still warm, and nobody in sight.',
    options: [
      chance('Taste it', 0.55,
        [[boon('quick', 'savage', 'edge')], 'It burns all the way down, and then your heart beats like a war drum.'],
        [[curse()], 'Something in the broth looks up at you as you swallow.']),
      chance('Fill a flask', 0.65,
        [[potion()], 'You skim off the clear part. It settles into a brew you recognise.'],
        [[hp(-0.2)], 'The cauldron tips as you lean in. You leap back, not quite fast enough.']),
      walk,
    ],
  }),
  () => ({
    title: 'Wounded Knight',
    story: 'A knight slumps against a tree, breathing hard.',
    options: [
      chance('Tend their wounds', 0.65,
        [[hp(-0.1), boon('skin', 'edge', 'heart')], 'You give your bandages and a little of your blood. In return the knight teaches you a guard you will not forget.'],
        [[fight], 'You open the visor to give them air. There is no face behind it, only the gauntlet closing on your throat.']),
      chance('Take their flask', 0.7,
        [[potion()], 'The knight watches you take it and only nods. "Better you than the dirt."'],
        [[curse()], '"Thief," the knight breathes, and dies with the word on their lips. It clings to you.']),
      walk,
    ],
  }),
  () => ({
    title: 'Dead Gambler',
    story: 'A grinning skeleton shakes a cup of dice at you.',
    options: [
      chance('Roll the dice', 0.5,
        [[glint(95)], 'Two skulls up. The gambler slaps the stump in disgust and pushes a heap of Obols across it.'],
        [[hp(-0.2)], 'Snake eyes. "I will take it in warmth," the gambler says, and touches your hand.']),
      leave('"Coward!" The dice rattle behind you until the sound is swallowed by the trees.'),
    ],
  }),
  () => ({
    title: 'Silent Bell',
    story: 'A small bell of bone hangs from a branch.',
    options: [
      chance('Ring it', 0.45,
        [[boon('instinct', 'quick', 'savage')], 'One clear note. Your senses sharpen until you hear the ash fall.'],
        [[fight], 'The note does not stop. It grows, and something answers it on heavy feet.']),
      chance('Strip the silver', 0.7,
        [[glint(60)], 'The mount is real silver. The bell swings, mute, as you pocket it.'],
        [[], 'It is only painted tin. You feel foolish, and are glad nobody saw.']),
      walk,
    ],
  }),
  () => ({
    title: 'Lost Lantern',
    story: 'A lantern floats ahead, waiting for you to follow.',
    options: [
      chance('Follow the light', 0.6,
        [[glint(75)], 'It leads you to a hollow where someone hid their savings and never came back.'],
        [[hp(-0.25)], 'It leads you over the edge of a pit and goes out. The climb back costs you skin.']),
      leave('You keep to the path. The lantern bobs sadly and drifts away.'),
    ],
  }),
  () => ({
    title: 'One-eyed Raven',
    story: 'It tilts its head and holds something bright in its beak.',
    options: [
      chance('Feed it', 0.7,
        [[potion()], 'It takes your bread, hops off and returns dragging a flask by the neck.'],
        [[curse()], 'It takes the bread and a piece of your finger, and croaks something that sounds like your name.']),
      chance('Snatch the trinket', 0.6,
        [[glint(65)], 'You are quicker than the bird. It screams insults from the treetop.'],
        [[hp(-0.2)], 'The whole flock comes down on you at once.']),
      walk,
    ],
  }),
  () => ({
    title: 'Fairy Ring',
    story: 'Pale mushrooms stand in a perfect circle.',
    options: [
      chance('Step inside', 0.55,
        [[hp(0.35)], 'Music, very faint. When you step out again your wounds are gone and your boots are worn through.'],
        [[hp(-0.2)], 'The ground breathes. By the time you stumble free, it has drunk its fill.']),
      chance('Pick a few', 0.6,
        [[potion()], 'Crushed in water, they make a better draught than you had any right to expect.'],
        [[curse()], 'The caps burst into a cloud of spores. You cough for a long time.']),
      walk,
    ],
  }),
  () => ({
    title: 'Overturned Cart',
    story: 'A trader did not make it. The wheel is still turning.',
    options: [
      chance('Search the cart', 0.65,
        [[glint(50), potion()], 'Under the sacks: a strongbox and one unbroken flask.'],
        [[fight], 'You lift the canvas. Whatever overturned the cart is still having its meal.']),
      leave('A wheel still turning means it happened just now. You do not stay to meet the reason.'),
    ],
  }),
  () => ({
    title: 'Black Mirror',
    story: 'A tall mirror stands among the trees, without a speck of dust.',
    options: [
      chance('Look into it', 0.55,
        [[boon('edge', 'instinct', 'heart')], 'You see yourself as you could be. You stand a little straighter.'],
        [[curse()], 'Your reflection smiles first. Then it steps closer than you do.']),
      chance('Break the glass', 0.6,
        [[glint(70)], 'Behind the shards, someone had hidden a bag of Obols.'],
        [[hp(-0.2)], 'Every shard finds you.']),
      walk,
    ],
  }),
];

/** In the deep the antidote turns up among the flasks. */
const brew = (): RaidEffect => ({ type: 'potion', id: pick(POTION_IDS) });
const antidote: RaidEffect = { type: 'potion', id: 'antidote' };
const spores = (amount: number): RaidEffect => ({ type: 'spores', amount });
const poison: RaidEffect = { type: 'poison' };

/** What is met on the way through the deep: what is left of the sick who were led down here. */
const DEEP_EVENTS: (() => RaidEvent)[] = [
  () => ({
    title: 'Sleeping Patient',
    story: 'A man on a cot, a blanket to his chin. He is still breathing, very slowly.',
    options: [
      chance('Wake him', 0.6,
        [[boon('heart', 'skin', 'instinct')], 'His eyes open, clear for the first time in years. He tells you how to walk here unnoticed, and goes back to sleep.'],
        [[fight], 'His eyes open. So do the ones under the blanket.']),
      chance('Take his medicine', 0.65,
        [[antidote], 'He never drank it. The label says: one mouthful, when the lambs cough.'],
        [[poison], 'The cup was not medicine any more. You taste it on your fingers before you know it.']),
      walk,
    ],
  }),
  () => ({
    title: 'The Cocoon',
    story: 'A cocoon as tall as you hangs from the dark. Something in it turns over.',
    options: [
      chance('Cut it open', 0.55,
        [[glint(80)], 'Only a coat is left inside, and its pockets are full of Obols.'],
        [[fight], 'The silk parts. It was not finished yet, and it resents being told.']),
      chance('Search below it', 0.65,
        [[brew()], 'Among what dripped down and dried lies a flask, sealed with wax.'],
        [[spores(6)], 'The crust breaks under your boot and coughs a yellow cloud into your face.']),
      walk,
    ],
  }),
  () => ({
    title: 'Little Shrine',
    story: 'Bowls of small gifts before a wooden shepherd. Some are fresh.',
    options: [
      chance('Take the offering', 0.6,
        [[glint(85)], 'Obols, buttons, a ring. Somebody hoped very hard. You keep the Obols.'],
        [[curse()], 'The wooden face has turned to you. You are sure it was looking down before.']),
      chance('Leave an offering', 0.75,
        [[glint(-30), boon('heart', 'skin', 'quick')], 'You set your coins in an empty bowl. Somewhere far down, somebody hums, pleased.'],
        [[glint(-30)], 'You set your coins in an empty bowl and wait. Nothing comes of kindness today.']),
      walk,
    ],
  }),
  () => ({
    title: 'Giant Puffball',
    story: 'A white globe taller than your knee, swollen and soft. It creaks.',
    options: [
      chance('Burst it', 0.6,
        [[glint(75), spores(2)], 'It pops like a drum. Among the dust lies everything it ever swallowed that would not rot.'],
        [[spores(8)], 'It bursts, and the air is nothing but spores. You cough until your eyes run.']),
      chance('Cut a slice', 0.65,
        [[hp(0.35)], 'Firm, white and oddly good. Your wounds draw closed as you chew.'],
        [[poison], 'Sweet at first. Then your tongue goes numb.']),
      walk,
    ],
  }),
  () => ({
    title: 'The Last Nurse',
    story: 'A nurse in a stained apron is still making her rounds with a lamp.',
    options: [
      chance('Let her tend you', 0.65,
        [[hp(0.3), spores(-6)], 'Her hands are quick and dry. She brushes the dust from your hair and tells you not to fret.'],
        [[poison], 'She hums while she binds the wound, and packs it with something that moves.']),
      chance('Search her basket', 0.55,
        [[antidote], 'While she fusses with her lamp, a bitter little flask finds its way into your hand.'],
        [[curse()], '"Naughty," she says without turning round, and pinches you. It does not stop hurting.']),
      walk,
    ],
  }),
  () => ({
    title: 'Watching Wall',
    story: 'The wall here is warm, and one great eye in it follows you.',
    options: [
      chance('Touch the eye', 0.5,
        [[boon('instinct', 'savage', 'edge')], 'It closes under your palm. For a moment you see the whole cave at once, and where to strike it.'],
        [[curse()], 'It does not close. It looks through your hand, and into you, and likes what it can keep.']),
      chance('Cut it out', 0.6,
        [[glint(90)], 'The eye rolls free, hard as glass. Somebody will pay for that. In fact it already has.'],
        [[hp(-0.25)], 'The whole wall flinches and slams you against the far one.']),
      walk,
    ],
  }),
  () => ({
    title: 'Lost Lamb',
    story: 'A small white thing with too many legs bleats at you and waits.',
    options: [
      chance('Follow the lamb', 0.55,
        [[glint(80)], 'It trots to a hollow where somebody buried their savings, and lies down on them, proud.'],
        [[fight], 'It leads you to its mother.']),
      chance('Take its bell', 0.6,
        [[boon('quick', 'instinct', 'heart')], 'The little bell is warm. Its note keeps your feet light.'],
        [[spores(6)], 'It shakes itself in fright, and you stand in the cloud.']),
      walk,
    ],
  }),
  () => ({
    title: 'Medicine Cabinet',
    story: 'A cupboard from the camp above, carried down with care.',
    options: [
      chance('Search the cabinet', 0.65,
        [[brew()], 'Most bottles are dry. One, at the very back, is not.'],
        [[spores(7)], 'The doors stick, then give. Whatever grew inside has waited a long time to get out.']),
      chance('Read the journal', 0.6,
        [[spores(-10)], '"Vinegar on the skin, smoke in the hair, and they breathe easier." You do as it says.'],
        [[curse()], 'The last pages are all one sentence, over and over. You cannot stop saying it.']),
      walk,
    ],
  }),
  () => ({
    title: 'Bile Pool',
    story: 'A yellow pool bubbles quietly. Something gleams at the bottom.',
    options: [
      chance('Fish it out', 0.6,
        [[glint(95)], 'You are quick. The Obols come up clean, and so do most of your fingers.'],
        [[hp(-0.25)], 'The pool takes skin for skin.']),
      chance('Wash off the dust', 0.55,
        [[spores(-10)], 'It stings like fire, and nothing that was growing on you survives it.'],
        [[spores(-10), hp(-0.2)], 'Nothing that was growing on you survives it. Not all of you does either.']),
      walk,
    ],
  }),
  () => ({
    title: 'Bell on a Stalk',
    story: 'A brass bell, polished bright, hangs from a tall pale stalk.',
    options: [
      chance('Ring it gently', 0.45,
        [[hp(0.3), boon('heart', 'skin')], 'One soft note. The whole cave settles, as for bedtime, and you rest inside it.'],
        [[fight], 'One soft note. Supper, say the things that hear it.']),
      chance('Cut it down', 0.6,
        [[glint(70)], 'Good brass. It clanks once in your pack and is quiet.'],
        [[poison], 'The stalk bleeds a thin sap over your hand, and your hand goes cold.']),
      walk,
    ],
  }),
  () => ({
    title: 'Singing Hollow',
    story: 'A round opening in the rock, and from it the end of a lullaby.',
    options: [
      chance('Listen to the song', 0.55,
        [[hp(0.45)], 'You wake against the rock, rested, not knowing for how long.'],
        [[curse(), spores(4)], 'You wake with moss on your cheek. Part of the song has stayed in your head.']),
      chance('Drop a stone', 0.6,
        [[glint(65)], 'The singing stops. Something spits the stone back, wrapped in coins, as if to buy your silence.'],
        [[fight], 'The singing stops. Then comes the singer.']),
      walk,
    ],
  }),
  () => ({
    title: 'Rat Nest',
    story: 'A nest of rags and hair, and in it things that shine.',
    options: [
      chance('Raid the nest', 0.6,
        [[glint(60), brew()], 'The owners are out. You take a flask and a handful of Obols and leave the buttons.'],
        [[poison], 'The owners are in. One of them hangs from your wrist until you beat it off.']),
      chance('Burn the nest', 0.65,
        [[spores(-7)], 'It burns with a clean, sharp smoke that scours your lungs.'],
        [[fight], 'The smoke wakes something that had the rats for company.']),
      walk,
    ],
  }),
  () => ({
    title: 'Herb Garden',
    story: 'Somebody planted rows here, and somebody still weeds them.',
    options: [
      chance('Pick the blue caps', 0.65,
        [[antidote], 'Bitter enough to make you weep. That is how you know.'],
        [[poison], 'These were the other blue caps.']),
      chance('Smoke the herbs', 0.6,
        [[spores(-12)], 'You hang your head over the smoke until the yellow dust lets go of you.'],
        [[curse()], 'The smoke is thick and dreamy. You come to on your knees, and something is missing.']),
      walk,
    ],
  }),
  () => ({
    title: 'First Grave',
    story: 'One grave only, with care taken over it. The first he could not save.',
    options: [
      chance('Open the coffin', 0.5,
        [[glint(100)], 'No body, only what was dear to them, and a purse to pay the way.'],
        [[fight], 'They were never dead. They have been waiting for someone to open the lid.']),
      chance('Read the names', 0.7,
        [[boon('skin', 'heart', 'edge')], 'You say them aloud, all of them. It has been a long time since anyone did.'],
        [[], 'The names are worn past reading. You stand a while all the same.']),
      walk,
    ],
  }),
];

/** What is met in the abyss: what those who gave up left lying about. */
const ABYSS_EVENTS: (() => RaidEvent)[] = [
  () => ({
    title: "The Last Prisoner",
    story: "A man in irons, still waiting for someone to ask.",
    options: [
      chance("Strike off his irons", 0.6,
        [[boon('heart', 'skin', 'quick')], 'The irons fall. He weeps, shows you how to slip a grip, and walks off into the dark.'],
        [[fight], 'The irons fall. They were not holding him for nothing.']),
      chance("Take his bread", 0.65,
        [[hp(0.3)], 'Dry, old, and the best thing you have eaten in days.'],
        [[curse()], 'You chew what was meant to last forever. It does.']),
      walk,
    ],
  }),
  () => ({
    title: "The Locksmith's Bench",
    story: "Keys half filed, and a vice that still holds one.",
    options: [
      chance("Take a finished key", 0.65,
        [[{ type: 'potion', id: 'key' }], 'It is rusted and heavy, and it turns in anything.'],
        [[hp(-0.2)], 'The hook it hung from snaps shut on your hand.']),
      chance("Open the strongbox", 0.6,
        [[glint(75)], 'Whoever paid the locksmith paid well, and was never given their key.'],
        [[curse()], 'The lid was the last thing keeping something in.']),
      walk,
    ],
  }),
  () => ({
    title: "The Hanging Lantern",
    story: "A light in a cage, beating like a slow heart.",
    options: [
      chance("Let the light out", 0.6,
        [[boon('edge', 'instinct', 'savage')], 'It circles you twice, warm, and settles behind your eyes.'],
        [[curse()], 'It had been locked up for a reason.']),
      chance("Warm your hands", 0.7,
        [[hp(0.3)], 'The warmth goes all the way down to old wounds.'],
        [[hp(-0.2)], 'The light bites. It was hungry, not warm.']),
      walk,
    ],
  }),
  () => ({
    title: "The Tally Wall",
    story: "Days scratched in rows of five, more than one life holds.",
    options: [
      chance("Count the days", 0.6,
        [[boon('quick', 'instinct', 'edge')], 'Halfway through you see the pattern: when the chains move, and when they rest.'],
        [[curse()], 'You lose count, begin again, and part of you never stops.']),
      chance("Scratch out a line", 0.65,
        [[boon('heart', 'skin')], 'One day fewer for someone. You feel lighter for it.'],
        [[hp(-0.25)], 'The wall does not give days back. It takes some of yours.']),
      walk,
    ],
  }),
  () => ({
    title: "The Open Cage",
    story: "A cell with clean straw and the door standing open.",
    options: [
      chance("Lie down a while", 0.6,
        [[hp(0.4)], 'The best sleep since the first floor. You wake, and the door is still open.'],
        [[fight], 'The door swings to. Its owner has come home.']),
      chance("Search the straw", 0.65,
        [[potion()], 'Hidden where guards never look: a flask.'],
        [[hp(-0.2)], 'Something in the straw was waiting for a finger.']),
      walk,
    ],
  }),
  () => ({
    title: "The Warder's Table",
    story: "A laid table, and a chair pushed back a moment ago.",
    options: [
      chance("Drink the wine", 0.65,
        [[hp(0.35)], 'Somebody kept the good bottle for himself. It was very good.'],
        [[curse()], 'It was what they give the new ones, so that they forget the way out.']),
      chance("Pocket the coins", 0.65,
        [[glint(70)], 'Bribes, most likely. None of them bought anyone anything.'],
        [[fight], 'A voice behind you counts them along with you.']),
      walk,
    ],
  }),
  () => ({
    title: "The Forge of Irons",
    story: "Embers, an anvil and a heap of unworn shackles.",
    options: [
      chance("Temper your blade", 0.6,
        [[boon('edge', 'savage')], 'The steel drinks the heat and comes out hungry.'],
        [[hp(-0.25)], 'The coals spit. This fire was made for binding, not for blades.']),
      chance("Rake the embers", 0.65,
        [[glint(80)], 'Melted obols, run together and cooled. Still good.'],
        [[hp(-0.2)], 'Something under the ash is still hot, and it is angry.']),
      walk,
    ],
  }),
  () => ({
    title: "The Counting Scales",
    story: "Two pans, and weights shaped like little men.",
    options: [
      chance("Lay your hand in the pan", 0.55,
        [[glint(100)], 'You are worth more than you thought. The difference is paid out.'],
        [[glint(-40)], 'Found wanting. The difference is collected.']),
      chance("Take a weight", 0.6,
        [[boon('skin', 'heart')], 'Small, and heavy as a whole man. Nothing moves you easily now.'],
        [[curse()], 'It is somebody, and they cling.']),
      walk,
    ],
  }),
  () => ({
    title: "The Fallen Climber",
    story: "A figure in stone, one arm still reaching up.",
    options: [
      chance("Take their hand", 0.6,
        [[boon('quick', 'savage', 'heart')], 'For a breath you both want the same thing: up.'],
        [[curse()], 'The stone fingers close. It takes a while to get yours back, and not all of you comes.']),
      chance("Take the satchel", 0.65,
        [[potion()], 'Packed for a summit they never saw.'],
        [[fight], 'The strap breaks, and something that was using them as a perch wakes.']),
      walk,
    ],
  }),
  () => ({
    title: "The Chain into the Dark",
    story: "A single chain, taut, going down further than light.",
    options: [
      chance("Haul it up", 0.6,
        [[potion(), glint(30)], 'A prisoner\'s bundle, lowered long ago and never drawn up again.'],
        [[fight], 'It climbs the last stretch by itself.']),
      chance("Climb down a way", 0.6,
        [[boon('instinct', 'quick')], 'Down there it is silent enough to hear yourself. You come back surer.'],
        [[hp(-0.3)], 'The chain jerks. You learn how far down it goes.']),
      walk,
    ],
  }),
  () => ({
    title: "The Crack in the World",
    story: "Violet light, and a smell of rain.",
    options: [
      chance("Reach through", 0.6,
        [[{ type: 'potion', id: pick(POTION_IDS.filter((id) => id !== 'antidote')) }], 'Your hand comes back holding something from the other side.'],
        [[hp(-0.3)], 'Something on the other side reaches too.']),
      chance("Listen at it", 0.65,
        [[boon('heart', 'instinct', 'edge')], 'Birdsong. You had forgotten what it was for.'],
        [[curse()], 'Somebody over there is calling your name, and will not stop.']),
      walk,
    ],
  }),
  () => ({
    title: "The Singing Keys",
    story: "A ring of keys as wide as a wheel, chiming on its own.",
    options: [
      chance("Take the silver key", 0.6,
        [[{ type: 'potion', id: 'key' }], 'It comes away without a sound.'],
        [[fight], 'The others scream, and their keeper comes.']),
      chance("Ring them", 0.65,
        [[hp(0.3)], 'The tune is the one somebody sang you as a child.'],
        [[curse()], 'Every lock you ever closed answers.']),
      walk,
    ],
  }),
];

/** An event not yet met in this run; its title is told apart from those in `seen`. */
export function rollRaidEvent(seen: readonly string[] = [], festering = false, chains = false): RaidEvent {
  const events = (chains ? ABYSS_EVENTS : festering ? DEEP_EVENTS : EVENTS).map((make) => make());
  const fresh = events.filter((event) => !seen.includes(event.title));
  return pick(fresh.length ? fresh : events);
}
