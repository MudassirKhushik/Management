// src/lib/brandColors.ts
//
// Builds the whole portal colour set from the one colour an agency picked, so
// every agency sees its own brand. Any colour is safe to pick: shades that carry
// white text are darkened until that text is readable.

const FALLBACK = "#D2232A";

type RGB = [number, number, number];

function parse(hex: string): RGB {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;
}

function toHex(rgb: RGB): string {
  return `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
}

// amount 0 = color, 1 = target
function mix(color: RGB, target: number, amount: number): RGB {
  return color.map((v) => v + (target - v) * amount) as RGB;
}

// WCAG contrast of white text on this background (1 to 21).
function whiteContrast(rgb: RGB): number {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}

// The closest shade to the agency's colour on which white text reaches `contrast`.
function darkenFor(color: RGB, contrast: number): RGB {
  for (let amount = 0; amount < 1; amount += 0.02) {
    const shade = mix(color, 0, amount);
    if (whiteContrast(shade) >= contrast) return shade;
  }
  return [0, 0, 0];
}

export function brandColors(primaryColor: string | null | undefined) {
  const color = parse(/^#[0-9a-f]{6}$/i.test(primaryColor ?? "") ? primaryColor! : FALLBACK);
  return {
    "--agency-color": toHex(color),
    "--brand": toHex(darkenFor(color, 4.6)), // panels, bars, icons
    "--brand-deep": toHex(darkenFor(color, 10)), // sidebar
    "--brand-tint": toHex(mix(color, 255, 0.86)), // soft fills
    "--brand-wash": toHex(mix(color, 255, 0.94)), // page background
  } as React.CSSProperties;
}
