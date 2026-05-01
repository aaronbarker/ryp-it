import { Platform } from 'react-native';
import type { DeviceAngles, TargetPose } from '../types';

const RAD2DEG = 180 / Math.PI;

/** Shortest absolute difference between two compass-style angles (degrees). */
export function angularDistanceDegrees(a: number, b: number): number {
  let d = Math.abs(a - b) % 360;
  if (d > 180) d = 360 - d;
  return d;
}

export function roundToStep(value: number, step: number): number {
  if (step <= 0) return value;
  return Math.round(value / step) * step;
}

/**
 * Map Expo `rotation` (alpha=yaw, beta=pitch, gamma=roll) to degrees for gameplay.
 * On iOS/Android, Expo forwards attitude/orientation Euler values in radians; web uses degrees when available.
 */
export function anglesFromRotation(rotation: { alpha: number; beta: number; gamma: number }): DeviceAngles {
  const scale = Platform.OS === 'web' ? 1 : RAD2DEG;
  return {
    yaw: rotation.alpha * scale,
    pitch: rotation.beta * scale,
    roll: rotation.gamma * scale,
  };
}

/** True when every target is within tolerance of current device angles (absolute readings). */
export function poseMatches(
  current: DeviceAngles,
  targets: TargetPose[],
  toleranceDegrees: number
): boolean {
  return targets.every((t) => angularDistanceDegrees(current[t.axis], t.degrees) <= toleranceDegrees);
}

/** Shortest signed delta from baseline → current, normalized to (−180, 180]. */
export function relativeDeltaDegrees(current: number, baseline: number): number {
  let d = current - baseline;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

export function relativeAngles(current: DeviceAngles, baseline: DeviceAngles): DeviceAngles {
  return {
    roll: relativeDeltaDegrees(current.roll, baseline.roll),
    pitch: relativeDeltaDegrees(current.pitch, baseline.pitch),
    yaw: relativeDeltaDegrees(current.yaw, baseline.yaw),
  };
}

/** Targets are deltas (°) from the pose captured when the step started. */
export function poseMatchesRelative(
  current: DeviceAngles,
  baseline: DeviceAngles,
  targets: TargetPose[],
  toleranceDegrees: number
): boolean {
  return targets.every((t) => {
    const rel = relativeDeltaDegrees(current[t.axis], baseline[t.axis]);
    return angularDistanceDegrees(rel, t.degrees) <= toleranceDegrees;
  });
}
