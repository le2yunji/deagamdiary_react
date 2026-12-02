import { Cloud } from '@react-three/drei';
import { Suspense, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { AdditiveBlending } from 'three';

/** 구름 텍스처를 기다리는 동안 장면과 카메라는 계속 표시한다. */
export default function CloudEffect({ position }) {
  return (
    <Suspense fallback={null}>
      <AnimatedCloud position={position} />
    </Suspense>
  );
}

/** 텍스처가 준비되면 지정한 위치에서 구름을 펼친다. */
function AnimatedCloud({ position = [0, 0, 0] }) {
  const cloudRef = useRef();

  useEffect(() => {
    if (cloudRef.current) {
      // 중심에서 커지게 하기 위해 초기 스케일을 0으로 설정
      cloudRef.current.scale.set(0, 0, 0);

      // gsap으로 스케일 애니메이션
      gsap.to(cloudRef.current.scale, {
        x: 1,
        y: 1,
        z: 1,
        duration: 1,
        ease: "power2.out",
      });
      cloudRef.current.raycast = () => null;
      cloudRef.current.renderOrder = 999;

      if (cloudRef.current.material) {
        cloudRef.current.material.depthWrite = false;
        cloudRef.current.material.transparent = true;
      }
    }
  }, []);

  return (
    <group position={position}>
      <Cloud
        ref={cloudRef}
        position-x={0}
        position-z={3}
        opacity={2}
        speed={0.01}
        width={0.1}
        height={0.1}
        depth={0.2}
        segments={1}
        color="white"
        depthWrite={false}
        blending={AdditiveBlending}
      />
    </group>
  );
}
