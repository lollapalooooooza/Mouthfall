# Mouthfall / 天上掉馅饼

An absurd-poetic interactive browser installation where you open your mouth to catch falling items. The experience evolves from gentle feeding into algorithmic overwhelm—a critique of desire, consumption, and being consumed.

## How to Run

This project requires a local server (for camera/mic access over HTTPS or localhost):

```bash
# Python 3
python -m http.server 8000

# Node.js
npx serve .

# Or any other local server
```

Then open `http://localhost:8000` in Chrome or Edge (best MediaPipe support).

## Permissions

- **Camera** (required): Used for face tracking via MediaPipe FaceLandmarker. Your video is processed locally—nothing is sent to any server.
- **Microphone** (optional): If granted, blowing into the mic creates a gentle "breath wind" that pushes nearby items. The piece works fully without mic access.

## Controls

| Key | Action |
|-----|--------|
| `D` | Toggle debug overlay (FPS, meters, face data) |
| `R` | Reset to Act I |

## Structure

The experience unfolds in three acts:

1. **Gift** — Gentle foods fall. Catching feels warm and rewarding.
2. **Feed** — Items accelerate and diversify into "concept items" (likes, notifications, badges).
3. **Overflow** — The system becomes oppressive. Hard objects, ad fragments, and metrics overlay your face. The feed consumes you.

When overwhelm peaks, everything freezes, then reverses upward—leaving a single line of text before the cycle begins again.

## Artist Statement

We open our mouths and the algorithm learns what to drop.
First it feeds us sweetness, then engagement, then noise.
The mouth that once chose now only receives.
This piece asks: at what point does the act of consuming
become the act of being consumed?
When you catch everything, you become the feed.

*天上掉馅饼 — "Pies fall from the sky," a Chinese idiom for impossible good fortune.*
