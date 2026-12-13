import type { SliderConfigInput, SliderPreset, SliderStateInput, StyleConfig } from "./schema";

/**
 * Presets expand into an ordinary `states:` map before normalization, so they
 * add no runtime behaviour of their own. Only the two resting states are
 * listed: transitional and fault states (locking, unlocking, jammed, open,
 * opening, closing, unavailable, unknown) stay unlisted, which disables the
 * slider and shows Home Assistant's own state text. An offline lock is never
 * presented as locked.
 */

/**
 * Colours follow Home Assistant's own state palette (the one tile and entity cards use),
 * so a theme that restyles lock or cover states restyles the slider too. The handle shows
 * the current state; the trail, the confirmed flash and the waiting glow use the
 * in-progress colour (HA's locking/unlocking, opening/closing); the next state's colour
 * arrives with the state. Icons are dark: white on HA's green, grey or orange is under 3:1.
 */
/** Trail strength (fill_opacity): 0.6 keeps the prompt and "Unlocking…" >= 4.5:1 on dark dashboards. */
const TRAIL = 0.6;
/** A Home Assistant state colour, a shade deeper on light dashboards (--_sc-depth, set in
 *  fork.css.ts) so the white icon there reads on it; under liquid glass on a dark
 *  dashboard, a shade lighter (--_sc-toward), offsetting the lens, for the black icon. */
const ha = (name: string, fallback: string) =>
	`color-mix(in srgb, var(--${name}, ${fallback}) var(--_sc-depth, 100%), var(--_sc-toward, black))`;
/** The handle icon contrasts with the dashboard: white on a light dashboard, black on a
 *  dark one (--_sc-icon, set in fork.css.ts), the same in every state and phase, so it
 *  never changes colour while sliding or waiting. */
const ICON = "var(--_sc-icon)";
/** `rest` is the state's own colour, or none for the theme's plain handle; `moving` the
 *  in-progress one (trail, confirmed flash, waiting glow). */
const look = (rest: string | undefined, moving: string, trail: number): StyleConfig => ({
	...(rest ? { handle_color: rest } : {}),
	icon_color: ICON,
	confirmed_text_color: ICON,
	fill_color: moving,
	confirmed_color: moving,
	pending_color: moving,
	failed_color: FAILED,
	// HA's state colours are bright mid-tones: a lighter trail keeps the prompt and
	// "Unlocking…" readable over it on dark dashboards.
	fill_opacity: trail,
});
const FAILED = ha("error-color", "#db4437");
// Home Assistant's own names (frontend color.globals.ts): unlocking while leaving
// "locked", locking while leaving "unlocked"; both orange by default.
const UNLOCKING = ha("state-lock-unlocking-color", "var(--orange-color, #ff9800)");
const LOCKING = ha("state-lock-locking-color", "var(--orange-color, #ff9800)");
const LOCKED = look(ha("state-lock-locked-color", "var(--green-color, #4caf50)"), UNLOCKING, TRAIL);
const UNLOCKED = look(ha("state-lock-unlocked-color", "var(--red-color, #f44336)"), LOCKING, TRAIL);
// Open and moving covers: HA's cover "active" colour, blue by default.
const COVER_MOVING = ha("state-cover-active-color", "var(--blue-color, #2196f3)");
// A closed door is the quiet resting state: Home Assistant's inactive grey, which carries
// the white (light) or black (dark) icon where the theme's plain handle could not.
const CLOSED = look(ha("state-inactive-color", "var(--grey-color, #9e9e9e)"), COVER_MOVING, TRAIL);
const OPEN = look(COVER_MOVING, COVER_MOVING, TRAIL);

interface PresetDefinition {
	/** Slider-level defaults, applied only where the user left the key unset. */
	slider: Partial<SliderConfigInput>;
	states: (entity: string) => Record<string, SliderStateInput>;
	/** Entity domain the preset is written for; anything else gets a warning. */
	domain: string;
}

const action = (service: string, entity: string) => ({
	action: "perform-action",
	perform_action: service,
	target: { entity_id: entity },
});

