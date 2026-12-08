import {
  useRef,
  useEffect,
  useImperativeHandle,
  useMemo,
} from "react";
import * as THREE from "three";
import { useGLTF } from "@react-three/drei";
import { SkeletonUtils } from "three-stdlib";
import type { SceneModelProps } from "../sceneModels";
import { getAssetUrl } from "../utils/assetUrl";

const MAIL_BOX_MODEL_URL = getAssetUrl("/assets/models/MailBox.glb");

type MailBoxProps = Omit<SceneModelProps, "onLoaded"> & {
  onLoaded?: (group: THREE.Group) => void;
};

/** 우편함 GLB를 복제하고 메시 그림자를 설정해 장면에 제공한다. */
export function MailBox({ ref, onLoaded, ...props }: MailBoxProps) {
  const group = useRef<THREE.Group>(null);
  const { scene } = useGLTF(MAIL_BOX_MODEL_URL);
  const clonedScene = useMemo(() => SkeletonUtils.clone(scene), [scene]);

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

      onLoaded?.(group.current);
    }
  }, [onLoaded]);

  return (
    <group ref={group} {...props} dispose={null} scale={[1.7, 1.7, 1.7]}>
      <primitive object={clonedScene} />
    </group>
  );
}
