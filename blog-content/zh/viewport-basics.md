---
title: "视口（Viewport）基础详解：CSS 像素、物理分辨率与 DPR（2026 参考）"
description: "什么是浏览器视口（Viewport）？它与屏幕物理分辨率、DPR 有什么区别？附 2026 年主流手机、平板、笔记本与桌面显示器视口对照表及 dvh/svh/lvh 用法。"
date: "2026-04-10"
author: "Screen Size Checker Team"
category: "basics"
tags: ["viewport", "responsive-design", "web-development"]
featuredImage: "viewport-basics.jpg"
---

**快速结论**：视口（Viewport）是浏览器窗口中用于显示网页的可视区域，单位是 **CSS 像素**（逻辑像素），而不是屏幕的物理硬件像素。在高分屏上，浏览器会用物理分辨率除以设备像素比（DPR）——例如物理分辨率为 `1206 × 2622` 的 iPhone 16 Pro（`3x` DPR），网页布局看到的 CSS 视口其实是 `402 × 874`。

你可以直接用我们的 [Screen Size Checker（屏幕尺寸检查器）](/zh/) 或 [屏幕分辨率测试工具](/zh/resolution-test) 实时读取当前浏览器的 CSS 视口、物理分辨率和 DPR，并在 [响应式测试器](/zh/devices/responsive-tester) 中预览不同尺寸下的布局。

## Viewport Meta 标签如何控制移动端缩放

如果没有 viewport meta 标签，手机浏览器默认会按约 `980px` 的桌面宽度渲染页面再整体缩小。只需在 `<head>` 中加入这一行即可让 CSS 像素与设备逻辑宽度对齐：

```html
<meta name="viewport" content="width=device-width, initial-scale=1.0">
```

- `width=device-width`：将布局视口宽度设为设备的 CSS 像素宽度，而不是 `980px`。
- `initial-scale=1.0`：在首次加载时保持 CSS 像素与设备独立像素 1:1 对应。
- 不要使用 `user-scalable=no` 或 `maximum-scale=1.0`：禁用双指缩放不符合无障碍规范，现代 Safari 也会忽略该限制。

## 2026 年视口与物理分辨率对照表

CSS 媒体查询（`@media (min-width: 768px)`）判断的是 **CSS 视口宽度**，而不是物理像素。以下是 2026 年主流设备的实测基准：

| 设备 / 显示器 | 物理分辨率 | DPR / 系统缩放 | CSS 视口（竖屏 / 默认） | 说明 |
|---|---|---|---|---|
| iPhone 16 / 17 | 1179 × 2556 | 3x | 393 × 852 | 现代 iOS 标准基准 |
| iPhone 16 Pro / 17 Pro | 1206 × 2622 | 3x | 402 × 874 | 6.3 英寸 Pro 机型 |
| iPhone 16 Pro Max / 17 Pro Max | 1320 × 2868 | 3x | 440 × 956 | 标准 iOS 手机最大宽度 |
| Samsung Galaxy S25 | 1080 × 2340 | 3x | 360 × 780 | 常见紧凑型 Android 基准 |
| Samsung Galaxy S25 Ultra | 1440 × 3120 | 3x (WQHD+) | 480 × 1040 | 实际 CSS 宽度会随系统分辨率/缩放设置变化 |
| iPad Pro 13" (M4) | 2064 × 2752 | 2x | 1032 × 1376 | 竖屏即可触发桌面端断点 |
| MacBook Air 13" (Apple Silicon) | 2560 × 1664 | 2x（默认） | 1280 × 832 | 浏览器地址栏与标签页会占用约 80–110px 高度 |
| MacBook Air 15" (Apple Silicon) | 2880 × 1864 | 2x（默认） | 1440 × 932 | 主流笔记本桌面宽度基准 |
| 24" 1080p 显示器（Windows 100%） | 1920 × 1080 | 1.0x | 1920 × 1080 | 扣除任务栏与浏览器栏后可用高度约 950px |
| 27" 1440p 显示器（Windows 100% / 125%） | 2560 × 1440 | 1.0x / 1.25x | 2560 × 1440 / 2048 × 1152 | 不少 Windows 用户在 27" 2K 下开启 125% 缩放 |
| 27" / 32" 4K 显示器（Windows 150%） | 3840 × 2160 | 1.5x | 2560 × 1440 逻辑像素 | 150% 缩放将 4K 映射为 1440p 布局空间 |

更多机型明细可查看 [iPhone 视口尺寸](/zh/devices/iphone-viewport-sizes) 与 [Android 视口尺寸](/zh/devices/android-viewport-sizes) 专题页。

## 动态视口单位：`dvh`、`svh` 与 `lvh`

在手机浏览器中，上下滚动时地址栏和底部工具栏会自动收起或展开。传统的 `100vh` 始终等于工具栏**完全收起**时的最大高度，导致首屏 `height: 100vh` 的按钮在刚打开页面时被底部栏遮挡。

现代 CSS 提供了三个明确的视口高度单位（Chrome、Safari、Edge、Firefox 均已支持）：

| CSS 单位 | 含义 | 适用场景 |
|---|---|---|
| `100svh`（Small Viewport Height） | 工具栏**展开**时的最小可视高度 | 必须保证首屏不被遮挡的 CTA 按钮与弹窗 |
| `100lvh`（Large Viewport Height） | 工具栏**收起**时的最大可视高度 | 允许边缘略微裁切的全屏背景图 |
| `100dvh`（Dynamic Viewport Height） | 随工具栏展开/收起实时变化 | 固定全屏应用壳、抽屉、聊天或编辑器界面 |

在可滚动的内容页上尽量用 `min-height: 100svh` 替代 `100dvh`，避免滚动过程中高度动态跳动。

## 常见问题

### 视口大小和屏幕分辨率有什么区别？
屏幕分辨率是硬件面板的物理像素数量（例如 27 英寸显示器的 `2560 × 1440`）；视口大小是浏览器可视区域内的 CSS 像素尺寸，会随窗口缩放、系统 DPI 缩放和设备 DPR 改变。

### 为什么我的 1080p 手机报告的视口宽度只有 360px？
手机浏览器会把物理像素除以设备像素比（DPR），以保证文字和按钮的物理尺寸正常可读。1080px 宽的屏幕在 `3x` DPR 下对应的 CSS 视口宽度为 `1080 ÷ 3 = 360px`。
