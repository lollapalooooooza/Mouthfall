// sketch.js — Main p5 loop

let video;
let audioMgr;
let stages;
let particles;
let items = [];
let debugMode = false;
let started = false;
let loadingMsg = 'Initializing...';

// smooth mouth tracking
let smoothMouthX = 0;
let smoothMouthY = 0;
let smoothMouthRatio = 0;

// mouth glow
let mouthGlowAlpha = 0;
let mouthGlowCol = [255, 240, 200];

function setup() {
  createCanvas(windowWidth, windowHeight);
  textFont('Helvetica, Arial, sans-serif');
  noStroke();

  stages = new StageManager();
  particles = new ParticleSystem();
  audioMgr = new AudioManager();

  // Start async initialization
  initAll();
}

async function initAll() {
  loadingMsg = 'Requesting camera...';
  video = await startCamera();
  if (!video) {
    loadingMsg = 'Camera required. Please allow camera access and refresh.';
    return;
  }

  loadingMsg = 'Loading face detection model...';
  await initFaceMesh();

  loadingMsg = 'Setting up audio (optional)...';
  await audioMgr.initMic();

  loadingMsg = '';
  started = true;
  stages.reset();
}

function draw() {
  if (!started) {
    background(0);
    fill(180);
    textAlign(CENTER, CENTER);
    textSize(16);
    text(loadingMsg, width / 2, height / 2);

    // subtle pulsing dot
    let pulse = sin(frameCount * 0.05) * 0.3 + 0.7;
    fill(255, 255, 255, pulse * 100);
    ellipse(width / 2, height / 2 + 40, 6, 6);
    return;
  }

  // Trail effect: semi-transparent black overlay
  let trailAlpha = stages.act === 3 ? 15 : 20;
  if (stages.collapsing && stages.collapsePhase >= 2) trailAlpha = 8;
  fill(0, 0, 0, trailAlpha);
  rect(0, 0, width, height);

  let t = millis() / 1000;

  // Update face tracking
  updateFaceMesh(video);

  // Smooth mouth position
  if (faceData.detected) {
    smoothMouthX = lerpVal(smoothMouthX, faceData.mouthCenter.x, 0.25);
    smoothMouthY = lerpVal(smoothMouthY, faceData.mouthCenter.y, 0.25);
    smoothMouthRatio = lerpVal(smoothMouthRatio, faceData.mouthOpenRatio, 0.3);
  } else {
    smoothMouthRatio = lerpVal(smoothMouthRatio, 0, 0.05);
  }

  let mRadius = mouthRadiusFromRatio(smoothMouthRatio);
  let mouthOpen = smoothMouthRatio > OPEN_THRESH;

  // Update audio
  audioMgr.updateRMS();
  let breathWind = audioMgr.getBreathWind();

  // Update stages
  stages.update();
  stages.updateCollapse(items);

  // Spawn items
  if (!stages.frozen && !stages.collapsing && stages.shouldDrop()) {
    let margin = 40;
    let x = random(margin, width - margin);
    items.push(new Item(x, stages.act, stages.getSpeedMult()));
  }

  // Update items
  for (let item of items) {
    if (!stages.frozen) {
      item.update(t, breathWind);
    }

    // Check catch
    if (mouthOpen && mRadius > 0 && !item.caught && !item.missed && !item.reversed) {
      if (item.checkCatch(smoothMouthX, smoothMouthY, mRadius)) {
        item.caught = true;
        stages.onCatch(item);

        // particles
        let col = color(item.glowCol[0], item.glowCol[1], item.glowCol[2]);
        particles.emit(smoothMouthX, smoothMouthY, 12 + stages.act * 4, col);

        // mouth glow
        mouthGlowAlpha = 1;
        mouthGlowCol = item.glowCol;

        // sound
        audioMgr.playCatchSound(item.type);
      }
    }
  }

  // Remove done items
  for (let i = items.length - 1; i >= 0; i--) {
    if (items[i].isDone()) items.splice(i, 1);
  }

  // Draw items
  for (let item of items) {
    item.draw(this);
  }

  // Update and draw particles
  if (!stages.frozen) {
    particles.update();
  }
  particles.draw(this);

  // Draw mouth indicator
  drawMouthIndicator(mRadius);

  // Draw feed layer (Act III)
  stages.drawFeedLayer(this, smoothMouthX, smoothMouthY);

  // Draw captions
  stages.drawCaption(this);

  // Subtle film grain (every few frames for performance)
  if (GRAIN_ON && frameCount % 3 === 0) {
    drawGrainOverlay();
  }

  // Vignette
  drawVignetteOverlay();

  // Debug overlay
  if (debugMode) {
    drawDebug();
  }
}

