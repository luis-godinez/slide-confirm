import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { normalizeConfig, type SliderConfig } from "../../src/config";
import {
	QUICK_SLIDE_PX,
	type SlideConfirmSlider,
	type SlideConfirmedDetail,
} from "../../src/slider";
import type { HomeAssistant } from "../../src/types/home-assistant";

beforeAll(async () => {
	await import("../../src/index");
});

const CAN_STOP = 15; // open + close + set position + stop
const NO_STOP = 3; // open + close

const garage = (): SliderConfig =>
	normalizeConfig({ sliders: [{ entity: "cover.garage" }] }).config.sliders[0];

const hassAt = (state: string, features = CAN_STOP) =>
	({
		states: {
			"cover.garage": {
				entity_id: "cover.garage",
				state,
				attributes: { supported_features: features, device_class: "garage" },
				last_changed: "",
				last_updated: "",
				context: { id: "", user_id: null, parent_id: null },
			},
		},
		formatEntityState: (s: { state: string }) => s.state[0].toUpperCase() + s.state.slice(1),
		callService: async () => undefined,
	}) as unknown as HomeAssistant;

const mounted: HTMLElement[] = [];
afterEach(() => {
	for (const w of mounted.splice(0)) w.remove();
});

async function mount(state: string, features = CAN_STOP) {
	const wrapper = document.createElement("div");
	wrapper.style.width = "400px";
	document.body.append(wrapper);
	mounted.push(wrapper);
	const el = document.createElement("slide-confirm-slider") as SlideConfirmSlider;
	el.config = garage();
	el.hass = hassAt(state, features);
	const events: CustomEvent<SlideConfirmedDetail>[] = [];
	el.addEventListener("slide-confirmed", (e) =>
		events.push(e as CustomEvent<SlideConfirmedDetail>),
	);
	wrapper.append(el);
	await el.updateComplete;
	const $ = (sel: string) => el.shadowRoot!.querySelector(sel) as HTMLElement;
	const at = (target: HTMLElement) => {
		const r = target.getBoundingClientRect();
		return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
	};
	/** Dispatch on the track (or the handle) at an offset from its centre. */
	const pointer = (
		type: string,
		dx = 0,
		dy = 0,
		{ on = "track", pointerType = "touch" }: { on?: string; pointerType?: string } = {},
	) => {
		const target = $(`.${on}`);
		const c = at(target);
		target.dispatchEvent(
			new PointerEvent(type, {
				clientX: c.x + dx,
				clientY: c.y + dy,
				pointerId: 7,
				pointerType,
				button: 0,
				isPrimary: true,
				bubbles: true,
				composed: true,
				cancelable: true,
			}),
		);
	};
	const text = () => $(".text").textContent?.trim();
	const icon = () => ($(".handle").querySelector("ha-icon") as { icon?: string }).icon;
	const stops = () =>
		events.filter((e) => e.detail.action.perform_action === "cover.stop_cover").length;
	return { el, $, pointer, text, icon, events, stops, settle: () => el.updateComplete };
}

