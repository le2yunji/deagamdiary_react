import { Canvas, useThree } from "@react-three/fiber";
import { useEffect, type ComponentProps } from "react";
import SceneContent from "./SceneContent";
import { shouldPreventPageScroll } from "./utils/keyboard";

type SceneProps = ComponentProps<typeof SceneContent> & {
  introVisible: boolean;
};

const INTRO_FRAME_INTERVAL_MS = 1000 / 15;

/** 시작 영상 뒤의 숨은 장면을 낮은 빈도로 갱신해 첫 입장 전에 렌더링 작업을 분산한다. */
function IntroFramePacer() {
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    const timer = setInterval(invalidate, INTRO_FRAME_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [invalidate]);

  return null;
}

/** 시작 영상 동안 3D 그리기 빈도를 낮추고, 입장하면 연속 렌더링한다. */
export const Scene = ({ introVisible, ...props }: SceneProps) => {
  useEffect(() => {
    /** 이동 키를 누를 때 브라우저가 페이지까지 스크롤하지 않도록 막는다. */
    const handleKeyDown = (event: KeyboardEvent) => {
      if (shouldPreventPageScroll(event.key)) {
        event.preventDefault();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <Canvas
      frameloop={introVisible ? "demand" : "always"}
      shadows
      dpr={[1, 1.5]}
      gl={{ preserveDrawingBuffer: false, powerPreference: "high-performance" }}
    >
      {introVisible && <IntroFramePacer />}
      <color attach="background" args={["white"]} />
      <SceneContent {...props} />
    </Canvas>
  );
};
