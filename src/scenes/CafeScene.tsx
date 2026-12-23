import { Suspense, useContext, useRef, useState, useEffect, useMemo } from "react";
import { useFrame, useThree } from '@react-three/fiber';
import CloudEffect from "../components/CloudEffect";
import IntroGpuWarmup from "../components/IntroGpuWarmup";
import { IntroWarmupContext } from "../introWarmup";
import { Vector3 } from 'three';
import * as THREE from 'three';
import { gsap } from 'gsap';
import { Cafe } from '../components/Cafe';
import { CafeGamza } from '../components/CafeGamza';
import ManualAudioPlayer from '../utils/ManualAudioPlayer';
import { useSpotTexture } from '../hooks/useSceneTexture';
import { useScenePrompt } from '../hooks/useScenePrompt';
import { getAssetUrl } from '../utils/assetUrl';

import {
  PlaneGeometry,
  MeshBasicMaterial,
  Mesh,
  TextureLoader,
} from 'three';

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

const CAFE_TRIGGER_URL = getAssetUrl('/assets/images/cafeTrigger.webp');
const CAFE_ZZAL_URL = getAssetUrl('/assets/images/cafe_zzal.webp');
const COFFEE_IMAGE_URLS = [
  getAssetUrl('/assets/images/coffee1.webp'),
  getAssetUrl('/assets/images/coffee2.webp'),
  getAssetUrl('/assets/images/coffee3.webp'),
  getAssetUrl('/assets/images/coffee4.webp'),
];
const CAFE_AUDIO_URL = getAssetUrl("/assets/audio/cafeScene.mp3");
const CAFE_SPOT_POSITION = new Vector3(-37.5, 0.005, -89);
const CAFE_PROMPT_DISTANCE = 25;
const CAFE_TRIGGER_DISTANCE = 3;

