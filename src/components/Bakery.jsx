import {
  forwardRef,
  useRef,
  useMemo,
  useEffect,
  useImperativeHandle,
} from "react";
import { useGLTF, useAnimations } from "@react-three/drei";
import { SkeletonUtils } from "three-stdlib";
import * as THREE from "three";
import { getAssetUrl } from "../utils/assetUrl";

const BAKERY_MODEL_URL = getAssetUrl("/assets/models/Bakery.glb");

/** 빵집 배경이 화면에 추가될 때 모델을 불러와 장면에 필요한 애니메이션을 제공한다. */
export const Bakery = forwardRef(({ onLoaded, ...props }, ref) => {
  const group = useRef();
  const { scene, animations } = useGLTF(BAKERY_MODEL_URL);
  const cloned = useMemo(() => SkeletonUtils.clone(scene), [scene]);
  const { actions, mixer } = useAnimations(animations, group);

  useImperativeHandle(ref, () => group.current);

  useEffect(() => {
    if (!group.current) return;

    group.current.traverse((child) => {
      if (child.isMesh || child.isSkinnedMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        child.material.side = THREE.FrontSide;
      }
    });

    Object.values(actions).forEach((action) => {
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
    });

    onLoaded?.({ ref: group.current, mixer, actions });
  }, [actions, mixer, onLoaded]);

  return <primitive ref={group} object={cloned} {...props} />;
});
