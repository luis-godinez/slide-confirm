import { css } from "lit";

/**
 * Card styles. `ha-card` already pads a slotted `.card-content` (16px, less
 * under a header), so only the slider spacing is handled here: the first and
 * last slider drop their outer margins via CSS shadow parts.
 */
export const cardStyles = css`
	:host {
		display: block;
	}

	ha-card {
		height: 100%;
		box-sizing: border-box;
	}

	/* Fork: sliders sit in a column separated by a real gap (style: row_gap), so the space
	   is only ever between tracks, never above the first or below the last. */
	.card-content {
		display: flex;
		flex-direction: column;
		gap: var(--slide-confirm-row-gap, 8px);
	}

	slide-confirm-slider::part(slider) {
		margin: 0;
	}
`;
