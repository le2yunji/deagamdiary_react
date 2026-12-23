import { getAssetUrl } from "./utils/assetUrl";

export const scenePrompts = [
  { id: "cafe", src: getAssetUrl("/assets/images/cafe_script.webp"), alt: "카페 자막" },
  { id: "classroom", src: getAssetUrl("/assets/images/classroom_script.webp"), alt: "클래스룸 자막" },
  { id: "nomoney", src: getAssetUrl("/assets/images/nomoney_script.webp"), alt: "노머니 자막" },
  { id: "alba", src: getAssetUrl("/assets/images/alba_script.webp"), alt: "알바 자막" },
  { id: "bakery", src: getAssetUrl("/assets/images/bakery_script.webp"), alt: "베이커리 자막" },
  { id: "gpt", src: getAssetUrl("/assets/images/gpt_script.webp"), alt: "지피티 자막" },
  { id: "mail", src: getAssetUrl("/assets/images/mail_script.webp"), alt: "메일 자막" },
  { id: "house", src: getAssetUrl("/assets/images/house_script.webp"), alt: "하우스 자막" },
] as const;

export type ScenePromptId = (typeof scenePrompts)[number]["id"];
