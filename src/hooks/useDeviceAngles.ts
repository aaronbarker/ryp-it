import { DeviceMotion, type DeviceMotionMeasurement } from 'expo-sensors';
import { useEffect, useState } from 'react';
import type { DeviceAngles } from '../types';
import { anglesFromRotation } from '../utils/angles';

type Status = 'idle' | 'starting' | 'active' | 'unavailable';

export function useDeviceAngles(enabled: boolean) {
  const [status, setStatus] = useState<Status>('idle');
  const [angles, setAngles] = useState<DeviceAngles>({ roll: 0, pitch: 0, yaw: 0 });

  useEffect(() => {
    if (!enabled) {
      setStatus('idle');
      return;
    }

    let subscription: { remove: () => void } | undefined;

    (async () => {
      setStatus('starting');
      const available = await DeviceMotion.isAvailableAsync();
      if (!available) {
        setStatus('unavailable');
        return;
      }
      DeviceMotion.setUpdateInterval(50);
      subscription = DeviceMotion.addListener((measurement: DeviceMotionMeasurement) => {
        setAngles(anglesFromRotation(measurement.rotation));
        setStatus('active');
      });
    })();

    return () => {
      subscription?.remove();
      setStatus('idle');
    };
  }, [enabled]);

  return { angles, status };
}
