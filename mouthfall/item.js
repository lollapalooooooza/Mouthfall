// item.js — Falling items with types and cinematic rendering

const ItemType = {
  FOOD: 'FOOD',
  CONCEPT: 'CONCEPT',
  HARD: 'HARD',
  CONTENT: 'CONTENT'
};

// Item definitions per type
const FOOD_ITEMS = [
  { name: '🍩', label: 'donut', calories: 0.08, signalNoise: 0.0, glow: [255, 200, 130] },
  { name: '🍜', label: 'ramen', calories: 0.10, signalNoise: 0.0, glow: [255, 230, 180] },
  { name: '🍑', label: 'peach', calories: 0.06, signalNoise: 0.0, glow: [255, 180, 160] },
  { name: '🥟', label: 'dumpling', calories: 0.09, signalNoise: 0.0, glow: [255, 240, 200] },
  { name: '🍰', label: 'cake', calories: 0.07, signalNoise: 0.0, glow: [255, 200, 200] },
  { name: '🍇', label: 'grape', calories: 0.05, signalNoise: 0.0, glow: [200, 160, 255] },
  { name: '🧁', label: 'cupcake', calories: 0.07, signalNoise: 0.0, glow: [255, 180, 210] },
];

const CONCEPT_ITEMS = [
  { name: '♡', label: 'heart', calories: 0.02, signalNoise: 0.15, glow: [255, 80, 100] },
  { name: '●', label: 'notif', calories: 0.01, signalNoise: 0.18, glow: [255, 60, 60] },
  { name: '★', label: 'star', calories: 0.01, signalNoise: 0.12, glow: [255, 220, 80] },
  { name: '¢', label: 'coin', calories: 0.02, signalNoise: 0.14, glow: [255, 200, 60] },
  { name: 'NEW', label: 'badge', calories: 0.01, signalNoise: 0.20, glow: [80, 200, 255] },
  { name: '+1', label: 'like', calories: 0.01, signalNoise: 0.16, glow: [100, 255, 160] },
];

const HARD_ITEMS = [
  { name: '⬡', label: 'metal', calories: 0.03, signalNoise: 0.25, glow: [160, 170, 180] },
  { name: '■', label: 'stone', calories: 0.02, signalNoise: 0.22, glow: [130, 130, 140] },
  { name: '▬', label: 'receipt', calories: 0.01, signalNoise: 0.20, glow: [200, 200, 190] },
];

const CONTENT_ITEMS = [
  { name: '😂', label: 'emoji', calories: 0.01, signalNoise: 0.28, glow: [255, 220, 100] },
  { name: 'BUY', label: 'ad', calories: 0.01, signalNoise: 0.30, glow: [255, 100, 60] },
  { name: 'SALE', label: 'ad2', calories: 0.01, signalNoise: 0.28, glow: [255, 60, 120] },
  { name: '👀', label: 'eyes', calories: 0.01, signalNoise: 0.22, glow: [180, 180, 255] },
  { name: 'FREE', label: 'free', calories: 0.01, signalNoise: 0.32, glow: [100, 255, 100] },
  { name: '🔥', label: 'fire', calories: 0.01, signalNoise: 0.26, glow: [255, 140, 40] },
  { name: 'CLICK', label: 'click', calories: 0.01, signalNoise: 0.30, glow: [255, 80, 200] },
  { name: '💯', label: '100', calories: 0.01, signalNoise: 0.24, glow: [255, 60, 60] },
];

function randomItemDef(act) {
  if (act === 1) {
    return { type: ItemType.FOOD, def: random(FOOD_ITEMS) };
  } else if (act === 2) {
    let r = random();
    if (r < 0.45) return { type: ItemType.FOOD, def: random(FOOD_ITEMS) };
    else return { type: ItemType.CONCEPT, def: random(CONCEPT_ITEMS) };
  } else {
    let r = random();
    if (r < 0.2) return { type: ItemType.FOOD, def: random(FOOD_ITEMS) };
    else if (r < 0.4) return { type: ItemType.CONCEPT, def: random(CONCEPT_ITEMS) };
    else if (r < 0.6) return { type: ItemType.HARD, def: random(HARD_ITEMS) };
    else return { type: ItemType.CONTENT, def: random(CONTENT_ITEMS) };
  }
}

class Item {
  constructor(x, act, speedMult) {
    let info = randomItemDef(act);
    this.type = info.type;
    this.def = info.def;
    this.x = x;
    this.y = -30;
    this.baseSize = act === 3 ? random(22, 38) : random(18, 28);
    this.size = this.baseSize;
    this.vx = random(-0.3, 0.3);
    this.vy = random(0.8, 1.5) * (speedMult || 1);
    this.gravity = 0.02 + (act - 1) * 0.01;
    this.phase = random(TWO_PI);
    this.wobbleAmp = random(0.3, 0.8);
    this.wobbleFreq = random(0.02, 0.05);
    this.alpha = 255;
    this.caught = false;
    this.missed = false;
    this.trail = [];
    this.maxTrail = 6;
    this.glowCol = this.def.glow;
    this.born = millis();
    // for collapse reversal
    this.reversed = false;
  }

  update(t, breathWind) {
    if (this.caught) return;

    if (this.reversed) {
      this.vy -= 0.15;
      this.y += this.vy;
      this.alpha -= 2;
      return;
    }

    let w = windAt(this.x, this.y, t);
    this.vx += w.x * 0.05;
    if (breathWind) this.vx += breathWind * 0.3;
    this.vy += this.gravity;

    // wobble
    this.x += this.vx + Math.sin(this.phase + t * this.wobbleFreq * 60) * this.wobbleAmp;
    this.y += this.vy + w.y;

    // clamp x
    this.x = constrain(this.x, 10, width - 10);

    // trail
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > this.maxTrail) this.trail.shift();

    // missed
    if (this.y > height + 40) {
      this.missed = true;
    }
  }

  draw(pg) {
    if (this.caught) return;
    let a = this.alpha;
    if (a <= 0) return;

    // draw trail
    for (let i = 0; i < this.trail.length; i++) {
      let t = this.trail[i];
      let ta = map(i, 0, this.trail.length, 10, 50) * (a / 255);
      pg.noStroke();
      pg.fill(this.glowCol[0], this.glowCol[1], this.glowCol[2], ta);
      let ts = this.size * map(i, 0, this.trail.length, 0.3, 0.8);
      pg.ellipse(t.x, t.y, ts, ts);
    }

    // outer glow layers
    for (let layer = 3; layer >= 1; layer--) {
      let la = map(layer, 1, 3, a * 0.6, a * 0.08);
      let ls = this.size * map(layer, 1, 3, 1, 3);
      pg.noStroke();
      pg.fill(this.glowCol[0], this.glowCol[1], this.glowCol[2], la);
      pg.ellipse(this.x, this.y, ls, ls);
    }

    // core symbol
    pg.textAlign(CENTER, CENTER);
    pg.textSize(this.size * 0.7);
    pg.fill(255, 255, 255, a * 0.95);
    pg.text(this.def.name, this.x, this.y);
  }

  checkCatch(mx, my, mRadius) {
    if (this.caught || this.missed || this.reversed) return false;
    let d = dist(this.x, this.y, mx, my);
    return d < mRadius + this.size * 0.5;
  }

  reverse() {
    this.reversed = true;
    this.vy = -abs(this.vy) * 2 - random(1, 4);
    this.vx = random(-2, 2);
  }

  isDone() {
    if (this.caught) return true;
    if (this.missed) return true;
    if (this.reversed && (this.y < -80 || this.alpha <= 0)) return true;
    return false;
  }
}
