// render-world.js — paints the sea, isles, roads, bridges, forests and landmark buildings.
import { ISLANDS, LANDMARKS, ROADS, TREES, ROCKS, FLOWERS, WAVES, MOUNTAINS, SHARDS, isLand } from "./world-data.js";

const TAU = Math.PI * 2;
export function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function islandPath(g, isle, scale) {
  g.beginPath();
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * TAU;
    const wobble = 1 + 0.07 * Math.sin(a * 5 + isle.seed) + 0.045 * Math.sin(a * 9 + isle.seed * 2);
    const x = isle.x + Math.cos(a) * isle.rx * wobble * scale;
    const y = isle.y + Math.sin(a) * isle.ry * wobble * scale;
    i === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
  }
  g.closePath();
}

export function drawSea(g, view, t) {
  const grad = g.createLinearGradient(view.x, view.y, view.x, view.y + view.h);
  grad.addColorStop(0, "#5fa8bf"); grad.addColorStop(0.55, "#3f8aa8"); grad.addColorStop(1, "#2c6d8f");
  g.fillStyle = grad; g.fillRect(view.x - 4, view.y - 4, view.w + 8, view.h + 8);
  g.strokeStyle = "rgba(255,255,255,.34)"; g.lineWidth = 3; g.lineCap = "round";
  for (const w of WAVES) {
    if (w.x < view.x - 60 || w.x > view.x + view.w + 60 || w.y < view.y - 40 || w.y > view.y + view.h + 40) continue;
    const bob = Math.sin(t * 1.4 + w.r * 20) * 4, len = 26 + w.r * 30;
    g.beginPath(); g.arc(w.x, w.y + bob, len, Math.PI * 1.12, Math.PI * 1.88); g.stroke();
  }
}

export function drawIslands(g) {
  for (const isle of ISLANDS) {
    islandPath(g, isle, 1.045); g.fillStyle = "rgba(255,255,255,.35)"; g.fill();       // foam rim
    islandPath(g, isle, 1.0); g.fillStyle = "#e8d29a"; g.fill();                        // sand
    islandPath(g, isle, 0.955); g.fillStyle = isle.tint; g.fill();                      // grass
    islandPath(g, isle, 0.8); g.fillStyle = "rgba(255,255,230,.10)"; g.fill();          // meadow light
    islandPath(g, isle, 0.62); g.fillStyle = "rgba(46,94,52,.14)"; g.fill();            // deep green heart
  }
}

export function drawMountains(g) {
  for (const m of MOUNTAINS) {
    for (const [ox, oy, s, c] of [[-0.45, 0.15, 0.72, "#7d8a7c"], [0.42, 0.2, 0.8, "#6f7f70"], [0, -0.12, 1, "#8b9887"]]) {
      const x = m.x + ox * m.r, y = m.y + oy * m.r, r = m.r * s;
      g.beginPath(); g.moveTo(x - r, y + r * 0.62); g.lineTo(x, y - r * 0.95); g.lineTo(x + r, y + r * 0.62); g.closePath();
      g.fillStyle = c; g.fill();
      g.beginPath(); g.moveTo(x - r * 0.3, y - r * 0.52); g.lineTo(x, y - r * 0.95); g.lineTo(x + r * 0.3, y - r * 0.52);
      g.lineTo(x + r * 0.1, y - r * 0.4); g.lineTo(x, y - r * 0.55); g.lineTo(x - r * 0.12, y - r * 0.4); g.closePath();
      g.fillStyle = "#f4f1e4"; g.fill();
    }
  }
}

