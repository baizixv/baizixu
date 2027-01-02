---
title: "A-share strategy research: putting trading ideas inside falsifiable experiments"
description: A research-first A-share strategy system that uses frozen rules, point-in-time data, two-level competition and paper-forward records to find trading logic worth keeping.
label: Quant research
status: Building
versionLabel: Research system summary
---

**Version**: V1.0 (research system summary)
**Date**: 2 January 2027
**Status**: Building

> This project is for strategy research and paper-forward observation only. It is not investment advice, and it does not publish live positions or trading instructions.

## One-line definition

A research-first A-share strategy project: each trading idea is broken into a reproducible strategy family, compared inside the family and across families under the same rules, and then judged by forward-looking records before it can enter live deployment.

## Origin

The project began with the M5 / M5N small-cap strategies and the limit-pullback family. Over time, the hard part stopped being “write a rule that makes money in a backtest” and became: how do we keep data timing, execution assumptions, out-of-sample checks and rule changes from being rewritten by hindsight?

So the focus slowly moved toward infrastructure. Today it is closer to a strategy laboratory and an evidence system than to a set of parameters or a few equity curves.

## Core principles

- **Point-in-time data**: use only what was knowable at the time; never backfill history with today’s constituents or share counts.
- **Frozen rules**: every change carries a date, an effective boundary and a version snapshot. Executed trades and existing records are not rewritten.
- **Controls and falsification**: establish a control arm before adding variants; do not change rules from one or two cases.
- **Two-level competition**: execution models compete inside a strategy family; families that pass the eligibility gate then compete across families each week.
- **Forward validation**: backtests select candidates. Whether a family can be upgraded depends on out-of-sample and paper-forward records.
- **Research does not place orders**: research tools never touch a broker or send orders. Future application layers consume versioned exports and keep a human confirmation boundary.
- **Name the limits**: slippage, capacity, data revisions, survivorship bias and PIT gaps are stated openly; estimates are not presented as facts.

## Current structure

- `limit-pullback`: the only strategy family that has passed the cross-family eligibility gate.
- `m5 / m5n`, `l1`, `i1`, `daban`: independent research or observation-stage families.
- `r1-hv`, `hv5`: paper proposals and research archives.
- `wmacd-trend`: a weekly-MACD trend family currently going through multi-version backtests, independent audits and forward validation; rules are not frozen and no live money is attached.

## What already exists

- A daily after-close review chain: market snapshots, candidate screening, holdings reports, and checks against orders and ledgers.
- Strategy versions and experiment records: rule files, parameter variants, backtest reports and independent reviews.
- Shadow experiments and cross-family competition: model rankings inside a family, the eligibility gate, and weekly deployment decisions.
- Research contract tests: data timing, output consistency and report checks, so a result that only “looks right” cannot slip through.

## Next steps

1. Complete point-in-time data, slippage and capacity stress tests for `wmacd-trend`, plus at least 8–12 weeks (or 20 trades) of paper-forward observation.
2. Bring more strategy families through the same evidence gate rather than judging them by short-term returns.
3. Keep research and live deployment separate: accounts, fills and rule decisions never share one narrative.
4. Once the interface is stable, connect versioned research outputs to applications while keeping human confirmation.

## In one sentence

The project is not trying to find out which equity curve looks best. It is trying to answer: inside a process that never peeks at the future, allows failure, and stays reproducible and auditable, which trading logic actually deserves to be kept?
