Two small bug fixes in `slider.ts`, each with a regression test that fails on 2.2.0 and
passes here. No new options, no visual changes.

## 1. A slide started before the slider became disabled could still run its action

**Steps:** a lock slider with `disabled_states: [jammed]`. Start sliding, then the lock
reports `jammed` while your finger is down. Finish the gesture.

- **2.2.0:** the action runs (`lock.unlock` sent while jammed). The mid-slide drop added
  in 2.1.0 only fires for a `states:` change; `disabled_states` and the `disabled` property
  are never re-checked on release.
- **This PR:** the slide is dropped when the slider becomes disabled, the same way a
  `states:` change already drops it, and `_confirm()` refuses to fire while disabled, so
  no path (pointer or keyboard) can get past it.

![disabled mid-slide, before vs after](https://github.com/luis-godinez/slide-confirm/raw/evidence/23/disabled-mid-slide.gif)

## 2. A slider confirmed when the card was disconnected stayed confirmed forever

**Steps:** `reset_delay: 0` with an entity. Confirm, then switch dashboard views (HA
disconnects the card) and come back.

- **2.2.0:** `disconnectedCallback` cleared the reset timer but left `_confirmed` set, so
  the slider comes back showing the confirmed text with nothing left to reset it.
- **This PR:** disconnect returns the slider to rest.

![disconnect while confirmed, before vs after](https://github.com/luis-godinez/slide-confirm/raw/evidence/23/disconnect.gif)

## Evidence

- **Tests:** three new component tests. On 2.2.0 all three fail
  ([`tests-before-fix.txt`](https://github.com/luis-godinez/slide-confirm/blob/evidence/23/tests-before-fix.txt)); with this PR they pass ([`tests-after-fix.txt`](https://github.com/luis-godinez/slide-confirm/blob/evidence/23/tests-after-fix.txt)).
  `npm run check` passes (155 tests).
- **Themes untouched:** all 12 themes × rest / held / confirmed / waiting × HA light and
  dark (96 renders) are pixel-identical to 2.2.0, and no computed style changes.
- **Bundle:** +127 B raw, +31 B gzip.
- **CHANGELOG:** `[Unreleased] → Fixed`.

The GIFs come from one script driving both builds side by side with the same gestures;
the log line under each slider shows whether Home Assistant was asked to run an action.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

