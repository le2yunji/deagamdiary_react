import {
  useRef,
  useMemo,
  useEffect,
  useImperativeHandle,
} from "react";
import { useGLTF, useAnimations } from "@react-three/drei";
import { SkeletonUtils } from "three-stdlib";
import * as THREE from "three";
import type { SceneModelProps } from "../sceneModels";
import { getAssetUrl } from "../utils/assetUrl";

const BAKERY_MODEL_URL = getAssetUrl("/assets/models/Bakery-textures-1024.glb");

/** 빵집 배경이 화면에 추가될 때 모델을 불러와 장면에 필요한 애니메이션을 제공한다. */
export function Bakery({ ref, onLoaded, ...props }: SceneModelProps) {
  const group = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(BAKERY_MODEL_URL);
  const cloned = useMemo(() => SkeletonUtils.clone(scene), [scene]);
  const { actions, mixer } = useAnimations(animations, group);

  useImperativeHandle<THREE.Group | null, THREE.Group | null>(
    ref,
    () => group.current,
  );

  useEffect(() => {
    if (!group.current) return;

    group.current.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        for (const material of materials) {
          material.side = THREE.FrontSide;
        }
      }
    });

    Object.values(actions).forEach((action) => {
      if (!action) return;
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
    });

    onLoaded?.({ ref: group.current, mixer, actions });
  }, [actions, mixer, onLoaded]);

  return <primitive ref={group} object={cloned} {...props} />;
}
