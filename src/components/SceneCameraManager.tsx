import { useRef, useEffect, type RefObject } from "react";
import { OrthographicCamera, type OrthographicCameraProps } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import type { OrthographicCamera as ThreeOrthographicCamera } from "three";

type SceneCameraManagerProps = Pick<
  OrthographicCameraProps,
  "position" | "zoom" | "near" | "far"
> & {
  makeActive?: boolean;
  showRoadTopView?: boolean;
  cameraRef?: RefObject<ThreeOrthographicCamera | null>;
};

const ROAD_OVERVIEW_SIZE = 440;

/** 바닥의 화살표 지도를 위에서 바라보고 화면의 짧은 변에 맞춰 여백까지 표시한다. */
function RoadTopViewCamera({ cameraRef }: { cameraRef: RefObject<ThreeOrthographicCamera | null> }) {
  const zoom = useThree(({ size }) => Math.min(size.width, size.height) / ROAD_OVERVIEW_SIZE);

  return (
    <OrthographicCamera
      ref={cameraRef}
      position={[0, 500, 10]}
      rotation={[-Math.PI / 2, 0, 0]}
      zoom={zoom}
      near={0.1}
      far={1000}
    />
  );
}

/** 메인 직교 카메라를 만들고 활성화될 때 React Three Fiber의 기본 카메라로 등록한다. */
export default function SceneCameraManager({
  position = [1, 4, 5],
  zoom = 30,
  near = -1000,
  far = 1000,
  makeActive = false,
  showRoadTopView = false,
  cameraRef,
}: SceneCameraManagerProps) {
  const internalRef = useRef<ThreeOrthographicCamera>(null);
  const roadTopViewRef = useRef<ThreeOrthographicCamera>(null);
  const { set } = useThree();

  useEffect(() => {
    const camera = internalRef.current;
    if (makeActive && camera) {
      if (cameraRef) cameraRef.current = camera;
      const overview = showRoadTopView ? roadTopViewRef.current : null;
      set({ camera: overview ?? camera });
    }
  }, [cameraRef, makeActive, set, showRoadTopView]);

  return (
    <>
      <OrthographicCamera
        ref={internalRef}
        position={position}
        zoom={zoom}
        near={near}
        far={far}
      />
      {import.meta.env.DEV && showRoadTopView && <RoadTopViewCamera cameraRef={roadTopViewRef} />}
    </>
  );
}
