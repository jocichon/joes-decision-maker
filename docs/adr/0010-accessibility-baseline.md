# ADR 0010: Accessibility baseline

- **Status:** Accepted
- **Date:** 2026-12-19
- **Deciders:** jocichon

## Context

The app is used on phones by family members of different ages and abilities. A clear baseline makes every PR checkable against the same rules.

## Options

### Option A: WCAG 2.2 level AA, plus a few app-specific rules

- **Pros:** a recognised standard; covers contrast, touch targets, keyboard and screen-reader use; achievable for a small app.
- **Cons:** a little extra work on every UI change.

### Option B: Best effort, with no stated standard

- **Pros:** faster in the moment.
- **Cons:** nothing to check against; problems pile up unnoticed.

## Decision

Use **Option A**. Every UI change must meet:

### Contrast

- Text at least **4.5:1** against its background; large text (24 px+, or about 18.7 px+ bold) at least **3:1**.
- Wheel slice colours are chosen so their labels pass 4.5:1.

### Touch and controls

- Tap targets at least **44 × 44 px**. That's stricter than AA, which asks for 24 × 24 px; 44 px is the AAA level and Apple's guideline.
- Real `<button>`, `<a>` and `<input>` elements with `<label>`s; never a clickable `<div>`.
- Icon-only buttons get an `aria-label`. Visible focus styles on every control.

### Motion

- Respect `prefers-reduced-motion`: with it on, the wheel and die show the result immediately, with no spin or tumble.
- No flashing content.

### Screen readers

- The result ("Go with Park trip!" / "Tonight you're having Ramen Bar") is announced through an `aria-live="polite"` region.
- Decorative graphics (wood grain, pointer, die shadow) are hidden from screen readers.

### Text

- Body text at least 16 px; form inputs at 16 px so iPhones don't zoom in on focus.
- Layout still works at 200% text zoom.

## How it's checked

- In each PR: contrast checked for any new colour pair, and the change tried with reduce-motion on.
- Before release: a pass with VoiceOver on iPhone and TalkBack on Android.
