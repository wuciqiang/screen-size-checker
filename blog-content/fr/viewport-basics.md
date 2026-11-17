---
title: "Bases du Viewport : Pixels CSS, Résolution Physique et DPR (2026)"
description: "Qu'est-ce que le viewport du navigateur, quelle différence avec la résolution physique et tableau de référence 2026 pour mobiles, tablettes, PC portables et moniteurs."
date: "2026-04-10"
author: "Screen Size Checker Team"
category: "basics"
tags: ["viewport", "design-responsive", "développement-web"]
featuredImage: "viewport-basics.jpg"
---

**Réponse rapide** : Le viewport est la zone visible d'une page web dans la fenêtre du navigateur, mesurée en **pixels CSS** et non en pixels physiques de la dalle. Sur un écran haute densité, le navigateur divise la résolution physique par le Device Pixel Ratio (DPR) : un iPhone 16 Pro de `1206 × 2622` pixels physiques affiche le web dans un viewport CSS de `402 × 874` à `3x` DPR.

Vérifiez votre viewport actuel, votre résolution et votre DPR en direct avec [Screen Size Checker](/fr/) ou testez vos mises en page dans le [Testeur Responsive](/fr/devices/responsive-tester).

## Comment la balise Meta Viewport gère la mise à l'échelle mobile

```html
<meta name="viewport" content="width=device-width, initial-scale=1.0">
```

- `width=device-width` aligne la largeur du viewport sur la largeur logique en pixels CSS de l'appareil.
- `initial-scale=1.0` conserve un ratio 1:1 au chargement.
- Évitez `user-scalable=no` et `maximum-scale=1.0` pour respecter l'accessibilité (WCAG 2.2).

## Tableau de référence 2026 : Viewport CSS vs Résolution Physique

| Appareil / Écran | Pixels physiques | DPR / Échelle OS | Viewport CSS | Notes |
|---|---|---|---|---|
| iPhone 16 / 17 | 1179 × 2556 | 3x | 393 × 852 | Référence standard iOS |
| iPhone 16 Pro / 17 Pro | 1206 × 2622 | 3x | 402 × 874 | Écran Pro 6,3" |
| iPhone 16 Pro Max / 17 Pro Max | 1320 × 2868 | 3x | 440 × 956 | Plus grande largeur iPhone standard |
| Samsung Galaxy S25 | 1080 × 2340 | 3x | 360 × 780 | Base Android compacte |
| iPad Pro 13" (M4) | 2064 × 2752 | 2x | 1032 × 1376 | Déclenche les breakpoints desktop en portrait |
| MacBook Air 13" (Apple Silicon) | 2560 × 1664 | 2x | 1280 × 832 | Retirer ~80–110px pour les barres du navigateur |
| MacBook Air 15" (Apple Silicon) | 2880 × 1864 | 2x | 1440 × 932 | Largeur standard PC portable |
| Moniteur 24" 1080p (Windows 100%) | 1920 × 1080 | 1.0x | 1920 × 1080 | ~950px de hauteur utile |
| Moniteur 27" 1440p (Windows 125%) | 2560 × 1440 | 1.25x | 2048 × 1152 | Mise à l'échelle fréquente sous Windows QHD |
| Moniteur 27" / 32" 4K (Windows 150%) | 3840 × 2160 | 1.5x | 2560 × 1440 logique | Équivaut à un espace CSS 1440p |

Consultez nos tableaux complets pour [Tailles de viewport iPhone](/fr/devices/iphone-viewport-sizes) et [Tailles de viewport Android](/fr/devices/android-viewport-sizes).

## Unités dynamiques de viewport : `dvh`, `svh` et `lvh`

| Unité CSS | Signification | Cas d'usage |
|---|---|---|
| `100svh` | Hauteur avec barres du navigateur **affichées** | Boutons CTA et modales jamais coupés au chargement |
| `100lvh` | Hauteur avec barres **masquées** | Arrière-plans plein écran |
| `100dvh` | S'adapte dynamiquement au défilement | Interfaces applicatives fixes et tiroirs |

## Questions fréquentes

### Quelle est la différence entre la taille du viewport et la résolution d'écran ?
La résolution d'écran correspond aux pixels physiques de la dalle (par exemple `2560 × 1440`). La taille du viewport est la zone visible du navigateur en pixels CSS, qui varie selon le redimensionnement de la fenêtre et l'échelle du système.

### Pourquoi un smartphone 1080p affiche-t-il une largeur de viewport de 360px ?
Le navigateur divise les pixels physiques par le DPR (`1080 ÷ 3 = 360px`) pour garder textes et boutons lisibles.
