import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Scene } from "./Scene";
import StartScreen from "./components/StartScreen";
import StartGuide from "./components/StartGuide";
import SoundControls from "./components/SoundControls";
import ScenePrompt from "./components/ScenePrompt";
import PosterOverlay from "./components/PosterOverlay";
import type { AlbaPosterName } from "./albaPosters";
import { scenePrompts, type ScenePromptId } from "./scenePrompts";
import { getAssetUrl } from "./utils/assetUrl";

type GuideStep = "hidden" | "preparing" | 1 | 2 | "completed";

type PlayerHandle = Pick<THREE.Object3D, "position" | "scale" | "visible"> & {
  animations: Partial<Record<string, THREE.AnimationAction | null>> | null;
};

/** 시작 흐름과 3D 장면을 연결하고 장면별 자막과 포스터를 표시한다. */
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
  const [visiblePrompts, setVisiblePrompts] = useState<
    Partial<Record<ScenePromptId, boolean>>
  >({});
  const [albaPosters, setAlbaPosters] = useState<{
    selected: AlbaPosterName | null;
  } | null>(null);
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

  /** 각각의 장면이 보낸 표시 상태를 저장해 HTML 자막을 갱신한다. */
  const handlePromptVisibilityChange = useCallback(
    (id: ScenePromptId, visible: boolean) => {
      setVisiblePrompts((previous) => ({ ...previous, [id]: visible }));
    },
    [],
  );

  /** 알바 포스터 선택을 열거나 종료 시 안내와 선택을 함께 닫는다. */
  const handleAlbaPostersActiveChange = useCallback((active: boolean) => {
    setAlbaPosters(active ? { selected: null } : null);
  }, []);

  /** 같은 포스터를 다시 고르면 닫고 다른 포스터를 고르면 선택을 교체한다. */
  const handleSelectAlbaPoster = useCallback((name: AlbaPosterName) => {
    setAlbaPosters((current) =>
      current && { selected: current.selected === name ? null : name },
    );
  }, []);

  /** 선택한 포스터를 닫아 알바 장면의 반응 상태도 함께 갱신한다. */
  const handleCloseAlbaPoster = () => {
    setAlbaPosters((current) => current && { selected: null });
  };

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
          onPromptVisibilityChange={handlePromptVisibilityChange}
          albaPostersActive={albaPosters !== null}
          selectedAlbaPoster={albaPosters?.selected ?? null}
          onSelectAlbaPoster={handleSelectAlbaPoster}
          onAlbaPostersActiveChange={handleAlbaPostersActiveChange}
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
      {scenePrompts.map(({ id, src, alt }) => (
        <ScenePrompt
          key={id}
          src={src}
          alt={alt}
          visible={visiblePrompts[id] ?? false}
        />
      ))}
      <PosterOverlay
        showHint={albaPosters !== null}
        selectedPoster={albaPosters?.selected ?? null}
        onClose={handleCloseAlbaPoster}
      />
    </>
  );
}