export const PRESET_DEFINITIONS: Readonly<Record<SliderPreset, PresetDefinition>> = {
	lock: {
		domain: "lock",
		// The slider-level icon shows in unlisted states (jammed, offline, …), where the
		// slider is disabled: a warning, not a chevron that suggests it can be slid.
		slider: { reset_delay: 0, confirm_timeout: 20_000, icon_unconfirmed: "mdi:lock-alert" },
		states: (entity) => ({
			locked: {
				direction: "ltr",
				text_unconfirmed: "Slide to unlock",
				text_pending: "Unlocking…",
				icon_unconfirmed: "mdi:lock",
				icon_pending: "mdi:lock-clock",
				style: LOCKED,
				confirm_action: action("lock.unlock", entity),
			},
			unlocked: {
				direction: "rtl",
				text_unconfirmed: "Slide to lock",
				text_pending: "Locking…",
				icon_unconfirmed: "mdi:lock-open-variant",
				icon_pending: "mdi:lock-clock",
				style: UNLOCKED,
				confirm_action: action("lock.lock", entity),
			},
		}),
	},
	cover: {
		domain: "cover",
		// Garage doors commonly take 15-25 s to travel; pending holds through opening/closing.
		slider: { reset_delay: 0, confirm_timeout: 60_000, icon_unconfirmed: "mdi:garage-alert" },
		states: (entity) => ({
			closed: {
				direction: "ltr",
				text_unconfirmed: "Slide to open",
				text_pending: "Opening…",
				icon_unconfirmed: "mdi:garage",
				icon_pending: "mdi:timer-sand",
				style: CLOSED,
				confirm_action: action("cover.open_cover", entity),
			},
			open: {
				direction: "rtl",
				text_unconfirmed: "Slide to close",
				text_pending: "Closing…",
				icon_unconfirmed: "mdi:garage-open",
				icon_pending: "mdi:timer-sand",
				style: OPEN,
				confirm_action: action("cover.close_cover", entity),
			},
		}),
	},
};

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === "object" && v !== null && !Array.isArray(v);

/** What the user set above the preset, which the preset must not override. */
export interface PresetOverrides {
	/** `states:`-entry keys the user set on the slider itself (text, icons, direction, action). */
	sliderKeys: ReadonlySet<string>;
	/** Style keys the user set on the card or the slider. */
	styleKeys: ReadonlySet<string>;
}

/**
 * Returns a copy of `input` with the preset folded in. A preset is the lowest
 * layer of user-facing config: precedence is built-in defaults < preset <
 * card `style` < slider options < the user's own `states:` entries (key by
 * key, `style` key by key). Never mutates `input`.
 */
export function applyPreset(
	input: SliderConfigInput,
	preset: SliderPreset,
	entity: string,
	overrides: PresetOverrides,
	warnings: string[],
	where: string,
): SliderConfigInput {
	const def = PRESET_DEFINITIONS[preset];
	const domain = entity.split(".")[0];
	if (domain !== def.domain) {
		warnings.push(
			`${where}: \`preset: ${preset}\` is meant for ${def.domain}.* entities, not ${entity}`,
		);
	}

	const out: SliderConfigInput = { ...input };
	delete out.preset;
	for (const [key, value] of Object.entries(def.slider)) {
		if (out[key] === undefined || out[key] === null) out[key] = value;
	}

	const base = def.states(entity);
	// Drop whatever the user set on the card or slider, so their value applies to every state.
	for (const entry of Object.values(base)) {
		for (const key of overrides.sliderKeys) delete entry[key];
		if (entry.style) {
			const style: Record<string, unknown> = { ...entry.style };
			for (const key of overrides.styleKeys) delete style[key];
			entry.style = style as StyleConfig;
		}
	}
	const own = isObject(input.states) ? (input.states as Record<string, unknown>) : {};
	const states: Record<string, SliderStateInput> = {};
	for (const key of new Set([...Object.keys(base), ...Object.keys(own)])) {
		const presetEntry = base[key];
		const userEntry = own[key];
		if (!isObject(userEntry)) {
			// null / missing: keep the preset's entry; a non-object is reported by normalizeStates.
			states[key] = (presetEntry ?? userEntry) as SliderStateInput;
			continue;
		}
		const style =
			presetEntry?.style || userEntry.style
				? { ...presetEntry?.style, ...(isObject(userEntry.style) ? userEntry.style : {}) }
				: undefined;
		states[key] = { ...presetEntry, ...userEntry, ...(style ? { style } : {}) };
	}
	out.states = states;
	return out;
}
