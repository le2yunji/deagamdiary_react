import { Suspense, useRef, useState, useEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import CloudEffect from "../components/CloudEffect";
import SceneModelBoundary from "../components/SceneModelBoundary";
import { Vector3 } from "three";
import * as THREE from "three";
import { gsap } from "gsap";
import { ChatGPT } from "../components/ChatGPT";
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

const GPT_TRIGGER_URL = getAssetUrl("/assets/images/gptTrigger.webp");
const GPT_ZZAL_URL = getAssetUrl("/assets/images/gpt_zzal.webp");
const GPT_LOGO_URL = getAssetUrl("/assets/images/gpt_logo.webp");
const GPT_AUDIO_URL = getAssetUrl("/assets/audio/gptScene.mp3");
const BBONG_AUDIO_URL = getAssetUrl("/assets/audio/bbong.mp3");
const GPT_SPOT_POSITION = new Vector3(91, 0.005, -17.5);
const GPT_LOAD_DISTANCE = 50;
const GPT_PROMPT_DISTANCE = 25;
const GPT_TRIGGER_DISTANCE = 3;

/** 표식에 접근하면 GPT 모델을 불러오고, 준비되면 상담 연출을 시작한다. */
export default function ChatGPTScene({
  onBackgroundMusicChange,
  playerRef,
  onPromptVisibilityChange,
}: SceneMusicProps) {
  const {
    setCameraTarget,
    setDisableMovement,
    activateSceneCamera,
    animateCamera,
    restoreMainCamera,
    setInitialCameraPose,
  } = useSceneControls();
  const setPromptVisible = useScenePrompt("gpt", onPromptVisibilityChange);
  const group = useRef<THREE.Group>(null);
  const gamzaRef = useRef<THREE.Group>(null);

  const chatGptRef = useRef<THREE.Group>(null);
  const chatGptActions = useRef<AnimatedSceneModel["actions"]>(null);
  const chatGptMixer = useRef<THREE.AnimationMixer>(null);

  const triggered = useRef(false);
  const [shouldLoadModel, setShouldLoadModel] = useState(false);
  const [cloudPosition, setCloudPosition] = useState<THREE.Vector3Tuple | null>(null);

  const { scene } = useThree();
  const chatGptSpotRef = useRef<THREE.Mesh>(null);
  const gptAudioRef = useRef<SceneAudioHandle>(null);

  const bbongAudioRef = useRef<SceneAudioHandle>(null);

  const gptTexture = useSpotTexture(GPT_TRIGGER_URL);

  const gptZzal = useRef<THREE.Mesh>(null);

  useEffect(() => {
    const loader = new THREE.TextureLoader();
    loader.load(GPT_ZZAL_URL, (texture) => {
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
      mesh.position.set(105, 0.05, -6.5);
      mesh.rotation.x = THREE.MathUtils.degToRad(-90);
      mesh.rotation.z = THREE.MathUtils.degToRad(0);
      mesh.scale.set(5, 7, 1);
      mesh.visible = true;
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      scene.add(mesh);
      gptZzal.current = mesh;
    });
  }, [scene]);

  const gpLogo = useRef<THREE.Mesh>(null);

  useEffect(() => {
    const loader = new THREE.TextureLoader();
    loader.load(GPT_LOGO_URL, (texture) => {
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
      mesh.position.set(74, 0.05, -22);
      mesh.rotation.x = THREE.MathUtils.degToRad(-90);
      mesh.rotation.z = THREE.MathUtils.degToRad(0);
      mesh.scale.set(7, 7, 1);
      mesh.visible = true;
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      scene.add(mesh);
      gpLogo.current = mesh;
    });
  }, [scene]);

  /** 효과가 시작되는 순간의 위치를 저장해 렌더링에서 모델 참조를 읽지 않도록 한다. */
  const triggerCloudEffect = () => {
    const position = gamzaRef.current?.position;
    if (!position) return;
    const { y } = position;
    setCloudPosition([92, y + 2, -9.5]);
    setTimeout(() => setCloudPosition(null), 1500);
  };

  /** 상담 연출이 끝난 뒤 플레이어와 메인 카메라, 배경음악을 복귀시킨다. */
  const restorePlayerAfterChatGPT = () => {
    const gamzaInChat = chatGptRef.current?.getObjectByName("Gamza");
    triggerCloudEffect();

    if (gamzaInChat) {
      gsap.to(gamzaInChat.scale, {
        x: 0,
        y: 0,
        z: 0,
        duration: 0.5,
        ease: "expo.inOut",
      });
    }

    setTimeout(() => {
      const player = playerRef.current;
      if (player) {
        player.visible = true;
        player.position.set(90.8, 0.3, -6.8);

        const bbyong = player.animations?.Bbyong;
        if (bbyong) {
          bbyong.reset().setLoop(THREE.LoopOnce, 1);
          bbyong.clampWhenFinished = true;
          bbyong.play();
        }

        player.scale.set(0.3, 0.3, 0.3);
        appearPlayer(playerRef, 1.2);
      }
      restoreMainCamera();
    }, 1000);

    setDisableMovement(false);
    gptAudioRef.current?.stop();
    onBackgroundMusicChange({ type: "play-main" });
    setCameraTarget(new Vector3(87.5, 0, 3));
  };

  useFrame(() => {
    const player = playerRef.current;
    if (!player || triggered.current) return;

    const distance = Math.hypot(
      player.position.x - GPT_SPOT_POSITION.x,
      player.position.z - GPT_SPOT_POSITION.z,
    );

    if (!shouldLoadModel && distance < GPT_LOAD_DISTANCE) {
      setShouldLoadModel(true);
    }

    if (distance >= GPT_TRIGGER_DISTANCE) {
      setPromptVisible(distance < GPT_PROMPT_DISTANCE);
      return;
    }

    const model = chatGptRef.current;
    const gamza = gamzaRef.current;
    const animation = chatGptActions.current?.Scene;
    if (!model || !gamza || !animation) {
      setPromptVisible(true);
      return;
    }

    triggered.current = true;
    setPromptVisible(false);
    bbongAudioRef.current?.play();
    disappearPlayer(playerRef);
    setDisableMovement(true);
    onBackgroundMusicChange({ type: "pause-main" });

    setTimeout(() => gptAudioRef.current?.play(), 1000);

    const spot = chatGptSpotRef.current;
    if (spot) {
      scene.remove(spot);
      spot.visible = false;
    }

    activateSceneCamera();
    setInitialCameraPose({
      position: [93, 12, 10],
      lookAt: [89, 2, -14],
      zoom: 40,
    });
    animateCamera({
      position: { x: 93, y: 12, z: 12 },
      lookAt: [89, 2, -14],
      zoom: 50,
      duration: 1.5,
    });

    gsap.to(model.scale, {
      x: 2,
      y: 2,
      z: 2,
      duration: 1,
      ease: "expo.inOut",
    });

    setTimeout(() => {
      animation.timeScale = 0.63;
      animation.reset().play();
    }, 1000);

    setTimeout(() => {
      gsap.to(gamza.scale, {
        x: 0,
        y: 0,
        z: 0,
        duration: 0.5,
        ease: "expo.inOut",
      });
      restorePlayerAfterChatGPT();
    }, 23000);
  });

  useFrame((_, delta) => {
    chatGptMixer.current?.update(delta);
  });

  return (
    <group ref={group}>
      {shouldLoadModel && (
        <SceneModelBoundary>
          <Suspense fallback={null}>
            <ChatGPT
              ref={chatGptRef}
              gamzaRef={gamzaRef}
              position={[87, 0, -16]}
              rotation={[0, THREE.MathUtils.degToRad(60), 0]}
              scale={[0, 0, 0]}
              onLoaded={({ mixer, actions }) => {
                chatGptMixer.current = mixer;
                chatGptActions.current = actions;
              }}
            />
          </Suspense>
        </SceneModelBoundary>
      )}
      <ManualAudioPlayer
        ref={gptAudioRef}
        url={GPT_AUDIO_URL}
        volume={3}
        loop={false}
        position={[87, 2, -16]}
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
        name="chatGptSpot"
        ref={chatGptSpotRef}
        position={GPT_SPOT_POSITION}
        rotation={[-Math.PI / 2, 0, Math.PI]}
        receiveShadow
      >
        <planeGeometry args={[6, 6]} />
        <meshStandardMaterial
          map={gptTexture}
          transparent={true}
          alphaTest={0.5}
          depthWrite={true}
          premultipliedAlpha={true}
        />
      </mesh>
    </group>
  );
}
