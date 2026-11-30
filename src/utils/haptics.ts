export type HapticPattern =
  | 'dialpad-key'
  | 'dialpad-backspace'
  | 'dialpad-call'
  | 'slider-grab'
  | 'slider-threshold'
  | 'call-answer'
  | 'call-decline';

export const HAPTIC_PATTERNS: Record<HapticPattern, number | number[]> = {
  'dialpad-key': 16,
  'dialpad-backspace': 14,
  'dialpad-call': 28,
  'slider-grab': 12,
  'slider-threshold': 28,
  'call-answer': [22, 35, 36],
  'call-decline': 40,
};

interface AndroidHapticsBridge {
  vibrate?: (patternOrMs: number | number[]) => void;
}

export function getHapticDurationMs(pattern: HapticPattern): number {
  const value = HAPTIC_PATTERNS[pattern];
  if (typeof value === 'number') return value;
  return value.reduce((sum, n) => sum + n, 0);
}

export function triggerHaptic(pattern: HapticPattern): boolean {
  const vibration = HAPTIC_PATTERNS[pattern];
  let triggered = false;

  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      triggered = navigator.vibrate(vibration);
    } catch {
      // Ignore permission or unsupported environment errors
    }
  }

  if (typeof window !== 'undefined') {
    const win = window as unknown as {
      AndroidBridge?: AndroidHapticsBridge;
      AndroidHaptics?: AndroidHapticsBridge;
    };
    const bridge = win.AndroidHaptics ?? win.AndroidBridge;
    if (bridge?.vibrate) {
      try {
        bridge.vibrate(
          typeof vibration === 'number' ? vibration : getHapticDurationMs(pattern)
        );
        triggered = true;
      } catch {
        // Ignore bridge errors
      }
    }
  }

  return triggered;
}
