# 项目维护规范

本文档记录白子诩实验场的工程约定。目标不是追求形式上的复杂，而是让新增内容、页面和交互都能被快速定位、独立修改和安全验证。

## 1. 技术边界

- 使用 Astro + TypeScript + Markdown Content Collections。
- 默认输出静态站点，不为本地工具引入后端状态。
- 内容进入 `src/content/entries/`；页面负责组合数据，组件负责展示，脚本负责浏览器交互。
- 浏览器本地数据只能放在 `localStorage`，不得上传用户输入或成绩。
- 外部依赖保持克制：只有在能明显减少重复实现或满足格式/算法需求时才添加。

## 2. 目录职责

```text
src/
├── components/
│   ├── sections/     首页舞台的内容面板（Hero、文章、日志、项目、工具、游戏、媒体、想法、关于）
│   └── shared/       跨页面复用的通用组件（AmbientStage、StageDock、Footer、ClosingCta、联系我弹窗）
├── content/entries/  文章、日志、知乎收藏、项目、工具、游戏、书签和媒体 Markdown
├── data/             稳定的静态配置与测试参考数据
├── i18n/             词典入口（ui.ts）、中英文词典（zh.ts / en.ts）与语言路径助手
├── lib/              跨功能复用的纯工具，如 storage
├── layouts/          页面骨架、全局导航和 meta
├── pages/            路由入口；尽量只做数据查询和组件编排
├── scripts/          全局交互脚本（site 氛围/弹窗、ambient 流萤背景、search 站内搜索、pwa 安装）
│   └── pages/        绑定具体页面的工具/游戏脚本（benchmark、tiny-tools、ogden850 等）
├── styles/
│   ├── global.css    入口：按分组、按顺序导入 modules
│   └── modules/      01-30 结构层；31-50 沉浸主题层；51-55 响应式；56-57 日志与知乎专栏
└── types/            多个功能共享的 TypeScript 类型
```

`public/` 只放需要原样发布的资源，例如图片、favicon 和 Ogden 词库 JSON；它不是业务逻辑目录。

CSS 模块的编号即导入顺序（层叠顺序），需要覆盖已有规则时，把规则放到更靠后的模块。01-30 是结构与旧页面基础；31-50 负责「流萤夜航」沉浸主题的全部视觉与首页舞台；51-55 覆盖响应式：≤900px 左侧竖向 dock 切换为底部横向滑动 dock、内容占满宽度、内页顶栏改为绝对定位随页面滚动，701–900px 保留两栏英雄区，≤560px 进一步收紧字号与卡片；56-57 负责日志卡片、写作面板里的知乎专栏、归档分区切换条与空状态。新增视觉调整优先改主题层，不要回到基础层打补丁。

氛围主题由 `src/data/themes.ts` 配置（id / 名称 / 描述），默认 `nightfall`；四套主题共用同一套布局，只切换背景画面、光晕与强调色。主题菜单读写 `bai-skin` 并切换 `html[data-skin]`。**主题 token 必须定义在 `html[data-skin]` 上，不要写成 `html[data-skin] body`**：`body.lottery-game`、`body.snake-game` 等独立游戏舞台会在 body 上覆盖变量，`html[data-skin] body` 会压过它们并破坏游戏配色。新增主题时在 `src/data/themes.ts` 追加配置，并在 `31-nightfall-core.css` 增加变量、背景图与 `--firefly-rgb` / `--firefly-alt-rgb`。

首页采用单屏舞台：`HomePage.astro` 输出带 `data-panel` 的面板，`src/data/navigation.ts` 是面板与 dock 的唯一配置；面板 hash（`/#projects` 等）和 dock 点击由内联在 `HomePage.astro` 的脚本负责切换，不依赖异步模块。当前面板以 `.is-active` 显示，非当前面板同时设置 `inert` / `aria-hidden` 并独立保存滚动位置；无 JavaScript 时由 `Layout.astro` 的 `noscript` 样式降级为完整可滚动内容页（不依赖静态 `hidden` / `inert`）。`AmbientStage.astro` + `ambient.ts` 提供背景图、呼吸光晕与 Canvas 流萤；`31` 的 token 与 `body[data-atmosphere]` 控制每屏的微光变化。独立深色游戏页保留自己的 body 级变量与舞台，主题层只做对比度和圆角保护（49），不覆盖其游戏色板。

## 3. 模块化原则

### 单一职责

一个文件、组件或函数只解决一个问题：

- 页面：查询 Content Collection、计算页面所需数据、组合组件。
- 组件：渲染一块完整的界面，不隐式读取另一块页面的 DOM。
- 脚本：管理一个页面或一个独立工具的状态与事件。
- 数据：只保存配置，不在数据文件里编写交互逻辑。
- CSS 模块：按页面区域组织，保持导入顺序与视觉层级一致。

### DRY

