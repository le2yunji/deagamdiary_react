import { Cloud } from '@react-three/drei';
import type { ThreeElements } from '@react-three/fiber';
import { Suspense, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import type { Group } from 'three';

type CloudEffectProps = Pick<ThreeElements['group'], 'position'>;

/** 구름 텍스처를 기다리는 동안 장면과 카메라는 계속 표시한다. */
export default function CloudEffect({ position }: CloudEffectProps) {
  return (
    <Suspense fallback={null}>
      <AnimatedCloud position={position} />
    </Suspense>
  );
}

/** 텍스처가 준비되면 지정한 위치에서 구름을 펼친다. */
function AnimatedCloud({ position = [0, 0, 0] }: CloudEffectProps) {
  const cloudRef = useRef<Group>(null);

  useEffect(() => {
    const cloud = cloudRef.current;
    if (!cloud) return;

    cloud.scale.set(0, 0, 0);
    gsap.to(cloud.scale, {
      x: 1,
      y: 1,
      z: 1,
      duration: 1,
      ease: "power2.out",
    });
    cloud.raycast = () => null;
    cloud.renderOrder = 999;
  }, []);

  return (
    <group position={position}>
      <Cloud
        ref={cloudRef}
        position-x={0}
        position-z={3}
        opacity={2}
        speed={0.01}
        segments={1}
        color="white"
      />
    </group>
  );
}
