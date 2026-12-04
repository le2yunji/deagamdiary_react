import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Scene } from "./Scene";
import StartGuide from "./components/StartGuide";

type GuideStep = "hidden" | "preparing" | 1 | 2 | "completed";

type PlayerHandle = Pick<THREE.Object3D, "position" | "scale" | "visible"> & {
  animations: Partial<Record<string, THREE.AnimationAction | null>> | null;
};

/** 시작 화면 이벤트로 플레이어 목적지와 카메라를 설정하고 가이드 완료를 장면에 알린다. */
export default function AppWithStartScreen() {
  const playerRef = useRef<PlayerHandle | null>(null);
  const [destination, setDestination] = useState<THREE.Vector3 | null>(null); // 🎯 목적지 상태
  const [lockCamera, setLockCamera] = useState(false);
  const [guideStep, setGuideStep] = useState<GuideStep>("hidden");
  const guideTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );

  useEffect(() => {
    const startBtn = document.getElementById("start-button");
    const startScreen = document.getElementById("start-screen");

    const soundStopBtn = document.getElementById("sound-on");
    const soundPlayBtn = document.getElementById("sound-off");

    const bgAudioElement = document.getElementById("bg-audio");
    const bgAudio =
      bgAudioElement instanceof HTMLAudioElement ? bgAudioElement : null;

    const startVideoElement = document.getElementById("start-video");
    const startVideo =
      startVideoElement instanceof HTMLVideoElement ? startVideoElement : null;

    const endingVideoElement = document.getElementById("ending-video");
    const endingVideo =
      endingVideoElement instanceof HTMLVideoElement
        ? endingVideoElement
        : null;

    if (startBtn && startScreen) {
      startBtn.style.display = "none"; // 시작 버튼 없애기

      startBtn.addEventListener("click", () => {
        // 시작 버튼 누르면
        startScreen.style.display = "none"; // 시작 화면 없앰

        if (startVideo) {
          startVideo.muted = true;
          startVideo.volume = 0;
          startVideo.pause();
        }

        setLockCamera(true); // 🔒 카메라 잠금

        // ✅ 감자 이동 목적지를 지금 설정

        setDestination(new THREE.Vector3(8, 0, -112));

        if (bgAudio) {
          bgAudio.volume = 0.2;
          bgAudio.play();
        }

        if (endingVideo) {
          endingVideo.muted = false;
          endingVideo.volume = 0.8;
        }
      });
    }

    if (endingVideo) {
      endingVideo.addEventListener("play", () => {
        if (bgAudio) {
          bgAudio.pause();
          bgAudio.currentTime = 0;
        }
      });
    }

    if (bgAudio && soundStopBtn && soundPlayBtn) {
      soundStopBtn.addEventListener("click", () => {
        bgAudio.pause();
        soundStopBtn.style.display = "none";
        soundPlayBtn.style.display = "block";
      });

      soundPlayBtn.addEventListener("click", () => {
        bgAudio.play();
        soundPlayBtn.style.display = "none";
        soundStopBtn.style.display = "block";
      });
    }

    // 시작 전 버튼
    const beforeStartBtn = document.getElementById("start-screen-btn");
    if (beforeStartBtn) {
      beforeStartBtn.addEventListener("click", () => {
        beforeStartBtn.style.display = "none";
        setGuideStep("preparing");

        if (startVideo) {
          startVideo.muted = false;
          startVideo.volume = 1.0;
          startVideo.play();

          // 영상이 재생된 뒤 시작 버튼을 표시한다.
          setTimeout(() => {
            if (!startBtn) return;
            startBtn.style.display = "block";
            startBtn.classList.add("blinking");
          }, 11000);
        }
      });
    }
    return () => clearTimeout(guideTimerRef.current);
  }, []);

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
    const soundButton = document.getElementById("sound-on");
    if (soundButton) soundButton.style.display = "block";
  };

  return (
    <>
      <div className="scene-wrapper">
        <Scene
          lockCamera={lockCamera}
          guideCompleted={guideStep === "completed"}
          playerRef={playerRef}
          destination={destination}
          setDestination={setDestination}
          onPlayerArrived={handlePlayerArrived}
        />
      </div>

      {guideStep !== "hidden" && guideStep !== "completed" && (
        <StartGuide step={guideStep} onNext={handleGuideNext} />
      )}
    </>
  );
}
