import { describe, expect, it } from "vitest";
import { contrastRatio, hexToHsv, hsvToHex, normalizeHex, readableOn, suggestColor } from "./color";

describe("conversión de color", () => {
  it.each(["#000000", "#ffffff", "#ff0000", "#00ff00", "#0000ff", "#a04a2c", "#4f5f8a", "#808080"])("%s ida y vuelta", (hex) => {
    expect(hsvToHex(hexToHsv(hex))).toBe(hex);
  });

  it("normaliza lo escrito a mano y rechaza lo que no es un color", () => {
    expect(normalizeHex(" A04A2C ")).toBe("#a04a2c");
    expect(normalizeHex("#abc")).toBe("#aabbcc");
    expect(normalizeHex("rojo")).toBeNull();
    expect(normalizeHex("#12345")).toBeNull();
  });
});

describe("contraste", () => {
  it("el ícono se lee (≥ 4.3:1) sobre cualquier color de la rueda", () => {
    for (let h = 0; h < 360; h += 15) {
      for (const s of [0, 0.5, 1]) {
        for (const v of [0, 0.25, 0.5, 0.75, 1]) {
          const hex = hsvToHex({ h, s, v });
          expect(contrastRatio(hex, readableOn(hex)), hex).toBeGreaterThanOrEqual(4.3);
        }
      }
    }
  });
});

describe("suggestColor", () => {
  it("propone un tono lejos de los usados", () => {
    const used = ["#ff0000", "#00ff00", null];
    const hue = hexToHsv(suggestColor(used)).h;
    for (const other of [0, 120]) {
      const distance = Math.min(Math.abs(hue - other), 360 - Math.abs(hue - other));
      expect(distance).toBeGreaterThan(60);
    }
  });
  it("funciona sin colores previos", () => {
    expect(suggestColor([])).toMatch(/^#[0-9a-f]{6}$/);
  });
});
