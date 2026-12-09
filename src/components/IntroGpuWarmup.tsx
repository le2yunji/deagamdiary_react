import { useContext, useRef, type ReactNode, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  Light,
  Mesh,
  OrthographicCamera,
  Texture,
  Vector3,
  WebGLRenderTarget,
  type Object3D,
  type Scene,
  type WebGLRenderer,
} from "three";
import { IntroWarmupContext, type IntroWarmupScene } from "../introWarmup";
import SceneModelBoundary from "./SceneModelBoundary";

const WARMUP_LAYER = 31;
const jobs = new WeakMap<WebGLRenderer, Promise<void>>();

type WarmupProps = {
  sceneId: IntroWarmupScene;
  modelRefs: readonly RefObject<Object3D | null>[];
  children: ReactNode;
};

/** 텍스처 업로드를 여러 프레임에 나눠 실행할 틈을 준다. */
function nextFrame() {
  return new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
}

/** 실제 모델을 같은 GPU에서 그리되 결과는 임시 렌더 타깃에 보관한다. */
async function warmModel(gl: WebGLRenderer, scene: Scene, model: Object3D) {
  const camera = new OrthographicCamera(-20, 20, 20, -20, 0.1, 100);
  const focus = model.getWorldPosition(new Vector3());
  camera.position.copy(focus).add(new Vector3(8, 8, 15));
  camera.lookAt(focus);

  await gl.compileAsync(model, camera, scene);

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
    await nextFrame();
    gl.initTexture(texture);
  }

  await nextFrame();

  const target = new WebGLRenderTarget(64, 64);
  const previousTarget = gl.getRenderTarget();
  const scale = model.scale.clone();
  const restore: Array<() => void> = [];

  try {
    try {
      camera.layers.set(WARMUP_LAYER);
      model.scale.setScalar(1);

      model.traverse((object) => {
        const { visible, frustumCulled } = object;
        const mask = object.layers.mask;
        restore.push(() => {
          object.layers.mask = mask;
          object.visible = visible;
          object.frustumCulled = frustumCulled;
        });

        object.layers.enable(WARMUP_LAYER);
        object.visible = true;
        object.frustumCulled = false;
      });

      scene.traverse((object) => {
        if (!(object instanceof Light)) return;
        const mask = object.layers.mask;
        restore.push(() => {
          object.layers.mask = mask;
        });
        object.layers.enable(WARMUP_LAYER);
      });

      gl.setRenderTarget(target);
      gl.render(scene, camera);
    } finally {
      gl.setRenderTarget(previousTarget);
      for (const undo of restore.reverse()) undo();
      model.scale.copy(scale);
      model.updateWorldMatrix(true, true);
    }

    await gl.readRenderTargetPixelsAsync(target, 0, 0, 1, 1, new Uint8Array(4));
  } finally {
    target.dispose();
  }
}

/** GLB가 모두 붙으면 같은 렌더러에서 모델을 한 개씩 준비한다. */
function PrepareModels({
  modelRefs,
  onSettled,
}: {
  modelRefs: WarmupProps["modelRefs"];
  onSettled: () => void;
}) {
  const { gl, scene } = useThree();
  const queued = useRef(false);

  useFrame(() => {
    if (queued.current) return;
    const models = modelRefs.flatMap(({ current }) => current ? [current] : []);
    if (models.length !== modelRefs.length) return;

    queued.current = true;

    const task = (jobs.get(gl) ?? Promise.resolve()).then(async () => {
      for (const model of models) {
        await warmModel(gl, scene, model);
      }
    });

    jobs.set(gl, task.catch(() => {}));
    void task.then(onSettled, (error) => {
      console.warn("Intro GPU warmup failed", error);
      onSettled();
    });
  });

  return null;
}

/** 기존 모델 오류 경계를 유지하며 시작 화면에 준비 완료를 알린다. */
export default function IntroGpuWarmup({
  sceneId,
  modelRefs,
  children,
}: WarmupProps) {
  const reportSettled = useContext(IntroWarmupContext);

  /** 이 장면의 준비가 끝나거나 오류로 종료되면 입장 조건을 갱신한다. */
  const handleSettled = () => reportSettled?.(sceneId);

  return (
    <SceneModelBoundary onFailure={handleSettled}>
      {children}
      <PrepareModels modelRefs={modelRefs} onSettled={handleSettled} />
    </SceneModelBoundary>
  );
}
