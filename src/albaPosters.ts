import bakeryPosterUrl from "./images/BakeryPoster.webp";
import dokseoPosterUrl from "./images/DokseoPoster.webp";
import gamzaPosterUrl from "./images/GamzaPoster.webp";
import kidsPosterUrl from "./images/KidsPoster.webp";
import sushiPosterUrl from "./images/SushiPoster.webp";

export const albaPosters = [
  {
    name: "SushiMemo",
    src: sushiPosterUrl,
    alt: "스시 알바 포스터",
  },
  {
    name: "KidsMemo",
    src: kidsPosterUrl,
    alt: "키즈카페 알바 포스터",
  },
  {
    name: "BakeryMemo",
    src: bakeryPosterUrl,
    alt: "베이커리 알바 포스터",
  },
  {
    name: "DokseoMemo",
    src: dokseoPosterUrl,
    alt: "독서실 알바 포스터",
  },
  {
    name: "GamzaMemo",
    src: gamzaPosterUrl,
    alt: "감자캐기 알바 포스터",
  },
] as const;

export type AlbaPosterName = (typeof albaPosters)[number]["name"];
