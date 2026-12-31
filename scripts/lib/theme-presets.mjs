// Trusted built-in resources shared by the palette checks and browser preview.
import { readFileSync } from "node:fs";

export const PRESETS = Object.freeze([
  {
    id: "default",
    name: "Argus",
    file: "theme.json",
    description: "The original Fluent palette.",
    preferredMode: "light",
  },
  {
    id: "cupertino",
    name: "Cupertino",
    file: "themes/cupertino.json",
    description: "Frosted layers. Quiet light.",
    preferredMode: "light",
  },
  {
    id: "cypherpunk",
    name: "Cypherpunk",
    file: "themes/cypherpunk.json",
    description: "Midnight glass. Electric signals.",
    preferredMode: "dark",
  },
]);

export function readPreset(id) {
  const preset = PRESETS.find((item) => item.id === id);
  if (!preset) throw new Error("Unknown built-in theme preset");
  return JSON.parse(
    readFileSync(
      new URL(`../../resources/${preset.file}`, import.meta.url),
      "utf8",
    ),
  );
}

/** Parse only the color syntax supported by the native theme reader. */
export function rgba(value) {
  if (/^#[0-9a-f]{6}$/i.test(value)) {
    return [1, 3, 5]
      .map((start) => Number.parseInt(value.slice(start, start + 2), 16))
      .concat(1);
  }
  const match =
    /^rgb\((\d+) (\d+) (\d+)(?: \/ (0(?:\.\d+)?|1(?:\.0+)?))?\)$/.exec(value);
  if (!match) throw new Error(`Unsupported theme color: ${value}`);
  const result = match
    .slice(1, 4)
    .map(Number)
    .concat(match[4] === undefined ? 1 : Number(match[4]));
  if (result.slice(0, 3).some((channel) => channel > 255))
    throw new Error("Color channel out of range");
  return result;
}

export function over(foreground, background) {
  const alpha = foreground[3];
  return foreground
    .slice(0, 3)
    .map((channel, index) => channel * alpha + background[index] * (1 - alpha))
    .concat(1);
}

function luminance(color) {
  const linear = color.slice(0, 3).map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}

export function contrast(first, second) {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export function previewThemes() {
  return PRESETS.map((preset) => ({ ...preset, theme: readPreset(preset.id) }));
}
