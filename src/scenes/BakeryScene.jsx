import { Component, Suspense, useRef, useState, useEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Vector3 } from "three";
import * as THREE from "three";
import { gsap } from "gsap";

import CloudEffect from "../components/CloudEffect";
import { Bakery } from "../components/Bakery";
import { BakeryGamza } from "../components/BakeryGamza";
import { BamGoguma } from "../components/BamGoguma";
import { useSpotTexture } from "../hooks/useSceneTexture";
import { useScenePrompt } from "../hooks/useScenePrompt";
import ManualAudioPlayer from "../utils/ManualAudioPlayer";
import { getAssetUrl } from "../utils/assetUrl";

import { disappearPlayer, appearPlayer } from "../utils/Common";

const BAKERY_TRIGGER_URL = getAssetUrl("/assets/images/bakeryTrigger.png");
const BAKERY_ZZAL_URL = getAssetUrl("/assets/images/bakery_zzal.png");
const BAKERY_ZZAL_SECOND_URL = getAssetUrl("/assets/images/bakery_zzal2.png");
const BAKERY_AUDIO_URL = getAssetUrl("/assets/audio/bakeryScene.mp3");
const BAKERY_SORRY_AUDIO_URL = getAssetUrl(
  "/assets/audio/bakeryScene_sorry.mp3",
);
const GOGUMI_AUDIO_URL = getAssetUrl("/assets/audio/gogumi.mp3");

/** 준비가 끝난 빵집 장면에서만 이동을 잠그고 카메라·애니메이션·오디오를 시작한다. */
export default function BakeryScene({
  onBackgroundMusicChange,
  guideCompleted,
  playerRef,
  setDisableMovement,
  setCameraTarget,
  setCameraActive,
  setUseSceneCamera,
  activateSceneCamera,
  animateCamera,
  restoreMainCamera,
  setInitialCameraPose,
  onPromptVisibilityChange,
}) {
  const setPromptVisible = useScenePrompt("bakery", onPromptVisibilityChange);
  const group = useRef();
  const { scene } = useThree();
  const clock = new THREE.Clock();

  const bakeryRef = useRef();
  const bakeryMixer = useRef();
  const bakeryActions = useRef();

  const bakeryGamzaRef = useRef();
  const bakeryGamzaMixer = useRef();
  const bakeryGamzaActions = useRef();

  const bamGogumaRef = useRef();
  const bamGogumaMixer = useRef();
  const bamGogumaActions = useRef();

  const bakerySpotRef = useRef();

  const triggered = useRef(false);
  const [showCloudEffect, setShowCloudEffect] = useState(false);

  const BakerySpotMeshPosition = new Vector3(31, 0.005, -38);
  const bakeryTexture = useSpotTexture(BAKERY_TRIGGER_URL);
  const bakeryZzal = useRef();
  const bakeryZzal2 = useRef();
  const bakeryZzal3 = useRef();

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

  const bakeryAudioRef = useRef();
  const bakerySorryAudioRef = useRef();
  const gogumiAudioRef = useRef();

  /** 장면을 마치고 플레이어와 배경음악을 복귀시킨다. */
  const restorePlayerAfterBakery = () => {
    playerRef.current.visible = true;
    playerRef.current.position.set(23, 0.3, -28);
    playerRef.current.scale.set(0.3, 0.3, 0.3);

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
          !bakery || !bakeryGamza || !bamGoguma ||
          !bakeryAnim || !bakeryGamzaAnim || !bamGogumaAnim
        ) {
          setPromptVisible(true);
          return;
        }

        setPromptVisible(false);

        triggered.current = true;
        disappearPlayer(playerRef);
        setDisableMovement(true);

        onBackgroundMusicChange({ type: "pause-main" });

        bakeryAudioRef.current?.play();

        setTimeout(() => {
          activateSceneCamera(setCameraActive, setUseSceneCamera);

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
        }, 200);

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

        gogumiAudioRef.current.play();
        setTimeout(() => {
          bakerySorryAudioRef.current.play();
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
          gsap.to(bakeryGamzaRef.current.scale, {
            x: 0,
            y: 0,
            z: 0,
            duration: 0.5,
            ease: "power3.inOut",
          });
        }, 30000);

        setTimeout(() => {
          restoreMainCamera(setCameraActive, setUseSceneCamera);
          restorePlayerAfterBakery();
        }, 35000);
      } else {
        setPromptVisible(dist < 15);
      }
    }
  });

  return (
    <group ref={group}>
      {guideCompleted && (
        <BakeryModelBoundary>
          <Suspense fallback={null}>
            <Bakery
              ref={bakeryRef}
              position={[30, 0, -38]}
              rotation={[0, THREE.MathUtils.degToRad(45), 0]}
              scale={[0, 0, 0]}
              onLoaded={({ actions, mixer }) => {
                bakeryActions.current = actions;
                bakeryMixer.current = mixer;
              }}
            />
          </Suspense>
        </BakeryModelBoundary>
      )}

      <BamGoguma
        ref={bamGogumaRef}
        position={[30.3, 0, -35.5]}
        rotation={[0, THREE.MathUtils.degToRad(30), 0]}
        scale={[0, 0, 0]}
        onLoaded={({ actions, mixer }) => {
          bamGogumaActions.current = actions;
          bamGogumaMixer.current = mixer;
        }}
      />

      <BakeryGamza
        ref={bakeryGamzaRef}
        position={[30, 0, -38]}
        rotation={[0, THREE.MathUtils.degToRad(45), 0]}
        scale={[0, 0, 0]}
        onLoaded={({ actions, mixer }) => {
          bakeryGamzaActions.current = actions;
          bakeryGamzaMixer.current = mixer;
        }}
      />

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

/** 빵집 모델을 불러오지 못해도 나머지 맵과 이동을 유지한다. */
class BakeryModelBoundary extends Component {
  state = { failed: false };

  /** 모델 로더가 실패하면 빵집 모델을 표시할 수 없음을 기록한다. */
  static getDerivedStateFromError() {
    return { failed: true };
  }

  /** 모델을 불러올 수 있는 동안에만 자식 모델을 표시한다. */
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
