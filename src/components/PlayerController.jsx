import { useFrame } from "@react-three/fiber";
import { useCallback, useEffect, useRef, forwardRef, useImperativeHandle } from "react";
import { Vector3 } from "three";
import { Player } from "./Player";
import useKeyboardControls from "../hooks/useKeyboardControls";
import usePlayerFootsteps from "../hooks/usePlayerFootsteps";
import { getPlayerMovementStep } from "../utils/playerMovement";

/** 플레이어 이동·애니메이션·카메라 추적·발자국 효과를 함께 제어한다. */
const PlayerController = forwardRef(
  ({ destination, cameraRef, disableMovement = false, scene }, ref) => {
    const playerRef = useRef();
    const cameraOffset = new Vector3(1, 3, 5);
    const isMovingRef = useRef(false);
    const currentActionRef = useRef(null);
    const lastInputRef = useRef("none");
    const prevDestinationRef = useRef(null);
    const actionsRef = useRef(null); // 💡 actions를 저장할 ref

    const leaveFootprint = usePlayerFootsteps(scene, cameraRef);

    useImperativeHandle(ref, () => ({
      ...playerRef.current,
      animations: actionsRef.current, // ✅ 안전하게 전달
    }));

    useEffect(() => {
      if (playerRef.current) {
        playerRef.current.traverse((child) => {
          if (child.isMesh) child.castShadow = true;
        });
      }
    }, []);

    /** 방향키가 눌리면 이동 입력을 키보드로 전환한다. */
    const handleDirectionChange = useCallback((dir) => {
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

    const playAnimation = (player, name) => {
      if (!player.animations) return;
      const action = player.animations[name];
      if (!action) return;
      if (currentActionRef.current !== action) {
        currentActionRef.current?.fadeOut(0.3);
        action.timeScale = 2;
        action.reset().fadeIn(0.3).play();
        currentActionRef.current = action;
      }
    };

    return (
      <Player
        ref={playerRef}
        onLoaded={({ actions }) => {
          actionsRef.current = actions; // ✅ actions 저장
        }}
      />
    );
  },
);

export default PlayerController;
