## The problem

Once a slide confirms, most themes draw white text ("Unlocked") on the accent colour. With
Home Assistant's default primary colour (`#03a9f4`), white on it is **2.6:1**, well below the
**4.5:1** minimum for text, in **both** light and dark mode. That's the moment the user most
needs to read the result.

Measured in Chromium on Home Assistant's default light and dark themes, 2.2.0, with
`scripts/theme-legibility.mjs` from #25 (`PHASE=confirmed`):

| theme | light | dark |
|---|---|---|
| (classic) | 7.2 | **3.5** |
| ios, glow, tonal, outline, arrows | **2.6** | **2.6** |
| soft | **2.6** | 6.5 |
| glass | **1.7** | **2.0** |
| aurora | **2.5** | **3.2** |
| sunrise | **3.2** | **3.2** |
| minimal | 14.0 | 11.0 |
| hazard | 10.6 | 10.6 |
| mono | 16.9 | 16.9 |

**Why it happens:** `#03a9f4` is a light blue, chosen by HA for accents on dark and light
backgrounds, not as a background for white text. Most themes use it as exactly that.

## Options, least to most invasive

1. **Darken only the default accent**, when no `confirmed_color` is set, just enough that
   white text clears 4.5:1. A colour the user sets is used exactly as given, and a theme
   primary that's already dark is unchanged. This fixes classic, ios, glow, tonal, outline
   and arrows. `glass`, `soft`, `sunrise` and `aurora` draw their confirmed look their own
   way and need small individual changes.
2. **Dark text on light accents**, per theme.
3. **Leave it**, and document that a darker `confirmed_color` is needed for legibility.

**A fix implementing option 1 is ready:**
[compare view](https://github.com/itsbrianburton/slide-confirm/compare/main...luis-godinez:slide-confirm:pr/6-confirmed-legibility).
Every theme measures at least 4.6:1 confirmed, light and dark, with before/after images
there. I'll open it as a PR once #26 has been reviewed, so the queue doesn't grow, or rework
it if you'd prefer option 2 or 3.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

