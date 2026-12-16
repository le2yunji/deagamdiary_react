import { useFrame } from "@react-three/fiber";
import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  type Ref,
  type RefObject,
} from "react";
import {
  Vector3,
  type AnimationAction,
  type Camera,
  type Group,
  type Scene,
} from "three";
import { Player } from "./Player";
import useKeyboardControls from "../hooks/useKeyboardControls";
import usePlayerFootsteps from "../hooks/usePlayerFootsteps";
import type { AnimatedSceneModel } from "../sceneModels";
import { getPlayerMovementStep } from "../utils/playerMovement";

export type PlayerHandle = Pick<Group, "position" | "scale" | "visible"> & {
  animations: AnimatedSceneModel["actions"] | null;
};

type PlayerControllerProps = {
  ref?: Ref<PlayerHandle>;
  destination: Vector3 | null;
  cameraRef: RefObject<Camera | null | undefined>;
  disableMovement?: boolean;
  scene: Scene;
};

type DirectionState = ReturnType<typeof useKeyboardControls>["current"];
type MovementInput = "none" | "keyboard" | "mouse";

/** 플레이어 이동·애니메이션·카메라 추적·발자국 효과를 함께 제어한다. */
export default function PlayerController({
  ref,
  destination,
  cameraRef,
  disableMovement = false,
  scene,
}: PlayerControllerProps) {
  const playerRef = useRef<Group>(null);
  const loadedPlayerRef = useRef<AnimatedSceneModel>(null);
  const cameraOffset = new Vector3(1, 3, 5);
  const isMovingRef = useRef(false);
  const currentActionRef = useRef<AnimationAction | null>(null);
  const lastInputRef = useRef<MovementInput>("none");
  const prevDestinationRef = useRef<Vector3 | null>(null);

  const leaveFootprint = usePlayerFootsteps(scene, cameraRef);

  useImperativeHandle<PlayerHandle | null, PlayerHandle | null>(ref, () => {
    const player = playerRef.current;
    if (!player) return null;
    return { ...player, animations: null };
  });

  useEffect(() => {
    if (playerRef.current) {
      playerRef.current.traverse((child) => {
        if ("isMesh" in child && child.isMesh) child.castShadow = true;
      });
    }
  }, []);

  /** 준비된 모델과 이동 애니메이션을 함께 보관해 그 모델에만 재생을 적용한다. */
  const handlePlayerLoaded = useCallback((model: AnimatedSceneModel) => {
    loadedPlayerRef.current = model;
  }, []);

  /** 방향키가 눌리면 이동 입력을 키보드로 전환한다. */
  const handleDirectionChange = useCallback((dir: DirectionState) => {
    const isKeyPressed = Object.values(dir).some(Boolean);
    if (isKeyPressed) lastInputRef.current = "keyboard";
  }, []);
  const directionRef = useKeyboardControls(handleDirectionChange);

  useEffect(() => {
    const changed =
      destination &&
      (!prevDestinationRef.current ||
        destination.x !== prevDestinationRef.current.x ||
        destination.z !== prevDestinationRef.current.z);

    if (changed) {
      lastInputRef.current = "mouse";
      prevDestinationRef.current = destination;
    }
  }, [destination]);

  /** 모델에 연결된 이동 애니메이션으로 부드럽게 전환한다. */
  const playAnimation = (player: Group, name: "Walk" | "Idle") => {
    const model = loadedPlayerRef.current;
    if (model?.ref !== player) return;

    const action = model.actions[name];
    if (!action) return;

    if (currentActionRef.current !== action) {
      currentActionRef.current?.fadeOut(0.3);
      action.timeScale = 2;
      action.reset().fadeIn(0.3).play();
      currentActionRef.current = action;
    }
  };

  useFrame((_, delta) => {
    if (!playerRef.current || !cameraRef.current) return;

    const movementStep = getPlayerMovementStep(delta);
    if (movementStep === 0) return;

    const player = playerRef.current;
    const playerPos = player.position;
    const dir = directionRef.current;
    const moveVec = new Vector3();

    if (!disableMovement) {
      if (dir.forward) moveVec.z -= 1;
      if (dir.backward) moveVec.z += 1;
      if (dir.left) moveVec.x -= 1;
      if (dir.right) moveVec.x += 1;
    }

    const hasMoved = moveVec.length() > 0;

    if (hasMoved) {
      moveVec.normalize().multiplyScalar(movementStep);
      playerPos.add(moveVec);

      playerPos.x = Math.max(-150, Math.min(150, playerPos.x));
      playerPos.z = Math.max(-150, Math.min(150, playerPos.z));

      const angle = Math.atan2(moveVec.z, moveVec.x);
      player.rotation.y = -angle - Math.PI / 2;
      leaveFootprint(player.position, player.rotation.y);
      playAnimation(player, "Walk");
      isMovingRef.current = true;
    } else if (
      destination &&
      lastInputRef.current !== "keyboard" &&
      !disableMovement
    ) {
      const dx = destination.x - playerPos.x;
      const dz = destination.z - playerPos.z;
      const distance = Math.sqrt(dx * dx + dz * dz);

      if (distance < 0.1) {
        playAnimation(player, "Idle");
        isMovingRef.current = false;
      } else {
        const angle = Math.atan2(dz, dx);

        if (distance <= movementStep) {
          playerPos.x = destination.x;
          playerPos.z = destination.z;
        } else {
          playerPos.x += Math.cos(angle) * movementStep;
          playerPos.z += Math.sin(angle) * movementStep;
        }

        playerPos.x = Math.max(-150, Math.min(150, playerPos.x));
        playerPos.z = Math.max(-150, Math.min(150, playerPos.z));

        player.rotation.y = -angle - Math.PI / 2;
        leaveFootprint(player.position, player.rotation.y);
        playAnimation(player, "Walk");
        isMovingRef.current = true;
      }
    } else {
      if (isMovingRef.current) {
        playAnimation(player, "Idle");
        isMovingRef.current = false;
      }
    }

    const camPos = playerPos.clone().add(cameraOffset);
    cameraRef.current.position.lerp(camPos, 0.1);
    cameraRef.current.lookAt(playerPos);
  });

  return <Player ref={playerRef} onLoaded={handlePlayerLoaded} />;
}
