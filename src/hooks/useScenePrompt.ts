import { useCallback, useRef } from "react";
import type { ScenePromptId } from "../scenePrompts";

/** 프레임마다 받은 표시 여부를 비교해 자막이 바뀌는 순간에만 앱에 알린다. */
export function useScenePrompt(
  id: ScenePromptId,
  onVisibilityChange: (id: ScenePromptId, visible: boolean) => void,
) {
  const lastVisible = useRef(false);

  return useCallback(
    (visible: boolean) => {
      if (lastVisible.current === visible) return;
      lastVisible.current = visible;
      onVisibilityChange(id, visible);
    },
    [id, onVisibilityChange],
  );
}
