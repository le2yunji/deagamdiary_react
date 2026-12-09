import {
  Mesh,
  Texture,
  type Object3D,
  type WebGLRenderer,
} from "three";

const jobs = new WeakMap<WebGLRenderer, Promise<void>>();

/** 다음 프레임에 GPU 작업을 넘기고, 인트로가 끝나면 예약을 해제한다. */
export function waitForWarmupFrame(signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();

    /** 취소된 프레임의 콜백이 큐를 계속 기다리게 하지 않는다. */
    const handleAbort = () => {
      cancelAnimationFrame(frame);
      reject(signal.reason);
    };

    const frame = requestAnimationFrame(() => {
      signal.removeEventListener("abort", handleAbort);
      resolve();
    });

    signal.addEventListener("abort", handleAbort, { once: true });
  });
}

/** 모델의 텍스처를 프레임마다 하나씩 올려 첫 렌더링 때의 업로드를 줄인다. */
async function warmModelTextures(
  gl: WebGLRenderer,
  model: Object3D,
  signal: AbortSignal,
) {
  await waitForWarmupFrame(signal);
  signal.throwIfAborted();

  const textures = new Set<Texture>();
  model.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const materials = Array.isArray(object.material)
      ? object.material
      : [object.material];
    for (const material of materials) {
      for (const value of Object.values(material)) {
        if (value instanceof Texture) textures.add(value);
      }
    }
  });

  for (const texture of textures) {
    await waitForWarmupFrame(signal);
    signal.throwIfAborted();
    gl.initTexture(texture);
  }
}

/** 같은 렌더러에서 모델별 텍스처 업로드를 차례로 진행하고 다음 작업의 대기를 풀어 준다. */
export function queueModelWarmup(
  gl: WebGLRenderer,
  models: readonly Object3D[],
  signal: AbortSignal,
) {
  const task = (jobs.get(gl) ?? Promise.resolve()).then(async () => {
    for (const model of models) {
      await warmModelTextures(gl, model, signal);
    }
  });

  jobs.set(gl, task.catch(() => {}));
  return task;
}
