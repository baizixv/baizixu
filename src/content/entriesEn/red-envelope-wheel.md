---
title: Red Envelope Wheel
description: "A Lunar New Year wheel for handing out red envelopes: ten amounts from 5 to 300 yuan plus one 'no prize' wedge, split into 11 equal slices and shuffled once when the page loads."
label: New Year prop · Lucky wheel
status: Live
---

## How to play

Click the wheel itself or press the Spin button below: it spins fast at first, slows down gradually, and wherever the pointer stops is your draw for this round:

- Ten amounts: 5, 10, 20, 30, 50, 66, 88, 100, 150 and 300 yuan
- One "no prize" wedge

The wheel is split into 11 equal wedges, one prize each. Winning an amount adds to the running tally on the page (spins, wins, total amount); a "no prize" draw only increments the spin count.

## Order and odds

The eleven prizes are shuffled at random once when the page loads, and that order stays the same for the rest of the visit — the wheel is not reshuffled before each spin.

The outcome is first chosen by a uniform random number and then mapped to a wheel rotation, so the pointer lands on every wedge with probability **1/11 ≈ 9.09%**. All ten amounts and the "no prize" wedge are equally likely — the size of the amount is just festive flavour, not a lower chance.

## Implementation

The wheel is drawn with Canvas (every wedge and label generated locally), the spin is animated with a CSS transition, and the prizes are shuffled once on page load with Fisher–Yates. Totals are stored only in the browser's localStorage; nothing is uploaded. When the system requests reduced motion, the spin is shortened. The wheel is a small prop for handing out New Year red envelopes: the amounts and the odds are public, and whatever it lands on is the envelope you give.
