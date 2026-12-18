import type { SliderConfigInput, SliderStateInput, StyleConfig } from "./schema";

/**
 * Fork: a slider aimed at a lock or a cover gets a ready-made look and behaviour from the
 * entity's domain, the way Home Assistant's own tile card picks colours and controls. The
 * domain is the part of the entity ID before the dot; renaming an entity never changes it.
 * `auto_look: false` opts out.
 *
 * The look expands into an ordinary `states:` map before normalization, so it adds no
 * runtime behaviour of its own (except cover icons, below). The resting states are listed,
 * plus, for a cover that can stop, "opening" and "closing" (slide or touch to stop). Other
 * transitional and fault states (locking, unlocking, jammed, open, unavailable, unknown, and
 * opening/closing on a cover that can't stop) stay unlisted, which disables the slider and
 * shows Home Assistant's own state text. An offline lock is never presented as locked.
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

interface LookDefinition {
	/** Slider-level defaults, applied only where the user left the key unset. */
	slider: Partial<SliderConfigInput>;
	states: (entity: string) => Record<string, SliderStateInput>;
}

/**
 * Cover icons depend on the cover's `device_class` (garage, gate, door, blind…), which only
 * Home Assistant's state knows, so the look names them with these tokens and the slider
 * resolves them when it renders (`resolveAutoIcon`).
 */
const COVER_CLOSED = "auto:cover-closed";
const COVER_OPEN = "auto:cover-open";
const COVER_ALERT = "auto:cover-alert";

/** [closed, open, alert] by device_class; anything else gets the shutter. */
const COVER_ICONS: Readonly<Record<string, readonly [string, string, string]>> = {
	garage: ["mdi:garage", "mdi:garage-open", "mdi:garage-alert"],
	gate: ["mdi:gate", "mdi:gate-open", "mdi:gate-alert"],
	door: ["mdi:door-closed", "mdi:door-open", "mdi:alert-circle-outline"],
	blind: ["mdi:blinds", "mdi:blinds-open", "mdi:alert-circle-outline"],
	curtain: ["mdi:curtains-closed", "mdi:curtains", "mdi:alert-circle-outline"],
};
const SHUTTER = [
	"mdi:window-shutter",
	"mdi:window-shutter-open",
	"mdi:alert-circle-outline",
] as const;

/** The icon to draw for `icon`: a cover token becomes the icon for the cover's device_class
 *  (a garage door when it has none, or before its state is known); anything else is
 *  returned as is. */
export function resolveAutoIcon(
	icon: string | undefined,
	deviceClass: unknown,
): string | undefined {
	if (!icon?.startsWith("auto:cover-")) return icon;
	const set = COVER_ICONS[typeof deviceClass === "string" ? deviceClass : "garage"] ?? SHUTTER;
	return icon === COVER_CLOSED ? set[0] : icon === COVER_OPEN ? set[1] : set[2];
}

/** Home Assistant's CoverEntityFeature.STOP. */
const COVER_STOP = 8;

/**
 * A moving cover: any touch, or the start of a slide either way, stops it. Starting a door
 * takes a deliberate slide; stopping one is the safe action and has to be quick when the
 * wrong door is moving. The handle points back the way the door came, so the handle stays
 * where the opening slide left it, and the hourglass stays while it moves.
 */
const stopWhile = (moving: string, direction: "ltr" | "rtl", entity: string): SliderStateInput => ({
	direction,
	text_unconfirmed: `${moving} · slide to stop`,
	text_pending: "Stopping…",
	icon_unconfirmed: "mdi:timer-sand",
	icon_pending: "mdi:timer-sand",
	style: OPEN,
	quick_confirm: true,
	requires_feature: COVER_STOP,
	confirm_action: action("cover.stop_cover", entity),
});

const action = (service: string, entity: string) => ({
	action: "perform-action",
	perform_action: service,
	target: { entity_id: entity },
});

