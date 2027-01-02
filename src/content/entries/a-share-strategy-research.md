---
kind: idea
title: "A 股策略研究"
version: V1.0
versionLabel: 研究状态汇总
description: 按编号记录目前已测试的 A 股策略：哪些保留为研究标杆，哪些淘汰本版，哪些还值得继续看。
date: 2027-01-02
status: 实现中
tag: 量化研究
color: blue
featured: false
---

**版本**：V1.0（研究状态汇总）
**日期**：2027 年 1 月 2 日
**状态**：实现中

> 只记录研究过程和当前结论，不构成投资建议。

项目从 2026 年 7 月开始，最早研究小市值和回调策略。后来方式逐渐变成：保留少数主线，同时在历史上批量初筛新想法，达不到标准就淘汰。

目前回调策略是唯一通过跨策略准入门槛的方向；小市值策略在小资金实盘运行一段时间后暂停。下面是截至 2027 年 1 月 2 日的研究状态汇总。

## 目前研究排行榜

以下是研究状态汇总，并非不同数据口径下的正式收益排名。

<table class="idea-ranking-table">
  <thead>
    <tr><th>编号</th><th>策略</th><th>当前结论</th></tr>
  </thead>
  <tbody>
    <tr><td class="idea-ranking-id">S00</td><td>WMACD 周线趋势</td><td><span class="ranking-status ranking-keep"><span class="ranking-dot" aria-hidden="true"></span>保留研究标杆</span></td></tr>
    <tr><td class="idea-ranking-id">S01</td><td>沪深300均线择时</td><td><span class="ranking-status ranking-reject"><span class="ranking-dot" aria-hidden="true"></span>淘汰本版</span></td></tr>
    <tr><td class="idea-ranking-id">S02</td><td>沪深300通道突破</td><td><span class="ranking-status ranking-reject"><span class="ranking-dot" aria-hidden="true"></span>淘汰本版</span></td></tr>
    <tr><td class="idea-ranking-id">S03</td><td>沪深300超跌反弹</td><td><span class="ranking-status ranking-reject"><span class="ranking-dot" aria-hidden="true"></span>淘汰本版</span></td></tr>
    <tr><td class="idea-ranking-id">S04</td><td>强势缩量回调</td><td><span class="ranking-status ranking-reject"><span class="ranking-dot" aria-hidden="true"></span>淘汰本版</span></td></tr>
    <tr><td class="idea-ranking-id">S05</td><td>长期横盘突破</td><td><span class="ranking-status ranking-idea"><span class="ranking-dot" aria-hidden="true"></span>保留思路</span></td></tr>
    <tr><td class="idea-ranking-id">S06</td><td>相对强度动量</td><td><span class="ranking-status ranking-reject"><span class="ranking-dot" aria-hidden="true"></span>淘汰本版</span></td></tr>
    <tr><td class="idea-ranking-id">S07</td><td>短期超跌反弹</td><td><span class="ranking-status ranking-reject"><span class="ranking-dot" aria-hidden="true"></span>淘汰本版</span></td></tr>
    <tr><td class="idea-ranking-id">S08</td><td>RSI 极度超卖</td><td><span class="ranking-status ranking-reject"><span class="ranking-dot" aria-hidden="true"></span>淘汰本版</span></td></tr>
    <tr><td class="idea-ranking-id">S09</td><td>上升趋势深回调</td><td><span class="ranking-status ranking-reject"><span class="ranking-dot" aria-hidden="true"></span>淘汰本版</span></td></tr>
    <tr><td class="idea-ranking-id">S10</td><td>布林线下轨反弹</td><td><span class="ranking-status ranking-idea"><span class="ranking-dot" aria-hidden="true"></span>保留思路</span></td></tr>
  </tbody>
</table>

2027 年 1 月 2 日还做了一组趋势退出配对初筛（S11–S15），五组均未晋级，没有进入这张排行榜。
