import {
  type CharacterDefinition,
  type RingtoneId,
  type Scenario,
  type ScenarioDirection,
  discoverScenarios,
  getFallbackScenariosForDirection,
} from '../engine/scenarios';

interface AndroidRingtoneBridge {
  playSystemRingtone?: () => boolean | void;
  stopSystemRingtone?: () => void;
}

class PoliceCallAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;

  private appMuted = false;
  private callMuted = false;
  private speakerOn = true;

  private ringtoneTimer: number | null = null;
  private ringtoneAudioEl: HTMLAudioElement | null = null;
  private ringtoneRunId = 0;

  private dialToneTimer: number | null = null;
  private dialToneOscillators: Set<OscillatorNode> = new Set();
  private activeOscillators: Set<OscillatorNode> = new Set();

  private scenarioRunId = 0;
  private scenarioWaitTimer: number | null = null;
  private scenarioWaitResolver: (() => void) | null = null;
  private activeAudioEl: HTMLAudioElement | null = null;
  private previewAudioEl: HTMLAudioElement | null = null;
  private previewObjectUrl: string | null = null;
  private audioAvailabilityCache = new Map<string, boolean>();
  private discoveredScenariosCache = new Map<string, Scenario[]>();
  private discoveryInFlight = new Map<string, Promise<Scenario[]>>();

  private getAndroidBridge(): AndroidRingtoneBridge | null {
    if (typeof window === 'undefined') return null;
    const win = window as unknown as {
      AndroidBridge?: AndroidRingtoneBridge;
      AndroidRingtone?: AndroidRingtoneBridge;
    };
    return win.AndroidBridge ?? win.AndroidRingtone ?? null;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.connect(this.ctx.destination);
      this.syncGain();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getEffectiveVolume(): number {
    if (this.appMuted || this.callMuted) return 0;
    return this.speakerOn ? 1.0 : 0.38;
  }

  private syncGain(): void {
    const vol = this.getEffectiveVolume();
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.02);
    }
    if (this.activeAudioEl) {
      this.activeAudioEl.muted = vol === 0;
      this.activeAudioEl.volume = Math.max(0, Math.min(1, vol));
    }
    if (this.ringtoneAudioEl) {
      this.ringtoneAudioEl.muted = this.appMuted;
      this.ringtoneAudioEl.volume = this.appMuted ? 0 : 1.0;
    }
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setAppMuted(muted: boolean): void {
    this.appMuted = muted;
    this.syncGain();
  }

  public setCallMuted(muted: boolean): void {
    this.callMuted = muted;
    this.syncGain();
  }

  public setSpeakerOn(speakerOn: boolean): void {
    this.speakerOn = speakerOn;
    this.syncGain();
  }

  public playUiChime(): void {
    if (this.appMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    this.scheduleTone(ctx, 587.33, now, 0.11, 0.18, 'triangle');
    this.scheduleTone(ctx, 880.0, now + 0.09, 0.18, 0.2, 'triangle');
  }

  public playDtmf(digit: string): void {
    if (this.appMuted) return;
    const dtmfMap: Record<string, [number, number]> = {
      '1': [697, 1209],
      '2': [697, 1336],
      '3': [697, 1477],
      '4': [770, 1209],
      '5': [770, 1336],
      '6': [770, 1477],
      '7': [852, 1209],
      '8': [852, 1336],
      '9': [852, 1477],
      '*': [941, 1209],
      '0': [941, 1336],
      '#': [941, 1477],
    };
    const pair = dtmfMap[digit];
    if (!pair) return;

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, pair[0], now, 0.09, 0.12, 'sine');
    this.scheduleTone(ctx, pair[1], now, 0.09, 0.12, 'sine');
  }

  public startRingtone(
    ringtoneId: RingtoneId = 'system',
    customUrl?: string | null
  ): void {
    void this.beginRingtoneLoop(ringtoneId, customUrl);
  }

  private async beginRingtoneLoop(
    ringtoneId: RingtoneId,
    customUrl?: string | null
  ): Promise<void> {
    this.stopRingtone();
    const runId = ++this.ringtoneRunId;

    // 1. Custom audio file chosen from device
    if (ringtoneId === 'custom' && customUrl) {
      const started = await this.playLoopingAudioElement(customUrl, runId);
      if (started || runId !== this.ringtoneRunId) return;
    }

    // 2. Android system ringtone bridge (if wrapped in native WebView) or local ringtone.mp3
    if (ringtoneId === 'system') {
      const bridge = this.getAndroidBridge();
      if (bridge?.playSystemRingtone && !this.appMuted) {
        try {
          const handled = bridge.playSystemRingtone();
          if (handled !== false) {
            return;
          }
        } catch {
          // Fall through to local/synth fallback
        }
      }

      const hasLocalRingtone = await this.hasLocalAudioFile('/audio/ringtone.mp3');
      if (runId !== this.ringtoneRunId) return;
      if (hasLocalRingtone) {
        const started = await this.playLoopingAudioElement(
          '/audio/ringtone.mp3',
          runId
        );
        if (started || runId !== this.ringtoneRunId) return;
      }
    }

    if (runId !== this.ringtoneRunId) return;

    // 3. Built-in Web Audio phone-style ringtone synthesis (zero-failure fallback)
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const playBurst = () => {
      if (runId !== this.ringtoneRunId || !this.ctx || !this.masterGain) return;
      if (ringtoneId === 'melody') {
        this.playMelodyRingBurst(this.ctx);
      } else if (ringtoneId === 'classic') {
        this.playClassicBellBurst(this.ctx);
      } else {
        this.playPhoneStyleBurst(this.ctx);
      }
    };

    playBurst();
    const intervalMs = ringtoneId === 'melody' ? 2400 : 2800;
    this.ringtoneTimer = window.setInterval(playBurst, intervalMs);
  }

  private playPhoneStyleBurst(ctx: AudioContext): void {
    const now = ctx.currentTime;
    // Modern smartphone marimba/chime ringtone cadence
    const steps = [
      { f1: 783.99, f2: 1174.66, t: 0.0, d: 0.14 },
      { f1: 987.77, f2: 1479.98, t: 0.14, d: 0.14 },
      { f1: 1174.66, f2: 1760.0, t: 0.28, d: 0.16 },
      { f1: 987.77, f2: 1479.98, t: 0.44, d: 0.14 },
      { f1: 1174.66, f2: 1760.0, t: 0.6, d: 0.28 },
      { f1: 783.99, f2: 1174.66, t: 1.05, d: 0.14 },
      { f1: 987.77, f2: 1479.98, t: 1.19, d: 0.14 },
      { f1: 1174.66, f2: 1760.0, t: 1.33, d: 0.26 },
    ];
    for (const s of steps) {
      this.scheduleTone(ctx, s.f1, now + s.t, s.d, 0.2, 'sine');
      this.scheduleTone(ctx, s.f2, now + s.t, s.d, 0.07, 'triangle');
    }
  }

  private playClassicBellBurst(ctx: AudioContext): void {
    const now = ctx.currentTime;
    // Classic warm telephone double ring (440Hz + 480Hz modulated pulse)
    for (let burst = 0; burst < 2; burst++) {
      const baseOffset = burst * 0.65;
      for (let pulse = 0; pulse < 8; pulse++) {
        const t = now + baseOffset + pulse * 0.055;
        this.scheduleTone(ctx, 440, t, 0.045, 0.16, 'sine');
        this.scheduleTone(ctx, 480, t, 0.045, 0.16, 'sine');
      }
    }
  }

  private playMelodyRingBurst(ctx: AudioContext): void {
    const now = ctx.currentTime;
    const notes = [
      { freq: 659.25, offset: 0.0, dur: 0.14 },
      { freq: 880.0, offset: 0.15, dur: 0.18 },
      { freq: 659.25, offset: 0.45, dur: 0.14 },
      { freq: 880.0, offset: 0.6, dur: 0.22 },
      { freq: 1046.5, offset: 0.88, dur: 0.24 },
    ];
    for (const n of notes) {
      this.scheduleTone(ctx, n.freq, now + n.offset, n.dur, 0.22, 'sine');
      this.scheduleTone(ctx, n.freq * 1.5, now + n.offset, n.dur, 0.06, 'triangle');
    }
  }

  private playLoopingAudioElement(
    url: string,
    runId: number
  ): Promise<boolean> {
    return new Promise((resolve) => {
      if (runId !== this.ringtoneRunId) {
        resolve(false);
        return;
      }

      const audio = new Audio(url);
      audio.loop = true;
      audio.muted = this.appMuted;
      audio.volume = this.appMuted ? 0 : 1.0;
      this.ringtoneAudioEl = audio;

      audio
        .play()
        .then(() => {
          if (runId !== this.ringtoneRunId) {
            try {
              audio.pause();
            } catch {
              // ignore
            }
            resolve(false);
            return;
          }
          resolve(true);
        })
        .catch(() => {
          if (this.ringtoneAudioEl === audio) {
            this.ringtoneAudioEl = null;
          }
          resolve(false);
        });
    });
  }

  public stopRingtone(): void {
    this.ringtoneRunId++;
    if (this.ringtoneTimer !== null) {
      window.clearInterval(this.ringtoneTimer);
      this.ringtoneTimer = null;
    }
    if (this.ringtoneAudioEl) {
      try {
        this.ringtoneAudioEl.pause();
        this.ringtoneAudioEl.src = '';
      } catch {
        // Ignore cleanup errors
      }
      this.ringtoneAudioEl = null;
    }
    const bridge = this.getAndroidBridge();
    if (bridge?.stopSystemRingtone) {
      try {
        bridge.stopSystemRingtone();
      } catch {
        // Ignore bridge stop error
      }
    }
    this.stopActiveOscillators();
  }

  public startDialTone(): void {
    this.stopDialTone();
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const playQudokPulse = () => {
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime + 0.04;
      // Realistic ITU-T / Azerbaijan 425Hz telephone ringback ("qudok") tone:
      // 1.05s steady sustained tone with subtle earpiece warmth
      this.scheduleSustainedTone(this.ctx, 425.0, now, 1.05, 0.2, 'sine', true);
      this.scheduleSustainedTone(this.ctx, 850.0, now, 1.05, 0.018, 'sine', true);
    };

    playQudokPulse();
    // 2600ms cadence produces 2 complete, unclipped 1.05s ringback tones within 5000ms
    this.dialToneTimer = window.setInterval(playQudokPulse, 2600);
  }

  public stopDialTone(): void {
    if (this.dialToneTimer !== null) {
      window.clearInterval(this.dialToneTimer);
      this.dialToneTimer = null;
    }
    for (const osc of this.dialToneOscillators) {
      try {
        osc.stop();
      } catch {
        // Ignore already stopped
      }
      this.activeOscillators.delete(osc);
    }
    this.dialToneOscillators.clear();
  }

  public getCachedScenarios(
    character: CharacterDefinition,
    direction: ScenarioDirection
  ): Scenario[] {
    const cacheKey = `${character.id}:${direction}`;
    const cached = this.discoveredScenariosCache.get(cacheKey);
    if (cached && cached.length > 0) {
      return cached;
    }
    return [...getFallbackScenariosForDirection(character, direction)];
  }

  public discoverCharacterScenarios(
    character: CharacterDefinition,
    direction: ScenarioDirection
  ): Promise<Scenario[]> {
    const cacheKey = `${character.id}:${direction}`;
    const cached = this.discoveredScenariosCache.get(cacheKey);
    if (cached && cached.length > 0) {
      return Promise.resolve(cached);
    }

    const inFlight = this.discoveryInFlight.get(cacheKey);
    if (inFlight) {
      return inFlight;
    }

    const fallback = getFallbackScenariosForDirection(character, direction);
    const promise = discoverScenarios(
      character.id,
      character.audioBasePath,
      direction,
      (url) => this.hasLocalAudioFile(url),
      fallback
    )
      .then((scenarios) => {
        this.discoveredScenariosCache.set(cacheKey, scenarios);
        return scenarios;
      })
      .finally(() => {
        this.discoveryInFlight.delete(cacheKey);
      });

    this.discoveryInFlight.set(cacheKey, promise);
    return promise;
  }

  public async playScenario(
    scenario: Scenario,
    onComplete: () => void
  ): Promise<void> {
    this.stopScenario();
    const runId = ++this.scenarioRunId;
    this.ensureContext();

    for (let i = 0; i < scenario.lines.length; i++) {
      if (runId !== this.scenarioRunId) return;

      const lineUrl = scenario.lines[i];
      const lineBlob = scenario.lineBlobs?.[i];
      await this.playSingleLine(lineUrl, lineBlob, i, runId);

      if (runId !== this.scenarioRunId) return;

      const isLastLine = i === scenario.lines.length - 1;
      if (!isLastLine) {
        await this.waitCancellable(scenario.pauseBetweenLinesMs, runId);
      }
    }

    if (runId === this.scenarioRunId) {
      onComplete();
    }
  }

  public previewBlob(blob: Blob, onEnded?: () => void): void {
    this.stopBlobPreview();
    this.unlock();

    const objectUrl = URL.createObjectURL(blob);
    const audio = new Audio(objectUrl);
    audio.muted = this.appMuted;
    audio.volume = this.appMuted ? 0 : 1.0;

    this.previewAudioEl = audio;
    this.previewObjectUrl = objectUrl;

    const cleanup = () => {
      if (this.previewAudioEl === audio) {
        this.previewAudioEl = null;
      }
      if (this.previewObjectUrl === objectUrl) {
        URL.revokeObjectURL(objectUrl);
        this.previewObjectUrl = null;
      }
      onEnded?.();
    };

    audio.onended = cleanup;
    audio.onerror = cleanup;
    audio.play().catch(cleanup);
  }

  public stopBlobPreview(): void {
    if (this.previewAudioEl) {
      try {
        this.previewAudioEl.onended = null;
        this.previewAudioEl.onerror = null;
        this.previewAudioEl.pause();
        this.previewAudioEl.src = '';
      } catch {
        // Ignore cleanup errors
      }
      this.previewAudioEl = null;
    }
    if (this.previewObjectUrl) {
      URL.revokeObjectURL(this.previewObjectUrl);
      this.previewObjectUrl = null;
    }
  }

  public stopScenario(): void {
    this.scenarioRunId++;
    if (this.scenarioWaitTimer !== null) {
      window.clearTimeout(this.scenarioWaitTimer);
      this.scenarioWaitTimer = null;
    }
    if (this.scenarioWaitResolver) {
      const resolve = this.scenarioWaitResolver;
      this.scenarioWaitResolver = null;
      resolve();
    }
    if (this.activeAudioEl) {
      try {
        this.activeAudioEl.pause();
        this.activeAudioEl.src = '';
      } catch {
        // Ignore cleanup errors
      }
      this.activeAudioEl = null;
    }
    this.stopActiveOscillators();
  }

  public stopAll(): void {
    this.stopRingtone();
    this.stopDialTone();
    this.stopBlobPreview();
    this.stopScenario();
  }

  private async hasLocalAudioFile(url: string): Promise<boolean> {
    const cached = this.audioAvailabilityCache.get(url);
    if (cached !== undefined) return cached;

    // Telefon (APK) daxilində HEAD sorğusu etibarsız işləyir, ona görə
    // faylın olub-olmadığını birbaşa audio elementi ilə yoxlayırıq.
    const result = await new Promise<boolean | null>((resolve) => {
      const probe = new Audio();
      let done = false;
      const finish = (value: boolean | null) => {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        probe.onloadedmetadata = null;
        probe.oncanplay = null;
        probe.onerror = null;
        try {
          probe.removeAttribute('src');
          probe.load();
        } catch {
          // ignore
        }
        resolve(value);
      };
      const timer = window.setTimeout(() => finish(null), 8000);
      probe.preload = 'metadata';
      probe.onloadedmetadata = () => finish(true);
      probe.oncanplay = () => finish(true);
      probe.onerror = () => finish(false);
      probe.src = url;
      try {
        probe.load();
      } catch {
        finish(false);
      }
    });

    if (result === null) return false;
    this.audioAvailabilityCache.set(url, result);
    return result;
  }

  private async playSingleLine(
    url: string,
    blob: Blob | undefined,
    lineIndex: number,
    runId: number
  ): Promise<void> {
    if (blob) {
      const objectUrl = URL.createObjectURL(blob);
      try {
        const played = await this.playAudioElement(objectUrl, runId);
        if (played || runId !== this.scenarioRunId) return;
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    }

    const exists = await this.hasLocalAudioFile(url);
    if (runId !== this.scenarioRunId) return;

    if (exists) {
      const played = await this.playAudioElement(url, runId);
      if (played || runId !== this.scenarioRunId) return;
    }

    await this.playFallbackLineChime(lineIndex, runId);
  }

  private playAudioElement(url: string, runId: number): Promise<boolean> {
    return new Promise((resolve) => {
      if (runId !== this.scenarioRunId) {
        resolve(false);
        return;
      }

      const audio = new Audio(url);
      this.activeAudioEl = audio;
      const vol = this.getEffectiveVolume();
      audio.muted = vol === 0;
      audio.volume = Math.max(0, Math.min(1, vol));

      let settled = false;
      const finish = (success: boolean) => {
        if (settled) return;
        settled = true;
        audio.onended = null;
        audio.onerror = null;
        if (this.activeAudioEl === audio) {
          this.activeAudioEl = null;
        }
        resolve(success);
      };

      const pollCancel = window.setInterval(() => {
        if (runId !== this.scenarioRunId) {
          window.clearInterval(pollCancel);
          try {
            audio.pause();
          } catch {
            // ignore
          }
          finish(false);
        }
      }, 150);

      const cleanFinish = (success: boolean) => {
        window.clearInterval(pollCancel);
        finish(success);
      };
      audio.onended = () => cleanFinish(true);
      audio.onerror = () => cleanFinish(false);

      audio.play().catch(() => cleanFinish(false));
    });
  }

  private async playFallbackLineChime(
    lineIndex: number,
    runId: number
  ): Promise<void> {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) {
      await this.waitCancellable(1400, runId);
      return;
    }

    const now = ctx.currentTime;
    const melodies = [
      [523.25, 659.25, 783.99],
      [587.33, 739.99, 880.0],
      [659.25, 783.99, 1046.5],
      [523.25, 698.46, 880.0],
      [783.99, 659.25, 1046.5],
    ];
    const phrase = melodies[lineIndex % melodies.length];

    this.scheduleTone(ctx, 1174.66, now, 0.08, 0.14, 'sine');
    phrase.forEach((freq, idx) => {
      this.scheduleTone(
        ctx,
        freq,
        now + 0.16 + idx * 0.24,
        0.22,
        0.2,
        'triangle'
      );
    });
    this.scheduleTone(ctx, 987.77, now + 0.95, 0.09, 0.12, 'sine');

    await this.waitCancellable(1250, runId);
  }

  private waitCancellable(ms: number, runId: number): Promise<void> {
    if (runId !== this.scenarioRunId) return Promise.resolve();
    return new Promise((resolve) => {
      this.scenarioWaitResolver = resolve;
      this.scenarioWaitTimer = window.setTimeout(() => {
        this.scenarioWaitTimer = null;
        this.scenarioWaitResolver = null;
        resolve();
      }, ms);
    });
  }

  private scheduleTone(
    ctx: AudioContext,
    frequency: number,
    startTime: number,
    duration: number,
    peakGain: number,
    type: OscillatorType
  ): void {
    if (!this.masterGain) return;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(env);
    env.connect(this.masterGain);

    this.activeOscillators.add(osc);
    osc.onended = () => {
      this.activeOscillators.delete(osc);
      osc.disconnect();
      env.disconnect();
    };

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private scheduleSustainedTone(
    ctx: AudioContext,
    frequency: number,
    startTime: number,
    duration: number,
    peakGain: number,
    type: OscillatorType,
    trackAsDialTone = false
  ): void {
    if (!this.masterGain) return;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, startTime);

    const attack = Math.min(0.02, duration * 0.2);
    const release = Math.min(0.03, duration * 0.25);
    const sustainEnd = Math.max(startTime + attack, startTime + duration - release);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.exponentialRampToValueAtTime(peakGain, startTime + attack);
    env.gain.setValueAtTime(peakGain, sustainEnd);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(env);
    env.connect(this.masterGain);

    this.activeOscillators.add(osc);
    if (trackAsDialTone) {
      this.dialToneOscillators.add(osc);
    }
    osc.onended = () => {
      this.activeOscillators.delete(osc);
      this.dialToneOscillators.delete(osc);
      osc.disconnect();
      env.disconnect();
    };

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private stopActiveOscillators(): void {
    for (const osc of this.activeOscillators) {
      try {
        osc.stop();
      } catch {
        // Ignore already stopped
      }
    }
    this.activeOscillators.clear();
    this.dialToneOscillators.clear();
  }
}

export const audioEngine = new PoliceCallAudioEngine();
