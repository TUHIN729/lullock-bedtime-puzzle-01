// scene.js — draws Lullock's one moonlit picture: a sleeping fox curled beneath a
// crescent moon, among stars, hills and fireflies. Every shape is drawn in code;
// there are no image files. The picture lives on three concentric rings, each ring
// owning one band, so turning a ring turns that band's fragments around the centre.

export const CENTER_X = 480;
export const CENTER_Y = 372;
export const RING_OUTER = 292; // sky band: stars and the crescent moon
export const RING_MIDDLE = 196; // hill band: rolling hills, a pine, fireflies
export const RING_INNER = 118; // heart band: the sleeping fox and grass

const GOLD = '#f2dfa8';
const GOLD_SOFT = '#e8d194';
const SKY_TOP = '#2c3358';
const SKY_BOTTOM = '#4a4a72';
const HILL_FAR = '#3a4066';
const HILL_NEAR = '#2e3350';
const PINE = '#232a45';
const FOX_RUST = '#b96a3e';
const FOX_RUST_DARK = '#96522e';
const FOX_CREAM = '#f0dcc0';
const FOX_NOSE = '#2c2130';
const STAR = '#e9e6ff';

// Stars by polar position (angle in degrees, radius from the centre), so each
// one sits inside the outer sky band and turns with it.
const STARS = [
  [15, 250, 1.6], [40, 275, 1.2], [70, 230, 1.8], [100, 265, 1.1], [130, 220, 1.5],
  [160, 280, 1.2], [190, 240, 1.7], [215, 265, 1.2], [245, 225, 1.4], [270, 275, 1.2],
  [300, 235, 1.0], [330, 260, 1.4], [355, 215, 1.1], [55, 205, 1.0], [125, 285, 1.2],
  [200, 210, 1.0], [285, 285, 1.3], [340, 240, 1.1],
];

const FIREFLIES = [
  [25, 168, 2.2], [75, 150, 1.8], [140, 172, 2.0], [210, 152, 1.7], [315, 165, 1.5],
];

function polar(angleDeg, radius) {
  const a = (angleDeg * Math.PI) / 180;
  return [Math.cos(a) * radius, Math.sin(a) * radius];
}

function fourPointStar(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

function drawSky(ctx, width, height) {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, SKY_TOP);
  sky.addColorStop(1, SKY_BOTTOM);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
}

