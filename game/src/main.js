// main.js — Lentera Archipelago: state, input, movement, quests, camera and the frame loop.
import { WORLD, LANDMARKS, QUESTS, MOUNTAINS, SHARDS, NPC_HOMES, landmarkById, isLand, isShallow, seededRng } from "./world-data.js";
import { drawSea, drawIslands, drawMountains, drawRoads, drawScenery, drawLandmarks, drawLandmarkLabels } from "./render-world.js";
import { drawCourier, drawWindCart, drawSkiff, drawVillager, drawBirds, drawFireflies, drawRouteBeacon, drawRouteLine } from "./render-actors.js";
import { drawQuestCard, drawStatusBar, drawCompass, drawControlsHint, drawMinimap, drawFullMap, drawTitleScreen, drawHelpOverlay, drawBanner, drawInteractPrompt, drawWinScreen } from "./hud-map.js";
import { wakeAudio, sfx, toggleMute, isMuted } from "./audio.js";

const canvas = document.getElementById("game");
const g = canvas.getContext("2d");
const VIEW_W = 1280, VIEW_H = 720, ZOOM = 0.82;
const params = new URLSearchParams(location.search);
const shotMode = params.get("shot");

const state = {
  mode: shotMode ? "play" : "title", // title | play | map | help | pause | win
  t: 0, dayT: 0.62, coins: 0, shards: 0, stamina: 1,
  questIndex: 0, quest: null, targetDist: 0, heading: -0.6,
  riding: null, banner: null, bannerT: 0, prompt: null, clockLabel: "",
  player: { x: 1520, y: 1900, face: 1, moving: false, walk: 0, carrying: false, vx: 0, vy: 0 },
  camera: { x: 1520, y: 1900 },
  cart: { x: 1760, y: 1900, angle: -0.5, spin: 0 },
  skiff: { x: 760, y: 2520, angle: 0.4, spin: 0 },
  npcs: [], birds: [], flies: [], pin: null,
};
const keys = new Set();
let mouse = { x: 640, y: 360, down: false };

function currentQuest() {
  if (state.questIndex >= QUESTS.length) return null;
  const q = QUESTS[state.questIndex];
  const stage = state.player.carrying ? "deliver" : "pickup";
  return { ...q, stage, target: landmarkById(stage === "pickup" ? q.from : q.to) };
}
function refreshQuest() {
  state.quest = currentQuest();
  if (state.quest) state.targetDist = Math.hypot(state.quest.target.x - state.player.x, state.quest.target.y - state.player.y);
}
function banner(text, sub) { state.banner = { text, sub }; state.bannerT = 3.4; }

function seedActors() {
  const rnd = seededRng(4242);
  state.npcs = NPC_HOMES.map((home, i) => {
    const l = landmarkById(home);
    return { id: i, home: l, x: l.x + (rnd() - 0.5) * 380, y: l.y + 55 + rnd() * 150,
      tx: l.x, ty: l.y, walk: rnd() * 9, chat: 0, wait: rnd() * 3 };
  });
  state.birds = Array.from({ length: 16 }, (_, i) => ({
    x: rnd() * WORLD.w, y: 200 + rnd() * 900, phase: rnd() * 9, size: 0.8 + rnd() * 0.7, speed: 42 + rnd() * 30,
  }));
  state.flies = LANDMARKS.flatMap((l) => Array.from({ length: 7 }, () => ({
    x: l.x + (rnd() - 0.5) * 560, y: l.y + (rnd() - 0.5) * 380, phase: rnd() * 9,
  })));
}

