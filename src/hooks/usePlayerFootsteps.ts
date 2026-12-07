import { useCallback, useEffect, useRef, type RefObject } from "react";
import { gsap } from "gsap";
import {
  Audio,
  AudioListener,
  AudioLoader,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  type Camera,
  type Scene,
  type Texture,
} from "three";
import { getAssetUrl } from "../utils/assetUrl";

const FOOTPRINT_URL = getAssetUrl("/assets/images/footprint.webp");
const STEP_SOUND_URL = getAssetUrl("/assets/audio/walk_sound.mp3");
const MAX_FOOTPRINTS = 20;
const STEP_DISTANCE = 1.2;
const SOUND_INTERVAL_MS = 200;

/** 발자국과 발소리를 재사용하고 플레이어가 사라질 때 소유한 자원을 해제한다. */
export default function usePlayerFootsteps(
  scene: Scene,
  cameraRef: RefObject<Camera | null | undefined>,
) {
  const recordRef = useRef<((position: Vector3, angle: number) => void) | null>(null);

  useEffect(() => {
    const geometry = new PlaneGeometry(0.6, 0.6);
    const pool: Mesh<PlaneGeometry, MeshBasicMaterial>[] = [];
    const lastPosition = new Vector3();
    let nextSlot = 0;
    let side = -1;
    let lastSoundAt = 0;
    let active = true;
    let texture: Texture | undefined;
    let textureReady = false;
    let listener: AudioListener | undefined;
    let sound: Audio | undefined;

    /** 첫 발자국에 맞춰 텍스처를 불러오고 준비된 발자국을 표시한다. */
    function getFootprintTexture() {
      if (!texture) {
        texture = new TextureLoader().load(
          FOOTPRINT_URL,
          () => {
            if (!active) return;
            textureReady = true;
            for (const mesh of pool) {
              if (mesh.parent) mesh.visible = true;
            }
          },
          undefined,
          (error) => {
            if (active) console.warn("Footprint texture load failed:", error);
          },
        );
        texture.colorSpace = SRGBColorSpace;
      }
      return texture;
    }

    /** 발소리 버퍼와 재생기를 첫 요청에서 준비해 다음 발걸음에도 사용한다. */
    function playStepSound() {
      if (sound) {
        if (sound.buffer && !sound.isPlaying) {
          sound.disconnect();
          sound.play();
        }
        return;
      }

      const camera = cameraRef.current;
      if (!camera) return;

      listener = new AudioListener();
      camera.add(listener);
      const stepSound = new Audio(listener).setVolume(0.04);
      sound = stepSound;
      new AudioLoader().load(
        STEP_SOUND_URL,
        (buffer) => {
          if (active) stepSound.setBuffer(buffer).play();
        },
        undefined,
        (error) => {
          if (active) console.warn("Footstep audio load failed:", error);
        },
      );
    }

    recordRef.current = (position, angle) => {
      if (lastPosition.distanceToSquared(position) <= STEP_DISTANCE ** 2) return;

      let mesh = pool[nextSlot];
      if (!mesh) {
        const material = new MeshBasicMaterial({
          map: getFootprintTexture(),
          transparent: true,
          depthWrite: false,
        });
        mesh = new Mesh(geometry, material);
        mesh.rotation.x = -Math.PI / 2;
        pool.push(mesh);
      }
      nextSlot = (nextSlot + 1) % MAX_FOOTPRINTS;

      gsap.killTweensOf(mesh.material);
      mesh.material.opacity = 0.8;
      mesh.position.set(
        position.x + Math.cos(angle) * 0.3 * side,
        0.01,
        position.z - Math.sin(angle) * 0.3 * side,
      );
      mesh.visible = textureReady;
      if (!mesh.parent) scene.add(mesh);

      gsap.to(mesh.material, {
        opacity: 0,
        duration: 4,
        ease: "power2.out",
        onComplete: () => {
          mesh.removeFromParent();
        },
      });

      const now = Date.now();
      if (now - lastSoundAt > SOUND_INTERVAL_MS) {
        lastSoundAt = now;
        playStepSound();
      }
      lastPosition.copy(position);
      side *= -1;
    };

    return () => {
      active = false;
      recordRef.current = null;
      for (const mesh of pool) {
        gsap.killTweensOf(mesh.material);
        mesh.removeFromParent();
        mesh.material.dispose();
      }
      geometry.dispose();
      texture?.dispose();

      if (sound?.isPlaying) sound.stop();
      sound?.disconnect();
      sound?.getOutput().disconnect();
      listener?.removeFromParent();
      listener?.getInput().disconnect();
    };
  }, [scene, cameraRef]);

  return useCallback((position: Vector3, angle: number) => {
    recordRef.current?.(position, angle);
  }, []);
}
