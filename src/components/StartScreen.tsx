import { useEffect, useRef, useState } from "react";
import { getAssetUrl } from "../utils/assetUrl";

const START_WEBM_URL = getAssetUrl("/assets/video/start.webm");
const START_MP4_URL = getAssetUrl("/assets/video/start.mp4");

type StartScreenProps = {
  sceneReady: boolean;
  onIntroStart: () => void;
  onEnter: () => void;
};

type StartPhase = "waiting" | "playing" | "ready";

/** 시작 영상을 재생하고 영상 재생 시간과 3D 준비 상태에 맞춰 입장 버튼을 표시한다. */
export default function StartScreen({
  sceneReady,
  onIntroStart,
  onEnter,
}: StartScreenProps) {
  const [phase, setPhase] = useState<StartPhase>("waiting");
  const videoRef = useRef<HTMLVideoElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    return () => clearTimeout(timerRef.current);
  }, []);

  /** 사용자 클릭으로 영상을 재생하고 입장 버튼 타이머를 시작한다. */
  const handleIntroStart = () => {
    const video = videoRef.current;
    if (!video) return;

    setPhase("playing");
    onIntroStart();

    video.muted = false;
    video.volume = 1;
    void video.play().catch((error) => {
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
        <video id="start-video" ref={videoRef} loop playsInline>
          <source src={START_WEBM_URL} type="video/webm" />
          <source src={START_MP4_URL} type="video/mp4" />
        </video>

        {phase === "ready" && !sceneReady && (
          <p className="start-scene-status" role="status">
            3D 장면 준비 중…
          </p>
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
