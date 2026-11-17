---
title: "Screen Dimensions Cheat Sheet (2026): Monitor, TV, Laptop & CSS Sizes"
description: "Quick reference tables for physical monitor and TV width and height in inches and cm, laptop screen dimensions, CSS viewport breakpoints, and PPI sharpness sweet spots."
date: "2026-04-10"
author: "Screen Size Checker Team"
category: "technical"
tags: ["screen-dimensions", "responsive-design", "breakpoints", "viewport", "web-development"]
featuredImage: "screen-dimensions-cheat-sheet.jpg"
---

**Quick Answer**: Screen diagonal size alone never tells you if a display fits your desk or how a layout will render. A 27-inch 16:9 monitor has an active panel measuring **23.5" × 13.2" (59.8 × 33.6 cm)**, while a 34-inch 21:9 ultrawide is **31.4" × 13.1" (79.8 × 33.4 cm)**—nearly identical in height, just 8 inches wider.

Use the reference tables below to check physical dimensions in inches and centimeters, compare CSS viewports for web layouts, and pick sharp resolution-to-size pairings. To calculate custom sizes or compare two screens side by side, open our [Screen Size Comparison Tool](/devices/compare), [PPI Calculator](/devices/ppi-calculator), or [Aspect Ratio Calculator](/devices/aspect-ratio-calculator).

## Desktop Monitor & TV Physical Dimensions (16:9, 21:9, 32:9)

Diagonal measurements describe corner-to-corner screen size, not desk width. The figures below show the **active display area** (excluding outer bezels and stands, which typically add 0.5–1.5 cm per side on modern thin-bezel panels):

| Diagonal & Aspect Ratio | Width × Height (Inches) | Width × Height (cm) | Screen Area (sq in / cm²) | Typical Use |
|---|---|---|---|---|
| 24" (16:9) | 20.9" × 11.8" | 53.1 × 29.9 cm | 246 sq in / 1,588 cm² | Compact office & dual-monitor desks |
| 27" (16:9) | 23.5" × 13.2" | 59.8 × 33.6 cm | 311 sq in / 2,009 cm² | 1440p & 4K desktop sweet spot |
| 32" (16:9) | 27.9" × 15.7" | 70.8 × 39.8 cm | 438 sq in / 2,824 cm² | 4K productivity, editing & console/PC gaming |
| 34" Ultrawide (21:9) | 31.4" × 13.1" | 79.8 × 33.4 cm | 412 sq in / 2,665 cm² | Same height as 27" 16:9 with 33% more width |
| 49" Super Ultrawide (32:9) | 47.2" × 13.3" | 119.8 × 33.7 cm | 626 sq in / 4,037 cm² | Equivalent to two 27" 16:9 monitors side by side |
| 55" TV (16:9) | 47.9" × 27.0" | 121.8 × 68.5 cm | 1,293 sq in / 8,343 cm² | Small-to-medium living rooms (6–8 ft viewing) |
| 65" TV (16:9) | 56.7" × 31.9" | 143.9 × 80.9 cm | 1,806 sq in / 11,642 cm² | Standard living rooms (8–10 ft viewing) |

Need another diagonal or custom aspect ratio like 16:10 or 4:3? Plug the numbers into the [Aspect Ratio Calculator](/devices/aspect-ratio-calculator) or compare two panels visually in [Compare Screen Sizes](/devices/compare).

## Laptop Screen Dimensions (13.3", 14", 15.6", 16")

Modern laptops mostly split between **16:9** (traditional Windows office/gaming) and **16:10** (MacBook, Dell XPS, ThinkPad, and creator laptops). A 16:10 panel gives roughly 11% more vertical room for code and documents at the same width:

| Laptop Size & Ratio | Width × Height (Inches) | Width × Height (cm) | Common Native Resolution |
|---|---|---|---|
| 13.3" (16:9) | 11.6" × 6.5" | 29.4 × 16.6 cm | 1920 × 1080 |
| 13.6" MacBook Air (16:10-ish, 16:10.4) | 11.5" × 7.5" | 29.3 × 19.0 cm | 2560 × 1664 (Retina 2x) |
| 14.0" (16:10) | 11.9" × 7.4" | 30.2 × 18.8 cm | 1920 × 1200 or 2880 × 1800 |
| 15.6" (16:9) | 13.6" × 7.6" | 34.5 × 19.4 cm | 1920 × 1080 or 2560 × 1440 |
| 16.0" (16:10) | 13.6" × 8.5" | 34.5 × 21.5 cm | 2560 × 1600 or 3456 × 2234 |

