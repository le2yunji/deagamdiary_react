import {
  useEffect,
  useRef,
  useMemo,
  useImperativeHandle,
} from "react";
import { useGLTF, useAnimations } from "@react-three/drei";
import { SkeletonUtils } from "three-stdlib";
import * as THREE from "three";
import { useGraph } from "@react-three/fiber";
import type { SceneModelProps } from "../sceneModels";
import { getAssetUrl } from "../utils/assetUrl";

const MAIL_GAMZA_MODEL_URL = getAssetUrl("/assets/models/Gamza_Post.glb");

type MailGamzaSkinnedMeshName =
  | "Cube044"
  | "Cube044_1"
  | "Cube044_2"
  | "Cube044_3"
  | "Cube044_4"
  | "Cube044_5"
  | "Cube044_6"
  | "Cube044_7"
  | "Cube044_8"
  | "Cube044_9"
  | "Cube044_10"
  | "Cube044_11";

type MailGamzaNodes = Record<string, THREE.Object3D> &
  Record<MailGamzaSkinnedMeshName, THREE.SkinnedMesh>;

/** 우편 장면 감자 GLB와 단발 애니메이션을 장면 제어에 연결한다. */
export function MailGamza({ ref, onLoaded, ...props }: SceneModelProps) {
  const group = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(MAIL_GAMZA_MODEL_URL);
  const clone = useMemo(() => SkeletonUtils.clone(scene), [scene]);
  const { nodes: graphNodes, materials } = useGraph(clone);
  const nodes = graphNodes as MailGamzaNodes;
  const { actions, mixer } = useAnimations(animations, group);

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
      <group name="Scene">
        <group name="Bone" position={[-0.115, 0, 0]}>
          <primitive object={nodes.Root} />
          <primitive object={nodes.HandIKL} />
          <primitive object={nodes.HandIKR} />
          <primitive object={nodes.shinL_1} />
          <primitive object={nodes.shinR_1} />
          <primitive object={nodes.thighL_1} />
          <primitive object={nodes.thighR_1} />
          <primitive object={nodes.ArmpoleL} />
          <primitive object={nodes.ArmpoleR} />
          <primitive object={nodes.neutral_bone} />
          <group name="Gamza001">
            <skinnedMesh
              name="Cube044"
              geometry={nodes.Cube044.geometry}
              material={materials["Material.008"]}
              skeleton={nodes.Cube044.skeleton}
            />
            <skinnedMesh
              name="Cube044_1"
              geometry={nodes.Cube044_1.geometry}
              material={materials["Material.010"]}
              skeleton={nodes.Cube044_1.skeleton}
            />
            <skinnedMesh
              name="Cube044_2"
              geometry={nodes.Cube044_2.geometry}
              material={materials["Material.005"]}
              skeleton={nodes.Cube044_2.skeleton}
            />
            <skinnedMesh
              name="Cube044_3"
              geometry={nodes.Cube044_3.geometry}
              material={materials["Material.004"]}
              skeleton={nodes.Cube044_3.skeleton}
            />
            <skinnedMesh
              name="Cube044_4"
              geometry={nodes.Cube044_4.geometry}
              material={materials["Material.009"]}
              skeleton={nodes.Cube044_4.skeleton}
            />
            <skinnedMesh
              name="Cube044_5"
              geometry={nodes.Cube044_5.geometry}
              material={materials["Material.044"]}
              skeleton={nodes.Cube044_5.skeleton}
            />
            <skinnedMesh
              name="Cube044_6"
              geometry={nodes.Cube044_6.geometry}
              material={materials["Material.045"]}
              skeleton={nodes.Cube044_6.skeleton}
            />
            <skinnedMesh
              name="Cube044_7"
              geometry={nodes.Cube044_7.geometry}
              material={materials["Material.014"]}
              skeleton={nodes.Cube044_7.skeleton}
            />
            <skinnedMesh
              name="Cube044_8"
              geometry={nodes.Cube044_8.geometry}
              material={materials["Material.017"]}
              skeleton={nodes.Cube044_8.skeleton}
            />
            <skinnedMesh
              name="Cube044_9"
              geometry={nodes.Cube044_9.geometry}
              material={materials["Material.018"]}
              skeleton={nodes.Cube044_9.skeleton}
            />
            <skinnedMesh
              name="Cube044_10"
              geometry={nodes.Cube044_10.geometry}
              material={materials["Material.019"]}
              skeleton={nodes.Cube044_10.skeleton}
            />
            <skinnedMesh
              name="Cube044_11"
              geometry={nodes.Cube044_11.geometry}
              material={materials.Material}
              skeleton={nodes.Cube044_11.skeleton}
            />
          </group>
        </group>
      </group>
    </group>
  );
}