function roadSegment(g, ax, ay, bx, by) {
  const steps = Math.max(2, Math.floor(Math.hypot(bx - ax, by - ay) / 46));
  for (let i = 0; i < steps; i++) {
    const x0 = ax + (bx - ax) * (i / steps), y0 = ay + (by - ay) * (i / steps);
    const x1 = ax + (bx - ax) * ((i + 1) / steps), y1 = ay + (by - ay) * ((i + 1) / steps);
    const bridge = !isLand((x0 + x1) / 2, (y0 + y1) / 2);
    g.lineCap = "round";
    g.strokeStyle = bridge ? "#6e4f30" : "#cbb27e"; g.lineWidth = bridge ? 34 : 40;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = bridge ? "#9a7448" : "#e2cd9c"; g.lineWidth = bridge ? 26 : 30;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    if (bridge) { // plank stripes across the bridge deck
      g.strokeStyle = "rgba(70,45,22,.55)"; g.lineWidth = 4;
      const px = -(y1 - y0), py = x1 - x0, pl = Math.hypot(px, py) || 1;
      g.beginPath();
      g.moveTo(x0 - (px / pl) * 14, y0 - (py / pl) * 14); g.lineTo(x0 + (px / pl) * 14, y0 + (py / pl) * 14); g.stroke();
    }
  }
}
export function drawRoads(g) {
  for (const road of ROADS) for (let i = 0; i + 1 < road.length; i++) roadSegment(g, ...road[i], ...road[i + 1]);
  // lantern posts along the roads — the courier's way is lit
  g.fillStyle = "#4a3826";
  for (const road of ROADS) for (let i = 0; i + 1 < road.length; i++) {
    const [ax, ay] = road[i], [bx, by] = road[i + 1], len = Math.hypot(bx - ax, by - ay);
    for (let d = 130; d < len; d += 260) {
      const x = ax + (bx - ax) * (d / len), y = ay + (by - ay) * (d / len);
      g.fillRect(x - 3, y - 34, 6, 34);
      g.beginPath(); g.arc(x, y - 42, 9, 0, TAU); g.fillStyle = "#ffd977"; g.fill(); g.fillStyle = "#4a3826";
    }
  }
}

export function drawScenery(g, view, t) {
  for (const f of FLOWERS) {
    if (f.x < view.x || f.x > view.x + view.w || f.y < view.y || f.y > view.y + view.h) continue;
    g.fillStyle = ["#f2c14e", "#e87a9a", "#ffffff", "#b48ce0"][Math.floor(f.r * 4)];
    g.beginPath(); g.arc(f.x, f.y, 4.5, 0, TAU); g.fill();
  }
  for (const r of ROCKS) {
    if (r.x < view.x - 40 || r.x > view.x + view.w + 40 || r.y < view.y - 40 || r.y > view.y + view.h + 40) continue;
    g.fillStyle = "#8d948c"; g.beginPath(); g.ellipse(r.x, r.y, 17 * r.s, 12 * r.s, r.r, 0, TAU); g.fill();
    g.fillStyle = "#a8aea2"; g.beginPath(); g.ellipse(r.x - 5 * r.s, r.y - 5 * r.s, 10 * r.s, 7 * r.s, r.r, 0, TAU); g.fill();
  }
  const trees = TREES.filter((tr) => tr.x > view.x - 70 && tr.x < view.x + view.w + 70 && tr.y > view.y - 90 && tr.y < view.y + view.h + 70);
  trees.sort((a, b) => a.y - b.y);
  for (const tr of trees) {
    const sway = Math.sin(t * 0.9 + tr.r * 30) * 2;
    g.fillStyle = "rgba(30,60,35,.25)"; g.beginPath(); g.ellipse(tr.x + 8, tr.y + 6, 24 * tr.s, 9 * tr.s, 0, 0, TAU); g.fill();
    g.fillStyle = "#6b4a2e"; g.fillRect(tr.x - 4, tr.y - 16 * tr.s, 8, 18 * tr.s);
    if (tr.r < 0.45) { // pine: stacked triangles
      for (let i = 0; i < 3; i++) {
        const w = (34 - i * 8) * tr.s, y = tr.y - (18 + i * 20) * tr.s;
        g.fillStyle = ["#2f6b45", "#357a4e", "#3f8a58"][i];
        g.beginPath(); g.moveTo(tr.x - w / 2 + sway * i * 0.4, y); g.lineTo(tr.x + sway * i * 0.4, y - 30 * tr.s); g.lineTo(tr.x + w / 2 + sway * i * 0.4, y); g.closePath(); g.fill();
      }
    } else { // round canopy with a lit top
      g.fillStyle = "#3d7d4a"; g.beginPath(); g.arc(tr.x + sway, tr.y - 34 * tr.s, 26 * tr.s, 0, TAU); g.fill();
      g.fillStyle = "#4c9459"; g.beginPath(); g.arc(tr.x - 8 * tr.s + sway, tr.y - 44 * tr.s, 18 * tr.s, 0, TAU); g.fill();
      g.fillStyle = "#63ad6d"; g.beginPath(); g.arc(tr.x - 12 * tr.s + sway, tr.y - 50 * tr.s, 11 * tr.s, 0, TAU); g.fill();
    }
  }
  for (const s of SHARDS) { // glowing collectible lantern shards
    if (s.taken || s.x < view.x || s.x > view.x + view.w || s.y < view.y || s.y > view.y + view.h) continue;
    const bob = Math.sin(t * 2.2 + s.id) * 5;
    const glow = g.createRadialGradient(s.x, s.y + bob, 2, s.x, s.y + bob, 34);
    glow.addColorStop(0, "rgba(255,214,110,.85)"); glow.addColorStop(1, "rgba(255,214,110,0)");
    g.fillStyle = glow; g.beginPath(); g.arc(s.x, s.y + bob, 34, 0, TAU); g.fill();
    g.save(); g.translate(s.x, s.y + bob); g.rotate(t * 1.6 + s.id);
    g.fillStyle = "#ffcf5e"; g.fillRect(-7, -7, 14, 14);
    g.fillStyle = "#fff3c4"; g.fillRect(-3.5, -3.5, 7, 7); g.restore();
  }
}

