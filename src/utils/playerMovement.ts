const SPEED_PER_SECOND = 15;
const MAX_DELTA_SECONDS = 0.05;

/** 직전 프레임부터 흐른 시간으로 이동 거리를 계산하고 탭 복귀 때의 급이동을 막는다. */
export function getPlayerMovementStep(delta: number): number {
  const elapsed = Math.max(0, Math.min(delta, MAX_DELTA_SECONDS));
  return SPEED_PER_SECOND * elapsed;
}
