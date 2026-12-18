import { css } from "lit";

/**
 * Styles that exist only in this fork, kept in one file so upstream changes to
 * slider.css.ts and themes.css.ts rebase cleanly. Loaded after both, so a rule here at
 * equal specificity wins.
 */
export const forkStyles = css`
	/* ---- style keys: track_opacity, font_weight ---- */
	.track::before {
		opacity: var(--slide-confirm-track-opacity, 0.38);
	}
	.text {
		/* Fork default: medium, the built-in themes' own weight (upstream classic: 400). */
		font-weight: var(--slide-confirm-font-weight, 500);
	}

	/* ---- lock / cover look: icon and colour depth ----
	   The look's handles (config/auto-look.ts) carry a white icon on a light dashboard and a black one on a dark
	   dashboard (Home Assistant reports dark mode to the card). On light dashboards the
	   look's bright state colours mix toward black by --_sc-depth so white reads on them;
	   the liquid lens deepens on its own, so it needs less. */
	.slider {
		--_sc-icon: #fff;
		--_sc-depth: 60%;
	}
	.slider.liquid {
		--_sc-depth: 75%;
	}
	.slider.dark,
	.slider.liquid.dark {
		--_sc-icon: #1c1c1c;
		--_sc-depth: 100%;
	}
	/* The lens darkens its tint, which a black icon can't afford: lighten first. */
	.slider.liquid.dark {
		--_sc-depth: 75%;
		--_sc-toward: white;
	}

	/* ---- liquid: the lens takes on the colour it will land on as it is slid ----
	   The classic look's blend is upstream (slider.css.ts, --_landing-color); the lens tints
	   the same way. Selectors carry :not([class*="theme-"]) so they outrank the classic
	   blend, which would otherwise paint an opaque handle over the glass. */
	@supports (color: color-mix(in oklch, red, blue)) {
		.slider.liquid.dragging:not([class*="theme-"]) .handle {
			--_tint: color-mix(
				in oklch,
				var(--_landing-color) calc(var(--_p, 0) * 100%),
				var(--_handle-color)
			);
		}
	}

	/* ---- fill_style: gradient ------------------------------------------------------
	   A trail from the resting edge (fill_start_color, default transparent) to fill_color
	   at the handle. It runs to the handle's far edge and ends in a cap with the handle's
	   radius, so its end traces the handle's outline: nothing pokes out around the circle.
	   At rest (no --_fill) it is one handle long, exactly under the handle, so a snap-back
	   moves both in step. Its strength follows progress (--_p) and peaks at 80%, so text
	   over a full trail keeps 4.5:1 in dark themes. The prompt sits under the trail, so the
	   trail wipes it; outcome texts go back on top. */
	.fill-gradient .fill {
		width: var(--_fill, var(--_handle-size));
		background: linear-gradient(
			to right,
			var(--slide-confirm-fill-start-color, transparent),
			var(--_fill-color)
		);
		opacity: calc(var(--slide-confirm-fill-opacity, 1) * 0.8 * var(--_p, 0));
		border-radius: 0 calc(var(--_handle-size) / 2) calc(var(--_handle-size) / 2) 0;
		transition:
			width 300ms,
			opacity 300ms;
	}
	.fill-gradient.rtl .fill {
		background: linear-gradient(
			to left,
			var(--slide-confirm-fill-start-color, transparent),
			var(--_fill-color)
		);
		border-radius: calc(var(--_handle-size) / 2) 0 0 calc(var(--_handle-size) / 2);
	}
	.fill-gradient.dragging .fill,
	.fill-gradient.instant .fill {
		transition: none;
	}
	.fill-gradient.confirmed .fill {
		width: 100%;
	}
	.fill-gradient .fill-clip {
		z-index: 1;
	}
	.fill-gradient .handle {
		z-index: 2;
	}
	.fill-gradient.confirmed .text,
	.fill-gradient.failed .text {
		z-index: 3;
	}

	/* ---- header_position: start | end ----------------------------------------------
	   The icon / name / label beside the track instead of above it. Logical, so a card
	   with direction: rtl mirrors. header_width fixes the column so tracks line up. */
	.header-start,
	.header-end {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.header-end {
		flex-direction: row-reverse;
	}
	.header-start .header,
	.header-end .header {
		flex: 0 0 var(--_header-width, auto);
		min-width: 0;
		margin-bottom: 0;
	}
	.header-start .name,
	.header-end .name {
		font-weight: bold;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.header-start .track,
	.header-end .track {
		flex: 1 1 auto;
		min-width: 0;
	}

	/* ---- theme: liquid -------------------------------------------------------------
	   The classic look rendered as tinted glass; every colour, per-state style and fill
	   option still applies. Layers inside the track, bottom to top: track colour (::before),
	   prompt, fill (z 1), sheen (::after, z 1), outcome texts (z 3, gradient), handle (z 4).
	   The handle's tint follows the phase. --_lens deepens the tint a little so a light
	   track behind the glass can't wash out a white icon (stays >= 3:1 in light and dark). */
	.liquid .handle {
		--_tint: var(--_handle-color);
		--_lens: color-mix(in srgb, var(--_tint) 80%, black);
		z-index: 4;
		border: none;
		background:
			linear-gradient(
				180deg,
				rgba(255, 255, 255, 0.34) 0%,
				rgba(255, 255, 255, 0.06) 46%,
				rgba(255, 255, 255, 0) 60%,
				rgba(255, 255, 255, 0.12) 100%
			),
			color-mix(in srgb, var(--_lens) 84%, transparent);
		box-shadow:
			inset 0 1px 0.5px rgba(255, 255, 255, 0.75),
			inset 0 -1px 1px rgba(255, 255, 255, 0.3),
			inset 0 0 0 0.5px rgba(255, 255, 255, 0.35),
			0 4px 14px -2px rgba(0, 0, 0, 0.22),
			0 1px 3px rgba(0, 0, 0, 0.12);
		-webkit-backdrop-filter: blur(8px) saturate(1.8);
		backdrop-filter: blur(8px) saturate(1.8);
	}
	.liquid.confirmed .handle {
		--_tint: var(--_confirmed-color);
	}
	.liquid.pending .handle {
		--_tint: var(--_pending-color);
	}
	.liquid.failed-hold .handle {
		--_tint: var(--_failed-color);
	}
	/* A symmetric dark halo under the glyph (as on Apple's glass controls): it keeps an edge
	   against whatever shows through, without pulling the icon's visual weight down. */
	.liquid .handle ha-icon {
		filter: drop-shadow(0 0 1px rgba(0, 0, 0, 0.35)) drop-shadow(0 0 2px rgba(0, 0, 0, 0.2));
	}
	/* Held: the lens swells and clears a little, keeping its state colour. Only scale
	   animates during the drag, so the handle tracks the finger with no lag. */
	.slider.liquid.dragging:not([class*="theme-"]) .handle {
		background:
			linear-gradient(180deg, rgba(255, 255, 255, 0.28), rgba(255, 255, 255, 0) 55%),
			color-mix(in srgb, var(--_lens) 74%, transparent);
		-webkit-backdrop-filter: blur(1.5px) saturate(1.8);
		backdrop-filter: blur(1.5px) saturate(1.8);
		scale: 1.12;
		transition: scale 150ms ease-out;
	}
	.liquid:not(.dragging) .handle {
		transition:
			transform 300ms,
			translate 300ms,
			scale 200ms ease-out,
			border-color 300ms;
	}
	.liquid.instant .handle {
		transition: none;
	}
	/* The failure's eased glide home, which the rule above would otherwise override. */
	.liquid.returning .handle {
		transition:
			transform 600ms cubic-bezier(0.4, 0, 0.2, 1),
			translate 600ms cubic-bezier(0.4, 0, 0.2, 1),
			scale 200ms;
	}
	.liquid .handle:focus-visible:not(.pointer-focus) {
		box-shadow:
			0 0 0 3px var(--_confirmed-color),
			inset 0 1px 1px rgba(255, 255, 255, 0.85);
	}

	/* Frosted track: a soft top-lit wash and thin light rims. */
	.liquid .track::before {
		opacity: calc(var(--slide-confirm-track-opacity, 0.38) * 0.7);
	}
	.liquid .track::after {
		content: "";
		position: absolute;
		inset: 0;
		z-index: 1;
		border-radius: inherit;
		pointer-events: none;
		background: linear-gradient(180deg, rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0) 70%);
		box-shadow:
			inset 0 1px 0.5px rgba(255, 255, 255, 0.5),
			inset 0 -1px 0.5px rgba(255, 255, 255, 0.14),
			inset 0 0 0 0.5px rgba(255, 255, 255, 0.18),
			inset 0 2px 8px rgba(0, 0, 0, 0.08);
	}
	.liquid .fill-clip {
		z-index: 1;
	}
	/* At rest the trail fades away rather than tinting the empty, see-through handle. */
	.liquid.fill-gradient:not(.away) .fill {
		opacity: 0;
	}

	/* ---- quick_confirm (a moving garage door: touch or slide to stop) ----
	   The whole track is the target. pan-y hands vertical moves to the page so a scroll
	   that starts on the slider still scrolls; sideways moves reach the slider. The handle
	   breathes like the waiting glow, so it reads as live while the door moves. */
	/* Stopping waits in place: no fill sweeping across the track. */
	.in-place .fill {
		width: 0;
	}
	.quick .track,
	.quick .handle {
		touch-action: pan-y;
		cursor: pointer;
	}
	.slider:not([class*="theme-"]).quick .handle::after {
		content: "";
		position: absolute;
		inset: -2px;
		border-radius: 50%;
		box-shadow: 0 0 8px 2px var(--_pending-color);
		pointer-events: none;
		opacity: 0;
		animation: slide-confirm-pulse 1.2s ease-in-out infinite;
	}

	@media (prefers-reduced-motion: reduce) {
		.fill-gradient .fill,
		.liquid .handle,
		.liquid.dragging .handle,
		.liquid.returning .handle {
			transition: none;
		}
		.slider:not([class*="theme-"]).quick .handle::after {
			animation: none;
			opacity: 0.6;
		}
	}
`;
