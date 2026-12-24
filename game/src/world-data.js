// world-data.js — the Nine Isles: islands, landmarks, roads, quests and seeded scenery.
export const WORLD = { w: 5200, h: 3400, name: "Lentera Archipelago" };

// Elliptical islands; `wobble` roughens each coast so no shore is a perfect oval.
export const ISLANDS = [
  { x: 1450, y: 1750, rx: 1280, ry: 1080, seed: 1.7, tint: "#7fae56" },   // home isle
  { x: 3950, y: 1500, rx: 1180, ry: 980, seed: 4.1, tint: "#86b45c" },    // east isle
  { x: 950, y: 560, rx: 760, ry: 430, seed: 2.9, tint: "#74a653" },       // lighthouse isle
  { x: 2750, y: 2920, rx: 980, ry: 430, seed: 5.6, tint: "#8cb264" },     // south reed isle
  { x: 4450, y: 520, rx: 620, ry: 380, seed: 0.8, tint: "#7cab58" },      // observatory isle
  { x: 2650, y: 760, rx: 560, ry: 420, seed: 3.3, tint: "#82b05a" },      // shrine isle
];

export function islandReach(isle, x, y) {
  const dx = (x - isle.x) / isle.rx, dy = (y - isle.y) / isle.ry;
  const ang = Math.atan2(dy, dx);
  const wobble = 1 + 0.07 * Math.sin(ang * 5 + isle.seed) + 0.045 * Math.sin(ang * 9 + isle.seed * 2);
  return Math.hypot(dx, dy) / wobble;
}
export function landDepth(x, y) { // <1 land, ~1 shoreline, >1 open water
  let best = 99;
  for (const isle of ISLANDS) best = Math.min(best, islandReach(isle, x, y));
  return best;
}
export const isLand = (x, y) => landDepth(x, y) < 0.99;
export const isShallow = (x, y) => landDepth(x, y) < 1.06;

// Nine named landmarks the courier route threads together.
export const LANDMARKS = [
  { id: "harbor", name: "Saltwind Harbor", kind: "harbor", x: 980, y: 2380, hue: "#2e6f8e" },
  { id: "market", name: "Brine Market", kind: "market", x: 1680, y: 1780, hue: "#c2543a" },
  { id: "lighthouse", name: "Emberlight Lighthouse", kind: "lighthouse", x: 760, y: 620, hue: "#e8e3d5" },
  { id: "shrine", name: "Willow Shrine", kind: "shrine", x: 2650, y: 780, hue: "#7a4a8c" },
  { id: "mill", name: "Copper Mill", kind: "mill", x: 2080, y: 2560, hue: "#b06a2c" },
  { id: "village", name: "Reed Village", kind: "village", x: 3050, y: 1900, hue: "#4d7c4f" },
  { id: "observatory", name: "Star Observatory", kind: "observatory", x: 4450, y: 560, hue: "#3c4a7a" },
  { id: "chapel", name: "Mist Chapel", kind: "chapel", x: 4620, y: 1780, hue: "#6b7f8c" },
  { id: "bell", name: "Sunken Bell Tower", kind: "bell", x: 3400, y: 2860, hue: "#5d6e5a" },
];
export const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);

// Road network: polylines between landmarks. Where a road crosses water it becomes a plank bridge.
export const ROADS = [
  [[980, 2380], [1300, 2150], [1680, 1780]],
  [[1680, 1780], [1500, 1250], [1100, 880], [760, 620]],
  [[1680, 1780], [2150, 1500], [2450, 1100], [2650, 780]],
  [[1680, 1780], [1900, 2200], [2080, 2560]],
  [[2080, 2560], [2600, 2780], [3400, 2860]],
  [[1680, 1780], [2350, 1850], [3050, 1900]],
  [[3050, 1900], [3700, 1650], [4620, 1780]],
  [[3050, 1900], [3550, 1250], [4050, 850], [4450, 560]],
  [[4620, 1780], [4300, 2400], [3800, 2750], [3400, 2860]],
  [[2650, 780], [3500, 620], [4450, 560]],
];

// The courier's task chain: pick a parcel up, carry it across the isles, get paid in coin.
export const QUESTS = [
  { from: "market", to: "shrine", item: "a crate of moon-peaches", pay: 40 },
  { from: "shrine", to: "lighthouse", item: "lamp oil in a brass can", pay: 55 },
  { from: "lighthouse", to: "harbor", item: "the keeper's tide charts", pay: 50 },
  { from: "harbor", to: "mill", item: "sacks of salt for the miller", pay: 45 },
  { from: "mill", to: "village", item: "fresh-milled barley flour", pay: 60 },
  { from: "village", to: "observatory", item: "a polished star-lens", pay: 90 },
  { from: "observatory", to: "chapel", item: "sealed comet sketches", pay: 85 },
  { from: "chapel", to: "bell", item: "a rope to raise the sunken bell", pay: 120 },
];

// Small deterministic RNG so every visit (and every screenshot) sees the same world.
export function seededRng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function scatter(count, seed, accept) {
  const rnd = seededRng(seed), out = [];
  let guard = count * 60;
  while (out.length < count && guard-- > 0) {
    const x = 80 + rnd() * (WORLD.w - 160), y = 80 + rnd() * (WORLD.h - 160);
    if (accept(x, y, rnd)) out.push({ x, y, r: rnd(), s: 0.7 + rnd() * 0.7 });
  }
  return out;
}
const clearOfLandmarks = (x, y, d) => LANDMARKS.every((l) => Math.hypot(l.x - x, l.y - y) > d);
function nearRoad(x, y, d) {
  for (const road of ROADS) for (let i = 0; i + 1 < road.length; i++) {
    const [ax, ay] = road[i], [bx, by] = road[i + 1];
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
    if (Math.hypot(x - (ax + t * (bx - ax)), y - (ay + t * (by - ay))) < d) return true;
  }
  return false;
}

// Forests, rocks, flower meadows, wave crests and the collectible lantern shards.
export const TREES = scatter(520, 1234, (x, y) => landDepth(x, y) < 0.9 && clearOfLandmarks(x, y, 190) && !nearRoad(x, y, 70));
export const ROCKS = scatter(130, 5678, (x, y) => landDepth(x, y) < 1.02 && clearOfLandmarks(x, y, 130));
export const FLOWERS = scatter(340, 9012, (x, y) => landDepth(x, y) < 0.92 && !nearRoad(x, y, 46));
export const WAVES = scatter(420, 3456, (x, y) => landDepth(x, y) > 1.05);
export const MOUNTAINS = [
  { x: 1250, y: 1150, r: 210 }, { x: 3900, y: 1150, r: 240 }, { x: 4200, y: 2250, r: 200 },
  { x: 2300, y: 2900, r: 170 }, { x: 700, y: 1600, r: 180 },
];
export const SHARDS = scatter(24, 777, (x, y) => landDepth(x, y) < 0.95 && clearOfLandmarks(x, y, 150))
  .map((p, i) => ({ ...p, id: i, taken: false }));
export const NPC_HOMES = ["market", "harbor", "village", "mill", "chapel", "market", "village", "harbor"];
