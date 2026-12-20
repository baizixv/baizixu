---
title: Pointer Snake
description: "A snake that keeps crawling toward your mouse pointer — eat the dots, grow longer, grab timed items: ×10, boost, slow and a mystery box. Rule and speed modes are switchable."
label: Casual game · Canvas
---

## Rules

No arrow keys, no boost button. The head always crawls forward at a fixed speed: moving the mouse turns it toward the cursor, and when the mouse rests it keeps going in the direction it already had.

- Three golden dots sit on the field; each one adds a segment and nudges the speed up;
- Every 9–14 seconds one timed special item appears; it blinks and vanishes after 10s:
  - **×10 dot**: +10 points and +2 segments;
  - **Boost** (orange bolt): ×1.45 speed and double points for 8s;
  - **Slow** (blue snowflake): ×0.65 speed for 8s, handy on a long snake;
  - **Mystery box** (white question mark): equally likely to give +15 points, a 6s boost, a 6s slow, or −4 segments;
  - boost and slow cancel each other, and active effects count down under the field;
- The body follows the exact path the head walked, so tight turns and small circles make you touch your own body;
- Hitting a wall is not fatal — the snake bounces back inside the field and keeps crawling;
- Two rules, switchable under the field at any time:
  - **Classic (default)**: touching yourself ends the run; the overlay shows the score and Space or "Play again" restarts;
  - **No death**: touching yourself only freezes the snake in place with a badge in the corner; move the pointer to a free direction or hit Reset;
- Three speed modes (same place under the field):
  - **Constant**: 165 px/s the whole run, never speeds up;
  - **Classic (default)**: starts at 165 px/s, +5 px/s per point, capped at 400;
  - **Fast**: starts at 245 px/s, +8 px/s per point, capped at 520;
  - boost and slow items still multiply whichever base speed is active.

Score, length and your best run sit at the top of the page. The best score, chosen rule and speed mode all stay in this browser and are never uploaded; switching the rule restarts the round immediately, switching speed applies on the spot without clearing the score.

## How to play

Move the mouse and the run starts. For a high score, lead with the cursor and loop wide around your own body — the longer and faster the snake, the more room a turn needs.

Pause with the Space key. Stuck inside your own body or want a fresh run? Hit Reset (or press R) to restart the round immediately.

## How it works

Plain Canvas 2D, no third-party libraries. The body is not a chain of segments chasing the previous one: every frame's head position is recorded into a trail, and the segment positions are sampled along that trail at a fixed spacing — so the body moves smoothly and never stretches when the speed changes.

Items and effects are settled separately: each kind (dot, ×10, boost, slow, box) has its own radius and payout constants in `pointer-snake-items.ts`, the payout logic lives in `pointer-snake-effects.ts`, and the main loop only handles collisions and timers. Effect countdowns run on the game clock, so pausing or switching tabs does not burn them away.

The pointer only steers: while the mouse has moved within the last 260ms the head turns toward it at a capped turn rate; once the mouse rests the head stops turning and goes straight, bouncing off the walls (the tangential component is kept, the normal one flipped, plus a little jitter — so a head-on hit never reverses straight into its own tail and the same rectangle never loops forever). The head advances by `speed × time` per frame, with a capped frame delta so returning from a background tab never teleports it. The page auto-pauses when hidden.

Collision never kills directly: each frame computes the next position first, and if it would touch a body segment past the first five, the chosen mode decides — classic shows the game-over overlay, no-death undoes that step and stalls in place until the pointer leads it out. Skipping the first five segments keeps tight turns from registering as a hit.
