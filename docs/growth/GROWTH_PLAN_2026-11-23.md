# ScreenSizeChecker 每日增长计划（2026-11-23 起，首期 12 周｜第二优先级）

> 站点：`https://screensizechecker.com/`（源码 `G:\Workspace\web-saas\screen-size-checker`）  
> 优先级：**次于 TheSiteMath**（SSC 非英文抗跌明显，巴西/德国/法国/日本稳定，新增日语三页试点 + 屏幕检测组补全 + 高意图长尾博客双轨推进）。  
> 执行入口：兼容 `daily-growth-run`；英文文章遵守 `seo-geo-writing`，日语文章采用 Semrush JP 本土高频词，所有公开发布前走 `agy-prepublish-review`。

---

## 1. 基线与核心更新边界（2026-11-23）

| 维度 | 现状 | 来源 |
|---|---|---|
| GSC final（A `09-26..10-23` → B `10-24..11-20`） | 点击 7,937 → 5,233（-34%）；en -42%，非英文显著抗跌（fr -6%、zh -5%、de -19%、jpn -23.2% 且维持 `@6.9`） | `REPORT_CN.md`、`.tmp/ssc-tsm-growth/ssc_country.json` |
| 核心更新冻结原则 | Google November 2026 Core Update 仍在进行；**现有老页 P1 标题优化（含 compare EN 标题、hub 标题）按方案 A 冻结**，直到核心更新结束稳定 3–7 天后再单变量推进 | `cross-site/SESSION_HANDOFF.md` |
| 本轮新增内容（本地开发中待确认） | 日语（`ja`）三页试点：`/ja/`、`/ja/devices/compare`、`/ja/devices/standard-resolutions`（基于 Semrush JP：`画面サイズ` 100K 簇、`解像度 一覧` 1.9K、`モニター サイズ 比較` 590 CPC $1.94） | `SSC_JA_LOCALIZATION_CN.md` |
| 确认缺口（排在下一批） | `/devices/burn-in-test`（11-17 屏幕测试组唯一缺页，哥飞 KD 36.7，需明确写屏幕残影测试而非 PC 烤机） | `REPORT_CN.md` 第 6 节 |
| 已有内容资产 | 10 篇博客 × 6 语种（60 篇）+ 12 篇 Gaming Hub × 6 语种（72 篇）；`BlogBuilder` 原生支持单语种英文新博客（`enabled_languages: ["en"]`） | 仓库实测 |

### 硬红线
1. **核心更新期不动老页 TDK**：每日增长仅产出**新增博客内容**、**新语种试点**与**只读监控**；老页改题等核心更新结束稳定后由虾哥拍板解冻。
2. **禁止直译日语**：日语标题、H1、正文与博客必须使用 Semrush 日本库真实搜索词（`画面サイズ`、`解像度一覧`、`モニターサイズ比較`、`ドット抜けチェック`、`リフレッシュレート確認`、`インチ cm`）。
3. **保留收录对照组**：SSC 11-17 新页队列已有 9 条 `control_group` 不再手动请求编入索引，遵循 `fuxi` 经验。
4. **外链与导航站**：由 linkbase bot 处理，不在此计划内重复手工提交。
5. **发布授权**：新博客和改动本地构建 + `npm run test` 后，提交、推送、部署前必须问虾哥。

---

## 2. 北极星指标与 12 周目标

- **北极星指标**：每周自然搜索带来的**工具核心互动完成用户数**（GA4 `hostName = screensizechecker.com` 的 `tool_result_view` + `comparison_calculated` + `calculator_completed`）。
- **试点专项指标**：日语三页（`/ja/`、`/ja/devices/compare`、`/ja/devices/standard-resolutions`）在 T+28 的收录数、日本区展示与点击增量。

| 指标 | 基线（11/23） | 第 4 周（12/21） | 第 12 周（2027-02-15） |
|---|---:|---:|---:|
| 英文博客篇数（`blog-content/en/`） | 10 篇 | 26 篇（+16 篇） | 55+ 篇 |
| 日语试点页 | 3 页（待上线） | 3/3 收录 + 出词 | T+28 达标后扩至 8–10 页（含ドット抜け/リフレッシュレート） |
| 日本区周展示（GSC `jpn`） | ~380 / 周 | 700+ / 周 | 2,000+ / 周 |
| 新博客 28 天收录率 | — | ≥ 75% | ≥ 85% |

---

## 3. 每日增长执行节奏（Daily SOP）

> 节奏分配：TSM 保持日更英文博客（高 RPM 优先）；SSC 保持 **每日固定动作**（**每周 4 篇英文博客 + 2 篇本地化/工具支撑或数据巡检 + 1 次周报复盘**；若核心更新恢复且精力充裕，可提速到每日 1 篇英文博客）。

### 每日任务清单

