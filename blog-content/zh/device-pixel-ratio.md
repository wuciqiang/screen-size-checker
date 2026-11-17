---
title: "设备像素比（DPR）详解：2026 对照表与响应式图片代码"
description: "什么是设备像素比（DPR）？附 2026 年 iPhone 16/17、Galaxy S25、MacBook Retina 与 Windows 125%/150% 缩放 DPR 对照表及 srcset、Canvas 代码。"
date: "2026-04-10"
author: "Screen Size Checker Team"
category: "technical"
tags: ["dpr", "pixel-density", "retina-display", "responsive-design"]
featuredImage: "device-pixel-ratio.jpg"
---

**快速结论**：设备像素比（DPR）是物理硬件像素与 CSS 逻辑像素的比值（`物理像素 ÷ CSS 像素`）。`2x` 屏幕用 4 个物理像素（2 × 2）渲染 1 个 CSS 像素，`3x` 手机屏幕则用 9 个物理像素（3 × 3）渲染 1 个 CSS 像素。

你可以在 [Screen Size Checker 首页](/zh/) 实时查看当前设备的 DPR、CSS 视口和物理分辨率。

## 2026 年主流设备 DPR 对照表

| 设备 / 系统缩放 | 物理像素 | DPR (`window.devicePixelRatio`) | CSS 视口 / 逻辑尺寸 |
|---|---|---|---|
| 24" 1080p 显示器（Windows 100%） | 1920 × 1080 | `1.0` | 1920 × 1080 |
| Windows 125% 缩放 | 1920 × 1080 / 2560 × 1440 | `1.25` | 1536 × 864 / 2048 × 1152 |
| Windows 4K 显示器 150% 缩放 | 3840 × 2160 | `1.5` | 2560 × 1440 |
| MacBook Air / Pro（Retina 默认） | 2560 × 1664 / 3024 × 1964 | `2.0` | 1280 × 832 / 1512 × 982 |
| iPad Air 11" / iPad Pro 13" | 1640 × 2360 / 2064 × 2752 | `2.0` | 820 × 1180 / 1032 × 1376 |
| iPhone 16 / 17 与 16 / 17 Pro | 1179 × 2556 / 1206 × 2622 | `3.0` | 393 × 852 / 402 × 874 |
| Samsung Galaxy S25 | 1080 × 2340 | `3.0` | 360 × 780 |

注意：桌面浏览器的页面缩放也会乘入 `window.devicePixelRatio`（例如 `1x` 显示器在浏览器缩放 125% 时返回 `1.25`）。

## 用 JavaScript 读取 DPR

```javascript
const dpr = window.devicePixelRatio || 1;
console.log(`当前设备 DPR: ${dpr}`);
```

## 针对不同 DPR 提供清晰图片与 Canvas

### 1. HTML `srcset` 属性

```html
<img src="hero-400.webp"
     srcset="hero-400.webp 1x,
             hero-800.webp 2x,
             hero-1200.webp 3x"
     width="400"
     height="300"
     alt="响应式图片示例">
```

### 2. HTML `<canvas>` 高分屏适配

```javascript
const canvas = document.getElementById('myCanvas');
const ctx = canvas.getContext('2d');
const dpr = window.devicePixelRatio || 1;
const rect = canvas.getBoundingClientRect();

canvas.width = Math.round(rect.width * dpr);
canvas.height = Math.round(rect.height * dpr);
ctx.scale(dpr, dpr);
```

更多内容请阅读 [视口基础](/zh/blog/viewport-basics)，或查阅 [iPhone 视口尺寸](/zh/devices/iphone-viewport-sizes) 与 [Android 视口尺寸](/zh/devices/android-viewport-sizes)。
