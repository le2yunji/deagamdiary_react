import { useRef, useState, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import * as THREE from 'three';
import { gsap } from 'gsap';
import { Metro } from '../components/Metro';
import { useSpotTexture } from '../hooks/useSceneTexture';
import ManualAudioPlayer from '../utils/ManualAudioPlayer';
import { getAssetUrl } from '../utils/assetUrl';

import {
  disappearPlayer,
  returnCameraY,
} from '../utils/Common';
import { useSceneControls, type SceneAudioHandle, type SceneMusicProps } from "../sceneControls";
import type { AnimatedSceneModel } from "../sceneModels";

const METRO_TRIGGER_URL = getAssetUrl('/assets/images/metroTrigger.webp');
const METRO_ZZAL_URL = getAssetUrl('/assets/images/metro_zzal.webp');
const METRO_AUDIO_URL = getAssetUrl('/assets/audio/metroScene.mp3');
const BBONG_AUDIO_URL = getAssetUrl('/assets/audio/bbong.mp3');

/** 지하철 장면의 모델·카메라·이미지·오디오 진행을 제어한다. */
export default function MetroScene({
  onBackgroundMusicChange,
  playerRef,
}: Pick<SceneMusicProps, "onBackgroundMusicChange" | "playerRef">) {
  const {
    setCameraTarget,
    setDisableMovement,
    activateSceneCamera,
    animateCamera,
    restoreMainCamera,
    setInitialCameraPose,
  } = useSceneControls();
  const group = useRef<THREE.Group>(null);
  const metroSpotRef = useRef<THREE.Mesh>(null);
  const lightTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const clock = new THREE.Clock();
  const [metro, setMetro] = useState<AnimatedSceneModel | null>(null);
  const [triggered, setTriggered] = useState(false);
  const [metroLightOn, setMetroLightOn] = useState(false);
  const { scene, camera } = useThree();
  const metroAudioRef = useRef<SceneAudioHandle>(null);

  const bbongAudioRef = useRef<SceneAudioHandle>(null);


  const MetroSpotMeshPosition = new Vector3(9, 0.005, -98);
  const metroTexture = useSpotTexture(METRO_TRIGGER_URL);

  useEffect(() => {
    const loader = new THREE.TextureLoader();
    loader.load(METRO_ZZAL_URL, (texture) => {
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
      mesh.position.set(16.5, 0.05, -71.5);
      mesh.rotation.x = THREE.MathUtils.degToRad(-90);
      mesh.rotation.z = THREE.MathUtils.degToRad(0);
      mesh.scale.set(8, 10, 5);
      mesh.visible = true;
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      scene.add(mesh);
    });
  }, [scene]);


  useEffect(() => () => clearTimeout(lightTimerRef.current), []);


  /** 장면을 마치고 플레이어와 배경음악을 복귀시킨다. */
  const restorePlayerAfterMetro = () => {
    const player = playerRef.current;
    if (!player) return;

    player.visible = true;
    player.position.set(6.7, 0.3, -93);
    player.scale.set(0.3, 0.3, 0.3);
    metroAudioRef.current?.stop();
    onBackgroundMusicChange({ type: "play-main" });

    // appearPlayer(playerRef, 0.8);
    setDisableMovement(false);
    returnCameraY(camera);

    gsap.to(camera, {
      duration: 0.5,
      zoom: 40,  
      ease: "power2.out",
      onUpdate: () => camera.updateProjectionMatrix(),
    });

    setCameraTarget(new Vector3(6.3, 0, -79.3));

    gsap.to(player.scale, {
      duration: 1.2,
      x: 1.2,
      y: 1.2,
      z: 1.2,
      ease: "power1.in",
    });
  };
 
  // ✅ 씬 시작  
  const hasRestoredRef = useRef(false);

  useFrame(() => {
    const player = playerRef.current;
    if (!triggered && player && metro) {
      const playerPosXZ = new Vector3(player.position.x, 0, player.position.z);
      const spotPosXZ = new Vector3(MetroSpotMeshPosition.x, 0, MetroSpotMeshPosition.z);
      const dist = playerPosXZ.distanceTo(spotPosXZ);

      if (dist < 1.5) {
        onBackgroundMusicChange({ type: "pause-main" });
        metroAudioRef.current?.play();
        bbongAudioRef.current?.play()

        setTriggered(true);
        disappearPlayer(playerRef);
        setDisableMovement(true);
        const spot = metroSpotRef.current;
        if (spot) {
          scene.remove(spot);
          spot.visible = false;
        }

        gsap.to(metro.ref.position, { y: 2.8, duration: 1, ease: 'none' });

        lightTimerRef.current = setTimeout(() => {
          setMetroLightOn(true);
        }, 1000);

        setTimeout(() => {
          activateSceneCamera();

          setInitialCameraPose({
            position: [2, 10, -65],
            lookAt: [-2, 2, -96],
            zoom: 50
          });

        }, 300)
      
        setTimeout(() => {

          setInitialCameraPose({
            position: [-28, 10, -124],
            lookAt: [-1.5, 3, -120],
            zoom: 60
          });
    
          setTimeout(() => {
            animateCamera({
              position: { x: -25, y: 10, z: -93 },
              lookAt: [-10.5, 4, -95.5],
              zoom: 65,
              duration: 10,
            });
          }, 5000);
       
        }, 6000);
      

        setTimeout(() => {
          const sceneAction = metro.actions.Scene;
          if (sceneAction) {
            sceneAction.timeScale = 0.4;
            sceneAction.reset().play();
          }
        }, 2000);
    
        setTimeout(() => {
          if (!hasRestoredRef.current) {
            restoreMainCamera();
            restorePlayerAfterMetro();
            hasRestoredRef.current = true;
          }
        }, 22000);
      }
    }

    metro?.mixer.update(clock.getDelta());
  });

  return (
    <group ref={group}>

      {/* 조명 개수는 고정해 셰이더를 재생성하지 않고, 연출 전에는 밝기와 그림자 갱신을 끈다. */}
      <pointLight
        position={[8, 15, -105]}
        color="white"
        intensity={metroLightOn ? 50 : 0}
        distance={200}
        decay={1.5}
        castShadow
        shadow-autoUpdate={metroLightOn}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={5}
      />

      <Metro
        position={[-7.5, -10, -110]} //  position={[-8, -10, -120]}
        rotation={[0, THREE.MathUtils.degToRad(-90), 0]}
        scale={[1.2, 1.2, 1.2]}
        onLoaded={setMetro}
      />

      <mesh
        name="metroSpot"
        ref={metroSpotRef}
        position={MetroSpotMeshPosition}
        rotation={[-Math.PI / 2, 0, Math.PI]}
        receiveShadow
      >
        <planeGeometry args={[6, 6]} />
        <meshStandardMaterial 
          map={metroTexture}
          transparent={true} 
          alphaTest={0.5}
          depthWrite={true}
          premultipliedAlpha={true}
          />
        
      </mesh>
      <ManualAudioPlayer
        ref={bbongAudioRef}
        url={BBONG_AUDIO_URL}
        volume={3}
        loop={false}
        position={[-7.5, 2, -110]}
        />
      <ManualAudioPlayer
          ref={metroAudioRef}
          url={METRO_AUDIO_URL}
          volume={6}
          loop={false}
          position={[-7.5, 2, -110]}
        />
    </group>
  );
}
