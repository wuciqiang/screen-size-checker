# ScreenSizeChecker 博客选题库（25 篇｜英文主站 + 日语试点扩展池）

> 说明：SSC 当前 `blog-content/en/` 已有 10 篇基础文，`hub-content/` 已有 12 篇 Gaming Monitor 对比指南（1080p vs 1440p、1440p vs 4K、144Hz vs 240Hz 等）。以下 25 篇全部避开已有文章和 Hub，聚焦 **屏幕测试工具承接词、高意图物理尺寸对比词、标准分辨率速查词与日语二期储备词**。

## 一、英文博客选题（20 篇，落地 `blog-content/en/<slug>.md`）

| 序号 | 建议 Slug | 目标词与数据依据 | 支撑工具页 | 核心实用价值 | 状态 |
|---|---|---|---|---|---|
| 01 | `how-to-check-screen-burn-in-oled-phone-monitor` | `screen burn test` (9.9K, Semrush KD 20) / `burn screen phone` (8.1K) | `/devices/oled-tester`（未来互链 `/devices/burn-in-test`） | 区分暂时残影（Image Retention）与永久烧屏（Burn-in），灰阶/纯色排查步骤与防烧屏设置 | TODO |
| 02 | `24-inch-vs-27-inch-monitor-actual-size-cm-inches` | `24 vs 27 inch monitor size` / `monitor size comparison` (KD 17.4) | `/devices/compare` | 16:9 物理宽×高精确英寸/厘米对比、面积差（+26.6%）、桌深与 1080p/1440p PPI 清晰度实测 | TODO |
| 03 | `how-to-test-monitor-refresh-rate-real-hz` | `refresh rate test` (2.4K, KD 28) / `check monitor hz` | `/devices/refresh-rate-test` | 为什么 144Hz 显示器默认跑在 60Hz、Windows/macOS/HDMI/DP 带宽限制排查清单 | TODO |
| 04 | `dead-pixel-vs-stuck-pixel-how-to-test` | `dead pixel test` (9.9K) / `lcd dead pixel test` (@8.1) | `/devices/lcd-screen-tester` | 黑点、亮点、彩点成因区别、5 步纯色检屏法与主流品牌坏点保修政策阈值 | TODO |
| 05 | `backlight-bleed-vs-ips-glow-test-guide` | `backlight bleed test` / `ips glow vs backlight bleed` | `/devices/backlight-bleed-test` | 拍照角度分辨 IPS Glow 与漏光、什么程度算正常公差、退换货判定标准 | TODO |
| 06 | `27-inch-vs-32-inch-monitor-desk-distance` | `27 vs 32 inch monitor size comparison` | `/devices/compare` | 实寸宽高对比、1440p 在 32 寸颗粒感（92 PPI vs 109 PPI）与 4K 缩放比例建议 | TODO |
| 07 | `16-9-vs-16-10-vs-21-9-aspect-ratio-chart` | `16:9 resolution list` / `standard aspect ratios chart` | `/devices/standard-resolutions` + `/devices/aspect-ratio-calculator` | 办公、剪辑、笔记本常见分辨率宽高比速查表，含垂直空间差异对比 | TODO |
| 08 | `touch-screen-dead-zone-test-phone-tablet` | `touch screen test` (2.4K, KD 18) / `phone ghost touch test` | `/devices/touch-screen-test` | 换屏验机必测的多点触控、边缘失灵、断触画线排查法（iOS/Android） | TODO |
| 09 | `13-inch-vs-14-inch-vs-16-inch-laptop-screen-size` | `laptop screen size comparison` / `14 vs 16 inch laptop` | `/devices/compare` + `/devices/laptop-screen-size-checker` | 实寸宽高与可视面积对比（16:10 MacBook / ThinkPad），给通勤与双栏编程选尺参考 | TODO |
| 10 | `what-is-my-screen-size-for-wallpaper` | `phone wallpaper size` (KD 35.2) / `what is my screen size for wallpaper` (@3.1) | `/` + `/devices/standard-resolutions` | 物理分辨率 vs CSS Viewport 区别，避免壁纸模糊/被裁切，附主流 iPhone/Android/桌面尺寸表 | TODO |
| 11 | `ultrawide-34-inch-vs-dual-24-inch-dimensions` | `34 inch ultrawide vs dual 24 inch size` | `/devices/compare` | 纯物理尺寸与桌面占地对比（区别于 Hub 里的游戏体验对比），附有效像素总面积计算 | TODO |
| 12 | `wqhd-vs-qhd-vs-uhd-resolution-names-explained` | `standard screen resolutions explained` / `qhd vs uhd` | `/devices/standard-resolutions` | 一图厘清 HD / FHD / QHD / WQHD / UWQHD / 4K UHD / 5K 的像素数与营销别名陷阱 | TODO |
| 13 | `how-to-check-oled-uniformity-gray-banding` | `oled gray uniformity test` / `oled banding test` | `/devices/oled-tester` | 5% 灰阶垂直条纹（Vertical Banding）检测步骤与新机磨合周期说明 | TODO |
| 14 | `css-pixels-vs-physical-pixels-responsive-qa` | `css viewport size vs screen resolution` | `/` + `/devices/responsive-tester` | 给前端与测试工程师的 DPR 1x/2x/3x 调试速查与浏览器缩放影响说明 | TODO |
| 15 | `15-6-inch-laptop-vs-24-inch-monitor-size` | `15.6 inch vs 24 inch screen comparison` | `/devices/compare` | 外接显示器升级前最常查的对比：屏幕面积扩大 2.37 倍的实测尺寸与字体舒适度 | TODO |
| 16 | `dpi-vs-ppi-monitor-sharpness-guide` | `ppi vs dpi difference` / `ideal monitor ppi` | `/devices/ppi-calculator` | 为什么 110 PPI（Windows 100%）和 220 PPI（macOS Retina）是清晰度甜点区 | TODO |
| 17 | `iphone-screen-sizes-comparison-by-generation` | `iphone screen size comparison chart` | `/devices/iphone-viewport-sizes` + `/devices/compare` | 从 SE 到 17 Pro Max 的对角线、宽高实寸、CSS Viewport 与安全区完整对照 | TODO |
| 18 | `projector-screen-size-throw-distance-guide` | `projector screen size calculator guide` | `/devices/projection-calculator` | 按客厅观影距离与投射比换算 100/120/150 寸幕布实际宽高的避坑指南 | TODO |
| 19 | `white-screen-test-monitor-cleaning-dust-check` | `white screen test for dust` / `monitor uniformity check` | `/white-screen` | 用纯白/纯黑全屏检查灰尘、污渍、暗点与色温偏黄的实操方法 | TODO |
| 20 | `common-mobile-viewport-breakpoints-2026` | `mobile viewport sizes list 2026` | `/devices/standard-resolutions` + `/devices/android-viewport-sizes` | 2026 主流手机（360px / 390px / 393px / 412px / 430px）CSS 断点分布与测试清单 | TODO |

