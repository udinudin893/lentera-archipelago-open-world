// hud-map.js — quest card, compass, minimap, the full parchment map and menu overlays.
import { WORLD, ISLANDS, LANDMARKS, ROADS, islandReach } from "./world-data.js";
import { roundRect } from "./render-world.js";

const TAU = Math.PI * 2;
export function panel(g, x, y, w, h, alpha = 0.86) {
  roundRect(g, x, y, w, h, 16);
  g.fillStyle = `rgba(24,34,44,${alpha})`; g.fill();
  g.strokeStyle = "#c9a45c"; g.lineWidth = 3; g.stroke();
  roundRect(g, x + 6, y + 6, w - 12, h - 12, 12);
  g.strokeStyle = "rgba(201,164,92,.4)"; g.lineWidth = 1.6; g.stroke();
}
function wrapText(g, text, x, y, maxW, lineH) {
  const words = text.split(" "); let line = "", yy = y;
  for (const word of words) {
    if (g.measureText(line + " " + word).width > maxW && line) { g.fillText(line, x, yy); line = word; yy += lineH; }
    else line = line ? line + " " + word : word;
  }
  if (line) g.fillText(line, x, yy);
  return yy;
}

export function drawQuestCard(g, state) {
  const q = state.quest;
  panel(g, 22, 20, 462, q ? 140 : 100);
  g.textAlign = "left"; g.textBaseline = "middle";
  g.fillStyle = "#f2c14e"; g.font = "700 19px Georgia, serif";
  g.fillText(q ? `✦ TASK ${state.questIndex + 1} OF 8 — ${q.stage === "pickup" ? "PICK UP" : "DELIVER"}` : "✦ ALL TASKS COMPLETE", 44, 48);
  g.fillStyle = "#f6e7c8"; g.font = "700 26px Georgia, serif";
  if (q) {
    const verb = q.stage === "pickup" ? `Collect ${q.item}` : `Deliver ${q.item}`;
    const lastY = wrapText(g, `${verb} → ${q.target.name}`, 44, 82, 418, 31);
    g.font = "600 21px Georgia, serif"; g.fillStyle = "#bfe0ea";
    g.fillText(`${Math.round(state.targetDist / 10)} m away   ·   reward ${q.pay} coin`, 44, lastY + 34);
  } else {
    wrapText(g, "The sunken bell rings again. Roam free, courier!", 44, 84, 426, 32);
  }
}

export function drawStatusBar(g, state) {
  panel(g, 1280 - 342, 20, 320, 76);
  g.textAlign = "left"; g.textBaseline = "middle"; g.font = "700 25px Georgia, serif";
  g.fillStyle = "#ffd977"; g.beginPath(); g.arc(1280 - 308, 48, 13, 0, TAU); g.fill();
  g.fillStyle = "#8c6a2c"; g.font = "700 17px Georgia, serif"; g.fillText("c", 1280 - 313, 49);
  g.fillStyle = "#f6e7c8"; g.font = "700 25px Georgia, serif";
  g.fillText(`${state.coins}`, 1280 - 286, 49);
  g.save(); g.translate(1280 - 196, 48); g.rotate(0.78);
  g.fillStyle = "#ffcf5e"; g.fillRect(-10, -10, 20, 20); g.restore();
  g.fillText(`${state.shards}/24`, 1280 - 172, 49);
  g.font = "600 20px Georgia, serif"; g.fillStyle = "#bfe0ea";
  g.fillText(state.clockLabel, 1280 - 320, 80);
}

export function drawCompass(g, state) {
  const cx = 672, y = 42;
  panel(g, cx - 150, 20, 300, 46, 0.78);
  g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 21px Georgia, serif";
  const heading = state.heading; // radians, 0 = east
  for (const [label, ang] of [["E", 0], ["SE", 0.785], ["S", 1.571], ["SW", 2.356], ["W", 3.142], ["NW", -2.356], ["N", -1.571], ["NE", -0.785]]) {
    let d = ang - heading; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
    if (Math.abs(d) > 1.05) continue;
    g.fillStyle = label === "N" ? "#e8734a" : "#f6e7c8";
    g.fillText(label, cx + d * 128, y);
  }
  g.fillStyle = "#f2c14e"; g.beginPath();
  g.moveTo(cx, y - 16); g.lineTo(cx - 8, y - 4); g.lineTo(cx + 8, y - 4); g.closePath(); g.fill();
  if (state.quest) { // golden tick toward the task
    let d = Math.atan2(state.quest.target.y - state.player.y, state.quest.target.x - state.player.x) - heading;
    while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
    const x = cx + Math.max(-1.05, Math.min(1.05, d)) * 128;
    g.fillStyle = "#ffd977"; g.save(); g.translate(x, y + 13); g.rotate(0.78); g.fillRect(-6, -6, 12, 12); g.restore();
  }
}

