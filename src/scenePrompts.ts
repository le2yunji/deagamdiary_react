import { getAssetUrl } from "./utils/assetUrl";

export const scenePrompts = [
  { id: "cafe", label: "카페", src: getAssetUrl("/assets/images/cafe_script.png"), alt: "카페 자막" },
  { id: "classroom", label: "교실", src: getAssetUrl("/assets/images/classroom_script.png"), alt: "클래스룸 자막" },
  { id: "nomoney", label: "잔고 부족", src: getAssetUrl("/assets/images/nomoney_script.png"), alt: "노머니 자막" },
  { id: "alba", label: "알바", src: getAssetUrl("/assets/images/alba_script.png"), alt: "알바 자막" },
  { id: "bakery", label: "빵집", src: getAssetUrl("/assets/images/bakery_script.png"), alt: "베이커리 자막" },
  { id: "gpt", label: "챗GPT", src: getAssetUrl("/assets/images/gpt_script.png"), alt: "지피티 자막" },
  { id: "mail", label: "우편함", src: getAssetUrl("/assets/images/mail_script.png"), alt: "메일 자막" },
  { id: "house", label: "에스컬레이터", src: getAssetUrl("/assets/images/house_script.png"), alt: "하우스 자막" },
] as const;

export type ScenePromptId = (typeof scenePrompts)[number]["id"];
