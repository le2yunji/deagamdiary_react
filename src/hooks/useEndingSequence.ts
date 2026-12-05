import { useCallback, useEffect, useState } from "react";

const transitions = {
  preparing: { next: "blackout", delay: 17000 },
  blackout: { next: "playing", delay: 2000 },
  playing: { next: "fadingOut", delay: 120000 },
  fadingOut: { next: "afterGame", delay: 1500 },
} as const;

export type EndingPhase = "idle" | keyof typeof transitions | "afterGame";

/** 엔딩을 한 번만 시작하고 현재 화면 단계의 전환 타이머를 관리한다. */
export function useEndingSequence() {
  const [phase, setPhase] = useState<EndingPhase>("idle");

  /** 3D 장면이 보내는 엔딩 신호로 영상 준비를 시작한다. */
  const startEnding = useCallback(() => {
    setPhase((current) => (current === "idle" ? "preparing" : current));
  }, []);

  useEffect(() => {
    if (phase === "idle" || phase === "afterGame") return;

    const { next, delay } = transitions[phase];
    const timer = setTimeout(() => setPhase(next), delay);
    return () => clearTimeout(timer);
  }, [phase]);

  return { phase, startEnding };
}
