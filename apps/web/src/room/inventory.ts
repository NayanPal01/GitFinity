// Only these three starter decorations can be changed locally. Ownership and
// future rewards never come from browser storage.
export const starter = { lamp: true, garland: true, sign: true };
export type Layout = typeof starter;
export type Decoration = keyof Layout;

export function sameLayout(a: Layout, b: Layout) {
  return a.lamp === b.lamp && a.garland === b.garland && a.sign === b.sign;
}

const storageKey = (handle: string) => "gitfinity.room.v1." + handle;

export function readLayout(handle: string): Layout {
  try {
    const raw = localStorage.getItem(storageKey(handle));
    if (!raw || raw.length > 150) return starter;
    const data = JSON.parse(raw);
    if (typeof data?.lamp === "boolean" && typeof data.garland === "boolean" && typeof data.sign === "boolean") {
      return { lamp: data.lamp, garland: data.garland, sign: data.sign };
    }
  } catch {
    // The editor can still preview a layout when storage is unavailable.
  }
  return starter;
}

export function writeLayout(handle: string, layout: Layout) {
  if (sameLayout(layout, starter)) localStorage.removeItem(storageKey(handle));
  else localStorage.setItem(storageKey(handle), JSON.stringify(layout));
}
