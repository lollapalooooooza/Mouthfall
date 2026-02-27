// utils.js — helpers

const OPEN_THRESH = 0.22;
const MOUTH_RADIUS_MIN = 25;
const MOUTH_RADIUS_MAX = 60;
const GRAIN_ON = true;

function lerpVal(a, b, t) {
  return a + (b - a) * t;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuad(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function mouthRadiusFromRatio(ratio) {
  if (ratio < OPEN_THRESH) return 0;
  let t = constrain(map(ratio, OPEN_THRESH, 0.45, 0, 1), 0, 1);
  return lerpVal(MOUTH_RADIUS_MIN, MOUTH_RADIUS_MAX, t);
}

function softGlow(pg, x, y, r, col, layers) {
  layers = layers || 4;
  for (let i = layers; i >= 1; i--) {
    let a = map(i, 1, layers, 180, 20);
    let sz = r * map(i, 1, layers, 1, 2.8);
    pg.noStroke();
    pg.fill(red(col), green(col), blue(col), a);
    pg.ellipse(x, y, sz, sz);
  }
}

function drawFilmGrain(pg, intensity) {
  if (!GRAIN_ON) return;
  pg.loadPixels();
  let d = pg.pixelDensity();
  let total = 4 * (pg.width * d) * (pg.height * d);
  for (let i = 0; i < total; i += 4 * 37) {
    let noise = (Math.random() - 0.5) * intensity;
    pg.pixels[i] = constrain(pg.pixels[i] + noise, 0, 255);
    pg.pixels[i + 1] = constrain(pg.pixels[i + 1] + noise, 0, 255);
    pg.pixels[i + 2] = constrain(pg.pixels[i + 2] + noise, 0, 255);
  }
  pg.updatePixels();
}

function drawVignette(pg) {
  let cx = pg.width / 2;
  let cy = pg.height / 2;
  let maxR = dist(0, 0, cx, cy);
  pg.noStroke();
  for (let r = maxR; r > maxR * 0.4; r -= 8) {
    let a = map(r, maxR * 0.4, maxR, 0, 80);
    pg.fill(0, 0, 0, a);
    pg.ellipse(cx, cy, r * 2, r * 2);
  }
}

// Simple perlin-ish wind field
function windAt(x, y, t) {
  let wx = 0.4 * Math.sin(x * 0.003 + t * 0.5) + 0.2 * Math.cos(y * 0.005 + t * 0.3);
  let wy = 0.1 * Math.sin(y * 0.004 + t * 0.2);
  return { x: wx, y: wy };
}
