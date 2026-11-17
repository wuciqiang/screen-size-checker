---
title: "Device Pixel Ratio (DPR) Explained: 2026 Reference Table & CSS Guide"
description: "What Device Pixel Ratio (DPR) is, 2026 DPR values for iPhone 16/17, Galaxy S25, MacBook Retina, and Windows 125%/150% scaling, plus srcset and canvas code."
date: "2026-04-10"
author: "Screen Size Checker Team"
category: "technical"
tags: ["dpr", "pixel-density", "retina-display", "responsive-design"]
featuredImage: "device-pixel-ratio.jpg"
---

**Quick Answer**: Device Pixel Ratio (DPR) is the ratio of physical hardware pixels to CSS layout pixels (`Physical Pixels ÷ CSS Pixels`). A `2x` DPR screen uses 4 physical pixels (2 × 2) for every 1 CSS pixel, while a `3x` phone screen uses 9 physical pixels (3 × 3) per CSS pixel so text and icons stay sharp.

You can check your current device's live DPR, CSS viewport, and physical resolution on the [Screen Size Checker](/) homepage.

## 2026 Device Pixel Ratio Reference Table

DPR comes from two places: fixed hardware density on phones/tablets/Macs, and user-selected OS display scaling on Windows and desktop Linux.

| Device / OS Setting | Physical Pixels | DPR (`window.devicePixelRatio`) | CSS Viewport / Logical Size |
|---|---|---|---|
| Standard 24" 1080p Monitor (Windows 100%) | 1920 × 1080 | `1.0` | 1920 × 1080 |
| Windows 14"–27" Monitor at 125% Scaling | 1920 × 1080 / 2560 × 1440 | `1.25` | 1536 × 864 / 2048 × 1152 |
| Windows 27"–32" 4K Monitor at 150% Scaling | 3840 × 2160 | `1.5` | 2560 × 1440 |
| MacBook Air / Pro (Apple Retina Default) | 2560 × 1664 / 3024 × 1964 | `2.0` | 1280 × 832 / 1512 × 982 |
| iPad Air 11" / iPad Pro 13" | 1640 × 2360 / 2064 × 2752 | `2.0` | 820 × 1180 / 1032 × 1376 |
| iPhone 16 / 17 & iPhone 16 / 17 Pro | 1179 × 2556 / 1206 × 2622 | `3.0` | 393 × 852 / 402 × 874 |
| Samsung Galaxy S25 | 1080 × 2340 | `3.0` | 360 × 780 |

Note that browser zoom also multiplies `window.devicePixelRatio` on desktop: a `1x` monitor zoomed to `125%` in Chrome reports `1.25`.

## Why DPR Matters for Web Performance and Sharpness

1. **Bitmap image clarity**: A `400 × 300` JPEG stretched into a `400 × 300` CSS box looks soft on a `2x` or `3x` screen because the browser has to upscale it across 4× or 9× more physical pixels.
2. **Bandwidth waste**: Serving a `3x` (`1200 × 900`) image to a `1x` desktop monitor wastes up to 9× the pixels without improving visual quality.
3. **1px borders and hairlines**: Fractional DPRs like `1.25` (Windows 125%) or `1.5` (Windows 150%) can round `1px` borders unevenly unless you test at those exact scaling factors.
4. **Canvas blur**: `<canvas>` defaults to `1:1` CSS pixel backing unless you explicitly multiply its internal buffer by `window.devicePixelRatio`.

## How to Detect DPR in JavaScript

```javascript
const dpr = window.devicePixelRatio || 1;
console.log(`Current DPR: ${dpr}`);
```

Or open the [Screen Size Checker](/) tool to inspect DPR alongside your current viewport and screen resolution.

## Serving Sharp Images Across DPRs

### 1. HTML `srcset` Attribute (Recommended)

Let the browser pick the smallest crisp asset for the user's DPR and network conditions:

```html
<img src="hero-400.webp"
     srcset="hero-400.webp 1x,
             hero-800.webp 2x,
             hero-1200.webp 3x"
     width="400"
     height="300"
     alt="Monitor calibration comparison">
```

### 2. CSS `image-set()` for Background Images

```css
.hero-banner {
  background-image: image-set(
    url("banner-1x.webp") 1x,
    url("banner-2x.webp") 2x
  );
}
```

### 3. `<picture>` with Resolution Media Queries

```html
<picture>
  <source media="(min-resolution: 3dppx)" srcset="diagram@3x.png">
  <source media="(min-resolution: 2dppx)" srcset="diagram@2x.png">
  <img src="diagram.png" alt="Viewport diagram">
</picture>
```

## Scaling HTML `<canvas>` for High-DPR Screens

Always size the canvas attribute buffer by `dpr`, then scale the drawing context back to CSS pixels:

```javascript
const canvas = document.getElementById('myCanvas');
const ctx = canvas.getContext('2d');
const dpr = window.devicePixelRatio || 1;
const rect = canvas.getBoundingClientRect();

canvas.width = Math.round(rect.width * dpr);
canvas.height = Math.round(rect.height * dpr);
ctx.scale(dpr, dpr);
```

## Common DPR Pitfalls to Avoid

- **Rasterizing icons**: Use inline `<svg>` instead of PNG icons so logos and UI controls stay sharp at `1.25x`, `1.5x`, `2x`, and `3x` with zero extra files.
- **Ignoring Windows 125% and 150%**: Testing only on macOS (`2x`) and `1x` Linux misses fractional-DPR rounding bugs on Windows laptops and 4K monitors.
- **Unbounded `dpr` on `<canvas>`**: If a user zooms to `400%` (`dpr = 4` or `8`), multiplying huge canvases without a cap can crash GPU memory. Clamp `Math.min(window.devicePixelRatio || 1, 3)` when rendering heavy 2D/WebGL scenes.

For related guides, read [Viewport Basics](/blog/viewport-basics) or browse our [iPhone Viewport Sizes](/devices/iphone-viewport-sizes) and [Android Viewport Sizes](/devices/android-viewport-sizes) tables.
