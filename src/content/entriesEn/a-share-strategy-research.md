---
title: "A-share strategy research"
description: A long-running A-share strategy research project that uses backtests, paper tracking and small live accounts to find out which trading ideas actually work.
label: Quant research
status: Building
versionLabel: Project summary
---

**Version**: V1.0 (project summary)
**Date**: 2 January 2027
**Status**: Building

> A record of the research process only. This is not investment advice.

## What this is

A long-running A-share strategy research project. I write trading ideas down as rules, test them on historical data, then track them on paper in real time. Only strategies that pass validation are considered for real money.

The project started in July 2026 and is still running. After each market close, scripts update prices, test candidates, and reconcile positions and trades. I also go back regularly to check which of my judgements have been falsified.

## Four concrete findings

### A backtest can look good for the wrong reasons

A weekly trend strategy had a beautiful long-run equity curve. An independent check showed that the stock universe was today’s list, delisted companies were missing, and early data was incomplete. That result is a clue, not evidence.

### A high win rate can still be dangerous

In one live sample of a small-cap strategy, about 70% of trading days were up days. But the average down day lost almost twice as much as the average up day gained. Many small wins, a few large losses. Looking only at the win rate would make it seem much safer than it is.

### Sometimes “slow” is not the strategy’s fault

I once thought a strategy made money too slowly. With the account size at the time, even a 25% annual return was only about 2,000 yuan a year, or a little over 100 yuan a month. The absolute amount of profit is limited by capital first.

### Some intuitive “improvements” have negative expectancy

I wanted to dodge down days by selling in the morning and buying back at the close. The data showed that this only works if you already know the day will fall. Signals available at the open predicted a down day with 40–45% accuracy; the break-even level was 62.6%. The idea stayed on paper.

## Where the research stands

Current and past directions include small caps, pullbacks, weekly trend following, and limit-up chasing. Each direction is recorded and evaluated on its own; results are never mixed together.

Most are still in backtesting, data collection, or paper tracking. Only one pullback strategy has passed the threshold for comparison across strategies. Another strategy can have a higher return in one period and still not go live because of that. Research code never talks to a broker; real accounts and fills are recorded separately.

## What comes next

I want to do a few concrete things: fill in delisted companies and the actual historical constituents, collect longer paper records for the priority strategies, count trading costs and slippage more honestly, and then look back at which judgements were wrong from the start.

In the end, the project should leave behind more than a set of parameters: a record that can be checked later — what was tried, what was abandoned, and what is still being tested.
