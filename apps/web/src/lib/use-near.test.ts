import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useNear } from "./use-near";

let notify: (isIntersecting: boolean) => void;
const observe = vi.fn();
const disconnect = vi.fn();
let rootMargin: string | undefined;

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void, options?: { rootMargin?: string }) {
        notify = (isIntersecting) => callback([{ isIntersecting }]);
        rootMargin = options?.rootMargin;
      }
      observe = observe;
      disconnect = disconnect;
    },
  );
});
afterEach(() => vi.unstubAllGlobals());

const element = document.createElement("div");
const ref = { current: element };

describe("useNear", () => {
  it("observes the element with the given margin and starts false", () => {
    const { result } = renderHook(() => useNear(ref, "200px"));
    expect(result.current).toBe(false);
    expect(observe).toHaveBeenCalledWith(element);
    expect(rootMargin).toBe("200px");
  });

  it("turns true once the element is near, stays true and stops observing", () => {
    const { result } = renderHook(() => useNear(ref, "0px"));
    act(() => notify(false));
    expect(result.current).toBe(false);
    act(() => notify(true));
    expect(result.current).toBe(true);
    expect(disconnect).toHaveBeenCalled();
    act(() => notify(false));
    expect(result.current).toBe(true);
  });

  it("disconnects when unmounted", () => {
    renderHook(() => useNear(ref, "0px")).unmount();
    expect(disconnect).toHaveBeenCalled();
  });

  it("does nothing without an element", () => {
    renderHook(() => useNear({ current: null }, "0px"));
    expect(observe).not.toHaveBeenCalled();
  });
});
