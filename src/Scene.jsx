import { Canvas } from "@react-three/fiber";
import SceneContent from "./SceneContent";
import { useEffect } from "react";
import { shouldPreventPageScroll } from "./utils/keyboard";

/** 3D 화면을 만들고 장면 상태와 준비 알림을 연결한다. */
export const Scene = ({
  playerRef,
  destination,
  onPlayerArrived,
  onSceneReady,
  setDestination,
  lockCamera,
  guideCompleted,
  onPromptVisibilityChange,
  albaPostersActive,
  selectedAlbaPoster,
  onSelectAlbaPoster,
  onAlbaPostersActiveChange,
  onEndingStart,
  onBackgroundMusicChange,
}) => {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (shouldPreventPageScroll(e.key)) {
        e.preventDefault(); // ⛔️ 키보드 스크롤 막기
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      gl={{ preserveDrawingBuffer: false, powerPreference: "high-performance" }}
    >
      <color attach="background" args={["white"]} />
      <SceneContent
        playerRef={playerRef}
        destination={destination}
        setDestination={setDestination}
        onPlayerArrived={onPlayerArrived}
        onSceneReady={onSceneReady}
        lockCamera={lockCamera}
        guideCompleted={guideCompleted}
        onPromptVisibilityChange={onPromptVisibilityChange}
        albaPostersActive={albaPostersActive}
        selectedAlbaPoster={selectedAlbaPoster}
        onSelectAlbaPoster={onSelectAlbaPoster}
        onAlbaPostersActiveChange={onAlbaPostersActiveChange}
        onEndingStart={onEndingStart}
        onBackgroundMusicChange={onBackgroundMusicChange}
      />
    </Canvas>
  );
};