export function drawControlsHint(g, state) {
  panel(g, 22, 720 - 104, 462, 84, 0.8);
  g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = "#f6e7c8";
  g.font = "600 20px Georgia, serif";
  const mode = state.riding ? `Riding the ${state.riding} — E step off` : "On foot — E board cart / skiff";
  g.fillText(mode, 44, 720 - 78);
  g.font = "500 18px Georgia, serif"; g.fillStyle = "#bfe0ea";
  g.fillText("WASD move · Shift sprint · M map · H help", 44, 720 - 48);
  // stamina ribbon
  roundRect(g, 44, 720 - 34, 220, 10, 5); g.fillStyle = "rgba(255,255,255,.22)"; g.fill();
  roundRect(g, 44, 720 - 34, 220 * state.stamina, 10, 5); g.fillStyle = "#8fd07a"; g.fill();
}

function mapProjection(x, y, box) {
  return [box.x + (x / WORLD.w) * box.w, box.y + (y / WORLD.h) * box.h];
}
export function drawMapInto(g, box, state, detailed) {
  const sea = g.createLinearGradient(box.x, box.y, box.x, box.y + box.h);
  sea.addColorStop(0, "#7fb8c9"); sea.addColorStop(1, "#4a8aa8");
  roundRect(g, box.x, box.y, box.w, box.h, detailed ? 18 : 14); g.fillStyle = sea; g.fill();
  g.save(); roundRect(g, box.x, box.y, box.w, box.h, detailed ? 18 : 14); g.clip();
  for (const isle of ISLANDS) {
    g.beginPath();
    for (let i = 0; i <= 60; i++) {
      const a = (i / 60) * TAU;
      const wobble = 1 + 0.07 * Math.sin(a * 5 + isle.seed) + 0.045 * Math.sin(a * 9 + isle.seed * 2);
      const [px, py] = mapProjection(isle.x + Math.cos(a) * isle.rx * wobble, isle.y + Math.sin(a) * isle.ry * wobble, box);
      i === 0 ? g.moveTo(px, py) : g.lineTo(px, py);
    }
    g.closePath(); g.fillStyle = "#e8d29a"; g.fill();
    g.save(); g.translate(box.x + (isle.x / WORLD.w) * box.w, box.y + (isle.y / WORLD.h) * box.h);
    g.scale(0.93, 0.93); g.translate(-(box.x + (isle.x / WORLD.w) * box.w), -(box.y + (isle.y / WORLD.h) * box.h));
    g.fillStyle = isle.tint; g.fill(); g.restore();
  }
  g.strokeStyle = detailed ? "#a97c50" : "rgba(169,124,80,.9)"; g.lineWidth = detailed ? 5 : 2.6; g.lineCap = "round";
  for (const road of ROADS) {
    g.beginPath();
    road.forEach(([x, y], i) => { const [px, py] = mapProjection(x, y, box); i === 0 ? g.moveTo(px, py) : g.lineTo(px, py); });
    g.stroke();
  }
  if (state.quest) { // golden route across the map
    const [px, py] = mapProjection(state.player.x, state.player.y, box);
    const [tx, ty] = mapProjection(state.quest.target.x, state.quest.target.y, box);
    g.strokeStyle = "#ffd977"; g.lineWidth = detailed ? 6 : 3.4; g.setLineDash([2, detailed ? 16 : 9]); g.lineCap = "round";
    g.beginPath(); g.moveTo(px, py);
    g.quadraticCurveTo((px + tx) / 2, (py + ty) / 2 - Math.hypot(tx - px, ty - py) * 0.14, tx, ty); g.stroke();
    g.setLineDash([]);
    g.strokeStyle = "#fff3c4"; g.lineWidth = 3;
    g.beginPath(); g.arc(tx, ty, detailed ? 17 : 10, 0, TAU); g.stroke();
  }
  for (const l of LANDMARKS) {
    const [px, py] = mapProjection(l.x, l.y, box);
    g.fillStyle = l.hue; g.beginPath(); g.arc(px, py, detailed ? 11 : 6, 0, TAU); g.fill();
    g.strokeStyle = "#fff8e6"; g.lineWidth = detailed ? 3.4 : 2; g.stroke();
    if (detailed) {
      g.font = "700 24px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
      const w = g.measureText(l.name).width + 22;
      roundRect(g, px - w / 2, py - 52, w, 34, 9); g.fillStyle = "rgba(26,36,44,.85)"; g.fill();
      g.fillStyle = "#f6e7c8"; g.fillText(l.name, px, py - 34);
    }
  }
  const [px, py] = mapProjection(state.player.x, state.player.y, box); // courier arrow
  g.save(); g.translate(px, py); g.rotate(state.heading);
  g.fillStyle = "#ffffff"; g.strokeStyle = "#2e7d8c"; g.lineWidth = 3;
  const s = detailed ? 19 : 12;
  g.beginPath(); g.moveTo(s, 0); g.lineTo(-s * 0.75, -s * 0.62); g.lineTo(-s * 0.4, 0); g.lineTo(-s * 0.75, s * 0.62); g.closePath();
  g.fill(); g.stroke(); g.restore();
  g.restore();
  roundRect(g, box.x, box.y, box.w, box.h, detailed ? 18 : 14);
  g.strokeStyle = "#c9a45c"; g.lineWidth = detailed ? 5 : 3.4; g.stroke();
}

