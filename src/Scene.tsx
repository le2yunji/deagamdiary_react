import { Canvas } from "@react-three/fiber";
import { useEffect, type ComponentProps } from "react";
import SceneContent from "./SceneContent";
import { shouldPreventPageScroll } from "./utils/keyboard";

type SceneProps = ComponentProps<typeof SceneContent>;

/** 3D 화면을 만들고 장면 상태와 준비 알림을 연결한다. */
export const Scene = (props: SceneProps) => {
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
      shadows
      dpr={[1, 1.5]}
      gl={{ preserveDrawingBuffer: false, powerPreference: "high-performance" }}
    >
      <color attach="background" args={["white"]} />
      <SceneContent {...props} />
    </Canvas>
  );
};
