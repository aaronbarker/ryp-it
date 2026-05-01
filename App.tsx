import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GameScreen } from './src/components/GameScreen';
import { levelsBundle } from './src/data/levelsBundle';
import { useDeviceAngles } from './src/hooks/useDeviceAngles';
import { deviceAnglesToRgb, rgbToCss } from './src/utils/motionRgb';

type Flow = 'menu' | 'tutorial' | 'challenge';

export default function App() {
  const [flow, setFlow] = useState<Flow>('menu');
  const { angles, status: motionStatus } = useDeviceAngles(true);

  const tutorialSteps = useMemo(
    () => levelsBundle.levels.filter((l) => l.phase === 'tutorial'),
    []
  );
  const challengeSteps = useMemo(
    () => levelsBundle.levels.filter((l) => l.phase === 'challenge'),
    []
  );

  const motionReady = motionStatus === 'active';
  const motionBlocked = motionStatus === 'unavailable';

  const goMenu = useCallback(() => setFlow('menu'), []);

  const menuBackdrop = useMemo(() => {
    if (motionBlocked) return '#07090e';
    return rgbToCss(deviceAnglesToRgb(angles));
  }, [angles, motionBlocked]);

  const legible = {
    textShadowColor: 'rgba(0,0,0,0.9)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  } as const;

  if (flow === 'tutorial') {
    return (
      <>
        <GameScreen
          title="Tutorial ramp"
          steps={tutorialSteps}
          defaults={levelsBundle.defaults}
          angles={angles}
          motionReady={motionReady && !motionBlocked}
          onExit={goMenu}
          onFinishedFlow={goMenu}
        />
        <StatusBar style="light" />
      </>
    );
  }

  if (flow === 'challenge') {
    return (
      <>
        <GameScreen
          title="Challenges"
          steps={challengeSteps}
          defaults={levelsBundle.defaults}
          angles={angles}
          motionReady={motionReady && !motionBlocked}
          onExit={goMenu}
          onFinishedFlow={goMenu}
        />
        <StatusBar style="light" />
      </>
    );
  }

  return (
    <View style={[styles.shell, { backgroundColor: menuBackdrop }]}>
      <StatusBar style="light" />
      <View style={styles.hero}>
        <Text style={[styles.kicker, legible]}>React Native · Expo</Text>
        <Text style={[styles.logo, legible]}>RYP IT</Text>
        <Text style={[styles.tag, legible]}>Roll · Yaw · Pitch — match the pose.</Text>
      </View>

      <View style={styles.panel}>
        <Text style={[styles.lead, legible]}>
          Each step measures roll, pitch, and yaw as deltas from how you’re holding the phone when that step begins
          (not compass north). Move into the tolerance band and hold steady. Later steps combine multiple axes at once.
        </Text>

        {!motionBlocked ? (
          <Text style={[styles.rgbHint, legible]}>
            Tip: this screen tints with motion — roll tints red, pitch green, yaw blue (each full turn sweeps 0→255).
          </Text>
        ) : null}

        {motionBlocked ? (
          <View style={styles.warn}>
            <Text style={styles.warnTitle}>Motion data unavailable</Text>
            <Text style={styles.warnBody}>
              Use a physical iPhone or Android device with motion sensors. Simulators usually won’t report realistic
              orientation.
            </Text>
          </View>
        ) : null}

        <Pressable
          style={[styles.primaryBtn, motionBlocked && styles.primaryBtnDisabled]}
          onPress={() => setFlow('tutorial')}
          disabled={motionBlocked}
        >
          <Text style={styles.primaryBtnText}>Start tutorial</Text>
          <Text style={styles.primaryBtnHint}>Short ramp: one axis at a time</Text>
        </Pressable>

        <Pressable
          style={[styles.secondaryBtn, motionBlocked && styles.secondaryBtnDisabled]}
          onPress={() => setFlow('challenge')}
          disabled={motionBlocked}
        >
          <Text style={styles.secondaryBtnText}>Challenges</Text>
          <Text style={styles.secondaryHint}>Tighter tolerances · multi-axis</Text>
        </Pressable>

        <Text style={[styles.footer, legible]}>
          Default grace ±{levelsBundle.defaults.toleranceDegrees}° · rounded readouts step by{' '}
          {levelsBundle.defaults.roundStep}° · tune levels in{' '}
          <Text style={styles.mono}>src/data/levels.json</Text>
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 56,
    paddingBottom: 28,
  },
  hero: {
    gap: 6,
    marginBottom: 22,
  },
  kicker: {
    color: '#6ee7b7',
    fontWeight: '700',
    letterSpacing: 1,
    fontSize: 12,
    textTransform: 'uppercase',
  },
  logo: {
    color: '#f8fafc',
    fontSize: 44,
    fontWeight: '900',
    letterSpacing: -1,
  },
  tag: {
    color: '#aeb6c3',
    fontSize: 16,
    fontWeight: '600',
  },
  panel: {
    flex: 1,
    gap: 14,
    justifyContent: 'flex-start',
  },
  lead: {
    color: '#f0f4fa',
    fontSize: 15,
    lineHeight: 22,
  },
  rgbHint: {
    color: '#e4eaf5',
    fontSize: 13,
    lineHeight: 19,
    fontStyle: 'italic',
  },
  warn: {
    backgroundColor: '#2a1810',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#4a301f',
    gap: 6,
  },
  warnTitle: {
    color: '#fec891',
    fontWeight: '800',
    fontSize: 15,
  },
  warnBody: {
    color: '#f3dcc8',
    fontSize: 14,
    lineHeight: 20,
  },
  primaryBtn: {
    backgroundColor: '#36d399',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 14,
    gap: 4,
  },
  primaryBtnDisabled: {
    opacity: 0.45,
  },
  primaryBtnText: {
    color: '#052015',
    fontSize: 17,
    fontWeight: '900',
  },
  primaryBtnHint: {
    color: '#0d4028',
    fontSize: 13,
    fontWeight: '600',
  },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: '#2b3548',
    paddingVertical: 15,
    paddingHorizontal: 16,
    borderRadius: 14,
    gap: 4,
    backgroundColor: '#0f141d',
  },
  secondaryBtnDisabled: {
    opacity: 0.45,
  },
  secondaryBtnText: {
    color: '#e8ecf3',
    fontSize: 16,
    fontWeight: '800',
  },
  secondaryHint: {
    color: '#8f98a7',
    fontSize: 13,
    fontWeight: '600',
  },
  footer: {
    marginTop: 'auto',
    color: '#6f7785',
    fontSize: 12,
    lineHeight: 18,
  },
  mono: {
    fontFamily: 'Menlo',
    color: '#a8b0bf',
  },
});
