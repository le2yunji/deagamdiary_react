import { useCallback, useRef, useState } from 'react';
import { gsap } from 'gsap';
import * as THREE from 'three';

type CameraPose = {
  position?: THREE.Vector3Tuple;
  lookAt?: THREE.Vector3Tuple;
  zoom?: number;
  near?: number;
  far?: number;
};

type CameraAnimation = Omit<CameraPose, "position" | "lookAt"> & {
  position: { x: number; y: number; z: number };
  lookAt: THREE.Vector3Tuple;
  duration?: number;
};

/** 장면 전용 카메라의 활성화·복귀·이동을 한곳에서 관리한다. */
export default function useCameraSwitcher() {
  const sceneCameraRef = useRef<THREE.OrthographicCamera>(null);
  const [isSceneCameraActive, setIsSceneCameraActive] = useState(false);
  const initialPosition = useRef(new THREE.Vector3()); // 초기 위치
  const initialLookAt = useRef(new THREE.Vector3());   // 초기 시선
  const initialZoom = useRef(30); // ✅ 줌 값도 저장

  /** 현재 장면의 연출에 장면 전용 카메라를 사용한다. */
  const activateSceneCamera = useCallback(() => {
    setIsSceneCameraActive(true);
  }, []);

  /** 장면 연출이 끝나면 플레이어를 추적하는 카메라로 돌아간다. */
  const restoreMainCamera = useCallback(() => {
    setIsSceneCameraActive(false);
  }, []);

  /** 장면 카메라가 시작할 위치와 시선, 투영 범위를 적용한다. */
  const setInitialCameraPose = useCallback(({ position, lookAt, zoom, near, far }: CameraPose) => {
    if (position) initialPosition.current.set(...position);
    if (lookAt) initialLookAt.current.set(...lookAt);
    if (zoom !== undefined) initialZoom.current = zoom;

    const camera = sceneCameraRef.current;
    if (camera) {
      camera.position.copy(initialPosition.current);
      camera.lookAt(initialLookAt.current);
      camera.zoom = initialZoom.current;

      if (near !== undefined) camera.near = near;
      if (far !== undefined) camera.far = far;

      camera.updateProjectionMatrix();
    }
  }, []);

  /** 장면 카메라의 위치·시선·줌·투영 범위를 함께 보간한다. */
  const animateCamera = useCallback(({ position, lookAt, zoom, near, far, duration = 3 }: CameraAnimation) => {
    const camera = sceneCameraRef.current;
    if (!camera) return;

    const target = new THREE.Vector3(...lookAt);

    // position 애니메이션
    gsap.to(camera.position, {
      x: position.x,
      y: position.y,
      z: position.z,
      duration,
      ease: 'power2.inOut',
      onUpdate: () => {
        camera.lookAt(target);
        camera.updateProjectionMatrix();
      },
    });

    // zoom 애니메이션
    if (zoom !== undefined && camera.zoom !== undefined) {
      gsap.to(camera, {
        zoom,
        duration,
        ease: 'power2.inOut',
        onUpdate: () => {
          camera.updateProjectionMatrix();
        },
      });
    }

    // 절두체 범위도 위치·줌과 함께 보간한다.
    if (near !== undefined && camera.near !== undefined) {
      gsap.to(camera, {
        near,
        duration,
        ease: 'power2.inOut',
        onUpdate: () => {
          camera.updateProjectionMatrix();
        },
      });
    }

    if (far !== undefined && camera.far !== undefined) {
      gsap.to(camera, {
        far,
        duration,
        ease: 'power2.inOut',
        onUpdate: () => {
          camera.updateProjectionMatrix();
        },
      });
    }
  }, []);

  return {
    sceneCameraRef,
    isSceneCameraActive,
    activateSceneCamera,
    restoreMainCamera,
    animateCamera,
    setInitialCameraPose,
  };
}
