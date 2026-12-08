import type { Ref } from "react";
import type { Group } from "three";
import { useLoader, type ThreeEvent } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { albaPosters, type AlbaPosterName } from "../albaPosters";
import { getAssetUrl } from "../utils/assetUrl";

const posterModelUrls = albaPosters.map(({ name }) =>
  getAssetUrl(`/assets/models/${name}.glb`),
);

type PostersProps = {
  ref?: Ref<Group>;
  onSelectPoster?: (name: AlbaPosterName) => void;
};

/** 3D 포스터 모델을 그리고 포인터가 가리킨 포스터의 이름을 전달한다. */
export function Posters({ ref, onSelectPoster }: PostersProps) {
  const gltfs = useLoader(GLTFLoader, posterModelUrls);

  return (
    <group ref={ref}>
      {albaPosters.map(({ name }, index) => (
        <primitive
          key={name}
          object={gltfs[index].scene}
          position={[-25, 0.5, -13.5]}
          scale={[1.3, 1.3, 1.3]}
          onClick={
            onSelectPoster
              ? (event: ThreeEvent<MouseEvent>) => {
                  event.stopPropagation();
                  onSelectPoster(name);
                }
              : undefined
          }
        />
      ))}
    </group>
  );
}
