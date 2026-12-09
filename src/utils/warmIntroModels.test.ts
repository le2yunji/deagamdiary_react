import { afterEach, describe, expect, it, vi } from "vitest";
import { Mesh, MeshBasicMaterial, Texture, type WebGLRenderer } from "three";
import { queueModelWarmup, waitForWarmupFrame } from "./warmIntroModels";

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
  it("stops texture uploads on cancellation and lets later work use the renderer", async () => {
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
      setTimeout(() => callback(0), 0),
    );
    vi.stubGlobal("cancelAnimationFrame", clearTimeout);

    const controller = new AbortController();
    const initTexture = vi.fn().mockImplementationOnce(() => controller.abort());
    const compile = vi.fn();
    const renderer = { compile, initTexture } as unknown as WebGLRenderer;
    const firstTexture = new Texture();
    const skippedTexture = new Texture();
    const nextTexture = new Texture();
    const first = new Mesh(undefined, new MeshBasicMaterial({ map: firstTexture }));
    const skipped = new Mesh(undefined, new MeshBasicMaterial({ map: skippedTexture }));
    const next = new Mesh(undefined, new MeshBasicMaterial({ map: nextTexture }));
    first.add(skipped);

    const active = queueModelWarmup(renderer, [first], controller.signal);
    const queued = queueModelWarmup(renderer, [skipped], controller.signal);
    const following = queueModelWarmup(renderer, [next], new AbortController().signal);

    const [activeResult, queuedResult, followingResult] = await Promise.allSettled([active, queued, following]);
    expect(activeResult).toMatchObject({ status: "rejected", reason: { name: "AbortError" } });
    expect(queuedResult).toMatchObject({ status: "rejected", reason: { name: "AbortError" } });
    expect(followingResult).toEqual({ status: "fulfilled", value: undefined });
    expect(initTexture.mock.calls).toEqual([[firstTexture], [nextTexture]]);
    expect(compile).not.toHaveBeenCalled();
  });
});
