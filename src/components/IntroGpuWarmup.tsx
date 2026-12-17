import { useContext, useEffect, type ReactNode, type RefObject } from "react";
import { useThree } from "@react-three/fiber";
import type { Object3D } from "three";
import { IntroWarmupContext, type IntroWarmupScene } from "../introWarmup";
import { queueModelWarmup, waitForWarmupFrame } from "../utils/warmIntroModels";
import SceneModelBoundary from "./SceneModelBoundary";

type WarmupProps = {
  sceneId: IntroWarmupScene;
  modelRefs: readonly RefObject<Object3D | null>[];
  priorityChildren?: ReactNode;
  children: ReactNode;
};

/** 모델이 마운트되면 선택 준비를 시작하고 입장 또는 언마운트 시 작업을 정리한다. */
function PrepareModels({
  sceneId,
  modelRefs,
  introSignal,
}: Pick<WarmupProps, "sceneId" | "modelRefs"> & { introSignal: AbortSignal }) {
  const get = useThree((state) => state.get);

  useEffect(() => {
    if (introSignal.aborted) return;

    const controller = new AbortController();
    const { signal } = controller;

    /** 인트로가 끝날 때 현재 장면의 후속 GPU 명령도 중단한다. */
    const stop = () => controller.abort();
    introSignal.addEventListener("abort", stop, { once: true });

    /** 모든 모델 Ref가 연결되면 현재 게임 카메라로 작업을 예약한다. */
    const prepare = async () => {
      let models: Object3D[];
      do {
        await waitForWarmupFrame(signal);
        signal.throwIfAborted();
        models = modelRefs.flatMap(({ current }) => current ? [current] : []);
      } while (models.length !== modelRefs.length);

      const { gl, scene, camera } = get();
      await queueModelWarmup(gl, scene, camera, models, signal);
    };

    void prepare().catch((error) => {
      if (!signal.aborted) console.warn("Intro GPU warmup failed", sceneId, error);
    });

    return () => {
      introSignal.removeEventListener("abort", stop);
      stop();
    };
  }, [get, introSignal, modelRefs, sceneId]);

  return null;
}

/** 모델 요청과 선택 GPU 준비를 나눠 입장 후에도 장면 모델을 유지한다. */
export default function IntroGpuWarmup({ sceneId, modelRefs, priorityChildren, children }: WarmupProps) {
  const { modelRequestsEnabled, remainingModelRequestsEnabled, signal } = useContext(IntroWarmupContext);

  return (
    <SceneModelBoundary>
      {modelRequestsEnabled && priorityChildren}
      {remainingModelRequestsEnabled && children}
      {modelRequestsEnabled && signal && (
        <PrepareModels sceneId={sceneId} modelRefs={modelRefs} introSignal={signal} />
      )}
    </SceneModelBoundary>
  );
}
