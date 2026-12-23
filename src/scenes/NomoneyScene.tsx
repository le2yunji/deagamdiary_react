import { Suspense, useRef, useState, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import CloudEffect from '../components/CloudEffect';
import SceneModelBoundary from "../components/SceneModelBoundary";
import { Vector3 } from 'three';
import * as THREE from 'three';
import { gsap } from 'gsap';
import { NomoneyGamza } from '../components/NomoneyGamza';
import { useSpotTexture } from '../hooks/useSceneTexture';
import { useScenePrompt } from '../hooks/useScenePrompt';
import ManualAudioPlayer from '../utils/ManualAudioPlayer';
import { getAssetUrl } from '../utils/assetUrl';

import {
  disappearPlayer,
  appearPlayer,
} from '../utils/Common';
import {
  useSceneControls,
  type SceneAudioHandle,
  type SceneMusicProps,
} from "../sceneControls";
import type { AnimatedSceneModel } from "../sceneModels";

const NOMONEY_TRIGGER_URL = getAssetUrl('/assets/images/noMoneyTrigger.webp');
const NOMONEY_ZZAL_URL = getAssetUrl('/assets/images/nomoney_zzal.webp');
const NOMONEY_TEXT_URL = getAssetUrl('/assets/images/nomoney.webp');
const NOMONEY_TALK_URL = getAssetUrl('/assets/images/nomoney_talk.webp');
const NOMONEY_AUDIO_URL = getAssetUrl('/assets/audio/nomoneyScene.mp3');
const NOMONEY_MONEY_AUDIO_URL = getAssetUrl('/assets/audio/nomoney_money.mp3');
const BBONG_AUDIO_URL = getAssetUrl('/assets/audio/bbong.mp3');
const NOMONEY_SPOT_POSITION = new Vector3(-92, 0.005, -15);
const NOMONEY_LOAD_DISTANCE = 50;
const NOMONEY_PROMPT_DISTANCE = 20;
const NOMONEY_TRIGGER_DISTANCE = 3;

/** 잔고 부족 표식에 접근하면 모델을 불러오고 준비된 뒤 장면을 시작한다. */
export default function NomoneyScene({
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
  const setPromptVisible = useScenePrompt('nomoney', onPromptVisibilityChange);
  const group = useRef<THREE.Group>(null);

  const nomoneyGamzaRef = useRef<THREE.Group>(null);
  const nomoneyGamzaActions = useRef<AnimatedSceneModel["actions"]>(null);
  const nomoneyGamzaMixer = useRef<THREE.AnimationMixer>(null);

  const triggered = useRef(false);
  const [shouldLoadModels, setShouldLoadModels] = useState(false);
  const [cloudPosition, setCloudPosition] = useState<THREE.Vector3Tuple | null>(null);

  const { scene } = useThree();
  const nomoneySpotRef = useRef<THREE.Mesh>(null);
  const nomoneyAudioRef = useRef<SceneAudioHandle>(null);

  const nomoneyTalkAudioRef = useRef<SceneAudioHandle>(null);
  const bbongAudioRef = useRef<SceneAudioHandle>(null);

  const nomoneyTexture = useSpotTexture(NOMONEY_TRIGGER_URL);

  useEffect(() => {
    const loader = new THREE.TextureLoader();
    loader.load(NOMONEY_ZZAL_URL, (texture) => {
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
      mesh.position.set(-60, 0.05, 1);
      mesh.rotation.x = THREE.MathUtils.degToRad(-90);
      mesh.rotation.z = THREE.MathUtils.degToRad(-10);
      mesh.scale.set(8, 10, 5);
      mesh.visible = true;
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      scene.add(mesh);
    });
  }, [scene]);

  // 텅장 텍스트 💬
  const noMoneyText = useRef<THREE.Mesh>(null);
  useEffect(() => {
    const texture = new THREE.TextureLoader().load(NOMONEY_TEXT_URL);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, alphaTest: 0.5 });
    const geometry = new THREE.PlaneGeometry(1.2, 0.7);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(-92, 2.2, -12.5);
    mesh.rotation.y = THREE.MathUtils.degToRad(5);
    mesh.scale.set(1, 1, 1); // 아주 작게 시작
    mesh.visible = false;
    scene.add(mesh);
    noMoneyText.current = mesh;
  }, [scene]);

  // 말풍선
  const nomoneyTalk = useRef<THREE.Mesh>(null);
  useEffect(() => {
    const texture = new THREE.TextureLoader().load(NOMONEY_TALK_URL);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, alphaTest: 0.5 });
    const geometry = new THREE.PlaneGeometry(7, 7);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(-87, 6, -14.5);
    mesh.rotation.y = THREE.MathUtils.degToRad(10);
    mesh.visible = false;
    scene.add(mesh);
    nomoneyTalk.current = mesh;
  }, [scene]);

  /** 화면에 GIF 오버레이가 있으면 잠시 표시한다. */
  const showGIFOverlay = () => {
    const overlay = document.getElementById('gifOverlay2');
    if (overlay) {
      overlay.style.display = 'flex';
      setTimeout(() => (overlay.style.display = 'none'), 3000);
    }
  };

  /** 효과가 시작되는 순간의 위치를 저장해 렌더링에서 모델 참조를 읽지 않도록 한다. */
  const triggerCloudEffect = () => {
    const position = nomoneyGamzaRef.current?.position;
    if (!playerRef.current || !position) return;
    const { x, y, z } = position;
    setCloudPosition([x, y + 3, z]);
    setTimeout(() => setCloudPosition(null), 1000);
  };

  /** 은행 상호작용을 마치고 플레이어와 배경음을 복구한다. */
  const restorePlayerAfterNomoney = () => {
    const player = playerRef.current;
    if (player) {
      player.visible = true;
      player.position.set(-92, 0.3, -13);
      player.scale.set(0.3, 0.3, 0.3);
    }
    setDisableMovement(false);

    triggerCloudEffect();
    appearPlayer(playerRef, 1.2); // 부드럽게 다시 나타남
    nomoneyAudioRef.current?.stop();
    onBackgroundMusicChange({ type: "set-main-volume", volume: 0.2 });
    nomoneyTalkAudioRef.current?.stop();

    setTimeout(() => {
      setCameraTarget(new Vector3(-83.4, 0, -9.5));
    }, 1000);
  };

  useFrame((_, delta) => {
    nomoneyGamzaMixer.current?.update(delta);

    const player = playerRef.current;
    if (!player || triggered.current) return;

    const distance = Math.hypot(
      player.position.x - NOMONEY_SPOT_POSITION.x,
      player.position.z - NOMONEY_SPOT_POSITION.z,
    );
    if (!shouldLoadModels && distance < NOMONEY_LOAD_DISTANCE) {
      setShouldLoadModels(true);
    }
    if (distance >= NOMONEY_TRIGGER_DISTANCE) {
      setPromptVisible(distance < NOMONEY_PROMPT_DISTANCE);
      return;
    }

    const gamza = nomoneyGamzaRef.current;
    const animation = nomoneyGamzaActions.current?.Scene;
    if (!gamza || !animation) {
      setPromptVisible(true);
      return;
    }

    triggered.current = true;
    setPromptVisible(false);
    bbongAudioRef.current?.play();
    setDisableMovement(true);
    disappearPlayer(playerRef);
    const spot = nomoneySpotRef.current;
    if (spot) {
      scene.remove(spot);
      spot.visible = false;
    }

    triggerCloudEffect();
    onBackgroundMusicChange({ type: "set-main-volume", volume: 0.1 });
    setTimeout(() => nomoneyAudioRef.current?.play(), 7000);
    gsap.to(gamza.scale, { x: 1.7, y: 1.7, z: 1.7, duration: 0.5, ease: "expo.inOut" });

    setTimeout(() => {
      setInitialCameraPose({
        position: [-90, 12, -1.5],
        lookAt: [-92, 3, -11],
        zoom: 40,
      });
      activateSceneCamera();
      animateCamera({
        position: { x: -90, y: 8, z: -2 },
        lookAt: [-92, 3, -11],
        zoom: 70,
        duration: 1.5,
      });
    }, 200);

    animation.timeScale = 0.4;
    animation.reset().play();

    setTimeout(() => {
      nomoneyTalkAudioRef.current?.play();
      if (noMoneyText.current) noMoneyText.current.visible = true;
      showGIFOverlay();
    }, 5500);

    setTimeout(() => {
      if (nomoneyTalk.current) nomoneyTalk.current.visible = true;
      const text = noMoneyText.current;
      if (text) {
        gsap.to(text.scale, { duration: 0.5, x: 7, y: 7, z: 7, ease: "expo.inOut" });
        gsap.to(text.position, { duration: 0.5, x: -98, y: 5, ease: "none" });
        gsap.to(text.rotation, { duration: 0.5, y: THREE.MathUtils.degToRad(10) });
      }
    }, 6000);

    setTimeout(() => {
      if (noMoneyText.current) noMoneyText.current.visible = false;
      if (nomoneyTalk.current) nomoneyTalk.current.visible = false;
      gsap.to(gamza.position, { y: 2, duration: 0.3, ease: "expo.inOut" });
      triggerCloudEffect();
      gsap.to(gamza.scale, { x: 0, y: 0, z: 0, duration: 0.3, ease: "expo.inOut" });
      restoreMainCamera();
    }, 11000);

    setTimeout(restorePlayerAfterNomoney, 13000);
  });

  return (
    <group ref={group}>
      {cloudPosition && <CloudEffect position={cloudPosition} />}
      <ManualAudioPlayer
        ref={nomoneyAudioRef}
        url={NOMONEY_AUDIO_URL}
        volume={1.3}
        loop={false}
        position={[-92, 2, -15]}
      />
      <ManualAudioPlayer
        ref={nomoneyTalkAudioRef}
        url={NOMONEY_MONEY_AUDIO_URL}
        volume={1.3}
        loop={false}
        position={[-92, 2, -15]}
      />
      <ManualAudioPlayer
        ref={bbongAudioRef}
        url={BBONG_AUDIO_URL}
        volume={3}
        loop={false}
        position={[-92, 2, -15]}
      />
      {shouldLoadModels && (
        <SceneModelBoundary>
          <Suspense fallback={null}>
            <NomoneyGamza
              ref={nomoneyGamzaRef}
              position={[-92, 0, -15]}
              rotation={[0, THREE.MathUtils.degToRad(-70), 0]}
              scale={[0, 0, 0]}
              onLoaded={({ mixer, actions }) => {
                nomoneyGamzaMixer.current = mixer;
                nomoneyGamzaActions.current = actions;
              }}
            />
          </Suspense>
        </SceneModelBoundary>
      )}

      {/* ✅ 바닥 클릭 지점 */}
      <mesh
        name="nomoneySpot"
        ref={nomoneySpotRef} // ✅ ref 연결
        position={NOMONEY_SPOT_POSITION}
        rotation={[-Math.PI / 2, 0, -Math.PI / 1.5]}
        receiveShadow
      >
        <planeGeometry args={[6, 6]} />
        <meshStandardMaterial
          map={nomoneyTexture}
          transparent
          alphaTest={0.5}
          depthWrite
          premultipliedAlpha
        />
      </mesh>
    </group>
  );
}
