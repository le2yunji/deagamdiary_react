import { describe, expect, test, vi } from "vitest";
import startButtonUrl from "../images/start_button.webp";
import startButtonHoverUrl from "../images/start_button_hover.webp";
import { applyAssetStyleVariables } from "./assetStyles";

const ASSET_STYLE_PATHS = {
  "--start-button-yellow-image": "/assets/images/yellowsun.png",
  "--start-button-red-image": "/assets/images/redsun.png",
  "--start-guide-button-one-image": "/assets/images/guide_next_btn.webp",
  "--start-guide-button-two-image": "/assets/images/guide_complete_btn.webp",
};

describe("applyAssetStyleVariables", () => {
  test("keeps bundled start images local and resolves other backgrounds against the asset base URL", () => {
    const setProperty = vi.fn();

    applyAssetStyleVariables(
      { style: { setProperty } },
      "https://example.r2.dev/",
    );

    expect(setProperty).toHaveBeenCalledWith("--start-screen-button-image", `url("${startButtonUrl}")`);
    expect(setProperty).toHaveBeenCalledWith("--start-screen-button-hover-image", `url("${startButtonHoverUrl}")`);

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
