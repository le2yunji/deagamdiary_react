import { Suspense, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Vector3 } from "three";
import * as THREE from "three";

import CloudEffect from "../components/CloudEffect";
import SceneModelBoundary from "../components/SceneModelBoundary";
import { Escalator } from "../components/Escalator";
import { useSpotTexture } from "../hooks/useSceneTexture";
import { useScenePrompt } from "../hooks/useScenePrompt";
import ManualAudioPlayer from "../utils/ManualAudioPlayer";
import { getAssetUrl } from "../utils/assetUrl";

import { disappearPlayer } from "../utils/Common";
import {
  useSceneControls,
  type SceneAudioHandle,
  type SceneInteractionProps,
} from "../sceneControls";
import type { AnimatedSceneModel } from "../sceneModels";

const HOUSE_TRIGGER_URL = getAssetUrl("/assets/images/houseTrigger.webp");
const BBONG_AUDIO_URL = getAssetUrl("/assets/audio/bbong.mp3");
const ESCALATOR_LOAD_DISTANCE = 50;
const ESCALATOR_TRIGGER_DISTANCE = 3.5;

/** 플레이어가 가까워지면 모델을 불러오고, 준비된 뒤 엔딩 연출을 시작한다. */
export default function EscalatorScene({
  playerRef,
  onPromptVisibilityChange,
  onEndingStart,
}: SceneInteractionProps & { onEndingStart: () => void }) {
  const {
    setDisableMovement,
    activateSceneCamera,
    animateCamera,
    setInitialCameraPose,
  } = useSceneControls();
  const setPromptVisible = useScenePrompt("house", onPromptVisibilityChange);
  const group = useRef<THREE.Group>(null);
  const gamzaRef = useRef<THREE.Group>(null);
  const gamRef = useRef<THREE.Group>(null);

  const { scene } = useThree();
  const clock = new THREE.Clock();

  const escalatorMixer = useRef<THREE.AnimationMixer>(null);
  const escalatorActions = useRef<AnimatedSceneModel["actions"]>(null);

  const escalatorSpotRef = useRef<THREE.Mesh>(null);
  const bbongAudioRef = useRef<SceneAudioHandle>(null);

  const triggered = useRef(false);
  const [shouldLoadModel, setShouldLoadModel] = useState(false);
  const [cloudPosition, setCloudPosition] = useState<THREE.Vector3Tuple | null>(null);

  const EscalatorSpotMeshPosition = new Vector3(43.5, 0.005, 120);
  const escalatorTexture = useSpotTexture(HOUSE_TRIGGER_URL);

  /** 효과가 시작되는 순간의 위치를 저장해 렌더링에서 모델 참조를 읽지 않도록 한다. */
  const triggerCloudEffect = () => {
    const position = playerRef.current?.position;
    if (!position) return;
    const { x, y, z } = position;
    setCloudPosition([x + 0.3, y + 2, z + 0.8]);
    setTimeout(() => setCloudPosition(null), 500);
  };

  // ✅ 플레이어 도달 → 초기 애니메이션 재생
  useFrame(() => {
    const delta = clock.getDelta();
    escalatorMixer.current?.update(delta);

    if (!triggered.current && playerRef.current) {
      const dist = playerRef.current.position
        .clone()
        .setY(0)
        .distanceTo(EscalatorSpotMeshPosition);

      if (dist < ESCALATOR_LOAD_DISTANCE && !shouldLoadModel) {
        setShouldLoadModel(true);
      }

      const escalatorAnim = escalatorActions.current?.Scene;
      const gamza = gamzaRef.current;
      const gam = gamRef.current;
      const canStartEnding = escalatorAnim && gamza && gam;

      setPromptVisible(
        dist < ESCALATOR_LOAD_DISTANCE &&
          (dist >= ESCALATOR_TRIGGER_DISTANCE || !canStartEnding),
      );

      if (dist < ESCALATOR_TRIGGER_DISTANCE && canStartEnding) {
        triggered.current = true;
        bbongAudioRef.current?.play();
        triggerCloudEffect();
        disappearPlayer(playerRef);
        setDisableMovement(true);
        const escalatorSpot = escalatorSpotRef.current;
        if (escalatorSpot) {
          scene.remove(escalatorSpot);
          escalatorSpot.visible = false;
        }

        onEndingStart();

        setTimeout(() => {
          for (const character of [gamza, gam]) {
            character.visible = true;
            character.traverse((child) => {
              if (child instanceof THREE.Mesh) {
                child.visible = true;
                if (!Array.isArray(child.material)) {
                  child.material.opacity = 1;
                  child.material.transparent = false;
                }
              }
            });
          }
          escalatorAnim.reset().play();
          escalatorAnim.timeScale = 0.3;
        }, 2500);

        setTimeout(() => {
          activateSceneCamera();

          setInitialCameraPose({
            position: [28, 10, 150],
            lookAt: [27, 0, 140],
            zoom: 45,
            near: -100,
            far: 50,
          });

          setTimeout(() => {
            animateCamera({
              position: { x: 28, y: 12, z: 150 },
              lookAt: [27, 0, 140],
              zoom: 30,
              duration: 2,
              near: -100,
              far: 50,
            });

            setTimeout(() => {
              animateCamera({
                position: { x: 26, y: 8, z: 150 },
                lookAt: [27, 0, 140],
                zoom: 40,
                duration: 4,
                near: -100,
                far: 50,
              });
            }, 2000);

            setTimeout(() => {
              setTimeout(() => {
                animateCamera({
                  position: { x: 34, y: 7, z: 157 }, // { x: 34, y: 7, z: 157},
                  lookAt: [27, 0, 140],
                  zoom: 55,
                  duration: 3,
                  near: -100,
                  far: 50,
                });

                setTimeout(() => {
                  animateCamera({
                    position: { x: 35, y: 8, z: 155 },
                    lookAt: [27, 0, 140],
                    zoom: 75,
                    duration: 3,
                    near: -100,
                    far: 50,
                  });
                }, 3000);
              }, 1000);
            }, 9000);
          }, 100);
        }, 1000);
      }
    }
  });

  return (
    <group ref={group}>
      {shouldLoadModel && (
        <SceneModelBoundary>
          <Suspense fallback={null}>
            <Escalator
              onGamzaRef={(ref: THREE.Group | null) => {
                gamzaRef.current = ref;
              }}
              onGamRef={(ref: THREE.Group | null) => {
                gamRef.current = ref;
              }}
              position={[24, 6.2, 143]}
              rotation={[0, THREE.MathUtils.degToRad(-45), 0]}
              scale={[8, 8, 8]}
              onLoaded={({ actions, mixer }: AnimatedSceneModel) => {
                escalatorActions.current = actions;
                escalatorMixer.current = mixer;
              }}
            />
          </Suspense>
        </SceneModelBoundary>
      )}

      {cloudPosition && <CloudEffect position={cloudPosition} />}
      <ManualAudioPlayer
        ref={bbongAudioRef}
        url={BBONG_AUDIO_URL}
        volume={3}
        loop={false}
        position={[30, 2, -38]}
      />

      <mesh
        name="escalatorSpot"
        ref={escalatorSpotRef}
        position={EscalatorSpotMeshPosition}
        rotation={[-Math.PI / 2, 0, Math.PI]}
        receiveShadow
      >
        <planeGeometry args={[7, 7]} />
        <meshStandardMaterial
          map={escalatorTexture}
          transparent={true}
          alphaTest={0.5}
          depthWrite={true}
          premultipliedAlpha={true}
        />
      </mesh>
    </group>
  );
}
