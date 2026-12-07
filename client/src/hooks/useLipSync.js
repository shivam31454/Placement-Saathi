import { useCallback, useEffect, useRef } from 'react';

export const VISEME_KEYS = [
  'sil',
  'PP',
  'FF',
  'TH',
  'DD',
  'kk',
  'CH',
  'SS',
  'nn',
  'RR',
  'aa',
  'E',
  'I',
  'O',
  'U',
];

const VOWEL_VISEMES = new Set(['aa', 'E', 'I', 'O', 'U']);

const CHAR_CLUSTER_RULES = [
  ['tch', 'CH', 1.1],
  ['sh', 'CH', 1.0],
  ['ch', 'CH', 1.0],
  ['th', 'TH', 0.95],
  ['ph', 'FF', 0.95],
  ['qu', 'kk', 1.0],
  ['ng', 'nn', 0.95],
  ['ee', 'I', 1.25],
  ['ea', 'E', 1.2],
  ['oo', 'U', 1.25],
  ['ou', 'O', 1.2],
  ['ai', 'E', 1.2],
  ['ay', 'E', 1.15],
  ['oa', 'O', 1.2],
];

const SINGLE_CHAR_VISEME = {
  a: 'aa',
  e: 'E',
  i: 'I',
  y: 'I',
  o: 'O',
  u: 'U',
  p: 'PP',
  b: 'PP',
  m: 'PP',
  f: 'FF',
  v: 'FF',
  t: 'DD',
  d: 'DD',
  s: 'SS',
  z: 'SS',
  c: 'kk',
  k: 'kk',
  g: 'kk',
  q: 'kk',
  x: 'SS',
  h: 'aa',
  j: 'CH',
  n: 'nn',
  l: 'nn',
  r: 'RR',
  w: 'U',
};

const PAUSE_DURATIONS_CHARS = {
  ' ': 0.55,
  ',': 2.2,
  ';': 2.4,
  ':': 2.2,
  '.': 3.6,
  '!': 3.6,
  '?': 3.8,
  '-': 1.2,
};

function createEmptyVisemes() {
  const weights = {};
  for (const key of VISEME_KEYS) weights[key] = 0;
  weights.sil = 1;
  return weights;
}

/**
 * Converts spoken text into a timed sequence of Oculus viseme segments using the
 * expected speech rate (~14 chars/sec at rate = 1).
 */
export function buildVisemeTimeline(text, rate = 1) {
  const source = String(text || '');
  const safeRate = Math.max(0.5, Math.min(2.5, Number(rate) || 1));
  const msPerChar = 1000 / (14 * safeRate);

  const segments = [];
  let cursorMs = 0;
  let i = 0;

  while (i < source.length) {
    const remainingLower = source.slice(i).toLowerCase();
    const ch = remainingLower[0];

    if (PAUSE_DURATIONS_CHARS[ch] !== undefined) {
      const pauseMs = PAUSE_DURATIONS_CHARS[ch] * msPerChar;
      segments.push({
        charIndex: i,
        startMs: cursorMs,
        endMs: cursorMs + pauseMs,
        viseme: 'sil',
        isVowel: false,
        amplitude: 0,
      });
      cursorMs += pauseMs;
      i += 1;
      continue;
    }

    let matchedCluster = null;
    for (const [cluster, viseme, weightMul] of CHAR_CLUSTER_RULES) {
      if (remainingLower.startsWith(cluster)) {
        matchedCluster = { len: cluster.length, viseme, weightMul };
        break;
      }
    }

    if (matchedCluster) {
      const dur = matchedCluster.len * msPerChar * matchedCluster.weightMul;
      segments.push({
        charIndex: i,
        startMs: cursorMs,
        endMs: cursorMs + dur,
        viseme: matchedCluster.viseme,
        isVowel: VOWEL_VISEMES.has(matchedCluster.viseme),
        amplitude: VOWEL_VISEMES.has(matchedCluster.viseme) ? 0.92 : 0.78,
      });
      cursorMs += dur;
      i += matchedCluster.len;
      continue;
    }

    const mapped = SINGLE_CHAR_VISEME[ch];
    if (mapped) {
      const isVowel = VOWEL_VISEMES.has(mapped);
      const dur = msPerChar * (isVowel ? 1.15 : 0.85);
      segments.push({
        charIndex: i,
        startMs: cursorMs,
        endMs: cursorMs + dur,
        viseme: mapped,
        isVowel,
        amplitude: isVowel ? 0.9 : mapped === 'PP' ? 0.95 : 0.75,
      });
      cursorMs += dur;
    } else {
      cursorMs += msPerChar * 0.4;
    }
    i += 1;
  }

  return { segments, totalMs: cursorMs };
}

