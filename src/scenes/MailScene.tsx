import { Suspense, useRef, useState, useEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import CloudEffect from "../components/CloudEffect";
import SceneModelBoundary from "../components/SceneModelBoundary";
import { Vector3 } from "three";
import * as THREE from "three";
import { gsap } from "gsap";
import { useSpotTexture } from "../hooks/useSceneTexture";
import { useScenePrompt } from "../hooks/useScenePrompt";
import { Html } from "@react-three/drei";

import { MailBox } from "../components/MailBox";
import { MailGamza } from "../components/MailGamza";
import { File } from "../components/File";
import ManualAudioPlayer from "../utils/ManualAudioPlayer";
import { getAssetUrl } from "../utils/assetUrl";

import { disappearPlayer, appearPlayer } from "../utils/Common";
import {
  useSceneControls,
  type SceneAudioHandle,
  type SceneMusicProps,
} from "../sceneControls";
import type { AnimatedSceneModel } from "../sceneModels";

const MAIL_TRIGGER_URL = getAssetUrl("/assets/images/mailTrigger.webp");
const MAIL_ZZAL_URL = getAssetUrl("/assets/images/mail_zzal.webp");
const FIRECRACKER_URL = getAssetUrl("/assets/images/firecracker.gif");
const MAIL_AUDIO_URL = getAssetUrl("/assets/audio/mail.mp3");
const BBONG_AUDIO_URL = getAssetUrl("/assets/audio/bbong.mp3");
const MAIL_SPOT_POSITION = new Vector3(111, 0.005, 25);
const MAIL_LOAD_DISTANCE = 50;
const MAIL_PROMPT_DISTANCE = 15;
const MAIL_TRIGGER_DISTANCE = 1.5;

/** 우편함 표식에 접근하면 모델을 불러오고 준비된 뒤 제출 연출을 시작한다. */
export default function MailScene({
  onBackgroundMusicChange,
  playerRef, // 감자 모델 참조
  onPromptVisibilityChange,
}: SceneMusicProps) {
  const { setCameraTarget, setDisableMovement } = useSceneControls();
  const setPromptVisible = useScenePrompt("mail", onPromptVisibilityChange);
  const group = useRef<THREE.Group>(null);
  const triggered = useRef(false);
  const [shouldLoadModels, setShouldLoadModels] = useState(false);

  const mailGamzaRef = useRef<THREE.Group>(null);
  const mailBoxRef = useRef<THREE.Group>(null);
  const fileRef = useRef<THREE.Group>(null);

  const mailgamzaMixer = useRef<THREE.AnimationMixer>(null);
  const mailgamzaActions = useRef<AnimatedSceneModel["actions"]>(null);

  const fileMixer = useRef<THREE.AnimationMixer>(null);
  const fileActions = useRef<AnimatedSceneModel["actions"]>(null);

  const { scene, camera } = useThree();
  const mailSpotRef = useRef<THREE.Mesh>(null);

  const [cloudPosition, setCloudPosition] = useState<THREE.Vector3Tuple | null>(null);

  const mailAudioRef = useRef<SceneAudioHandle>(null);
  const bbongAudioRef = useRef<SceneAudioHandle>(null);

  const mailTexture = useSpotTexture(MAIL_TRIGGER_URL);

  const [showGif, setShowGif] = useState(false);

  useEffect(() => {
    const loader = new THREE.TextureLoader();
    loader.load(MAIL_ZZAL_URL, (texture) => {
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
      mesh.position.set(99, 0.05, 44);
      mesh.rotation.x = THREE.MathUtils.degToRad(-90);
      mesh.rotation.z = THREE.MathUtils.degToRad(20);
      mesh.scale.set(8, 10, 5);
      mesh.visible = true;
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      scene.add(mesh);
    });
  }, [scene]);

  /** 효과가 시작되는 순간의 위치를 저장해 렌더링에서 모델 참조를 읽지 않도록 한다. */
  const triggerCloudEffect = () => {
    const position = mailGamzaRef.current?.position;
    if (!position) return;
    const { x, y, z } = position;
    setCloudPosition([x, y + 4, z]);
    setTimeout(() => setCloudPosition(null), 1500);
  };

  /** 우편함 연출을 마치고 플레이어를 복귀시키며 엔딩용 배경음악을 시작한다. */
  const restorePlayerAfterMail = () => {
    gsap.to(camera, {
      duration: 1,
      zoom: 35,
      ease: "power2.out",
      onUpdate: () => camera.updateProjectionMatrix(),
    });

    const player = playerRef.current;
    if (player) {
      player.visible = true;
      player.position.set(107, 0.3, 26);
      player.scale.set(0.3, 0.3, 0.3);
    }

    appearPlayer(playerRef, 1.2); // 부드럽게 다시 나타남
    // 카메라가 다시 감자를 따라가도록 플레이어 타겟 위치 설정
    setCameraTarget(new Vector3(99, 0, 25));
    setDisableMovement(false);
    onBackgroundMusicChange({ type: "play-ending-track" });
  };

  useFrame((_, delta) => {
    fileMixer.current?.update(delta);
    mailgamzaMixer.current?.update(delta);

    const player = playerRef.current;
    if (!player || triggered.current) return;

    const distance = Math.hypot(
      player.position.x - MAIL_SPOT_POSITION.x,
      player.position.z - MAIL_SPOT_POSITION.z,
    );
    if (!shouldLoadModels && distance < MAIL_LOAD_DISTANCE) {
      setShouldLoadModels(true);
    }
    if (distance >= MAIL_TRIGGER_DISTANCE) {
      setPromptVisible(distance < MAIL_PROMPT_DISTANCE);
      return;
    }

    const gamza = mailGamzaRef.current;
    const file = fileRef.current;
    const gamzaAnimation = mailgamzaActions.current?.Bone;
    const fileAnimation = fileActions.current?.Folder;
    if (!mailBoxRef.current || !gamza || !file || !gamzaAnimation || !fileAnimation) {
      setPromptVisible(true);
      return;
    }

    triggered.current = true;
    setPromptVisible(false);
    bbongAudioRef.current?.play();
    setDisableMovement(true);
    triggerCloudEffect();
    disappearPlayer(playerRef);
    const spot = mailSpotRef.current;
    if (spot) {
      scene.remove(spot);
      spot.visible = false;
    }

    gsap.to(camera, {
      duration: 1,
      zoom: 55,
      ease: "power2.out",
      onUpdate: () => camera.updateProjectionMatrix(),
    });
    gsap.to(camera.position, {
      duration: 1,
      y: 3.5,
      ease: "expo.inOut",
      onUpdate: () => {
        const target = player.position.clone();
        target.y += 0.4;
        camera.lookAt(target);
        camera.updateProjectionMatrix();
      },
    });
    gsap.to(gamza.scale, { x: 1.7, y: 1.7, z: 1.7, duration: 1, ease: "back.out" });
    gsap.to(file.scale, { x: 1.7, y: 1.7, z: 1.7, duration: 1, ease: "power3.inOut" });

    setTimeout(() => {
      gamzaAnimation.timeScale = 0.6;
      gamzaAnimation.reset().play();
      fileAnimation.timeScale = 0.6;
      fileAnimation.reset().play();
      setTimeout(() => mailAudioRef.current?.play(), 2500);
      setTimeout(() => {
        setShowGif(true);
        setTimeout(() => setShowGif(false), 3000);
        gsap.to(file.position, { x: 114, y: -3, z: 23, duration: 0.5, ease: "power3.inOut" });
        gsap.to(file.scale, { x: 0, y: 0, z: 0, duration: 0.5, ease: "expo.inOut" });
      }, 3000);
    }, 500);

    setTimeout(() => {
      triggerCloudEffect();
      gsap.to(gamza.position, { y: 2, duration: 0.7, ease: "expo.inOut" });
      gsap.to(gamza.scale, { x: 0, y: 0, z: 0, duration: 0.7, ease: "expo.inOut" });
      setTimeout(restorePlayerAfterMail, 1000);
    }, 6000);
  });

  return (
    <>
      {showGif && (
        <Html position={[113, 6, 24]} transform occlude>
          <img
            src={FIRECRACKER_URL}
            alt="과제 제출 완료 폭죽"
            style={{
              width: "400px",
              pointerEvents: "none",
            }}
          />
        </Html>
      )}
      <group ref={group}>
        {shouldLoadModels && (
          <SceneModelBoundary>
            <Suspense fallback={null}>
              <MailBox
                ref={mailBoxRef}
                position={[114, 0, 23.5]}
                rotation={[0, THREE.MathUtils.degToRad(40), 0]}
              />
            </Suspense>
            <Suspense fallback={null}>
              <MailGamza
                ref={mailGamzaRef}
                position={[111, 0.5, 24.7]}
                rotation={[0, THREE.MathUtils.degToRad(-20), 0]}
                scale={[0, 0, 0]}
                onLoaded={({ actions, mixer }) => {
                  mailgamzaActions.current = actions;
                  mailgamzaMixer.current = mixer;
                }}
              />
            </Suspense>
            <Suspense fallback={null}>
              <File
                ref={fileRef}
                position={[111, 0.5, 24.7]}
                rotation={[0, THREE.MathUtils.degToRad(20), 0]}
                scale={[0, 0, 0]}
                onLoaded={({ actions, mixer }) => {
                  fileActions.current = actions;
                  fileMixer.current = mixer;
                }}
              />
            </Suspense>
          </SceneModelBoundary>
        )}

        {/* ✅ 구름 이펙트 */}
        {cloudPosition && <CloudEffect position={cloudPosition} />}
        <ManualAudioPlayer
          ref={mailAudioRef}
          url={MAIL_AUDIO_URL}
          volume={1}
          loop={false}
          position={[111, 0.5, 24.7]}
        />
        <ManualAudioPlayer
          ref={bbongAudioRef}
          url={BBONG_AUDIO_URL}
          volume={1}
          loop={false}
          position={[111, 0.5, 24.7]}
        />

        {/* ✅ 바닥 클릭 지점 */}
        <mesh
          name="mailSpot"
          ref={mailSpotRef} // ✅ ref 연결
          position={MAIL_SPOT_POSITION}
          rotation={[-Math.PI / 2, 0, Math.PI]}
          receiveShadow
        >
          <planeGeometry args={[3, 3]} />
          <meshStandardMaterial
            map={mailTexture}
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