/** Entity domains with a look; the key is the domain. */
export const LOOKS: Readonly<Record<string, LookDefinition>> = {
	lock: {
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
		// Garage doors commonly take 15-25 s to travel; pending holds through opening/closing.
		slider: { reset_delay: 0, confirm_timeout: 60_000, icon_unconfirmed: COVER_ALERT },
		states: (entity) => ({
			closed: {
				direction: "ltr",
				text_unconfirmed: "Slide to open",
				text_pending: "Opening…",
				icon_unconfirmed: COVER_CLOSED,
				icon_pending: "mdi:timer-sand",
				style: CLOSED,
				confirm_action: action("cover.open_cover", entity),
			},
			open: {
				direction: "rtl",
				text_unconfirmed: "Slide to close",
				text_pending: "Closing…",
				icon_unconfirmed: COVER_OPEN,
				icon_pending: "mdi:timer-sand",
				style: OPEN,
				confirm_action: action("cover.close_cover", entity),
			},
			opening: stopWhile("Opening", "rtl", entity),
			closing: stopWhile("Closing", "ltr", entity),
		}),
	},
};

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === "object" && v !== null && !Array.isArray(v);

const isSet = (v: unknown) => v !== undefined && v !== null && v !== "";

/** A confirm_action that does something. The editor starts new sliders with an incomplete
 *  `perform-action` (no service yet), which counts as none. */
const hasAction = (a: unknown): boolean => {
	if (!isObject(a) || !isSet(a.action) || a.action === "none") return false;
	if (a.action === "perform-action" || a.action === "call-service")
		return isSet(a.perform_action) || isSet(a.service);
	return true;
};

/**
 * The look for this slider, if it gets one: its entity is a lock or a cover, `auto_look` is
 * not false, and it has neither an action nor `states:` of its own. Without the look such a
 * config is rejected ("confirm_action is required"), so the look only ever turns an error
 * into a working slider; it never changes a config that works today.
 */
export function autoLookFor(input: SliderConfigInput): LookDefinition | undefined {
	if (input.auto_look === false || typeof input.entity !== "string") return undefined;
	if (hasAction(input.confirm_action) || isSet(input.states)) return undefined;
	const domain = input.entity.split(".")[0];
	return Object.prototype.hasOwnProperty.call(LOOKS, domain) ? LOOKS[domain] : undefined;
}

/** What the user set above the look, which the look must not override. */
export interface LookOverrides {
	/** `states:`-entry keys the user set on the slider itself (text, icons, direction, action). */
	sliderKeys: ReadonlySet<string>;
	/** Style keys the user set on the card or the slider. */
	styleKeys: ReadonlySet<string>;
}

/**
 * Returns a copy of `input` with the look folded in. The look is the lowest layer of
 * user-facing config: precedence is built-in defaults < look < card `style` < slider
 * options < the user's own `states:` entries (key by key, `style` key by key). Never
 * mutates `input`.
 */
export function applyLook(
	input: SliderConfigInput,
	def: LookDefinition,
	entity: string,
	overrides: LookOverrides,
): SliderConfigInput {
	const out: SliderConfigInput = { ...input };
	// The editor's placeholder action (no service yet): the states carry the actions now.
	if (!hasAction(out.confirm_action)) delete out.confirm_action;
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
		const lookEntry = base[key];
		const userEntry = own[key];
		if (!isObject(userEntry)) {
			// null / missing: keep the look's entry; a non-object is reported by normalizeStates.
			states[key] = (lookEntry ?? userEntry) as SliderStateInput;
			continue;
		}
		const style =
			lookEntry?.style || userEntry.style
				? { ...lookEntry?.style, ...(isObject(userEntry.style) ? userEntry.style : {}) }
				: undefined;
		states[key] = { ...lookEntry, ...userEntry, ...(style ? { style } : {}) };
	}
	out.states = states;
	return out;
}
