import assert from "node:assert/strict";
import test from "node:test";
import { analyzeCanvasCenter, describeLighting } from "../src/lib/color-analyzer.ts";

function createMockCanvas(r: number, g: number, b: number) {
  const pixels = new Uint8ClampedArray(64 * 64 * 4);
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = r;
    pixels[i + 1] = g;
    pixels[i + 2] = b;
    pixels[i + 3] = 255;
  }
  return {
    width: 64,
    height: 64,
    getContext: () => ({
      getImageData: (_x: number, _y: number, w: number, h: number) => ({
        data: pixels.subarray(0, w * h * 4),
      }),
    }),
  } as unknown as HTMLCanvasElement;
}

test("analyzeCanvasCenter identifies Navy Blue accurately", () => {
  const reading = analyzeCanvasCenter(createMockCanvas(24, 48, 94));
  assert.equal(reading.nameEn, "Navy Blue");
  assert.equal(reading.nameId, "Biru Dongker");
  assert.equal(reading.hex, "#18305E");
});

test("analyzeCanvasCenter identifies Crisp White and bright lighting", () => {
  const reading = analyzeCanvasCenter(createMockCanvas(246, 246, 248));
  assert.equal(reading.nameEn, "Crisp White");
  assert.equal(reading.brightnessLevel, "bright");
});

test("describeLighting localizes Indonesian and English lighting labels", () => {
  assert.equal(describeLighting("dark", "id"), "pencahayaan sangat gelap");
  assert.equal(describeLighting("well-lit", "en"), "comfortable lighting");
});
