
> **Part 5 of 6 in the stack listed in #27; stacked on #23–#26**, so the diff below also shows their commits until they merge. Only the last commit is new here: README, a recording script and four GIFs; no card code
> changes.

## 1. Recipes: a lock and a garage door, one slider each way

**Why.** Locks and garage doors are the card's most common use, and v2-plan.md lists
"examples for lock / cover" for the README. Getting one right takes several non-obvious
choices: which states to list, explicit services rather than a toggle, what shows while
offline. These recipes make those choices once, with the reasons next to them.

**What.** Two copy-paste configs built on `states:` and the waiting/failure options from #26:

- **Lock:** rests left while locked (slide right to unlock), right while unlocked (slide left
  to lock). "Unlocking…" / "Locking…" while waiting; "The lock didn't respond" on failure.
- **Garage door:** the same pattern for a cover, with a longer timeout because doors are slow.

**Why each recipe is written the way it is** (also explained under each recipe):

- **Only the two resting states are listed.** `jammed`, `unavailable`, `opening` and so on
  then disable the slider with Home Assistant's own state text. An offline lock never looks
  locked and can't be slid.
- **Each state has its own explicit service** (`lock.unlock` / `lock.lock`), never a toggle.
  A stale state can then only ever repeat the command the lock is already in.
- **A warning icon shows in the disabled states** instead of a chevron that invites a slide.
- **A waiting icon** (`icon_pending`: lock-clock, hourglass) replaces the default checkmark,
  which would read as "done" while the lock is still working.
- **Colours are Home Assistant's own state colours:** `--state-lock-locked-color` (green),
  `-unlocked-` (red), `-locking-` / `-unlocking-` (orange), and for covers
  `--state-inactive-color` (grey) and `--state-cover-active-color` (blue). These are the
  variables HA's tile and entity cards use (`src/resources/theme/color/color.globals.ts` in
  the frontend), so the slider matches the rest of the dashboard, and a theme that restyles
  lock or cover states restyles it too.
- **Dark icons on those colours** (`icon_color`, from #26): white on HA's green, orange and
  grey is under 3:1. They're set **per state**, so the disabled states keep the theme's own
  handle and icon.
- **`fill_opacity: 0.4`** keeps "Unlocking…" readable over the orange fill on dark
  dashboards.

![both recipes in every state they can be in, light and dark](https://github.com/luis-godinez/slide-confirm/raw/evidence/28/recipes.png)

## 2. GIFs instead of a static screenshot and a video link

**Why.**

- **The screencast doesn't play everywhere.** It's a GitHub video attachment, and HACS shows
  this README inside Home Assistant, where it doesn't play.
- **A screenshot can't show a gesture,** and the gesture is the whole card.
- **GIFs autoplay everywhere:** on GitHub, in HACS and on the community forum.

**What.** Four short GIFs, recorded from the real card build (`dist/slide-confirm.js`) on
HA's default light and dark themes, using the recipes above:

| GIF | Shows | Size |
|---|---|---|
| `lock.gif` | Unlock → "Unlocking…" → rests on the other side → lock | ~370 KB |
| `garage.gif` | Dark theme; the door waits while opening and closing | ~460 KB |
| `failure.gif` | The lock doesn't answer: failure at the end, then glides back | ~380 KB |
| `release-early.gif` | Let go halfway: springs back, nothing runs | ~140 KB |

**Reproducible.**

- **Script:** `scripts/record-gifs.mjs` drives the card with scripted, eased gestures in
  Chromium (Playwright, already a dev dependency) against a small fake Home Assistant, and
  encodes with `gifenc`.
- **Two small dev-only dependencies:** `gifenc` 1.0.3 and `pngjs` 7.0.0, both MIT with no
  dependencies of their own.
- **One command:** `npm run gifs` re-records all four from the current build in about 25 s,
  so the GIFs never drift from the code. `node scripts/record-gifs.mjs lock` records one.

## Notes

- **Old media kept.** `img/screenshot.png` and `img/demo.mp4` are no longer referenced but
  aren't deleted; that's your call (the screenshot was added for HACS in 2024).
- **Links resolve after merge.** The GIF links use the same absolute `raw/main/img/...` form
  as the existing images (which works inside HACS), so they show once this is merged.
- **Checked:** every full card config in the README (9 blocks) runs through
  `normalizeConfig` with no errors or warnings
  ([output](https://github.com/luis-godinez/slide-confirm/blob/evidence/28/readme-configs-check.txt));
  the one error is the existing `card_mod` snippet, which deliberately elides its sliders.
  `npm run check` passes (176 tests).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

