// render-actors.js — the courier, her wind-cart and skiff, villagers, birds and fireflies.
const TAU = Math.PI * 2;

export function drawCourier(g, p, t) {
  const bob = p.moving ? Math.abs(Math.sin(p.walk)) * 5 : Math.sin(t * 2) * 1.4;
  const f = p.face; // -1 left, 1 right
  g.fillStyle = "rgba(25,45,40,.3)"; g.beginPath(); g.ellipse(p.x, p.y + 4, 24, 9, 0, 0, TAU); g.fill();
  // lantern glow carried everywhere — she is the light the route follows
  const glow = g.createRadialGradient(p.x + f * 30, p.y - 44 - bob, 4, p.x + f * 30, p.y - 44 - bob, 120);
  glow.addColorStop(0, "rgba(255,214,110,.5)"); glow.addColorStop(1, "rgba(255,214,110,0)");
  g.fillStyle = glow; g.beginPath(); g.arc(p.x + f * 30, p.y - 44 - bob, 120, 0, TAU); g.fill();
  const legSwing = p.moving ? Math.sin(p.walk) * 15 : 0;
  g.strokeStyle = "#4a3a5c"; g.lineWidth = 11; g.lineCap = "round"; // legs
  g.beginPath(); g.moveTo(p.x - 6, p.y - 34 - bob); g.lineTo(p.x - 6 + legSwing, p.y - 2); g.stroke();
  g.beginPath(); g.moveTo(p.x + 7, p.y - 34 - bob); g.lineTo(p.x + 7 - legSwing, p.y - 2); g.stroke();
  g.fillStyle = "#2e7d8c"; // teal courier coat, flaring as she runs
  g.beginPath(); g.moveTo(p.x - 17, p.y - 38 - bob); g.lineTo(p.x - 12, p.y - 84 - bob);
  g.lineTo(p.x + 14, p.y - 84 - bob); g.lineTo(p.x + 19, p.y - 38 - bob);
  g.lineTo(p.x + 4, p.y - 46 - bob); g.lineTo(p.x - 6, p.y - 46 - bob); g.closePath(); g.fill();
  g.fillStyle = "#f2c14e"; g.fillRect(p.x - 13, p.y - 56 - bob, 28, 7); // sash
  if (p.carrying) { // parcel on her back
    g.fillStyle = "#b98a52"; g.fillRect(p.x - f * 30 - 15, p.y - 96 - bob, 30, 30);
    g.strokeStyle = "#7a5a38"; g.lineWidth = 3; g.strokeRect(p.x - f * 30 - 15, p.y - 96 - bob, 30, 30);
    g.beginPath(); g.moveTo(p.x - f * 30 - 15, p.y - 81 - bob); g.lineTo(p.x - f * 30 + 15, p.y - 81 - bob); g.stroke();
  }
  g.strokeStyle = "#e8b48c"; g.lineWidth = 9; // arm holding the lantern pole
  g.beginPath(); g.moveTo(p.x + f * 12, p.y - 76 - bob); g.lineTo(p.x + f * 30, p.y - 58 - bob); g.stroke();
  g.strokeStyle = "#5a4030"; g.lineWidth = 4;
  g.beginPath(); g.moveTo(p.x + f * 30, p.y - 72 - bob); g.lineTo(p.x + f * 30, p.y - 34 - bob); g.stroke();
  g.fillStyle = "#3a2c1c"; g.fillRect(p.x + f * 30 - 11, p.y - 58 - bob, 22, 26);
  g.fillStyle = "#ffd977"; g.fillRect(p.x + f * 30 - 7, p.y - 54 - bob, 14, 18);
  g.fillStyle = "#f0c39a"; g.beginPath(); g.arc(p.x, p.y - 98 - bob, 16, 0, TAU); g.fill(); // head
  g.fillStyle = "#5a3428"; g.beginPath(); g.arc(p.x - f * 3, p.y - 104 - bob, 16, Math.PI * 0.95, Math.PI * 2.05); g.fill();
  g.fillStyle = "#c2543a"; // wide courier hat with a feather
  g.beginPath(); g.ellipse(p.x, p.y - 110 - bob, 27, 8, 0, 0, TAU); g.fill();
  g.beginPath(); g.arc(p.x, p.y - 112 - bob, 16, Math.PI, 0); g.fill();
  g.strokeStyle = "#f2c14e"; g.lineWidth = 5;
  g.beginPath(); g.moveTo(p.x - f * 12, p.y - 122 - bob); g.quadraticCurveTo(p.x - f * 30, p.y - 142 - bob, p.x - f * 38, p.y - 128 - bob); g.stroke();
  g.fillStyle = "#2c2c34"; g.beginPath(); g.arc(p.x + f * 7, p.y - 97 - bob, 2.6, 0, TAU); g.fill();
}

