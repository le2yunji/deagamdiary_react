import { createContext } from "react";
import { getAssetUrl } from "./utils/assetUrl";

export const BAKERY_BACKGROUND_MODEL_URL = getAssetUrl("/assets/models/Bakery-textures-1024.glb");

export type IntroWarmupScene = "bakery" | "classroom" | "cafe";
export type IntroPriorityModel = "bakeryGamza" | "cafe";

export const IntroWarmupContext = createContext<{
  modelRequestsEnabled: boolean;
  remainingModelRequestsEnabled: boolean;
  signal: AbortSignal | null;
  onPriorityModelReady: (model: IntroPriorityModel) => void;
}>({
  modelRequestsEnabled: false,
  remainingModelRequestsEnabled: false,
  signal: null,
  onPriorityModelReady: () => {},
});
