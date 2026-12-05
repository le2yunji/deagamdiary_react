import { getAssetUrl } from "./utils/assetUrl";

export const albaPosters = [
  {
    name: "SushiMemo",
    src: getAssetUrl("/assets/images/SushiPoster.png"),
    alt: "스시 알바 포스터",
  },
  {
    name: "KidsMemo",
    src: getAssetUrl("/assets/images/KidsPoster.png"),
    alt: "키즈카페 알바 포스터",
  },
  {
    name: "BakeryMemo",
    src: getAssetUrl("/assets/images/BakeryPoster.png"),
    alt: "베이커리 알바 포스터",
  },
  {
    name: "DokseoMemo",
    src: getAssetUrl("/assets/images/DokseoPoster.png"),
    alt: "독서실 알바 포스터",
  },
  {
    name: "GamzaMemo",
    src: getAssetUrl("/assets/images/GamzaPoster.png"),
    alt: "감자캐기 알바 포스터",
  },
] as const;

export type AlbaPosterName = (typeof albaPosters)[number]["name"];
