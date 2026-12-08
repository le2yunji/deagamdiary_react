import { useEffect, useImperativeHandle, useRef, useMemo } from "react";
import { useGraph } from "@react-three/fiber";
import { useGLTF, useAnimations } from "@react-three/drei";
import { SkeletonUtils } from "three-stdlib";
import { Mesh, type Group, type Object3D, type SkinnedMesh } from "three";
import type { SceneModelProps } from "../sceneModels";
import { getAssetUrl } from "../utils/assetUrl";

const ALBA_GAMZA_MODEL_URL = getAssetUrl("/assets/models/Gamza_Board.glb");

type AlbaGamzaMeshName =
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
  | "Cube044_11"
  | "Cube044_12";

type AlbaGamzaNodes = Record<string, Object3D> &
  Record<AlbaGamzaMeshName, SkinnedMesh>;

/** 알바 장면 감자 GLB와 애니메이션을 장면 제어 코드에 연결한다. */
export function AlbaGamza({ ref, onLoaded, ...props }: SceneModelProps) {
  const group = useRef<Group>(null);
  const { scene, animations } = useGLTF(ALBA_GAMZA_MODEL_URL);
  const clone = useMemo(() => SkeletonUtils.clone(scene), [scene]);
  const { nodes: graphNodes, materials } = useGraph(clone);
  const nodes = graphNodes as AlbaGamzaNodes;
  const { actions, mixer } = useAnimations(animations, group);

  useImperativeHandle<Group | null, Group | null>(ref, () => group.current);

  // 외부에서 액션, mixer 접근 가능하게 전달 + 반복 없이 재생 설정
  useEffect(() => {
    if (onLoaded && group.current) {
      Object.values(actions).forEach((action) => {
        if (action) action.clampWhenFinished = true;
      });

      onLoaded({ ref: group.current, mixer, actions }); // ✅ ref 전달
    }
  }, [onLoaded, mixer, actions]);

  // 모든 mesh에 castShadow 적용
  useEffect(() => {
    if (group.current) {
      group.current.traverse((child) => {
        if (child instanceof Mesh) child.castShadow = true;
      });
    }
  }, []);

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
              material={materials["Material.029"]}
              skeleton={nodes.Cube044.skeleton}
            />
            <skinnedMesh
              name="Cube044_1"
              geometry={nodes.Cube044_1.geometry}
              material={materials["Material.027"]}
              skeleton={nodes.Cube044_1.skeleton}
            />
            <skinnedMesh
              name="Cube044_2"
              geometry={nodes.Cube044_2.geometry}
              material={materials["Material.035"]}
              skeleton={nodes.Cube044_2.skeleton}
            />
            <skinnedMesh
              name="Cube044_3"
              geometry={nodes.Cube044_3.geometry}
              material={materials["Material.036"]}
              skeleton={nodes.Cube044_3.skeleton}
            />
            <skinnedMesh
              name="Cube044_4"
              geometry={nodes.Cube044_4.geometry}
              material={materials["Material.028"]}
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
              material={materials["Material.025"]}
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
              material={materials["Material.023"]}
              skeleton={nodes.Cube044_11.skeleton}
            />
            <skinnedMesh
              name="Cube044_12"
              geometry={nodes.Cube044_12.geometry}
              material={materials["Material.039"]}
              skeleton={nodes.Cube044_12.skeleton}
            />
          </group>
        </group>
      </group>
    </group>
  );
}
