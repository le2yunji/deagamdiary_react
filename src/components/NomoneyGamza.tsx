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

const NOMONEY_GAMZA_MODEL_URL = getAssetUrl("/assets/models/Gamza_Nomoney.glb");

type NomoneyGamzaSkinnedMeshName =
  | "Cube002"
  | "Cube002_1"
  | "Cube002_2"
  | "Cube001"
  | "Cube001_1"
  | "Cube001_2"
  | "Cube001_3"
  | "Cube001_4"
  | "Cube001_5"
  | "Cube001_6"
  | "Cube001_7"
  | "Cube001_8"
  | "Cube001_9"
  | "Cube001_10"
  | "Cube001_11";

type NomoneyGamzaNodes = Record<string, THREE.Object3D> &
  Record<NomoneyGamzaSkinnedMeshName, THREE.SkinnedMesh>;

/** 잔고 부족 장면 감자 GLB와 애니메이션을 장면 제어에 연결한다. */
export function NomoneyGamza({ ref, onLoaded, ...props }: SceneModelProps) {
  const group = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(NOMONEY_GAMZA_MODEL_URL);
  const clone = useMemo(() => SkeletonUtils.clone(scene), [scene]);
  const { nodes: graphNodes, materials } = useGraph(clone);
  const nodes = graphNodes as NomoneyGamzaNodes;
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
        <group name="BankBone" position={[0.067, 0, 0]}>
          <primitive object={nodes.bank_back} />
          <primitive object={nodes.bank_side} />
        </group>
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
        </group>
        <group name="Cube003">
          <skinnedMesh
            name="Cube002"
            geometry={nodes.Cube002.geometry}
            material={materials.Material}
            skeleton={nodes.Cube002.skeleton}
          />
          <skinnedMesh
            name="Cube002_1"
            geometry={nodes.Cube002_1.geometry}
            material={materials["Material.024"]}
            skeleton={nodes.Cube002_1.skeleton}
          />
          <skinnedMesh
            name="Cube002_2"
            geometry={nodes.Cube002_2.geometry}
            material={materials["Material.026"]}
            skeleton={nodes.Cube002_2.skeleton}
          />
        </group>
        <group name="Gamza001">
          <skinnedMesh
            name="Cube001"
            geometry={nodes.Cube001.geometry}
            material={materials["Material.008"]}
            skeleton={nodes.Cube001.skeleton}
            morphTargetDictionary={nodes.Cube001.morphTargetDictionary}
            morphTargetInfluences={nodes.Cube001.morphTargetInfluences}
          />
          <skinnedMesh
            name="Cube001_1"
            geometry={nodes.Cube001_1.geometry}
            material={materials["Material.010"]}
            skeleton={nodes.Cube001_1.skeleton}
            morphTargetDictionary={nodes.Cube001_1.morphTargetDictionary}
            morphTargetInfluences={nodes.Cube001_1.morphTargetInfluences}
          />
          <skinnedMesh
            name="Cube001_2"
            geometry={nodes.Cube001_2.geometry}
            material={materials["Material.005"]}
            skeleton={nodes.Cube001_2.skeleton}
            morphTargetDictionary={nodes.Cube001_2.morphTargetDictionary}
            morphTargetInfluences={nodes.Cube001_2.morphTargetInfluences}
          />
          <skinnedMesh
            name="Cube001_3"
            geometry={nodes.Cube001_3.geometry}
            material={materials["Material.004"]}
            skeleton={nodes.Cube001_3.skeleton}
            morphTargetDictionary={nodes.Cube001_3.morphTargetDictionary}
            morphTargetInfluences={nodes.Cube001_3.morphTargetInfluences}
          />
          <skinnedMesh
            name="Cube001_4"
            geometry={nodes.Cube001_4.geometry}
            material={materials["Material.009"]}
            skeleton={nodes.Cube001_4.skeleton}
            morphTargetDictionary={nodes.Cube001_4.morphTargetDictionary}
            morphTargetInfluences={nodes.Cube001_4.morphTargetInfluences}
          />
          <skinnedMesh
            name="Cube001_5"
            geometry={nodes.Cube001_5.geometry}
            material={materials["Material.044"]}
            skeleton={nodes.Cube001_5.skeleton}
            morphTargetDictionary={nodes.Cube001_5.morphTargetDictionary}
            morphTargetInfluences={nodes.Cube001_5.morphTargetInfluences}
          />
          <skinnedMesh
            name="Cube001_6"
            geometry={nodes.Cube001_6.geometry}
            material={materials["Material.045"]}
            skeleton={nodes.Cube001_6.skeleton}
            morphTargetDictionary={nodes.Cube001_6.morphTargetDictionary}
            morphTargetInfluences={nodes.Cube001_6.morphTargetInfluences}
          />
          <skinnedMesh
            name="Cube001_7"
            geometry={nodes.Cube001_7.geometry}
            material={materials["Material.014"]}
            skeleton={nodes.Cube001_7.skeleton}
            morphTargetDictionary={nodes.Cube001_7.morphTargetDictionary}
            morphTargetInfluences={nodes.Cube001_7.morphTargetInfluences}
          />
          <skinnedMesh
            name="Cube001_8"
            geometry={nodes.Cube001_8.geometry}
            material={materials["Material.017"]}
            skeleton={nodes.Cube001_8.skeleton}
            morphTargetDictionary={nodes.Cube001_8.morphTargetDictionary}
            morphTargetInfluences={nodes.Cube001_8.morphTargetInfluences}
          />
          <skinnedMesh
            name="Cube001_9"
            geometry={nodes.Cube001_9.geometry}
            material={materials["Material.018"]}
            skeleton={nodes.Cube001_9.skeleton}
            morphTargetDictionary={nodes.Cube001_9.morphTargetDictionary}
            morphTargetInfluences={nodes.Cube001_9.morphTargetInfluences}
          />
          <skinnedMesh
            name="Cube001_10"
            geometry={nodes.Cube001_10.geometry}
            material={materials["Material.019"]}
            skeleton={nodes.Cube001_10.skeleton}
            morphTargetDictionary={nodes.Cube001_10.morphTargetDictionary}
            morphTargetInfluences={nodes.Cube001_10.morphTargetInfluences}
          />
          <skinnedMesh
            name="Cube001_11"
            geometry={nodes.Cube001_11.geometry}
            material={materials["Material.025"]}
            skeleton={nodes.Cube001_11.skeleton}
            morphTargetDictionary={nodes.Cube001_11.morphTargetDictionary}
            morphTargetInfluences={nodes.Cube001_11.morphTargetInfluences}
          />
        </group>
      </group>
    </group>
  );
}
