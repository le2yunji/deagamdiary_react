import { createContext } from "react";
import type { ScenePromptId } from "./scenePrompts";

export type SceneLoadStatus = { ready: number; total: number } | "failed";

type ReportSceneLoad = (id: ScenePromptId, status: SceneLoadStatus | null) => void;

export const SceneLoadingContext = createContext<ReportSceneLoad | null>(null);