/**
 * Provides a single source-agnostic mouth animation interface for 3D avatars.
 * Currently backed by Web Speech API (utterance timeline + onboundary drift correction),
 * while exposing driveMouth() and driveFromAudio() so an audio-stream backend can plug in later.
 */
export function useLipSync() {
  const modeRef = useRef('idle'); // 'idle' | 'utterance' | 'manual' | 'audio'
  const timelineRef = useRef({ segments: [], totalMs: 0 });
  const startPerfMsRef = useRef(0);
  const boundaryShiftMsRef = useRef(0);
  const manualWeightsRef = useRef(createEmptyVisemes());
  const currentWeightsRef = useRef(createEmptyVisemes());
  const currentEnergyRef = useRef(0);
  const audioSourceRef = useRef(null);

  const stop = useCallback(() => {
    modeRef.current = 'idle';
    timelineRef.current = { segments: [], totalMs: 0 };
    boundaryShiftMsRef.current = 0;
    if (audioSourceRef.current?.cleanup) {
      audioSourceRef.current.cleanup();
      audioSourceRef.current = null;
    }
  }, []);

  useEffect(() => stop, [stop]);

  const driveMouth = useCallback((valueOrMap) => {
    const target = createEmptyVisemes();
    if (typeof valueOrMap === 'number') {
      const clamped = Math.max(0, Math.min(1, valueOrMap));
      target.aa = clamped;
      target.sil = 1 - clamped;
    } else if (valueOrMap && typeof valueOrMap === 'object') {
      let maxWeight = 0;
      for (const key of VISEME_KEYS) {
        const w = Math.max(0, Math.min(1, Number(valueOrMap[key] || 0)));
        target[key] = w;
        if (key !== 'sil' && w > maxWeight) maxWeight = w;
      }
      target.sil = Math.max(0, 1 - maxWeight);
    }
    manualWeightsRef.current = target;
    modeRef.current = 'manual';
  }, []);

  const driveFromUtterance = useCallback((utterance, text) => {
    if (!utterance) return;
    const timeline = buildVisemeTimeline(text, utterance.rate || 1);
    timelineRef.current = timeline;
    boundaryShiftMsRef.current = 0;

    const prevOnStart = utterance.onstart;
    const prevOnBoundary = utterance.onboundary;
    const prevOnEnd = utterance.onend;
    const prevOnError = utterance.onerror;

    utterance.onstart = (event) => {
      startPerfMsRef.current = performance.now();
      boundaryShiftMsRef.current = 0;
      modeRef.current = 'utterance';
      prevOnStart?.(event);
    };

    utterance.onboundary = (event) => {
      if (typeof event?.charIndex === 'number' && timelineRef.current.segments.length > 0) {
        const elapsed = performance.now() - startPerfMsRef.current;
        const matched = timelineRef.current.segments.find(
          (seg) => seg.charIndex >= event.charIndex
        );
        if (matched) {
          boundaryShiftMsRef.current = matched.startMs - elapsed;
        }
      }
      prevOnBoundary?.(event);
    };

    utterance.onend = (event) => {
      stop();
      prevOnEnd?.(event);
    };

    utterance.onerror = (event) => {
      stop();
      prevOnError?.(event);
    };
  }, [stop]);

  /**
   * Future audio-driven entry point: attaches a Web Audio AnalyserNode to an HTMLAudioElement
   * and feeds low-frequency/mid-frequency mouth energy without changing avatar consumers.
   */
  const driveFromAudio = useCallback((audioElement) => {
    stop();
    if (!audioElement || typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const source = ctx.createMediaElementSource(audioElement);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyser.connect(ctx.destination);
      const bins = new Uint8Array(analyser.frequencyBinCount);

      modeRef.current = 'audio';
      audioSourceRef.current = {
        analyser,
        bins,
        cleanup: () => {
          try {
            source.disconnect();
            analyser.disconnect();
            void ctx.close();
          } catch {
            // Ignore cleanup errors
          }
        },
      };
    } catch {
      stop();
    }
  }, [stop]);

  const getFrame = useCallback((dtMs = 16.67) => {
    const dt = Math.max(0.001, Math.min(0.05, dtMs / 1000));
    const target = createEmptyVisemes();
    let targetEnergy = 0;

    if (modeRef.current === 'manual') {
      Object.assign(target, manualWeightsRef.current);
      targetEnergy = Math.max(target.aa, target.O, target.E, target.I, target.U);
    } else if (modeRef.current === 'audio' && audioSourceRef.current) {
      const { analyser, bins } = audioSourceRef.current;
      analyser.getByteFrequencyData(bins);
      let sum = 0;
      const count = Math.min(24, bins.length);
      for (let k = 2; k < count; k += 1) sum += bins[k];
      const level = Math.min(1, (sum / Math.max(1, (count - 2) * 140)));
      target.aa = level * 0.85;
      target.O = level * 0.25;
      target.sil = 1 - Math.min(1, level);
      targetEnergy = level;
    } else if (modeRef.current === 'utterance') {
      const { segments, totalMs } = timelineRef.current;
      const t = performance.now() - startPerfMsRef.current + boundaryShiftMsRef.current;

      if (segments.length > 0 && totalMs > 0) {
        if (t <= totalMs + 150) {
          const loopedT = Math.max(0, t);
          const idx = segments.findIndex((seg) => loopedT >= seg.startMs && loopedT <= seg.endMs);
          if (idx >= 0) {
            const seg = segments[idx];
            const progress = (loopedT - seg.startMs) / Math.max(1, seg.endMs - seg.startMs);
            // Smooth syllabic envelope inside each segment so mouth shapes flow naturally
            const envelope = 0.55 + 0.45 * Math.sin(progress * Math.PI);
            const weight = seg.amplitude * envelope;
            target[seg.viseme] = weight;
            target.sil = Math.max(0, 1 - weight);

            // Light coarticulation lookahead into the next segment
            const next = segments[idx + 1];
            if (next && next.viseme !== seg.viseme && progress > 0.55) {
              const blend = (progress - 0.55) / 0.45;
              target[next.viseme] = Math.max(target[next.viseme], next.amplitude * 0.35 * blend);
            }
            targetEnergy = seg.isVowel ? weight : weight * 0.45;
          } else {
            // Smooth fallback oscillation if utterance outruns estimated duration
            const osc = 0.35 + 0.35 * Math.sin(t * 0.015);
            const cycle = Math.floor(t / 170) % 4;
            const cycleVisemes = ['aa', 'E', 'O', 'DD'];
            target[cycleVisemes[cycle]] = osc;
            target.sil = 1 - osc;
            targetEnergy = osc * 0.7;
          }
        }
      }
    }

    // Damped interpolation: closures move briskly, vowels glide smoothly
    const smoothOpen = 1 - Math.exp(-dt / 0.055);
    const smoothClose = 1 - Math.exp(-dt / 0.04);
    const current = currentWeightsRef.current;

    for (const key of VISEME_KEYS) {
      const desired = target[key] ?? 0;
      const rate = desired > current[key] ? smoothOpen : smoothClose;
      current[key] += (desired - current[key]) * rate;
    }

    const energyAlpha = 1 - Math.exp(-dt / 0.06);
    currentEnergyRef.current += (targetEnergy - currentEnergyRef.current) * energyAlpha;

    return {
      weights: current,
      energy: currentEnergyRef.current,
    };
  }, []);

  return {
    driveFromUtterance,
    driveMouth,
    driveFromAudio,
    stop,
    getFrame,
  };
}

export default useLipSync;
