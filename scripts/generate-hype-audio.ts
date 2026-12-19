/**
 * Gridiron Mogul — 30-Second Hype Trailer Multi-Layer DSP Audio Synthesizer
 * Outputs: trailer-assets/hype_audio_raw.wav (48kHz, 16-bit PCM Stereo, exact 30.000s)
 *
 * Cue Map:
 *   0:00.0 - 0:07.0 : Tense cinematic bass drone + muffled distant stadium crowd hum + pre-drop riser
 *   0:07.0 - 0:18.0 : Heavy 96 BPM hip-hop-meets-NFL-broadcast beat + sharp cut whooshes & UI clicks
 *                     Cuts at 7.0s, 9.5s, 12.5s, 15.0s; UI clicks at 8.5s & 11.0s
 *   0:18.0 - 0:22.0 : Beat swell + massive stadium crowd roar + touchdown boom (19.5s) + stadium horn blast
 *   0:22.0 - 0:25.0 : Crowd roar fades cleanly into quiet luxury-box room tone -> crisp crystal glass on marble CLINK (23.55s)
 *   0:25.0 - 0:26.5 : Terminal Software telemetry flash cue
 *   0:26.5 - 0:30.0 : Deep final cinematic bass hit + clean fade out
 */

import fs from 'node:fs';
import path from 'node:path';

const SR = 48000;
const DURATION_SEC = 30.0;
const TOTAL_SAMPLES = Math.round(SR * DURATION_SEC);
const TWO_PI = Math.PI * 2;

const left = new Float32Array(TOTAL_SAMPLES);
const right = new Float32Array(TOTAL_SAMPLES);

