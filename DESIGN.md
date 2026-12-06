---
name: EduFlow
description: Youthful, colorful Vietnamese learning, with calm task-focused screens.
colors:
  primary: "oklch(0.50 0.215 266)"
  foreground: "oklch(0.24 0.035 266)"
  background: "oklch(1 0 0)"
  muted-foreground: "oklch(0.46 0.026 266)"
  surface-blue: "oklch(0.95 0.025 266)"
  surface-mint: "oklch(0.95 0.045 160)"
  surface-peach: "oklch(0.95 0.04 55)"
  surface-lilac: "oklch(0.95 0.035 300)"
  ink-blue: "oklch(0.39 0.15 266)"
  ink-mint: "oklch(0.34 0.075 160)"
  ink-peach: "oklch(0.38 0.09 45)"
  ink-lilac: "oklch(0.39 0.12 300)"
typography:
  body:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    lineHeight: 1.6
  label:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
rounded:
  lg: "1rem"
  xl: "1.4rem"
spacing:
  sm: "0.5rem"
  md: "1rem"
  lg: "1.5rem"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.background}"
  input:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    height: "2.75rem"
---

# EduFlow design system

## Overview

The user selected and confirmed a youthful, colorful, lively Vietnamese learning experience. Learners discover possibilities in a bright public space, then move into a calmer workspace to study. Colorful topic surfaces create character without competing with lessons. Existing blue identity is retained. Desktop discovery uses generous spacing; mobile preserves actions and stacks content naturally.

## Colors

Canonical tokens live in src/app/globals.css and use OKLCH. Blue anchors actions. Mint, peach and lilac organize topics and supporting moments, paired with their matching dark inks. Semantic error/success states remain distinct and include text or icons. Dark mode has its own surface/ink pairs; do not hard-code white text on pastel backgrounds.

## Typography

Inter includes Vietnamese support. Use one family for forms, navigation, data and headings. App headings remain compact; public display headings may be larger but must fit 360px. Body prose stays readable, generally 65–75 characters per line. Vietnamese copy should be direct and supportive, without enterprise jargon or unsupported promises.

## Elevation

Surfaces use tonal contrast and thin borders. Course-card hover may lift 3px with a soft shadow over 180ms; no nested card stacks or decorative glass. Dropdown, sticky, modal, toast and tooltip layers have semantic tokens. Focus is visible and not replaced by hover effects.

## Components

Buttons, inputs and navigation reuse the existing Base UI components. Inputs have a 44px default height, persistent labels and readable placeholders. Course cards are navigable, filters expose their selection, and mobile navigation has a labeled trigger. Empty states explain the next action. Loading and errors preserve context. Primary layouts have a keyboard skip target. Motion respects prefers-reduced-motion and content is visible before animation.

## Do's and Don'ts

- Do use colorful topic surfaces and encouraging copy with a clear primary action.
- Do preserve real data, accessible names, keyboard navigation and responsive reading order.
- Do show explicit demo/configuration states when needed.
- Don't invent learner counts, reviews, credentials or refund promises.
- Don't use gradient text, arbitrary decorative badges or repetitive marketing cards.
- Don't hide enrollment actions on mobile or silently replace an error with fabricated success.
