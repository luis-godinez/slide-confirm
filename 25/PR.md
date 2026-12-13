> **Stacked on #23 and #24 (independent of them in substance: its changes are `themes.css.ts`, the measuring script, an ESLint entry for `scripts/` and a CHANGELOG line).** GitHub shows those commits here too; only the last commit is new in this PR. Happy to rebase once the earlier ones are merged or reworked.

## The problem

Most built-in themes draw the prompt ("Slide to unlock") at a fixed fraction of Home
Assistant's text colour, to look soft. On HA's default **light** theme that falls below
**4.5:1**, the WCAG minimum for text, in 10 of the 12 themes (3 of them also in dark). `glass` is
the extreme case: it hard-codes white text, so on a light card the prompt is invisible
(**1:1**).

This matters more than usual for this card: the prompt tells you which way to slide and
what will happen, often on a wall tablet, at a glance, in daylight.

## The fix

Each theme's prompt is raised by **the least that reaches 4.6:1** (a small margin over 4.5)
in **both** light and dark, so the themes keep as much of their softness as possible and stay
distinct from each other. `glass` follows the theme's text colour instead of fixed white,
with a shadow taken from the card background so it still glows on dark. One file
(`themes.css.ts`), 11 values; no new options.

**Why per-theme values rather than one rule:** each theme mixes the text differently (ink
fraction, accent mix, shimmer gradient), so one shared value would either under-fix some or
flatten others.

## Measured (prompt text vs the track behind it, WCAG ratio)

Rendered in Chromium on Home Assistant's default light and dark themes;
`scripts/theme-legibility.mjs` (included, `PHASE=confirmed` for the confirmed state).

| theme | light 2.2.0 → PR | dark 2.2.0 → PR | change |
|---|---|---|---|
| ios | 2.8 → 4.6 | 3.5 → 5.3 | shimmer base 55% → 77% ink |
| minimal | 2.7 → 4.6 | 3.5 → 5.4 | 45% → 64% ink |
| glow | 4.1 → 4.7 | 5.1 → 5.6 | 60% → 64% ink |
| glass | **1.0** → 4.7 | 8.6 → 5.3 | white → 63% ink, card-coloured shadow |
| tonal | 3.7 → 4.6 | 5.9 → 6.4 | accent 70% → 58% (mixed with ink) |
| sunrise | 4.1 → 4.6 | 4.9 → 5.4 | 60% → 64% ink |
| outline | 2.6 → 4.7 | 6.5 → 7.9 | accent → accent 67% + ink |
| soft | 2.4 → 4.7 | 3.2 → 5.9 | 40% → 63% ink |
| hazard | 4.1 → 4.6 | 4.9 → 5.4 | 60% → 64% ink |
| aurora | 4.1 → 4.6 | 5.0 → 5.4 | 60% → 64% ink |
| arrows | 13.9 (unchanged) | 10.8 | dim chevrons 25% → 45% ink, so the direction cue is visible; the shimmer is unchanged |
| mono, classic | unchanged | unchanged | none |

## Before / after

Each theme at rest, 2.2.0 on the left, this PR on the right, light and dark.

![themes at rest, before and after](https://github.com/luis-godinez/slide-confirm/raw/evidence/25/themes-rest.png)

## Scope

- **Changed:** the rest and mid-swipe prompt. Also `glass` once confirmed or waiting: it has
  no separate confirmed text colour, so its outcome text follows the prompt's new colour
  instead of fixed white (#22's fix gives it an explicit one).
- **Unchanged:** every other theme's confirmed and waiting states are pixel-identical to
  2.2.0, except `aurora` on dark, whose blurred gradient differs by at most 6/255 (colour
  rounding, not visible).
- **Not in this PR:** white text on the default accent once *confirmed* is also below the
  minimum in most themes. That changes each theme's confirmed design, so it's raised
  separately in #22.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

