import * as THREE from "three";
import { useState, useRef, useEffect, useMemo, type ComponentProps } from "react";
import { OrthographicCamera } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";

import Ground from "./components/Ground";
import PlayerController from "./components/PlayerController";
import SceneCameraManager from "./components/SceneCameraManager";
import useCameraSwitcher from "./hooks/useCameraSwitcher";
import { SceneControlsContext } from "./sceneControls";

import StoryScenes from "./scenes";

const INSPECT_ROAD_LAYOUT = import.meta.env.DEV &&
  new URLSearchParams(window.location.search).get("topview") === "1";

type SceneContentProps = ComponentProps<typeof StoryScenes> & {
  destination: THREE.Vector3 | null;
  setDestination: (position: THREE.Vector3) => void;
  onPlayerArrived: () => void;
  onSceneReady: () => void;
  lockCamera: boolean;
};

/** 3D 장면을 구성하고 메인 카메라와 플레이어가 준비되면 앱에 알린다. */
export default function SceneContent({
  playerRef,
  destination,
  onPlayerArrived,
  onSceneReady,
  setDestination,
  lockCamera,
  guideCompleted,
  ...storySceneProps
}: SceneContentProps) {
  const [disableMovement, setDisableMovement] = useState(false);
  const cameraRef = useRef<THREE.OrthographicCamera>(null);
  const { scene } = useThree();

  const directionalLightRef = useRef<THREE.DirectionalLight>(null);
  const ambientLightRef = useRef<THREE.AmbientLight>(null);

  const {
    sceneCameraRef,
    isSceneCameraActive,
    activateSceneCamera,
    restoreMainCamera,
    animateCamera,
    setInitialCameraPose,
  } = useCameraSwitcher();

  const sceneControls = useMemo(
    () => ({
      setCameraTarget: setDestination,
      setDisableMovement,
      activateSceneCamera,
      restoreMainCamera,
      animateCamera,
      setInitialCameraPose,
    }),
    [
      setDestination,
      setDisableMovement,
      activateSceneCamera,
      restoreMainCamera,
      animateCamera,
      setInitialCameraPose,
    ],
  );

  const hasArrived = useRef(false);

  useEffect(() => {
    if (cameraRef.current && playerRef.current) {
      onSceneReady();
    }
  }, [onSceneReady, playerRef]);

  useEffect(() => {
    if (!lockCamera) return;
    activateSceneCamera();

    setInitialCameraPose({
      position: [12.3, 12.9, -90.5],
      lookAt: [8, 0, -112],
      zoom: 40,
    });
  }, [activateSceneCamera, lockCamera, setInitialCameraPose]);

  useEffect(() => {
    if (!guideCompleted || !hasArrived.current) return;
    restoreMainCamera();
  }, [guideCompleted, restoreMainCamera]);

  // 감자가 목적지에 도달하면 콜백 실행
  useEffect(() => {
    if (!destination || hasArrived.current) return;

    /** 첫 목적지에 도착하면 안내 화면을 한 번만 열도록 알린다. */
    const checkArrival = () => {
      if (hasArrived.current) return;

      const pos = playerRef.current?.position;
      if (!pos) return;

      const dx = pos.x - destination.x;
      const dz = pos.z - destination.z;
      const distance = Math.sqrt(dx * dx + dz * dz);

      if (distance < 0.5) {
        hasArrived.current = true;

        onPlayerArrived?.();
        clearInterval(interval);
      }
    };

    const interval = setInterval(checkArrival, 200);
    return () => clearInterval(interval);
  }, [destination, onPlayerArrived, playerRef]);

  const lightGradient = [
    { z: 0, color: new THREE.Color("#ffffff"), intensity: 2.2 }, // 낮
    { z: 40, color: new THREE.Color("#ffe1bd"), intensity: 2.2 }, // 노을
    { z: 60, color: new THREE.Color("#ffe1bd"), intensity: 2 }, // 노을
    { z: 70, color: new THREE.Color("#ffc1a8"), intensity: 2 }, // 다리
    { z: 80, color: new THREE.Color("#ffc1a8"), intensity: 1.5 }, // 다리
    { z: 100, color: new THREE.Color("#c0cbec"), intensity: 1.4 }, // 밤
    { z: 120, color: new THREE.Color("#c0cbec"), intensity: 1.3 }, // 암전
  ];

  /** 플레이어의 Z축 위치를 두 조명 구간 사이의 색과 밝기로 바꾼다. */
  function interpolateLighting(z: number, gradient: typeof lightGradient) {
    for (let i = 0; i < gradient.length - 1; i++) {
      const curr = gradient[i];
      const next = gradient[i + 1];
      if (z >= curr.z && z <= next.z) {
        const t = (z - curr.z) / (next.z - curr.z);
        const mixedColor = curr.color.clone().lerp(next.color, t);
        const mixedIntensity =
          curr.intensity + (next.intensity - curr.intensity) * t;
        return { color: mixedColor, intensity: mixedIntensity };
      }
    }

    // 경계 밖 처리
    if (z < gradient[0].z) {
      return { color: gradient[0].color, intensity: gradient[0].intensity };
    }
    const last = gradient[gradient.length - 1];
    return { color: last.color, intensity: last.intensity };
  }

  // 플레이어의 위치에 따라 조명을 조절한다.
  useFrame(() => {
    const z = playerRef.current?.position.z;

    if (z == null) return;

    const dirLight = directionalLightRef.current;
    const ambLight = ambientLightRef.current;
    if (!dirLight || !ambLight) return;

    const { color, intensity } = interpolateLighting(z, lightGradient);
    dirLight.color.copy(color);
    ambLight.color.copy(color); // 동일한 색상
    dirLight.intensity = intensity;
    ambLight.intensity = intensity * 0.8; // 환경광은 조금 낮게
  });

  return (
    <SceneControlsContext.Provider value={sceneControls}>
      {/* 메인 카메라 */}
      <SceneCameraManager
        position={[1, 5, 5]}
        zoom={40}
        makeActive
        showRoadTopView={INSPECT_ROAD_LAYOUT}
        cameraRef={cameraRef}
      />

      {/* 씬 카메라 */}
      <OrthographicCamera
        ref={sceneCameraRef}
        makeDefault={isSceneCameraActive}
        zoom={40}
        near={0.1}
        far={100}
        position={[1, 5, 5]} // 기본값 (바로 덮어씀)
        onUpdate={(self) => self.updateProjectionMatrix()}
      />

      <ambientLight intensity={2.2} ref={ambientLightRef} />

      <directionalLight
        ref={directionalLightRef}
        position={[100, 200, 100]} // 높게 배치해서 전체를 커버
        castShadow
        intensity={3}
        shadow-mapSize-width={2024}
        shadow-mapSize-height={2024}
        shadow-camera-left={-250} // ✅ 400x400보다 살짝 크게
        shadow-camera-right={250}
        shadow-camera-top={250}
        shadow-camera-bottom={-250}
        shadow-camera-near={1}
        shadow-camera-far={500} // ✅ 카메라 거리도 넉넉히
        shadow-bias={-0.0005}
      />

      <Ground onClickGround={setDestination} />

      <PlayerController
        scene={scene}
        ref={playerRef}
        destination={destination}
        cameraRef={cameraRef}
        disableMovement={disableMovement || (INSPECT_ROAD_LAYOUT && guideCompleted)}
      />

      <StoryScenes
        {...storySceneProps}
        playerRef={playerRef}
        guideCompleted={guideCompleted}
      />
    </SceneControlsContext.Provider>
  );
}
