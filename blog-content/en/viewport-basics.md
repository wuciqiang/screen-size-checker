---
title: "Viewport Basics: CSS Pixels, Physical Resolution, and DPR"
description: "What a browser viewport is, how CSS pixels differ from physical screen resolution, and a 2026 viewport reference table for phones, tablets, laptops, and desktop monitors."
date: "2026-04-10"
author: "Screen Size Checker Team"
category: "basics"
tags: ["viewport", "responsive-design", "web-development"]
featuredImage: "viewport-basics.jpg"
---

**Quick Answer**: The viewport is the visible area of a web page inside a browser window, measured in **CSS pixels** rather than physical hardware pixels. On high-density screens, the browser divides physical resolution by the Device Pixel Ratio (DPR)—so an iPhone 16 Pro with a `1206 × 2622` physical panel renders web layouts in a `402 × 874` CSS pixel viewport at `3x` DPR.

## How to Check Your Viewport Size

You can inspect your current browser viewport, screen resolution, and DPR live with our <a href="/resolution-test" data-resolution-context-link="viewport-basics-checking">Screen Resolution Checker</a>, or preview layouts across presets in the [Responsive Tester](/devices/responsive-tester).

## How the Viewport Meta Tag Controls Mobile Scaling

Without a viewport meta tag, mobile browsers pretend the screen is roughly `980px` wide and zoom the whole page out so desktop sites fit. Adding one line in `<head>` tells the browser to match CSS pixel width to the device's logical width:

```html
<meta name="viewport" content="width=device-width, initial-scale=1.0">
```

- `width=device-width` sets the layout viewport width to the device's CSS pixel width instead of the `980px` desktop fallback.
- `initial-scale=1.0` keeps a 1:1 ratio between CSS pixels and device-independent pixels on first load.
- Avoid `user-scalable=no` or `maximum-scale=1.0`: blocking pinch-to-zoom fails WCAG 2.2 accessibility checks and is ignored by modern Safari anyway.

## 2026 Viewport vs. Physical Resolution Reference Table

CSS media queries (`@media (min-width: 768px)`) evaluate **CSS viewport width**, not physical pixels. Use this 2026 reference table when choosing breakpoints and testing devices:

| Device / Display | Physical Pixels | DPR / OS Scale | CSS Viewport (Portrait / Default) | Notes |
|---|---|---|---|---|
| iPhone 16 / 17 | 1179 × 2556 | 3x | 393 × 852 | Standard modern iOS baseline |
| iPhone 16 Pro / 17 Pro | 1206 × 2622 | 3x | 402 × 874 | 6.3" class Pro display |
| iPhone 16 Pro Max / 17 Pro Max | 1320 × 2868 | 3x | 440 × 956 | Largest standard iOS phone width |
| Samsung Galaxy S25 | 1080 × 2340 | 3x | 360 × 780 | Common compact Android baseline |
| Samsung Galaxy S25 Ultra | 1440 × 3120 | 3x (default WQHD+) / 2.625x (FHD+) | 480 × 1040 (at 3x) | Actual CSS width varies with user zoom & resolution mode |
| iPad Pro 13" (M4) | 2064 × 2752 | 2x | 1032 × 1376 | Triggers desktop-class breakpoints in portrait |
| MacBook Air 13" (Apple Silicon) | 2560 × 1664 | 2x (default) | 1280 × 832 (or 1470 × 956 at "More Space") | Subtract ~80–110px height for browser chrome |
| MacBook Air 15" (Apple Silicon) | 2880 × 1864 | 2x (default) | 1440 × 932 (or 1710 × 1107 at "More Space") | Standard laptop desktop-width baseline |
| 24" 1080p Monitor (Windows 100%) | 1920 × 1080 | 1.0x | 1920 × 1080 (minus taskbar & browser bars) | ~1920 × 950 usable browser height |
| 27" 1440p Monitor (Windows 100%) | 2560 × 1440 | 1.0x | 2560 × 1440 (or 2048 × 1152 at 125%) | Many Windows users run 125% scaling on 27" QHD |
| 27" / 32" 4K Monitor (Windows 150%) | 3840 × 2160 | 1.5x | 2560 × 1440 logical | Windows 150% scaling maps 4K to 1440p CSS space |