---

## 二、日语博客储备池（5 篇，待日语三页试点 T+28 验证有效后启用 `/ja/blog/`）

| 序号 | 建议 Slug（JA） | 目标主词（Semrush JP 月搜 / KD） | 支撑工具页 | 核心内容 | 状态 |
|---|---|---|---|---|---|
| J01 | `inch-to-cm-monitor-size-chart` | `インチ cm` (27,100) / `24 インチ cm` (5,400) / `27 インチ cm` (4,400) / `32 インチ cm` (6,600) | `/ja/devices/compare` | 13–65 インチの 16:9 縦横実寸（cm）早見表と机の幅目安 | HOLD_FOR_T28 |
| J02 | `pc-screen-resolution-check-windows-mac` | `画面 解像度 確認` (170 / KD 14) / `パソコン 画面 サイズ` (1,900 / KD 20) | `/ja/` | ブラウザ自動判定＋Windows 11 / Mac / iPhone / Android 別の確認・変更手順 | HOLD_FOR_T28 |
| J03 | `16-9-monitor-resolution-list-fhd-wqhd-4k` | `解像度 一覧` (1,900 / KD 23) / `16 9 解像度 一覧` (210 / KD 21) | `/ja/devices/standard-resolutions` | FHD・WQHD・4K の画素数・表示領域・おすすめインチ数まとめ | HOLD_FOR_T28 |
| J04 | `dot-nuke-check-how-to-test` | `ドット 抜け チェック` (2,900 / KD **13**) / `ドット 抜け テスト` (590 / KD **7**) | `/devices/lcd-screen-tester`（二期扩 `ja` 后互链） | 輝点・黒点の見分け方、新品購入時の確認手順、主要メーカー保証基準 | HOLD_FOR_T28 |
| J05 | `refresh-rate-check-144hz-setup` | `リフレッシュ レート 確認` (1,600 / KD 17) / `リフレッシュ レート 確認 サイト` (480 / KD **8**) | `/devices/refresh-rate-test`（二期扩 `ja` 后互链） | ブラウザで現在のHzを確認する方法と、144Hz/240Hzが出ない時のケーブル・設定チェック | HOLD_FOR_T28 |
