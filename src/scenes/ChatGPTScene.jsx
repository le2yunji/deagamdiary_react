import { useRef, useState, useEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import CloudEffect from "../components/CloudEffect";
import { Vector3 } from "three";
import * as THREE from "three";
import { gsap } from "gsap";
import { ChatGPT } from "../components/ChatGPT";
import { useSpotTexture } from "../hooks/useSceneTexture";
import { useScenePrompt } from "../hooks/useScenePrompt";
import ManualAudioPlayer from "../utils/ManualAudioPlayer";
import { getAssetUrl } from "../utils/assetUrl";

import { disappearPlayer, appearPlayer } from "../utils/Common";

const GPT_TRIGGER_URL = getAssetUrl("/assets/images/gptTrigger.png");
const GPT_ZZAL_URL = getAssetUrl("/assets/images/gpt_zzal.png");
const GPT_LOGO_URL = getAssetUrl("/assets/images/gpt_logo.webp");
const GPT_AUDIO_URL = getAssetUrl("/assets/audio/gptScene.mp3");
const BBONG_AUDIO_URL = getAssetUrl("/assets/audio/bbong.mp3");

/** GPT 상담 장면의 모델·카메라·이미지·오디오 진행을 제어한다. */
export default function ChatGPTScene({
  onBackgroundMusicChange,
  playerRef,
  setCameraTarget,
  setDisableMovement,
  setCameraActive,
  setUseSceneCamera,
  activateSceneCamera,
  animateCamera,
  restoreMainCamera,
  setInitialCameraPose,
  onPromptVisibilityChange,
}) {
  const setPromptVisible = useScenePrompt("gpt", onPromptVisibilityChange);
  const group = useRef();
  const gamzaRef = useRef();

  const chatGptRef = useRef();
  const chatGptActions = useRef();
  const chatGptMixer = useRef();

  const [triggered, setTriggered] = useState(false);
  const [cloudPosition, setCloudPosition] = useState(null);

  const { scene } = useThree();
  const chatGptSpotRef = useRef();
  const gptAudioRef = useRef();

  const bbongAudioRef = useRef();

  const ChatGPTSpotMeshPosition = new Vector3(91, 0.005, -17.5); //(92.5, 0.005, -12.5);
  const gptTexture = useSpotTexture(GPT_TRIGGER_URL);

  const gptZzal = useRef();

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

  const gpLogo = useRef();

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

  useEffect(() => {
    if (chatGptRef.current) {
      chatGptRef.current.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
        }
      });
    }
  }, []);

  /** 효과가 시작되는 순간의 위치를 저장해 렌더링에서 모델 참조를 읽지 않도록 한다. */
  const triggerCloudEffect = () => {
    const position = gamzaRef.current?.position;
    if (!position) return;
    const { y } = position;
    setCloudPosition([92, y + 2, -9.5]);
    setTimeout(() => setCloudPosition(null), 1500);
  };

  /** 장면을 마치고 플레이어와 배경음악을 복귀시킨다. */
  const restorePlayerAfterChatGPT = () => {
    if (chatGptFinished) {
      // ✅ 감자만 scale 줄이기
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
        playerRef.current.visible = true;
        playerRef.current.position.set(90.8, 0.3, -6.8);

        const bbyong = playerRef.current?.animations?.["Bbyong"];
        if (bbyong) {
          bbyong.reset().setLoop(THREE.LoopOnce, 1);
          bbyong.clampWhenFinished = true;
          bbyong.play();
        }

        playerRef.current.scale.set(0.3, 0.3, 0.3);
        appearPlayer(playerRef, 1.2);
        restoreMainCamera(setCameraActive, setUseSceneCamera);
      }, 1000);

      setDisableMovement(false);

      gptAudioRef.current?.stop();
      onBackgroundMusicChange({ type: "play-main" });

      setCameraTarget(new Vector3(87.5, 0, 3));
    }
  };

  let chatGptFinished = false;

  useFrame(() => {
    if (!triggered && playerRef.current) {
      const dist = new Vector3(
        playerRef.current.position.x,
        0,
        playerRef.current.position.z,
      ).distanceTo(
        new Vector3(ChatGPTSpotMeshPosition.x, 0, ChatGPTSpotMeshPosition.z),
      );

      setPromptVisible(dist >= 3 && dist < 25);

      if (dist < 3) {
        bbongAudioRef.current?.play();

        setTriggered(true);
        disappearPlayer(playerRef);
        setDisableMovement(true);
        onBackgroundMusicChange({ type: "pause-main" });

        setTimeout(() => {
          gptAudioRef.current?.play();
        }, 1000);

        scene.remove(scene.getObjectByName("chatGptSpot"));
        scene.remove(chatGptSpotRef.current);
        if (chatGptSpotRef.current) chatGptSpotRef.current.visible = false;

        // 💡 카메라 전환 (씬 전용 카메라 활성화)
        activateSceneCamera(setCameraActive, setUseSceneCamera);

        setInitialCameraPose({
          position: [93, 12, 10],
          lookAt: [89, 2, -14],
          zoom: 40,
        });

        // 💡 카메라 이동 + 시선 애니메이션
        animateCamera({
          position: { x: 93, y: 12, z: 12 },
          lookAt: [89, 2, -14],
          zoom: 50,
          duration: 1.5,
        });

        if (chatGptRef.current) {
          gsap.to(chatGptRef.current.scale, {
            x: 2,
            y: 2,
            z: 2,
            duration: 1,
            ease: "expo.inOut",
          });
        }

        setTimeout(() => {
          const chatGPTAnim = chatGptActions.current?.["Scene"];
          chatGPTAnim.timeScale = 0.63;
          chatGPTAnim?.reset().play();
        }, 1000);

        setTimeout(() => {
          chatGptFinished = true;

          if (gamzaRef.current) {
            gsap.to(gamzaRef.current.scale, {
              x: 0,
              y: 0,
              z: 0,
              duration: 0.5,
              ease: "expo.inOut",
            });
          }

          restorePlayerAfterChatGPT();
        }, 23000);
      }
    }
  });

  useFrame((_, delta) => {
    chatGptMixer.current?.update(delta);
  });

  return (
    <group ref={group}>
      <ChatGPT
        ref={chatGptRef} // ✅ ref 넘기기
        onGamzaRef={(ref) => {
          gamzaRef.current = ref;
        }}
        position={[87, 0, -16]}
        rotation={[0, THREE.MathUtils.degToRad(60), 0]}
        scale={[0, 0, 0]}
        onLoaded={({ mixer, actions }) => {
          chatGptMixer.current = mixer;
          chatGptActions.current = actions;
        }}
      />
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
        position={ChatGPTSpotMeshPosition}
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
