import { Suspense, useRef, useState, useEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import CloudEffect from "../components/CloudEffect";
import SceneModelBoundary from "../components/SceneModelBoundary";
import { Vector3 } from "three";
import * as THREE from "three";
import { gsap } from "gsap";

import { AlbaBoard } from "../components/AlbaBoard";
import { AlbaGamza } from "../components/AlbaGamza";
import { Posters } from "../components/AlbaPosters";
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
import type { AlbaPosterName } from "../albaPosters";

const ALBA_TRIGGER_URL = getAssetUrl("/assets/images/albaTrigger.webp");
const TULIP_URL = getAssetUrl("/assets/images/tulip.webp");
const TREE_URL = getAssetUrl("/assets/images/tree.webp");
const FILE_IMAGE_URL = getAssetUrl("/assets/images/file.webp");
const ALBA_AHA_AUDIO_URL = getAssetUrl("/assets/audio/albaScene_aha.mp3");
const ALBA_HMM_AUDIO_URL = getAssetUrl("/assets/audio/albaScene_hmm.mp3");
const BBONG_AUDIO_URL = getAssetUrl("/assets/audio/bbong.mp3");
const ALBA_SPOT_POSITION = new Vector3(-25.5, 0.005, -10);
const ALBA_LOAD_DISTANCE = 50;
const ALBA_PROMPT_DISTANCE = 15;
const ALBA_TRIGGER_DISTANCE = 2;

type AlbaSceneProps = SceneMusicProps & {
  postersActive: boolean;
  selectedPoster: AlbaPosterName | null;
  onSelectPoster: (name: AlbaPosterName) => void;
  onPostersActiveChange: (active: boolean) => void;
};

type PosterTimers = Partial<
  Record<"showHint" | "endAnimation" | "restorePlayer", ReturnType<typeof setTimeout>>
>;

/** 알바 표식에 접근하면 모델을 준비하고 포스터 선택 흐름을 제어한다. */
export default function AlbaScene({
  onBackgroundMusicChange,
  playerRef,
  onPromptVisibilityChange,
  postersActive,
  selectedPoster,
  onSelectPoster,
  onPostersActiveChange,
}: AlbaSceneProps) {
  const {
    setCameraTarget,
    setDisableMovement,
    activateSceneCamera,
    animateCamera,
    restoreMainCamera,
    setInitialCameraPose,
  } = useSceneControls();
  const setPromptVisible = useScenePrompt("alba", onPromptVisibilityChange);
  const group = useRef<THREE.Group>(null);
  const albaGamzaRef = useRef<THREE.Group>(null);
  const albaSpotRef = useRef<THREE.Mesh>(null);

  const boardRef = useRef<THREE.Group>(null);
  const postersRef = useRef<THREE.Group>(null);
  const triggered = useRef(false);
  const [shouldLoadModels, setShouldLoadModels] = useState(false);
  const posterTimers = useRef<PosterTimers>({
    showHint: undefined,
    endAnimation: undefined,
    restorePlayer: undefined,
  });
  const [cloudPosition, setCloudPosition] = useState<THREE.Vector3Tuple | null>(null);

  const { scene, camera } = useThree();

  const ahaAudioRef = useRef<SceneAudioHandle>(null);
  const hmmAudioRef = useRef<SceneAudioHandle>(null);
  const bbongAudioRef = useRef<SceneAudioHandle>(null);

  const gamzaActions = useRef<AnimatedSceneModel["actions"]>(null);
  const gamzaMixer = useRef<THREE.AnimationMixer>(null);

  const albaTexture = useSpotTexture(ALBA_TRIGGER_URL);

  useEffect(() => {
    const loader = new THREE.TextureLoader();
    loader.load(TULIP_URL, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.needsUpdate = true;

      const material = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        alphaTest: 0.5,
      });

      const geometry = new THREE.PlaneGeometry(2, 2);
      const mesh = new THREE.Mesh(geometry, material);
      const mesh3 = new THREE.Mesh(geometry, material);

      mesh.position.set(-35, 0.05, -17);
      mesh3.position.set(-28.5, 0.05, -35);

      mesh.rotation.x = THREE.MathUtils.degToRad(-90);
      mesh.rotation.z = THREE.MathUtils.degToRad(0);
      mesh.scale.set(3, 3, 3);
      mesh.visible = true;
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      scene.add(mesh);

      mesh3.rotation.x = THREE.MathUtils.degToRad(-90);
      mesh3.rotation.z = THREE.MathUtils.degToRad(0);
      mesh3.scale.set(4, 4, 4);
      mesh3.visible = true;
      mesh3.receiveShadow = true;
      mesh3.castShadow = true;
      scene.add(mesh3);
    });
  }, [scene]);

  useEffect(() => {
    const loader = new THREE.TextureLoader();
    loader.load(TREE_URL, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.needsUpdate = true;

      const material = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        alphaTest: 0.5,
        // depthWrite: false,
      });

      const geometry = new THREE.PlaneGeometry(2, 2);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(-15, 0.05, -18);
      mesh.rotation.x = THREE.MathUtils.degToRad(-90);
      mesh.rotation.z = THREE.MathUtils.degToRad(0);
      mesh.scale.set(3, 3, 1);
      mesh.visible = true;
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      scene.add(mesh);
    });
  }, [scene]);

  useEffect(() => {
    const loader = new THREE.TextureLoader();
    loader.load(FILE_IMAGE_URL, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.needsUpdate = true;

      const material = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        alphaTest: 0.5,
        // depthWrite: false,
      });

      const geometry = new THREE.PlaneGeometry(2, 2);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(-56.5, 0.05, -23);
      mesh.rotation.x = THREE.MathUtils.degToRad(-90);
      mesh.rotation.z = THREE.MathUtils.degToRad(0);
      mesh.scale.set(5, 5, 1);
      mesh.visible = true;
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      scene.add(mesh);
    });
  }, [scene]);

  /** 알바 상호작용을 마치고 플레이어 이동과 배경음을 복구한다. */
  const restorePlayerAfterAlba = () => {
    const player = playerRef.current;
    if (player) {
      player.visible = true;
      player.position.set(-29, 0.3, -6);
      player.scale.set(0.3, 0.3, 0.3);
    }

    onBackgroundMusicChange({ type: "set-main-volume", volume: 0.2 });

    gsap.to(camera, {
      duration: 1,
      zoom: 40,
      ease: "power2.out",
      onUpdate: () => camera.updateProjectionMatrix(),
    });

    appearPlayer(playerRef, 1.2);
    setCameraTarget(new Vector3(-33, 0, 1));
    setDisableMovement(false);
  };

  useEffect(() => {
    const timers = posterTimers.current;
    return () => {
      clearTimeout(timers.showHint);
      clearTimeout(timers.endAnimation);
      clearTimeout(timers.restorePlayer);
      onPostersActiveChange(false);
    };
  }, [onPostersActiveChange]);

  useEffect(() => {
    const actions = gamzaActions.current;
    if (!postersActive || !actions) return;

    const { Idle: idle, Aha: aha, Confuse: confuse } = actions;
    const ahaAudio = ahaAudioRef.current;
    const hmmAudio = hmmAudioRef.current;
    let returnToIdleTimer: ReturnType<typeof setTimeout> | undefined;

    if (confuse) {
      confuse.timeScale = 0.63;
      confuse.setLoop(THREE.LoopRepeat, Infinity);
      confuse.clampWhenFinished = false;
    }

    if (aha) {
      aha.timeScale = 0.63;
      aha.setLoop(THREE.LoopOnce, 1);
      aha.clampWhenFinished = true;
    }

    if (idle) {
      idle.timeScale = 0.63;
      idle.setLoop(THREE.LoopRepeat, Infinity);
      idle.clampWhenFinished = false;
    }

    if (selectedPoster === "BakeryMemo") {
      aha?.reset().play();
      ahaAudio?.play();
      returnToIdleTimer = setTimeout(() => {
        aha?.stop();
        idle?.reset().play();
      }, 1000);
    } else if (selectedPoster) {
      confuse?.reset().play();
      hmmAudio?.play();
    } else {
      idle?.reset().play();
    }

    return () => {
      clearTimeout(returnToIdleTimer);
      idle?.stop();
      aha?.stop();
      confuse?.stop();
      ahaAudio?.stop();
      hmmAudio?.stop();
    };
  }, [postersActive, selectedPoster]);

  useFrame(() => {
    const player = playerRef.current;
    if (!player || triggered.current) return;

    const distance = Math.hypot(
      player.position.x - ALBA_SPOT_POSITION.x,
      player.position.z - ALBA_SPOT_POSITION.z,
    );

    if (!shouldLoadModels && distance < ALBA_LOAD_DISTANCE) {
      setShouldLoadModels(true);
    }

    if (distance >= ALBA_TRIGGER_DISTANCE) {
      setPromptVisible(distance < ALBA_PROMPT_DISTANCE);
      return;
    }

    const gamza = albaGamzaRef.current;
    if (!boardRef.current || !postersRef.current || !gamza || !gamzaActions.current) {
      setPromptVisible(true);
      return;
    }

    triggered.current = true;
    setPromptVisible(false);
    bbongAudioRef.current?.play();
    const timers = posterTimers.current;
    timers.showHint = setTimeout(() => onPostersActiveChange(true), 500);
    setDisableMovement(true);
    onBackgroundMusicChange({ type: "set-main-volume", volume: 0.03 });
    disappearPlayer(playerRef);

    const spot = albaSpotRef.current;
    if (spot) {
      scene.remove(spot);
      spot.visible = false;
    }

    setInitialCameraPose({
      position: [-25, 7, -9],
      lookAt: [-25, 5, -9],
      zoom: 40,
    });
    activateSceneCamera();
    animateCamera({
      position: { x: -25, y: 10, z: 5 },
      lookAt: [-25, 4, -10],
      zoom: 45,
      duration: 1.5,
    });

    const { x, y, z } = gamza.position;
    setCloudPosition([x, y + 4, z]);
    setTimeout(() => setCloudPosition(null), 1500);
    gsap.to(gamza.scale, {
      x: 1.7,
      y: 1.7,
      z: 1.7,
      duration: 0.3,
      ease: "bounce.out",
    });

    timers.endAnimation = setTimeout(() => {
      gsap.to(gamza.scale, {
        x: 0,
        y: 0,
        z: 0,
        duration: 0.5,
        ease: "bounce.inOut",
      });
      timers.restorePlayer = setTimeout(() => {
        onPostersActiveChange(false);
        restoreMainCamera();
        restorePlayerAfterAlba();
      }, 1000);
    }, 25000);
  });
  useFrame((_, delta) => {
    gamzaMixer.current?.update(delta);
  });

  return (
    <>
      <group ref={group}>
        {shouldLoadModels && (
          <SceneModelBoundary>
            <Suspense fallback={null}>
              <AlbaBoard
                ref={boardRef}
                position={[-25, 0, -7.7]}
                scale={[3, 3, 3]}
                onClick={() => {}}
              />
            </Suspense>
            <Suspense fallback={null}>
              <AlbaGamza
                ref={albaGamzaRef}
                position={[-25, 0, -10]}
                scale={[0, 0, 0]}
                onLoaded={({ mixer, actions }) => {
                  gamzaMixer.current = mixer;
                  gamzaActions.current = actions;
                }}
              />
            </Suspense>
            <Suspense fallback={null}>
              <Posters
                ref={postersRef}
                onSelectPoster={postersActive ? onSelectPoster : undefined}
              />
            </Suspense>
          </SceneModelBoundary>
        )}
        <ManualAudioPlayer
          ref={ahaAudioRef}
          url={ALBA_AHA_AUDIO_URL}
          volume={3}
          loop={false}
          position={[-25, 2, -10]}
        />
        <ManualAudioPlayer
          ref={hmmAudioRef}
          url={ALBA_HMM_AUDIO_URL}
          volume={3}
          loop={false}
          position={[-25, 2, -10]}
        />
        <ManualAudioPlayer
          ref={bbongAudioRef}
          url={BBONG_AUDIO_URL}
          volume={3}
          loop={false}
          position={[87, 2, -16]}
        />

        {cloudPosition && <CloudEffect position={cloudPosition} />}

        <mesh
          name="albaSpot"
          ref={albaSpotRef}
          position={ALBA_SPOT_POSITION}
          rotation={[-Math.PI / 2, 0, Math.PI]}
          receiveShadow
        >
          <planeGeometry args={[4, 4]} />
          <meshStandardMaterial
            map={albaTexture}
            transparent={true}
            alphaTest={0.5}
            depthWrite={true}
            premultipliedAlpha={true}
          />
        </mesh>
      </group>
    </>
  );
}
