import { Component, type ReactNode } from "react";

/** 모델 로딩 오류가 나도 나머지 장면과 플레이어 이동을 유지한다. */
export default class SceneModelBoundary extends Component<
  { children: ReactNode; onFailure?: () => void },
  { failed: boolean }
> {
  state = { failed: false };

  /** 로더에서 발생한 오류를 모델 렌더링 중단 상태로 바꾼다. */
  static getDerivedStateFromError() {
    return { failed: true };
  }

  /** 모델 오류가 발생하면 입장 준비 단계가 종료되었음을 알린다. */
  componentDidCatch() {
    this.props.onFailure?.();
  }

  /** 오류가 난 모델 영역만 비워 나머지 장면을 유지한다. */
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
