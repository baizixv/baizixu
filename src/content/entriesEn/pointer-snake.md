---
title: Pointer Snake
description: A snake that keeps crawling toward your mouse pointer — eat the dots, get longer and faster. No keyboard, two idle minutes.
label: Casual game · Canvas
---

## Rules

No arrow keys, no boost button. The head keeps crawling toward the pointer at a fixed speed: wherever you leave the cursor is where it goes. Stop moving and the snake settles right under the cursor.

- Three golden dots sit on the field; each one adds a segment and nudges the speed up;
- The body follows the exact path the head walked, so tight turns and small circles make you bite your own tail;
- Walls do not kill — the field is bounded and the head is clamped inside it;
- The only way to lose is biting yourself, and you can restart immediately.

Score, length and your best run sit at the top of the page. The best score stays in this browser and is never uploaded.

## How to play

Move the mouse and the run starts. For a high score, lead with the cursor and loop wide around your own body — the longer and faster the snake, the more room a turn needs.

Touch works the same way on phones and tablets (pointer events, one code path for desktop and touch), and Space pauses at any time.

## How it works

Plain Canvas 2D, no third-party libraries. The body is not a chain of segments chasing the previous one: every frame's head position is recorded into a trail, and the segment positions are sampled along that trail at a fixed spacing — so the body moves smoothly and never stretches when the speed changes.

The pointer only sets the direction; the head advances by `speed × time` per frame, with a capped frame delta so returning from a background tab never teleports it. The page auto-pauses when hidden. Collision only tests the head against the body, skipping the first five segments so tight turns do not register as a bite.
