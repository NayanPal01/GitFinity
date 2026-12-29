export const styles = ["Tousled", "Bob", "Curls", "Ponytail"];
export const palettes = {
  skin: { Porcelain: "#ffe1c4", Peach: "#f7bc90", Honey: "#df9867", Bronze: "#bd7652", Umber: "#95543d", Espresso: "#673829" },
  hair: { Midnight: "#343148", Mocha: "#704133", Copper: "#b34f34", Gold: "#f2b755", Silver: "#c9ccdf", Lavender: "#9472e0" },
  hoodie: { Violet: "#9165fb", Ocean: "#488bff", Mint: "#38d6ae", Coral: "#fb6575", Mango: "#ffb535", Cloud: "#d6d9ef" },
};
export const initial = { style: 0, skin: 1, hair: 0, hoodie: 0 };
export type Avatar = typeof initial;
export const storageKey = "gitfinity.avatar.v1";

export function decodeAvatar(value: string | null): Avatar | null {
  if (!value) return null;
  try {
    const raw = JSON.parse(value);
    const result = { ...initial };
    for (const key of Object.keys(initial) as (keyof Avatar)[]) {
      const limit = key === "style" ? styles.length : Object.keys(palettes[key]).length;
      if (!Number.isInteger(raw[key]) || raw[key] < 0 || raw[key] >= limit) return null;
      result[key] = raw[key];
    }
    return result;
  } catch {
    return null;
  }
}

export function shuffle(): Avatar {
  const pick = (n: number) => Math.floor(Math.random() * n);
  return {
    style: pick(styles.length),
    skin: pick(Object.keys(palettes.skin).length),
    hair: pick(Object.keys(palettes.hair).length),
    hoodie: pick(Object.keys(palettes.hoodie).length),
  };
}
