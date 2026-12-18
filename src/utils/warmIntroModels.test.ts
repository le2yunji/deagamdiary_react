import { afterEach, describe, expect, it, vi } from "vitest";
import { Bone, Camera, Object3D, Scene, Skeleton, SkinnedMesh, WebGLRenderTarget, type WebGLRenderer } from "three";
import { queueModelWarmup, waitForWarmupFrame, warmTransmissionShaders } from "./warmIntroModels";

afterEach(() => vi.unstubAllGlobals());

describe("waitForWarmupFrame", () => {
  it("cancels the reserved callback when the intro is dismissed", async () => {
    const requestFrame = vi.fn(() => 42);
    const cancelFrame = vi.fn();
    vi.stubGlobal("requestAnimationFrame", requestFrame);
    vi.stubGlobal("cancelAnimationFrame", cancelFrame);

    const controller = new AbortController();
    const waiting = waitForWarmupFrame(controller.signal);
    const rejection = expect(waiting).rejects.toHaveProperty("name", "AbortError");

    controller.abort();

    await rejection;
    expect(cancelFrame).toHaveBeenCalledExactlyOnceWith(42);
  });

  it("allows the preparation to continue on a frame", async () => {
    const cancelFrame = vi.fn();
    let onFrame: FrameRequestCallback = () => {};
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      onFrame = callback;
      return 42;
    });
    vi.stubGlobal("cancelAnimationFrame", cancelFrame);

    const controller = new AbortController();
    const waiting = waitForWarmupFrame(controller.signal);
    onFrame(10);
    await expect(waiting).resolves.toBeUndefined();

    controller.abort();
    expect(cancelFrame).not.toHaveBeenCalled();
  });
});

describe("queueModelWarmup", () => {
  it("uploads the shared bone texture before drawing a prepared character", async () => {
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
      setTimeout(() => callback(0), 0),
    );
    vi.stubGlobal("cancelAnimationFrame", clearTimeout);

    const skeleton = new Skeleton([new Bone()]);
    const first = new SkinnedMesh();
    const second = new SkinnedMesh();
    first.skeleton = skeleton;
    second.skeleton = skeleton;
    const model = new Object3D().add(first, second);
    const initTexture = vi.fn();
    const renderer = { compile: vi.fn(), initTexture } as unknown as WebGLRenderer;

    await queueModelWarmup(renderer, new Scene(), new Camera(), [model], new AbortController().signal, {
      prepareSkinning: true,
    });

    expect(skeleton.boneTexture).not.toBeNull();
    expect(initTexture).toHaveBeenCalledExactlyOnceWith(skeleton.boneTexture);
    skeleton.dispose();
  });

  it("cancels pending GPU preparation and lets later work use the renderer", async () => {
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
      setTimeout(() => callback(0), 0),
    );
    vi.stubGlobal("cancelAnimationFrame", clearTimeout);

    const controller = new AbortController();
    const compile = vi.fn().mockImplementationOnce(() => controller.abort());
    const renderer = { compile } as unknown as WebGLRenderer;
    const scene = new Scene();
    const camera = new Camera();
    const first = new Object3D();
    const skipped = new Object3D();
    const next = new Object3D();

    const active = queueModelWarmup(renderer, scene, camera, [first, skipped], controller.signal);
    const queued = queueModelWarmup(renderer, scene, camera, [skipped], controller.signal);
    const following = queueModelWarmup(renderer, scene, camera, [next], new AbortController().signal);

    const [activeResult, queuedResult, followingResult] = await Promise.allSettled([active, queued, following]);
    expect(activeResult).toMatchObject({ status: "rejected", reason: { name: "AbortError" } });
    expect(queuedResult).toMatchObject({ status: "rejected", reason: { name: "AbortError" } });
    expect(followingResult).toEqual({ status: "fulfilled", value: undefined });
    expect(compile.mock.calls).toEqual([[first, camera, scene], [next, camera, scene]]);
  });
});

describe("warmTransmissionShaders", () => {
  it("restores the gameplay render target before waiting for shader compilation", async () => {
    let onFrame: FrameRequestCallback = () => {};
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      onFrame = callback;
      return 42;
    });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());

    const scene = new Scene();
    const camera = new Camera();
    const gameplayTarget = new WebGLRenderTarget();
    let finishCompilation: (result: Object3D) => void = () => {};
    const compilation = new Promise<Object3D>((resolve) => {
      finishCompilation = resolve;
    });
    const setRenderTarget = vi.fn();
    const compileAsync = vi.fn(() => compilation);
    const renderer = {
      getRenderTarget: () => gameplayTarget,
      getActiveCubeFace: () => 1,
      getActiveMipmapLevel: () => 2,
      setRenderTarget,
      compileAsync,
    } as unknown as WebGLRenderer;

    const warming = warmTransmissionShaders(renderer, scene, camera, new AbortController().signal);
    onFrame(16);
    await Promise.resolve();

    expect(compileAsync).toHaveBeenCalledExactlyOnceWith(scene, camera);
    expect(setRenderTarget).toHaveBeenNthCalledWith(1, expect.any(WebGLRenderTarget));
    expect(setRenderTarget).toHaveBeenNthCalledWith(2, gameplayTarget, 1, 2);
    expect(setRenderTarget.mock.calls[0][0]).not.toBe(gameplayTarget);
    finishCompilation(scene);
    await warming;
  });
});