export function drawWindCart(g, v, t, occupied) {
  const a = v.angle;
  g.save(); g.translate(v.x, v.y); g.rotate(a);
  g.fillStyle = "rgba(25,45,40,.3)"; g.beginPath(); g.ellipse(0, 14, 62, 20, 0, 0, TAU); g.fill();
  for (const [wx, wy] of [[-34, 26], [36, 26], [-34, -26], [36, -26]]) { // spoked wheels
    g.fillStyle = "#4a3826"; g.beginPath(); g.arc(wx, wy, 17, 0, TAU); g.fill();
    g.strokeStyle = "#c9a45c"; g.lineWidth = 3.5;
    for (let i = 0; i < 3; i++) { const s = v.spin + (i / 3) * TAU;
      g.beginPath(); g.moveTo(wx - Math.cos(s) * 14, wy - Math.sin(s) * 14); g.lineTo(wx + Math.cos(s) * 14, wy + Math.sin(s) * 14); g.stroke(); }
  }
  g.fillStyle = "#8c5a34"; roundPath(g, -56, -30, 112, 60, 14); g.fill(); // wooden bed
  g.fillStyle = "#a97c50"; roundPath(g, -50, -24, 100, 48, 10); g.fill();
  g.fillStyle = "#b98a52"; g.fillRect(-46, -20, 34, 34); g.fillRect(-8, -16, 28, 28); // cargo crates
  g.strokeStyle = "#7a5a38"; g.lineWidth = 3; g.strokeRect(-46, -20, 34, 34); g.strokeRect(-8, -16, 28, 28);
  g.fillStyle = "#c2543a"; g.beginPath(); g.arc(34, 0, 15, 0, TAU); g.fill(); // driver bench cushion
  g.strokeStyle = "#5a4030"; g.lineWidth = 6; // sail mast + billowing sail that pulls the cart
  g.beginPath(); g.moveTo(8, 0); g.lineTo(8, -118); g.stroke();
  const billow = Math.sin(t * 2.4) * 7 + (occupied ? 12 : 3);
  g.fillStyle = "#f6ead0"; g.beginPath();
  g.moveTo(10, -116); g.quadraticCurveTo(66 + billow, -78, 12, -34); g.closePath(); g.fill();
  g.fillStyle = "#2e7d8c"; g.beginPath();
  g.moveTo(10, -116); g.quadraticCurveTo(40 + billow * 0.7, -84, 11, -58); g.closePath(); g.fill();
  g.fillStyle = "#ffd977"; g.beginPath(); g.arc(58, -22, 8, 0, TAU); g.fill(); // bow lantern
  g.restore();
  if (occupied) drawCourier(g, { x: v.x, y: v.y - 6, face: Math.cos(a) >= 0 ? 1 : -1, moving: false, walk: 0, carrying: false }, t);
}