export function drawMinimap(g, state) {
  const box = { x: 1280 - 282, y: 720 - 212, w: 260, h: 170 };
  panel(g, box.x - 12, box.y - 40, box.w + 24, box.h + 54, 0.85);
  g.textAlign = "left"; g.textBaseline = "middle";
  g.fillStyle = "#f2c14e"; g.font = "700 19px Georgia, serif";
  g.fillText("✦ NINE ISLES · M = full map", box.x, box.y - 20);
  drawMapInto(g, box, state, false);
}

export function drawFullMap(g, state) {
  g.fillStyle = "rgba(10,22,32,.72)"; g.fillRect(0, 0, 1280, 720);
  panel(g, 70, 34, 1140, 652, 0.96);
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "#f2c14e"; g.font = "700 40px Georgia, serif";
  g.fillText("✦  MAP OF THE NINE ISLES  ✦", 640, 82);
  g.fillStyle = "#bfe0ea"; g.font = "600 21px Georgia, serif";
  g.fillText(state.quest
    ? `Golden route: ${state.quest.stage === "pickup" ? "collect" : "deliver"} ${state.quest.item} at ${state.quest.target.name} · click a landmark to pin it · M close`
    : "Every task delivered — the isles are yours · M close", 640, 120);
  drawMapInto(g, { x: 120, y: 146, w: 1040, h: 478 }, state, true);
  g.textAlign = "left"; g.font = "600 20px Georgia, serif"; g.fillStyle = "#f6e7c8";
  g.fillText("● landmark     — road / plank bridge     - - golden route     ➤ you, the lantern courier", 150, 656);
}

export function drawTitleScreen(g, state, t) {
  const grad = g.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, "rgba(16,34,52,.18)"); grad.addColorStop(0.62, "rgba(16,34,52,.42)"); grad.addColorStop(1, "rgba(10,22,32,.78)");
  g.fillStyle = grad; g.fillRect(0, 0, 1280, 720);
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "#ffd977"; g.font = "700 26px Georgia, serif";
  g.fillText("✦  A N   O P E N - W O R L D   C O U R I E R   T A L E  ✦", 640, 108);
  g.font = "700 92px Georgia, serif";
  g.strokeStyle = "rgba(58,44,28,.9)"; g.lineWidth = 10; g.strokeText("LENTERA ARCHIPELAGO", 640, 186);
  g.fillStyle = "#f6e7c8"; g.fillText("LENTERA ARCHIPELAGO", 640, 186);
  g.font = "italic 600 30px Georgia, serif"; g.fillStyle = "#ffe9a8";
  g.fillText("Lantern Courier of the Nine Isles — cross sea and road, deliver every parcel", 640, 248);
  panel(g, 340, 438, 600, 196, 0.88);
  g.fillStyle = "#f6e7c8"; g.font = "600 24px Georgia, serif";
  const lines = [
    "WASD / arrows — walk the isles      Shift — sprint",
    "E — board the wind-cart or the golden skiff",
    "M — full map      H — help      hold mouse — steer",
    "Follow the golden route: 8 tasks, 9 landmarks, 24 shards",
  ];
  lines.forEach((line, i) => g.fillText(line, 640, 482 + i * 40));
  const pulse = 0.72 + 0.28 * Math.sin(t * 3.2);
  g.globalAlpha = pulse; g.fillStyle = "#ffd977"; g.font = "700 34px Georgia, serif";
  g.fillText("▶  PRESS ENTER OR CLICK TO BEGIN THE ROUTE", 640, 676);
  g.globalAlpha = 1;
}

