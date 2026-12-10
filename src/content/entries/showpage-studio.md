---
kind: project
title: Showpage Studio / 展示页生产线
description: 把手工写的展示页，变成可管理、可校验、可批量生成的一条流水线。
date: 2026-12-10
label: 产品系统 · PWA / 小程序
visual: showpage
image: /assets/project-showpage.svg
url: https://showpage-demo1.vercel.app
---

## 项目简介

这类页面长得都差不多：首屏品牌大图、分类入口、按日期的商品动态流、商品弹窗画廊、收藏清单、WhatsApp / 微信询单、多语言界面。高端时装目录、精品买手店、代购展示页，本质是同一个模板换皮。

手工写一遍很快，写到第五个就开始重复劳动：改一个商品要翻三个文件，改主题色要全局搜一遍，发版靠肉眼比对。

所以这个项目分两半：先手工写一个**参考实现**把版式和交互钉死，再把它拆成一条**生产线**——内容存在 `manifest.json` 里，管理端改内容，生成器出静态页，人只做判断。

## 两个仓库

**`showpage-demo1` — 参考实现（纯静态）**

一个受高端时装目录启发的展示站，纯 HTML / CSS / JavaScript，无构建步骤、无依赖，`python3 -m http.server` 就能跑。它把要做的所有事情都做齐了：

- 首页品牌大图、滚动字带、分类编辑卡片、New Arrivals 横向列表、客户评价；
- 商品动态流：日期时间轴 + 多图拼贴卡片，支持「全部 / 新品 / 视频 / 图片」筛选，三种版式切换；
- 商品弹窗：多图画廊（含视频）、缩略图、键盘与滑动切换、图片下载、相关推荐；
- 实时搜索名称、系列、货号、分类（输入 `13045`、`Prada`、`bag` 都能命中）；
- 收藏清单写 localStorage，一键生成 WhatsApp 询单消息；
- 19 种语言，界面、分类、评价、商品描述、规格全部可切换，阿拉伯语自动 RTL；
- 320px 手机到 1920px 桌面响应式，深链 `#p03` 直接打开对应商品。

没有后端、购物车、支付或登录——「展示 + 询单」的目录模式就该是这样。已部署在 Vercel。

**`showpage-app` — 生产线（pnpm + turbo monorepo）**

把上面那套页面变成「可管理、可校验、可批量生成」的产品：

| 包 | 职责 |
| --- | --- |
| `apps/admin` | Taro 4 + React 18 管理端，一套代码出 H5 / PWA 和微信小程序：登录、总览、商品列表与编辑、素材库、站点设置、原生预览、检查更新 |
| `packages/shared` | 领域模型 + zod 校验 + 完整度指标 + 演示数据 + 仓库接口，整个系统唯一的「真理」 |
| `packages/api-client` | mock / http 双传输层，切换只改一个环境变量，页面代码不感知 |
| `packages/generator` | `renderSite(manifest)` → 纯静态站（HTML / CSS / 原生 JS），可以 `file://` 直接打开 |
| `apps/api` | Hono + JWT 的真实后端，JSON 文件库、集合仓库、图片处理、workflow |
| `server/mock` | 零依赖 mock 服务，和真实后端共用同一套契约 |
| `agent/showpage-producer` | 生产展示页的专用 agent：收料 → brief → 写 manifest，CLI 负责校验、渲染、素材落地和 `report.md` |

## 一条内容链路

```
管理端（PWA / 小程序）        agent（showpage-producer）
   │ 编辑商品 / 素材 / 主题          │ 收料 → brief → 写 manifest
   ▼                                ▼
manifest.json ─────────────────► generator
   ▲（唯一事实来源）                 │ 渲染 + 校验 + 下载素材
   │                                 ▼
本地存储 / 后端 API            dist/ 静态站（index.html + assets + media）
```

一次发布：改内容 → 每次写入返回新的全量 site → 重新校验 → 校验 error 归零才允许发布 → 导出 manifest（过滤草稿、裁剪未引用素材）→ 渲染成静态站 → 丢给 Vercel 或任意对象存储。

## 几个关键取舍

- **全量快照，不做分散资源表。** 展示页只有几百个商品，一个 `ShowcaseSite` 快照让生成器、预览、撤销都变简单；代价是并发写会互相覆盖，只靠 `revision` 做冲突提示，不做合并。
- **生成器输出纯静态页而不是 React SSR。** 展示页要能丢到任何地方，甚至 `file://` 双击打开；代价是生成器里的 CSS / JS 是字符串，改起来没有组件舒服。
- **两端共用 manifest，不共用组件。** 管理端是原生、生成页是 HTML，形态差别太大，共享数据结构就够了；预览页是「近似」，不是像素级。
- **管理端不引 UI 库。** 包体、小程序样式限制、视觉一致性，手写更省事。
- **模型不许手写 HTML，CLI 不许编内容。** agent 的判断题交给人写的 `AGENT.md` 和 prompts，事实题交给 `produce.mjs`（seed / validate / build，退出码 + `report.md`），两边的接缝就是 `manifest.json`。

## 当前状态

MVP 已跑通：参考实现公网可访问，管理端能改内容并发布，生成器能从 manifest 产出可部署的静态站，agent 能做「给一堆图和卖点 → 出一个能上线的展示页」。下一步是把真实客户素材跑一遍完整链路，再补部署与多站点管理。
