import { describe, expect, it } from "vitest";
import { normalizeConfig } from "../../src/config";
import { resolveAutoIcon } from "../../src/config/auto-look";

const card = (sliders: unknown[], extra: Record<string, unknown> = {}) => ({ sliders, ...extra });
const lock = (extra: Record<string, unknown> = {}) => ({ entity: "lock.front", ...extra });
const unlockAction = {
	action: "perform-action",
	perform_action: "lock.unlock",
	target: { entity_id: "lock.front" },
};

describe("fork: lock and cover look from the entity", () => {
	it("lock: two listed states with explicit services aimed at the entity", () => {
		const { config, warnings } = normalizeConfig(card([lock()]));
		expect(warnings).toEqual([]);
		const s = config.sliders[0];
		expect(s).toMatchObject({
			reset_delay: 0,
			confirm_timeout: 20_000,
			icon_unconfirmed: "mdi:lock-alert",
		});
		expect(Object.keys(s.states!).sort()).toEqual(["locked", "unlocked"]);
		expect(s.states!.locked).toMatchObject({
			direction: "ltr",
			text_unconfirmed: "Slide to unlock",
			text_pending: "Unlocking…",
			icon_pending: "mdi:lock-clock",
			confirm_action: {
				action: "perform-action",
				perform_action: "lock.unlock",
				target: { entity_id: "lock.front" },
			},
		});
		expect(s.states!.unlocked).toMatchObject({
			direction: "rtl",
			confirm_action: { perform_action: "lock.lock" },
		});
		for (const st of ["unavailable", "unknown", "jammed", "unlocking", "locking", "open"]) {
			expect(s.states).not.toHaveProperty(st);
		}
	});

	it("cover: open/close by state, 60 s timeout, hourglass while moving", () => {
		const s = normalizeConfig(card([{ entity: "cover.garage" }])).config.sliders[0];
		expect(s.confirm_timeout).toBe(60_000);
		expect(s.states!.closed.confirm_action.perform_action).toBe("cover.open_cover");
		expect(s.states!.open.confirm_action.perform_action).toBe("cover.close_cover");
		expect(s.states!.closed.icon_pending).toBe("mdi:timer-sand");
		// Moving: touch or slide to stop, only on a cover that can stop (feature 8).
		expect(s.states!.opening).toMatchObject({
			direction: "rtl",
			text_unconfirmed: "Opening · slide to stop",
			text_pending: "Stopping…",
			icon_unconfirmed: "mdi:timer-sand",
			quick_confirm: true,
			requires_feature: 8,
			confirm_action: { perform_action: "cover.stop_cover", target: { entity_id: "cover.garage" } },
		});
		expect(s.states!.closing).toMatchObject({
			direction: "ltr",
			text_unconfirmed: "Closing · slide to stop",
			quick_confirm: true,
		});
		expect(s.states!.closed.quick_confirm).toBeUndefined();
		expect(s.states!.closed.icon_unconfirmed).toBe("auto:cover-closed");
	});

	it("cover icons follow the device_class; other icons pass through", () => {
		expect(resolveAutoIcon("auto:cover-closed", "garage")).toBe("mdi:garage");
		expect(resolveAutoIcon("auto:cover-open", "gate")).toBe("mdi:gate-open");
		expect(resolveAutoIcon("auto:cover-alert", undefined)).toBe("mdi:garage-alert");
		expect(resolveAutoIcon("auto:cover-open", "shutter")).toBe("mdi:window-shutter-open");
		expect(resolveAutoIcon("mdi:lock", "garage")).toBe("mdi:lock");
		expect(resolveAutoIcon(undefined, "garage")).toBeUndefined();
	});

	it("leaves a slider with its own action alone, so no working config changes", () => {
		const own = normalizeConfig(card([lock({ confirm_action: unlockAction })])).config.sliders[0];
		expect(own.states).toBeUndefined();
		expect(own.confirm_action.perform_action).toBe("lock.unlock");
		const perState = normalizeConfig(
			card([lock({ states: { locked: { confirm_action: unlockAction } } })]),
		).config.sliders[0];
		expect(Object.keys(perState.states!)).toEqual(["locked"]);
		expect(perState.states!.locked.style).toBeUndefined();
		// The editor's new slider: an action with no service yet does nothing, so the look applies.
		const fresh = normalizeConfig(card([lock({ confirm_action: { action: "perform-action" } })]))
			.config.sliders[0];
		expect(fresh.states!.unlocked.confirm_action.perform_action).toBe("lock.lock");
	});

	it("only for lock and cover entities, and auto_look: false turns it off", () => {
		// Without the look these configs are rejected, exactly as upstream.
		for (const slider of [
			{ entity: "switch.gate" },
			{ entity: "light.porch" },
			lock({ auto_look: false }),
		]) {
			expect(() => normalizeConfig(card([slider]))).toThrow(/confirm_action is required/);
		}
	});

	it("colours follow Home Assistant's state palette, with a fallback for each", () => {
		const [l, c] = normalizeConfig(card([lock(), { entity: "cover.garage" }])).config.sliders;
		expect(l.states!.locked.style).toMatchObject({
			handle_color: expect.stringContaining("--state-lock-locked-color"),
			pending_color: expect.stringContaining("--state-lock-unlocking-color"),
			fill_color: expect.stringContaining("--state-lock-unlocking-color"),
			icon_color: "var(--_sc-icon)",
			confirmed_text_color: "var(--_sc-icon)",
		});
		expect(l.states!.unlocked.style!.handle_color).toContain("--state-lock-unlocked-color");
		expect(l.states!.unlocked.style!.handle_color).toContain("#f44336");
		expect(c.states!.closed.style!.handle_color).toContain("--state-inactive-color");
		expect(c.states!.closed.style!.icon_color).toBe("var(--_sc-icon)");
		expect(c.states!.open.style!.handle_color).toContain("--state-cover-active-color");
	});

	it("precedence: look < card style < slider options", () => {
		const s = normalizeConfig(
			card(
				[
					lock({
						style: { handle_color: "seagreen" },
						text_pending: "Working…",
						reset_delay: 2000,
						confirm_timeout: 15_000,
					}),
				],
				{ style: { fill_color: "orange" } },
			),
		).config.sliders[0];
		expect(s).toMatchObject({ reset_delay: 2000, confirm_timeout: 15_000 });
		expect(s.states!.locked.style!.handle_color).toBe("seagreen");
		expect(s.states!.unlocked.style!.handle_color).toBe("seagreen");
		expect(s.states!.locked.style).not.toHaveProperty("fill_color");
		expect(s.states!.locked.text_pending).toBe("Working…");
		expect(s.states!.locked.text_unconfirmed).toBe("Slide to unlock");
		expect(s.states!.unlocked.confirm_action.perform_action).toBe("lock.lock");
	});

	it("a slider with its own states: is the user's setup, validated exactly as upstream", () => {
		expect(() => normalizeConfig(card([lock({ states: { locked: {} } })]))).toThrow(
			/states\.locked\.confirm_action is required/,
		);
	});

	it("says preset was removed, and never mutates input", () => {
		expect(normalizeConfig(card([lock({ preset: "lock" })])).warnings.join()).toMatch(
			/`preset` was removed/,
		);
		const input = card([lock({ style: { handle_color: "red" } })]);
		const before = JSON.stringify(input);
		normalizeConfig(input);
		expect(JSON.stringify(input)).toBe(before);
	});
});

