import {
  useRef,
  useEffect,
  useImperativeHandle,
  useMemo,
} from "react";
import { useGLTF, useAnimations } from "@react-three/drei";
import { SkeletonUtils } from "three-stdlib";
import * as THREE from "three";
import type { SceneModelProps } from "../sceneModels";
import { getAssetUrl } from "../utils/assetUrl";

const CLASSROOM_MODEL_URL = getAssetUrl(
  "/assets/models/Classroomscene-draco-logo-2048.glb",
);

/** 교실 배경 GLB를 복제하고 재질·그림자·애니메이션을 설정한다. */
export function Classroom({ ref, onLoaded, ...props }: SceneModelProps) {
  const group = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(CLASSROOM_MODEL_URL);
  const { actions, mixer } = useAnimations(animations, group);

  const clonedScene = useMemo(() => {
    const clone = SkeletonUtils.clone(scene);

    // ✅ clone 하면서 mesh 단위로 직접 찾음
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        // 💡 조건: 이름이 mesh_25이고, 재질 이름이 Black이면
        if (
          child.name === "mesh_25" &&
          !Array.isArray(child.material) &&
          child.material.name === "Black"
        ) {
          child.material = new THREE.MeshStandardMaterial({
            color: "white",
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 1,
          });
          child.material.needsUpdate = true;
        }
      }
    });

    return clone;
  }, [scene]);

  useImperativeHandle<THREE.Group | null, THREE.Group | null>(
    ref,
    () => group.current,
  );

  useEffect(() => {
    if (group.current) {
      group.current.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          if (!Array.isArray(child.material)) {
            child.material.side = THREE.FrontSide;
          }
        }
      });

      Object.values(actions).forEach((action) => {
        if (!action) return;
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
      });

      onLoaded?.({ ref: group.current, mixer, actions });
    }
  }, [actions, mixer, onLoaded]);

  return (
    <group ref={group} {...props} dispose={null}>
      <primitive object={clonedScene} />
    </group>
  );
}