| 星期 | 每日增长核心动作 | 产出位置与验证 | 谁来做 |
|---|---|---|---|
| **周一** | 周报 + GSC/GA4 分国别复盘（重点看 `jpn` 试点与 11-17 屏幕测试页爬升）+ 写 1 篇英文博客 | `docs/growth/weekly/YYYY-Www.md` + `blog-content/en/<slug>.md` | Agent |
| **周二** | 写 1 篇英文博客（屏幕测试 / 显示器对比实操词）+ `check-ai-patterns` + `agy-prepublish-review` | `blog-content/en/<slug>.md` + `npm run build:content` | Agent |
| **周三** | 日语试点专项跟进（上线前核对翻译与内链；上线后查 `/ja/` 抓取、曝光、排名与点击；不乱动老页）+ 补内链 | `docs/growth/log.md` | Agent |
| **周四** | 写 1 篇英文博客（高意图尺寸对比 / 分辨率速查词，指向 `compare` 或 `standard-resolutions`） | `blog-content/en/<slug>.md` | Agent |
| **周五** | 写 1 篇英文博客（围绕 11-17 新测试页：refresh rate / OLED / backlight bleed / touch / burn-in）+ 抽查 3 条 ChatGPT/Perplexity GEO 推荐题 | `blog-content/en/<slug>.md` + `docs/growth/log.md` | Agent |
| **周六** | 写 1 篇英文博客（长尾设备/游戏分辨率词）或整理 1 篇已有高点击文章的常见问题 FAQ 补充（仅限已解冻页面） | `blog-content/en/<slug>.md` | Agent |
| **周日** | 本周内容批量自检（`npm run multilang-build && npm run validate:i18n && npm run test`）与下周选题确认 | `docs/growth/log.md` | Agent（推上线前问虾哥） |

### 博客产出标准流程（SSC 仓库专用）
1. 在 `blog-content/en/<slug>.md` 创建英文 Markdown（完整 YAML frontmatter：`title`、`description`、`date`、`author`、`category`、`tags`、`keywords`；正文必须有 `## Frequently Asked Questions` + ≥ 2 个 `###` 问题自动生成 FAQ Schema）。
2. 首段直接回答查询，包含真实分辨率/物理尺寸数据表，文内自然回链 2–3 个 SSC 工具页（如 `/devices/compare`、`/devices/standard-resolutions`、`/devices/refresh-rate-test`、`/devices/oled-tester`）。
3. 跑 `node C:\Users\Administrator\.agents\skills\seo-geo-writing\scripts\check-ai-patterns.mjs blog-content/en/<slug>.md`（`BAN = 0`）并走 `agy-prepublish-review` 拿 `PASS`。
4. 跑 `npm run multilang-build && npm run test:smoke` 验证构建、sitemap 与内部链接无错；更新 `components/header-mega-menu.html` 里的文章计数提示（如需要）；写进 `docs/growth/log.md`，等虾哥确认后提交推送。

### 既有关键节点
- **`2026-11-26`**：SSC `10/26` 改版 T+28 复盘。
- **`2026-11-27–30`**：`d92554d`（11-17 屏幕测试组）T+7 复盘（含请求组 vs 9 条对照组）+ 徽章 T+28。
- **`2026-12-04`**：`d92554d` T+14 五维复盘。
- **核心更新结束并稳定 3–7 天后**：向虾哥请示解冻 `/devices/compare` title 改版（`monitor size comparison` KD 17.4）与 `/devices/burn-in-test` 上线排期。
- **日语三页试点上线后 T+14 / T+28**：专项复盘 `/ja/` 3 页表现；若 T+28 日本区展示/点击验证正向，启动日语二期（补 `lcd-screen-tester` 承接 `ドット抜け チェック` 2.9K KD 13、`refresh-rate-test` 承接 `リフレッシュレート確認` 1.6K KD 17、`ppi-calculator` 承接 `ppi 計算 / dpi ppi 違い`）。

---

## 4. 决策规则

| 观察信号 | 执行动作 |
|---|---|
| 日语三页试点 T+28 全部收录，且 `jpn` 周展示较基线增长 ≥ 30% 或任一试点页进前 20 | 批准日语二期：上线 `lcd-screen-tester`（ドット抜け）、`refresh-rate-test`（リフレッシュレート）、`ppi-calculator` 与 `iphone-viewport-sizes` 的 `/ja/` 版 |
| 日语三页试点 T+28 有页未收录或 0 展示 | 核查 hreflang / sitemap / 译文自然度与本地搜索词匹配度，暂缓扩页与开启其他新语种（如 `it`） |
| 某英文新博客上线 28 天收录且进入 `@4–20` | 优先围绕同主题补 1–2 篇互补长尾并回链对应工具页 |
| 11-17 屏幕测试页（refresh-rate / oled / backlight / touch）T+14 有 2 个以上稳定出词 | 立刻排期补齐唯一缺页 `/devices/burn-in-test`（写明屏幕残影测试，互链 `oled-tester`） |
