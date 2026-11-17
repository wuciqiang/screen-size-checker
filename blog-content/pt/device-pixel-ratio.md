---
title: "Proporção de Pixels do Dispositivo (DPR): Tabela 2026 e Guia CSS"
description: "O que é Device Pixel Ratio (DPR), valores de 2026 para iPhone 16/17, Galaxy S25, MacBook Retina e Windows 125%/150%, além de srcset e canvas."
date: "2026-04-10"
author: "Screen Size Checker Team"
category: "technical"
tags: ["dpr", "densidade-de-pixels", "tela-retina", "design-responsivo"]
featuredImage: "device-pixel-ratio.jpg"
---

**Resposta rápida**: Device Pixel Ratio (DPR) é a razão entre pixels físicos do painel e pixels CSS (`Pixels físicos ÷ Pixels CSS`). Uma tela `2x` usa 4 pixels físicos por pixel CSS, e uma tela `3x` usa 9 pixels físicos por pixel CSS.

Veja seu DPR atual em tempo real na página inicial do [Screen Size Checker](/pt/).

## Tabela de referência DPR 2026

| Dispositivo / Escala SO | Pixels físicos | DPR (`window.devicePixelRatio`) | Viewport CSS / Lógico |
|---|---|---|---|
| Monitor 24" 1080p (Windows 100%) | 1920 × 1080 | `1.0` | 1920 × 1080 |
| Windows escala 125% | 1920 × 1080 / 2560 × 1440 | `1.25` | 1536 × 864 / 2048 × 1152 |
| Monitor 4K Windows escala 150% | 3840 × 2160 | `1.5` | 2560 × 1440 |
| MacBook Air / Pro (Retina) | 2560 × 1664 / 3024 × 1964 | `2.0` | 1280 × 832 / 1512 × 982 |
| iPad Air 11" / iPad Pro 13" | 1640 × 2360 / 2064 × 2752 | `2.0` | 820 × 1180 / 1032 × 1376 |
| iPhone 16 / 17 e 16 / 17 Pro | 1179 × 2556 / 1206 × 2622 | `3.0` | 393 × 852 / 402 × 874 |
| Samsung Galaxy S25 | 1080 × 2340 | `3.0` | 360 × 780 |

## Como detectar DPR e otimizar imagens e Canvas

```javascript
const dpr = window.devicePixelRatio || 1;
console.log(`DPR atual: ${dpr}`);
```

```html
<img src="hero-400.webp"
     srcset="hero-400.webp 1x, hero-800.webp 2x, hero-1200.webp 3x"
     width="400" height="300" alt="Exemplo de imagem responsiva">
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

Leia também [Fundamentos do Viewport](/pt/blog/viewport-basics), [Viewports iPhone](/pt/devices/iphone-viewport-sizes) e [Viewports Android](/pt/devices/android-viewport-sizes).
