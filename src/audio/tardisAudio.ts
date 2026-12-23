/**
 * Sistema de áudio da TARDIS.
 *
 * Arquivos esperados em `public/audio/` (.mp3, .wav ou .ogg):
 *   - tardis-door-open.mp3 (ou tardis-door.mp3) -> porta abrindo
 *   - tardis-door-close.mp3                     -> porta fechando (ao clicar em "Sair")
 *   - tardis-materialize.mp3                    -> materialização ("vworp")
 *   - tardis-hum.mp3                            -> loop ambiente interno da sala do console
 */

export interface TardisAudioStatus {
  doorCustom: boolean;
  doorCloseCustom: boolean;
  materializeCustom: boolean;
  humCustom: boolean;
  muted: boolean;
  ready: boolean;
}

type StatusListener = (status: TardisAudioStatus) => void;

const EXTENSIONS = ['mp3', 'wav', 'ogg'] as const;

class TardisAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private doorOpenBuffer: AudioBuffer | null = null;
  private doorCloseBuffer: AudioBuffer | null = null;
  private materializeBuffer: AudioBuffer | null = null;
  private humBuffer: AudioBuffer | null = null;

  private humMasterGain: GainNode | null = null;
  private humActiveSources = new Set<AudioBufferSourceNode>();
  private humFallbackNodes: AudioNode[] = [];
  private humLoopTimer: number | null = null;
  private humRunning = false;
  private materializeSource: AudioBufferSourceNode | null = null;

  private loadingPromise: Promise<void> | null = null;
  private listeners = new Set<StatusListener>();

  private status: TardisAudioStatus = {
    doorCustom: false,
    doorCloseCustom: false,
    materializeCustom: false,
    humCustom: false,
    muted: false,
    ready: false,
  };

  subscribe(listener: StatusListener): () => void {
    this.listeners.add(listener);
    listener({ ...this.status });
    return () => {
      this.listeners.delete(listener);
    };
  }

  getStatus(): TardisAudioStatus {
    return { ...this.status };
  }

  private emit() {
    const snapshot = { ...this.status };
    this.listeners.forEach((fn) => fn(snapshot));
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.status.muted ? 0 : 0.9;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  async preload(): Promise<void> {
    if (this.loadingPromise) return this.loadingPromise;
    this.loadingPromise = this.loadAllBuffers();
    return this.loadingPromise;
  }

  private async tryLoadAudio(baseName: string): Promise<AudioBuffer | null> {
    const ctx = this.ensureContext();
    for (const ext of EXTENSIONS) {
      try {
        const res = await fetch(`/audio/${baseName}.${ext}`, { cache: 'no-cache' });
        if (!res.ok) continue;
        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('text/html')) continue;
        const arrayBuf = await res.arrayBuffer();
        if (arrayBuf.byteLength < 256) continue;
        return await ctx.decodeAudioData(arrayBuf.slice(0));
      } catch {
        // tenta próxima extensão
      }
    }
    return null;
  }

  private async loadAllBuffers(): Promise<void> {
    const [doorOpen, doorLegacy, doorClose, mat, hum] = await Promise.all([
      this.tryLoadAudio('tardis-door-open'),
      this.tryLoadAudio('tardis-door'),
      this.tryLoadAudio('tardis-door-close'),
      this.tryLoadAudio('tardis-materialize'),
      this.tryLoadAudio('tardis-hum'),
    ]);

    this.doorOpenBuffer = doorOpen ?? doorLegacy;
    this.doorCloseBuffer = doorClose;
    this.materializeBuffer = mat;
    this.humBuffer = hum;

    this.status = {
      ...this.status,
      doorCustom: Boolean(this.doorOpenBuffer),
      doorCloseCustom: Boolean(this.doorCloseBuffer),
      materializeCustom: Boolean(this.materializeBuffer),
      humCustom: Boolean(this.humBuffer),
      ready: true,
    };
    this.emit();
  }

  setMuted(muted: boolean) {
    this.status.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.9, this.ctx.currentTime, 0.05);
    }
    this.emit();
  }

  toggleMute(): boolean {
    this.setMuted(!this.status.muted);
    return this.status.muted;
  }

  private playBufferWithEnvelope(
    buffer: AudioBuffer,
    volume: number,
    fadeIn = 0.02,
    fadeOut = 0.12,
    offsetSec = 0
  ): AudioBufferSourceNode | null {
    const ctx = this.ensureContext();
    if (!this.masterGain) return null;

    const safeOffset = Math.max(0, Math.min(offsetSec, Math.max(0, buffer.duration - 0.15)));
    const remaining = buffer.duration - safeOffset;
    if (remaining <= 0.05) return null;

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    const safeFadeIn = Math.min(fadeIn, remaining * 0.25);
    const safeFadeOut = Math.min(fadeOut, remaining * 0.45);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + safeFadeIn);
    if (remaining > safeFadeOut + safeFadeIn) {
      gain.gain.setValueAtTime(volume, now + remaining - safeFadeOut);
    }
    gain.gain.linearRampToValueAtTime(0.0001, now + remaining);

    src.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, safeOffset);
    return src;
  }

  stopMaterialize() {
    if (!this.materializeSource) return;
    try {
      this.materializeSource.stop();
      this.materializeSource.disconnect();
    } catch {
      // ignore
    }
    this.materializeSource = null;
  }

  /**
   * Toca o áudio da porta abrindo (0:00 -> 0:02).
   */
  async playDoorOpen(): Promise<void> {
    const ctx = this.ensureContext();
    if (!this.status.ready) await this.preload();
    if (!this.masterGain) return;

    if (this.doorOpenBuffer) {
      this.playBufferWithEnvelope(this.doorOpenBuffer, 1.0, 0.015, 0.12);
      return;
    }

    this.playDoorFallback(ctx, this.masterGain, false);
  }

  /**
   * Toca o áudio da porta fechando (0:03 -> 0:05) ao sair da TARDIS.
   */
  async playDoorClose(): Promise<void> {
    const ctx = this.ensureContext();
    if (!this.status.ready) await this.preload();
    if (!this.masterGain) return;

    if (this.doorCloseBuffer) {
      this.playBufferWithEnvelope(this.doorCloseBuffer, 1.0, 0.02, 0.14);
      return;
    }

    this.playDoorFallback(ctx, this.masterGain, true);
  }

  /**
   * Toca o áudio de materialização (tenta desbloquear AudioContext automaticamente).
   * Retorna `true` se tocou ou `false` se o navegador bloqueou autoplay sem gesto do usuário.
   */
  async playMaterialize(offsetSec = 0): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!this.status.ready) await this.preload();

    if (ctx.state === 'suspended') {
      await Promise.race([
        ctx.resume().catch(() => undefined),
        new Promise<void>((resolve) => window.setTimeout(resolve, 160)),
      ]);
    }

    if (ctx.state !== 'running' || !this.masterGain) {
      return false;
    }

    this.stopMaterialize();

    if (this.materializeBuffer) {
      const src = this.playBufferWithEnvelope(this.materializeBuffer, 0.85, 0.06, 0.85, offsetSec);
      this.materializeSource = src;
      if (src) {
        src.onended = () => {
          if (this.materializeSource === src) this.materializeSource = null;
        };
      }
      return true;
    }

    this.playMaterializeFallback(ctx, this.masterGain);
    return true;
  }

  /**
   * Inicia loop contínuo sem estalos (crossfade sobreposto) para o zumbido interno da TARDIS.
   */
  async startInteriorHum(): Promise<void> {
    if (this.humRunning) return;
    const ctx = this.ensureContext();
    if (!this.status.ready) await this.preload();
    if (!this.masterGain) return;

    this.humRunning = true;
    const busGain = ctx.createGain();
    busGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    busGain.gain.exponentialRampToValueAtTime(0.24, ctx.currentTime + 1.8);
    busGain.connect(this.masterGain);
    this.humMasterGain = busGain;

    if (this.humBuffer) {
      const buffer = this.humBuffer;
      const crossfade = Math.min(0.85, buffer.duration * 0.2);
      const stepSec = Math.max(0.6, buffer.duration - crossfade);

      const scheduleSlice = () => {
        if (!this.humRunning || !this.ctx || !this.humMasterGain) return;
        const now = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = buffer;

        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(1.0, now + crossfade);
        env.gain.setValueAtTime(1.0, now + buffer.duration - crossfade);
        env.gain.linearRampToValueAtTime(0.0001, now + buffer.duration);

        src.connect(env);
        env.connect(this.humMasterGain);
        src.start(now);

        this.humActiveSources.add(src);
        src.onended = () => {
          this.humActiveSources.delete(src);
          try {
            src.disconnect();
            env.disconnect();
          } catch {
            // ignore
          }
        };

        this.humLoopTimer = window.setTimeout(scheduleSlice, stepSec * 1000);
      };

      scheduleSlice();
      return;
    }

    // Fallback sintetizado caso não haja tardis-hum.mp3
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.value = 54;

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 108.4;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 190;

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.28;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 38;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.value = 0.35;

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(busGain);

    osc1.start();
    osc2.start();
    lfo.start();

    this.humFallbackNodes = [osc1, osc2, lfo, filter, lfoGain, osc2Gain];
  }

  stopInteriorHum() {
    if (!this.humRunning || !this.ctx || !this.humMasterGain) return;
    if (this.humLoopTimer !== null) {
      window.clearTimeout(this.humLoopTimer);
      this.humLoopTimer = null;
    }

    const now = this.ctx.currentTime;
    const bus = this.humMasterGain;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setTargetAtTime(0.0001, now, 0.22);

    const activeSources = Array.from(this.humActiveSources);
    const nodes = this.humFallbackNodes;

    this.humRunning = false;
    this.humActiveSources.clear();
    this.humFallbackNodes = [];
    this.humMasterGain = null;

    window.setTimeout(() => {
      activeSources.forEach((src) => {
        try {
          src.stop();
          src.disconnect();
        } catch {
          // ignore
        }
      });
      nodes.forEach((n) => {
        try {
          if ('stop' in n && typeof (n as OscillatorNode).stop === 'function') {
            (n as OscillatorNode).stop();
          }
          n.disconnect();
        } catch {
          // ignore
        }
      });
      try {
        bus.disconnect();
      } catch {
        // ignore
      }
    }, 800);
  }

  private playDoorFallback(ctx: AudioContext, dest: AudioNode, closing: boolean) {
    const now = ctx.currentTime;
    const creakOsc = ctx.createOscillator();
    const creakFilter = ctx.createBiquadFilter();
    const creakGain = ctx.createGain();

    creakOsc.type = 'sawtooth';
    if (closing) {
      creakOsc.frequency.setValueAtTime(160, now);
      creakOsc.frequency.exponentialRampToValueAtTime(86, now + 0.9);
    } else {
      creakOsc.frequency.setValueAtTime(112, now);
      creakOsc.frequency.linearRampToValueAtTime(164, now + 0.6);
      creakOsc.frequency.linearRampToValueAtTime(98, now + 1.2);
    }

    creakFilter.type = 'bandpass';
    creakFilter.frequency.value = 380;
    creakFilter.Q.value = 4.5;

    creakGain.gain.setValueAtTime(0.0001, now);
    creakGain.gain.linearRampToValueAtTime(0.24, now + 0.12);
    creakGain.gain.exponentialRampToValueAtTime(0.001, now + (closing ? 1.0 : 1.35));

    creakOsc.connect(creakFilter);
    creakFilter.connect(creakGain);
    creakGain.connect(dest);
    creakOsc.start(now);
    creakOsc.stop(now + 1.4);

    // Batida/clique metálico da fechadura
    const latchTime = closing ? now + 0.88 : now;
    const latchOsc = ctx.createOscillator();
    const latchGain = ctx.createGain();
    latchOsc.type = 'triangle';
    latchOsc.frequency.setValueAtTime(closing ? 220 : 880, latchTime);
    latchOsc.frequency.exponentialRampToValueAtTime(closing ? 65 : 160, latchTime + 0.08);
    latchGain.gain.setValueAtTime(0.45, latchTime);
    latchGain.gain.exponentialRampToValueAtTime(0.001, latchTime + 0.09);
    latchOsc.connect(latchGain);
    latchGain.connect(dest);
    latchOsc.start(latchTime);
    latchOsc.stop(latchTime + 0.1);
  }

  private playMaterializeFallback(ctx: AudioContext, dest: AudioNode) {
    const now = ctx.currentTime;
    [0, 1.2, 2.4].forEach((offset, idx) => {
      const start = now + offset;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(64, start);
      osc.frequency.exponentialRampToValueAtTime(185 + idx * 20, start + 0.5);
      osc.frequency.exponentialRampToValueAtTime(52, start + 1.1);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(220, start);
      filter.frequency.exponentialRampToValueAtTime(900, start + 0.5);
      filter.frequency.exponentialRampToValueAtTime(160, start + 1.1);
      filter.Q.value = 3.2;

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.18 + idx * 0.04, start + 0.4);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 1.12);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      osc.start(start);
      osc.stop(start + 1.15);
    });
  }
}

export const tardisAudio = new TardisAudioEngine();
