import { afterEach, beforeAll, describe, expect, it } from "vitest";
import type { SliderConfig } from "../../src/config";
import { normalizeConfig } from "../../src/config";
import type { SlideConfirmSlider } from "../../src/slider";
import type { SlideConfirmCard } from "../../src/card";

// Fork-only options: fill_style gradient, header beside the track, row_gap, track_opacity,
// font_weight, fill_start_color.

beforeAll(async () => {
	await import("../../src/index");
});
const mounted: HTMLElement[] = [];
afterEach(() => {
	for (const el of mounted.splice(0)) el.remove();
});

const slider = (extra: Record<string, unknown> = {}): SliderConfig =>
	normalizeConfig({
		sliders: [
			{
				text_unconfirmed: "Slide",
				confirm_action: { action: "toggle" },
				reset_delay: 60_000,
				...extra,
			},
		],
	}).config.sliders[0];

async function mount(config: SliderConfig, width = 400) {
	const wrap = document.createElement("div");
	wrap.style.width = `${width}px`;
	document.body.append(wrap);
	mounted.push(wrap);
	const el = document.createElement("slide-confirm-slider") as SlideConfirmSlider;
	el.config = config;
	wrap.append(el);
	await el.updateComplete;
	const root = el.shadowRoot!.querySelector(".slider") as HTMLElement;
	const handle = el.shadowRoot!.querySelector(".handle") as HTMLElement;
	const track = el.shadowRoot!.querySelector(".track") as HTMLElement;
	const xAt = (p: number) => {
		const t = track.getBoundingClientRect(),
			w = handle.getBoundingClientRect().width;
		return t.left + w / 2 + p * (t.width - w);
	};
	const pointer = (type: string, x: number) =>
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
	return { el, root, handle, track, xAt, pointer, settle: () => el.updateComplete };
}

describe("fork: gradient fill", () => {
	it("ends at the handle's far edge with a cap of the handle's radius", async () => {
		const { root, handle, xAt, pointer, settle } = await mount(slider({ fill_style: "gradient" }));
		pointer("pointerdown", xAt(0));
		await settle();
		pointer("pointermove", xAt(0.5));
		await settle();
		const fill = root.querySelector(".fill")!;
		const h = handle.getBoundingClientRect();
		expect(Math.abs(fill.getBoundingClientRect().right - h.right)).toBeLessThan(1.5);
		expect(getComputedStyle(fill).borderTopRightRadius).toBe(`${h.width / 2}px`);
	});

	it("builds its strength with progress, from nothing", async () => {
		const { root, xAt, pointer, settle } = await mount(slider({ fill_style: "gradient" }));
		const fill = root.querySelector(".fill")!;
		pointer("pointerdown", xAt(0));
		await settle();
		expect(getComputedStyle(fill).opacity).toBe("0");
		pointer("pointermove", xAt(0.5));
		await settle();
		expect(parseFloat(getComputedStyle(fill).opacity)).toBeCloseTo(0.4, 1);
	});

	it("draws a two-colour gradient with fill_start_color", async () => {
		const { root } = await mount(
			slider({
				fill_style: "gradient",
				style: { fill_start_color: "rgb(255, 255, 255)", fill_color: "rgb(0, 0, 255)" },
			}),
		);
		expect(getComputedStyle(root.querySelector(".fill")!).backgroundImage).toBe(
			"linear-gradient(to right, rgb(255, 255, 255), rgb(0, 0, 255))",
		);
	});
});