// --- screenshot stagings: deterministic scenes that show the whole game at a glance ---
function stageShot(name) {
  seedActors();
  if (name === "cover") { // golden hour at Brine Market, route to the shrine, cart waiting
    state.player.x = 1560; state.player.y = 1870; state.player.carrying = true; state.player.face = 1;
    state.cart.x = 1420; state.cart.y = 1980; state.cart.angle = -0.42;
    state.dayT = 0.705; state.coins = 125; state.shards = 7; state.heading = -0.62;
  } else if (name === "map") {
    state.player.x = 2140; state.player.y = 1620; state.player.carrying = true;
    state.dayT = 0.5; state.coins = 210; state.shards = 11; state.heading = -0.5; state.mode = "map";
  } else if (name === "harbor") { // sailing the golden skiff past Saltwind Harbor at sunset
    state.riding = "skiff"; state.skiff.x = 640; state.skiff.y = 2620; state.skiff.angle = -0.55;
    state.player.x = 640; state.player.y = 2620; state.questIndex = 2; state.player.carrying = true;
    state.dayT = 0.755; state.coins = 185; state.shards = 9; state.heading = -0.55;
  } else if (name === "night") { // lantern-lit Willow Shrine after dark
    state.player.x = 2560; state.player.y = 900; state.player.carrying = false;
    state.cart.x = 2420; state.cart.y = 1010; state.cart.angle = 0.5;
    state.dayT = 0.93; state.coins = 320; state.shards = 16; state.heading = -1.1;
  }
  state.camera.x = state.player.x; state.camera.y = state.player.y;
  refreshQuest();
}

// --- movement & collision ---
function blocked(x, y, vehicle) {
  if (x < 60 || y < 60 || x > WORLD.w - 60 || y > WORLD.h - 60) return true;
  if (vehicle === "skiff") { if (isLand(x, y)) return true; }
  else if (!isShallow(x, y)) return true; // feet and wheels stop at the surf line
  for (const m of MOUNTAINS) if (Math.hypot(m.x - x, m.y - y) < m.r * 0.72) return true;
  return false;
}
function tryMove(body, dx, dy, vehicle) {
  if (!blocked(body.x + dx, body.y, vehicle)) body.x += dx;
  if (!blocked(body.x, body.y + dy, vehicle)) body.y += dy;
}

