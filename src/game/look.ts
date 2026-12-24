/** How the hero looks, apart from the gear. Each value is an index into the options below. */
export interface Look {
  skin: number;
  face: number;
  hair: number;
  hairColor: number;
}

export const SKINS = ['#f2c9a4', '#ffdfc4', '#d9a577', '#b07a4f', '#7c5134', '#553524'];
export const FACES = ['Friendly', 'Serious', 'Cheerful', 'Fierce', 'Scarred', 'Freckled'];
export const HAIRSTYLES = ['Tousled', 'Spiky', 'Long', 'Ponytail', 'Bob', 'Cropped'];
export const HAIR_COLORS = ['#a8502c', '#2a2430', '#6b4326', '#e0b458', '#d9dde8', '#c23b4a', '#3f6fd1', '#3f9e74', '#e377b8'];

export const LOOK_SIZES: Record<keyof Look, number> = {
  skin: SKINS.length,
  face: FACES.length,
  hair: HAIRSTYLES.length,
  hairColor: HAIR_COLORS.length,
};

export const defaultLook = (): Look => ({ skin: 0, face: 0, hair: 0, hairColor: 0 });

/** Takes whatever a save holds; anything unknown falls back to the first option. */
export function cleanLook(stored: unknown): Look {
  const look = defaultLook();
  const data = (stored ?? {}) as Record<string, unknown>;
  for (const key of Object.keys(LOOK_SIZES) as (keyof Look)[]) {
    const value = data[key];
    if (Number.isInteger(value) && (value as number) >= 0 && (value as number) < LOOK_SIZES[key]) look[key] = value as number;
  }
  return look;
}