// --- landmark buildings, one unmistakable silhouette each ---
function house(g, x, y, w, h, wall, roof) {
  g.fillStyle = "rgba(40,50,40,.22)"; g.beginPath(); g.ellipse(x, y + 4, w * 0.62, 12, 0, 0, TAU); g.fill();
  g.fillStyle = wall; g.fillRect(x - w / 2, y - h, w, h);
  g.fillStyle = roof; g.beginPath();
  g.moveTo(x - w / 2 - 10, y - h); g.lineTo(x, y - h - w * 0.42); g.lineTo(x + w / 2 + 10, y - h); g.closePath(); g.fill();
  g.fillStyle = "#5a4030"; g.fillRect(x - 9, y - 30, 18, 30);
  g.fillStyle = "#ffe9a8"; g.fillRect(x - w / 2 + 12, y - h + 16, 15, 15); g.fillRect(x + w / 2 - 27, y - h + 16, 15, 15);
}
const BUILDERS = {
  lighthouse(g, l, t) {
    house(g, l.x + 95, l.y + 40, 84, 58, "#f0e6d2", "#b5503c");
    for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? "#c84b38" : "#f4efe2"; g.fillRect(l.x - 30 + i * 2.4, l.y - 52 - i * 44, 60 - i * 4.8, 44); }
    g.fillStyle = "#33414e"; g.fillRect(l.x - 26, l.y - 292, 52, 26);
    g.fillStyle = "#ffd977"; g.beginPath(); g.arc(l.x, l.y - 279, 15, 0, TAU); g.fill();
    g.fillStyle = "#8c3a2c"; g.beginPath(); g.moveTo(l.x - 34, l.y - 292); g.lineTo(l.x, l.y - 332); g.lineTo(l.x + 34, l.y - 292); g.closePath(); g.fill();
    const beam = t * 0.45; // sweeping light beam
    const grad = g.createLinearGradient(l.x, l.y - 279, l.x + Math.cos(beam) * 520, l.y - 279 + Math.sin(beam) * 520);
    grad.addColorStop(0, "rgba(255,230,150,.5)"); grad.addColorStop(1, "rgba(255,230,150,0)");
    g.fillStyle = grad; g.beginPath(); g.moveTo(l.x, l.y - 279);
    g.lineTo(l.x + Math.cos(beam - 0.13) * 520, l.y - 279 + Math.sin(beam - 0.13) * 520);
    g.lineTo(l.x + Math.cos(beam + 0.13) * 520, l.y - 279 + Math.sin(beam + 0.13) * 520); g.closePath(); g.fill();
  },
  market(g, l) {
    house(g, l.x - 150, l.y - 60, 110, 78, "#f3e2c2", "#a34a34");
    house(g, l.x + 160, l.y - 70, 100, 70, "#eed9b8", "#7a5a8c");
    house(g, l.x + 40, l.y - 150, 96, 66, "#f6ead0", "#4d7c6f");
    const stalls = [[-95, 55, "#c2543a"], [15, 75, "#2e7d8c"], [125, 50, "#d99a35"], [-40, -5, "#7a4a8c"], [80, -15, "#4d8c4f"]];
    for (const [ox, oy, c] of stalls) {
      g.fillStyle = "#7a5a38"; g.fillRect(l.x + ox - 42, l.y + oy - 26, 84, 30);
      g.fillStyle = "#e8c98a"; g.fillRect(l.x + ox - 42, l.y + oy - 26, 84, 9);
      for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? "#f6ead0" : c; g.beginPath();
        g.moveTo(l.x + ox - 50 + i * 17, l.y + oy - 34); g.lineTo(l.x + ox - 42 + i * 17, l.y + oy - 66); g.lineTo(l.x + ox - 33 + i * 17, l.y + oy - 34); g.closePath(); g.fill(); }
      g.fillStyle = "#e8734a"; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(l.x + ox - 28 + i * 18, l.y + oy - 14, 7, 0, TAU); g.fill(); }
    }
    g.strokeStyle = "rgba(90,60,40,.7)"; g.lineWidth = 3; // bunting between poles
    g.beginPath(); g.moveTo(l.x - 150, l.y - 130); g.quadraticCurveTo(l.x, l.y - 70, l.x + 160, l.y - 140); g.stroke();
    for (let i = 1; i < 10; i++) { const tt = i / 10, x = (1 - tt) ** 2 * (l.x - 150) + 2 * (1 - tt) * tt * l.x + tt ** 2 * (l.x + 160);
      const y = (1 - tt) ** 2 * (l.y - 130) + 2 * (1 - tt) * tt * (l.y - 70) + tt ** 2 * (l.y - 140);
      g.fillStyle = ["#c2543a", "#f2c14e", "#2e7d8c", "#7a4a8c"][i % 4];
      g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x + 9, y); g.lineTo(x, y + 20); g.closePath(); g.fill(); }
  },
  harbor(g, l, t) {
    house(g, l.x + 130, l.y - 80, 104, 72, "#e9dcc0", "#2e6f8e");
    house(g, l.x + 60, l.y - 170, 88, 60, "#f3e2c2", "#b5503c");
    g.fillStyle = "#8a6a42"; g.fillRect(l.x - 260, l.y + 6, 300, 26); g.fillRect(l.x - 120, l.y + 32, 26, 130);
    g.strokeStyle = "rgba(70,45,22,.6)"; g.lineWidth = 3;
    for (let x = l.x - 250; x < l.x + 40; x += 30) { g.beginPath(); g.moveTo(x, l.y + 6); g.lineTo(x, l.y + 32); g.stroke(); }
    for (const [ox, oy, c] of [[-210, 90, "#c2543a"], [-60, 190, "#2e7d8c"], [-300, -40, "#d99a35"]]) {
      const bob = Math.sin(t * 1.6 + ox) * 4;
      g.fillStyle = c; g.beginPath(); g.moveTo(l.x + ox - 52, l.y + oy + bob); g.lineTo(l.x + ox + 52, l.y + oy + bob);
      g.lineTo(l.x + ox + 32, l.y + oy + 26 + bob); g.lineTo(l.x + ox - 32, l.y + oy + 26 + bob); g.closePath(); g.fill();
      g.strokeStyle = "#5a4030"; g.lineWidth = 5; g.beginPath(); g.moveTo(l.x + ox, l.y + oy + bob); g.lineTo(l.x + ox, l.y + oy - 92 + bob); g.stroke();
      g.fillStyle = "#f6ead0"; g.beginPath(); g.moveTo(l.x + ox + 4, l.y + oy - 88 + bob); g.lineTo(l.x + ox + 4, l.y + oy - 8 + bob); g.lineTo(l.x + ox + 44, l.y + oy - 8 + bob); g.closePath(); g.fill();
    }
    g.fillStyle = "#a97c50"; for (const [ox, oy] of [[30, 30], [70, 44], [48, 8]]) g.fillRect(l.x + ox, l.y + oy, 34, 34);
  },
  shrine(g, l, t) {
    g.strokeStyle = "#8c3a4a"; g.lineWidth = 17; g.lineCap = "round"; // great gate
    g.beginPath(); g.moveTo(l.x - 95, l.y + 60); g.lineTo(l.x - 95, l.y - 120); g.moveTo(l.x + 95, l.y + 60); g.lineTo(l.x + 95, l.y - 120); g.stroke();
    g.lineWidth = 20; g.beginPath(); g.moveTo(l.x - 135, l.y - 132); g.quadraticCurveTo(l.x, l.y - 158, l.x + 135, l.y - 132); g.stroke();
    g.lineWidth = 13; g.beginPath(); g.moveTo(l.x - 108, l.y - 78); g.lineTo(l.x + 108, l.y - 78); g.stroke();
    house(g, l.x, l.y - 150, 120, 66, "#f0e2cc", "#7a4a8c");
    for (const s of [-1, 1]) { // stone lanterns with living flames
      g.fillStyle = "#9aa39c"; g.fillRect(l.x + s * 150 - 9, l.y - 6, 18, 56); g.fillRect(l.x + s * 150 - 20, l.y - 34, 40, 30);
      g.fillStyle = "#ffd977"; g.beginPath(); g.arc(l.x + s * 150, l.y - 19, 9 + Math.sin(t * 6 + s) * 1.6, 0, TAU); g.fill();
    }
    g.strokeStyle = "#6b4a2e"; g.lineWidth = 13; // ancient willow
    g.beginPath(); g.moveTo(l.x - 230, l.y + 30); g.quadraticCurveTo(l.x - 215, l.y - 90, l.x - 180, l.y - 150); g.stroke();
    g.strokeStyle = "rgba(92,160,96,.85)"; g.lineWidth = 6;
    for (let i = 0; i < 9; i++) { const x = l.x - 270 + i * 24, sway = Math.sin(t * 1.2 + i) * 7;
      g.beginPath(); g.moveTo(x, l.y - 165); g.quadraticCurveTo(x + sway, l.y - 90, x + sway * 1.6, l.y - 25); g.stroke(); }
  },
  mill(g, l, t) {
    house(g, l.x, l.y, 130, 110, "#e6d3ae", "#8c5a2c");
    g.strokeStyle = "#6e4f30"; g.lineWidth = 11; // turning waterwheel
    g.beginPath(); g.arc(l.x + 105, l.y - 46, 58, 0, TAU); g.stroke();
    for (let i = 0; i < 8; i++) { const a = t * 0.7 + (i / 8) * TAU;
      g.beginPath(); g.moveTo(l.x + 105, l.y - 46); g.lineTo(l.x + 105 + Math.cos(a) * 58, l.y - 46 + Math.sin(a) * 58); g.stroke(); }
    g.fillStyle = "#5fa8bf"; g.beginPath(); g.ellipse(l.x + 105, l.y + 26, 90, 22, 0, 0, TAU); g.fill();
    g.fillStyle = "#c9a45c"; for (const [ox, oy] of [[-120, 26], [-82, 40], [-104, 2]]) { g.beginPath(); g.ellipse(l.x + ox, l.y + oy, 24, 15, 0, 0, TAU); g.fill(); }
  },
  village(g, l) {
    house(g, l.x - 150, l.y - 40, 96, 66, "#f3e2c2", "#4d7c4f");
    house(g, l.x + 10, l.y - 110, 108, 74, "#eed9b8", "#a34a34");
    house(g, l.x + 160, l.y - 30, 92, 62, "#f6ead0", "#2e7d8c");
    house(g, l.x - 60, l.y + 80, 86, 56, "#e9dcc0", "#d99a35");
    house(g, l.x + 110, l.y + 90, 80, 52, "#f0e2cc", "#7a4a8c");
    g.strokeStyle = "#6b4a2e"; g.lineWidth = 6; // reed fences + garden rows
    for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(l.x - 230 + i * 26, l.y + 130); g.lineTo(l.x - 230 + i * 26, l.y + 92); g.stroke(); }
    g.fillStyle = "#5d9c52"; for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) {
      g.beginPath(); g.arc(l.x - 220 + i * 30, l.y + 165 + r * 26, 10, 0, TAU); g.fill(); }
  },
  observatory(g, l, t) {
    g.fillStyle = "#d9d4c4"; g.fillRect(l.x - 78, l.y - 120, 156, 120);
    g.fillStyle = "#3c4a7a"; g.beginPath(); g.arc(l.x, l.y - 120, 86, Math.PI, 0); g.fill();
    g.fillStyle = "#2c3860"; g.fillRect(l.x - 8, l.y - 212, 20, 96);
    g.save(); g.translate(l.x + 6, l.y - 196); g.rotate(-0.62); // brass telescope
    g.fillStyle = "#c9a45c"; g.fillRect(0, -13, 150, 26); g.fillStyle = "#8c6a2c"; g.fillRect(132, -17, 22, 34); g.restore();
    g.fillStyle = "#ffe9a8"; for (const [ox, oy] of [[-48, -84], [30, -84], [-10, -44]]) g.fillRect(l.x + ox, l.y + oy, 20, 26);
    g.fillStyle = "#5a4030"; g.fillRect(l.x - 14, l.y - 46, 28, 46);
    for (let i = 0; i < 6; i++) { const a = t * 0.5 + i; // orbiting star motes
      g.fillStyle = "#ffe9a8"; g.beginPath(); g.arc(l.x + Math.cos(a) * 130, l.y - 170 + Math.sin(a * 2) * 22, 4, 0, TAU); g.fill(); }
    house(g, l.x - 190, l.y + 30, 84, 56, "#e9dcc0", "#3c4a7a");
  },
  chapel(g, l) {
    g.fillStyle = "#e4e0d2"; g.fillRect(l.x - 70, l.y - 130, 140, 130);
    g.fillStyle = "#5d707c"; g.beginPath(); g.moveTo(l.x - 84, l.y - 130); g.lineTo(l.x, l.y - 196); g.lineTo(l.x + 84, l.y - 130); g.closePath(); g.fill();
    g.fillStyle = "#d8d2c0"; g.fillRect(l.x - 30, l.y - 250, 60, 130);
    g.fillStyle = "#46565f"; g.beginPath(); g.moveTo(l.x - 42, l.y - 250); g.lineTo(l.x, l.y - 338); g.lineTo(l.x + 42, l.y - 250); g.closePath(); g.fill();
    g.fillStyle = "#ffd977"; g.beginPath(); g.arc(l.x, l.y - 214, 17, 0, TAU); g.fill();
    g.strokeStyle = "#c9a45c"; g.lineWidth = 6;
    g.beginPath(); g.moveTo(l.x, l.y - 338); g.lineTo(l.x, l.y - 372); g.moveTo(l.x - 14, l.y - 360); g.lineTo(l.x + 14, l.y - 360); g.stroke();
    g.fillStyle = "#7ab5c9"; for (const ox of [-44, 26]) { g.beginPath(); g.arc(l.x + ox + 9, l.y - 88, 9, Math.PI, 0); g.fillRect(l.x + ox, l.y - 88, 18, 44); g.fill(); }
    g.fillStyle = "#5a4030"; g.fillRect(l.x - 15, l.y - 52, 30, 52);
    g.fillStyle = "rgba(240,246,248,.5)"; for (const [ox, oy, r] of [[-170, 30, 90], [180, 10, 110], [0, 70, 130]]) {
      g.beginPath(); g.ellipse(l.x + ox, l.y + oy, r, 24, 0, 0, TAU); g.fill(); } // drifting mist
  },
  bell(g, l, t) {
    const bob = Math.sin(t * 0.9) * 4;
    g.fillStyle = "rgba(70,140,160,.75)"; g.beginPath(); g.ellipse(l.x, l.y + 44, 190, 52, 0, 0, TAU); g.fill();
    g.save(); g.translate(l.x, l.y + bob); g.rotate(0.045);
    g.fillStyle = "#8d948c"; g.fillRect(-52, -210, 104, 240);
    g.fillStyle = "#7a8278"; g.fillRect(-66, -226, 132, 22);
    g.fillStyle = "#33414e"; g.beginPath(); g.arc(0, -150, 30, Math.PI, 0); g.fillRect(-30, -150, 60, 58); g.fill();
    g.fillStyle = "#c9a45c"; g.beginPath(); // the great bronze bell
    g.moveTo(-24, -146); g.quadraticCurveTo(-30, -104, -38, -88); g.lineTo(38, -88); g.quadraticCurveTo(30, -104, 24, -146); g.closePath(); g.fill();
    g.beginPath(); g.arc(0, -80, 9, 0, TAU); g.fill();
    g.fillStyle = "#5d9c52"; for (const [ox, oy] of [[-44, -190], [36, -60], [-30, -30]]) { g.beginPath(); g.arc(ox, oy, 15, 0, TAU); g.fill(); }
    g.restore();
    house(g, l.x - 220, l.y + 20, 84, 54, "#e9dcc0", "#5d6e5a");
  },
};

