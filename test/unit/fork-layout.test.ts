import { describe, expect, it } from "vitest";
import { normalizeConfig } from "../../src/config";

const action = { action: "toggle" };

describe("fork: layout options", () => {
	it("inherit from the card; the slider wins; px for bare numbers", () => {
		const { config, warnings } = normalizeConfig({
			fill_style: "gradient",
			header_position: "start",
			header_width: 110,
			sliders: [
				{ confirm_action: action },
				{
					confirm_action: action,
					fill_style: "solid",
					header_position: "end",
					header_width: "8em",
				},
			],
		});
		expect(warnings).toEqual([]);
		expect(config).toMatchObject({
			fill_style: "gradient",
			header_position: "start",
			header_width: "110px",
		});
		expect(config.sliders[0]).toMatchObject({
			fill_style: "gradient",
			header_position: "start",
			header_width: "110px",
		});
		expect(config.sliders[1]).toMatchObject({
			fill_style: "solid",
			header_position: "end",
			header_width: "8em",
		});
	});

	it("are absent unless set, so other configs are unchanged", () => {
		const s = normalizeConfig({ sliders: [{ confirm_action: action }] }).config.sliders[0];
		expect(s).not.toHaveProperty("fill_style");
		expect(s).not.toHaveProperty("header_position");
	});

	it("reject unknown values", () => {
		expect(() =>
			normalizeConfig({ sliders: [{ confirm_action: action, fill_style: "comet" }] }),
		).toThrow(/fill_style must be one of: solid, gradient/);
		expect(() =>
			normalizeConfig({ header_position: "left", sliders: [{ confirm_action: action }] }),
		).toThrow(/header_position must be one of: top, start, end/);
	});
});
