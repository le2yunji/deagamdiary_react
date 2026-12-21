import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { preload } from "react-dom";
import * as THREE from "three";
import type { PlayerHandle } from "./components/PlayerController";
import { BAKERY_BACKGROUND_MODEL_URL, IntroWarmupContext, type IntroPriorityModel } from "./introWarmup";
import StartScreen from "./components/StartScreen";
import StartGuide from "./components/StartGuide";
import SoundControls from "./components/SoundControls";
import ScenePrompt from "./components/ScenePrompt";
import PosterOverlay from "./components/PosterOverlay";
import EndingScreen from "./components/EndingScreen";
import { useEndingSequence } from "./hooks/useEndingSequence";
import type { AlbaPosterName } from "./albaPosters";
import type { BackgroundMusicAction } from "./sceneControls";
import { scenePrompts, type ScenePromptId } from "./scenePrompts";
import { getAssetUrl } from "./utils/assetUrl";

/** 시작 영상을 재생할 때 3D 장면과 모델 선로딩 코드를 불러온다. */
const Scene = lazy(() =>
  import("./Scene").then(({ Scene }) => ({ default: Scene })),
);

type GuideStep = "hidden" | "preparing" | 1 | 2 | "completed";

/** 시작 영상과 3D 입장 순서를 조율하고 자막·포스터·엔딩을 표시한다. */
export default function AppWithStartScreen() {
  const playerRef = useRef<PlayerHandle | null>(null);
  const [destination, setDestination] = useState<THREE.Vector3 | null>(null); // 🎯 목적지 상태
  const [lockCamera, setLockCamera] = useState(false);
  const [showStartScreen, setShowStartScreen] = useState(true);
  const [guideStep, setGuideStep] = useState<GuideStep>("hidden");
  const [sceneReady, setSceneReady] = useState(false);
  const [introController, setIntroController] = useState<AbortController | null>(null);
  const [introPlaying, setIntroPlaying] = useState(false);
  const [readyPriorityModels, setReadyPriorityModels] = useState<Partial<Record<IntroPriorityModel, true>>>({});

  /** 먼저 요청한 모델이 연결되면 나머지 모델 요청을 시작할 수 있게 기록한다. */
  const handlePriorityModelReady = useCallback((model: IntroPriorityModel) => {
    setReadyPriorityModels((ready) => ready[model] ? ready : { ...ready, [model]: true });
  }, []);

  const introWarmup = useMemo(() => {
    const modelRequestsEnabled = sceneReady && (introPlaying || !showStartScreen);
    return {
      modelRequestsEnabled,
      remainingModelRequestsEnabled: modelRequestsEnabled
        && (!showStartScreen || Boolean(readyPriorityModels.bakeryGamza && readyPriorityModels.cafe)),
      signal: showStartScreen ? introController?.signal ?? null : null,
      onPriorityModelReady: handlePriorityModelReady,
    };
  }, [handlePriorityModelReady, introController, introPlaying, readyPriorityModels, sceneReady, showStartScreen]);

  useEffect(() => () => introController?.abort(), [introController]);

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
  const endingAudioRef = useRef<HTMLAudioElement>(null);
  const { phase: endingPhase, startEnding } = useEndingSequence();

  useEffect(() => () => clearTimeout(guideTimerRef.current), []);

  useEffect(() => {
    if (endingPhase !== "blackout") return;

    bgAudioRef.current?.pause();
    const endingAudio = endingAudioRef.current;
    if (endingAudio) {
      endingAudio.volume = 0;
      endingAudio.pause();
    }
  }, [endingPhase]);

  /** 에스컬레이터 도착 시 엔딩 영상을 준비하고 배경음악을 전환한다. */
  const handleEndingStart = useCallback(() => {
    startEnding();
    const endingAudio = endingAudioRef.current;
    if (!endingAudio) return;

    endingAudio.volume = 0.15;
    void endingAudio.play()
      .then(() => bgAudioRef.current?.pause())
      .catch((error) => {
        console.warn("Ending BGM playback failed:", error);
      });
  }, [startEnding]);

  /** 영상이 재생되면 기존 배경음악의 재생 위치를 초기화한다. */
  const handleEndingVideoPlay = () => {
    const audio = bgAudioRef.current;
    if (!audio) return;

    audio.pause();
    audio.currentTime = 0;
  };

  /** 장면이 원하는 배경음악 동작을 앱의 오디오 요소에 적용한다. */
  const handleBackgroundMusicChange = useCallback(
    (action: BackgroundMusicAction) => {
      const audio = bgAudioRef.current;

      switch (action.type) {
        case "play-main":
          if (!audio) return;
          if (action.volume !== undefined) audio.volume = action.volume;
          void audio.play().catch((error) => {
            console.warn("Background audio playback failed:", error);
          });
          return;

        case "pause-main":
          audio?.pause();
          return;

        case "set-main-volume":
          if (audio) audio.volume = action.volume;
          return;

        case "play-ending-track":
          audio?.pause();
          void endingAudioRef.current?.play().catch((error) => {
            console.warn("Ending BGM playback failed:", error);
          });
          return;
      }
    },
    [],
  );

  /** 카메라와 플레이어가 준비되면 첫 입장을 허용한다. */
  const handleSceneReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  /** 영상 재생 요청과 함께 3D 시작 장면을 불러온다. */
  const handleIntroStart = () => {
    setIntroController(new AbortController());
    setGuideStep("preparing");
  };

  /** 영상이 재생되면 빵집 배경 파일을 미리 요청해 3D 장면의 준비 시간과 겹친다. */
  const handleIntroPlaying = () => {
    preload(BAKERY_BACKGROUND_MODEL_URL, {
      as: "fetch",
      crossOrigin: "anonymous",
      fetchPriority: "low",
    });
    setIntroPlaying(true);
  };

  /** 시작 화면을 닫고 감자를 첫 목적지로 이동시킨다. */
  const handleEnter = () => {
    introController?.abort();
    setShowStartScreen(false);
    setLockCamera(true);
    setDestination(new THREE.Vector3(8, 0, -112));

    handleBackgroundMusicChange({ type: "play-main", volume: 0.2 });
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
        ref={bgAudioRef}
        src={getAssetUrl("/assets/audio/ending_bgm.mp3")}
        loop
        muted={!soundEnabled}
      />
      <audio
        ref={endingAudioRef}
        src={getAssetUrl("/assets/audio/gotoend.mp3")}
        loop
        muted={!soundEnabled}
      />
      <div className="scene-wrapper">
        {guideStep !== "hidden" && (
          <IntroWarmupContext value={introWarmup}>
            <Suspense fallback={null}>
              <Scene
                introVisible={showStartScreen}
                lockCamera={lockCamera}
                guideCompleted={guideStep === "completed"}
                playerRef={playerRef}
                destination={destination}
                setDestination={setDestination}
                onPlayerArrived={handlePlayerArrived}
                onSceneReady={handleSceneReady}
                onPromptVisibilityChange={handlePromptVisibilityChange}
                albaPostersActive={albaPosters !== null}
                selectedAlbaPoster={albaPosters?.selected ?? null}
                onSelectAlbaPoster={handleSelectAlbaPoster}
                onAlbaPostersActiveChange={handleAlbaPostersActiveChange}
                onEndingStart={handleEndingStart}
                onBackgroundMusicChange={handleBackgroundMusicChange}
              />
            </Suspense>
          </IntroWarmupContext>
        )}
      </div>
      {showStartScreen && (
        <StartScreen
          sceneReady={sceneReady}
          onIntroStart={handleIntroStart}
          onIntroPlaying={handleIntroPlaying}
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
      <EndingScreen
        phase={endingPhase}
        muted={showStartScreen}
        onPlay={handleEndingVideoPlay}
      />
    </>
  );
}
