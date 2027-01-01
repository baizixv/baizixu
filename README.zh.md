# 白子诩 · 个人实验场

[中文](README.zh.md) · [English](README.md)

当前版本使用 Astro + TypeScript + Markdown Content Collections，适合长期维护文章、项目、工具和收藏内容。

> 工程维护规则、目录职责、模块化约定和验证流程统一记录在 [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)。

## 本地开发

```bash
npm install
npm run dev
```

然后访问终端显示的本地地址。常用命令：

```bash
npm run check             # Astro 类型检查
npm run check:structure   # 检查源文件是否超过 300 行
npm run build             # 结构检查 + 类型检查 + 生成 dist/ 静态文件
npm run preview           # 预览构建产物
```

## 目录结构

- `src/content/entries/`：文章、日志、知乎收藏、想法、项目、工具、游戏、收藏的中文 Markdown 内容。新增文件即可进入页面。
- `src/content/entriesEn/`：与中文条目同名的英文译文，缺失时自动回退中文。
- `src/i18n/`：多语言词典入口（`ui.ts`，中英文分别维护在 `zh.ts` / `en.ts`）与路径/翻译助手（`utils.ts`）。
- `src/pages/`：首页、文章/项目/游戏/想法列表、关于页和详情页路由；英文版本位于 `src/pages/en/`。
- `src/components/sections/`：首页舞台里的各内容面板（现在、项目、游戏、媒体、工具、外链、文章、日志、想法、关于）。
- `src/components/shared/`：跨页面复用的通用组件（氛围背景、桌面左侧 / 移动底部 dock、Footer、ClosingCta、联系我弹窗、文章/知乎分区切换条）。
- `src/components/pages/`：中英路由共用的页面组件。
- `src/scripts/`：全局交互脚本（site 氛围/弹窗、ambient 流萤背景、search 站内搜索、pwa 安装）。
- `src/scripts/pages/`：绑定具体页面的工具/游戏脚本。
- `src/styles/global.css`：全局样式入口，只负责按顺序导入 CSS 模块。
- `src/styles/modules/`：01-30 为结构层（基础、内容区、独立工具、游戏、页面和旧响应式），31-50 为沉浸主题层（氛围、壳层、舞台、卡片、内页、独立游戏与工具工作台），51-57 为响应式与日志/知乎专栏样式；文件名前缀数字即导入顺序，每个文件不超过 300 行。
- `src/data/themes.ts`：氛围主题配置（id / 名称 / 描述），四套氛围共用同一布局，只切换背景、光晕与强调色。
- `src/data/navigation.ts`：首页面板与 dock 导航的唯一配置；新增面板时在这里登记。
- `src/lib/`：跨功能复用的浏览器工具，例如防御性 localStorage 读写。
- `scripts/check-file-limits.mjs`：构建前执行的源文件行数检查。
- `public/assets/`：本地 Logo、favicon、原创氛围背景、首页插画和项目封面。
- `scripts/generate_assets.py`：使用 Pillow 重新生成整套网站图形资源。
- `scripts/generate_ambient.py`：生成四套 1920×1200 原创深夜森林氛围背景（需系统 Python 的 Pillow + numpy）。

游戏与工具相关的文件：

- `src/pages/games/`：游戏列表、游戏详情页和自托管人类基准测试。
- `src/pages/tools/`：Tiny Tools 集合、在线工具目录和独立工具页面。
- `src/scripts/pages/tiny-tools.ts`：Tiny Tools 的时间戳、Base64、MD5、颜色值和 JSON 工具逻辑。
- `src/data/benchmark.ts`：人类基准测试的测试项配置。
- `src/scripts/pages/benchmark.ts`：人类基准测试状态、页面控制和成绩逻辑。
- `src/scripts/pages/benchmark/`：按记忆、速度和逻辑分组的人类基准测试实现。
- `src/data/about.ts`：作者介绍、开发进度和版本记录的集中数据。
- `src/content/config.ts`：统一定义 frontmatter 字段和类型校验。