- 相同的 localStorage 读写统一使用 `src/lib/storage.ts`。
- 相同的内容筛选、排序和 schema 逻辑优先抽成函数，而不是复制到多个页面。
- 相同的按钮、卡片和颜色使用已有 class；新增样式前先搜索是否已有通用规则。
- 跨页面的类型放在共享类型文件中，避免复制 interface。
- 不为了抽象而抽象：只有出现稳定重复、职责清晰时才提取模块。

### 文件大小

- `src/` 与 `scripts/` 中的 `.astro`、`.ts`、`.css`、`.md` 和 `.mjs` 文件不超过 **300 行**。
- `npm run check:structure` 会自动扫描并在超限时失败；当前检查范围包括 `src/`、`scripts/` 和 `docs/` 中的源文件。
- 文件接近 250 行时就应该考虑按职责拆分，不要等到超过限制。
- 大型数据文件可以保持为数据资源；不要把数据和运行时代码写在同一个脚本里。

## 4. 多语言约定

- 路由：`zh` 为默认语言且不带前缀（现有 URL 不变），英文在 `/en/` 下；配置见 `astro.config.mjs` 的 `i18n`。
- UI 文案从 `src/i18n/ui.ts` 导出，中英文分别维护在 `src/i18n/zh.ts` 与 `src/i18n/en.ts`，两边 key 必须一致（`en.ts` 用 `Record<keyof typeof zh, string>` 约束）；组件用 `useTranslations(locale)`；路径一律用 `localizePath()` 拼语言前缀，不要硬拼 `/en`。
- 内容：`entries` 是中文原文，`entriesEn` 是英文译文，两者按同名 id 对应；`localizeEntry()` 优先取译文，缺失时自动回退中文，所以译文可以逐条补。
- 译文的 frontmatter 除 `title` / `description` 外，可按需覆盖 `label`、`tag`、`status`、`creator`、`versionLabel`。
- 新增页面时同时提供中文与 `/en/` 两个路由文件（共享逻辑可抽到 `src/components/pages`）。
- 新增语言：在 `i18n.locales`、`ui.ts` 与 `languages` 各加一项，再补对应语言前缀的路由即可。

## 5. 页面与内容约定

- Markdown frontmatter 必须通过 `src/content/config.ts` 的 schema 校验。
- 新增条目优先使用 Markdown，不在页面中硬编码想法、项目、工具或收藏内容。
- 日志使用 `kind: journal`，自动进入首页“日志”面板、`/journal/` 归档、`/journal/[slug]/` 详情和英文 `/en/journal/`；正文是 Markdown，可选 `tag`、`minutes`、`color`。
- 知乎专栏使用 `kind: zhihu`，`url` 指向知乎原回答，`author` 可选，正文是推荐笔记；自动进入“文章”面板的「知乎专栏」分类与 `/articles/` 归档的「知乎专栏」分类，详情页为 `/articles/zhihu/[slug]/`（英文 `/en/articles/zhihu/[slug]/`）；旧的 `/articles/zhihu/` 归档地址重定向到 `/articles/`。
- 新增或调整首页面板时，同时更新 `src/data/navigation.ts` 的 `panel` / `href` 和 `HomePage.astro` 的 `data-panel` 包装；面板内区块仍保留自身 `id` 供锚点与样式使用。`/#panel` 直达必须能打开对应面板并高亮 dock。
- 想法使用 `kind: idea`，进入首页“起一个想法”、想法归档和详情页；可通过 `status` 记录想法萌芽、推敲中、准备实现、实现中或已实现。
- 工具使用 `kind: tool`，通过 `area: tiny` 或 `area: standalone` 进入对应区域。
- 外链使用 `kind: bookmark`，首页“外链”面板按 `category` 自动分组成分类标签页，一次只展示一个分类，标签支持点击与方向键切换；分类顺序由 `src/data/bookmarks.ts` 的 `bookmarkCategoryOrder` 固定（新增条目不会改变顺序，新增分类需在此追加），未列出的分类排在已列分类之后，未填写 `category` 的条目归入最后的“其他外链”。`label` 仍作为每条的细分标签展示。每条外链的标题进入 `/links/[slug]/` 简介页（英文 `/en/links/[slug]/`），列表中右侧的“外部链接”保留新标签页打开。
- 文章使用 `kind: article`，首页“文章”面板与 `/articles/` 归档同样按 `category` 分组成分类标签页（一次只展示一个分类）；「知乎专栏」固定排在第一个分类，随后是固定的「公众号 · 知乎 · 小红书」分类，其余文章按 `category` 分组并按最新条目排序；`tag` 仍作为卡片上的细分标签，未填写 `category` 时回退到 `tag`，仍未归类则归入“其他文章”。已发表文章（公众号 / 知乎 / 小红书）使用 `category: published`，`tag` 填发布平台，可选 `url` 指向原文并在详情页显示「阅读原文」；该分类没有条目时也保留标签页并显示空状态。切换分类时会把分类写入 `?category=`（刷新或从详情页返回时恢复对应分类）；详情页的返回链接按来源回到首页文章面板或文章归档的对应分类。
- 媒体使用 `kind: media`，通过 `mediaType: book | screen | music | game` 分类；首页“图书馆”面板与 `/library/` 归档按固定顺序（书籍、影视剧、音乐、游戏）分组成分类标签页，一次只展示一个分类，切换时写入 `?media=`，`mediaTypeOrder` 定义在 `src/lib/media.ts`；首页分类内以列表形式展示条目。每个媒体条目有 `/library/[slug]/` 简介页（英文 `/en/library/[slug]/`），列表标题进入简介页，右侧“外部链接”保留新标签页打开；正文可放阅读/观看笔记与配图。书名统一用中文书名号展示，书籍可填写 `wordCount`，并使用 `color` 为不同条目分配视觉主题。`status` 只在用户明确说明阅读/观看状态时填写；未填写时列表不显示状态，`/library/` 归档将其归入“未标记”分组。
- 详情页按钮统一放入 `.detail-actions`，**本站体验在前，外部项目在后**。
- 外部链接必须明显可识别，使用外链图标或颜色，并在新标签页打开。
- 首页内容区使用集合数据计算统计，禁止恢复硬编码的项目数量或更新时间。
- 响应式样式与桌面样式一起维护在对应 CSS 模块中，移动端不能通过页面脚本补救布局问题。

