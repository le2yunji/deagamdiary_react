import { createContext } from "react";

export const INTRO_WARMUP_SCENES = ["bakery", "classroom", "cafe"] as const;
export type IntroWarmupScene = (typeof INTRO_WARMUP_SCENES)[number];

export const IntroWarmupContext = createContext<
  ((scene: IntroWarmupScene) => void) | null
>(null);
