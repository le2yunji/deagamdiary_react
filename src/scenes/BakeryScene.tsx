import { Suspense, useCallback, useContext, useRef, useState, useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Vector3 } from "three";
import * as THREE from "three";
import { gsap } from "gsap";

import CloudEffect from "../components/CloudEffect";
import IntroGpuWarmup from "../components/IntroGpuWarmup";
import { IntroWarmupContext } from "../introWarmup";
import { Bakery } from "../components/Bakery";
import { BakeryGamza } from "../components/BakeryGamza";
import { BamGoguma } from "../components/BamGoguma";
import { useSpotTexture } from "../hooks/useSceneTexture";
import { useScenePrompt } from "../hooks/useScenePrompt";
import ManualAudioPlayer from "../utils/ManualAudioPlayer";
import { getAssetUrl } from "../utils/assetUrl";

import { disappearPlayer, appearPlayer } from "../utils/Common";
import {
  useSceneControls,
  type SceneAudioHandle,
  type SceneMusicProps,
} from "../sceneControls";
import type { AnimatedSceneModel } from "../sceneModels";

const BAKERY_TRIGGER_URL = getAssetUrl("/assets/images/bakeryTrigger.webp");
const BAKERY_ZZAL_URL = getAssetUrl("/assets/images/bakery_zzal.webp");
const BAKERY_ZZAL_SECOND_URL = getAssetUrl("/assets/images/bakery_zzal2.webp");
const BAKERY_AUDIO_URL = getAssetUrl("/assets/audio/bakeryScene.mp3");
const BAKERY_SORRY_AUDIO_URL = getAssetUrl(
  "/assets/audio/bakeryScene_sorry.mp3",
);
const GOGUMI_AUDIO_URL = getAssetUrl("/assets/audio/gogumi.mp3");

