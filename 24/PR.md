> **Stacked on #23.** GitHub shows those commits here too; only the last commit is new in this PR. Happy to rebase once the earlier ones are merged or reworked.

Three small accessibility fixes to the handle. No new options. 

## 1. The focus ring stayed on after every touch or click

`_onPointerDown` focuses the handle deliberately, so arrow keys work after a click
(slider.ts comment). The browser then treats the handle as `:focus-visible`, so the 3px
ring appears on every touch and stays after release until you tap elsewhere. The ring is
for keyboard users.

- **This PR:** pointerdown marks the focus as pointer focus; the ring rule skips it; any
  arrow key (or blur) clears the mark. Keyboard users still get the ring the moment they
  use a key.

![touch-slide and release, then an arrow key](https://github.com/luis-godinez/slide-confirm/raw/evidence/24/focus-after-touch.gif)

## 2. Tap highlight

Mobile browsers flash a grey tap highlight over the handle (`rgba(0,0,0,.18)` in
Chromium). It's now `transparent`; the handle already gives its own feedback.

## 3. A confirm was never announced

`aria-label` and `aria-valuenow` describe the slider, but nothing told a screen-reader user
that the slide had confirmed. The confirmed text (`text_confirmed`) is now announced once
through a visually hidden `role="status"` / `aria-live="polite"` region. It's empty at
rest, so nothing else is announced.

## Evidence

- **Tests:** three new component tests fail on the base branch
  ([`tests-before-fix.txt`](https://github.com/luis-godinez/slide-confirm/blob/evidence/24/tests-before-fix.txt)) and pass here ([`tests-after-fix.txt`](https://github.com/luis-godinez/slide-confirm/blob/evidence/24/tests-after-fix.txt)). `npm run check` passes
  (158 tests).
- **Themes untouched:** 96/96 renders are pixel-identical to 2.2.0. The only computed
  style change anywhere is the classic look's `.handle` box-shadow after pointer focus
  (the ring removed).
- **Not included:** reduced motion for the theme animations. `themes.css.ts` already
  handles it.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