function update(dt) {
  state.t += dt;
  state.dayT = (state.dayT + dt / 420) % 1; // a full day every seven minutes
  if (state.bannerT > 0) state.bannerT -= dt;
  const p = state.player;
  let ix = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
  let iy = (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - (keys.has("w") || keys.has("arrowup") ? 1 : 0);
  if (mouse.down && state.mode === "play") { // hold mouse to steer toward the cursor
    const wx = state.camera.x + (mouse.x - VIEW_W / 2) / ZOOM;
    const wy = state.camera.y + (mouse.y - VIEW_H / 2) / ZOOM;
    const d = Math.hypot(wx - p.x, wy - p.y);
    if (d > 40) { ix = (wx - p.x) / d; iy = (wy - p.y) / d; }
  }
  const len = Math.hypot(ix, iy);
  p.moving = len > 0.01 && state.mode === "play";
  if (p.moving) {
    ix /= Math.max(1, len); iy /= Math.max(1, len);
    state.heading = Math.atan2(iy, ix);
    if (Math.abs(ix) > 0.12) p.face = ix > 0 ? 1 : -1;
    const sprinting = (keys.has("shift")) && state.stamina > 0.02 && !state.riding;
    if (sprinting) state.stamina = Math.max(0, state.stamina - dt * 0.32);
    else state.stamina = Math.min(1, state.stamina + dt * 0.22);
    const speed = state.riding === "cart" ? 540 : state.riding === "skiff" ? 470 : sprinting ? 395 : 268;
    const body = state.riding === "cart" ? state.cart : state.riding === "skiff" ? state.skiff : p;
    // ease velocity for weight: the courier and her vehicles gather speed, never teleport
    p.vx += (ix * speed - p.vx) * Math.min(1, dt * 5.2);
    p.vy += (iy * speed - p.vy) * Math.min(1, dt * 5.2);
    tryMove(body, p.vx * dt, p.vy * dt, state.riding);
    if (state.riding) {
      p.x = body.x; p.y = body.y;
      body.angle += ((Math.atan2(p.vy, p.vx) - body.angle + Math.PI * 3) % (Math.PI * 2) - Math.PI) * Math.min(1, dt * 4);
      body.spin += Math.hypot(p.vx, p.vy) * dt * 0.05;
    }
    p.walk += dt * (sprinting ? 13 : 9.5);
  } else {
    p.vx *= Math.pow(0.0018, dt); p.vy *= Math.pow(0.0018, dt);
    state.stamina = Math.min(1, state.stamina + dt * 0.3);
  }
  // camera: look ahead along the heading so landmarks pull you forward
  const lookX = p.x + Math.cos(state.heading) * 130, lookY = p.y + Math.sin(state.heading) * 90;
  state.camera.x += (lookX - state.camera.x) * Math.min(1, dt * 3.4);
  state.camera.y += (lookY - state.camera.y) * Math.min(1, dt * 3.4);

  for (const n of state.npcs) { // villagers stroll around their home landmark
    n.chat = Math.max(0, n.chat - dt);
    if (Math.hypot(n.x - p.x, n.y - p.y) < 190) n.chat = 1.6;
    n.wait -= dt;
    if (n.wait <= 0) {
      const d = Math.hypot(n.tx - n.x, n.ty - n.y);
      if (d < 24) { n.tx = n.home.x + (Math.sin(state.t * 0.37 + n.id * 2.4)) * 260; n.ty = n.home.y + 70 + Math.abs(Math.cos(state.t * 0.29 + n.id)) * 140; n.wait = 1.5; }
      else { n.x += ((n.tx - n.x) / d) * 62 * dt; n.y += ((n.ty - n.y) / d) * 62 * dt; n.walk += dt * 8; }
    }
  }
  for (const b of state.birds) { b.x += b.speed * dt; b.y += Math.sin(state.t + b.phase) * 9 * dt; if (b.x > WORLD.w + 80) b.x = -80; }
  for (const s of SHARDS) {
    if (!s.taken && Math.hypot(s.x - p.x, s.y - p.y) < 52) {
      s.taken = true; state.shards++; sfx.shard();
      banner("✦ Lantern shard gathered", `${state.shards} of 24 shards relit`);
    }
  }
  refreshQuest();
  updatePrompt();
  const hour = Math.floor(state.dayT * 24), min = Math.floor((state.dayT * 24 - hour) * 60);
  const phase = hour < 5 ? "deep night" : hour < 8 ? "dawn" : hour < 16 ? "bright day" : hour < 19 ? "golden hour" : hour < 21 ? "dusk" : "lantern night";
  state.clockLabel = `${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")} · ${phase}${isMuted() ? " · muted" : ""}`;
}

function updatePrompt() {
  const p = state.player;
  state.prompt = null;
  if (state.mode !== "play") return;
  if (state.riding) { state.prompt = `E — step off the ${state.riding === "cart" ? "wind-cart" : "golden skiff"}`; return; }
  if (Math.hypot(state.cart.x - p.x, state.cart.y - p.y) < 120) state.prompt = "E — board the wind-cart (fast on roads)";
  else if (Math.hypot(state.skiff.x - p.x, state.skiff.y - p.y) < 150) state.prompt = "E — board the golden skiff (sail the sea)";
  else if (state.quest && state.targetDist < 210) {
    state.prompt = state.quest.stage === "pickup"
      ? `E — collect ${state.quest.item}` : `E — deliver ${state.quest.item} (+${state.quest.pay} coin)`;
  }
}

function interact() {
  const p = state.player;
  if (state.riding) {
    const body = state.riding === "cart" ? state.cart : state.skiff;
    state.riding = null;
    // step off onto the nearest walkable spot beside the vehicle
    for (let r = 70; r < 260; r += 30) {
      let placed = false;
      for (let a = 0; a < Math.PI * 2; a += 0.5) {
        const x = body.x + Math.cos(a) * r, y = body.y + Math.sin(a) * r;
        if (!blocked(x, y, null)) { p.x = x; p.y = y; placed = true; break; }
      }
      if (placed) break;
    }
    sfx.board(); return;
  }
  if (Math.hypot(state.cart.x - p.x, state.cart.y - p.y) < 120) { state.riding = "cart"; sfx.board(); banner("Wind-cart", "Sail-wind pulls you along the roads — E to step off"); return; }
  if (Math.hypot(state.skiff.x - p.x, state.skiff.y - p.y) < 150) { state.riding = "skiff"; sfx.splash(); banner("Golden skiff", "Cross the sea between isles — E to step ashore"); return; }
  if (state.quest && state.targetDist < 230) {
    if (state.quest.stage === "pickup") {
      p.carrying = true; sfx.pickup();
      banner("Parcel collected", `Carry ${state.quest.item} to ${landmarkById(state.quest.to).name}`);
    } else {
      p.carrying = false; state.coins += state.quest.pay; sfx.deliver();
      banner(`Delivered! +${state.quest.pay} coin`, `${state.quest.item} reaches ${state.quest.target.name}`);
      state.questIndex++;
      if (state.questIndex >= QUESTS.length) state.mode = "win";
    }
    refreshQuest();
  }
}

// --- day / night light ---
function darkness() { // 0 bright noon … 1 deep night
  const d = state.dayT;
  if (d > 0.3 && d < 0.68) return 0;
  if (d >= 0.68 && d < 0.8) return (d - 0.68) / 0.12 * 0.75;
  if (d >= 0.8 || d < 0.2) return 0.82;
  return 0.82 * (1 - (d - 0.2) / 0.1);
}

function draw() {
  const cam = state.camera;
  const view = { x: cam.x - VIEW_W / 2 / ZOOM, y: cam.y - VIEW_H / 2 / ZOOM, w: VIEW_W / ZOOM, h: VIEW_H / ZOOM };
  g.save();
  g.translate(VIEW_W / 2, VIEW_H / 2); g.scale(ZOOM, ZOOM); g.translate(-cam.x, -cam.y);
  drawSea(g, view, state.t);
  drawIslands(g);
  drawRoads(g);
  drawMountains(g);
  drawScenery(g, view, state.t);
  if (state.quest && state.mode !== "title") {
    drawRouteLine(g, state.player, state.quest.target, state.t);
    drawRouteBeacon(g, state.quest.target, state.t);
  }
  if (state.pin) drawRouteBeacon(g, state.pin, state.t, "#7ab5c9");
  drawLandmarks(g, state.t, view);
  const actors = [
    ...state.npcs.map((n) => ({ y: n.y, draw: () => drawVillager(g, n, state.t) })),
    { y: state.cart.y, draw: () => drawWindCart(g, state.cart, state.t, state.riding === "cart") },
    { y: state.skiff.y, draw: () => drawSkiff(g, state.skiff, state.t, state.riding === "skiff") },
  ];
  if (!state.riding) actors.push({ y: state.player.y, draw: () => drawCourier(g, state.player, state.t) });
  actors.sort((a, b) => a.y - b.y).forEach((a) => a.draw());
  drawBirds(g, state.birds.filter((b) => b.x > view.x && b.x < view.x + view.w && b.y > view.y && b.y < view.y + view.h), state.t);
  drawLandmarkLabels(g, view, ZOOM);
  drawFireflies(g, state.flies.filter((f) => f.x > view.x && f.x < view.x + view.w && f.y > view.y && f.y < view.y + view.h), state.t, darkness());
  g.restore();

  const dark = darkness();
  if (dark > 0.02) { // night wash, pierced by the courier's lantern
    g.fillStyle = `rgba(14,24,58,${dark * 0.52})`; g.fillRect(0, 0, VIEW_W, VIEW_H);
    const lx = VIEW_W / 2 + (state.player.x - cam.x) * ZOOM, ly = VIEW_H / 2 + (state.player.y - cam.y) * ZOOM - 40;
    const hole = g.createRadialGradient(lx, ly, 30, lx, ly, 330);
    hole.addColorStop(0, `rgba(255,205,110,${dark * 0.34})`); hole.addColorStop(1, "rgba(255,205,110,0)");
    g.fillStyle = hole; g.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (state.dayT > 0.62 && state.dayT < 0.8) { // golden-hour warmth
    g.fillStyle = "rgba(255,150,70,.13)"; g.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  if (state.mode === "title") { drawTitleScreen(g, state, state.t); return; }
  drawQuestCard(g, state);
  drawStatusBar(g, state);
  drawCompass(g, state);
  drawControlsHint(g, state);
  drawMinimap(g, state);
  if (state.prompt) drawInteractPrompt(g, state.prompt);
  if (state.banner && state.bannerT > 0) drawBanner(g, state.banner.text, state.banner.sub, Math.min(1, state.bannerT));
  if (state.mode === "map") drawFullMap(g, state);
  if (state.mode === "help") drawHelpOverlay(g);
  if (state.mode === "pause") drawBanner(g, "Paused", "P or Esc to resume the route", 1);
  if (state.mode === "win") drawWinScreen(g, state);
}

// --- input ---
addEventListener("keydown", (e) => {
  wakeAudio();
  const k = e.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", "tab", " "].includes(k)) e.preventDefault();
  keys.add(k === " " ? "space" : k);
  if (state.mode === "title" && (k === "enter" || k === " ")) { state.mode = "play"; banner("The route begins", "Collect the moon-peaches at Brine Market"); return; }
  if (state.mode === "win" && k === "enter") { state.mode = "play"; return; }
  if (state.mode === "win" && k === "r") { location.search = ""; return; }
  if (k === "m" || k === "tab") { state.mode = state.mode === "map" ? "play" : "map"; sfx.ui(); }
  else if (k === "h") state.mode = state.mode === "help" ? "play" : "help";
  else if (k === "p" || k === "escape") state.mode = state.mode === "pause" ? "play" : (state.mode === "play" ? "pause" : "play");
  else if (k === "n") { toggleMute(); }
  else if (k === "e" && state.mode === "play") interact();
});
addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase() === " " ? "space" : e.key.toLowerCase()));
canvas.addEventListener("pointerdown", (e) => {
  wakeAudio();
  const rect = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - rect.left) / rect.width * VIEW_W;
  mouse.y = (e.clientY - rect.top) / rect.height * VIEW_H;
  mouse.down = true;
  if (state.mode === "title") { state.mode = "play"; banner("The route begins", "Collect the moon-peaches at Brine Market"); return; }
  if (state.mode === "map") { // click a landmark on the parchment to pin it
    const wx = (mouse.x - 120) / 1040 * WORLD.w, wy = (mouse.y - 146) / 478 * WORLD.h;
    let best = null, bestD = 420;
    for (const l of LANDMARKS) { const d = Math.hypot(l.x - wx, l.y - wy); if (d < bestD) { bestD = d; best = l; } }
    state.pin = best; if (best) { banner(`Pinned: ${best.name}`, "Follow the blue beacon — M to close the map"); sfx.ui(); }
  }
});
addEventListener("pointerup", () => { mouse.down = false; });
canvas.addEventListener("pointermove", (e) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - rect.left) / rect.width * VIEW_W;
  mouse.y = (e.clientY - rect.top) / rect.height * VIEW_H;
});

seedActors();
if (shotMode) stageShot(shotMode);
refreshQuest();
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state.mode === "play" || state.mode === "title") update(dt);
  else state.t += dt; // menus still breathe: beams sweep, water moves
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