/** 미리 준비한 빵집 모델을 연출 카메라가 켜지는 순간 표시하고 이동·오디오 전환을 처리한다. */
export default function BakeryScene({
  onBackgroundMusicChange,
  guideCompleted,
  playerRef,
  onPromptVisibilityChange,
}: SceneMusicProps & { guideCompleted: boolean }) {
  const {
    setCameraTarget,
    setDisableMovement,
    activateSceneCamera,
    animateCamera,
    restoreMainCamera,
    setInitialCameraPose,
  } = useSceneControls();
  const setPromptVisible = useScenePrompt("bakery", onPromptVisibilityChange);
  const { onPriorityModelReady } = useContext(IntroWarmupContext);
  const group = useRef<THREE.Group>(null);
  const { scene } = useThree();
  const clock = new THREE.Clock();

  const bakeryRef = useRef<THREE.Group>(null);
  const bakeryMixer = useRef<THREE.AnimationMixer>(null);
  const bakeryActions = useRef<AnimatedSceneModel["actions"]>(null);

  const bakeryGamzaRef = useRef<THREE.Group>(null);
  const bakeryGamzaMixer = useRef<THREE.AnimationMixer>(null);
  const bakeryGamzaActions = useRef<AnimatedSceneModel["actions"]>(null);

  const bamGogumaRef = useRef<THREE.Group>(null);
  const bamGogumaMixer = useRef<THREE.AnimationMixer>(null);
  const bamGogumaActions = useRef<AnimatedSceneModel["actions"]>(null);

  const introModelRefs = useMemo(() => [bakeryGamzaRef, bakeryRef, bamGogumaRef], []);

  const bakerySpotRef = useRef<THREE.Mesh>(null);

  const triggered = useRef(false);
  const preparationFinished = useRef(false);
  const [hasBakeryStarted, setHasBakeryStarted] = useState(false);
  const [showCloudEffect, setShowCloudEffect] = useState(false);

  /** 숨긴 모델의 GPU 준비가 끝나면 다음 프레임에서 장면 진입을 허용한다. */
  const handleModelsPrepared = useCallback(() => {
    preparationFinished.current = true;
  }, []);

  const BakerySpotMeshPosition = new Vector3(31, 0.005, -38);
  const bakeryTexture = useSpotTexture(BAKERY_TRIGGER_URL);
  const bakeryZzal = useRef<THREE.Mesh>(null);
  const bakeryZzal2 = useRef<THREE.Mesh>(null);
  const bakeryZzal3 = useRef<THREE.Mesh>(null);

  useEffect(() => {
    const loader = new THREE.TextureLoader();
    loader.load(BAKERY_ZZAL_URL, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.needsUpdate = true;

      const material = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        alphaTest: 0.5,
        // depthWrite: false,
      });

      const geometry = new THREE.PlaneGeometry(1.3, 1.2);
      const mesh = new THREE.Mesh(geometry, material);
      const mesh2 = new THREE.Mesh(geometry, material);

      mesh.position.set(21, 0.05, -47);
      mesh2.position.set(43, 0.05, -32.5);

      mesh.rotation.x = THREE.MathUtils.degToRad(-90);
      mesh.rotation.z = THREE.MathUtils.degToRad(30);

      mesh2.rotation.x = THREE.MathUtils.degToRad(-90);
      mesh2.rotation.z = THREE.MathUtils.degToRad(-30);

      mesh.scale.set(5, 8, 5);
      mesh2.scale.set(4, 8, 5);

      mesh.visible = true;
      mesh2.visible = true;

      mesh.receiveShadow = true;
      mesh.castShadow = true;
      mesh2.receiveShadow = true;
      mesh2.castShadow = true;

      scene.add(mesh);
      scene.add(mesh2);

      bakeryZzal.current = mesh;
      bakeryZzal2.current = mesh2;
    });
  }, [scene]);

  useEffect(() => {
    const loader = new THREE.TextureLoader();
    loader.load(BAKERY_ZZAL_SECOND_URL, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.needsUpdate = true;

      const material = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        alphaTest: 0.5,
        // depthWrite: false,
      });

      const geometry = new THREE.PlaneGeometry(1.3, 1.2);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(43, 0.05, -13.5);
      mesh.rotation.x = THREE.MathUtils.degToRad(-90);
      mesh.rotation.z = THREE.MathUtils.degToRad(-30);
      mesh.scale.set(8, 10, 5);
      mesh.visible = true;
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      scene.add(mesh);
      bakeryZzal3.current = mesh;
    });
  }, [scene]);

  const bakeryAudioRef = useRef<SceneAudioHandle>(null);
  const bakerySorryAudioRef = useRef<SceneAudioHandle>(null);
  const gogumiAudioRef = useRef<SceneAudioHandle>(null);

  /** 장면을 마치고 플레이어와 배경음악을 복귀시킨다. */
  const restorePlayerAfterBakery = () => {
    const player = playerRef.current;
    if (player) {
      player.visible = true;
      player.position.set(23, 0.3, -28);
      player.scale.set(0.3, 0.3, 0.3);
    }

    appearPlayer(playerRef, 1.2);

    setDisableMovement(false);

    onBackgroundMusicChange({ type: "play-main" });
    bakeryAudioRef.current?.stop();

    setCameraTarget(new Vector3(20, 0, -23.5));
  };

  /** 빵집 모델이 준비되면 전환 위치에 잠시 구름을 띄운다. */
  const triggerCloudEffect = () => {
    if (!bakeryGamzaRef.current) return;
    setShowCloudEffect(true);
    setTimeout(() => setShowCloudEffect(false), 1500);
  };

  // ✅ 플레이어 도달 → 초기 애니메이션 재생
  useFrame(() => {
    const delta = clock.getDelta();
    bakeryMixer.current?.update(delta);
    bakeryGamzaMixer.current?.update(delta);
    bamGogumaMixer.current?.update(delta);

    if (guideCompleted && !triggered.current && playerRef.current) {
      const dist = playerRef.current.position
        .clone()
        .setY(0)
        .distanceTo(BakerySpotMeshPosition);

      if (dist < 3.5) {
        const bakery = bakeryRef.current;
        const bakeryGamza = bakeryGamzaRef.current;
        const bamGoguma = bamGogumaRef.current;
        const bakeryAnim = bakeryActions.current?.Scene;
        const bakeryGamzaAnim = bakeryGamzaActions.current?.Scene;
        const bamGogumaAnim = bamGogumaActions.current?.Scene;

        if (
          !preparationFinished.current || !bakery || !bakeryGamza || !bamGoguma ||
          !bakeryAnim || !bakeryGamzaAnim || !bamGogumaAnim
        ) {
          setPromptVisible(true);
          return;
        }

        setPromptVisible(false);

        triggered.current = true;
        setDisableMovement(true);

        onBackgroundMusicChange({ type: "pause-main" });

        bakeryAudioRef.current?.play();

        disappearPlayer(playerRef, () => {
          // 연출 카메라 전까지는 이동 카메라에 빵집 모델을 그리지 않는다.
          activateSceneCamera();
          setHasBakeryStarted(true);

          setInitialCameraPose({
            position: [30, 8, -30],
            lookAt: [30, 2, -37],
            zoom: 40,
            near: -100,
            far: 50,
          });

          animateCamera({
            position: { x: 30, y: 6, z: -30 },
            lookAt: [30, 2, -37],
            zoom: 45,
            duration: 3,
            near: -100,
            far: 50,
          });
        });

        // triggerCloudEffect()

        // 모델 등장
        gsap.to(bakery.scale, {
          x: 1.7,
          y: 1.7,
          z: 1.7,
          duration: 0.5,
          ease: "expo.inOut",
        });

        gsap.to(bakeryGamza.scale, {
          x: 1.7,
          y: 1.7,
          z: 1.7,
          duration: 0.5,
          ease: "expo.inOut",
        });
        gsap.to(bamGoguma.scale, {
          x: 1.7,
          y: 1.7,
          z: 1.7,
          duration: 0.5,
          ease: "expo.inOut",
        });

        gogumiAudioRef.current?.play();
        setTimeout(() => {
          bakerySorryAudioRef.current?.play();
        }, 26000);

        bakeryAnim.reset().play();
        bakeryAnim.timeScale = 0.7;

        bakeryGamzaAnim.reset().play();
        bakeryGamzaAnim.timeScale = 0.7;

        bamGogumaAnim.reset().play();
        bamGogumaAnim.timeScale = 0.7;

        setTimeout(() => {
          animateCamera({
            position: { x: 30, y: 6, z: -33 },
            lookAt: [30, 2, -37],
            zoom: 40,
            duration: 3,
            near: -100,
            far: 50,
          });
        }, 10000);

        setTimeout(() => {
          animateCamera({
            position: { x: 30, y: 3.2, z: -35 },
            lookAt: [30, 2, -37],
            zoom: 50,
            duration: 2,
            near: -100,
            far: 50,
          });
        }, 15000);

        setTimeout(() => {
          triggerCloudEffect();
          gsap.to(bakeryGamza.scale, {
            x: 0,
            y: 0,
            z: 0,
            duration: 0.5,
            ease: "power3.inOut",
          });
        }, 30000);

        setTimeout(() => {
          restoreMainCamera();
          restorePlayerAfterBakery();
        }, 35000);
      } else {
        setPromptVisible(dist < 15);
      }
    }
  });

  return (
    <group ref={group}>
      <IntroGpuWarmup
        sceneId="bakery"
        modelRefs={introModelRefs}
        onPreparedForReveal={handleModelsPrepared}
        priorityChildren={
          <>
            <Suspense fallback={null}>
              <BakeryGamza
                ref={bakeryGamzaRef}
                position={[30, 0, -38]}
                rotation={[0, THREE.MathUtils.degToRad(45), 0]}
                scale={[0, 0, 0]}
                visible={hasBakeryStarted}
                onLoaded={({ actions, mixer }) => {
                  bakeryGamzaActions.current = actions;
                  bakeryGamzaMixer.current = mixer;
                  onPriorityModelReady("bakeryGamza");
                }}
              />
            </Suspense>
            <Suspense fallback={null}>
              <Bakery
                ref={bakeryRef}
                position={[30, 0, -38]}
                rotation={[0, THREE.MathUtils.degToRad(45), 0]}
                scale={[0, 0, 0]}
                visible={hasBakeryStarted}
                onLoaded={({ actions, mixer }: AnimatedSceneModel) => {
                  bakeryActions.current = actions;
                  bakeryMixer.current = mixer;
                }}
              />
            </Suspense>
          </>
        }
      >
        <Suspense fallback={null}>
          <BamGoguma
            ref={bamGogumaRef}
            position={[30.3, 0, -35.5]}
            rotation={[0, THREE.MathUtils.degToRad(30), 0]}
            scale={[0, 0, 0]}
            visible={hasBakeryStarted}
            onLoaded={({ actions, mixer }) => {
              bamGogumaActions.current = actions;
              bamGogumaMixer.current = mixer;
            }}
          />
        </Suspense>
      </IntroGpuWarmup>

      <ManualAudioPlayer
        ref={bakeryAudioRef}
        url={BAKERY_AUDIO_URL}
        volume={3}
        loop={false}
        position={[30, 2, -38]}
      />
      <ManualAudioPlayer
        ref={bakerySorryAudioRef}
        url={BAKERY_SORRY_AUDIO_URL}
        volume={3}
        loop={false}
        position={[30, 2, -38]}
      />
      <ManualAudioPlayer
        ref={gogumiAudioRef}
        url={GOGUMI_AUDIO_URL}
        volume={3}
        loop={false}
        position={[30, 2, -38]}
      />

      {showCloudEffect && (
        <CloudEffect position={[34, 4, -37]} />
      )}
      <mesh
        name="bakerySpot"
        ref={bakerySpotRef}
        position={BakerySpotMeshPosition}
        rotation={[-Math.PI / 2, 0, Math.PI]}
        receiveShadow
      >
        <planeGeometry args={[7, 7]} />
        <meshStandardMaterial
          map={bakeryTexture}
          transparent={true}
          alphaTest={0.5}
          depthWrite={true}
          premultipliedAlpha={true}
        />
      </mesh>
    </group>
  );
}