// Deterministic PRNG for repeatable, artifact-free stereo noise
let seed = 0x1337c0de;
function rand(): number {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return (seed / 0xffffffff) * 2 - 1;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function softClip(x: number, drive = 1.0): number {
  const v = x * drive;
  return Math.tanh(v) / Math.tanh(drive);
}

// Simple biquad state-variable filter helper for clean bandpass / lowpass noise shaping
class Biquad {
  b0 = 1; b1 = 0; b2 = 0; a1 = 0; a2 = 0;
  x1 = 0; x2 = 0; y1 = 0; y2 = 0;

  setBandpass(freq: number, q: number): void {
    const w0 = (TWO_PI * clamp(freq, 20, SR * 0.45)) / SR;
    const alpha = Math.sin(w0) / (2 * q);
    const a0 = 1 + alpha;
    this.b0 = alpha / a0;
    this.b1 = 0;
    this.b2 = -alpha / a0;
    this.a1 = (-2 * Math.cos(w0)) / a0;
    this.a2 = (1 - alpha) / a0;
  }

  setLowpass(freq: number, q = 0.707): void {
    const w0 = (TWO_PI * clamp(freq, 20, SR * 0.45)) / SR;
    const cosw = Math.cos(w0);
    const alpha = Math.sin(w0) / (2 * q);
    const a0 = 1 + alpha;
    this.b0 = ((1 - cosw) * 0.5) / a0;
    this.b1 = (1 - cosw) / a0;
    this.b2 = ((1 - cosw) * 0.5) / a0;
    this.a1 = (-2 * cosw) / a0;
    this.a2 = (1 - alpha) / a0;
  }

  setHighpass(freq: number, q = 0.707): void {
    const w0 = (TWO_PI * clamp(freq, 20, SR * 0.45)) / SR;
    const cosw = Math.cos(w0);
    const alpha = Math.sin(w0) / (2 * q);
    const a0 = 1 + alpha;
    this.b0 = ((1 + cosw) * 0.5) / a0;
    this.b1 = -(1 + cosw) / a0;
    this.b2 = ((1 + cosw) * 0.5) / a0;
    this.a1 = (-2 * cosw) / a0;
    this.a2 = (1 - alpha) / a0;
  }

  process(x: number): number {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1;
    this.x1 = x;
    this.y2 = this.y1;
    this.y1 = y;
    return y;
  }
}

// ---------------------------------------------------------------------------
// 1. SHOT 1 (0:00 - 0:07): Tense Cinematic Bass Drone + Muffled Stadium Hum
// ---------------------------------------------------------------------------
function renderShot1Atmosphere(): void {
  const crowdLpL = new Biquad();
  const crowdLpR = new Biquad();
  const crowdBpL = new Biquad();
  const crowdBpR = new Biquad();
  crowdLpL.setLowpass(420, 0.7);
  crowdLpR.setLowpass(450, 0.7);
  crowdBpL.setBandpass(280, 1.1);
  crowdBpR.setBandpass(310, 1.1);

  const riserBp = new Biquad();
  let phase1 = 0;
  let phase2 = 0;
  let phase3 = 0;
  let phase4 = 0;

  const endSample = Math.round(7.15 * SR);
  for (let i = 0; i < endSample; i++) {
    const t = i / SR;
    const fadeIn = smoothstep(0.0, 0.9, t);
    const preDropCut = 1.0 - smoothstep(6.88, 6.99, t);
    const env = fadeIn * preDropCut;

    // Deep tense D-minor cinematic brass/sub drone (36.71Hz, 73.42Hz, 110Hz, 174.61Hz)
    const mod = 0.78 + 0.22 * Math.sin(TWO_PI * 0.24 * t);
    const tensionLift = smoothstep(3.0, 6.8, t);
    phase1 += (TWO_PI * 36.71) / SR;
    phase2 += (TWO_PI * 73.42) / SR;
    phase3 += (TWO_PI * 110.0) / SR;
    phase4 += (TWO_PI * (174.61 + 0.4 * Math.sin(TWO_PI * 0.5 * t))) / SR;

    const sub = Math.sin(phase1) * 0.32 + Math.sin(phase2) * 0.22 * mod;
    const fifth = Math.sin(phase3 + 0.3 * Math.sin(phase2)) * (0.11 + 0.08 * tensionLift);
    const minor3 = Math.sin(phase4) * (0.04 + 0.06 * tensionLift) * (0.65 + 0.35 * Math.sin(TWO_PI * 0.31 * t));

    const droneL = softClip(sub + fifth * 0.95 + minor3 * 1.1, 1.25) * env * 0.58;
    const droneR = softClip(sub + fifth * 1.05 + minor3 * 0.85, 1.25) * env * 0.58;

    // Muffled distant stadium crowd hum behind thick glass
    const nL = rand();
    const nR = rand();
    const swell = 0.72 + 0.28 * Math.sin(TWO_PI * 0.19 * t + 0.6) + 0.15 * Math.sin(TWO_PI * 0.43 * t);
    const cL = (crowdLpL.process(nL) * 0.7 + crowdBpL.process(nL) * 0.5) * swell * env * 0.36;
    const cR = (crowdLpR.process(nR) * 0.7 + crowdBpR.process(nR) * 0.5) * swell * env * 0.36;

    // Tension riser into 0:07 beat drop (5.4s -> 6.95s)
    let riser = 0;
    if (t >= 5.3 && t <= 6.96) {
      const rt = (t - 5.3) / 1.66;
      riserBp.setBandpass(250 + rt * rt * 3200, 2.2);
      const rNoise = riserBp.process(rand());
      const rTone = Math.sin(TWO_PI * (90 + rt * rt * 260) * t);
      riser = (rNoise * 0.45 + rTone * 0.14) * Math.pow(rt, 1.6) * (1.0 - smoothstep(6.9, 6.96, t)) * 0.55;
    }

    left[i] += droneL + cL + riser;
    right[i] += droneR + cR + riser * 0.96;
  }
}

// ---------------------------------------------------------------------------
// 2. SOUND EFFECT HELPERS (Kick, Snare, HiHat, Brass Stab, Whoosh, UI Click)
// ---------------------------------------------------------------------------
function add808Kick(startSec: number, gain = 0.85, pitchEnd = 41.2, decaySec = 0.42): void {
  const s0 = Math.round(startSec * SR);
  const len = Math.round(decaySec * SR);
  let phase = 0;
  for (let n = 0; n < len; n++) {
    const idx = s0 + n;
    if (idx < 0 || idx >= TOTAL_SAMPLES) continue;
    const t = n / SR;
    const freq = pitchEnd + 135 * Math.exp(-t * 36);
    phase += (TWO_PI * freq) / SR;
    const env = Math.exp(-t / (decaySec * 0.38)) * (1 - Math.exp(-t * 500));
    const punch = Math.sin(TWO_PI * 1800 * t) * Math.exp(-t * 180) * 0.18;
    const sig = softClip(Math.sin(phase) * env + punch, 1.65) * gain;
    left[idx] += sig;
    right[idx] += sig;
  }
}

function addSnareClap(startSec: number, gain = 0.55): void {
  const s0 = Math.round(startSec * SR);
  const len = Math.round(0.28 * SR);
  const bp = new Biquad();
  bp.setBandpass(1850, 0.9);
  const hp = new Biquad();
  hp.setHighpass(900, 0.7);

  for (let n = 0; n < len; n++) {
    const idx = s0 + n;
    if (idx < 0 || idx >= TOTAL_SAMPLES) continue;
    const t = n / SR;
    const body = Math.sin(TWO_PI * (195 - 55 * Math.min(1, t * 25)) * t) * Math.exp(-t * 26) * 0.65;
    // Layered clap micro-bursts for crisp broadcast snap
    const clapBurst =
      Math.exp(-t * 28) +
      0.55 * (t > 0.011 ? Math.exp(-(t - 0.011) * 32) : 0) +
      0.4 * (t > 0.022 ? Math.exp(-(t - 0.022) * 16) : 0);
    const nL = bp.process(rand()) * clapBurst * 0.52;
    const nR = hp.process(rand()) * clapBurst * 0.42;
    left[idx] += softClip(body + nL, 1.3) * gain;
    right[idx] += softClip(body + nR, 1.3) * gain;
  }
}

function addHiHat(startSec: number, gain = 0.16, open = false, pan = 0): void {
  const s0 = Math.round(startSec * SR);
  const decay = open ? 0.18 : 0.045;
  const len = Math.round(decay * SR);
  const hp = new Biquad();
  hp.setHighpass(7800, 0.8);
  const gL = gain * (0.5 - pan * 0.35);
  const gR = gain * (0.5 + pan * 0.35);
  for (let n = 0; n < len; n++) {
    const idx = s0 + n;
    if (idx < 0 || idx >= TOTAL_SAMPLES) continue;
    const t = n / SR;
    const env = Math.exp(-t / (decay * 0.28));
    const sig = hp.process(rand()) * env;
    left[idx] += sig * gL * 2;
    right[idx] += sig * gR * 2;
  }
}

function addBroadcastBrassChord(
  startSec: number,
  durSec: number,
  freqs: number[],
  gain = 0.28,
  bright = 1.0
): void {
  const s0 = Math.round(startSec * SR);
  const len = Math.round((durSec + 0.35) * SR);
  const lpL = new Biquad();
  const lpR = new Biquad();
  const phasesL = freqs.map(() => 0);
  const phasesR = freqs.map(() => 0);

  for (let n = 0; n < len; n++) {
    const idx = s0 + n;
    if (idx < 0 || idx >= TOTAL_SAMPLES) continue;
    const t = n / SR;
    const atk = smoothstep(0.0, 0.035, t);
    const rel = 1.0 - smoothstep(durSec * 0.72, durSec + 0.32, t);
    const env = atk * rel;
    const cutoff = (480 + 1900 * bright * Math.exp(-t * 1.4)) * (0.4 + 0.6 * atk);
    lpL.setLowpass(cutoff, 1.1);
    lpR.setLowpass(cutoff * 1.03, 1.1);

    let sumL = 0;
    let sumR = 0;
    for (let k = 0; k < freqs.length; k++) {
      const f = freqs[k];
      phasesL[k] += (TWO_PI * f * 0.9985) / SR;
      phasesR[k] += (TWO_PI * f * 1.0015) / SR;
      // Rich brassy saw-like harmonic stack (1st..5th harmonics)
      const pL = phasesL[k];
      const pR = phasesR[k];
      sumL +=
        Math.sin(pL) * 0.55 +
        Math.sin(2 * pL) * 0.32 +
        Math.sin(3 * pL) * 0.2 +
        Math.sin(4 * pL) * 0.12 +
        Math.sin(5 * pL) * 0.07;
      sumR +=
        Math.sin(pR) * 0.55 +
        Math.sin(2 * pR) * 0.32 +
        Math.sin(3 * pR) * 0.2 +
        Math.sin(4 * pR) * 0.12 +
        Math.sin(5 * pR) * 0.07;
    }
    const norm = 1 / Math.sqrt(freqs.length);
    left[idx] += softClip(lpL.process(sumL * norm), 1.35) * env * gain;
    right[idx] += softClip(lpR.process(sumR * norm), 1.35) * env * gain;
  }
}

function addCutWhooshClick(centerSec: number, gain = 0.55): void {
  const startSec = centerSec - 0.18;
  const durSec = 0.34;
  const s0 = Math.round(startSec * SR);
  const len = Math.round(durSec * SR);
  const bpL = new Biquad();
  const bpR = new Biquad();

  for (let n = 0; n < len; n++) {
    const idx = s0 + n;
    if (idx < 0 || idx >= TOTAL_SAMPLES) continue;
    const t = n / SR;
    const u = t / durSec; // 0..1, peak at ~0.53
    const env = Math.sin(Math.PI * u) * Math.exp(-Math.pow((u - 0.52) * 3.1, 2));
    const freq = 320 + 2600 * Math.pow(Math.sin(Math.PI * u), 1.3);
    bpL.setBandpass(freq, 1.4);
    bpR.setBandpass(freq * 1.08, 1.4);
    // Stereo pan sweep left-to-right across the cut
    const pan = u * 2 - 1;
    const wL = bpL.process(rand()) * env * (0.75 - 0.25 * pan);
    const wR = bpR.process(rand()) * env * (0.75 + 0.25 * pan);

    // Crisp mechanical click right at centerSec
    let click = 0;
    const ct = t - 0.18;
    if (ct >= 0 && ct < 0.035) {
      click =
        (Math.sin(TWO_PI * 2400 * ct) * 0.45 + Math.sin(TWO_PI * 980 * ct) * 0.35 + rand() * 0.35) *
        Math.exp(-ct * 155);
    }

    left[idx] += (wL + click * 0.65) * gain;
    right[idx] += (wR + click * 0.65) * gain;
  }
}

function addUiClick(timeSec: number, gain = 0.42): void {
  const s0 = Math.round(timeSec * SR);
  const len = Math.round(0.06 * SR);
  for (let n = 0; n < len; n++) {
    const idx = s0 + n;
    if (idx < 0 || idx >= TOTAL_SAMPLES) continue;
    const t = n / SR;
    const sig =
      (Math.sin(TWO_PI * 1650 * t) * 0.5 +
        Math.sin(TWO_PI * 3300 * t) * 0.35 +
        Math.sin(TWO_PI * 420 * t) * 0.4) *
      Math.exp(-t * 140);
    left[idx] += sig * gain;
    right[idx] += sig * gain;
  }
}

// ---------------------------------------------------------------------------
// 3. SHOT 2 (0:07 - 0:18): 96 BPM Hip-Hop-Meets-NFL-Broadcast Montage Beat
// ---------------------------------------------------------------------------
function renderShot2Beat(): void {
  const beatStart = 7.0;
  const beatEnd = 18.0;
  const bpm = 96;
  const stepSec = 60 / bpm / 4; // 16th note = 0.15625s
  const totalSteps = Math.floor((beatEnd - beatStart) / stepSec);

  // Syncopated 16-step hip-hop-meets-stadium-percussion pattern
  const kickSteps = new Set([0, 3, 6, 10, 14]);
  const snareSteps = new Set([4, 12]);
  const openHatSteps = new Set([15]);

  // 808 bass root notes per bar (D minor: D1, Bb0, C1, A0)
  const bassNotes = [36.71, 46.25, 43.65, 55.0, 36.71];

  for (let step = 0; step < totalSteps; step++) {
    const t = beatStart + step * stepSec;
    const bar = Math.floor(step / 16);
    const inBar = step % 16;

    if (kickSteps.has(inBar)) {
      const bassF = bassNotes[bar % bassNotes.length];
      add808Kick(t, inBar === 0 ? 0.88 : 0.72, bassF, inBar === 0 ? 0.46 : 0.32);
    }
    if (snareSteps.has(inBar)) {
      addSnareClap(t, 0.58);
    }
    // Crisp 16th hi-hat groove with velocity accenting
    const hatGain = inBar % 4 === 0 ? 0.17 : inBar % 2 === 0 ? 0.13 : 0.085;
    addHiHat(t, hatGain, openHatSteps.has(inBar), inBar % 2 === 0 ? -0.25 : 0.25);

    // Extra trap 32nd-note hi-hat roll right before bar transitions
    if (inBar === 14 || inBar === 15) {
      addHiHat(t + stepSec * 0.5, 0.1, false, 0.3);
    }
  }

  // NFL-broadcast brass stabs locked directly to the 4 gameplay cuts!
  addBroadcastBrassChord(7.0, 0.9, [73.42, 110.0, 146.83, 174.61], 0.34, 1.15); // Dm
  addBroadcastBrassChord(9.5, 0.9, [58.27, 116.54, 146.83, 174.61], 0.33, 1.1); // Bb
  addBroadcastBrassChord(12.5, 0.9, [65.41, 130.81, 164.81, 196.0], 0.34, 1.15); // C
  addBroadcastBrassChord(15.0, 1.2, [73.42, 110.0, 146.83, 220.0], 0.38, 1.25); // Dm power

  // Sharp whoosh + click on each rapid cut
  addCutWhooshClick(7.0, 0.62);
  addCutWhooshClick(9.5, 0.56);
  addCutWhooshClick(12.5, 0.56);
  addCutWhooshClick(15.0, 0.58);

  // Tactile UI clicks synced to Deed sign (Cut 2A) and RPG Stage 1->2 choice (Cut 2B)
  addUiClick(8.45, 0.45);
  addUiClick(11.05, 0.45);

  // Pre-climax snare build + riser (17.0s - 18.0s)
  for (let k = 0; k < 8; k++) {
    const rt = 17.0 + k * 0.12;
    addSnareClap(rt, 0.22 + k * 0.055);
  }
}

// ---------------------------------------------------------------------------
// 4. SHOT 3 (0:18 - 0:22): Climax Swell, Massive Stadium Crowd Roar & Horn Blast
// ---------------------------------------------------------------------------
function renderShot3Climax(): void {
  // Cinematic stadium impact drums
  add808Kick(18.0, 0.92, 36.71, 0.6);
  add808Kick(18.625, 0.72, 36.71, 0.42);
  addSnareClap(18.625, 0.56);
  add808Kick(19.25, 0.85, 36.71, 0.5);
  add808Kick(19.5, 0.96, 34.65, 0.85); // Massive slow-mo catch impact boom!
  addSnareClap(20.125, 0.52);
  add808Kick(20.75, 0.8, 36.71, 0.55);

  // Soaring championship brass chord across the climax
  addBroadcastBrassChord(18.0, 3.6, [73.42, 146.83, 220.0, 293.66, 349.23], 0.42, 1.35);

  // Stadium horn blast (19.45s - 21.85s) — resonant low brass air-horn/foghorn roar
  {
    const s0 = Math.round(19.45 * SR);
    const dur = 2.45;
    const len = Math.round(dur * SR);
    const lp = new Biquad();
    lp.setLowpass(1450, 1.3);
    const hornFreqs = [110.0, 146.83, 220.0, 221.4, 293.66];
    const ph = hornFreqs.map(() => 0);
    for (let n = 0; n < len; n++) {
      const idx = s0 + n;
      if (idx < 0 || idx >= TOTAL_SAMPLES) continue;
      const t = n / SR;
      const env = smoothstep(0.0, 0.14, t) * (1.0 - smoothstep(1.9, 2.45, t));
      let sig = 0;
      for (let k = 0; k < hornFreqs.length; k++) {
        const detune = 1 + 0.002 * Math.sin(TWO_PI * 4.5 * t + k);
        ph[k] += (TWO_PI * hornFreqs[k] * detune) / SR;
        sig += Math.sin(ph[k]) * 0.45 + Math.sin(2 * ph[k]) * 0.25 + Math.sin(3 * ph[k]) * 0.14;
      }
      const out = softClip(lp.process(sig * 0.35), 1.8) * env * 0.42;
      left[idx] += out * 1.02;
      right[idx] += out * 0.98;
    }
  }

  // Massive stereo stadium crowd roar (17.6s -> 23.25s, fading cleanly out after 22.0s cut!)
  {
    const s0 = Math.round(17.6 * SR);
    const sEnd = Math.round(23.3 * SR);
    const f1L = new Biquad(); f1L.setBandpass(420, 0.85);
    const f2L = new Biquad(); f2L.setBandpass(1150, 0.9);
    const f3L = new Biquad(); f3L.setBandpass(2450, 1.0);
    const f1R = new Biquad(); f1R.setBandpass(460, 0.85);
    const f2R = new Biquad(); f2R.setBandpass(1220, 0.9);
    const f3R = new Biquad(); f3R.setBandpass(2600, 1.0);

    for (let idx = s0; idx < sEnd && idx < TOTAL_SAMPLES; idx++) {
      const t = idx / SR;
      const swellIn = smoothstep(17.6, 19.65, t);
      const fadeOut = 1.0 - smoothstep(21.95, 23.18, t);
      const env = swellIn * fadeOut;
      const wave = 0.86 + 0.14 * Math.sin(TWO_PI * 0.7 * t);

      const nL = rand();
      const nR = rand();
      const roarL = (f1L.process(nL) * 0.6 + f2L.process(nL) * 0.55 + f3L.process(nL) * 0.28) * wave * env * 0.82;
      const roarR = (f1R.process(nR) * 0.6 + f2R.process(nR) * 0.55 + f3R.process(nR) * 0.28) * wave * env * 0.82;
      left[idx] += roarL;
      right[idx] += roarR;
    }
  }
}

// ---------------------------------------------------------------------------
// 5. SHOT 4 (0:22 - 0:25): Quiet Luxury-Box Fade + Crisp Crystal Glass CLINK
// ---------------------------------------------------------------------------
function renderShot4PayoffClink(): void {
  // Ultra-subtle luxury box low room tone (22.0s -> 25.0s) so the clink pops in crystal clarity
  const s0 = Math.round(22.0 * SR);
  const sEnd = Math.round(25.0 * SR);
  const lp = new Biquad();
  lp.setLowpass(220, 0.7);
  for (let idx = s0; idx < sEnd; idx++) {
    const t = idx / SR;
    const env = smoothstep(22.0, 22.4, t) * (1.0 - smoothstep(24.8, 25.0, t));
    const lowBed = Math.sin(TWO_PI * 55 * t) * 0.035 + lp.process(rand()) * 0.025;
    left[idx] += lowBed * env;
    right[idx] += lowBed * env;
  }

  // Crisp, resonant crystal rocks glass hitting dark polished marble rail at 23.55s!
  const addGlassHit = (hitSec: number, amp: number, ringScale: number) => {
    const hs0 = Math.round(hitSec * SR);
    const len = Math.round(0.85 * SR);
    // Physically inspired heavy cut-crystal partials + solid marble thud
    const crystalPartials = [
      { f: 2485, a: 0.42, d: 7.5 },
      { f: 3890, a: 0.28, d: 10.5 },
      { f: 5210, a: 0.22, d: 13.5 },
      { f: 6840, a: 0.16, d: 18.0 },
      { f: 8920, a: 0.1, d: 24.0 },
    ];
    for (let n = 0; n < len; n++) {
      const idx = hs0 + n;
      if (idx < 0 || idx >= TOTAL_SAMPLES) continue;
      const t = n / SR;
      const attack = 1.0 - Math.exp(-t * 2800);
      // Solid marble contact thud + crisp hard-surface transient
      const marbleThud =
        (Math.sin(TWO_PI * 215 * t) * 0.55 +
          Math.sin(TWO_PI * 540 * t) * 0.38 +
          Math.sin(TWO_PI * 1180 * t) * 0.25 +
          rand() * 0.22) *
        Math.exp(-t * 95);

      let ringL = 0;
      let ringR = 0;
      for (const p of crystalPartials) {
        const dec = Math.exp(-t * p.d);
        ringL += Math.sin(TWO_PI * p.f * t) * p.a * dec;
        ringR += Math.sin(TWO_PI * (p.f * 1.0018) * t + 0.18) * p.a * dec;
      }

      left[idx] += (marbleThud + ringL * ringScale) * attack * amp;
      right[idx] += (marbleThud + ringR * ringScale) * attack * amp;
    }
  };

  // Main firm placement clink + subtle natural 42ms secondary settle tap
  addGlassHit(23.55, 0.82, 1.0);
  addGlassHit(23.595, 0.26, 0.45);
}

// ---------------------------------------------------------------------------
// 6. SHOT 5 (0:25 - 0:30): Terminal Software Cue + Deep Final Bass Hit & Fade
// ---------------------------------------------------------------------------
function renderShot5EndCard(): void {
  // 25.00s: Sleek Terminal Software command-line telemetry pulse
  {
    const s0 = Math.round(25.0 * SR);
    const len = Math.round(1.4 * SR);
    for (let n = 0; n < len; n++) {
      const idx = s0 + n;
      if (idx < 0 || idx >= TOTAL_SAMPLES) continue;
      const t = n / SR;
      const blip1 = Math.sin(TWO_PI * 880 * t) * Math.exp(-t * 32) * 0.14;
      const blip2 = t > 0.09 ? Math.sin(TWO_PI * 1320 * (t - 0.09)) * Math.exp(-(t - 0.09) * 26) * 0.12 : 0;
      const lowHum = Math.sin(TWO_PI * 55 * t) * smoothstep(0, 0.06, t) * Math.exp(-t * 1.8) * 0.22;
      left[idx] += blip1 + blip2 + lowHum;
      right[idx] += blip1 * 0.9 + blip2 * 1.1 + lowHum;
    }
  }

  // 26.50s: Deep final cinematic bass hit + warm dark brass resonance + clean fade out
  {
    const s0 = Math.round(26.5 * SR);
    const len = TOTAL_SAMPLES - s0;
    let phSub = 0;
    for (let n = 0; n < len; n++) {
      const idx = s0 + n;
      if (idx < 0 || idx >= TOTAL_SAMPLES) continue;
      const t = n / SR;
      const freq = 36.71 + 78 * Math.exp(-t * 9.5);
      phSub += (TWO_PI * freq) / SR;
      const subEnv = Math.exp(-t * 0.92) * (1 - Math.exp(-t * 280));
      const fadeEnd = 1.0 - smoothstep(2.6, 3.48, t);

      const impactSnap =
        (Math.sin(TWO_PI * 140 * t) * 0.45 + rand() * 0.35) * Math.exp(-t * 42);
      const deepBass = softClip(Math.sin(phSub) * 0.72 + Math.sin(phSub * 2) * 0.24, 1.5) * subEnv;
      const brassTailL =
        (Math.sin(TWO_PI * 73.42 * t) * 0.2 +
          Math.sin(TWO_PI * 110.0 * t) * 0.14 +
          Math.sin(TWO_PI * 146.83 * t) * 0.09) *
        Math.exp(-t * 0.85);
      const brassTailR =
        (Math.sin(TWO_PI * 73.6 * t) * 0.2 +
          Math.sin(TWO_PI * 109.75 * t) * 0.14 +
          Math.sin(TWO_PI * 147.1 * t) * 0.09) *
        Math.exp(-t * 0.85);

      left[idx] += (deepBass + impactSnap + brassTailL) * fadeEnd * 0.85;
      right[idx] += (deepBass + impactSnap + brassTailR) * fadeEnd * 0.85;
    }
  }
}

function writeWavStereo16(outPath: string, chL: Float32Array, chR: Float32Array): void {
  const numSamples = chL.length;
  const dataBytes = numSamples * 4; // 2ch * 16-bit
  const buf = Buffer.alloc(44 + dataBytes);

  // Master brickwall gentle limiter so we never clip before FFmpeg loudnorm
  let peak = 0;
  for (let i = 0; i < numSamples; i++) {
    const a = Math.abs(chL[i]);
    const b = Math.abs(chR[i]);
    if (a > peak) peak = a;
    if (b > peak) peak = b;
  }
  const scale = peak > 0.94 ? 0.94 / peak : 1.0;

  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); // PCM chunk size
  buf.writeUInt16LE(1, 20); // PCM format
  buf.writeUInt16LE(2, 22); // stereo
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const sL = Math.round(clamp(Math.tanh(chL[i] * scale), -1, 1) * 32767);
    const sR = Math.round(clamp(Math.tanh(chR[i] * scale), -1, 1) * 32767);
    buf.writeInt16LE(sL, offset);
    buf.writeInt16LE(sR, offset + 2);
    offset += 4;
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, buf);
  console.log(`[AUDIO] Wrote ${(buf.length / (1024 * 1024)).toFixed(2)} MB WAV -> ${outPath} (peak=${peak.toFixed(3)})`);
}

renderShot1Atmosphere();
renderShot2Beat();
renderShot3Climax();
renderShot4PayoffClink();
renderShot5EndCard();

const outWav = path.resolve(process.cwd(), 'trailer-assets', 'hype_audio_raw.wav');
writeWavStereo16(outWav, left, right);
