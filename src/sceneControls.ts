import { createContext, useContext, type RefObject } from "react";
import type { Vector3 } from "three";
import type { PlayerHandle } from "./components/PlayerController";
import type useCameraSwitcher from "./hooks/useCameraSwitcher";
import type { ScenePromptId } from "./scenePrompts";

export type BackgroundMusicAction =
  | { type: "play-main"; volume?: number }
  | { type: "pause-main" }
  | { type: "set-main-volume"; volume: number }
  | { type: "play-ending-track" };

export type SceneInteractionProps = {
  playerRef: RefObject<PlayerHandle | null>;
  onPromptVisibilityChange: (id: ScenePromptId, visible: boolean) => void;
};

export type SceneMusicProps = SceneInteractionProps & {
  onBackgroundMusicChange: (action: BackgroundMusicAction) => void;
};

export type SceneAudioHandle = {
  play: () => void;
  stop: () => void;
  isPlaying: () => boolean;
};

type SceneControls = Pick<
  ReturnType<typeof useCameraSwitcher>,
  "activateSceneCamera" | "restoreMainCamera" | "animateCamera" | "setInitialCameraPose"
> & {
  setCameraTarget: (position: Vector3) => void;
  setDisableMovement: (disabled: boolean) => void;
};

export const SceneControlsContext = createContext<SceneControls | null>(null);

/** 같은 Canvas 안에서 장면들이 공유하는 카메라와 이동 동작을 가져온다. */
export function useSceneControls() {
  const controls = useContext(SceneControlsContext);
  if (!controls) {
    throw new Error("useSceneControls requires SceneControlsContext");
  }
  return controls;
}