## 6. 浏览器交互约定

- DOM 查询使用具体的元素类型泛型，例如 `querySelector<HTMLInputElement>`。
- 事件监听必须在脚本自身负责的页面范围内绑定；动态列表优先使用事件委托。
- 异步操作要有失败状态，不能让网络或 JSON 数据加载异常变成空白页面。
- 定时器、动画帧和全局事件必须在页面切换或测试重启时清理。
- PWA 安装按钮在所有屏幕宽度下保持可见（standalone 模式除外）；点击时优先使用捕获到的 `beforeinstallprompt`，否则打开 `InstallHelp` 弹层，按 iOS / Android / 桌面展示对应的「添加到主屏幕」步骤，并提供明确的「知道了」确认按钮。安装说明弹层由 `src/scripts/pwa.ts` 负责焦点、确认按钮、遮罩点击关闭与 Escape 关闭。
- 微信、企业微信、QQ、微博、钉钉、支付宝、抖音等应用内浏览器无法安装 PWA，也无法由网页直接拉起系统浏览器：`src/scripts/pwa.ts` 通过 UA 识别后打开 `OpenInBrowser` 弹层，给出右上角菜单引导与复制链接；Android 额外提供 `intent://` 跳转尝试，但被拦截时仍以菜单引导为准。
- 用户输入进入 `innerHTML` 前必须转义；能使用 DOM API 时优先使用 DOM API。
- 每个功能的键名集中管理，避免 localStorage key 在多个位置散落。

## 7. 验证流程

提交前依次执行：

```bash
npm run check:structure
npm run check:version
npm run check
npm run build

git diff --check
```

涉及交互时，还要在浏览器中验证桌面端和移动端的主要路径。修改内容 schema、路由、外部链接或工具脚本时，应至少打开对应页面确认实际输出。

## 8. 提交流程

- 一个 commit 尽量只表达一个用户可理解的变更。
- 每完成一个独立、可交付的功能，编码代理应自动执行必要检查；检查通过后自动提交，并立即推送到当前分支对应的远端，无需等待用户再次提醒。
- 提交前检查 `git status` 和 diff，只提交本功能相关文件，不得混入用户已有的无关修改、临时文件、构建产物或敏感信息。
- 检查或推送失败时，保留本地修改或本地 commit，并明确报告失败步骤与原因；不得隐瞒失败或宣称已推送。
- 除非用户明确要求，否则禁止强制推送、改写历史或跳过检查。
- 不提交 `dist/`、临时抓取文件、调试日志或本地环境配置。
- 完成后报告检查结果、commit hash 和推送状态；部署后记录生产地址、构建结果和 commit，方便回溯。

## 9. 版本管理

- 版本号唯一来源是 `package.json` 的 `version`；关于页“当前版本”读取它（`currentVersion`）。`src/data/about.ts` 的 `releases` 只记录 `{ version, date }`（最新在前），关于页「版本记录」按版本号与日期展示。
- 发版运行 `npm run release -- patch|minor|major`：脚本同步递增 `package.json` 并插入新版本记录（日期为本地当天 `YYYY-MM-DD`）。
- `npm run check:version` 校验 `package.json` 与 `releases[0]` 一致、版本倒序、日期合法且不倒退，已包含在 `npm run build` 中。
- 规则：新功能/新栏目/新入口 → `minor`；修复、优化、样式/文案与内容更新 → `patch`；整体改版或破坏性调整 → `major`；纯内部改动不升版本。版本记录不写标题与说明，历史版本不重写。
