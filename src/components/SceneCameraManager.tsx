import { useRef, useEffect, type RefObject } from "react";
import { OrthographicCamera, type OrthographicCameraProps } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import type { OrthographicCamera as ThreeOrthographicCamera } from "three";

type SceneCameraManagerProps = Pick<
  OrthographicCameraProps,
  "position" | "zoom" | "near" | "far"
> & {
  makeActive?: boolean;
  cameraRef?: RefObject<ThreeOrthographicCamera | null>;
};

/** 메인 직교 카메라를 만들고 활성화될 때 React Three Fiber의 기본 카메라로 등록한다. */
export default function SceneCameraManager({
  position = [1, 4, 5],
  zoom = 30,
  near = -1000,
  far = 1000,
  makeActive = false,
  cameraRef,
}: SceneCameraManagerProps) {
  const internalRef = useRef<ThreeOrthographicCamera>(null);
  const { set } = useThree();

  useEffect(() => {
    const camera = internalRef.current;
    if (makeActive && camera) {
      if (cameraRef) cameraRef.current = camera;
      set({ camera });
    }
  }, [cameraRef, makeActive, set]);

  return (
    <OrthographicCamera
      ref={internalRef}
      position={position}
      zoom={zoom}
      near={near}
      far={far}
    />
  );
}
