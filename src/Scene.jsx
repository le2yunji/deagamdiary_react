import { Canvas } from "@react-three/fiber";
import SceneContent from "./SceneContent";
import { useEffect } from "react";
import { shouldPreventPageScroll } from "./utils/keyboard";

/** 앱의 화면 상태와 콜백을 3D 장면에 전달하고 키보드 스크롤을 막는다. */
export const Scene = ({
  playerRef,
  destination,
  onPlayerArrived,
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
