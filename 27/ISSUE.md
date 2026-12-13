I use this card for Yale locks and garage doors and had been running a locally modified v1
build. Moving to v2, I split what's general into PRs, each with tests and before/after
evidence (one script drives 2.2.0 and the PR side by side). Listing them here so you can take
them in any order, reimplement, or decline. Each PR's description starts with the problem
and why it's solved that way, so it can be judged on its own.

**The stack, in merge order.** Each PR builds on the one before it, so until the earlier
ones merge, a later PR's diff also shows their commits. Each description says which commits
are new. Together they're what I run day to day, minus the fork-only extras listed below.

| | What | Kind |
|---|---|---|
| #23 | A disabled slider could still fire; confirmed state stuck after a view switch | fix |
| #24 | Focus ring lingering after touch, tap highlight, confirm not announced | a11y fix |
| #25 | Theme prompt text unreadable on light dashboards | fix |
| #26 | Waiting and failure states for `reset_delay: 0`, plus `icon_color` / `fill_color` | feature |
| #28 | Lock and garage door recipes in Home Assistant's state colours; README GIFs recorded from the build (`npm run gifs`), since the screencast doesn't play inside HACS | docs |
| #29 | Fixes #22 (option 1): every theme ≥ 4.6:1 confirmed. Classic look: the handle takes on the colour it will land on as you slide, so there's no colour jump on release | fix |

Issue #22 (confirmed-state contrast) is fixed by #29.

**Not proposed:** a header beside the track (it shortens the track, which v2-plan.md rules
out), a gradient trail, a "liquid glass" look, and an automatic lock / cover look: a slider
whose entity is a `lock.*` or `cover.*` and that has no action of its own gets #28's recipe
without any config. That config is an error today ("confirm_action is required"), so it
changes no working setup. These stay in my fork; #28 gives the same lock and garage setups
through `states:` with no new options. If the automatic look would be welcome, it's ready to
offer.

Evidence for everything (GIFs, renders, contrast measurements, test output) is on the
[`evidence` branch](https://github.com/luis-godinez/slide-confirm/tree/evidence).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

