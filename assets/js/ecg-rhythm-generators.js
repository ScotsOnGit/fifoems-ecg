/* ecg-rhythm-generators.js: beat-sequence generators for rhythms that are not
 * one cycle repeated forever.
 *
 * Loaded after ecg-renderer.js. Each generator returns:
 *   { beats: [{t, parts, extra?}], window: ms, describe?: fn }
 *
 * Design: a generator owns the TIMING and per-beat morphology; the renderer owns
 * the drawing. Every generator is deterministic from a seed so a URL reproduces a
 * case exactly and a measurement answer stays checkable.
 *
 * Clinical sources for the numbers used here: LITFL ECG Library (see
 * ecg-reference.js SOURCES). Rates and criteria are noted per rhythm.
 */

(function (global) {
  "use strict";

  const Ecg = global.Ecg;
  if (!Ecg) throw new Error("ecg-rhythm-generators: load ecg-renderer.js first");

  // Access the renderer's internals we need. Exposed deliberately for generators.
  const bump = Ecg._bump;
  const makeRng = Ecg.makeRng;

  const BASE = {
    p: 0.125, pDur: 125, pr: 160, qrs: 80,
    rAmp: 1.15, qAmp: -0.09, sAmp: -0.28,
    tAmp: 0.30, tDur: 215, tRiseFrac: 0.30, qt: 360,
  };

  function beat(t, over) {
    const b = Object.assign({}, BASE, over, { t });
    b.parts = Ecg._buildBeatParts(b);
    return b;
  }

  /* QT shortens as rate rises. Bazzet-consistent enough to keep QTc plausible:
   * QT = QTc_target * sqrt(RR/1000), with a floor so wide QRS still fits. */
  function qtForRate(rrMs, targetQtc) {
    return Math.max(220, (targetQtc || 400) * Math.sqrt(rrMs / 1000));
  }

  // ---------------------------------------------------------------- windowing
  // Beats must cover the strip plus margin, and never run out while scrolling.
  const SPAN_MS = 120000;   // 2 minutes either side: plenty for a 6 s strip

  function cover(tStart, tEnd, build) {
    const beats = [];
    build(tStart, tEnd, function push(t, over) {
      if (t >= tStart && t <= tEnd) beats.push(beat(t, over));
    });
    beats.sort(function (a, b) { return a.t - b.t; });
    return { beats: beats };
  }

  // ================================================================ GENERATORS

  /* Sinus arrhythmia: normal sinus rhythm whose rate rises with inspiration and
   * falls with expiration. Cyclical, not random: this is autonomic, not an
   * arrhythmia and not a block. LITFL: a normal finding, common in the young/fit. */
  function sinusArrhythmia(opts) {
    const baseRate = opts.rate || 72;
    const swing = opts.swing || 0.18;         // +/- fraction of RR
    const respMs = opts.respMs || 4000;       // one respiratory cycle
    const rng = makeRng(opts.seed || 7);
    const beats = [];
    let t = -SPAN_MS / 2;
    let i = 0;
    while (t < SPAN_MS / 2) {
      // RR varies sinusoidally with breathing, plus a touch of noise.
      const phase = Math.sin((2 * Math.PI * t) / respMs);
      const rrBase = 60000 / baseRate;
      const rr = rrBase * (1 - swing * phase) * (1 + (rng() - 0.5) * 0.02);
      beats.push(beat(t, {
        qt: qtForRate(rr, 400),
        tDur: Math.min(215, rr * 0.30),
      }));
      t += rr;
      i++;
    }
    return { beats: beats };
  }

  /* First-degree AV block: PR over 200 ms, constant, every P conducts. */
  function firstDegree(opts) {
    const rr = 60000 / (opts.rate || 70);
    const pr = opts.pr || 280;
    const beats = [];
    let t = -SPAN_MS / 2;
    while (t < SPAN_MS / 2) {
      beats.push(beat(t, { pr: pr, qt: qtForRate(rr, 400), tDur: Math.min(215, rr * 0.30) }));
      t += rr;
    }
    return { beats: beats };
  }

  /* Mobitz I (Wenckebach): PR lengthens beat by beat until a beat is dropped.
   * LITFL: the PR before the dropped beat is longest, the one after is shortest.
   * Note there is still a P wave where the QRS is dropped, it just doesn't conduct. */
  function wenckebach(opts) {
    const cycle = opts.cycle || 4;            // conducted beats per group, then 1 dropped
    const prStart = opts.prStart || 180;
    /* Classic Wenckebach: the PR increments DECREASE each beat (+100, +60, +25).
     * That is what makes the RR progressively shorten, which is the observation
     * clinicians use to spot it. Equal increments give a constant RR: correct
     * arithmetic but it hides the diagnostic pattern. */
    const prInc = opts.prInc || [100, 60, 25];
    // The ATRIUM is unaffected by AV block, so P waves march on a constant clock.
    const pp = opts.pp || 900;                // P-to-P interval, ms
    const beats = [];
    let k = 0;
    // `t` is the P wave time: the atrium fires on its own constant clock. The
    // QRS is placed at P + PR, so as PR grows the R creeps closer to the next P
    // and the RR shortens. That is the mechanism behind the grouping.
    for (let t = -SPAN_MS / 2; t < SPAN_MS / 2; t += pp) {
      const posInGroup = k % cycle;
      let pr = prStart;
      for (let i = 0; i < posInGroup; i++) pr += prInc[Math.min(i, prInc.length - 1)];
      const dropped = (posInGroup === cycle - 1);

      // Every P is drawn. On a dropped beat there is simply no QRS after it.
      beats.push(beat(t + pr, dropped ? {
        p: BASE.p, pDur: BASE.pDur, pr: pr,
        qrs: 1, rAmp: 0, qAmp: 0, sAmp: 0, tAmp: 0,
      } : {
        pr: pr,
        qt: qtForRate(pp * cycle / (cycle - 1), 400),
        tDur: 200,
      }));
      k++;
    }
    return { beats: beats };
  }

  /* Mobitz II: PR constant on conducted beats, then a beat drops without warning.
   * The distinction from Wenckebach is exactly that the PR does not lengthen. */
  function mobitzII(opts) {
    const cycle = opts.cycle || 5;              // 4 conducted, then 1 dropped
    const pr = opts.pr === undefined ? 170 : opts.pr;
    const rr = 60000 / (opts.rate || 76);       // ATRIAL rate: P waves march on
    const beats = [];
    let t = -SPAN_MS / 2;
    let k = 0;
    while (t < SPAN_MS / 2) {
      const dropped = (k % cycle === cycle - 1);
      if (dropped) {
        // A P wave with no QRS. The atrium is unaffected: the next P arrives on
        // schedule, so the ventricular pause is one RR, not two or three.
        beats.push(beat(t, {
          p: BASE.p, pDur: BASE.pDur, pr: pr,
          qrs: 1, rAmp: 0, qAmp: 0, sAmp: 0, tAmp: 0,
        }));
      } else {
        beats.push(beat(t, {
          pr: pr,
          qt: qtForRate(rr, 400),
          tDur: Math.min(215, rr * 0.30),
        }));
      }
      t += rr;                                  // atrial clock never pauses
      k++;
    }
    return { beats: beats };
  }

  /* Third-degree (complete) AV block: atria and ventricles run independent
   * pacemakers. LITFL: no relationship between P waves and QRS complexes.
   * P rate ~90, ventricular escape ~38, wide idioventricular complexes. */
  function thirdDegree(opts) {
    const atrialRate = opts.atrialRate || 92;
    const ventRate = opts.ventRate || 38;
    const pRR = 60000 / atrialRate;
    const vRR = 60000 / ventRate;
    const beats = [];

    // Ventricular beats: wide, no P (P is drawn separately below).
    let tv = -SPAN_MS / 2;
    while (tv < SPAN_MS / 2) {
      beats.push(beat(tv, {
        p: null,
        qrs: opts.qrs || 150,               // wide idioventricular
        rAmp: 0.85, tAmp: 0.35, tDur: 240, tRiseFrac: 0.40,
        qt: qtForRate(vRR, 450),
      }));
      tv += vRR;
    }

    // Atrial P waves: independent clock, drawn as P-only beats.
    let tp = -SPAN_MS / 2 + 130;
    while (tp < SPAN_MS / 2) {
      beats.push(beat(tp, {
        p: BASE.p, pDur: BASE.pDur, pr: 160,
        qrs: 1, rAmp: 0, qAmp: 0, sAmp: 0, tAmp: 0,
      }));
      tp += pRR;
    }

    beats.sort(function (a, b) { return a.t - b.t; });
    return { beats: beats };
  }

  /* Atrial fibrillation: irregularly irregular, no P waves, fibrillatory
   * baseline. LITFL: narrow QRS (unless aberrancy), absent P, chaotic baseline. */
  function atrialFibrillation(opts) {
    const rng = makeRng(opts.seed || 11);
    const meanRate = opts.rate || 112;
    const beats = [];
    let t = -SPAN_MS / 2;
    while (t < SPAN_MS / 2) {
      // RR is genuinely random in AF, so a wide spread is correct here.
      const rr = (60000 / meanRate) * (0.62 + rng() * 0.82);
      beats.push(beat(t, {
        p: null,
        qt: qtForRate(rr, 400),
        tDur: Math.min(200, rr * 0.28),
      }));
      t += rr;
    }
    // Fibrillatory baseline: low-amplitude, high-frequency, irregular.
    const fSeed = opts.seed || 11;
    const flicker = function (tt) {
      // Sum of incommensurate sines gives a suitably chaotic wobble.
      return 0.035 * Math.sin((2 * Math.PI * tt) / 137 + fSeed) +
             0.025 * Math.sin((2 * Math.PI * tt) / 83 + fSeed * 2) +
             0.018 * Math.sin((2 * Math.PI * tt) / 211 + fSeed * 3);
    };
    return { beats: beats, extra: flicker };
  }

  /* Atrial flutter: sawtooth flutter waves at ~300/min, QRS at a fixed ratio.
   * LITFL: typical flutter ~300 bpm atrial, 2:1 block giving ~150 ventricular. */
  function atrialFlutter(opts) {
    const atrialRate = opts.atrialRate || 300;
    const ratio = opts.ratio || 2;              // 2:1, 3:1, 4:1
    const ventRate = atrialRate / ratio;
    const fRR = 60000 / atrialRate;
    const vRR = 60000 / ventRate;
    const beats = [];
    let tv = -SPAN_MS / 2;
    while (tv < SPAN_MS / 2) {
      beats.push(beat(tv, {
        p: null,                                 // flutter waves drawn separately
        // A small T: at 300/min the sawtooth must stay visible between complexes.
        tAmp: 0.14,
        qt: qtForRate(vRR, 400),
        tDur: Math.min(160, vRR * 0.22),
      }));
      tv += vRR;
    }
    /* Sawtooth flutter waves.
     *
     * Flutter waves are CONTINUOUS (there is no flat isoelectric baseline) and
     * 0.2-0.3 mV tall. The shape that reads as a sawtooth is a rounded, slow
     * upstroke followed by a sharp downstroke: not a linear ramp, which just
     * looks like a staircase.
     *
     * Amplitude matters: at 0.02 mV the sawtooth is invisible under the T wave
     * and the strip reads as sinus rhythm with P waves.
     */
    const fAmp = opts.flutterAmp || 0.22;       // 2.2 mm
    const flutter = function (tt) {
      const ph = ((tt % fRR) + fRR) % fRR;
      const c = ph / fRR;                        // 0..1 across one flutter cycle
      let s;
      if (c < 0.8) {
        const u = c / 0.8;
        s = 0.5 - 0.5 * Math.cos(Math.PI * u);   // smooth rounded upstroke
      } else {
        const u = (c - 0.8) / 0.2;
        s = 1 - u * u;                            // fast downstroke
      }
      return (s - 0.5) * 2 * fAmp;
    };
    return { beats: beats, extra: flutter };
  }

  /* Premature ventricular complexes in bigeminy: every second beat is an early,
   * wide, bizarre QRS with no preceding P and a discordant T wave. */
  function bigeminy(opts) {
    const rr = 60000 / (opts.rate || 72);
    const coupling = opts.coupling || 420;      // normal beat -> PVC distance
    const beats = [];
    let t = -SPAN_MS / 2;
    while (t < SPAN_MS / 2) {
      // Normal sinus beat
      beats.push(beat(t, { qt: qtForRate(rr, 400), tDur: Math.min(215, rr * 0.28) }));
      // PVC: early, wide, no P, T wave opposite in direction to the main deflection
      beats.push(beat(t + coupling, {
        p: null,
        qrs: 150, rAmp: 1.05, qAmp: 0, sAmp: -0.55,
        tAmp: -0.40, tDur: 260, tRiseFrac: 0.35,
        qt: 470,
      }));
      const pause = rr - coupling;              // compensatory pause
      t += coupling + pause;
    }
    return { beats: beats };
  }

  /* Ventricular tachycardia: wide, regular, fast, no P waves.
   * LITFL: broad complex tachycardia, treat as VT until proven otherwise. */
  function ventricularTachycardia(opts) {
    const rr = 60000 / (opts.rate || 168);
    const beats = [];
    let t = -SPAN_MS / 2;
    while (t < SPAN_MS / 2) {
      beats.push(beat(t, {
        p: null,
        qrs: opts.qrs || 150,
        rAmp: 1.35, qAmp: 0, sAmp: -0.45,
        tAmp: -0.45, tDur: 230, tRiseFrac: 0.38,
        qt: Math.min(300, rr * 0.62),
      }));
      t += rr;
    }
    return { beats: beats };
  }

  /* Ventricular fibrillation: no discrete complexes at all. Fine or coarse
   * chaotic undulation. There is nothing to measure, which is the point. */
  function ventricularFibrillation(opts) {
    const rng = makeRng(opts.seed || 3);
    const coarse = opts.coarse !== false;
    const amp = coarse ? 0.32 : 0.12;
    // Pre-roll a random walk so the waveform is reproducible but chaotic.
    const N = 2048;
    const walk = new Float32Array(N);
    let acc = 0, vel = 0;
    for (let i = 0; i < N; i++) {
      vel += (rng() - 0.5) * 0.9;
      vel *= 0.93;
      acc += vel;
      acc *= 0.985;
      walk[i] = acc;
    }
    // normalise
    let mx = 0;
    for (let i = 0; i < N; i++) mx = Math.max(mx, Math.abs(walk[i]));
    for (let i = 0; i < N; i++) walk[i] = (walk[i] / (mx || 1)) * amp;

    const vf = function (tt) {
      // Map time to the walk with a slow drift so it evolves over the strip.
      const idx = ((tt * 0.55) % N + N) % N;
      const i0 = Math.floor(idx), i1 = (i0 + 1) % N, f = idx - i0;
      const base = walk[i0] * (1 - f) + walk[i1] * f;
      // A slow wobble keeps it from looking like a repeating loop.
      const slow = 0.16 * Math.sin((2 * Math.PI * tt) / 1700);
      const slow2 = 0.10 * Math.sin((2 * Math.PI * tt) / 640);
      return base + slow + slow2;
    };
    return { beats: [], extra: vf };
  }

  /* Asystole: no electrical activity. A flat line, with only the tiniest amount
   * of baseline drift so it does not look like a broken renderer. */
  function asystole() {
    return {
      beats: [],
      extra: function (tt) {
        return 0.006 * Math.sin((2 * Math.PI * tt) / 2900) +
               0.004 * Math.sin((2 * Math.PI * tt) / 1700);
      },
    };
  }

  /* Supraventricular tachycardia (AVNRT): fast, regular, narrow, P waves hidden
   * inside or just after the QRS. LITFL: narrow complex, no visible P wave. */
  function svt(opts) {
    const rr = 60000 / (opts.rate || 180);
    const beats = [];
    let t = -SPAN_MS / 2;
    while (t < SPAN_MS / 2) {
      beats.push(beat(t, {
        p: null,                              // P buried in the QRS at this rate
        qrs: 80,
        qt: Math.min(260, rr * 0.5),
        tDur: Math.min(150, rr * 0.25),
        tAmp: 0.22,
      }));
      t += rr;
    }
    return { beats: beats };
  }

  // Simple rate-only variants fall out of the base model.
  function sinusAtRate(opts) {
    const rr = 60000 / (opts.rate || 80);
    const beats = [];
    let t = -SPAN_MS / 2;
    while (t < SPAN_MS / 2) {
      beats.push(beat(t, {
        pr: opts.pr || 160,
        qt: qtForRate(rr, 400),
        tDur: Math.min(215, rr * 0.30),
        tAmp: opts.tAmp !== undefined ? opts.tAmp : 0.30,
      }));
      t += rr;
    }
    return { beats: beats };
  }


  /* Polymorphic VT / Torsades de Pointes.
   *
   * LITFL: PVT has multiple ventricular foci, so the QRS varies continuously in
   * amplitude, axis and duration. TdP is the specific form occurring on a prolonged
   * QT, where the complexes "twist" around the isoelectric line, and it is often
   * initiated by R-on-T.
   *
   * Modelled as wide complexes whose amplitude is modulated by a slow sine (the
   * "twist") plus beat-to-beat variation. Requiring a long QT before the run is
   * what distinguishes TdP from plain PVT.
   */
  function torsades(opts) {
    const rr = 60000 / (opts.rate || 210);
    const twistMs = opts.twistMs || 2200;      // one full twist cycle
    const beats = [];
    const rng = makeRng(opts.seed || 17);
    let t = -SPAN_MS / 2;
    while (t < SPAN_MS / 2) {
      // The twist: amplitude AND polarity swing through the run.
      const phase = Math.sin((2 * Math.PI * t) / twistMs);
      const jitter = 1 + (rng() - 0.5) * 0.25;
      beats.push(beat(t, {
        p: null,
        qrs: 140 + rng() * 40,
        rAmp: (opts.amp || 1.1) * phase * jitter,
        qAmp: 0,
        sAmp: -0.5 * phase * jitter,
        tAmp: -0.35 * phase,
        tDur: 200,
        qt: 300,
      }));
      t += rr * (0.92 + rng() * 0.16);
    }
    return { beats: beats };
  }

  /* High-grade second-degree AV block.
   *
   * LITFL: second-degree block with a P:QRS ratio of 3:1 or higher, giving an
   * extremely slow ventricular rate, but some P-QRS relationship is preserved
   * (which separates it from third degree).
   */
  function highGradeBlock(opts) {
    const ratio = opts.ratio || 4;             // P per QRS
    const pp = opts.pp || 430;                 // atrial rate ~140
    const pr = opts.pr === undefined ? 220 : opts.pr;
    const wide = opts.wide !== false;
    const beats = [];
    let k = 0;
    for (let t = -SPAN_MS / 2; t < SPAN_MS / 2; t += pp) {
      const conduct = (k % ratio === 0);
      if (conduct) {
        beats.push(beat(t + pr, {
          pr: pr,
          qrs: wide ? 150 : 90,
          rAmp: 1.0,
          qt: 440,
          tDur: 220,
        }));
      } else {
        beats.push(beat(t + pr, {
          p: BASE.p, pDur: BASE.pDur, pr: pr,
          qrs: 1, rAmp: 0, qAmp: 0, sAmp: 0, tAmp: 0,
        }));
      }
      k++;
    }
    return { beats: beats };
  }

  /* Fixed-ratio AV block (2:1 or 3:1).
   *
   * Same mechanism as high-grade but at low ratios. At 2:1 you cannot compare two
   * consecutive PRs, so Mobitz I cannot be told from Mobitz II: which is exactly
   * the teaching point.
   */
  function fixedRatioBlock(opts) {
    return highGradeBlock(Object.assign({ wide: false }, opts, {
      ratio: opts.ratio || 2,
      pp: opts.pp || 400,
    }));
  }

  /* Accelerated idioventricular rhythm.
   *
   * LITFL: regular, rate typically 50-120 bpm, 3 or more ventricular complexes with
   * QRS > 120 ms, often fusion and capture beats. Usually a reperfusion rhythm and
   * usually benign. Rate is what separates it from escape (<50) and VT (>110).
   */
  function aivr(opts) {
    const rate = opts.rate || 75;
    const rr = 60000 / rate;
    const beats = [];
    let t = -SPAN_MS / 2;
    while (t < SPAN_MS / 2) {
      beats.push(beat(t, {
        p: null,                              // ventricular origin, no conducted P
        qrs: 150, rAmp: 0.95, qAmp: 0, sAmp: -0.45,
        tAmp: -0.35, tDur: 230, tRiseFrac: 0.36,
        qt: 450,
      }));
      t += rr;
    }
    // A dissociated P wave drifting through, as LITFL describes.
    const pBeats = [];
    const pRate = 80;
    for (let pt = -SPAN_MS / 2 + 210; pt < SPAN_MS / 2; pt += 60000 / pRate) {
      pBeats.push(beat(pt, {
        p: BASE.p * 0.9, pDur: BASE.pDur, pr: 160,
        qrs: 1, rAmp: 0, qAmp: 0, sAmp: 0, tAmp: 0,
      }));
    }
    beats.push.apply(beats, pBeats);
    beats.sort(function (a, b) { return a.t - b.t; });
    return { beats: beats };
  }

  /* Ventricular escape rhythm: same morphology as AIVR but slower than 50.
   * LITFL: rates under 50 with a wide QRS are an escape rhythm, not AIVR. */
  function ventricularEscape(opts) {
    const rr = 60000 / (opts.rate || 32);
    const beats = [];
    for (let t = -SPAN_MS / 2; t < SPAN_MS / 2; t += rr) {
      beats.push(beat(t, {
        p: null,
        qrs: 160, rAmp: 0.85, qAmp: 0, sAmp: -0.40,
        tAmp: -0.32, tDur: 250, tRiseFrac: 0.36,
        qt: 480,
      }));
    }
    return { beats: beats };
  }

  /* Accelerated junctional rhythm: narrow complexes, 60-100 bpm, P waves either
   * absent or inverted with a short PR (retrograde). LITFL: inverted P with PR
   * under 120 ms indicates a junctional origin. */
  function acceleratedJunctional(opts) {
    const rr = 60000 / (opts.rate || 75);
    const beats = [];
    for (let t = -SPAN_MS / 2; t < SPAN_MS / 2; t += rr) {
      beats.push(beat(t, {
        // Retrograde P: drawn negative and very close to the QRS.
        p: -0.09, pDur: 100, pr: 90,
        qrs: 80, rAmp: 1.0,
        tAmp: 0.28, tDur: 210, qt: 380,
      }));
      t = t; // eslint no-op
    }
    return { beats: beats };
  }

  /* Isolated PVCs: occasional early wide complexes on a normal sinus background.
   * LITFL: no preceding P, wide and bizarre, discordant T, compensatory pause. */
  function isolatedPVC(opts) {
    const rate = opts.rate || 72;
    const rr = 60000 / rate;
    const every = opts.every || 6;             // one PVC every N sinus beats
    const coupling = opts.coupling || 430;
    const beats = [];
    let t = -SPAN_MS / 2;
    let k = 0;
    while (t < SPAN_MS / 2) {
      if (k > 0 && k % every === 0) {
        // PVC
        beats.push(beat(t, {
          p: null,
          qrs: 150, rAmp: 1.0, qAmp: 0, sAmp: -0.55,
          tAmp: -0.40, tDur: 250, tRiseFrac: 0.35, qt: 470,
        }));
        t += coupling + (rr * 2 - coupling);     // compensatory pause
      } else {
        beats.push(beat(t, { qt: qtForRate(rr, 400), tDur: Math.min(215, rr * 0.30) }));
        t += rr;
      }
      k++;
    }
    return { beats: beats };
  }


  /* Atrioventricular re-entry tachycardia (AVRT).
   *
   * LITFL: a re-entry circuit between the AV node and an accessory pathway.
   *  - ORTHODROMIC: anterograde via the AV node, so the QRS is NARROW. Rate
   *    200-300. Retrograde P waves are visible with a LONG RP interval (the P
   *    sits well after the QRS, because the impulse has to travel back up the
   *    accessory pathway). Pre-excitation features are LOST.
   *  - ANTIDROMIC: anterograde via the pathway, so the QRS is WIDE and looks like
   *    VT. Rate is slower than orthodromic.
   *
   * The distinguishing feature from AVNRT is the RP interval: AVNRT buries the P
   * inside or just after the QRS, AVRT puts it late.
   */
  function avrt(opts) {
    const antidromic = !!opts.antidromic;
    const rate = opts.rate || (antidromic ? 190 : 240);
    const rr = 60000 / rate;
    // RP interval: for orthodromic the P comes back up the pathway, so it lands
    // roughly two-thirds of the way through the cycle.
    const rp = opts.rp || (antidromic ? rr * 0.62 : rr * 0.58);
    const beats = [];
    let t = -SPAN_MS / 2;
    while (t < SPAN_MS / 2) {
      // The beat's `t` is the R apex. A retrograde P sits BEFORE it by
      // (rr - rp), so placing the P at onset = t - (rr - rp) would put it in the
      // previous cycle; instead we place a P attributable to THIS cycle at
      // t + rp - rr (i.e. just before this R) which is what makes RP visible.
      beats.push(beat(t, {
        p: 0.10,
        pr: 160,                     // unused: the P is retrograde (retroP)
        qrs: antidromic ? 150 : 80,
        rAmp: antidromic ? 1.0 : 0.75,
        qAmp: antidromic ? 0 : -0.05,
        sAmp: antidromic ? -0.45 : -0.18,
        tAmp: antidromic ? -0.30 : 0.16,
        tDur: antidromic ? 210 : Math.min(130, rr * 0.22),
        qt: Math.min(320, rr * 0.5),
        retroP: Math.round(rp),       // renderer draws this P after the QRS
      }));
      t += rr;
    }
    return { beats: beats };
  }

  /* Pre-excited atrial fibrillation (AF with WPW).
   *
   * LITFL: rate over 200, IRREGULAR, with some intervals far shorter than the AV
   * node could ever conduct (up to 300 bpm), WIDE QRS via the accessory pathway,
   * and subtle beat-to-beat variation in QRS morphology. The AXIS STAYS STABLE,
   * which is what separates it from polymorphic VT.
   *
   * This is the rhythm where AV nodal blockers are dangerous: blocking the node
   * preferences conduction down the pathway and can precipitate VF.
   */
  function afPreExcited(opts) {
    const rng = makeRng(opts.seed || 20261212);
    const beats = [];
    let t = -SPAN_MS / 2;
    let i = 0;
    while (t < SPAN_MS / 2) {
      // Irregularly irregular, with a wide spread from ~200 to ~300 bpm. The very
      // short intervals are the pathway conducting faster than the AV node could.
      const rate = 195 + rng() * 115;
      const rr = 60000 / rate;
      // Beat-to-beat QRS variation: the fusion between pathway and nodal
      // conduction changes slightly each beat, so the morphology wobbles. The
      // AXIS is held constant -- that is the discriminator from polymorphic VT.
      const varAmp = 0.92 + rng() * 0.16;
      beats.push(beat(t, {
        p: null,                       // fibrillating atria, no discrete P
        qrs: 135 + Math.round(rng() * 25),
        rAmp: 1.05 * varAmp,
        qAmp: 0,
        sAmp: -0.42 * varAmp,
        tAmp: -0.28,
        tDur: 200,
        qt: 300,
        _axisStable: true,
      }));
      t += rr;
      i++;
    }
    return { beats: beats };
  }


  /* Interpolated PVC.
   *
   * LITFL: a PVC that falls between two normal beats WITHOUT disturbing the
   * underlying rhythm -- it is squeezed in, so there is no compensatory pause.
   * The RR containing it is correspondingly short, and the next sinus P arrives
   * exactly on time. This is the one PVC pattern where the rhythm is unbroken,
   * which is why it is worth learning separately from the usual PVC.
   */
  function interpolatedPVC(opts) {
    const rate = opts.rate || 72;
    const rr = 60000 / rate;
    const every = opts.every || 3;             // one interpolated PVC every N beats
    const beats = [];
    let t = -SPAN_MS / 2;
    let k = 0;
    while (t < SPAN_MS / 2) {
      const thisT = t;
      beats.push(beat(thisT, { qt: qtForRate(rr, 400), tDur: Math.min(215, rr * 0.30) }));
      t += rr;                                  // the sinus clock runs on regardless
      k++;
      if (k % every === 0) {
        /* An interpolated PVC is squeezed BETWEEN two sinus beats without
         * disturbing the sinus clock: the next sinus P still arrives exactly one
         * RR after this one. Appending it with its own interval (as a first
         * attempt did) shifted every following beat and produced three different
         * RR values, which is an ordinary PVC with a pause -- the opposite of the
         * diagnosis. The PVC sits between, so the sinus RRs stay constant. */
        const pvcT = thisT + rr * 0.42;
        beats.push(beat(pvcT, {
          p: null,
          qrs: 145, rAmp: 0.95, qAmp: 0, sAmp: -0.60,
          tAmp: -0.38, tDur: 240, tRiseFrac: 0.35, qt: 450,
        }));
      }
    }
    beats.sort((a, b) => a.t - b.t);
    return { beats: beats };
  }

  /* Premature atrial complex.
   *
   * LITFL: an ABNORMAL (non-sinus) P wave followed by a normal narrow QRS. The
   * ectopic P may reach the SA node and reset it, so the pause afterwards is NOT
   * fully compensatory -- unlike a PVC. That difference is the discriminator.
   */
  function prematureAtrialComplex(opts) {
    const rate = opts.rate || 72;
    const rr = 60000 / rate;
    const every = opts.every || 5;
    const beats = [];
    let t = -SPAN_MS / 2;
    let k = 0;
    while (t < SPAN_MS / 2) {
      if (k > 0 && k % every === 0) {
        /* The ectopic must FIRE EARLY. Placing it a full RR after the previous
         * sinus beat and then adding a long gap produces a pause with no
         * prematurity at all -- the strip shows a normal beat, a gap, a normal
         * beat, and nothing that reads as a premature complex. Pull it in to
         * ~0.55 of the cycle, then let the SA node reset so the following beat
         * comes one near-normal RR later (non-compensatory). */
        t -= rr * 0.45;
        beats.push(beat(t, {
          p: 0.09,              // flatter than the sinus P
          pAngle: -10,          // different axis: inverted-ish in II, the giveaway
          pr: 150,
          qrs: 80,              // normal narrow QRS
          qt: qtForRate(rr, 400), tDur: Math.min(215, rr * 0.30),
        }));
        // Non-compensatory: SA node reset, so the next sinus beat follows a
        // near-normal RR rather than the full 2*RR a PVC would give.
        t += rr * 0.97;
      } else {
        beats.push(beat(t, { qt: qtForRate(rr, 400), tDur: Math.min(215, rr * 0.30) }));
        t += rr;
      }
      k++;
    }
    return { beats: beats };
  }

  /* Premature junctional complex.
   *
   * LITFL: narrow QRS with EITHER no preceding P wave OR a retrograde P that may
   * sit before, during or after the QRS. If before, the PR is < 120 ms and the P
   * is inverted in II, III and aVF. Followed by a compensatory pause.
   *
   * The discriminator from a PAC is that PR of under 120 ms (or an absent P).
   */
  function prematureJunctionalComplex(opts) {
    const rate = opts.rate || 72;
    const rr = 60000 / rate;
    const every = opts.every || 5;
    const beats = [];
    let t = -SPAN_MS / 2;
    let k = 0;
    while (t < SPAN_MS / 2) {
      if (k > 0 && k % every === 0) {
        /* Fire EARLY, the same correction the PAC needed: a full-RR ectopic
         * followed by a long gap is just a pause, with no prematurity to see. */
        t -= rr * 0.45;
        // Retrograde P just ahead of a junctional QRS: PR well under 120 ms.
        beats.push(beat(t, {
          p: -0.07,             // inverted: junctional activation runs up the atria
          pAngle: -60,
          pr: 80,               // < 120 ms is what makes it junctional not atrial
          qrs: 78,
          qt: qtForRate(rr, 400), tDur: Math.min(215, rr * 0.30),
        }));
        /* COMPENSATORY, unlike a PAC: the ectopic does not reset the SA node, so
         * the interval surrounding it totals 2 x RR. */
        t += rr * 1.45;
      } else {
        beats.push(beat(t, { qt: qtForRate(rr, 400), tDur: Math.min(215, rr * 0.30) }));
        t += rr;
      }
      k++;
    }
    return { beats: beats };
  }

  /* Atrial paced rhythm.
   *
   * LITFL: atrial pacing shows a pacing SPIKE followed by a P wave, then the
   * normal intrinsic QRS (narrow) because conduction through the AV node is
   * intact. Contrast ventricular pacing, where the spike precedes a WIDE QRS.
   */
  function atrialPaced(opts) {
    const rate = opts.rate || 65;
    const rr = 60000 / rate;
    const beats = [];
    let t = -SPAN_MS / 2;
    while (t < SPAN_MS / 2) {
      /* The spike lands immediately before the P wave, so the beat is anchored on
       * the P. A narrow QRS afterwards is what proves the AV node is conducting. */
      beats.push(beat(t, {
        pr: 165,
        qrs: 82,
        qt: qtForRate(rr, 400), tDur: Math.min(215, rr * 0.30),
        atrialSpike: true,
      }));
      t += rr;
    }
    return { beats: beats };
  }

  /* Dual chamber (DDD) paced rhythm.
   *
   * LITFL: two spikes per cycle -- one before the P (atrial) and one before the
   * QRS (ventricular). The ventricular spike produces the broad LBBB-like QRS.
   * The atrial-to-ventricular spike interval is the paced AV delay.
   */
  function dualChamberPaced(opts) {
    const rate = opts.rate || 60;
    const rr = 60000 / rate;
    const avDelay = opts.avDelay || 180;
    const beats = [];
    let t = -SPAN_MS / 2;
    while (t < SPAN_MS / 2) {
      beats.push(beat(t, {
        pr: avDelay,
        qrs: 150, rAmp: 1.0, qAmp: 0, sAmp: -0.42,
        tAmp: -0.30, tDur: 205, qt: 440,
        atrialSpike: true,
        ventricularSpike: true,
      }));
      t += rr;
    }
    return { beats: beats };
  }

  global.EcgGenerators = {
    sinusArrhythmia,
    firstDegree,
    torsades,
    highGradeBlock,
    fixedRatioBlock,
    aivr,
    ventricularEscape,
    acceleratedJunctional,
    isolatedPVC,
    wenckebach,
    mobitzII,
    thirdDegree,
    atrialFibrillation,
    atrialFlutter,
    bigeminy,
    ventricularTachycardia,
    ventricularFibrillation,
    asystole,
    svt,
    sinusAtRate,
    avrt,
    afPreExcited,
    interpolatedPVC,
    prematureAtrialComplex,
    prematureJunctionalComplex,
    atrialPaced,
    dualChamberPaced,
  };
})(window);
