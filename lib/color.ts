export interface Hsv {
  /** 0–360 */
  h: number;
  /** 0–1 */
  s: number;
  /** 0–1 */
  v: number;
}

export function isHexColor(value: unknown): value is string {
  return typeof value === "string" && /^#[0-9a-f]{6}$/.test(value);
}

/** Acepta lo que alguien escribiría a mano (`A04A2C`, `#a04a2c`, `#abc`); `null` si no es un color. */
export function normalizeHex(input: string): string | null {
  const raw = input.trim().replace(/^#/, "").toLowerCase();
  const full = raw.length === 3 ? [...raw].map((c) => c + c).join("") : raw;
  return isHexColor(`#${full}`) ? `#${full}` : null;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function hexToHsv(hex: string): Hsv {
  const [r, g, b] = hexToRgb(hex).map((c) => c / 255);
  const max = Math.max(r, g, b);
  const delta = max - Math.min(r, g, b);
  let h = 0;
  if (delta > 0) {
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
  }
  return { h: (h * 60 + 360) % 360, s: max === 0 ? 0 : delta / max, v: max };
}

export function hsvToHex({ h, s, v }: Hsv): string {
  const channel = (n: number) => {
    const k = (n + h / 60) % 6;
    const value = v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
    return Math.round(value * 255)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${channel(5)}${channel(3)}${channel(1)}`;
}

function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const x = c / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Blanco o casi negro, el que mejor se lea sobre un color elegido libremente por el usuario. */
export function readableOn(background: string): string {
  const light = "#ffffff";
  const dark = "#18120b";
  return contrastRatio(background, light) >= contrastRatio(background, dark) ? light : dark;
}

/** Color inicial para una categoría nueva: el tono más alejado de los que ya se usan. */
export function suggestColor(used: (string | null)[]): string {
  const hues = used
    .filter(isHexColor)
    .map((hex) => hexToHsv(hex).h)
    .sort((a, b) => a - b);
  let hue = 210;
  let widest = 0;
  hues.forEach((h, i) => {
    const gap = (i + 1 < hues.length ? hues[i + 1] : hues[0] + 360) - h;
    if (gap > widest) {
      widest = gap;
      hue = (h + gap / 2) % 360;
    }
  });
  return hsvToHex({ h: hue, s: 0.65, v: 0.7 });
}
