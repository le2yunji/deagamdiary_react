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

const CAFE_GAMZA_MODEL_URL = getAssetUrl("/assets/models/Gamza_Coffee.glb");

type CafeGamzaNodes = Record<string, THREE.Object3D> &
  Record<`Cube001_${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15}`, THREE.SkinnedMesh>;

/** 카페 감자 GLB와 단발 애니메이션을 장면 제어 코드에 연결한다. */
export function CafeGamza({ ref, onLoaded, ...props }: SceneModelProps) {
  const group = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(CAFE_GAMZA_MODEL_URL);
  const clone = useMemo(() => SkeletonUtils.clone(scene), [scene]);
  const { nodes: graphNodes, materials } = useGraph(clone);
  const nodes = graphNodes as CafeGamzaNodes;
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
        <group name="Empty002" position={[0.526, 2.313, 0]} scale={0.004}>
          <group
            name="Bone001"
            position={[-0.641, 0, 0]}
            rotation={[0, -1.571, 0]}
          >
            <primitive object={nodes.Root} />
            <primitive object={nodes.HandIKL} />
            <primitive object={nodes.HandIKR} />
            <primitive object={nodes.shinL_1} />
            <primitive object={nodes.shinR_1} />
            <primitive object={nodes.thighL_1} />
            <primitive object={nodes.thighR_1} />
            <primitive object={nodes.ArmpoleL} />
            <primitive object={nodes.ArmpoleR} />
            <group name="Cube001" />
            <group name="Cube002" />
            <group name="Cube003">
              <skinnedMesh
                name="Cube001_1"
                geometry={nodes.Cube001_1.geometry}
                material={materials["Material.016"]}
                skeleton={nodes.Cube001_1.skeleton}
                morphTargetDictionary={nodes.Cube001_1.morphTargetDictionary}
                morphTargetInfluences={nodes.Cube001_1.morphTargetInfluences}
              />
              <skinnedMesh
                name="Cube001_2"
                geometry={nodes.Cube001_2.geometry}
                material={materials["Material.017"]}
                skeleton={nodes.Cube001_2.skeleton}
                morphTargetDictionary={nodes.Cube001_2.morphTargetDictionary}
                morphTargetInfluences={nodes.Cube001_2.morphTargetInfluences}
              />
              <skinnedMesh
                name="Cube001_3"
                geometry={nodes.Cube001_3.geometry}
                material={materials["Material.019"]}
                skeleton={nodes.Cube001_3.skeleton}
                morphTargetDictionary={nodes.Cube001_3.morphTargetDictionary}
                morphTargetInfluences={nodes.Cube001_3.morphTargetInfluences}
              />
              <skinnedMesh
                name="Cube001_4"
                geometry={nodes.Cube001_4.geometry}
                material={materials["Material.021"]}
                skeleton={nodes.Cube001_4.skeleton}
                morphTargetDictionary={nodes.Cube001_4.morphTargetDictionary}
                morphTargetInfluences={nodes.Cube001_4.morphTargetInfluences}
              />
              <skinnedMesh
                name="Cube001_5"
                geometry={nodes.Cube001_5.geometry}
                material={materials["Material.032"]}
                skeleton={nodes.Cube001_5.skeleton}
                morphTargetDictionary={nodes.Cube001_5.morphTargetDictionary}
                morphTargetInfluences={nodes.Cube001_5.morphTargetInfluences}
              />
              <skinnedMesh
                name="Cube001_6"
                geometry={nodes.Cube001_6.geometry}
                material={materials["Material.055"]}
                skeleton={nodes.Cube001_6.skeleton}
                morphTargetDictionary={nodes.Cube001_6.morphTargetDictionary}
                morphTargetInfluences={nodes.Cube001_6.morphTargetInfluences}
              />
              <skinnedMesh
                name="Cube001_7"
                geometry={nodes.Cube001_7.geometry}
                material={materials["Material.056"]}
                skeleton={nodes.Cube001_7.skeleton}
                morphTargetDictionary={nodes.Cube001_7.morphTargetDictionary}
                morphTargetInfluences={nodes.Cube001_7.morphTargetInfluences}
              />
              <skinnedMesh
                name="Cube001_8"
                geometry={nodes.Cube001_8.geometry}
                material={materials["Material.058"]}
                skeleton={nodes.Cube001_8.skeleton}
                morphTargetDictionary={nodes.Cube001_8.morphTargetDictionary}
                morphTargetInfluences={nodes.Cube001_8.morphTargetInfluences}
              />
              <skinnedMesh
                name="Cube001_9"
                geometry={nodes.Cube001_9.geometry}
                material={materials["Material.061"]}
                skeleton={nodes.Cube001_9.skeleton}
                morphTargetDictionary={nodes.Cube001_9.morphTargetDictionary}
                morphTargetInfluences={nodes.Cube001_9.morphTargetInfluences}
              />
              <skinnedMesh
                name="Cube001_10"
                geometry={nodes.Cube001_10.geometry}
                material={materials["Material.062"]}
                skeleton={nodes.Cube001_10.skeleton}
                morphTargetDictionary={nodes.Cube001_10.morphTargetDictionary}
                morphTargetInfluences={nodes.Cube001_10.morphTargetInfluences}
              />
              <skinnedMesh
                name="Cube001_11"
                geometry={nodes.Cube001_11.geometry}
                material={materials["Material.063"]}
                skeleton={nodes.Cube001_11.skeleton}
                morphTargetDictionary={nodes.Cube001_11.morphTargetDictionary}
                morphTargetInfluences={nodes.Cube001_11.morphTargetInfluences}
              />
              <skinnedMesh
                name="Cube001_12"
                geometry={nodes.Cube001_12.geometry}
                material={materials["Material.014"]}
                skeleton={nodes.Cube001_12.skeleton}
                morphTargetDictionary={nodes.Cube001_12.morphTargetDictionary}
                morphTargetInfluences={nodes.Cube001_12.morphTargetInfluences}
              />
              <skinnedMesh
                name="Cube001_13"
                geometry={nodes.Cube001_13.geometry}
                material={materials["Material.013"]}
                skeleton={nodes.Cube001_13.skeleton}
                morphTargetDictionary={nodes.Cube001_13.morphTargetDictionary}
                morphTargetInfluences={nodes.Cube001_13.morphTargetInfluences}
              />
              <skinnedMesh
                name="Cube001_14"
                geometry={nodes.Cube001_14.geometry}
                material={materials["Material.015"]}
                skeleton={nodes.Cube001_14.skeleton}
                morphTargetDictionary={nodes.Cube001_14.morphTargetDictionary}
                morphTargetInfluences={nodes.Cube001_14.morphTargetInfluences}
              />
              <skinnedMesh
                name="Cube001_15"
                geometry={nodes.Cube001_15.geometry}
                material={materials.Material}
                skeleton={nodes.Cube001_15.skeleton}
                morphTargetDictionary={nodes.Cube001_15.morphTargetDictionary}
                morphTargetInfluences={nodes.Cube001_15.morphTargetInfluences}
              />
            </group>
          </group>
          <group name="Gamza002" />
        </group>
      </group>
    </group>
  );
}