/** 시작 영상에서 카페 모델을 준비하고 플레이어가 도착하면 주문 연출을 시작한다. */
export default function CafeScene({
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
  const setPromptVisible = useScenePrompt('cafe', onPromptVisibilityChange);
  const { onPriorityModelReady } = useContext(IntroWarmupContext);
  const group = useRef<THREE.Group>(null);

  const cafeRef = useRef<THREE.Group>(null);
  const cafeActions = useRef<AnimatedSceneModel["actions"]>(null);
  const cafeMixer = useRef<THREE.AnimationMixer>(null);

  const cafeGamzaRef = useRef<THREE.Group>(null);
  const cafeGamzaActions = useRef<AnimatedSceneModel["actions"]>(null);
  const cafeGamzaMixer = useRef<THREE.AnimationMixer>(null);

  const introModelRefs = useMemo(() => [cafeRef, cafeGamzaRef], []);

  const triggered = useRef(false);
  const [cloudPosition, setCloudPosition] = useState<THREE.Vector3Tuple | null>(null);

  const { scene } = useThree();
  const cafeSpotRef = useRef<THREE.Mesh>(null);
  const coffeeRef = useRef<Mesh<PlaneGeometry, MeshBasicMaterial>[]>([]);

  const cafeAudioRef = useRef<SceneAudioHandle>(null);

  const cafeTexture = useSpotTexture(CAFE_TRIGGER_URL);

  useEffect(() => {
    const loader = new THREE.TextureLoader();
    loader.load(CAFE_ZZAL_URL, (texture) => {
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
      mesh.position.set(-22.5, 0.05, -62.5);
      mesh.rotation.x = THREE.MathUtils.degToRad(-90);
      mesh.rotation.z = THREE.MathUtils.degToRad(-40);
      mesh.scale.set(8, 10, 5);
      mesh.visible = true;
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      scene.add(mesh);
    });
  }, [scene]);

  // 커피 그림
  useEffect(() => {
    const geometry = new PlaneGeometry(4, 6);
    const loader = new TextureLoader();
    const meshes = COFFEE_IMAGE_URLS.map((path) => {
      const mat = new MeshBasicMaterial({ transparent: true, alphaTest: 0.5 });
      const mesh = new Mesh(geometry, mat);
      mesh.rotation.y = THREE.MathUtils.degToRad(20);
      mesh.rotation.z = THREE.MathUtils.degToRad(-10);
      mesh.position.set(-34, 5, -82);
      mesh.visible = false;
      mat.map = loader.load(path, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        mat.color.set(0xffffff);
        mat.opacity = 1;
        mat.needsUpdate = true;
      });
      scene.add(mesh);
      return mesh;
    });
    coffeeRef.current = meshes;

    return () => {
      coffeeRef.current = [];
      for (const mesh of meshes) {
        scene.remove(mesh);
        mesh.material.map?.dispose();
        mesh.material.dispose();
      }
      geometry.dispose();
    };
  }, [scene]);

  /** 커피 프레임을 순서대로 보여 준 뒤 모두 숨긴다. */
  const animateDrinkCoffee = () => {
    const coffee = coffeeRef.current;
    if (coffee.length === 0) return;

    coffee.forEach((c) => (c.visible = false)); // 초기값 전부 숨김

    coffee.forEach((_, index) => {
      setTimeout(() => {
        // 현재 프레임만 visible = true
        coffee.forEach((c, i) => (c.visible = i === index));
      }, index * 300);
    });

    // 마지막 프레임 이후 전부 숨김
    setTimeout(() => {
      coffee.forEach((c) => (c.visible = false));
    }, coffee.length * 300);
  };

  /** 효과가 시작되는 순간의 위치를 저장해 렌더링에서 모델 참조를 읽지 않도록 한다. */
  const triggerCloudEffect = () => {
    const position = cafeGamzaRef.current?.position;
    if (!position) return;
    const { x, y, z } = position;
    setCloudPosition([x + 1.5, y + 2, z]);
    setTimeout(() => setCloudPosition(null), 1500);
  };

  /** 주문 연출이 끝나면 메인 카메라와 플레이어, 배경음악을 복귀시킨다. */
  const restorePlayerAfterCafe = () => {
    restoreMainCamera();

    const player = playerRef.current;
    if (player) {
      player.visible = true;
      player.position.set(-38.7, 0.3, -86.7);
      player.scale.set(0.3, 0.3, 0.3);
    }
    setDisableMovement(false);
    appearPlayer(playerRef, 1.2);
    setCameraTarget(new Vector3(-30, 0, -69.5));
    cafeAudioRef.current?.stop();
    onBackgroundMusicChange({ type: "play-main" });
  };

  useFrame(() => {
    const player = playerRef.current;
    if (!player || triggered.current) return;

    const distance = Math.hypot(
      player.position.x - CAFE_SPOT_POSITION.x,
      player.position.z - CAFE_SPOT_POSITION.z,
    );

    if (distance >= CAFE_TRIGGER_DISTANCE) {
      setPromptVisible(distance < CAFE_PROMPT_DISTANCE);
      return;
    }

    const cafe = cafeRef.current;
    const gamza = cafeGamzaRef.current;
    const cafeAnimation = cafeActions.current?.Scene;
    const gamzaAnimation = cafeGamzaActions.current?.Scene;
    if (!cafe || !gamza || !cafeAnimation || !gamzaAnimation) {
      setPromptVisible(true);
      return;
    }

    triggered.current = true;
    setPromptVisible(false);
    onBackgroundMusicChange({ type: "pause-main" });
    cafeAudioRef.current?.play();
    triggerCloudEffect();
    disappearPlayer(playerRef);

    const spot = cafeSpotRef.current;
    if (spot) {
      scene.remove(spot);
      spot.visible = false;
    }

    setDisableMovement(true);
    gsap.to(cafe.scale, { x: 1.8, y: 1.8, z: 1.8, duration: 0.5, ease: "expo.inOut" });
    gsap.to(gamza.scale, { x: 1.8, y: 1.8, z: 1.8, duration: 0.5, ease: "expo.inOut" });
    cafeAnimation.reset().play();
    cafeAnimation.timeScale = 0.7;
    gamzaAnimation.reset().play();
    gamzaAnimation.timeScale = 0.7;

    setTimeout(animateDrinkCoffee, 15000);

    setTimeout(() => {
      setInitialCameraPose({
        position: [-30, 12, -75],
        lookAt: [-38, 5, -86],
        zoom: 40,
      });
      activateSceneCamera();
      animateCamera({
        position: { x: -34, y: 10, z: -73 },
        lookAt: [-38, 5, -86],
        zoom: 50,
        duration: 1.5,
      });
    }, 200);

    setTimeout(() => {
      animateCamera({
        position: { x: -34, y: 8, z: -73 },
        lookAt: [-43, 5, -81],
        zoom: 63,
        duration: 2,
      });
    }, 17000);

    setTimeout(() => {
      triggerCloudEffect();
      gsap.to(gamza.scale, { x: 0, y: 0, z: 0, duration: 0.5, ease: "expo.inOut" });
      setTimeout(restorePlayerAfterCafe, 3000);
    }, 20000);
  });

  useFrame((_, delta) => {
    cafeMixer.current?.update(delta);
    cafeGamzaMixer.current?.update(delta);
  });

  return (
    <group ref={group}>

      <IntroGpuWarmup
        sceneId="cafe"
        modelRefs={introModelRefs}
        priorityChildren={
          <Suspense fallback={null}>
            <Cafe
              ref={cafeRef}
              position={[-39, 0, -87]}
              rotation={[0, THREE.MathUtils.degToRad(-50), 0]}
              scale={[0, 0, 0]}
              onLoaded={({ mixer, actions }) => {
                cafeMixer.current = mixer;
                cafeActions.current = actions;
                onPriorityModelReady("cafe");
              }}
            />
          </Suspense>
        }
      >
        <Suspense fallback={null}>
          <CafeGamza
            ref={cafeGamzaRef}
            position={[-39, 0, -87]}
            rotation={[0, THREE.MathUtils.degToRad(-50), 0]}
            scale={[0, 0, 0]}
            onLoaded={({ mixer, actions }) => {
              cafeGamzaMixer.current = mixer;
              cafeGamzaActions.current = actions;
            }}
          />
        </Suspense>
      </IntroGpuWarmup>

      {cloudPosition && <CloudEffect position={cloudPosition} />}

      <mesh
        name="cafeSpot"
        ref={cafeSpotRef}
        position={CAFE_SPOT_POSITION}
        rotation={[-Math.PI / 2, 0, Math.PI]}
        receiveShadow
      >
        <planeGeometry args={[6, 6]} />
        <meshStandardMaterial
          map={cafeTexture}
          transparent={true}
          alphaTest={0.5}
          depthWrite={true}
          premultipliedAlpha={true}
        />
      </mesh>

      <ManualAudioPlayer
        ref={cafeAudioRef}
        url={CAFE_AUDIO_URL}
        volume={2}
        loop={false}
        position={[-38, 2, -86]}
      />

    </group>
  );
}
