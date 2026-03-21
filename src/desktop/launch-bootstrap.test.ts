import { basename, dirname, join } from "@tauri-apps/api/path";
import { invoke } from "@tauri-apps/api/core";
import { readFile, writeFile } from "@tauri-apps/plugin-fs";
import { openPath } from "@tauri-apps/plugin-opener";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { runDesktopLaunchBootstrap } from "./launch-bootstrap";

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(),
}));

vi.mock("@tauri-apps/plugin-fs", () => ({
  readFile: vi.fn(),
  writeFile: vi.fn(),
}));

vi.mock("@tauri-apps/plugin-opener", () => ({
  openPath: vi.fn(),
}));

vi.mock("@tauri-apps/api/path", () => ({
  basename: vi.fn(async (p: string) => p.replace(/^.*[/\\]/, "") || p),
  dirname: vi.fn(async (p: string) => {
    const m = p.match(/^(.*)[/\\][^/\\]+$/);
    return m?.[1] ?? ".";
  }),
  join: vi.fn(async (...parts: string[]) => parts.join("\\")),
}));

const csvUtf8 = new TextEncoder().encode("h1,h2\n1,2\n");

describe("runDesktopLaunchBootstrap", () => {
  beforeEach(() => {
    vi.mocked(invoke).mockReset();
    vi.mocked(readFile).mockReset();
    vi.mocked(writeFile).mockReset();
    vi.mocked(openPath).mockReset();
    vi.mocked(basename).mockImplementation(async (p: string) => p.replace(/^.*[/\\]/, "") || p);
    vi.mocked(dirname).mockImplementation(async (p: string) => {
      const m = p.match(/^(.*)[/\\][^/\\]+$/);
      return m?.[1] ?? ".";
    });
    vi.mocked(join).mockImplementation(async (...parts: string[]) => parts.join("\\"));
  });

  it("returns skipped when there are no launch paths", async () => {
    vi.mocked(invoke).mockImplementation(async (cmd: string) => {
      if (cmd === "get_launch_paths") return [];
      if (cmd === "get_drop_launch_mode") return "openExcel";
      throw new Error(`unexpected invoke: ${cmd}`);
    });

    const r = await runDesktopLaunchBootstrap();
    expect(r).toEqual({ status: "skipped" });
    expect(readFile).not.toHaveBeenCalled();
  });

  it("openExcel: writes xlsx and opens when all paths succeed", async () => {
    vi.mocked(invoke).mockImplementation(async (cmd: string) => {
      if (cmd === "get_launch_paths") return ["C:\\data\\f.csv"];
      if (cmd === "get_drop_launch_mode") return "openExcel";
      throw new Error(`unexpected invoke: ${cmd}`);
    });
    vi.mocked(readFile).mockResolvedValueOnce(csvUtf8);

    const r = await runDesktopLaunchBootstrap();
    expect(r.status).toBe("opened");
    if (r.status === "opened") {
      expect(r.savedPaths).toEqual(["C:\\data\\f.xlsx"]);
    }
    expect(writeFile).toHaveBeenCalledTimes(1);
    expect(openPath).toHaveBeenCalledWith("C:\\data\\f.xlsx");
  });

  it("openConverter: loads preview without write or openPath", async () => {
    vi.mocked(invoke).mockImplementation(async (cmd: string) => {
      if (cmd === "get_launch_paths") return ["C:\\data\\f.csv"];
      if (cmd === "get_drop_launch_mode") return "openConverter";
      throw new Error(`unexpected invoke: ${cmd}`);
    });
    vi.mocked(readFile).mockResolvedValueOnce(csvUtf8);

    const r = await runDesktopLaunchBootstrap();
    expect(r.status).toBe("ok");
    if (r.status === "ok") {
      expect(r.savedPaths).toEqual([]);
      expect(r.previewFile.name).toBe("f.csv");
      expect(r.extraDroppedFiles).toBeUndefined();
    }
    expect(writeFile).not.toHaveBeenCalled();
    expect(openPath).not.toHaveBeenCalled();
  });

  it("openConverter: first path wins and reports extra drops", async () => {
    vi.mocked(invoke).mockImplementation(async (cmd: string) => {
      if (cmd === "get_launch_paths") return ["C:\\a\\one.csv", "C:\\a\\two.csv"];
      if (cmd === "get_drop_launch_mode") return "openConverter";
      throw new Error(`unexpected invoke: ${cmd}`);
    });
    vi.mocked(readFile)
      .mockResolvedValueOnce(csvUtf8)
      .mockResolvedValueOnce(csvUtf8);

    const r = await runDesktopLaunchBootstrap();
    expect(r.status).toBe("ok");
    if (r.status === "ok") {
      expect(r.extraDroppedFiles).toBe(1);
      expect(r.failureMessages.some((m) => m.includes("skipped"))).toBe(true);
    }
  });

  it("treats unknown drop mode as openExcel", async () => {
    vi.mocked(invoke).mockImplementation(async (cmd: string) => {
      if (cmd === "get_launch_paths") return ["C:\\data\\f.csv"];
      if (cmd === "get_drop_launch_mode") return "garbage";
      throw new Error(`unexpected invoke: ${cmd}`);
    });
    vi.mocked(readFile).mockResolvedValueOnce(csvUtf8);

    const r = await runDesktopLaunchBootstrap();
    expect(r.status).toBe("opened");
    expect(writeFile).toHaveBeenCalled();
    expect(openPath).toHaveBeenCalled();
  });
});
