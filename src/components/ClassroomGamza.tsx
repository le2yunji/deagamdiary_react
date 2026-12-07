import {
  useEffect,
  useImperativeHandle,
  useRef,
  useMemo,
} from "react";
import { useGLTF, useAnimations } from "@react-three/drei";
import { SkeletonUtils } from "three-stdlib";
import * as THREE from "three";
import type { SceneModelProps } from "../sceneModels";
import { getAssetUrl } from "../utils/assetUrl";

const CLASSROOM_GAMZA_MODEL_URL = getAssetUrl(
  "/assets/models/ClassroomGamAnim.glb",
);

/** 교실 감자 GLB를 복제하고 단발 애니메이션을 장면에 제공한다. */
export function ClassroomGamza({ ref, onLoaded, ...props }: SceneModelProps) {
  const group = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(CLASSROOM_GAMZA_MODEL_URL);

  // ✅ 모델 복제 (애니메이션 충돌 방지)
  const clonedScene = useMemo(() => SkeletonUtils.clone(scene), [scene]);
  const { actions, mixer } = useAnimations(animations, group);

  useImperativeHandle<THREE.Group | null, THREE.Group | null>(
    ref,
    () => group.current,
  );

  useEffect(() => {
    if (group.current) {
      // ✅ 그림자 설정
      group.current.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.castShadow = true;
        }
      });

      // ✅ 애니메이션 설정
      Object.values(actions).forEach((action) => {
        if (!action) return;
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
      });

      // ✅ 외부 콜백 전달
      onLoaded?.({ ref: group.current, mixer, actions });
    }
  }, [actions, mixer, onLoaded]);

  return (
    <group ref={group} {...props} dispose={null}>
      <primitive object={clonedScene} />
    </group>
  );
}
