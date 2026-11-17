---
title: "Relación de Píxeles del Dispositivo (DPR): Tabla 2026 y Guía CSS"
description: "Qué es el Device Pixel Ratio (DPR), valores 2026 para iPhone 16/17, Galaxy S25, MacBook Retina y Windows 125%/150%, más ejemplos de srcset y canvas."
date: "2026-04-10"
author: "Screen Size Checker Team"
category: "technical"
tags: ["dpr", "pixel-density", "retina-display", "responsive-design"]
featuredImage: "device-pixel-ratio.jpg"
---

**Respuesta rápida**: El Device Pixel Ratio (DPR) es la relación entre píxeles físicos y píxeles CSS (`Píxeles físicos ÷ Píxeles CSS`). Una pantalla `2x` usa 4 píxeles físicos por cada píxel CSS, y una `3x` usa 9 píxeles físicos por cada píxel CSS.

Comprueba tu DPR actual en vivo desde la portada de [Screen Size Checker](/es/).

## Tabla de referencia DPR 2026

| Dispositivo / Escala SO | Píxeles físicos | DPR (`window.devicePixelRatio`) | Viewport CSS / Lógico |
|---|---|---|---|
| Monitor 24" 1080p (Windows 100%) | 1920 × 1080 | `1.0` | 1920 × 1080 |
| Windows escala 125% | 1920 × 1080 / 2560 × 1440 | `1.25` | 1536 × 864 / 2048 × 1152 |
| Monitor 4K Windows escala 150% | 3840 × 2160 | `1.5` | 2560 × 1440 |
| MacBook Air / Pro (Retina) | 2560 × 1664 / 3024 × 1964 | `2.0` | 1280 × 832 / 1512 × 982 |
| iPad Air 11" / iPad Pro 13" | 1640 × 2360 / 2064 × 2752 | `2.0` | 820 × 1180 / 1032 × 1376 |
| iPhone 16 / 17 y 16 / 17 Pro | 1179 × 2556 / 1206 × 2622 | `3.0` | 393 × 852 / 402 × 874 |
| Samsung Galaxy S25 | 1080 × 2340 | `3.0` | 360 × 780 |

## Detectar DPR en JavaScript y servir imágenes nítidas

```javascript
const dpr = window.devicePixelRatio || 1;
console.log(`DPR actual: ${dpr}`);
```

```html
<img src="hero-400.webp"
     srcset="hero-400.webp 1x, hero-800.webp 2x, hero-1200.webp 3x"
     width="400" height="300" alt="Imagen responsive">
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

Consulta también [Fundamentos del Viewport](/es/blog/viewport-basics), [Viewports iPhone](/es/devices/iphone-viewport-sizes) y [Viewports Android](/es/devices/android-viewport-sizes).
