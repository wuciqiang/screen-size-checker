---
title: "Fundamentos do Viewport: Pixels CSS, Resolução Física e DPR (2026)"
description: "O que é o viewport do navegador, como pixels CSS diferem da resolução física e tabela de referência 2026 para celulares, tablets, notebooks e monitores."
date: "2026-04-10"
author: "Screen Size Checker Team"
category: "basics"
tags: ["viewport", "design-responsivo", "desenvolvimento-web"]
featuredImage: "viewport-basics.jpg"
---

**Resposta rápida**: O viewport é a área visível de uma página web dentro da janela do navegador, medida em **pixels CSS** e não em pixels físicos do painel. Em telas de alta densidade, o navegador divide a resolução física pelo Device Pixel Ratio (DPR): um iPhone 16 Pro de `1206 × 2622` pixels físicos renderiza layouts em um viewport CSS de `402 × 874` a `3x` DPR.

Verifique seu viewport atual, resolução e DPR ao vivo com o [Screen Size Checker](/pt/) ou teste layouts no [Responsive Tester](/pt/devices/responsive-tester).

## Como a tag Meta Viewport controla a escala mobile

```html
<meta name="viewport" content="width=device-width, initial-scale=1.0">
```

- `width=device-width` define a largura do viewport de layout para a largura lógica em pixels CSS do dispositivo.
- `initial-scale=1.0` mantém a proporção 1:1 no carregamento inicial.
- Evite `user-scalable=no` ou `maximum-scale=1.0` para manter a acessibilidade (WCAG 2.2).

## Tabela de referência 2026: Viewport CSS vs. Resolução Física

| Dispositivo / Tela | Pixels físicos | DPR / Escala SO | Viewport CSS | Notas |
|---|---|---|---|---|
| iPhone 16 / 17 | 1179 × 2556 | 3x | 393 × 852 | Referência padrão iOS |
| iPhone 16 Pro / 17 Pro | 1206 × 2622 | 3x | 402 × 874 | Tela Pro de 6,3" |
| iPhone 16 Pro Max / 17 Pro Max | 1320 × 2868 | 3x | 440 × 956 | Maior largura padrão de iPhone |
| Samsung Galaxy S25 | 1080 × 2340 | 3x | 360 × 780 | Base Android compacta |
| iPad Pro 13" (M4) | 2064 × 2752 | 2x | 1032 × 1376 | Ativa breakpoints de desktop na vertical |
| MacBook Air 13" (Apple Silicon) | 2560 × 1664 | 2x | 1280 × 832 | Subtrair ~80–110px das barras do navegador |
| MacBook Air 15" (Apple Silicon) | 2880 × 1864 | 2x | 1440 × 932 | Largura padrão de notebook |
| Monitor 24" 1080p (Windows 100%) | 1920 × 1080 | 1.0x | 1920 × 1080 | ~950px de altura útil no navegador |
| Monitor 27" 1440p (Windows 125%) | 2560 × 1440 | 1.25x | 2048 × 1152 | Escala comum no Windows QHD |
| Monitor 27" / 32" 4K (Windows 150%) | 3840 × 2160 | 1.5x | 2560 × 1440 lógico | Equivale a espaço CSS 1440p |

Consulte tabelas completas em [Tamanhos de Viewport iPhone](/pt/devices/iphone-viewport-sizes) e [Tamanhos de Viewport Android](/pt/devices/android-viewport-sizes).

## Unidades dinâmicas de viewport: `dvh`, `svh` e `lvh`

| Unidade CSS | Significado | Melhor uso |
|---|---|---|
| `100svh` | Altura com barras do navegador **visíveis** | CTAs e modais sem corte ao carregar |
| `100lvh` | Altura com barras **recolhidas** | Fundos em tela cheia |
| `100dvh` | Atualiza dinamicamente ao rolar | Shells de app fixos e gavetas |

## Perguntas frequentes

### Qual é a diferença entre tamanho de viewport e resolução de tela?
A resolução de tela conta os pixels físicos do painel (por exemplo, `2560 × 1440`). O tamanho do viewport é a área visível do navegador em pixels CSS, que muda ao redimensionar a janela ou alterar a escala do sistema.

### Por que um celular 1080p informa largura de viewport de 360px?
O navegador divide os pixels físicos pelo DPR (`1080 ÷ 3 = 360px`) para manter texto e botões legíveis.
