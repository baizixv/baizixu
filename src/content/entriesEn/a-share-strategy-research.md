---
title: "A-share strategy research: learn not to trust a backtest first"
description: I research A-share strategies on my own. The longer I look, the clearer it becomes that the hard part is not finding a profitable equity curve, but telling real skill from a mirage made of data gaps, parameter choices and luck.
label: Quant research
status: Building
versionLabel: Research note
---

**Version**: V1.0 (research note)
**Date**: 2 January 2027
**Status**: Building

> This records the research process only. It is not investment advice, and it does not publish live positions or trading instructions.

## In the beginning

At first I just wanted to find a profitable A-share strategy. I tried a little of everything: small caps, pullbacks, weekly trend following, limit-up chasing.

Some backtests looked great. But the longer I looked at them, the less I trusted them: how much of that pretty curve came from the strategy itself?

## Two examples that made me cautious

One small-cap strategy ran both on paper and with a small amount of real money. It did not meet expectations, so I stopped it.

Another weekly trend strategy had a beautiful long-run backtest. When I did an independent check, I found that the stock universe was today’s list, delisted companies were missing, and early data was incomplete. That result could be a clue, but not evidence.

Both cases taught me the same thing. The real danger of a backtest is not losing money. It is not being able to tell whether the profit came from the strategy, from data holes, from parameter selection, or from luck.

## So I changed the way I work

I write an idea down as explicit rules, then test it with only the data that was available at the time. A good backtest only makes it a candidate. Next it has to run on paper in real time, and without enough samples I do not draw a conclusion.

Each idea is studied and recorded on its own. When a rule changes, I write down the date and the reason. Research code never places orders; real accounts and fills are kept separately.

It is slow. But at least I know whether I am studying a strategy or just studying a nice-looking curve.

## Where things stand

Most ideas are still in backtesting, data collection, or paper tracking. Only one pullback strategy has passed the admission standard for comparison across strategies. Another strategy can have a higher backtest return and still not go live because of that.

## What I have not worked out

How long does a strategy have to run before I can say it works, rather than just meeting a favourable market? How realistic do the data and trading costs need to be? Rules should not be changed casually, but what should I do when I find a real mistake?

I do not have standard answers yet. For now, the best I can do is write down the evidence behind each judgement so that my future self can check it.

**The project is not trying to answer “which strategy makes the most money.” It is trying to answer whether a trading idea can survive over the long run without fooling itself.**
