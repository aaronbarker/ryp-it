import type { DeviceAngles } from '../types';

/** Map a full rotation (degrees, any range) onto 0–255 for an RGB channel. */
export function degreesToRgbChannel(degrees: number): number {
  const n = ((degrees % 360) + 360) % 360;
  return Math.round((n / 360) * 255);
}

/** Roll → red, pitch → green, yaw → blue (each axis uses its own 360° wrap). */
export function deviceAnglesToRgb(angles: DeviceAngles): { r: number; g: number; b: number } {
  return {
    r: degreesToRgbChannel(angles.roll),
    g: degreesToRgbChannel(angles.pitch),
    b: degreesToRgbChannel(angles.yaw),
  };
}

export function rgbToCss(c: { r: number; g: number; b: number }): string {
  return `rgb(${c.r}, ${c.g}, ${c.b})`;
}