## 多语言与主题

- **语言**：默认中文且不带前缀，英文在 `/en/` 下。UI 文案从 `src/i18n/ui.ts` 导出（词典正文在 `zh.ts` / `en.ts`，两边 key 必须一致），组件用 `useTranslations(locale)` 取词、用 `localizePath()` 拼路径。内容译文放在 `src/content/entriesEn/`，缺译文时自动回退中文。
- **沉浸式首页**：首页是单屏舞台，面板由 `data-panel` 标识，URL hash（如 `/#projects`、`/#about`）可直接定位。桌面端使用左侧竖向 dock；≤900px 改为底部可横向滑动的 dock，内容占满宽度，内页顶栏随页面滚动，footer 在页尾自动避让 dock。切换逻辑内联在 `HomePage.astro`，保证首屏和交互不依赖异步模块加载；非当前面板带 `inert` / `aria-hidden`，各面板滚动位置独立保留。无 JavaScript 时，`noscript` 样式会把舞台降级为包含全部面板的完整可滚动内容页。
- **氛围主题**：配置在 `src/data/themes.ts`，提供「流萤夜航 / 苔影深林 / 雾海潮汐 / 余烬微光」四套深夜森林氛围。31 号模块定义主题变量与四套背景，主题逻辑统一通过 `html[data-skin]` 上的 token 驱动；顶栏调色板菜单在线切换，`localStorage.bai-skin` 记忆选择。
- **PWA 安装**：`public/manifest.webmanifest` 与 `public/sw.js` 提供安装能力。顶栏下载按钮在桌面端和移动端一致显示（已以独立应用打开时隐藏）：支持 `beforeinstallprompt` 的浏览器点击后直接调起安装，iOS Safari 等不支持的浏览器则弹出对应平台的「添加到主屏幕」说明。检测到微信、QQ、微博等应用内浏览器时，会弹出「在默认浏览器中打开」引导，提供右上角菜单步骤、复制链接，以及 Android 上的 `intent://` 跳转尝试（微信新版可能拦截，网页无法强制拉起系统浏览器）。

## 图形资源

网站图形与氛围背景由本地 Python/Pillow 脚本生成，不依赖在线图片服务：

```bash
python3 scripts/generate_assets.py
/usr/bin/python3 scripts/generate_ambient.py   # 需要 Pillow + numpy 的系统 Python
```

修改脚本中的配色或绘制逻辑后重新执行即可，生成结果会写入 `public/assets/`。`generate_ambient.py` 使用固定随机种子，重复运行可得到相同图片。

## 人类基准测试

本站的 `/games/human-benchmark/` 是基于公开参考项目独立重写的本地版，现已包含 18 项测试。成绩只保存在浏览器 localStorage，不需要后端。

参考项目：<https://gitee.com/aring1998/human-benchmark>

参考项目采用 GNU GPL v3。本站实现使用独立代码，不直接复制参考项目文件；如继续改编或分发参考项目代码，请遵守其许可证要求。

## 页面约定

