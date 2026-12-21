import { useEffect, useRef, useState } from "react";
import { getAssetUrl } from "../utils/assetUrl";

const START_WEBM_URL = getAssetUrl("/assets/video/start.webm");
const START_MP4_URL = getAssetUrl("/assets/video/start-optimized-v1.mp4");
const START_POSTER_URL = `${import.meta.env.BASE_URL}poster.webp`;

type StartScreenProps = {
  sceneReady: boolean;
  onIntroStart: () => void;
  onIntroPlaying: () => void;
  onEnter: () => void;
};

type StartPhase = "waiting" | "playing" | "ready";

/** 영상 프레임을 기다리는 동안 포스터를 보여 주고, 3D 준비에 맞춰 입장 버튼을 표시한다. */
export default function StartScreen({
  sceneReady,
  onIntroStart,
  onIntroPlaying,
  onEnter,
}: StartScreenProps) {
  const [phase, setPhase] = useState<StartPhase>("waiting");
  const [hasVideoFrame, setHasVideoFrame] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const frameCallbackRef = useRef<number | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    return () => {
      clearTimeout(timerRef.current);
      if (frameCallbackRef.current !== null) {
        video?.cancelVideoFrameCallback(frameCallbackRef.current);
        frameCallbackRef.current = null;
      }
    };
  }, []);

  /** 영상이 멈추거나 실패하면 다음 프레임을 기다리는 동안 배경을 포스터로 바꾼다. */
  const handleVideoUnavailable = () => {
    if (frameCallbackRef.current !== null) {
      videoRef.current?.cancelVideoFrameCallback(frameCallbackRef.current);
      frameCallbackRef.current = null;
    }
    setHasVideoFrame(false);
  };

  /** 기존 모델 사전 요청을 시작하고 영상 프레임이 준비되면 포스터를 걷는다. */
  const handleVideoPlaying = () => {
    onIntroPlaying();

    const video = videoRef.current;
    if (!video || frameCallbackRef.current !== null) return;
    if (typeof video.requestVideoFrameCallback !== "function") {
      setHasVideoFrame(true);
      return;
    }

    frameCallbackRef.current = video.requestVideoFrameCallback(() => {
      frameCallbackRef.current = null;
      setHasVideoFrame(true);
    });
  };

  /** 사용자 클릭으로 영상을 재생하고 입장 버튼 타이머를 시작한다. */
  const handleIntroStart = () => {
    const video = videoRef.current;
    if (!video) return;

    setPhase("playing");
    onIntroStart();

    video.muted = false;
    video.volume = 1;
    void video.play().catch((error) => {
      handleVideoUnavailable();
      console.warn("Start video playback failed:", error);
    });

    timerRef.current = setTimeout(() => setPhase("ready"), 11000);
  };

  /** 시작 영상을 멈추고 부모에게 입장 버튼 클릭을 알린다. */
  const handleEnter = () => {
    const video = videoRef.current;
    if (video) {
      video.muted = true;
      video.volume = 0;
      video.pause();
    }

    onEnter();
  };

  return (
    <>
      {phase === "waiting" && (
        <div id="start-screen-button">
          <button
            id="start-screen-btn"
            type="button"
            aria-label="시작 영상 재생"
            onClick={handleIntroStart}
          />
        </div>
      )}

      <div id="start-screen">
        <video
          id="start-video"
          ref={videoRef}
          loop
          playsInline
          onPlaying={handleVideoPlaying}
          onWaiting={handleVideoUnavailable}
          onError={handleVideoUnavailable}
        >
          <source src={START_WEBM_URL} type="video/webm" />
          <source src={START_MP4_URL} type="video/mp4" />
        </video>

        {phase !== "waiting" && !hasVideoFrame && (
          <img id="start-video-poster" src={START_POSTER_URL} alt="" decoding="async" />
        )}

        {phase === "ready" && sceneReady && (
          <button
            id="start-button"
            className="blinking"
            type="button"
            aria-label="감자 만나기"
            onClick={handleEnter}
          />
        )}
      </div>
    </>
  );
}