export function drawHelpOverlay(g) {
  g.fillStyle = "rgba(10,22,32,.68)"; g.fillRect(0, 0, 1280, 720);
  panel(g, 290, 96, 700, 528, 0.96);
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "#f2c14e"; g.font = "700 42px Georgia, serif"; g.fillText("COURIER'S HANDBOOK", 640, 152);
  g.textAlign = "left"; g.fillStyle = "#f6e7c8"; g.font = "600 25px Georgia, serif";
  const rows = [
    ["WASD / arrows", "walk — roads and bridges cross every isle"],
    ["Shift", "sprint (watch the green stamina ribbon)"],
    ["E", "board / leave the wind-cart and the golden skiff"],
    ["Mouse hold", "steer toward the cursor; click map pins a landmark"],
    ["M / Tab", "full map of the Nine Isles with the golden route"],
    ["H", "this handbook"], ["P / Esc", "pause"], ["N", "mute the chimes"],
  ];
  rows.forEach(([k, v], i) => {
    g.fillStyle = "#ffd977"; g.fillText(k, 350, 216 + i * 44);
    g.fillStyle = "#f6e7c8"; g.font = "500 23px Georgia, serif"; g.fillText(v, 560, 216 + i * 44);
    g.font = "600 25px Georgia, serif";
  });
  g.textAlign = "center"; g.fillStyle = "#bfe0ea"; g.font = "italic 600 22px Georgia, serif";
  g.fillText("Deliver all 8 parcels, gather 24 lantern shards, and ring the sunken bell.", 640, 592);
}

export function drawBanner(g, text, sub, alpha) {
  if (alpha <= 0) return;
  g.globalAlpha = Math.min(1, alpha);
  panel(g, 340, 150, 600, sub ? 118 : 84, 0.92);
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "#ffd977"; g.font = "700 36px Georgia, serif"; g.fillText(text, 640, sub ? 192 : 192);
  if (sub) { g.fillStyle = "#f6e7c8"; g.font = "600 23px Georgia, serif"; g.fillText(sub, 640, 236); }
  g.globalAlpha = 1;
}

export function drawInteractPrompt(g, text) {
  g.font = "700 26px Georgia, serif";
  const w = g.measureText(text).width + 56;
  panel(g, 640 - w / 2, 720 - 168, w, 56, 0.92);
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffe9a8";
  g.fillText(text, 640, 720 - 139);
}

export function drawWinScreen(g, state) {
  g.fillStyle = "rgba(10,22,32,.55)"; g.fillRect(0, 0, 1280, 720);
  panel(g, 290, 150, 700, 420, 0.95);
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "#ffd977"; g.font = "700 54px Georgia, serif"; g.fillText("🔔 THE BELL RINGS!", 640, 228);
  g.fillStyle = "#f6e7c8"; g.font = "600 27px Georgia, serif";
  wrapText(g, "Every parcel delivered across the Nine Isles. The lantern route is lit from harbor to observatory, and the sunken bell tolls over the water once more.", 640, 300, 600, 38);
  g.font = "700 30px Georgia, serif"; g.fillStyle = "#ffe9a8";
  g.fillText(`Coin earned: ${state.coins}    ·    Lantern shards: ${state.shards}/24`, 640, 446);
  g.font = "600 24px Georgia, serif"; g.fillStyle = "#bfe0ea";
  g.fillText("Press Enter to keep roaming, or R to run the route again", 640, 508);
}