For laptop market share and size-by-size ergonomics, see [Average Laptop Screen Size](/blog/average-laptop-screen-size-2025).

## PPI Sharpness Sweet Spots by Resolution

Pixels Per Inch (PPI) tells you whether text looks crisp or pixelated at normal viewing distance. Desktop monitors sit ~20–28 inches from your eyes, so **108–163 PPI** is the comfort range where text stays sharp without forcing awkward OS scaling:

| Size & Resolution | PPI | Sharpness Rating | Typical OS Scaling |
|---|---|---|---|
| 24" 1080p (1920 × 1080) | 92 PPI | Standard | 100% (native) |
| 27" 1080p (1920 × 1080) | 82 PPI | Soft for text | 100% (best for gaming/budget only) |
| 27" 1440p (2560 × 1440) | 109 PPI | Crisp desktop sweet spot | 100% or 125% |
| 34" 3440 × 1440 (21:9) | 110 PPI | Crisp ultrawide sweet spot | 100% |
| 32" 4K (3840 × 2160) | 138 PPI | Very sharp | 125%–150% |
| 27" 4K (3840 × 2160) | 163 PPI | Retina-like sharpness | 150%–200% |
| 27" 5K (5120 × 2880) | 218 PPI | True 2x macOS Retina | 200% (2560 × 1440 logical) |

Verify any monitor's exact pixel density with the [PPI Calculator](/devices/ppi-calculator) or browse [Standard Resolutions](/devices/standard-resolutions).

## 2026 Phone & Tablet CSS Viewport Quick Reference

Web layouts respond to **CSS viewport pixels**, not physical pixels. Read our full [Viewport Basics](/blog/viewport-basics) and [Device Pixel Ratio](/blog/device-pixel-ratio) guides for how DPR works, or use these 2026 baselines when writing media queries:

| Device | Screen Diagonal | Physical Pixels | DPR | CSS Viewport |
|---|---|---|---|---|
| iPhone 16 / 17 | 6.1"–6.3" | 1179 × 2556 | 3x | 393 × 852 |
| iPhone 16 Pro / 17 Pro | 6.3" | 1206 × 2622 | 3x | 402 × 874 |
| iPhone 16 Pro Max / 17 Pro Max | 6.9" | 1320 × 2868 | 3x | 440 × 956 |
| Samsung Galaxy S25 | 6.2" | 1080 × 2340 | 3x | 360 × 780 |
| Google Pixel 9 Pro | 6.3" | 1280 × 2856 | 3x | 427 × 952 |
| iPad Air 11" (M2/M3) | 10.9" | 1640 × 2360 | 2x | 820 × 1180 |
| iPad Pro 13" (M4) | 13.0" | 2064 × 2752 | 2x | 1032 × 1376 |

Look up hundreds more models in our [iPhone Viewport Sizes](/devices/iphone-viewport-sizes), [iPad Viewport Sizes](/devices/ipad-viewport-sizes), and [Android Viewport Sizes](/devices/android-viewport-sizes) directories.

## Recommended Responsive CSS Breakpoints

Most modern web projects cover 99% of traffic with four mobile-first breakpoints:

```css
/* Base: Mobile (< 768px) — test 360px, 393px, 440px */
.container { width: 100%; padding-inline: 16px; }

@media (min-width: 768px) {
  /* Portrait tablets & foldables (768px–1023px) */
  .container { max-width: 720px; margin-inline: auto; }
}

@media (min-width: 1024px) {
  /* Landscape tablets & compact laptops (1024px–1439px) */
  .container { max-width: 980px; }
}

@media (min-width: 1440px) {
  /* Standard desktops & scaled 4K monitors (1440px+) */
  .container { max-width: 1280px; }
}
```

Test your live pages across all four bands—plus custom foldable and split-screen widths—with the [Responsive Tester](/devices/responsive-tester).

## Frequently Asked Questions

### How wide is a 27-inch monitor in inches and centimeters?
A standard 27-inch 16:9 monitor has an active screen width of **23.5 inches (59.8 cm)** and height of **13.2 inches (33.6 cm)**. Add roughly 1–2 cm to the width for outer bezels.

### Is a 34-inch ultrawide taller than a 27-inch monitor?
No. A 34-inch 21:9 ultrawide is **13.1 inches (33.4 cm)** tall—virtually the same vertical height as a 27-inch 16:9 monitor—while extending **31.4 inches (79.8 cm)** wide.

### What CSS viewport width should I design for on mobile in 2026?
Design your mobile layout to fit cleanly at **360px** (compact Android phones like Galaxy S25) and scale gracefully up to **440px** (large iPhones like iPhone 16/17 Pro Max) without horizontal overflow.
