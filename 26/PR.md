> **Stacked on #23, #24 and #25.** GitHub shows those commits here too; only the last commit is new in this PR (it uses the status region from #24 for announcements). Happy to rebase once the earlier ones are merged or reworked.

## The problem

With `reset_delay: 0` the slider waits for the entity, but:

- **Waiting looks the same as done.** The handle just shows the confirmed look.
- **A lock that never responds isn't flagged.** After the fixed 30 s cap the slider
  quietly resets to "Slide to unlock", so the user has no way to tell the action didn't
  take. On a door lock or a garage door that's the important case.

## What this adds

- **Waiting:** the handle holds at the far end, a shade deeper than the confirmed colour,
  with a soft glow, and shows `text_pending` / `icon_pending` (default: the confirmed text
  and icon, so existing configs read the same).
- **Failure:** the entity doesn't change within `confirm_timeout` (ms, default 30000, the
  old cap), comes back to its starting state (jammed and re-locked), or goes
  `unavailable`. The handle holds where the user left it in `failed_color` with one small
  shake and `text_failed` / `icon_failed` (1.4 s), then glides home (0.6 s). Input is
  ignored until it's home. `haptic: true` adds HA's `failure` haptic. The outcome is
  announced through the status region added in #24.
- **Options:** all four texts and icons can be set per `states:` entry.
  `pending_color` / `failed_color` are `style` keys. Everything is in the visual editor.
- **Rules kept:** a full slide is still required, and nothing signals success before the
  entity confirms.

![lock answers: before vs after](https://github.com/luis-godinez/slide-confirm/raw/evidence/26/lock-success.gif)
![lock never answers (30 s cap shown 10× faster on both sides): before vs after](https://github.com/luis-godinez/slide-confirm/raw/evidence/26/lock-timeout.gif)

## Handle colours: `icon_color` and `fill_color`

With per-state handle colours and the new waiting/failure colours, these are the two
colours that still can't be set.

- **`icon_color`:** the handle icon inherits the slider's text colour, and the only way to
  change it is `text_color`, which also recolours the track text. So a per-state handle
  colour can't be given a legible icon. An orange "unlocked" handle in dark mode puts HA's
  light text colour on orange at **1.5:1**; with `icon_color: "#1a1a1a"` on that state
  it's **8.9:1** in both modes. (`confirmed_text_color` only applies after confirming.)
- **`fill_color`:** the fill and the confirmed handle share `confirmed_color`, so the trail
  can't preview the state you're moving to.
- **Unset, nothing changes:** the icon inherits the text colour and the fill uses
  `confirmed_color`, as now. Both work at card, slider and `states:` entry level.

![unlocked handle, before vs after, light and dark](https://github.com/luis-godinez/slide-confirm/raw/evidence/26/unlocked-handle.png)

## Behaviour changes (CHANGELOG "Changed")

- **The 30 s cap** now ends in the failure state instead of a silent reset.
- **An entity that comes back to its starting state, or goes unavailable,** is reported as
  a failure instead of a success. A momentary relay that turns itself back off within one
  update looks the same; the README recommends `reset_delay > 0` for those.
- **A `confirm_timeout` under 1000 gets a hint** ("12 is 12 ms; did you mean 12000?"), since
  it's easy to write seconds.

## Design notes

- **Normalized configs only change when the new keys are used.** The texts and
  `confirm_timeout` are kept only when set; defaults are resolved at render.
- **`confirm_timeout` is in ms, like `reset_delay`.** It warns when set without `entity` +
  `reset_delay: 0`.
- **No `color-mix()` on the default path without a fallback.** The deeper waiting colour
  sits behind `@supports`, falling back to the confirmed colour, so the handle can't turn
  transparent on old WebViews (the PR #17 class of bug).
- **The glow is compositor-only:** it animates `opacity` on a pseudo-element, so a 30 s wait
  doesn't repaint every frame on wall tablets. Classic look only.
- **Themes keep their own handle styles.** Under a built-in theme only the text and icon
  change (tested under `ios`). With none of the new options set, all 96 theme renders are
  pixel-identical to the base.
- **Reduced motion** turns off the glow, the shake and the eased return.

## Evidence

- **Tests:** 18 new or updated tests (component, normalize, editor round-trip), 176 total.
  `npm run check` passes. The three colour-key tests fail on the base and pass here
  ([before](https://github.com/luis-godinez/slide-confirm/blob/evidence/26/colour-keys-tests-before.txt) /
  [after](https://github.com/luis-godinez/slide-confirm/blob/evidence/26/colour-keys-tests-after.txt)).
- **Colour keys and themes:** no computed style changes for existing configs. 90 of 96 theme
  renders are pixel-identical; the other 6 are `aurora`, whose blurred gradients differ by at
  most 6/255 in one channel (rounding from the fill colour passing through one more CSS
  variable, not a visible change).
- **Docs:** README has a new "Waiting and failure" section, options and style rows, and
  updated `states` and lock examples. The demo page has a new "A lock that doesn't answer"
  card.
- **Bundle:** +1.6 kB gzip.

🤖 Generated with [Claude Code](https://claude.com/claude-code)


