# Evidence for the upstream proposals

One folder per issue or pull request on
[itsbrianburton/slide-confirm](https://github.com/itsbrianburton/slide-confirm). Each holds
its description (`PR.md` or `ISSUE.md`) and the evidence it links to: before/after images and
GIFs, contrast measurements, and test output from before and after the change.

The pull requests are stacked on upstream v2.2.0 (`e72be70`) in this order, one commit each,
and each passes `npm run check` on its own.

| Folder | Upstream | Branch | What |
|---|---|---|---|
| `22` | issue #22 | | Confirmed-state text contrast in most themes (fixed by #29) |
| `23` | #23 | `pr/1-disabled-and-disconnect` | A disabled slider could still fire; confirmed state stuck after a view switch |
| `24` | #24 | `pr/2-a11y` | Focus ring only for keyboard, no tap highlight, confirm announced |
| `25` | #25 | `pr/3-theme-legibility` | Theme prompt text readable on light dashboards (≥ 4.6:1) |
| `26` | #26 | `pr/4-waiting-and-failed` | Waiting and failure states; `icon_color` / `fill_color` |
| `27` | issue #27 | | Overview of the proposals |
| `28` | #28 | `pr/5-docs` | Lock and garage recipes in HA state colours; README GIFs |
| `29` | #29 | `pr/6-confirmed-legibility` | Fixes #22; the handle takes on its landing colour |

**Measurements.** Contrast figures are WCAG ratios, measured in Chromium on Home Assistant's
default light and dark themes with `scripts/theme-legibility.mjs` (added in #25): the text's
computed colour against the rendered pixels behind it.
