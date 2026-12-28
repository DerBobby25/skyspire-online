import { memo } from './memo';
import Decimal from 'break_infinity.js';
import { BALANCE } from './balance';

export type GearId = 'blade' | 'coat' | 'shield' | 'boots' | 'ring' | 'gloves' | 'charm' | 'cloak' | 'journal';

export interface GearDef {
  id: GearId;
  slot: string;
  effect: string;
  baseCost: number;
  growth: number;
  /** Highest floor needed before this slot appears. */
  unlockFloor: number;
  max: number;
  /** Cosmetic name, advancing with every milestone. */
  names: string[];
}

export const MILESTONE = 25;

export const GEAR: GearDef[] = [
  { id: 'blade', slot: 'Weapon', effect: '×1.08 attack', baseCost: 15, growth: 1.145, unlockFloor: 1, max: Infinity,
    names: ['Practice Sword', 'Iron Edge', 'Tempered Saber', 'Moonsteel Blade', 'Starforged Brand'] },
  { id: 'coat', slot: 'Armor', effect: '×1.085 max HP', baseCost: 12, growth: 1.145, unlockFloor: 1, max: Infinity,
    names: ['Linen Shirt', 'Leather Coat', 'Ranger Mantle', 'Drakehide Coat', 'Aegis Shroud'] },
  { id: 'shield', slot: 'Shield', effect: 'more block', baseCost: 40, growth: 1.25, unlockFloor: 6, max: Infinity,
    names: ['Plank Buckler', 'Iron Buckler', 'Kite Shield', 'Bastion Wall', 'Worldguard'] },
  { id: 'boots', slot: 'Boots', effect: '+1% attack speed', baseCost: 60, growth: 1.22, unlockFloor: 4, max: 100,
    names: ['Worn Boots', 'Trail Boots', 'Windstep Greaves', 'Skystriders', 'Timeless Treads'] },
  { id: 'ring', slot: 'Ring', effect: '+3% critical damage', baseCost: 100, growth: 1.2, unlockFloor: 8, max: Infinity,
    names: ['Copper Band', 'Hunter Ring', 'Ruby Signet', 'Eclipse Loop', 'Paradox Ring'] },
  { id: 'gloves', slot: 'Gloves', effect: '+0.5 accuracy', baseCost: 60, growth: 1.25, unlockFloor: 10, max: Infinity,
    names: ['Cloth Wraps', 'Leather Grips', 'Marksman Gloves', 'Truesight Gauntlets', 'Hands of Fate'] },
  { id: 'charm', slot: 'Charm', effect: '+4% coins', baseCost: 120, growth: 1.25, unlockFloor: 12, max: Infinity,
    names: ['Lucky Button', 'Silver Charm', 'Merchant Seal', 'Golden Idol', 'Fortune Core'] },
  { id: 'cloak', slot: 'Cloak', effect: '+0.4 evasion', baseCost: 150, growth: 1.25, unlockFloor: 15, max: Infinity,
    names: ['Ragged Cloak', 'Shadow Cape', 'Mirage Mantle', 'Phantom Veil', 'Nightfall'] },
  { id: 'journal', slot: 'Journal', effect: '+2% XP', baseCost: 200, growth: 1.3, unlockFloor: 18, max: Infinity,
    names: ['Scrap Notes', 'Field Journal', 'Sage Codex', 'Astral Archive', 'Living Memory'] },
];

export const gearDef = (id: GearId): GearDef => GEAR.find((g) => g.id === id)!;

export function gearName(id: GearId, level: number): string {
  const { names } = gearDef(id);
  return names[Math.min(names.length - 1, Math.floor(level / MILESTONE))]!;
}

const exponential = (base: number, level: number): Decimal =>
  Decimal.pow(base, level).times(Decimal.pow(BALANCE.milestoneFactor, Math.floor(level / MILESTONE)));

/** Blade and coat: exponential, doubled at every milestone. The coat grows a little faster. */
export const powerMultiplier: (level: number) => Decimal = memo(
  () => BALANCE.bladeGrowth * 1e6 + BALANCE.milestoneFactor,
  (level) => exponential(BALANCE.bladeGrowth, level),
);
export const hpMultiplier: (level: number) => Decimal = memo(
  () => BALANCE.coatGrowth * 1e6 + BALANCE.milestoneFactor,
  (level) => exponential(BALANCE.coatGrowth, level),
);

/** Flat block granted by a shield of this level. */
export const shieldBlock: (level: number) => Decimal = memo(
  () => BALANCE.shieldGrowth,
  (level) => Decimal.pow(BALANCE.shieldGrowth, level).minus(1).times(3),
);

export const noGear = (): Record<GearId, number> => ({
  blade: 0, coat: 0, shield: 0, boots: 0, ring: 0, gloves: 0, charm: 0, cloak: 0, journal: 0,
});
