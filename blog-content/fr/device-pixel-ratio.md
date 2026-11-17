---
title: "Device Pixel Ratio (DPR) expliqué : Tableau 2026 et Guide CSS"
description: "Qu'est-ce que le Device Pixel Ratio (DPR), valeurs 2026 pour iPhone 16/17, Galaxy S25, MacBook Retina et Windows 125%/150%, plus srcset et canvas."
date: "2026-04-10"
author: "Screen Size Checker Team"
category: "technical"
tags: ["dpr", "densite-pixels", "ecran-retina", "design-responsive"]
featuredImage: "device-pixel-ratio.jpg"
---

**Réponse rapide** : Le Device Pixel Ratio (DPR) est le rapport entre les pixels physiques de l'écran et les pixels CSS (`Pixels physiques ÷ Pixels CSS`). Un écran `2x` utilise 4 pixels physiques par pixel CSS, et un écran `3x` en utilise 9.

Consultez votre DPR actuel en direct sur [Screen Size Checker](/fr/).

## Tableau de référence DPR 2026

| Appareil / Échelle OS | Pixels physiques | DPR (`window.devicePixelRatio`) | Viewport CSS / Logique |
|---|---|---|---|
| Moniteur 24" 1080p (Windows 100%) | 1920 × 1080 | `1.0` | 1920 × 1080 |
| Windows échelle 125% | 1920 × 1080 / 2560 × 1440 | `1.25` | 1536 × 864 / 2048 × 1152 |
| Moniteur 4K Windows échelle 150% | 3840 × 2160 | `1.5` | 2560 × 1440 |
| MacBook Air / Pro (Retina) | 2560 × 1664 / 3024 × 1964 | `2.0` | 1280 × 832 / 1512 × 982 |
| iPad Air 11" / iPad Pro 13" | 1640 × 2360 / 2064 × 2752 | `2.0` | 820 × 1180 / 1032 × 1376 |
| iPhone 16 / 17 et 16 / 17 Pro | 1179 × 2556 / 1206 × 2622 | `3.0` | 393 × 852 / 402 × 874 |
| Samsung Galaxy S25 | 1080 × 2340 | `3.0` | 360 × 780 |

## Détecter le DPR et servir des images nettes

```javascript
const dpr = window.devicePixelRatio || 1;
console.log(`DPR actuel : ${dpr}`);
```

```html
<img src="hero-400.webp"
     srcset="hero-400.webp 1x, hero-800.webp 2x, hero-1200.webp 3x"
     width="400" height="300" alt="Exemple d'image responsive">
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

Consultez également [Bases du Viewport](/fr/blog/viewport-basics), [Tailles de viewport iPhone](/fr/devices/iphone-viewport-sizes) et [Tailles de viewport Android](/fr/devices/android-viewport-sizes).
