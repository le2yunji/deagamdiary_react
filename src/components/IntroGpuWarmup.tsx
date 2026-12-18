import { useContext, useEffect, type ReactNode, type RefObject } from "react";
import { useThree } from "@react-three/fiber";
import type { Object3D } from "three";
import { IntroWarmupContext, type IntroWarmupScene } from "../introWarmup";
import { queueModelWarmup, waitForWarmupFrame, warmTransmissionShaders } from "../utils/warmIntroModels";
import SceneModelBoundary from "./SceneModelBoundary";

type WarmupProps = {
  sceneId: IntroWarmupScene;
  modelRefs: readonly RefObject<Object3D | null>[];
  priorityChildren?: ReactNode;
  children: ReactNode;
  /** 장면 등장 전에 각 모델을 준비하고 영상이 끝나도 남은 준비를 이어간다. */
  onPreparedForReveal?: () => void;
};

/** 모델이 마운트되면 GPU 준비를 예약하고, 등장 대기 장면의 뼈대도 준비한다. */
function PrepareModels({
  sceneId,
  modelRefs,
  introSignal,
  onPreparedForReveal,
}: Pick<WarmupProps, "sceneId" | "modelRefs" | "onPreparedForReveal"> & { introSignal: AbortSignal | null }) {
  const get = useThree((state) => state.get);

  useEffect(() => {
    if (introSignal?.aborted) return;

    const controller = new AbortController();
    const { signal } = controller;

    /** 현재 준비 작업에 새 GPU 명령이 들어가지 않게 한다. */
    const stop = () => controller.abort();
    introSignal?.addEventListener("abort", stop, { once: true });

    /** 준비할 모델 묶음의 Ref가 연결되면 장면의 등장 조건에 맞춰 작업을 예약한다. */
    const prepare = async (refs: WarmupProps["modelRefs"]) => {
      let models: Object3D[];
      do {
        await waitForWarmupFrame(signal);
        signal.throwIfAborted();
        models = refs.flatMap(({ current }) => current ? [current] : []);
      } while (models.length !== refs.length);

      const { gl, scene, camera } = get();
      await queueModelWarmup(gl, scene, camera, models, signal, { prepareSkinning: Boolean(onPreparedForReveal) });
    };

    const batches = onPreparedForReveal ? modelRefs.map((ref) => [ref]) : [modelRefs];
    void Promise.allSettled(batches.map(prepare))
      .then(async (results) => {
        signal.throwIfAborted();

        for (const result of results) {
          if (result.status === "rejected") console.warn("Intro GPU warmup failed", sceneId, result.reason);
        }
        if (onPreparedForReveal) {
          const { gl, scene, camera } = get();
          await warmTransmissionShaders(gl, scene, camera, signal);
        }
      })
      .catch((error) => {
        if (!signal.aborted) console.warn("Intro GPU warmup failed", sceneId, error);
      })
      .finally(() => {
        if (!signal.aborted) onPreparedForReveal?.();
      });

    return () => {
      introSignal?.removeEventListener("abort", stop);
      stop();
    };
  }, [get, introSignal, modelRefs, onPreparedForReveal, sceneId]);

  return null;
}

/** 모델 요청과 선택 GPU 준비를 나눠 입장 후에도 장면 모델을 유지한다. */
export default function IntroGpuWarmup({ sceneId, modelRefs, priorityChildren, children, onPreparedForReveal }: WarmupProps) {
  const { modelRequestsEnabled, remainingModelRequestsEnabled, signal } = useContext(IntroWarmupContext);

  return (
    <SceneModelBoundary>
      {modelRequestsEnabled && priorityChildren}
      {remainingModelRequestsEnabled && children}
      {modelRequestsEnabled && (signal || onPreparedForReveal) && (
        <PrepareModels
          sceneId={sceneId}
          modelRefs={modelRefs}
          introSignal={onPreparedForReveal ? null : signal}
          onPreparedForReveal={onPreparedForReveal}
        />
      )}
    </SceneModelBoundary>
  );
}
