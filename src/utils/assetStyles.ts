import startButtonUrl from "../images/start_button.webp";
import startButtonHoverUrl from "../images/start_button_hover.webp";
import { getAssetUrl } from "./assetUrl";

type AssetStyleRoot = {
  style: Pick<CSSStyleDeclaration, "setProperty">;
};

const ASSET_STYLE_PATHS = {
  "--start-button-yellow-image": "/assets/images/yellowsun.png",
  "--start-button-red-image": "/assets/images/redsun.png",
  "--start-guide-button-one-image": "/assets/images/guide_next_btn.webp",
  "--start-guide-button-two-image": "/assets/images/guide_complete_btn.webp",
};

/** 시작·입장·가이드 버튼의 배경 이미지 URL을 CSS 변수에 연결한다. */
export function applyAssetStyleVariables(
  root: AssetStyleRoot = document.documentElement,
  baseUrl: string | undefined = import.meta.env.VITE_ASSET_BASE_URL,
) {
  root.style.setProperty("--start-screen-button-image", `url("${startButtonUrl}")`);
  root.style.setProperty("--start-screen-button-hover-image", `url("${startButtonHoverUrl}")`);

  Object.entries(ASSET_STYLE_PATHS).forEach(([property, path]) => {
    root.style.setProperty(property, `url("${getAssetUrl(path, baseUrl)}")`);
  });
}
