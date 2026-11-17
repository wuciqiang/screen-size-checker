---
title: "Viewport-Grundlagen: CSS-Pixel, physische Auflösung und DPR (2026)"
description: "Was der Browser-Viewport ist, wie sich CSS-Pixel von der physischen Auflösung unterscheiden und welche 2026er Viewport-Werte für Smartphones, Tablets, Laptops und Monitore gelten."
date: "2026-04-10"
author: "Screen Size Checker Team"
category: "basics"
tags: ["viewport", "responsive-design", "web-development"]
featuredImage: "viewport-basics.jpg"
---

**Kurzantwort**: Der Viewport ist der sichtbare Bereich einer Webseite im Browserfenster und wird in **CSS-Pixeln** statt physischen Hardware-Pixeln gemessen. Auf HiDPI-Displays teilt der Browser die physische Auflösung durch die Device Pixel Ratio (DPR) – ein iPhone 16 Pro mit `1206 × 2622` physischen Pixeln rendert Weblayouts bei `3x` DPR in einem CSS-Viewport von `402 × 874`.

Prüfen Sie Ihren aktuellen Viewport, Ihre Bildschirmauflösung und DPR direkt mit unserem [Screen Size Checker](/de/) oder testen Sie Layouts im [Responsive Tester](/de/devices/responsive-tester).

## Wie das Viewport-Meta-Tag mobiles Scaling steuert

Ohne Viewport-Meta-Tag simulieren mobile Browser eine Breite von rund `980px` und zoomen die Seite heraus. Eine Zeile im `<head>` richtet die CSS-Breite an der logischen Gerätebreite aus:

```html
<meta name="viewport" content="width=device-width, initial-scale=1.0">
```

- `width=device-width` setzt den Layout-Viewport auf die CSS-Pixelbreite des Geräts.
- `initial-scale=1.0` hält beim ersten Laden das 1:1-Verhältnis zwischen CSS-Pixeln und geräteunabhängigen Pixeln.
- Verzichten Sie auf `user-scalable=no` oder `maximum-scale=1.0`, da dies Barrierefreiheitsprüfungen (WCAG 2.2) verletzt.

## Viewport vs. physische Auflösung (Referenztabelle 2026)

CSS Media Queries (`@media (min-width: 768px)`) werten die **CSS-Viewport-Breite** aus, nicht die physischen Pixel:

| Gerät / Display | Physische Pixel | DPR / OS-Skalierung | CSS-Viewport (Standard) | Hinweis |
|---|---|---|---|---|
| iPhone 16 / 17 | 1179 × 2556 | 3x | 393 × 852 | Aktuelle iOS-Basisbreite |
| iPhone 16 Pro / 17 Pro | 1206 × 2622 | 3x | 402 × 874 | 6,3"-Pro-Display |
| iPhone 16 Pro Max / 17 Pro Max | 1320 × 2868 | 3x | 440 × 956 | Größtes Standard-iPhone |
| Samsung Galaxy S25 | 1080 × 2340 | 3x | 360 × 780 | Kompakte Android-Basis |
| iPad Pro 13" (M4) | 2064 × 2752 | 2x | 1032 × 1376 | Löst im Hochformat Desktop-Breakpoints aus |
| MacBook Air 13" (Apple Silicon) | 2560 × 1664 | 2x | 1280 × 832 | Minus ~80–110px Höhe für Browser-Leisten |
| MacBook Air 15" (Apple Silicon) | 2880 × 1864 | 2x | 1440 × 932 | Standard-Laptop-Breite |
| 24" 1080p Monitor (Windows 100%) | 1920 × 1080 | 1.0x | 1920 × 1080 | ~950px nutzbare Browser-Höhe |
| 27" 1440p Monitor (Windows 125%) | 2560 × 1440 | 1.25x | 2048 × 1152 | Viele Windows-Nutzer skalieren 27" QHD auf 125% |
| 27" / 32" 4K Monitor (Windows 150%) | 3840 × 2160 | 1.5x | 2560 × 1440 logisch | Entspricht 1440p CSS-Arbeitsfläche |

Weitere Gerätedaten finden Sie in den Übersichten zu [iPhone Viewport-Größen](/de/devices/iphone-viewport-sizes) und [Android Viewport-Größen](/de/devices/android-viewport-sizes).

## Dynamische Viewport-Einheiten: `dvh`, `svh` und `lvh`

| CSS-Einheit | Bedeutung | Einsatzbereich |
|---|---|---|
| `100svh` | Höhe mit **ausgeklappten** Browser-Leisten | Hero-CTAs und Modals ohne Abschneiden beim Laden |
| `100lvh` | Höhe mit **eingeklappten** Browser-Leisten | Vollflächige Hintergründe |
| `100dvh` | Passt sich dynamisch an Scroll-Leisten an | Vollbild-App-Shells und Overlays |

## Häufige Fragen

### Was ist der Unterschied zwischen Viewport-Größe und Bildschirmauflösung?
Die Bildschirmauflösung zählt die physischen Hardware-Pixel (z. B. `2560 × 1440`). Die Viewport-Größe misst den sichtbaren Browser-Bereich in CSS-Pixeln und hängt von Fenstergröße, DPR und OS-Skalierung ab.

### Warum meldet ein 1080p-Smartphone nur 360px Viewport-Breite?
Mobile Browser teilen die physischen Pixel durch die DPR (`1080 ÷ 3 = 360px`), damit Text und Bedienelemente lesbar bleiben.