- 详情页中的外部链接必须放在页面开头区域：位于标题、简介和封面之后，正文内容之前，避免用户翻页寻找。
- 同一详情页的操作按钮统一放在 `.detail-actions` 中，本站体验按钮排在前面，外部链接排在后面；按钮使用统一高度并保持顶部对齐。
- 外部链接需要使用明显的视觉样式（颜色、下划线或外链图标），并在新标签页打开。
- 首页项目展示区使用等宽网格，不为首个项目设置额外跨列或放大宽度；移动端按响应式规则降为单列。项目卡片保持卡片形式，只展示类型、标题、简介和跳转箭头，不展示封面配图。
- 在线工具统一使用 `kind: tool`，通过 `area: tiny` 放入“更多工具”集合，或通过 `area: standalone` 使用独立工具入口；工具应优先提供本站 `demoUrl`，不再混入项目档案。
- 参考 baizixv.com 的工具分类思路，但所有工具在本站独立实现；当前包括时间、编码、颜色、二维码和财务计算工具。默认采用浏览器本地处理，不上传或保存用户输入。
- `kind: media` 用于图书馆条目，通过 `mediaType: book | screen | music | game` 区分书籍、影视剧、音乐和游戏，可补充作者/导演、年份、评分、书籍字数、`color` 区分视觉主题和外部链接；首页与 `/library/` 按 `mediaType` 分组成分类标签页，条目还有 `/library/[slug]/` 简介页承载正文与配图；`status` 只在明确说明阅读/观看状态时填写，未填写时归入图书馆归档的“未标记”分组；书名展示统一使用中文书名号。
- `kind: journal` 用于日志：正文为 Markdown，`tag`、`minutes`、`color` 可选；自动进入首页“日志”面板、`/journal/` 归档和 `/journal/[slug]/` 详情页，英文对应 `/en/journal/`。
- `kind: zhihu` 用于知乎专栏收藏：`url` 指向知乎原回答，`author` 可选，正文写推荐笔记；条目出现在“文章”面板的「知乎专栏」分类和 `/articles/` 归档，详情页为 `/articles/zhihu/[slug]/`，英文对应 `/en/articles/zhihu/[slug]/`；旧的 `/articles/zhihu/` 归档地址重定向到 `/articles/`。
- `kind: article` 用于站内文章；`category: published` 表示发表在公众号、知乎或小红书的文章，归入「公众号 · 知乎 · 小红书」分类（固定排在「知乎专栏」之后，无条目时也显示空状态）；`tag` 填发布平台，可选 `url` 指向原文并在详情页显示“阅读原文”。
- Ogden 850 是独立实现的英语学习项目，数据放在 `public/data/ogden850.json`，学习进度和收藏只保存在浏览器 `localStorage`。

## 版本

- 版本号只有一个来源：`package.json` 的 `version`；关于页的“当前版本”直接读取它（`currentVersion`）。
- 版本记录放在 `src/data/about.ts` 的 `releases`，每条只包含 `{ version, date }`（最新在前）；关于页「版本记录」只展示版本号与日期。
- 发版运行 `npm run release -- patch|minor|major`，脚本会同步更新 `package.json` 和 `releases`；`npm run check:version`（已包含在 `npm run build`）会校验两者一致、版本倒序和日期合法。
- 版本号规则：新功能/新栏目/新入口 → `minor`；修复、优化、样式/文案调整与内容更新 → `patch`；整体改版或破坏性调整 → `major`；纯内部改动不发版。

## 部署

- **Vercel**：导入仓库，Framework Preset 选择 `Astro`，Build Command 使用 `npm run build`，Output Directory 使用 `dist`。
- **阿里云 CAP / 腾讯云 Makers**：使用 Node.js 构建环境，执行 `npm install && npm run build`，发布 `dist` 目录。
- 项目输出为纯静态文件，不需要后端服务或数据库。

## 新增文章

在 `src/content/entries/` 创建 Markdown 文件，例如：

```md
---
kind: article
title: 一篇新文章
description: 首页列表中显示的摘要。
date: 2025-03-20
minutes: 06 min
tag: 思考
color: blue
featured: false
---

正文写在这里，构建时会生成独立详情页。
```

### 日志与知乎收藏示例

```md
---
kind: journal
title: 一篇日志
description: 一句话摘要。
date: 2026-12-30
minutes: 02 min
tag: 日常
color: yellow
---

正文写在这里。
```

```md
---
kind: zhihu
title: 一个值得反复读的回答
description: 推荐理由摘要。
date: 2026-12-30
tag: 概率
url: https://www.zhihu.com/question/.../answer/...
author: 答主名（可选）
---

更完整的推荐笔记写在这里。
```
