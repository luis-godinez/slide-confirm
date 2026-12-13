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

	@media (prefers-reduced-motion: reduce) {
		.fill-gradient .fill {
			transition: none;
		}
	}
`;
