import { useEffect, useRef, useImperativeHandle } from "react";
import { useGLTF, useAnimations } from "@react-three/drei";
import * as THREE from "three";
import type { SceneModelProps } from "../sceneModels";
import { getAssetUrl } from "../utils/assetUrl";

const FILE_MODEL_URL = getAssetUrl("/assets/models/File.glb");

type FileMeshName = "Cube001";

type FileNodes = Record<string, THREE.Object3D> &
  Record<FileMeshName, THREE.Mesh>;

/** 우편 장면 파일 GLB와 단발 애니메이션을 장면 제어에 연결한다. */
export function File({ ref, onLoaded, ...props }: SceneModelProps) {
  const group = useRef<THREE.Group>(null);
  const { nodes: graphNodes, materials, animations } = useGLTF(FILE_MODEL_URL);
  const nodes = graphNodes as FileNodes;
  const { actions, mixer } = useAnimations(animations, group);

  useImperativeHandle<THREE.Group | null, THREE.Group | null>(
    ref,
    () => group.current,
  );

  // 외부에서 액션, mixer 접근 가능하게 전달 + 반복 없이 재생 설정
  useEffect(() => {
    if (onLoaded && group.current) {
      Object.values(actions).forEach((action) => {
        if (!action) return;
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
      });

      onLoaded({ ref: group.current, mixer, actions }); // ✅ ref 전달
    }
  }, [onLoaded, mixer, actions]);

  // 그림자 설정
  useEffect(() => {
    if (group.current) {
      group.current.traverse((child) => {
        if (child instanceof THREE.Mesh) child.castShadow = true;
      });
    }
  }, []);

  return (
    <group ref={group} {...props} dispose={null}>
      <group name="Scene">
        <mesh
          name="Cube001"
          geometry={nodes.Cube001.geometry}
          material={materials["Material.055"]}
          position={[0.236, 0.61, -0.153]}
          rotation={[1.087, -1.139, 1.047]}
          scale={0.308}
        />
      </group>
    </group>
  );
}