export function drawSkiff(g, v, t, occupied) {
  const a = v.angle, bob = Math.sin(t * 1.8 + v.x * 0.01) * 3;
  g.save(); g.translate(v.x, v.y + bob); g.rotate(a);
  g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 4; // wake
  g.beginPath(); g.ellipse(-58, 0, 44, 15, 0, 0, TAU); g.stroke();
  g.fillStyle = "#7a4a34"; g.beginPath(); // hull
  g.moveTo(-62, -24); g.lineTo(48, -24); g.quadraticCurveTo(84, 0, 48, 24); g.lineTo(-62, 24);
  g.quadraticCurveTo(-78, 0, -62, -24); g.closePath(); g.fill();
  g.fillStyle = "#9a6a44"; g.beginPath();
  g.moveTo(-54, -17); g.lineTo(44, -17); g.quadraticCurveTo(70, 0, 44, 17); g.lineTo(-54, 17);
  g.quadraticCurveTo(-66, 0, -54, -17); g.closePath(); g.fill();
  g.fillStyle = "#ffd977"; g.beginPath(); g.arc(56, 0, 8, 0, TAU); g.fill();
  g.restore();
  // mast and golden sail stay upright in screen space so the skiff reads at a glance
  const billow = Math.sin(t * 2.1) * 6 + (occupied ? 10 : 2);
  g.strokeStyle = "#5a4030"; g.lineWidth = 6; g.lineCap = "round";
  g.beginPath(); g.moveTo(v.x + 6, v.y + bob); g.lineTo(v.x + 6, v.y - 196 + bob); g.stroke();
  g.fillStyle = "#f2c14e"; g.beginPath();
  g.moveTo(v.x + 10, v.y - 194 + bob); g.quadraticCurveTo(v.x + 118 + billow, v.y - 112 + bob, v.x + 10, v.y - 18 + bob); g.closePath(); g.fill();
  g.fillStyle = "#c2543a"; g.beginPath();
  g.moveTo(v.x + 10, v.y - 194 + bob); g.quadraticCurveTo(v.x + 68 + billow * 0.6, v.y - 140 + bob, v.x + 10, v.y - 84 + bob); g.closePath(); g.fill();
  g.strokeStyle = "rgba(122,74,52,.65)"; g.lineWidth = 3;
  g.beginPath(); g.moveTo(v.x + 10, v.y - 194 + bob); g.quadraticCurveTo(v.x + 118 + billow, v.y - 112 + bob, v.x + 10, v.y - 18 + bob); g.stroke();
  if (occupied) drawCourier(g, { x: v.x - Math.cos(a) * 44, y: v.y - Math.sin(a) * 44 - 4, face: Math.cos(a) >= 0 ? 1 : -1, moving: false, walk: 0, carrying: false }, t);
}

function roundPath(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

const NPC_COLORS = ["#c2543a", "#7a4a8c", "#4d8c4f", "#d99a35", "#2e6f8e", "#a34a6b", "#5d7c4f", "#8c5a2c"];
export function drawVillager(g, n, t) {
  const bob = Math.abs(Math.sin(n.walk)) * 4, c = NPC_COLORS[n.id % NPC_COLORS.length];
  g.fillStyle = "rgba(25,45,40,.28)"; g.beginPath(); g.ellipse(n.x, n.y + 3, 19, 8, 0, 0, TAU); g.fill();
  g.strokeStyle = "#4a4038"; g.lineWidth = 9; g.lineCap = "round";
  const sw = Math.sin(n.walk) * 11;
  g.beginPath(); g.moveTo(n.x - 5, n.y - 28 - bob); g.lineTo(n.x - 5 + sw, n.y - 2); g.stroke();
  g.beginPath(); g.moveTo(n.x + 6, n.y - 28 - bob); g.lineTo(n.x + 6 - sw, n.y - 2); g.stroke();
  g.fillStyle = c; g.beginPath();
  g.moveTo(n.x - 15, n.y - 30 - bob); g.lineTo(n.x - 11, n.y - 72 - bob); g.lineTo(n.x + 12, n.y - 72 - bob); g.lineTo(n.x + 16, n.y - 30 - bob); g.closePath(); g.fill();
  g.fillStyle = "#f0c39a"; g.beginPath(); g.arc(n.x, n.y - 84 - bob, 14, 0, TAU); g.fill();
  g.fillStyle = "#e8d29a"; g.beginPath(); g.ellipse(n.x, n.y - 94 - bob, 21, 6.5, 0, 0, TAU); g.fill(); // straw hat
  g.beginPath(); g.arc(n.x, n.y - 96 - bob, 12, Math.PI, 0); g.fill();
  if (n.chat > 0) { // speech bubble when the courier passes
    g.fillStyle = "rgba(255,250,238,.95)"; roundPath(g, n.x - 14, n.y - 142 - bob, 30, 24, 9); g.fill();
    g.beginPath(); g.moveTo(n.x - 4, n.y - 118 - bob); g.lineTo(n.x + 6, n.y - 118 - bob); g.lineTo(n.x, n.y - 106 - bob); g.closePath(); g.fill();
    g.fillStyle = "#8c5a2c"; g.font = "700 17px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("!", n.x + 1, n.y - 129 - bob);
  }
}

export function drawBirds(g, birds, t) {
  g.strokeStyle = "rgba(38,52,66,.8)"; g.lineWidth = 3.4; g.lineCap = "round";
  for (const b of birds) {
    const flap = Math.sin(t * 9 + b.phase) * 8, s = b.size;
    g.beginPath();
    g.moveTo(b.x - 16 * s, b.y - flap); g.quadraticCurveTo(b.x - 6 * s, b.y + 4, b.x, b.y);
    g.quadraticCurveTo(b.x + 6 * s, b.y + 4, b.x + 16 * s, b.y - flap); g.stroke();
  }
}

export function drawFireflies(g, flies, t, darkness) {
  if (darkness < 0.12) return;
  for (const f of flies) {
    const x = f.x + Math.sin(t * 0.7 + f.phase) * 46, y = f.y + Math.cos(t * 0.9 + f.phase * 2) * 30;
    const pulse = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.7 + f.phase));
    const glow = g.createRadialGradient(x, y, 1, x, y, 20);
    glow.addColorStop(0, `rgba(255,232,150,${0.85 * pulse * darkness})`);
    glow.addColorStop(1, "rgba(255,232,150,0)");
    g.fillStyle = glow; g.beginPath(); g.arc(x, y, 20, 0, TAU); g.fill();
  }
}

