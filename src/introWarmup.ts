import { createContext } from "react";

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
