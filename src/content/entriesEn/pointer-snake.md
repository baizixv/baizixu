---
title: Pointer Snake
description: "A snake that keeps crawling toward your mouse pointer — eat the dots, grow longer. Classic or no-death mode, switchable."
label: Casual game · Canvas
---

## Rules

No arrow keys, no boost button. The head always crawls forward at a fixed speed: moving the mouse turns it toward the cursor, and when the mouse rests it keeps going in the direction it already had.

- Three golden dots sit on the field; each one adds a segment and nudges the speed up;
- The body follows the exact path the head walked, so tight turns and small circles make you touch your own body;
- Hitting a wall is not fatal — the snake bounces back inside the field and keeps crawling;
- Two modes, switchable under the field at any time:
  - **Classic (default)**: touching yourself ends the run; the overlay shows the score and Space or "Play again" restarts;
  - **No death**: touching yourself only freezes the snake in place with a badge in the corner; move the pointer to a free direction and it crawls out.

Score, length and your best run sit at the top of the page. Both the best score and the chosen mode stay in this browser and are never uploaded; switching mode restarts the round immediately.

## How to play

Move the mouse and the run starts. For a high score, lead with the cursor and loop wide around your own body — the longer and faster the snake, the more room a turn needs.

Pause with the Space key, or tap the Pause button under the field (works the same on touch).

## How it works

Plain Canvas 2D, no third-party libraries. The body is not a chain of segments chasing the previous one: every frame's head position is recorded into a trail, and the segment positions are sampled along that trail at a fixed spacing — so the body moves smoothly and never stretches when the speed changes.

The pointer only steers: while the mouse has moved within the last 260ms the head turns toward it at a capped turn rate; once the mouse rests the head stops turning and goes straight, bouncing off the walls (the tangential component is kept, the normal one flipped, plus a little jitter — so a head-on hit never reverses straight into its own tail and the same rectangle never loops forever). The head advances by `speed × time` per frame, with a capped frame delta so returning from a background tab never teleports it. The page auto-pauses when hidden.

Collision never kills directly: each frame computes the next position first, and if it would touch a body segment past the first five, the chosen mode decides — classic shows the game-over overlay, no-death undoes that step and stalls in place until the pointer leads it out. Skipping the first five segments keeps tight turns from registering as a hit.
