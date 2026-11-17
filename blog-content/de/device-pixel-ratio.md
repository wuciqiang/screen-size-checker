---
title: "Gerätepixelverhältnis (DPR) erklärt: 2026 Referenztabelle & CSS-Guide"
description: "Was Device Pixel Ratio (DPR) ist, 2026 DPR-Werte für iPhone 16/17, Galaxy S25, MacBook Retina und Windows 125%/150% Skalierung sowie srcset- und Canvas-Code."
date: "2026-04-10"
author: "Screen Size Checker Team"
category: "technical"
tags: ["dpr", "pixel-density", "retina-display", "responsive-design"]
featuredImage: "device-pixel-ratio.jpg"
---

**Kurzantwort**: Die Device Pixel Ratio (DPR) ist das Verhältnis von physischen Hardware-Pixeln zu logischen CSS-Pixeln (`Physische Pixel ÷ CSS-Pixel`). Ein `2x`-Display nutzt 4 physische Pixel pro CSS-Pixel, ein `3x`-Smartphone-Display 9 physische Pixel.

Ihren aktuellen DPR-Wert, Viewport und Ihre Auflösung sehen Sie live im [Screen Size Checker](/de/).

## 2026 DPR-Referenztabelle

| Gerät / OS-Einstellung | Physische Pixel | DPR (`window.devicePixelRatio`) | CSS-Viewport / Logisch |
|---|---|---|---|
| 24" 1080p Monitor (Windows 100%) | 1920 × 1080 | `1.0` | 1920 × 1080 |
| Windows 125% Skalierung | 1920 × 1080 / 2560 × 1440 | `1.25` | 1536 × 864 / 2048 × 1152 |
| Windows 4K Monitor 150% Skalierung | 3840 × 2160 | `1.5` | 2560 × 1440 |
| MacBook Air / Pro (Retina Standard) | 2560 × 1664 / 3024 × 1964 | `2.0` | 1280 × 832 / 1512 × 982 |
| iPad Air 11" / iPad Pro 13" | 1640 × 2360 / 2064 × 2752 | `2.0` | 820 × 1180 / 1032 × 1376 |
| iPhone 16 / 17 & 16 / 17 Pro | 1179 × 2556 / 1206 × 2622 | `3.0` | 393 × 852 / 402 × 874 |
| Samsung Galaxy S25 | 1080 × 2340 | `3.0` | 360 × 780 |

## DPR in JavaScript auslesen

```javascript
const dpr = window.devicePixelRatio || 1;
console.log(`DPR: ${dpr}`);
```

## Scharfe Bilder mit `srcset` & `<canvas>`

```html
<img src="hero-400.webp"
     srcset="hero-400.webp 1x, hero-800.webp 2x, hero-1200.webp 3x"
     width="400" height="300" alt="Responsive Bildbeispiel">
```

```javascript
const canvas = document.getElementById('myCanvas');
const ctx = canvas.getContext('2d');
const dpr = window.devicePixelRatio || 1;
const rect = canvas.getBoundingClientRect();
canvas.width = Math.round(rect.width * dpr);
canvas.height = Math.round(rect.height * dpr);
ctx.scale(dpr, dpr);
```

Lesen Sie weiter in [Viewport-Grundlagen](/de/blog/viewport-basics), [iPhone Viewport-Größen](/de/devices/iphone-viewport-sizes) und [Android Viewport-Größen](/de/devices/android-viewport-sizes).
