import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { Axis, DeviceAngles, LevelStep } from '../types';
import { angularDistanceDegrees, poseMatchesRelative, relativeAngles, roundToStep } from '../utils/angles';

type Props = {
  title: string;
  steps: LevelStep[];
  defaults: LevelsFileDefaults;
  angles: { roll: number; pitch: number; yaw: number };
  motionReady: boolean;
  onExit: () => void;
  onFinishedFlow: () => void;
};

export type LevelsFileDefaults = {
  toleranceDegrees: number;
  holdMs: number;
  roundStep: number;
};

const axisLabel: Record<Axis, string> = {
  roll: 'Roll',
  pitch: 'Pitch',
  yaw: 'Yaw',
};

export function GameScreen({
  title,
  steps,
  defaults,
  angles,
  motionReady,
  onExit,
  onFinishedFlow,
}: Props) {
  const [index, setIndex] = useState(0);
  const [heldMs, setHeldMs] = useState(0);
  const [coachDismissed, setCoachDismissed] = useState(false);
  const [baseline, setBaseline] = useState<DeviceAngles | null>(null);
  const baselineRef = useRef<DeviceAngles>(angles);
  const anglesRef = useRef(angles);
  anglesRef.current = angles;

  const step = steps[index];
  const progressAnim = useRef(new Animated.Value(0)).current;

  const tolerance = step?.toleranceDegrees ?? defaults.toleranceDegrees;
  const holdNeed = step?.holdMs ?? defaults.holdMs;
  const roundStep = step?.roundStep ?? defaults.roundStep;

  useEffect(() => {
    setCoachDismissed(false);
    setHeldMs(0);
  }, [step?.id]);

  useLayoutEffect(() => {
    if (!step) return;
    const snap = { ...anglesRef.current };
    baselineRef.current = snap;
    setBaseline(snap);
  }, [step?.id]);

  useEffect(() => {
    if (!step || !motionReady) return;

    let acc = 0;
    let intervalId: ReturnType<typeof setInterval>;

    intervalId = setInterval(() => {
      const ok = poseMatchesRelative(anglesRef.current, baselineRef.current, step.targets, tolerance);
      if (ok) {
        acc += 50;
        setHeldMs(acc);
        if (acc >= holdNeed) {
          clearInterval(intervalId);
          const next = index + 1;
          if (next >= steps.length) {
            onFinishedFlow();
          } else {
            setIndex(next);
          }
        }
      } else {
        acc = 0;
        setHeldMs(0);
      }
    }, 50);

    return () => clearInterval(intervalId);
  }, [step?.id, index, motionReady, tolerance, holdNeed, steps.length, onFinishedFlow]);

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: holdNeed ? Math.min(heldMs / holdNeed, 1) : 0,
      duration: 60,
      useNativeDriver: false,
    }).start();
  }, [heldMs, holdNeed, progressAnim]);

  const coachVisible = Boolean(step?.coachMark) && !coachDismissed;

  const relative = useMemo(() => {
    if (!baseline) return null;
    return relativeAngles(angles, baseline);
  }, [angles, baseline]);

  const summaryRows = useMemo(() => {
    if (!step || !relative) return [];
    return step.targets.map((t) => {
      const currentRel = relative[t.axis];
      const err = angularDistanceDegrees(currentRel, t.degrees);
      const ok = err <= tolerance;
      return { ...t, currentRel, err, ok };
    });
  }, [step, relative, tolerance]);

  if (!step) {
    return (
      <View style={styles.centered}>
        <Text style={styles.muted}>Nothing to play in this list.</Text>
        <Pressable style={styles.secondaryBtn} onPress={onExit}>
          <Text style={styles.secondaryBtnText}>Back</Text>
        </Pressable>
      </View>
    );
  }

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Pressable onPress={onExit} hitSlop={12}>
          <Text style={styles.back}>{'‹'} Back</Text>
        </Pressable>
        <Text style={styles.flowTitle}>{title}</Text>
        <Text style={styles.stepCount}>
          {index + 1}/{steps.length}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.stepTitle}>{step.title}</Text>
        {step.subtitle ? <Text style={styles.stepSubtitle}>{step.subtitle}</Text> : null}

        {!motionReady ? (
          <View style={styles.banner}>
            <Text style={styles.bannerText}>Starting motion sensors…</Text>
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.cardLabel}>Match these deltas</Text>
          <Text style={styles.cardSub}>° from how you held the phone when this step started</Text>
          {step.targets.map((t) => (
            <Text key={`${step.id}-${t.axis}`} style={styles.targetLine}>
              {axisLabel[t.axis]} Δ ≈ {roundToStep(t.degrees, roundStep)}°
            </Text>
          ))}
          <Text style={styles.hint}>
            Within ±{tolerance}° counts as a match (rounded display step: {roundStep}°).
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>You (live, relative)</Text>
          <Text style={styles.liveLine}>
            {relative ? (
              <>
                Roll {roundToStep(relative.roll, roundStep)}° · Pitch {roundToStep(relative.pitch, roundStep)}° · Yaw{' '}
                {roundToStep(relative.yaw, roundStep)}°
              </>
            ) : (
              <>Calibrating start pose…</>
            )}
          </Text>
          {summaryRows.map((row) => (
            <Text
              key={`live-${row.axis}`}
              style={[styles.deltaLine, row.ok ? styles.deltaOk : styles.deltaBad]}
            >
              {axisLabel[row.axis]} err {row.err.toFixed(0)}° {row.ok ? '✓' : ''}
            </Text>
          ))}
        </View>

        <View style={styles.holdWrap}>
          <Text style={styles.holdLabel}>Hold steady</Text>
          <View style={styles.holdTrack}>
            <Animated.View style={[styles.holdFill, { width: progressWidth }]} />
          </View>
          <Text style={styles.holdMeta}>
            {Math.min(heldMs, holdNeed)} / {holdNeed} ms
          </Text>
        </View>
      </ScrollView>

      {coachVisible ? (
        <View style={styles.coachOverlay}>
          <View style={styles.coachCard}>
            <Text style={styles.coachTitle}>Quick tip</Text>
            <Text style={styles.coachBody}>{step.coachMark}</Text>
            <Pressable style={styles.primaryBtn} onPress={() => setCoachDismissed(true)}>
              <Text style={styles.primaryBtnText}>Got it</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0c0f14',
  },
  centered: {
    flex: 1,
    backgroundColor: '#0c0f14',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    paddingTop: 52,
    paddingHorizontal: 18,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  back: {
    color: '#9fe8ff',
    fontSize: 16,
    fontWeight: '600',
  },
  flowTitle: {
    flex: 1,
    textAlign: 'center',
    color: '#e8ecf1',
    fontSize: 15,
    fontWeight: '700',
  },
  stepCount: {
    color: '#8f98a3',
    fontSize: 13,
    fontWeight: '600',
    minWidth: 48,
    textAlign: 'right',
  },
  scroll: {
    paddingHorizontal: 18,
    paddingBottom: 36,
    gap: 14,
  },
  stepTitle: {
    color: '#f2f5f8',
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  stepSubtitle: {
    color: '#aeb6c2',
    fontSize: 15,
    marginTop: -4,
  },
  banner: {
    backgroundColor: '#1b2230',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#2a3345',
  },
  bannerText: {
    color: '#cfd6e6',
    fontSize: 14,
  },
  card: {
    backgroundColor: '#121722',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#222b3b',
    gap: 6,
  },
  cardLabel: {
    color: '#8f98a3',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  cardSub: {
    color: '#6f7a8c',
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 4,
  },
  targetLine: {
    color: '#e8ecf1',
    fontSize: 18,
    fontWeight: '700',
  },
  hint: {
    marginTop: 6,
    color: '#7f8895',
    fontSize: 13,
    lineHeight: 18,
  },
  liveLine: {
    color: '#dfe7f3',
    fontSize: 16,
    fontWeight: '600',
  },
  deltaLine: {
    fontSize: 14,
    fontWeight: '600',
  },
  deltaOk: {
    color: '#7cffb5',
  },
  deltaBad: {
    color: '#ffb27c',
  },
  holdWrap: {
    gap: 8,
    marginTop: 4,
  },
  holdLabel: {
    color: '#cfd6e6',
    fontSize: 14,
    fontWeight: '700',
  },
  holdTrack: {
    height: 12,
    borderRadius: 999,
    backgroundColor: '#1f2736',
    overflow: 'hidden',
  },
  holdFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#52e0a3',
  },
  holdMeta: {
    color: '#8f98a3',
    fontSize: 13,
  },
  coachOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(6, 8, 12, 0.72)',
    justifyContent: 'center',
    padding: 20,
  },
  coachCard: {
    backgroundColor: '#141b26',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#273246',
    gap: 12,
  },
  coachTitle: {
    color: '#f2f5f8',
    fontSize: 17,
    fontWeight: '800',
  },
  coachBody: {
    color: '#cfd6e6',
    fontSize: 15,
    lineHeight: 22,
  },
  primaryBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#36d399',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  primaryBtnText: {
    color: '#07140f',
    fontWeight: '800',
    fontSize: 15,
  },
  secondaryBtn: {
    marginTop: 16,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2f3b52',
  },
  secondaryBtnText: {
    color: '#dfe7f3',
    fontWeight: '700',
  },
  muted: {
    color: '#8f98a3',
    fontSize: 15,
    textAlign: 'center',
  },
});
