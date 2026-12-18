// Local-only persistence (Hammer and Pixel Studios — zero central server data)
const KEY = "mmp3d_save_v1";

const DEFAULT_STATE = {
  characterId: "penguin",
  trailId: "classic",
  putterId: "standard",
  muted: false,
  bestHoles: {},      // { [holeId]: bestStrokes }
  bestRound: null,    // lowest 12-hole total
  bestVsPar: null,
  stars: 0,           // earned by Par (1★), Birdie (2★), Eagle/HIO (3★)
  roundsCompleted: 0,
};

export const TRAILS = [
  { id: "classic", name: "Moonlight Mist", color: null, cost: 0, desc: "Character signature tint" },
  { id: "gold", name: "Blackcard Gold", color: 0xf4c542, cost: 3, desc: "Rich golden shimmer" },
  { id: "emerald", name: "Kingsway Emerald", color: 0x34d399, cost: 6, desc: "Lush twilight glow" },
  { id: "crimson", name: "Red Door Velvet", color: 0xef4444, cost: 10, desc: "Vampire crimson streak" },
  { id: "frost", name: "Narnia Frost", color: 0x67e8f9, cost: 14, desc: "Icy lamppost sparkle" },
];

export const PUTTERS = [
  { id: "standard", name: "Signature Club", cost: 0, desc: "Character default putter" },
  { id: "gold", name: "Blackcard Brass", cost: 4, desc: "Polished 24k brass head" },
  { id: "obsidian", name: "Midnight Mallet", cost: 8, desc: "Sleek obsidian & gold" },
  { id: "royal", name: "Kingsway Scepter", cost: 12, desc: "Emerald & gold estate club" },
];

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_STATE, bestHoles: {} };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_STATE,
      ...parsed,
      bestHoles: { ...(parsed.bestHoles || {}) },
    };
  } catch {
    return { ...DEFAULT_STATE, bestHoles: {} };
  }
}

export function writeSave(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function computeStarsForScore(strokes, par) {
  if (strokes === 1 || strokes <= par - 2) return 3;
  if (strokes === par - 1) return 2;
  if (strokes === par) return 1;
  return 0;
}

export function recalcTotalStars(bestHoles, holes) {
  let total = 0;
  for (const h of holes) {
    const best = bestHoles[h.id];
    if (typeof best === "number") {
      total += computeStarsForScore(best, h.par);
    }
  }
  return total;
}
