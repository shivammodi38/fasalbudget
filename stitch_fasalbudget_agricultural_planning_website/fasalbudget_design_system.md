---
name: "FasalBudget — Rural Agricultural Planning System"
description: "An accessible, multilingual, high-contrast agricultural planning design system for small and marginal farmers in Bihar, India."
---

## Overview

FasalBudget is a trustworthy, plain-spoken digital farming service built for small and marginal farmers in Bihar, India, including first-time smartphone users and users with limited reading ability or slow internet connections. The aesthetic feels like a friendly, practical agricultural cooperative—warm, grounded in natural field greens and harvest gold, and free of corporate dashboard clutter, glassmorphism, or visual noise. Every screen prioritises large readable numbers, generous tap targets, recognisable iconography paired with clear text, and calm breathing room.

## Colors

The palette is anchored in natural agricultural greens, warm cream paper, and harvest gold, paired with high-contrast charcoal text for effortless readability under bright outdoor sunlight on basic smartphone screens. Semantic status colours are always paired with icons and plain-language labels so colour is never the sole indicator.

- **Primary Green (`primary`):** `#28633B` — Main actions, active navigation, and key farming highlights.
- **Dark Green (`primary-dark`):** `#18482B` — High-emphasis headers, footer anchors, and pressed states.
- **Light Green (`light-green`):** `#E7F0DF` — Soft supportive containers, selected cards, and calm status surfaces.
- **Warm Cream (`surface`):** `#FAF8EE` — Primary page background, reducing harsh glare outdoors.
- **Harvest Yellow (`harvest-yellow`):** `#E8B84B` — Seasonal highlights, moderate-care indicators, and harvest accents.
- **Warning Red (`warning-red`):** `#C94F45` — Flood/loss alerts and not-recommended indicators, paired with dark-on-light containers for text legibility.

```yaml
colors:
  primary: "#28633B"
  on-primary: "#FFFFFF"
  primary-dark: "#18482B"
  on-primary-dark: "#FFFFFF"
  primary-container: "#E7F0DF"
  on-primary-container: "#14512B"
  light-green: "#E7F0DF"
  warm-cream: "#FAF8EE"
  harvest-yellow: "#E8B84B"
  on-harvest-yellow: "#261A00"
  harvest-container: "#FFEFD4"
  on-harvest-container: "#402D00"
  warning-red: "#C94F45"
  error: "#A8372F"
  on-error: "#FFFFFF"
  error-container: "#FFEDEA"
  on-error-container: "#670407"
  surface: "#FAF8EE"
  on-surface: "#202820"
  surface-card: "#FFFFFF"
  on-surface-card: "#202820"
  surface-muted: "#E7F0DF"
  on-surface-muted: "#202820"
  on-surface-variant: "#414940"
  outline: "#8A9388"
  outline-variant: "#C0C9BD"
```

## Typography

Typography pairs **Noto Sans** for English and numerals with **Noto Sans Devanagari** for Hindi, Bhojpuri, Maithili, and Magahi. Sizes are deliberately generous so farmers can scan headings, crop names, and INR figures without straining. All financial amounts, acreages, and percentages use `tabular-nums` for clean vertical alignment.

```yaml
typography:
  display-lg:
    fontFamily: "Noto Sans"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 54px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Noto Sans"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Noto Sans"
    fontSize: 34px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Noto Sans"
    fontSize: 26px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: 0px
  headline-md:
    fontFamily: "Noto Sans"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Noto Sans"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: "Noto Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Noto Sans"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  body-md:
    fontFamily: "Noto Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Noto Sans"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Noto Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  devanagari-headline:
    fontFamily: "Noto Sans Devanagari"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: 0px
  devanagari-body:
    fontFamily: "Noto Sans Devanagari"
    fontSize: 18px
    fontWeight: 500
    lineHeight: 28px
    letterSpacing: 0px
```

## Layout & Spacing

The layout uses a responsive **Fixed-Max-Width Grid** (`max-w-6xl`, 1152px) on desktop and a single-column **Fluid Grid** on mobile viewports, built on an 8px base spacing scale. Touch targets for buttons, crop cards, and form choices are at least 48px–56px tall with generous `16px`–`24px` gaps so users on basic smartphones never tap the wrong option by mistake. On mobile screens, a persistent bottom navigation bar provides one-tap access to Home, Plan, and Saved Plans.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on **Tonal Layers** and **Low-Contrast Outlines** rather than heavy drop shadows or translucent glassmorphism. Cards sit in crisp White (`#FFFFFF`) or Light Green (`#E7F0DF`) against the Warm Cream (`#FAF8EE`) canvas, separated by `1px` or `2px` solid borders (`outline-variant` `#C0C9BD` or `primary` `#28633B` when selected). No backdrop blur, neon glow, or heavy elevation shadow is used anywhere.

## Shapes

Corners are friendly, approachable, and structured—generously rounded on cards and primary buttons (`12px`–`16px`) to feel welcoming without turning into overly soft pills, while small status tags use `full` pill radii.

```yaml
rounded:
  sm: 6px
  DEFAULT: 12px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is minimal, fast, and respects `prefers-reduced-motion` and low-end smartphone performance. Only button press colour transitions and simple progress bar width changes are animated; there are no looping animations, floating badges, or decorative transitions.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: ease-out
```

## Voice & Content Strategy

- **Tone of voice:** Warm, respectful, and plain-spoken, like a knowledgeable village agricultural advisor. Never use corporate finance jargon ("ROI", "break-even analysis", "financial modelling", "AI confidence score"). Say "Minimum selling price to recover costs", "Money kept for emergencies", and "Good choice".
- **Capitalisation:** Sentence case for headings, questions, and body copy; clear verb-first labels on buttons ("Start My Farm Plan", "Find Crops for My Farm", "Save Plan Offline").
- **Multilingual clarity:** Every UI string, crop name, district, unit, and number format (`₹15,000` with Indian comma grouping) is written in natural, everyday English, Hindi, Bhojpuri, Maithili, or Magahi.
- **Error & empty states:** State what happened simply and offer one clear next step (for example, "No saved plans yet. Make your first farm plan to save it here for offline use.").

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
