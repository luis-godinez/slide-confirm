
> **Part 6 of 6 in the stack listed in #27; stacked on #23–#26 and #28**, so the diff below also shows their commits until they merge. Only the last commit is new here. It touches
> `slider.css.ts`, `themes.css.ts`, one class in `slider.ts`, tests, README and CHANGELOG.

Fixes #22, using option 1 from that issue. Two related changes, both about the handle and
the confirmed state being readable through the whole slide.

## 1. Confirmed text is legible in every theme (#22)

**The problem.** Once confirmed, most themes put white text on the accent. Home Assistant's
default accent `#03a9f4` is a light blue: white on it is **2.6:1**, against the **4.5:1**
text minimum, in light and dark (full table in #22).

**The fix.**

- **The default accent is capped at OKLCH lightness 0.55.** That's the lightness at which
  white text clears 4.5:1. It applies only when no `confirmed_color` is set, and only lowers
  lightness: a theme primary that is already dark enough is unchanged, and a colour the user
  sets is used exactly as given.
- **Why lightness, not a fixed darkening:** a fixed mix toward black (e.g. 70%) also darkens
  primaries that were already fine, and can still leave very light ones short. Capping
  lightness changes exactly what's needed.
- **Why it's safe on older WebViews:** it uses CSS relative colour syntax inside
  `@supports`. Without support, the accent is the plain theme colour, exactly as today.
- **Four themes draw their confirmed look their own way** and get small individual changes:
  - `glass`: white text, on a gradient kept close to the accent (its top was 55% white,
    so the ink text there was 1.7–2.0:1).
  - `soft`: the accent *as text* on the card colour, so it's mixed toward the theme's ink
    (lighter on dark cards, darker on light ones), the same technique #25 uses for `tonal`
    and `outline`.
  - `sunrise`, `aurora`: dark text on their fixed bright gradients; white was 2.5–3.2:1
    there.

**Measured** (`PHASE=confirmed node scripts/theme-legibility.mjs`, WCAG ratio):

| | light before → after | dark before → after |
|---|---|---|
| classic | 7.2 → 5.5 | **3.5** → 4.9 |
| ios, glow, tonal, outline, arrows | **2.6** → 4.6 | **2.6** → 4.6 |
| glass | **1.7** → 4.6 | **2.0** → 4.6 |
| soft | **2.6** → 8.5 | 6.5 → 6.3 |
| sunrise | **3.2** → 5.5 | **3.2** → 5.5 |
| aurora | **2.5** → 6.9 | **3.2** → 5.4 |
| minimal, hazard, mono | unchanged (≥ 10.6) | unchanged |

Resting prompts (#25) still measure at least 4.6:1 in every theme with the deeper accent.

![confirmed state, before and after, light and dark](https://github.com/luis-godinez/slide-confirm/raw/evidence/29/confirmed-themes.png)

## 2. Classic look: the handle takes on the colour it will land on

**The problem.** While you slide, the handle keeps its resting colour, then jumps to the
confirmed (or waiting) colour the instant you let go. With per-state colours, e.g. the lock
recipe's green "locked" handle and orange "unlocking" wait, that's a visible snap from one
colour to another at the very moment you're checking whether it worked.

**The change.**

- **The handle blends** from its own colour toward the colour it will land on, by progress
  (`--_p`, already set for the themes). That's the confirmed colour, or the waiting colour
  with `reset_delay: 0` (new `waits` class). Letting go at the end is then no jump.
- **Why OKLCH:** the blend is mixed in OKLCH so the midpoints stay clean. Green to orange
  passes through yellow instead of the olive that an sRGB mix gives.
- **The icon stays legible over the blend.** Today it switches from the text colour to the
  confirmed text colour at the moment of confirming. Here it switches once the handle has
  moved (15%), to dark or white by the lightness of the colour actually under it. An
  `icon_color` the user sets always wins.
- **Scope:** classic look only. The themes have their own handle designs and are untouched.
  Released early, the handle eases back with the existing 300 ms transition.
- **Older WebViews:** without OKLCH `color-mix()`, the handle behaves as today. Without
  relative colours, the icon does.

**Measured:** icon against handle at 0–100% of a slide, default look and the lock recipe,
light and dark: **at least 3.8:1** everywhere (3:1 is the minimum for icons).

| default look, before → after | lock recipe colours, before → after |
|---|---|
| ![default look](https://github.com/luis-godinez/slide-confirm/raw/evidence/29/blend-default.gif) | ![lock recipe](https://github.com/luis-godinez/slide-confirm/raw/evidence/29/blend-recipe.gif) |

## Evidence

- **Tests:** three new component tests. A light primary is capped until white on it clears
  4.5:1 (fails on the base); a dark primary is unchanged; an explicit `confirmed_color` is
  used exactly. 179 total, `npm run check` passes.
- **Docs:** README style table (`confirmed_color` default), the lock recipe, CHANGELOG
  (Fixed: #22; Added: the blend). README GIFs re-recorded with `npm run gifs`.
- **Not regenerated:** `img/themes.png` is a hand-made screenshot; its confirmed column now
  differs slightly. Happy to regenerate it if you share how it was made.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

