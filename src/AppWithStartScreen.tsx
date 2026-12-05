import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Scene } from "./Scene";
import StartScreen from "./components/StartScreen";
import StartGuide from "./components/StartGuide";
import SoundControls from "./components/SoundControls";
import ScenePrompt from "./components/ScenePrompt";
import { getAssetUrl } from "./utils/assetUrl";

const CAFE_PROMPT_URL = getAssetUrl("/assets/images/cafe_script.png");

type GuideStep = "hidden" | "preparing" | 1 | 2 | "completed";

type PlayerHandle = Pick<THREE.Object3D, "position" | "scale" | "visible"> & {
  animations: Partial<Record<string, THREE.AnimationAction | null>> | null;
};

/** 시작 흐름과 3D 장면을 연결하고 장면의 표시 상태에 따라 HTML 자막을 보여 준다. */
export default function AppWithStartScreen() {
  const playerRef = useRef<PlayerHandle | null>(null);
  const [destination, setDestination] = useState<THREE.Vector3 | null>(null); // 🎯 목적지 상태
  const [lockCamera, setLockCamera] = useState(false);
  const [showStartScreen, setShowStartScreen] = useState(true);
  const [guideStep, setGuideStep] = useState<GuideStep>("hidden");
  const guideTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [cafePromptVisible, setCafePromptVisible] = useState(false);
  const bgAudioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const bgAudioElement = document.getElementById("bg-audio");
    const bgAudio =
      bgAudioElement instanceof HTMLAudioElement ? bgAudioElement : null;

    const endingVideoElement = document.getElementById("ending-video");
    const endingVideo =
      endingVideoElement instanceof HTMLVideoElement
        ? endingVideoElement
        : null;

    if (endingVideo) {
      endingVideo.addEventListener("play", () => {
        if (bgAudio) {
          bgAudio.pause();
          bgAudio.currentTime = 0;
        }
      });
    }

    return () => clearTimeout(guideTimerRef.current);
  }, []);

  /** 시작 화면을 닫고 감자를 첫 목적지로 이동시킨다. */
  const handleEnter = () => {
    setShowStartScreen(false);
    setLockCamera(true);
    setDestination(new THREE.Vector3(8, 0, -112));

    const bgAudio = bgAudioRef.current;

    if (bgAudio) {
      bgAudio.volume = 0.2;
      void bgAudio.play().catch((error) => {
        console.warn("Background audio playback failed:", error);
      });
    }

    const endingVideo = document.getElementById("ending-video");
    if (endingVideo instanceof HTMLVideoElement) {
      endingVideo.muted = false;
      endingVideo.volume = 0.8;
    }
  };

  /** 첫 목적지에 도착하면 카메라 잠금을 풀고 2초 뒤 안내를 연다. */
  const handlePlayerArrived = useCallback(() => {
    setLockCamera(false);
    clearTimeout(guideTimerRef.current);
    guideTimerRef.current = setTimeout(() => setGuideStep(1), 2000);
  }, []);

  /** 첫 안내를 넘기거나 마지막 안내를 닫고 소리 버튼을 표시한다. */
  const handleGuideNext = () => {
    if (guideStep === 1) {
      setGuideStep(2);
      return;
    }
    setGuideStep("completed");
  };

  return (
    <>
      <audio
        id="bg-audio"
        ref={bgAudioRef}
        src={getAssetUrl("/assets/audio/ending_bgm.mp3")}
        loop
        muted={!soundEnabled}
      />
      <audio
        id="bg-audio2"
        src={getAssetUrl("/assets/audio/gotoend.mp3")}
        loop
        muted={!soundEnabled}
      />
      <div className="scene-wrapper">
        <Scene
          lockCamera={lockCamera}
          guideCompleted={guideStep === "completed"}
          playerRef={playerRef}
          destination={destination}
          setDestination={setDestination}
          onPlayerArrived={handlePlayerArrived}
          onCafePromptVisibilityChange={setCafePromptVisible}
        />
      </div>
      {showStartScreen && (
        <StartScreen
          onIntroStart={() => setGuideStep("preparing")}
          onEnter={handleEnter}
        />
      )}
      {guideStep !== "hidden" && guideStep !== "completed" && (
        <StartGuide step={guideStep} onNext={handleGuideNext} />
      )}
      {guideStep === "completed" && (
        <SoundControls
          enabled={soundEnabled}
          onToggle={() => setSoundEnabled((enabled) => !enabled)}
        />
      )}
      <ScenePrompt
        src={CAFE_PROMPT_URL}
        alt="카페 자막"
        visible={cafePromptVisible}
      />
    </>
  );
}