// The crescent moon, high in the sky band at the top of the ring.
export function drawMoon(ctx) {
  ctx.save();
  ctx.fillStyle = GOLD_SOFT;
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.arc(0, -238, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(0, -238, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = SKY_TOP;
  ctx.beginPath();
  ctx.arc(18, -250, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawStars(ctx, brightness) {
  // A soft halo behind each star so it still reads when the scene is dark:
  // the stars are drawn after the dimming veil, so they shine through it.
  ctx.save();
  ctx.fillStyle = STAR;
  for (const [angle, radius, r] of STARS) {
    const [x, y] = polar(angle, radius);
    ctx.globalAlpha = brightness * 0.28;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = brightness;
    fourPointStar(ctx, x, y, r * 1.5);
  }
  ctx.restore();
}

// Rolling hills as a wavy ring: the far hill line and a nearer, darker one.
// Each layer is a wavy outer edge with a round inner hole, filled with 'evenodd'.
function drawHills(ctx) {
  const wavyRing = (base, amp, phaseDeg) => {
    ctx.beginPath();
    for (let deg = 0; deg <= 360; deg += 4) {
      const a = (deg * Math.PI) / 180;
      const r = base + amp * Math.sin(((deg * 3 + phaseDeg) * Math.PI) / 180);
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (deg === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.moveTo(148, 0);
    ctx.arc(0, 0, 148, 0, Math.PI * 2);
    ctx.closePath();
  };
  ctx.save();
  ctx.fillStyle = HILL_FAR;
  wavyRing(184, 12, 0);
  ctx.fill('evenodd');
  ctx.fillStyle = HILL_NEAR;
  wavyRing(166, 10, 40);
  ctx.fill('evenodd');
  ctx.restore();
}

// A small pine standing on the hill ring, to the lower left when aligned.
function drawPine(ctx) {
  const [px, py] = polar(205, 168);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate((205 * Math.PI) / 180 + Math.PI / 2);
  ctx.fillStyle = PINE;
  ctx.beginPath();
  ctx.moveTo(-16, 12);
  ctx.lineTo(0, -22);
  ctx.lineTo(16, 12);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-12, -2);
  ctx.lineTo(0, -30);
  ctx.lineTo(12, -2);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-3, 12, 6, 8);
  ctx.restore();
}

export function drawFireflies(ctx, glow) {
  // Fireflies glow after the dimming veil too, like the stars.
  ctx.save();
  ctx.fillStyle = '#ffe9a8';
  for (const [angle, radius, r] of FIREFLIES) {
    const [x, y] = polar(angle, radius);
    ctx.globalAlpha = glow * 0.3;
    ctx.beginPath();
    ctx.arc(x, y, r * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = glow;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// The sleeping fox, curled into a crescent at the heart of the picture.
export function drawFox(ctx) {
  ctx.save();
  // Tail curled around the body, cream tip tucked near the nose.
  ctx.fillStyle = FOX_RUST_DARK;
  ctx.beginPath();
  ctx.ellipse(-8, 26, 62, 26, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = FOX_CREAM;
  ctx.beginPath();
  ctx.ellipse(38, 12, 16, 10, -0.5, 0, Math.PI * 2);
  ctx.fill();
  // Body, a soft resting mound.
  ctx.fillStyle = FOX_RUST;
  ctx.beginPath();
  ctx.ellipse(0, 18, 56, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cream belly patch.
  ctx.fillStyle = FOX_CREAM;
  ctx.beginPath();
  ctx.ellipse(2, 30, 34, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head resting on the front paws, ear up, eye closed.
  ctx.fillStyle = FOX_RUST;
  ctx.beginPath();
  ctx.ellipse(52, -6, 26, 20, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(58, -24);
  ctx.lineTo(66, -42);
  ctx.lineTo(74, -22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = FOX_CREAM;
  ctx.beginPath();
  ctx.ellipse(66, -2, 12, 8, -0.3, 0, Math.PI * 2);
  ctx.fill();
  // Closed eye: one slow, quiet line.
  ctx.strokeStyle = FOX_NOSE;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(58, -10);
  ctx.quadraticCurveTo(64, -6, 70, -10);
  ctx.stroke();
  // Nose and a front paw.
  ctx.fillStyle = FOX_NOSE;
  ctx.beginPath();
  ctx.arc(76, -2, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = FOX_RUST_DARK;
  ctx.beginPath();
  ctx.ellipse(46, 34, 14, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGrass(ctx) {
  ctx.save();
  ctx.strokeStyle = '#57608a';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (const [x, y, lean] of [[-72, 52, -8], [-58, 56, 6], [84, 54, -6], [98, 58, 8], [-30, 58, -5], [30, 60, 5]]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + lean, y - 12, x + lean * 1.6, y - 18);
    ctx.stroke();
  }
  ctx.restore();
}

// One band's vivid fragments, drawn at the band's own rotation around the centre.
export function drawOuterBand(ctx) {
  drawMoon(ctx);
}

export function drawMiddleBand(ctx) {
  drawHills(ctx);
  drawPine(ctx);
}

export function drawInnerBand(ctx) {
  drawFox(ctx);
  drawGrass(ctx);
}

// A faint memory of the finished picture, so the player can see where each
// fragment belongs. Drawn unrotated, very quiet, never competing with the rings.
// The moon's home is marked with a dashed ring, not a second moon: a filled
// ghost crescent would read as two moons in the opening picture.
export function drawGhost(ctx) {
  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.translate(CENTER_X, CENTER_Y);
  drawHills(ctx);
  drawPine(ctx);
  drawFox(ctx);
  drawGrass(ctx);
  ctx.restore();
  ctx.save();
  ctx.translate(CENTER_X, CENTER_Y);
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 9]);
  ctx.beginPath();
  ctx.arc(0, -238, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// The ring guides: thin, soft circles that mark each band's edge.
export function drawRingGuides(ctx, settled) {
  ctx.save();
  ctx.translate(CENTER_X, CENTER_Y);
  const rings = [
    { r: RING_OUTER, done: settled[0] },
    { r: RING_MIDDLE, done: settled[1] },
    { r: RING_INNER, done: settled[2] },
  ];
  for (const { r, done } of rings) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = done ? 'rgba(242, 223, 168, 0.55)' : 'rgba(233, 230, 255, 0.16)';
    ctx.lineWidth = done ? 2.5 : 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawBackground(ctx, width, height) {
  drawSky(ctx, width, height);
}
