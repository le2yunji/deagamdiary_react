import { describe, expect, test, vi } from "vitest";
import { applyAssetStyleVariables } from "./assetStyles";

const ASSET_STYLE_PATHS = {
  "--start-screen-button-image": "/assets/images/start_button.webp",
  "--start-screen-button-hover-image": "/assets/images/start_button_hover.webp",
  "--start-button-yellow-image": "/assets/images/yellowsun.webp",
  "--start-button-red-image": "/assets/images/redsun.webp",
  "--start-guide-button-one-image": "/assets/images/guide_next_btn.webp",
  "--start-guide-button-two-image": "/assets/images/guide_complete_btn.webp",
};

describe("applyAssetStyleVariables", () => {
  test("sets every CSS background image to the shared asset base URL", () => {
    const setProperty = vi.fn();

    applyAssetStyleVariables(
      { style: { setProperty } },
      "https://example.r2.dev/",
    );

    Object.entries(ASSET_STYLE_PATHS).forEach(([property, path]) => {
      expect(setProperty).toHaveBeenCalledWith(
        property,
        `url("https://example.r2.dev${path}")`,
      );
    });
  });

  test("keeps existing local asset paths when the base URL is empty", () => {
    const setProperty = vi.fn();

    applyAssetStyleVariables({ style: { setProperty } }, "");

    Object.entries(ASSET_STYLE_PATHS).forEach(([property, path]) => {
      expect(setProperty).toHaveBeenCalledWith(property, `url("${path}")`);
    });
  });
});
