import {
  Children,
  Component,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { SceneLoadingContext } from "../sceneLoading";
import type { ScenePromptId } from "../scenePrompts";

type SceneModelBoundaryProps = {
  sceneId: ScenePromptId;
  children: ReactElement | ReactElement[];
};

/** 모델 묶음을 따로 요청하고 준비된 묶음의 수를 화면에 전달한다. */
export default function SceneModelBoundary({ sceneId, children }: SceneModelBoundaryProps) {
  const reportStatus = useContext(SceneLoadingContext);
  const [readyParts, setReadyParts] = useState<ReadonlySet<number>>(() => new Set());
  const [failed, setFailed] = useState(false);
  const total = Children.count(children);

  /** 이미 준비된 묶음은 다시 마운트돼도 한 번만 집계한다. */
  const markReady = useCallback((part: number) => {
    setReadyParts((previous) =>
      previous.has(part) ? previous : new Set(previous).add(part),
    );
  }, []);

  useEffect(() => {
    const ready = readyParts.size;
    reportStatus?.(sceneId, failed ? "failed" : ready < total ? { ready, total } : null);
  }, [reportStatus, sceneId, failed, readyParts, total]);

  useEffect(() => () => reportStatus?.(sceneId, null), [reportStatus, sceneId]);

  return (
    <SceneModelErrorBoundary onFailure={() => setFailed(true)}>
      {Children.map(children, (model, part) => (
        <Suspense fallback={null}>
          <SceneModelReady part={part} onReady={markReady}>
            {model}
          </SceneModelReady>
        </Suspense>
      ))}
    </SceneModelErrorBoundary>
  );
}

type SceneModelReadyProps = {
  part: number;
  onReady: (part: number) => void;
  children: ReactElement;
};

/** Suspense 안의 모델이 실제로 마운트된 뒤 준비 완료를 알린다. */
function SceneModelReady({ part, onReady, children }: SceneModelReadyProps) {
  useEffect(() => onReady(part), [part, onReady]);
  return children;
}

/** 모델 로딩 오류가 나도 나머지 장면과 플레이어 이동을 유지한다. */
class SceneModelErrorBoundary extends Component<
  { children: ReactNode; onFailure: () => void },
  { failed: boolean }
> {
  state = { failed: false };

  /** 로더에서 발생한 오류를 모델 렌더링 중단 상태로 바꾼다. */
  static getDerivedStateFromError() {
    return { failed: true };
  }

  /** 모델 요청 오류를 3D 화면 밖의 상태 표시에도 전달한다. */
  componentDidCatch() {
    this.props.onFailure();
  }

  /** 오류가 난 모델 영역만 비워 나머지 장면을 유지한다. */
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
