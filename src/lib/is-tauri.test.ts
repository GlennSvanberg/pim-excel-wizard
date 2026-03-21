import { afterEach, describe, expect, it, vi } from "vitest";
import { isTauriApp } from "./is-tauri";

describe("isTauriApp", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete (window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__;
  });

  it("is false when __TAURI_INTERNALS__ is absent", () => {
    expect(isTauriApp()).toBe(false);
  });

  it("is true when __TAURI_INTERNALS__ is present", () => {
    (window as unknown as { __TAURI_INTERNALS__: object }).__TAURI_INTERNALS__ = {};
    expect(isTauriApp()).toBe(true);
  });
});
