import { useCallback, useState, type ReactNode } from "react";
import { SceneLoadingContext, type SceneLoadStatus } from "../sceneLoading";
import { scenePrompts, type ScenePromptId } from "../scenePrompts";

type SceneLoadingProps = {
  children: ReactNode;
  enabled: boolean;
  visiblePrompts: Partial<Record<ScenePromptId, boolean>>;
};

/** Canvas의 모델 준비 상태를 받아 가까운 장면의 진행률을 HTML로 보여 준다. */
export default function SceneLoading({
  children,
  enabled,
  visiblePrompts,
}: SceneLoadingProps) {
  const [statuses, setStatuses] = useState<
    Partial<Record<ScenePromptId, SceneLoadStatus | null>>
  >({});

  /** 장면별 상태를 보관해 다른 장면의 로딩과 섞이지 않게 한다. */
  const reportStatus = useCallback(
    (id: ScenePromptId, status: SceneLoadStatus | null) => {
      setStatuses((previous) =>
        (previous[id] ?? null) === status ? previous : { ...previous, [id]: status },
      );
    },
    [],
  );

  return (
    <SceneLoadingContext value={reportStatus}>
      {children}
      <div className="scene-loading-status" role="status">
        {enabled && scenePrompts.map(({ id, label }) => {
          const status = statuses[id];
          if (!visiblePrompts[id] || !status) return null;

          return (
            <p key={id}>
              {status === "failed" ? (
                `${label} 장면을 불러오지 못했어요.`
              ) : (
                <>
                  <span>{label} 준비 중 · {status.ready}/{status.total}</span>
                  <progress
                    aria-label={`${label} 모델 준비`}
                    value={status.ready}
                    max={status.total}
                  />
                </>
              )}
            </p>
          );
        })}
      </div>
    </SceneLoadingContext>
  );
}
