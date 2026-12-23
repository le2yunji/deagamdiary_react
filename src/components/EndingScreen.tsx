import { useEffect, useRef } from "react";
import type { EndingPhase } from "../hooks/useEndingSequence";
import { getAssetUrl } from "../utils/assetUrl";

const ENDING_WEBM_URL = getAssetUrl("/assets/video/ending-optimized-v1.webm");
const ENDING_MP4_URL = getAssetUrl("/assets/video/ending-webm-cut-v1.mp4");
const AFTER_GAME_IMAGE_URL = getAssetUrl("/assets/images/oummt_web.webp");

type EndingScreenProps = {
  phase: EndingPhase;
  muted: boolean;
  onPlay: () => void;
};

/** 엔딩 신호를 받은 뒤 영상과 후일담 이미지를 준비하고 단계에 맞춰 표시한다. */
export default function EndingScreen({ phase, muted, onPlay }: EndingScreenProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const shouldLoad = phase !== "idle";
  const showAfterGame = phase === "afterGame";
  const videoClass = phase === "playing"
    ? "fade-in"
    : phase === "fadingOut"
      ? "fade-out"
      : undefined;
  const isDark = phase === "blackout" || videoClass !== undefined;
  const blackoutOpacity = showAfterGame ? 0.7 : isDark ? 1 : 0;

  useEffect(() => {
    const video = videoRef.current;
    if (!shouldLoad || !video) return;

    video.load();
    return () => video.pause();
  }, [shouldLoad]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (phase === "afterGame") {
      video.pause();
      return;
    }

    if (phase === "playing") {
      video.volume = 0.8;
      void video.play().catch((error) => {
        console.warn("Ending video playback failed:", error);
      });
    }
  }, [phase]);

  return (
    <>
      <div id="blackout-overlay" style={{ opacity: blackoutOpacity }} />
      <div id="ending-screen" className={videoClass}>
        <video
          id="ending-video"
          ref={videoRef}
          muted={muted}
          playsInline
          preload={shouldLoad ? "auto" : "none"}
          onPlay={onPlay}
        >
          <source src={shouldLoad ? ENDING_WEBM_URL : undefined} type="video/webm" />
          <source src={shouldLoad ? ENDING_MP4_URL : undefined} type="video/mp4" />
        </video>
      </div>
      <div
        id="after-game"
        className="after-game scroll-hidden"
        style={{ display: showAfterGame ? "block" : "none" }}
      >
        {shouldLoad && <img src={AFTER_GAME_IMAGE_URL} alt="비하인드 미니 웹" />}
      </div>
    </>
  );
}
