---
title: "Fundamentos del Viewport: Píxeles CSS, Resolución Física y DPR (2026)"
description: "Qué es el viewport del navegador, en qué se diferencia de la resolución física de pantalla y tabla de referencia 2026 para móviles, tablets, portátiles y monitores."
date: "2026-04-10"
author: "Screen Size Checker Team"
category: "basics"
tags: ["viewport", "responsive-design", "web-development"]
featuredImage: "viewport-basics.jpg"
---

**Respuesta rápida**: El viewport es el área visible de una página web dentro de la ventana del navegador, medida en **píxeles CSS** y no en píxeles físicos del panel. En pantallas de alta densidad, el navegador divide la resolución física entre el Device Pixel Ratio (DPR): un iPhone 16 Pro de `1206 × 2622` píxeles físicos renderiza la web en un viewport CSS de `402 × 874` a `3x` DPR.

Comprueba tu viewport actual, resolución y DPR en vivo con [Screen Size Checker](/es/) o prueba diseños en nuestro [Responsive Tester](/es/devices/responsive-tester).

## Cómo controla el escalado móvil la etiqueta Meta Viewport

```html
<meta name="viewport" content="width=device-width, initial-scale=1.0">
```

- `width=device-width` ajusta el ancho del viewport al ancho lógico en píxeles CSS del dispositivo en lugar del valor de escritorio de `980px`.
- `initial-scale=1.0` mantiene una escala 1:1 al cargar.
- Evita `user-scalable=no` o `maximum-scale=1.0` para no romper la accesibilidad (WCAG 2.2).

## Tabla de referencia 2026: Viewport CSS vs. Resolución Física

| Dispositivo / Pantalla | Píxeles físicos | DPR / Escala SO | Viewport CSS | Notas |
|---|---|---|---|---|
| iPhone 16 / 17 | 1179 × 2556 | 3x | 393 × 852 | Referencia estándar iOS |
| iPhone 16 Pro / 17 Pro | 1206 × 2622 | 3x | 402 × 874 | Pantalla Pro de 6,3" |
| iPhone 16 Pro Max / 17 Pro Max | 1320 × 2868 | 3x | 440 × 956 | Ancho máximo iPhone estándar |
| Samsung Galaxy S25 | 1080 × 2340 | 3x | 360 × 780 | Base Android compacta |
| iPad Pro 13" (M4) | 2064 × 2752 | 2x | 1032 × 1376 | Activa breakpoints de escritorio en vertical |
| MacBook Air 13" (Apple Silicon) | 2560 × 1664 | 2x | 1280 × 832 | Restar ~80–110px de barra del navegador |
| MacBook Air 15" (Apple Silicon) | 2880 × 1864 | 2x | 1440 × 932 | Ancho estándar de portátil |
| Monitor 24" 1080p (Windows 100%) | 1920 × 1080 | 1.0x | 1920 × 1080 | ~950px de alto útil en navegador |
| Monitor 27" 1440p (Windows 125%) | 2560 × 1440 | 1.25x | 2048 × 1152 | Escalado habitual en Windows QHD |
| Monitor 27" / 32" 4K (Windows 150%) | 3840 × 2160 | 1.5x | 2560 × 1440 lógico | Equivale a espacio CSS 1440p |

Consulta listas completas en [Tamaños de Viewport iPhone](/es/devices/iphone-viewport-sizes) y [Tamaños de Viewport Android](/es/devices/android-viewport-sizes).

## Unidades dinámicas de viewport: `dvh`, `svh` y `lvh`

| Unidad CSS | Significado | Mejor uso |
|---|---|---|
| `100svh` | Altura con barras del navegador **visibles** | Botones CTA y modales sin recortes al cargar |
| `100lvh` | Altura con barras **ocultas** | Fondos a pantalla completa |
| `100dvh` | Se actualiza al contraer o expandir barras | Interfaces de aplicación fijas y cajones |

## Preguntas frecuentes

### ¿Cuál es la diferencia entre tamaño de viewport y resolución de pantalla?
La resolución de pantalla cuenta los píxeles físicos del panel (por ejemplo, `2560 × 1440`). El tamaño de viewport es el área visible del navegador en píxeles CSS, que cambia al redimensionar la ventana o aplicar escalado del sistema.

### ¿Por qué un teléfono 1080p reporta 360px de ancho de viewport?
Porque el navegador divide los píxeles físicos entre el DPR (`1080 ÷ 3 = 360px`) para mantener un tamaño de texto legible.