function drawMouthIndicator(mRadius) {
  if (!faceData.detected) return;

  // Mouth glow decay
  mouthGlowAlpha = lerpVal(mouthGlowAlpha, 0, 0.06);

  let baseAlpha = smoothMouthRatio > OPEN_THRESH ? 40 : 15;
  let glowBoost = mouthGlowAlpha * 150;

  // subtle ring at mouth
  noFill();
  let ringAlpha = baseAlpha + glowBoost;
  stroke(mouthGlowCol[0], mouthGlowCol[1], mouthGlowCol[2], ringAlpha);
  strokeWeight(1.5);
  let rSize = mRadius > 0 ? mRadius * 2 : 30;
  ellipse(smoothMouthX, smoothMouthY, rSize, rSize);

  // catch glow burst
  if (mouthGlowAlpha > 0.1) {
    noStroke();
    fill(mouthGlowCol[0], mouthGlowCol[1], mouthGlowCol[2], mouthGlowAlpha * 60);
    ellipse(smoothMouthX, smoothMouthY, rSize * 1.8, rSize * 1.8);
    fill(mouthGlowCol[0], mouthGlowCol[1], mouthGlowCol[2], mouthGlowAlpha * 25);
    ellipse(smoothMouthX, smoothMouthY, rSize * 3, rSize * 3);
  }

  noStroke();
}

function drawGrainOverlay() {
  let intensity = stages.act === 3 ? 30 : 18;
  loadPixels();
  let d = pixelDensity();
  let total = 4 * (width * d) * (height * d);
  // sparse grain for performance
  let step = 4 * 53;
  for (let i = 0; i < total; i += step) {
    let n = (Math.random() - 0.5) * intensity;
    pixels[i] = constrain(pixels[i] + n, 0, 255);
    pixels[i + 1] = constrain(pixels[i + 1] + n, 0, 255);
    pixels[i + 2] = constrain(pixels[i + 2] + n, 0, 255);
  }
  updatePixels();
}

function drawVignetteOverlay() {
  // Simple radial vignette using concentric ellipses
  let cx = width / 2;
  let cy = height / 2;
  let maxD = dist(0, 0, cx, cy);
  noStroke();
  for (let r = maxD; r > maxD * 0.55; r -= 20) {
    let a = map(r, maxD * 0.55, maxD, 0, 50);
    fill(0, 0, 0, a);
    ellipse(cx, cy, r * 2, r * 2);
  }
}

function drawDebug() {
  let x = 15, y = 20;
  let lh = 18;
  textAlign(LEFT, TOP);
  textSize(12);
  fill(0, 0, 0, 150);
  noStroke();
  rect(10, 10, 240, 200, 4);

  fill(0, 255, 100);
  text('FPS: ' + nf(frameRate(), 1, 1), x, y); y += lh;
  text('Act: ' + stages.act + (stages.collapsing ? ' [COLLAPSE]' : ''), x, y); y += lh;
  text('mouthOpen: ' + nf(smoothMouthRatio, 1, 3), x, y); y += lh;
  text('mouthCenter: ' + nf(smoothMouthX, 1, 0) + ', ' + nf(smoothMouthY, 1, 0), x, y); y += lh;
  text('faceDetected: ' + faceData.detected, x, y); y += lh;
  text('overload: ' + nf(stages.overload, 1, 3), x, y); y += lh;
  text('satiety: ' + nf(stages.satiety, 1, 3), x, y); y += lh;
  text('craving: ' + nf(stages.craving, 1, 3), x, y); y += lh;
  text('totalCaught: ' + stages.totalCaught, x, y); y += lh;
  text('items: ' + items.length + ' | particles: ' + particles.count(), x, y); y += lh;
  text('mic RMS: ' + nf(audioMgr.rms, 1, 4), x, y); y += lh;
}

function keyPressed() {
  if (key === 'd' || key === 'D') {
    debugMode = !debugMode;
  }
  if (key === 'r' || key === 'R') {
    items = [];
    particles = new ParticleSystem();
    stages.reset();
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