For full model-by-model tables, check our [iPhone Viewport Sizes](/devices/iphone-viewport-sizes) and [Android Viewport Sizes](/devices/android-viewport-sizes) guides.

## Dynamic Viewport Units: `dvh`, `svh`, and `lvh`

On mobile browsers, the address bar and bottom toolbar expand and collapse as the user scrolls. Classic `100vh` equals the **largest** possible viewport height (with browser bars hidden), which causes `height: 100vh` hero sections and sticky buttons to clip behind the bottom bar on initial load.

Modern CSS solves this with three explicit viewport height units supported across Chrome, Safari, Edge, and Firefox:

| CSS Unit | Meaning | Best Use Case |
|---|---|---|
| `100svh` (Small Viewport Height) | Height with browser toolbars **expanded** (smallest visible area) | Above-the-fold CTAs and modals that must never clip on load |
| `100lvh` (Large Viewport Height) | Height with browser toolbars **collapsed** (largest visible area) | Full-bleed background layers where slight edge crop is acceptable |
| `100dvh` (Dynamic Viewport Height) | Updates dynamically as toolbars expand or collapse | Full-screen app shells, drawers, and mobile chat/editor layouts |

When you use `100dvh` on a scrollable marketing page, avoid animating layout elements tied to it because resizing while scrolling can cause minor content jumps. Use `min-height: 100svh` for hero sections and `100dvh` for fixed app overlays.

## Layout Viewport vs. Visual Viewport

Even on a single device, the browser tracks two viewports:

1. **Layout viewport**: The CSS coordinate box used for `width: 100%`, `position: fixed`, and `@media` queries.
2. **Visual viewport**: The exact slice currently visible on screen after pinch-zooming or when an on-screen keyboard opens.

On mobile, opening the virtual keyboard shrinks the visual viewport without always changing `100vw`. You can read the live visual viewport in JavaScript via `window.visualViewport.width` and `window.visualViewport.height` when positioning floating toolbars or autocomplete popups above a mobile keyboard.

## Practical Breakpoint Checklist for 2026

Instead of targeting specific phone brands, design around the width bands where real layouts break:

- **320px–374px**: Small phones and narrow split-screen panes. Keep single-column padding compact (`16px`) and avoid multi-column tables without horizontal scroll.
- **375px–440px**: Mainstream portrait phones (iPhone 16/17, Galaxy S25). Test sticky bottom bars with `svh`/`dvh` and `env(safe-area-inset-bottom)`.
- **600px–840px**: Foldables, large-font phones, and portrait tablets. Switch single-column cards to 2-column grids when content allows.
- **1024px–1440px**: Laptops (including 13"–15" MacBooks at 2x scaling) and landscape tablets. Cap prose line length around `65ch`–`75ch` so text stays readable. <!-- ai-ok -->
- **1440px+**: 27" QHD and scaled 4K desktop monitors. Center containers with a `max-width` (`1200px`–`1440px`) rather than stretching paragraphs edge-to-edge.

## Frequently Asked Questions

### What is the difference between viewport size and screen resolution?
Screen resolution is the number of physical pixels built into the display panel (such as `2560 × 1440` on a 27" monitor). Viewport size is the browser's visible drawing area measured in CSS pixels, which changes when you resize a window or apply OS display scaling.

### Why does my 1080p phone report a 360px viewport width?
Mobile browsers divide physical pixels by the Device Pixel Ratio (DPR) so text and buttons stay physically readable instead of microscopic. A `1080px`-wide phone screen at `3x` DPR reports a `360px` CSS viewport width (`1080 ÷ 3 = 360`).

### How do I check my exact viewport size right now?
Open the [Screen Size Checker](/) home tool or our [Screen Resolution Checker](/resolution-test) to read your live CSS viewport width and height, physical resolution, and DPR in one view.