describe("fork: quick_confirm and requires_feature on states entries", () => {
	const withEntry = (entry: Record<string, unknown>) =>
		card([
			{
				entity: "cover.garage",
				states: { opening: { confirm_action: { action: "toggle" }, ...entry } },
			},
		]);

	it("are kept per entry", () => {
		const { config, warnings } = normalizeConfig(
			withEntry({ quick_confirm: true, requires_feature: 8 }),
		);
		expect(warnings).toEqual([]);
		expect(config.sliders[0].states!.opening).toMatchObject({
			quick_confirm: true,
			requires_feature: 8,
		});
	});

	it("are absent unless set", () => {
		const entry = normalizeConfig(withEntry({})).config.sliders[0].states!.opening;
		expect(entry).not.toHaveProperty("quick_confirm");
		expect(entry).not.toHaveProperty("requires_feature");
	});

	it("reject bad values", () => {
		expect(() => normalizeConfig(withEntry({ quick_confirm: "yes" }))).toThrow(/quick_confirm/);
		expect(() => normalizeConfig(withEntry({ requires_feature: 2.5 }))).toThrow(/requires_feature/);
		expect(() => normalizeConfig(withEntry({ requires_feature: 0 }))).toThrow(/requires_feature/);
	});

	it("a user's text on the slider does not drop the stop behaviour", () => {
		const s = normalizeConfig(card([{ entity: "cover.garage", text_pending: "Wait" }])).config
			.sliders[0];
		expect(s.states!.opening).toMatchObject({ quick_confirm: true, requires_feature: 8 });
	});
});
