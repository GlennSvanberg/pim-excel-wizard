import { describe, expect, it } from "vitest";
import { decodeCsvFileBytes } from "./decode-csv-text";

describe("decodeCsvFileBytes", () => {
  it("decodes UTF-8 including superscript and middle dot", () => {
    const text = "g [m/s²];N·m";
    const bytes = new TextEncoder().encode(text);
    expect(decodeCsvFileBytes(bytes)).toBe(text);
  });

  it("decodes Windows-1252 bytes for ² and ·", () => {
    const bytes = new Uint8Array([
      0x67,
      0x20,
      0x5b,
      0x6d,
      0x2f,
      0x73,
      0xb2, // ² in CP1252
      0x5d,
      0x3b,
      0x4e,
      0xb7, // · in CP1252
      0x6d,
    ]);
    expect(decodeCsvFileBytes(bytes)).toBe("g [m/s²];N·m");
  });

  it("strips UTF-8 BOM and decodes", () => {
    const inner = "a;b";
    const body = new TextEncoder().encode(inner);
    const bytes = new Uint8Array(3 + body.length);
    bytes.set([0xef, 0xbb, 0xbf]);
    bytes.set(body, 3);
    expect(decodeCsvFileBytes(bytes)).toBe(inner);
  });
});
