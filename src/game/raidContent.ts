/** What the raids are made of: their places, potions and events. Everything here is plain data, so a run can be saved. */
import { CURSES, curseDef } from './dungeonEvents';
import { buffDef } from './dungeonBuffs';

/** How a gatekeeper's blows are answered: one press, two presses, or holding and letting go. */
export type Answer = 'timed' | 'double' | 'hold';

export interface RaidDef {
  name: string;
  /** The tower floor its enemies are measured by. */
  floor: number;
  gatekeeper: string;
  answer: Answer;
  /** The gatekeeper's three blows, one more for every phase. */
  blows: [string, string, string];
  /**
   * For each blow the moments to press, in seconds after it is announced. Without, there is one moment, RAID.windUp,
   * answered as `answer` says.
   */
  rhythms?: [number[], number[], number[]];
  monsters: [string, string, string, string];
  /** The one special attack of each monster, in their order; how each is answered is MONSTER_BEATS. */
  specials: [string, string, string, string];
}

/**
 * The moments to press for a monster's special attack, one rhythm per place among the four: a single press, a quick
 * double one, two apart, and a single late one. Simple on purpose, to learn the gatekeeper's lesson on.
 */
export const MONSTER_BEATS: [number[], number[], number[], number[]] = [[1.4], [1.4, 1.62], [1.3, 2], [1.7]];

export const RAIDS: RaidDef[] = [
  { name: 'Ashen Ossuary', floor: 104, gatekeeper: 'The Bellwarden', answer: 'timed', blows: ['Third Toll', 'Grave Quake', 'Death Knell'],
    // Three even strokes; two double knocks; one stroke, a long breath and then three at once.
    rhythms: [[1.4, 1.95, 2.5], [1.2, 1.45, 2.1, 2.35], [1.3, 2.3, 2.55, 2.8]], monsters: ['Bone Reaver', 'Cinder Wraith', 'Ossuary Hound', 'Pale Executioner'], specials: ['Cleaving Arc', 'Ember Kiss', 'Twin Fangs', "Headsman's Drop"] },
  { name: 'The Festering Deep', floor: 126, gatekeeper: 'The Plague Shepherd', answer: 'double', blows: ['Swarm', 'Bile Flood', 'Black Harvest'], monsters: ['Spore Brute', 'Maw Crawler', 'Rot Priest', 'Hive Mother'], specials: ['Spore Slam', 'Double Bite', 'Twin Hex', 'Brood Burst'] },
  { name: 'The Chained Abyss', floor: 150, gatekeeper: 'The Jailer', answer: 'hold', blows: ['Shackle', 'Falling Chains', 'Final Sentence'], monsters: ['Chain Ghoul', 'Void Warder', 'Rift Stalker', 'Iron Penitent'], specials: ['Chain Lash', 'Void Pulse', 'Rift Pounce', 'Iron Sentence'] },
];

export type PotionId = 'heal' | 'regen' | 'strength' | 'dodge' | 'guard';

export const POTIONS: Record<PotionId, { name: string; text: string; seconds: number; price: number }> = {
  heal: { name: 'Healing Potion', text: 'Heals 40% of max HP at once', seconds: 0, price: 50 },
  regen: { name: 'Regeneration Potion', text: 'Heals 5% of max HP per second for 10s', seconds: 10, price: 50 },
  strength: { name: 'Strength Potion', text: '+60% attack for 12s', seconds: 12, price: 55 },
  dodge: { name: 'Dodge Potion', text: '+40% chance to evade attacks for 12s', seconds: 12, price: 45 },
  guard: { name: 'Warding Potion', text: 'Take half damage for 10s, heavy blows too', seconds: 10, price: 60 },
};
export const POTION_IDS = Object.keys(POTIONS) as PotionId[];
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
const potion = (): RaidEffect => ({ type: 'potion', id: pick(POTION_IDS) });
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

/** An event not yet met in this run; its title is told apart from those in `seen`. */
export function rollRaidEvent(seen: readonly string[] = []): RaidEvent {
  const events = EVENTS.map((make) => make());
  const fresh = events.filter((event) => !seen.includes(event.title));
  return pick(fresh.length ? fresh : events);
}