describe("fork: header beside the track", () => {
	it("puts a fixed-width name column beside the track, vertically centred", async () => {
		const { root } = await mount(
			slider({ name: "Front", header_position: "start", header_width: 110 }),
		);
		const header = root.querySelector(".header")!.getBoundingClientRect();
		const track = root.querySelector(".track")!.getBoundingClientRect();
		expect(Math.round(header.width)).toBe(110);
		expect(track.left).toBeGreaterThan(header.right);
		expect(Math.abs(header.top + header.height / 2 - (track.top + track.height / 2))).toBeLessThan(
			2,
		);
	});

	it("end puts the name after the track", async () => {
		const { root } = await mount(slider({ name: "Garage", header_position: "end" }));
		expect(root.querySelector(".header")!.getBoundingClientRect().left).toBeGreaterThan(
			root.querySelector(".track")!.getBoundingClientRect().right,
		);
	});

	it("shows only an explicit icon beside the track, never the entity's", async () => {
		const hass = {
			states: {
				"lock.x": { entity_id: "lock.x", state: "locked", attributes: { friendly_name: "Front" } },
			},
		};
		const beside = await mount(slider({ entity: "lock.x", header_position: "start" }));
		beside.el.hass = hass as never;
		await beside.settle();
		expect(beside.root.querySelector("[part=icon]")).toBeNull();
		const above = await mount(slider({ entity: "lock.x" }));
		above.el.hass = hass as never;
		await above.settle();
		expect(above.root.querySelector("ha-state-icon[part=icon]")).not.toBeNull();
	});
});

describe("fork: style keys", () => {
	it("prompt text is medium (500) by default (fork default)", async () => {
		const { root } = await mount(slider());
		expect(getComputedStyle(root.querySelector(".text")!).fontWeight).toBe("500");
	});

	it("track_opacity and font_weight", async () => {
		const { root } = await mount(slider({ style: { track_opacity: 1, font_weight: 600 } }));
		expect(getComputedStyle(root.querySelector(".track")!, "::before").opacity).toBe("1");
		expect(getComputedStyle(root.querySelector(".text")!).fontWeight).toBe("600");
	});
});

describe("fork: row_gap", () => {
	async function card(style?: Record<string, unknown>) {
		const c = document.createElement("slide-confirm-card") as SlideConfirmCard;
		c.setConfig({
			...(style ? { style } : {}),
			sliders: [1, 2, 3].map(() => ({ confirm_action: { action: "toggle" } })),
		});
		document.body.append(c);
		mounted.push(c);
		await c.updateComplete;
		return [...c.shadowRoot!.querySelectorAll("slide-confirm-slider")].map((s) =>
			s.shadowRoot!.querySelector(".slider")!.getBoundingClientRect(),
		);
	}

	it("defaults to 16px between sliders (fork default)", async () => {
		const [a, b, c] = await card();
		expect(Math.round(b.top - a.bottom)).toBe(16);
		expect(Math.round(c.top - b.bottom)).toBe(16);
	});

	it("separates sliders by row_gap, with nothing outside the first and last", async () => {
		const [a, b] = await card({ row_gap: 24 });
		expect(Math.round(b.top - a.bottom)).toBe(24);
	});

	it("warns that row_gap on a slider has no effect", () => {
		const { warnings } = normalizeConfig({
			sliders: [{ style: { row_gap: 10 }, confirm_action: { action: "toggle" } }],
		});
		expect(warnings.join()).toMatch(/row_gap` only applies in the card's own `style`/);
	});
});

describe("fork: theme liquid", () => {
	it("renders under its own class, keeping the classic track layer and the user's colours", async () => {
		const { root, handle } = await mount(
			slider({ theme: "liquid", style: { handle_color: "rgb(30, 144, 255)" } }),
		);
		expect(root.classList.contains("liquid")).toBe(true);
		expect([...root.classList].some((c) => c.startsWith("theme-"))).toBe(false);
		expect(getComputedStyle(root.querySelector(".track")!, "::before").display).not.toBe("none");
		expect(getComputedStyle(handle).getPropertyValue("--_tint").trim()).toBe("rgb(30, 144, 255)");
	});

	it("the held lens clears, and the trail is already under it on press", async () => {
		const { root, handle, xAt, pointer, settle } = await mount(
			slider({ theme: "liquid", fill_style: "gradient" }),
		);
		const rest = getComputedStyle(handle).backgroundImage;
		pointer("pointerdown", xAt(0));
		await settle();
		expect(root.classList.contains("away")).toBe(true);
		expect(getComputedStyle(handle).backgroundImage).not.toBe(rest);
	});

	it("other themes are unaffected", async () => {
		const { root } = await mount(slider({ theme: "ios" }));
		expect(root.classList.contains("theme-ios")).toBe(true);
		expect(root.classList.contains("liquid")).toBe(false);
	});
});
