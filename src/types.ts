export type Axis = 'roll' | 'pitch' | 'yaw';

export type TargetPose = {
  axis: Axis;
  /** Delta in degrees from the device pose when this step started (shortest-arc match to sensor). */
  degrees: number;
};

export type LevelStep = {
  id: string;
  phase: 'tutorial' | 'challenge';
  title: string;
  subtitle?: string;
  /** Human-readable hint shown before the step (training ramp). */
  coachMark?: string;
  targets: TargetPose[];
  /** If omitted, falls back to defaults in levels.json */
  toleranceDegrees?: number;
  holdMs?: number;
  /** Snap displayed angles to this step (e.g. 5 → show multiples of 5°). */
  roundStep?: number;
};

export type LevelsFile = {
  version: number;
  defaults: {
    toleranceDegrees: number;
    holdMs: number;
    roundStep: number;
  };
  levels: LevelStep[];
};

export type DeviceAngles = Record<Axis, number>;