export function drawLandmarks(g, t, view) {
  for (const l of LANDMARKS) {
    if (l.x < view.x - 420 || l.x > view.x + view.w + 420 || l.y < view.y - 460 || l.y > view.y + view.h + 300) continue;
    g.fillStyle = "rgba(240,225,190,.5)"; g.beginPath(); g.ellipse(l.x, l.y + 26, 190, 58, 0, 0, TAU); g.fill(); // plaza
    BUILDERS[l.kind](g, l, t);
  }
}
export function drawLandmarkLabels(g, view, scale) {
  g.textAlign = "center"; g.textBaseline = "middle";
  for (const l of LANDMARKS) {
    if (l.x < view.x - 200 || l.x > view.x + view.w + 200 || l.y < view.y - 200 || l.y > view.y + view.h + 200) continue;
    const y = l.y + 96, label = l.name;
    g.font = "700 25px Georgia, serif";
    const w = g.measureText(label).width + 34;
    roundRect(g, l.x - w / 2, y - 21, w, 42, 12);
    g.fillStyle = "rgba(26,36,44,.82)"; g.fill();
    g.strokeStyle = "#c9a45c"; g.lineWidth = 2.5; g.stroke();
    g.fillStyle = "#f6e7c8"; g.fillText(label, l.x, y + 1);
    g.fillStyle = l.hue; g.beginPath(); g.arc(l.x - w / 2 + 17, y, 6, 0, TAU); g.fill();
  }
}