describe("fork: a moving cover stops on a touch or a short slide", () => {
	it("opening: shows the status and the action, keeps the hourglass, points back", async () => {
		const { $, text, icon } = await mount("opening");
		expect(text()).toBe("Opening · Touch to stop");
		expect(icon()).toBe("mdi:timer-sand");
		expect($(".slider").classList.contains("rtl")).toBe(true);
		expect($(".slider").classList.contains("quick")).toBe(true);
		expect($(".slider").classList.contains("disabled")).toBe(false);
	});

	it("closing: points the other way", async () => {
		const { $, text } = await mount("closing");
		expect(text()).toBe("Closing · Touch to stop");
		expect($(".slider").classList.contains("rtl")).toBe(false);
	});

	it("a tap anywhere on the track stops it, then waits with 'Stopping…'", async () => {
		const { el, pointer, stops, text, settle, $ } = await mount("opening");
		pointer("pointerdown", -120);
		pointer("pointerup", -120);
		await settle();
		expect(stops()).toBe(1);
		expect(text()).toBe("Stopping…");
		expect($(".slider").classList.contains("pending")).toBe(true);
		// A stop interrupts; it doesn't move the handle across like a state change.
		expect($(".slider").classList.contains("in-place")).toBe(true);
		expect(el.progress).toBe(0);
	});

	it("a short slide either way stops it before the finger lifts", async () => {
		for (const dir of [-1, 1]) {
			const { pointer, stops, settle } = await mount("opening");
			pointer("pointerdown", 0, 0, { on: "handle" });
			pointer("pointermove", dir * (QUICK_SLIDE_PX - 2), 0, { on: "handle" });
			await settle();
			expect(stops()).toBe(0);
			pointer("pointermove", dir * QUICK_SLIDE_PX, 0, { on: "handle" });
			await settle();
			expect(stops()).toBe(1);
			pointer("pointerup", dir * 60, 0, { on: "handle" });
			await settle();
			expect(stops()).toBe(1);
		}
	});

	it("a vertical move is a page scroll and does nothing", async () => {
		const { pointer, stops, settle } = await mount("opening");
		pointer("pointerdown");
		pointer("pointermove", 3, QUICK_SLIDE_PX + 4);
		pointer("pointermove", 20, 40);
		pointer("pointerup", 20, 40);
		await settle();
		expect(stops()).toBe(0);
	});

	it("a cancelled touch (the browser took the scroll) does nothing", async () => {
		const { pointer, stops, settle } = await mount("opening");
		pointer("pointerdown");
		pointer("pointercancel");
		pointer("pointerup");
		await settle();
		expect(stops()).toBe(0);
	});

	it("a mouse stops it on press", async () => {
		const { pointer, stops, settle } = await mount("closing");
		pointer("pointerdown", 0, 0, { pointerType: "mouse" });
		await settle();
		expect(stops()).toBe(1);
	});

	it("the keyboard stops it with Enter, Space or an arrow", async () => {
		const { $, stops, settle } = await mount("opening");
		$(".handle").dispatchEvent(
			new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }),
		);
		await settle();
		expect(stops()).toBe(1);
	});

	it("a cover that can't stop stays disabled with HA's state text, as before", async () => {
		const { $, text, pointer, stops, settle } = await mount("opening", NO_STOP);
		expect(text()).toBe("Opening");
		expect($(".slider").classList.contains("disabled")).toBe(true);
		expect($(".slider").classList.contains("quick")).toBe(false);
		pointer("pointerdown");
		pointer("pointerup");
		await settle();
		expect(stops()).toBe(0);
	});

	it("open and closed still need the full slide", async () => {
		const { pointer, events, settle } = await mount("closed");
		pointer("pointerdown", 0, 0, { on: "handle" });
		pointer("pointerup", 0, 0, { on: "handle" });
		pointer("pointerdown", -150);
		pointer("pointerup", -150);
		await settle();
		expect(events).toHaveLength(0);
	});

	it("open → moving → stopped: the opening slide hands over to stop, then 'Slide to close'", async () => {
		const { el, $, text, events, stops, pointer, settle } = await mount("closed");
		// Slide to open (full slide on the handle).
		const track = $(".track").getBoundingClientRect();
		const handle = $(".handle");
		const h = handle.getBoundingClientRect();
		const ev = (type: string, x: number) =>
			handle.dispatchEvent(
				new PointerEvent(type, {
					clientX: x,
					pointerId: 1,
					pointerType: "touch",
					bubbles: true,
					composed: true,
					cancelable: true,
				}),
			);
		ev("pointerdown", track.left + h.width / 2);
		await settle();
		ev("pointermove", track.right - h.width / 2);
		ev("pointerup", track.right - h.width / 2);
		await settle();
		expect(events).toHaveLength(1);
		expect(text()).toBe("Opening…");

		// The door starts moving: no failure, the slider offers stop.
		el.hass = hassAt("opening");
		await settle();
		expect(el.phase).toBe("idle");
		expect(text()).toBe("Opening · Touch to stop");

		pointer("pointerdown");
		pointer("pointerup");
		await settle();
		expect(stops()).toBe(1);

		// Stopped partway: Home Assistant reports it open.
		el.hass = hassAt("open");
		await settle();
		expect(el.phase).toBe("idle");
		expect(text()).toBe("Slide to close");
	});
});
