import { createContext } from "react";

export type IntroWarmupScene = "bakery" | "classroom" | "cafe";

export const IntroWarmupContext = createContext<{
  modelRequestsEnabled: boolean;
  signal: AbortSignal | null;
}>({ modelRequestsEnabled: false, signal: null });