export function drawRouteBeacon(g, target, t, color = "#ffd977") {
  const pulse = (t % 1.6) / 1.6;
  g.strokeStyle = color; g.globalAlpha = 0.9 - pulse * 0.65; g.lineWidth = 6;
  g.beginPath(); g.ellipse(target.x, target.y + 10, 52 + pulse * 90, 20 + pulse * 34, 0, 0, TAU); g.stroke();
  g.globalAlpha = 1;
  const beamGrad = g.createLinearGradient(target.x, target.y - 430, target.x, target.y);
  beamGrad.addColorStop(0, "rgba(255,217,119,0)"); beamGrad.addColorStop(1, "rgba(255,217,119,.5)");
  g.fillStyle = beamGrad; g.fillRect(target.x - 17, target.y - 430, 34, 430);
  const bob = Math.sin(t * 2.6) * 9; // floating parcel marker
  g.save(); g.translate(target.x, target.y - 190 + bob); g.rotate(Math.sin(t * 2) * 0.14);
  g.fillStyle = "#b98a52"; g.fillRect(-27, -27, 54, 54);
  g.strokeStyle = "#7a5a38"; g.lineWidth = 5; g.strokeRect(-27, -27, 54, 54);
  g.beginPath(); g.moveTo(-27, 0); g.lineTo(27, 0); g.moveTo(0, -27); g.lineTo(0, 27); g.stroke();
  g.restore();
}

export function drawRouteLine(g, from, to, t) {
  const mx = (from.x + to.x) / 2, my = (from.y + to.y) / 2 - Math.hypot(to.x - from.x, to.y - from.y) * 0.12;
  g.strokeStyle = "rgba(90,58,20,.55)"; g.lineWidth = 13; g.setLineDash([10, 24]); g.lineDashOffset = -t * 90;
  g.beginPath(); g.moveTo(from.x, from.y - 20); g.quadraticCurveTo(mx, my, to.x, to.y - 30); g.stroke();
  g.strokeStyle = "rgba(255,217,119,.98)"; g.lineWidth = 8; g.lineCap = "round";
  g.setLineDash([10, 24]); g.lineDashOffset = -t * 90;
  g.beginPath(); g.moveTo(from.x, from.y - 20); g.quadraticCurveTo(mx, my, to.x, to.y - 30); g.stroke();
  g.setLineDash([]);
  const ang = Math.atan2(to.y - my, to.x - mx); // arrowhead at the destination
  g.fillStyle = "#ffd977"; g.save(); g.translate(to.x, to.y - 30); g.rotate(ang);
  g.beginPath(); g.moveTo(26, 0); g.lineTo(-14, -16); g.lineTo(-14, 16); g.closePath(); g.fill(); g.restore();
}
