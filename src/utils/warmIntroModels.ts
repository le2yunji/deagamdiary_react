import {
  Mesh,
  SkinnedMesh,
  Texture,
  WebGLRenderTarget,
  type Camera,
  type Object3D,
  type Scene,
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

/** 게임 카메라의 셰이더와 텍스처를 준비하고, 필요하면 캐릭터의 첫 뼈대 업로드도 앞당긴다. */
async function warmModel(
  gl: WebGLRenderer,
  scene: Scene,
  camera: Camera,
  model: Object3D,
  signal: AbortSignal,
  prepareSkinning: boolean,
) {
  await waitForWarmupFrame(signal);
  signal.throwIfAborted();
  gl.compile(model, camera, scene);
  signal.throwIfAborted();

  const textures = new Set<Texture>();
  model.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    if (prepareSkinning && object instanceof SkinnedMesh) {
      const { skeleton } = object;
      const boneTexture = skeleton.boneTexture ?? skeleton.computeBoneTexture().boneTexture;
      if (boneTexture) textures.add(boneTexture);
    }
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

/** 같은 렌더러에서 선택 모델들을 차례로 준비하고 후속 작업의 진행을 보장한다. */
export function queueModelWarmup(
  gl: WebGLRenderer,
  scene: Scene,
  camera: Camera,
  models: readonly Object3D[],
  signal: AbortSignal,
  { prepareSkinning = false }: { prepareSkinning?: boolean } = {},
) {
  const task = (jobs.get(gl) ?? Promise.resolve()).then(async () => {
    for (const model of models) {
      await warmModel(gl, scene, camera, model, signal, prepareSkinning);
    }
  });

  jobs.set(gl, task.catch(() => {}));
  return task;
}

/** 유리 뒤 배경에 쓰는 별도 셰이더를 준비하고 화면 출력 대상은 같은 프레임에 복원한다. */
export async function warmTransmissionShaders(
  gl: WebGLRenderer,
  scene: Scene,
  camera: Camera,
  signal: AbortSignal,
) {
  await waitForWarmupFrame(signal);
  signal.throwIfAborted();

  const previousTarget = gl.getRenderTarget();
  const previousCubeFace = gl.getActiveCubeFace();
  const previousMipmapLevel = gl.getActiveMipmapLevel();
  const target = new WebGLRenderTarget(1, 1);

  let compilation: Promise<Object3D>;
  try {
    gl.setRenderTarget(target);
    compilation = gl.compileAsync(scene, camera);
  } finally {
    gl.setRenderTarget(previousTarget, previousCubeFace, previousMipmapLevel);
    target.dispose();
  }

  await compilation;
}
