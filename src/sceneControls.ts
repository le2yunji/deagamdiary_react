import { createContext, useContext } from "react";
import type { Vector3 } from "three";
import type useCameraSwitcher from "./hooks/useCameraSwitcher";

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
