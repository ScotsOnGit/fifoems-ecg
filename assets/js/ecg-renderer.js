/*
 * ecg-renderer.js: generated ECG strips with true calibration.
 *
 * Design principles
 * ----------------
 * 1. One renderer, many rhythms. A rhythm is a parameter set, never a new file.
 * 2. The grid is the source of truth. 25 mm/s, 10 mm/mV, 1 mm small square.
 * 3. Everything measurable is derived from the same numbers that draw it, so a
 *    learner measuring the strip gets the answer the generator intended.
 * 4. Deterministic. A rhythm + a seed always yields the same strip, so a
 *    measurement answer is checkable and a URL reproduces a case exactly.
 *
 * Calibration constants
 * ---------------------
 *   25 mm/s  -> 1 small square (1 mm) = 40 ms, 1 big square (5 mm) = 200 ms
 *   5 big squares = 1 s
 *   10 mm/mV -> 1 mV = 10 mm = 2 big squares
 */

(function (global) {
  "use strict";

  // ---------------------------------------------------------------- constants
  const MM_PER_S = 25;
  const MM_PER_MV = 10;
  const SMALL_MM = 1;
  const BIG_SQUARES = 5;

  const COLORS = {
    bg: "#000000",
    gridMinor: "rgba(64, 156, 255, 0.12)",
    gridMajor: "rgba(64, 156, 255, 0.28)",
    trace: "#2fa8ff",
    traceGlow: "rgba(47, 168, 255, 0.55)",
    label: "rgba(190, 225, 255, 0.95)",
    caliper: "rgba(255, 214, 102, 0.95)",
    caliperDim: "rgba(255, 214, 102, 0.25)",
  };

  // ------------------------------------------------------------ deterministic rng
  // mulberry32: small, fast, good enough, and identical across engines.
  function makeRng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ------------------------------------------------------------------ waveforms
  // Asymmetric, edge-normalised Gaussian bump.
  //
  // A real P and T wave are NOT symmetric: they rise slowly and fall faster, and
  // they are bell-shaped rather than flat-topped. A symmetric raised cosine makes
  // them look narrow and spiky, which is the wrong morphology.
  //
  //   rise  ms from the peak back to zero (upstroke)
  //   fall  ms from the peak forward to zero (downstroke)
  //
  // The Gaussian is offset and rescaled so its value is exactly zero at both
  // support edges, keeping the isoelectric line flat with no step.
  // 2.2 keeps the visible base width close to the nominal duration. Higher values
  // pull the shoulders in and the wave reads as too narrow again.
  const GAUSS_K = 2.2;

  /* Trapezoid with rounded shoulders: rise, FLAT TOP, fall.
   *
   * A wide QRS is not a tall narrow spike: it is a broad, slurred complex with a
   * plateau. A Gaussian always comes to a point, so a 150 ms "wide" complex drawn
   * with a Gaussian still looks like a narrow spike at a glance. Wide bundles use
   * this instead.
   */
  function plateau(dt, amp, halfWidth, shoulder) {
    const a = Math.abs(dt);
    if (a > halfWidth) return 0;
    if (a <= halfWidth - shoulder) return amp;
    const u = (a - (halfWidth - shoulder)) / shoulder;
    return amp * 0.5 * (1 + Math.cos(Math.PI * u));
  }

  function bump(dt, amp, rise, fall) {
    const w = dt < 0 ? rise : fall;
    if (dt < -rise || dt > fall) return 0;
    const s = w / GAUSS_K;
    const g = Math.exp(-0.5 * (dt / s) * (dt / s));
    const edge = Math.exp(-0.5 * GAUSS_K * GAUSS_K);
    return amp * (g - edge) / (1 - edge);
  }

  /*
   * A rhythm definition describes one cardiac cycle in milliseconds relative to
   * the R apex (t=0), plus how beats are spaced.
   *
   *   rate        nominal bpm (used for the regular RR interval)
   *   irregular   { jitter: 0..1 }: RR varies; needs a seed to be reproducible
   *   p           P wave amplitude in mV, or null if absent
   *   pr          P-to-R interval in ms (P wave onset to QRS onset)
   *   qrs         QRS duration in ms
   *   tAmp        T wave amplitude in mV
   *   qt          QRS onset to T end in ms (used to place the T)
   *   wander      baseline wander amplitude in mV
   */
  const RHYTHMS = {
    nsr: {
      id: "nsr",
      label: "Normal Sinus Rhythm",
      rate: 80,
      irregular: null,
      p: 0.125,
      pDur: 125,        // P base width, ms: visible base lands ~95-105 ms
      pr: 160,
      qrs: 80,
      tAmp: 0.30,
      tDur: 215,        // T base width, ms: visible base lands ~180 ms
      tRiseFrac: 0.30,  // asymmetric: slow upstroke, faster downstroke
      qt: 360,          // QRS onset to T end. At 80 bpm this gives QTc 416 (Bazett)
                        // and 396 (Fridericia): normal for both sexes. A QT of 400
                        // here would correct to 462 ms and be labelled prolonged.
      wander: 0.02,
    },

    /* ---------------------------------------------------------------- sinus */
    bradycardia: {
      id: "bradycardia", label: "Sinus Bradycardia", rate: 44,
      p: 0.125, pDur: 125, pr: 160, qrs: 80, tAmp: 0.30, tDur: 215,
      tRiseFrac: 0.30, qt: 430, wander: 0.02,
    },
    tachycardia: {
      id: "tachycardia", label: "Sinus Tachycardia", rate: 126,
      p: 0.125, pDur: 110, pr: 140, qrs: 76, tAmp: 0.26, tDur: 165,
      tRiseFrac: 0.32, qt: 290, wander: 0.02,
    },
    sinusArrhythmia: {
      id: "sinusArrhythmia", label: "Sinus Arrhythmia", rate: 72, wander: 0.02,
      generator: function (o) { return global.EcgGenerators.sinusArrhythmia(o); },
      genOpts: { rate: 72, swing: 0.18, respMs: 4000 },
    },

    /* ------------------------------------------------------------ AV blocks */
    firstDegree: {
      id: "firstDegree", label: "First-Degree AV Block", rate: 70, wander: 0.02,
      generator: function (o) { return global.EcgGenerators.firstDegree(o); },
      genOpts: { rate: 70, pr: 280 },
    },
    wenckebach: {
      id: "wenckebach", label: "Mobitz I (Wenckebach)", rate: 62, wander: 0.02,
      generator: function (o) { return global.EcgGenerators.wenckebach(o); },
      genOpts: { cycle: 4, prStart: 180, prStep: 65, pp: 900 },
    },
    mobitzII: {
      id: "mobitzII", label: "Mobitz II", rate: 64, wander: 0.02,
      generator: function (o) { return global.EcgGenerators.mobitzII(o); },
      genOpts: { cycle: 5, pr: 170, rate: 76 },   // 76 atrial, 4:5 conduction
    },
    thirdDegree: {
      id: "thirdDegree", label: "Third-Degree (Complete) AV Block", rate: 38, wander: 0.02,
      generator: function (o) { return global.EcgGenerators.thirdDegree(o); },
      genOpts: { atrialRate: 92, ventRate: 38, qrs: 150 },
    },

    /* --------------------------------------------------------------- atrial */
    af: {
      id: "af", label: "Atrial Fibrillation", rate: 112, wander: 0.015,
      generator: function (o) { return global.EcgGenerators.atrialFibrillation(o); },
      genOpts: { rate: 112, seed: 11 },
    },
    flutter: {
      id: "flutter", label: "Atrial Flutter (2:1)", rate: 150, wander: 0.01,
      generator: function (o) { return global.EcgGenerators.atrialFlutter(o); },
      genOpts: { atrialRate: 300, ratio: 2 },
    },
    svt: {
      id: "svt", label: "SVT (AVNRT)", rate: 180, wander: 0.015,
      generator: function (o) { return global.EcgGenerators.svt(o); },
      genOpts: { rate: 180 },
    },
    avrt: {
      id: "avrt", label: "AVRT (orthodromic)", rate: 240, wander: 0.012,
      generator: function (o) { return global.EcgGenerators.avrt(o); },
      genOpts: { rate: 240 },
    },
    afPreExcited: {
      id: "afPreExcited", label: "AF with WPW (pre-excited AF)", rate: 250, wander: 0.01,
      generator: function (o) { return global.EcgGenerators.afPreExcited(o); },
      genOpts: { seed: 20261212 },
    },
    interpolatedPVC: {
      id: "interpolatedPVC", label: "Interpolated PVC", rate: 72, wander: 0.02,
      generator: function (o) { return global.EcgGenerators.interpolatedPVC(o); },
      genOpts: { rate: 72, every: 3 },
    },
    pac: {
      id: "pac", label: "Premature Atrial Complex", rate: 72, wander: 0.02,
      generator: function (o) { return global.EcgGenerators.prematureAtrialComplex(o); },
      genOpts: { rate: 72, every: 5 },
    },
    pjc: {
      id: "pjc", label: "Premature Junctional Complex", rate: 72, wander: 0.02,
      generator: function (o) { return global.EcgGenerators.prematureJunctionalComplex(o); },
      genOpts: { rate: 72, every: 5 },
    },
    atrialPaced: {
      id: "atrialPaced", label: "Atrial paced rhythm", rate: 65, wander: 0.015,
      generator: function (o) { return global.EcgGenerators.atrialPaced(o); },
      genOpts: { rate: 65 },
    },
    dualChamberPaced: {
      id: "dualChamberPaced", label: "Dual chamber (DDD) paced", rate: 60, wander: 0.015,
      generator: function (o) { return global.EcgGenerators.dualChamberPaced(o); },
      genOpts: { rate: 60, avDelay: 180 },
    },

    /* ---------------------------------------------------------- ventricular */
    bigeminy: {
      id: "bigeminy", label: "Ventricular Bigeminy", rate: 72, wander: 0.02,
      generator: function (o) { return global.EcgGenerators.bigeminy(o); },
      genOpts: { rate: 72, coupling: 420 },
    },
    vt: {
      id: "vt", label: "Ventricular Tachycardia", rate: 168, wander: 0.015,
      generator: function (o) { return global.EcgGenerators.ventricularTachycardia(o); },
      genOpts: { rate: 168, qrs: 150 },
    },
    vf: {
      id: "vf", label: "Ventricular Fibrillation", rate: 0, wander: 0,
      generator: function (o) { return global.EcgGenerators.ventricularFibrillation(o); },
      genOpts: { coarse: true, seed: 3 },
    },
    asystole: {
      id: "asystole", label: "Asystole", rate: 0, wander: 0,
      generator: function (o) { return global.EcgGenerators.asystole(o); },
      genOpts: {},
    },

    /* -------------------------------------------------- more ventricular */
    torsades: {
      id: "torsades", label: "Polymorphic VT / Torsades de Pointes", rate: 210, wander: 0,
      generator: function (o) { return global.EcgGenerators.torsades(o); },
      genOpts: { rate: 210, twistMs: 2200, amp: 1.1, seed: 17 },
    },
    aivr: {
      id: "aivr", label: "Accelerated Idioventricular Rhythm", rate: 75, wander: 0.015,
      generator: function (o) { return global.EcgGenerators.aivr(o); },
      genOpts: { rate: 75 },
    },
    ventricularEscape: {
      id: "ventricularEscape", label: "Ventricular Escape Rhythm", rate: 32, wander: 0.015,
      generator: function (o) { return global.EcgGenerators.ventricularEscape(o); },
      genOpts: { rate: 32 },
    },
    isolatedPVC: {
      id: "isolatedPVC", label: "Premature Ventricular Complexes", rate: 72, wander: 0.02,
      generator: function (o) { return global.EcgGenerators.isolatedPVC(o); },
      genOpts: { rate: 72, every: 5, coupling: 430 },
    },

    /* ------------------------------------------------------- more blocks */
    highGradeBlock: {
      id: "highGradeBlock", label: "High-Grade AV Block (4:1)", rate: 35, wander: 0.015,
      generator: function (o) { return global.EcgGenerators.highGradeBlock(o); },
      genOpts: { ratio: 4, pp: 430, pr: 220, wide: true },
    },
    twoToOneBlock: {
      id: "twoToOneBlock", label: "2:1 AV Block", rate: 75, wander: 0.02,
      generator: function (o) { return global.EcgGenerators.fixedRatioBlock(o); },
      genOpts: { ratio: 2, pp: 400, pr: 200 },
    },
    threeToOneBlock: {
      id: "threeToOneBlock", label: "3:1 AV Block", rate: 47, wander: 0.02,
      generator: function (o) { return global.EcgGenerators.fixedRatioBlock(o); },
      genOpts: { ratio: 3, pp: 425, pr: 200 },
    },

    /* --------------------------------------------------- more junctional */
    acceleratedJunctional: {
      id: "acceleratedJunctional", label: "Accelerated Junctional Rhythm", rate: 75, wander: 0.02,
      generator: function (o) { return global.EcgGenerators.acceleratedJunctional(o); },
      genOpts: { rate: 75 },
    },
  };

  // Build the cycle as a sum of bumps, computed once per rhythm.
  // All offsets are ms from the R apex.
  function buildCycle(rh) {
    const parts = [];
    const qrsHalf = rh.qrs / 2;

    // P wave.
    // Real proportions: total duration ~110 ms, so it spans the PR interval minus
    // the PR segment. Slightly asymmetric (rise a little slower than the fall).
    if (rh.p !== null) {
      const pDur = rh.pDur || 110;                 // full base width, ms
      const qrsOnset = -qrsHalf;
      const pOnset = qrsOnset - rh.pr;
      const pRise = pDur * 0.52;
      const pFall = pDur * 0.48;
      const pPeak = pOnset + pRise;
      parts.push({ off: pPeak, amp: rh.p, rise: pRise, fall: pFall });
    }

    // QRS: Q dips, R spikes, S dips below baseline.
    // Scaled from the qrs duration so a wide complex looks wide.
    const k = rh.qrs / 80;            // 1.0 at a normal 80 ms QRS
    parts.push({ off: -0.35 * rh.qrs, amp: -0.09,
                 rise: Math.max(4, 9 * k), fall: Math.max(4, 9 * k) });
    parts.push({ off: 0, amp: rh.rAmp || 1.15,
                 rise: Math.max(6, 13 * k), fall: Math.max(6, 13 * k) });
    parts.push({ off: 0.32 * rh.qrs, amp: -0.28,
                 rise: Math.max(5, 11 * k), fall: Math.max(5, 11 * k) });

    // T wave.
    // A normal T runs 160-200 ms at the base and is markedly asymmetric: a slow
    // upstroke and a faster downstroke. The old 92 ms symmetric bump looked
    // narrow and spiked, which is not what a T wave looks like.
    if (rh.tAmp) {
      const tDur = rh.tDur || 190;                 // full base width, ms
      const tRiseFrac = rh.tRiseFrac || 0.42;
      const tRise = tDur * tRiseFrac;
      const tFall = tDur * (1 - tRiseFrac);
      // T ends where the QT interval ends.
      const tEnd = qrsHalf + rh.qt - rh.qrs;
      const tPeak = tEnd - tFall;
      parts.push({ off: tPeak, amp: rh.tAmp, rise: tRise, fall: tFall });
    }

    return parts;
  }

  /* ---------------------------------------------------------- beat sequences
   *
   * Simple rhythms repeat one cycle forever, which buildCycle covers. But real
   * rhythms change beat to beat: Wenckebach lengthens the PR then drops a beat,
   * bigeminy alternates narrow and wide complexes, AF has no P at all. Those need
   * a list of beats rather than a single template.
   *
   * A beat is a plain object so a generator can override anything per beat:
   *   { t, p, pr, qrs, rAmp, tAmp, qt, pDur, tDur, tRiseFrac, kind }
   *
   * generateBeats() returns beats covering a wide time window either side of
   * zero so the strip can be scrolled indefinitely without running out.
   */

  // Build the parts for one beat, same maths as buildCycle but per-beat values.
  function buildBeatParts(b) {
    const parts = [];
    const qrsHalf = b.qrs / 2;

    /* Pacing artefacts. A stimulation artefact is 1-2 ms of near-vertical line:
     * an atrial spike lands just before the P wave, a ventricular spike just
     * before the QRS. Drawn as a very narrow bump so it reads as a device, not a
     * wave, and placed BEFORE the corresponding deflection rather than on top of
     * it -- merging it into the complex makes it invisible. */
    if (b.atrialSpike) {
      /* The atrial artefact must stand CLEAR of the P wave, not ride its leading
       * edge. At 6 ms before onset the P's rise swallowed it and a reader could
       * not see two spikes -- the strip showed one obvious ventricular spike and
       * an unusually abrupt P. 22 ms of clearance and a taller artefact make both
       * visible, which is the point of the finding. */
      const pOnsetA = -qrsHalf - b.pr;
      parts.push({ off: pOnsetA - 22, amp: 0.80, rise: 1.0, fall: 1.0 });
    }
    if (b.ventricularSpike) {
      parts.push({ off: -qrsHalf - 16, amp: 0.80, rise: 1.0, fall: 1.0 });
    }

    if (b.p !== null && b.p !== undefined) {
      const pDur = b.pDur || 110;
      const qrsOnset = -qrsHalf;
      /* A RETROGRADE P (AVRT, junctional rhythms) travels up from the junction
       * instead of down from the sinus node, so it lands AFTER the QRS. `retroP`
       * gives its offset from the R apex in ms; when present it replaces the
       * normal pre-QRS placement. Without this the P was silently drawn in the
       * usual place and the long RP interval -- the feature that separates AVRT
       * from AVNRT -- did not exist. */
      const pRise = pDur * 0.52;
      const pFall = pDur * 0.48;
      if (b.retroP) {
        parts.push({ off: b.retroP + pRise * 0.2, amp: b.p, rise: pRise, fall: pFall });
      } else {
        const pOnset = qrsOnset - b.pr;
        parts.push({ off: pOnset + pRise, amp: b.p, rise: pRise, fall: pFall });
      }
    }

    /* The R wave's width has to come from the QRS duration directly, not from a
     * gentle scale. A 150 ms complex drawn as a 48 ms spike still reads as a
     * narrow-complex rhythm, which is the opposite of the diagnosis. For a wide
     * QRS the R becomes a broad plateau: rise and fall each about a third of the
     * total duration. */
    const k = b.qrs / 80;
    const wide = b.qrs >= 120;
    if (wide) {
      // Broad complex: plateau shapes so it reads wide rather than tall-and-thin.
      const rHalf = b.qrs * 0.30;
      const rShoulder = b.qrs * 0.16;
      parts.push({ off: -0.34 * b.qrs, amp: b.qAmp !== undefined ? b.qAmp : -0.09,
                   shape: "peak", rise: b.qrs * 0.18, fall: b.qrs * 0.18 });
      parts.push({ off: 0, amp: b.rAmp !== undefined ? b.rAmp : 1.15,
                   shape: "plateau", half: rHalf, shoulder: rShoulder });
      parts.push({ off: 0.34 * b.qrs, amp: b.sAmp !== undefined ? b.sAmp : -0.28,
                   shape: "plateau", half: b.qrs * 0.26, shoulder: b.qrs * 0.13 });
    } else {
      parts.push({ off: -0.35 * b.qrs, amp: b.qAmp !== undefined ? b.qAmp : -0.09,
                   rise: Math.max(4, 9 * k), fall: Math.max(4, 9 * k) });
      parts.push({ off: 0, amp: b.rAmp !== undefined ? b.rAmp : 1.15,
                   rise: Math.max(6, 13 * k), fall: Math.max(6, 13 * k) });
      parts.push({ off: 0.32 * b.qrs, amp: b.sAmp !== undefined ? b.sAmp : -0.28,
                   rise: Math.max(5, 11 * k), fall: Math.max(5, 11 * k) });
    }

    if (b.tAmp) {
      const tDur = b.tDur || 190;
      const tRiseFrac = b.tRiseFrac || 0.42;
      const tRise = tDur * tRiseFrac;
      const tFall = tDur * (1 - tRiseFrac);
      const tEnd = qrsHalf + b.qt - b.qrs;
      parts.push({ off: tEnd - tFall, amp: b.tAmp, rise: tRise, fall: tFall });
    }
    return parts;
  }

  function rhythmVoltage(rh, parts, t) {
    const rr = 60000 / rh.rate;
    // JS % keeps the sign of the dividend: for t < 0 the result is negative and
    // any "if (ph > rr/2) ph -= rr" wrap silently never fires. That bug cost the
    // P and T waves on the left half of the strip once already. Normalise to
    // [0, rr) before centring on the R apex.
    let ph = t % rr;
    if (ph < 0) ph += rr;
    if (ph > rr / 2) ph -= rr;

    let v = 0;
    for (let i = 0; i < parts.length; i++) {
      const pi = parts[i];
      if (pi.shape === "plateau") {
        v += plateau(ph - pi.off, pi.amp, pi.half, pi.shoulder);
      } else {
        v += bump(ph - pi.off, pi.amp, pi.rise, pi.fall);
      }
    }
    if (rh.wander) {
      v += rh.wander * 0.6 * Math.sin((2 * Math.PI * t) / 3700);
      v += rh.wander * 0.4 * Math.sin((2 * Math.PI * t) / 1450);
    }
    return v;
  }

  /* --------------------------------------------------------- sequence voltage
   *
   * Voltage for a rhythm built from an explicit beat list. Beats are pre-sorted
   * and each carries its own parts, so per-beat morphology and timing both work.
   * Only beats near `t` are summed, which keeps this cheap even though the list
   * is long.
   */
  function sequenceVoltage(seq, t, extra) {
    let v = 0;
    const beats = seq.beats;
    if (!beats.length) return extra ? extra(t) : 0;
    // Binary-search the first beat that could still contribute. Beats span the
    // whole two-minute window, so scanning from index 0 and breaking early would
    // exit on the first (long-past) beat and silently return a flat line.
    let lo = 0, hi = beats.length - 1, start = beats.length;
    const cutoff = t - 400;                 // widest wave support
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (beats[mid].t >= cutoff) { start = mid; hi = mid - 1; }
      else lo = mid + 1;
    }
    for (let i = start; i < beats.length; i++) {
      const b = beats[i];
      const d = t - b.t;
      if (d < -400) continue;
      if (d > 400) break;
      const parts = b.parts;
      for (let j = 0; j < parts.length; j++) {
        const pj = parts[j];
        if (pj.shape === "plateau") {
          v += plateau(d - pj.off, pj.amp, pj.half, pj.shoulder);
        } else {
          v += bump(d - pj.off, pj.amp, pj.rise, pj.fall);
        }
      }
      if (b.extra) v += b.extra(d);
    }
    if (extra) v += extra(t);
    return v;
  }

  // ---------------------------------------------------------------- the strip
  function EcgStrip(canvas, rhythmId, opts) {
    if (!canvas) throw new Error("EcgStrip: no canvas");
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.rhythm = RHYTHMS[rhythmId] || RHYTHMS.nsr;
    // Two paths: the simple "one cycle repeated" fast path, and a beat-sequence
    // path for rhythms that change beat to beat (blocks, AF, bigeminy, VF...).
    this.parts = buildCycle(this.rhythm);
    this.seq = null;
    this.seqExtra = null;
    if (typeof this.rhythm.generator === "function") {
      const gen = this.rhythm.generator(
        Object.assign({ seed: (opts && opts.seed) || 1 }, this.rhythm.genOpts || {}));
      this.seq = gen;
      this.seqExtra = gen.extra || null;
      // Cache parts per beat once, at construction, so drawing stays cheap.
      for (let i = 0; i < gen.beats.length; i++) {
        if (!gen.beats[i].parts) gen.beats[i].parts = buildBeatParts(gen.beats[i]);
      }
    }
    this.opts = Object.assign(
      { seconds: 6, baselineFrac: 0.58, speed: 1, labels: false, animate: true },
      opts || {}
    );

    this.cssW = 0;
    this.cssH = 0;
    this.dpr = 1;
    this.pxPerMm = 4;
    this.clockMs = 0;
    this.lastT = 0;
    this.paused = false;
    this.raf = null;

    // RR sequence, deterministic from the seed so irregularity is reproducible.
    this.rrSeq = this.buildRrSequence();

    this._onResize = this.resize.bind(this);
    global.addEventListener("resize", this._onResize);
    this.resize();
  }

  EcgStrip.prototype.buildRrSequence = function () {
    const rh = this.rhythm;
    const base = 60000 / rh.rate;
    const seq = [];
    const n = 64;
    if (!rh.irregular) {
      for (let i = 0; i < n; i++) seq.push(base);
      return seq;
    }
    const rng = makeRng(this.opts.seed || 1);
    for (let i = 0; i < n; i++) {
      // jitter as a fraction of RR, biased a little to keep it plausible
      const j = (rng() - 0.5) * 2 * rh.irregular.jitter;
      seq.push(base * (1 + j));
    }
    return seq;
  };

  EcgStrip.prototype.pxPerSecond = function () {
    return this.pxPerMm * MM_PER_S;
  };

  EcgStrip.prototype.resize = function () {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(global.devicePixelRatio || 1, 2);
    this.cssW = Math.max(200, Math.round(rect.width || 600));
    // The visible strip is `seconds` long at 25 mm/s.
    const totalMm = this.opts.seconds * MM_PER_S;
    this.pxPerMm = this.cssW / totalMm;
    // Height: 40 mm of paper, a sensible 8 big squares vertically.
    this.cssH = Math.round(40 * this.pxPerMm);
    this.canvas.style.height = this.cssH + "px";
    this.canvas.width = Math.round(this.cssW * this.dpr);
    this.canvas.height = Math.round(this.cssH * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.draw();
  };

  // Map a screen x to an absolute time, and back. Used by measurement.
  EcgStrip.prototype.xToTime = function (x) {
    const msPerPx = 1000 / this.pxPerSecond();
    const tNow = this.clockMs;
    return tNow - (this.cssW - x) * msPerPx;
  };

  EcgStrip.prototype.timeToX = function (t) {
    const msPerPx = 1000 / this.pxPerSecond();
    return this.cssW - (this.clockMs - t) / msPerPx;
  };

  EcgStrip.prototype.yForVoltage = function (v) {
    return this.cssH * this.opts.baselineFrac - v * MM_PER_MV * this.pxPerMm;
  };

  EcgStrip.prototype.voltageAt = function (t) {
    if (this.seq) return sequenceVoltage(this.seq, t, this.seqExtra) + this.wanderAt(t);
    return rhythmVoltage(this.rhythm, this.parts, t);
  };

  // Baseline wander is shared by both paths.
  EcgStrip.prototype.wanderAt = function (t) {
    const w = this.rhythm.wander;
    if (!w) return 0;
    return w * 0.6 * Math.sin((2 * Math.PI * t) / 3700) +
           w * 0.4 * Math.sin((2 * Math.PI * t) / 1450);
  };

  // Analytical beat times, for teaching overlays and answer keys.
  EcgStrip.prototype.beatTimes = function (tStart, tEnd) {
    const seq = this.rrSeq;
    const total = seq.reduce((a, b) => a + b, 0);
    const times = [];
    // Walk backwards and forwards from t=0 (an R apex).
    let t = 0;
    while (t > tStart) {
      const i = Math.floor((-t) / total);
      let acc = 0;
      for (let k = seq.length - 1; k >= 0; k--) {
        acc += seq[k];
        if (t - acc <= tStart) break;
      }
      t -= total;
      if (t < tStart) break;
    }
    // simple forward pass from a safely early multiple
    const start = Math.floor(tStart / total) * total - total;
    let time = start;
    let idx = 0;
    while (time < tEnd) {
      const rr = seq[idx % seq.length];
      times.push(time);
      time += rr;
      idx++;
    }
    return times.filter((v) => v >= tStart && v <= tEnd);
  };

  // ------------------------------------------------------------------ drawing
  EcgStrip.prototype.drawGrid = function () {
    const ctx = this.ctx;
    const small = SMALL_MM * this.pxPerMm;
    const big = small * BIG_SQUARES;
    const offX = -(this.clockMs / 1000) * this.pxPerSecond() % big;

    ctx.lineWidth = Math.max(0.5, this.pxPerMm * 0.06);
    ctx.strokeStyle = COLORS.gridMinor;
    ctx.beginPath();
    for (let x = offX % small; x <= this.cssW + small; x += small) {
      const px = Math.round(x) + 0.5;
      ctx.moveTo(px, 0);
      ctx.lineTo(px, this.cssH);
    }
    for (let y = 0; y <= this.cssH + small; y += small) {
      const py = Math.round(y) + 0.5;
      ctx.moveTo(0, py);
      ctx.lineTo(this.cssW, py);
    }
    ctx.stroke();

    ctx.lineWidth = Math.max(0.7, this.pxPerMm * 0.11);
    ctx.strokeStyle = COLORS.gridMajor;
    ctx.beginPath();
    for (let x = offX; x <= this.cssW + big; x += big) {
      const px = Math.round(x) + 0.5;
      ctx.moveTo(px, 0);
      ctx.lineTo(px, this.cssH);
    }
    for (let y = 0; y <= this.cssH + big; y += big) {
      const py = Math.round(y) + 0.5;
      ctx.moveTo(0, py);
      ctx.lineTo(this.cssW, py);
    }
    ctx.stroke();
  };

  EcgStrip.prototype.drawTrace = function () {
    const ctx = this.ctx;
    // Sample at 0.05 mm. A QRS apex is under a pixel wide in time; a coarser
    // step lands between apexes and draws some beats at half height.
    const stepPx = Math.max(0.2, this.pxPerMm * 0.05);
    const n = Math.ceil(this.cssW / stepPx) + 3;
    const msPerPx = 1000 / this.pxPerSecond();
    const tNow = this.clockMs;

    const pts = new Array(n);
    for (let i = 0; i < n; i++) {
      const x = -stepPx + i * stepPx;
      const t = tNow - (this.cssW - x) * msPerPx;
      pts[i] = [x, this.yForVoltage(this.voltageAt(t))];
    }

    const path = () => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < n; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    };

    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    if (!this.opts.noGlow) {
      ctx.strokeStyle = COLORS.traceGlow;
      ctx.globalAlpha = 0.16;
      ctx.lineWidth = Math.max(4, this.pxPerMm * 1.5);
      path();
      ctx.stroke();
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = Math.max(2.4, this.pxPerMm * 0.85);
      path();
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
    ctx.strokeStyle = COLORS.trace;
    ctx.lineWidth = Math.max(1.4, this.pxPerMm * 0.42);
    path();
    ctx.stroke();

    // Deliberately no writing-point dot and no radial flare: the trace runs
    // cleanly to the right edge.
    ctx.restore();
    this._pts = pts;
  };

  EcgStrip.prototype.draw = function () {
    const ctx = this.ctx;
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, this.cssW, this.cssH);
    this.drawGrid();
    this.drawTrace();
    if (this.opts.labels) this.drawLabels();
    if (this._calipers) this.drawCalipers();
  };

  // --------------------------------------------------------- teaching overlays
  EcgStrip.prototype.drawLabels = function () {
    const ctx = this.ctx;
    const rh = this.rhythm;
    const msPerPx = 1000 / this.pxPerSecond();
    const tNow = this.clockMs;
    const tStart = tNow - this.cssW * msPerPx;

    // Label the most recent complete beat that is comfortably inside the strip.
    const beats = this.beatTimes(tStart - 1000, tNow);
    const target = beats.filter((t) => this.timeToX(t) < this.cssW - 40).pop();
    if (target === undefined) return;

    const baseline = this.yForVoltage(0);
    ctx.save();
    const fontSize = Math.max(11, Math.round(this.pxPerMm * 3.2));
    ctx.font = `600 ${fontSize}px ui-monospace, "SF Mono", Menlo, Consolas, monospace`;
    ctx.textAlign = "center";
    ctx.fillStyle = COLORS.label;

    const qrsHalf = rh.qrs / 2;
    const marks = [];
    if (rh.p !== null) {
      const pOnset = -qrsHalf - rh.pr;
      marks.push({ t: target + pOnset + 26, text: "P", dy: -14 });
    }
    marks.push({ t: target, text: "R", dy: -Math.max(12, this.pxPerMm * 3.2) });
    if (rh.tAmp) {
      const tEnd = qrsHalf + rh.qt - rh.qrs;
      marks.push({ t: target + tEnd - 46, text: "T", dy: -14 });
    }

    for (const m of marks) {
      const x = this.timeToX(m.t);
      if (x < 8 || x > this.cssW - 8) continue;
      ctx.fillText(m.text, x, baseline + m.dy - this.pxPerMm * 6);
    }
    ctx.restore();
  };

  // ------------------------------------------------------------- measurement
  /*
   * Caliper mode: the learner drags two markers and we report the interval, the
   * derived rate, and (optionally) the true value from the generator so they can
   * see whether their method worked.
   */
  EcgStrip.prototype.enableCalipers = function (on) {
    this._calipers = on ? { a: null, b: null, drag: null } : null;
    if (on) this.bindCalipers();
    this.draw();
  };

  EcgStrip.prototype.bindCalipers = function () {
    const cv = this.canvas;
    const self = this;
    if (this._calBound) return;
    this._calBound = true;

    const pos = (ev) => {
      const r = cv.getBoundingClientRect();
      const x = (ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left;
      return Math.max(0, Math.min(this.cssW, x));
    };

    const start = (ev) => {
      if (!this._calipers) return;
      const x = pos(ev);
      const c = this._calipers;
      const near = (p) => p !== null && Math.abs(p - x) < 18;
      if (near(c.a)) c.drag = "a";
      else if (near(c.b)) c.drag = "b";
      else if (c.a === null) c.a = x;
      else if (c.b === null) c.b = x;
      else {
        // both set: move the nearer marker
        c.drag = Math.abs(c.a - x) < Math.abs(c.b - x) ? "a" : "b";
      }
      if (c.drag) c[c.drag] = x;
      this.draw();
      ev.preventDefault();
    };

    const move = (ev) => {
      if (!this._calipers || !this._calipers.drag) return;
      this._calipers[this._calipers.drag] = pos(ev);
      this.draw();
      if (this.onCaliperChange) this.onCaliperChange(this.measure());
      ev.preventDefault();
    };

    const end = () => {
      if (!this._calipers) return;
      this._calipers.drag = null;
      if (this.onCaliperChange) this.onCaliperChange(this.measure());
    };

    cv.addEventListener("mousedown", start);
    global.addEventListener("mousemove", move);
    global.addEventListener("mouseup", end);
    cv.addEventListener("touchstart", start, { passive: false });
    cv.addEventListener("touchmove", move, { passive: false });
    cv.addEventListener("touchend", end);
  };

  // Measurement in time units, so it is independent of the animation clock.
  EcgStrip.prototype.measure = function () {
    const c = this._calipers;
    if (!c || c.a === null || c.b === null) return null;
    const msPerPx = 1000 / this.pxPerSecond();
    const dxPx = Math.abs(c.b - c.a);
    const ms = dxPx * msPerPx;
    const smallSquares = ms / 40;
    const bigSquares = ms / 200;
    return {
      ms: Math.round(ms),
      smallSquares: +(smallSquares.toFixed(1)),
      bigSquares: +(bigSquares.toFixed(2)),
      // 1500 method: 1500 / small squares
      rateFrom1500: smallSquares > 0 ? Math.round(1500 / smallSquares) : null,
      // 300 method: 300 / big squares
      rateFrom300: bigSquares > 0 ? Math.round(300 / bigSquares) : null,
    };
  };

  EcgStrip.prototype.drawCalipers = function () {
    const c = this._calipers;
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = COLORS.caliper;
    ctx.fillStyle = COLORS.caliper;
    ctx.lineWidth = 1.5;
    for (const key of ["a", "b"]) {
      const x = c[key];
      if (x === null || x === undefined) continue;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.moveTo(Math.round(x) + 0.5, 0);
      ctx.lineTo(Math.round(x) + 0.5, this.cssH);
      ctx.stroke();
      // little flag at the top so the handle is grabbable
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x - 5, 9);
      ctx.lineTo(x + 5, 9);
      ctx.closePath();
      ctx.fill();
    }
    if (c.a !== null && c.b !== null) {
      const lo = Math.min(c.a, c.b);
      const hi = Math.max(c.a, c.b);
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = COLORS.caliper;
      ctx.fillRect(lo, 0, hi - lo, this.cssH);
    }
    ctx.restore();
  };

  // ------------------------------------------------------------------- clock
  EcgStrip.prototype.play = function () {
    if (this.raf) return;
    this.paused = false;
    this.lastT = 0;
    const self = this;
    const step = (now) => {
      if (self.paused) {
        self.raf = null;
        return;
      }
      if (!self.lastT) self.lastT = now;
      let dt = now - self.lastT;
      self.lastT = now;
      if (dt < 0) dt = 0;
      self.clockMs += dt * self.opts.speed;
      self.draw();
      self.raf = global.requestAnimationFrame(step);
    };
    this.raf = global.requestAnimationFrame(step);
  };

  EcgStrip.prototype.pause = function () {
    this.paused = true;
    if (this.raf) global.cancelAnimationFrame(this.raf);
    this.raf = null;
    this.draw();
  };

  EcgStrip.prototype.toggle = function () {
    if (this.paused) this.play();
    else this.pause();
    return !this.paused;
  };

  // Freeze at a chosen time, for study mode.
  EcgStrip.prototype.freezeAt = function (ms) {
    this.pause();
    this.clockMs = ms;
    this.draw();
  };

  EcgStrip.prototype.destroy = function () {
    this.pause();
    global.removeEventListener("resize", this._onResize);
  };

  // ----------------------------------------------------------------- exports
  global.Ecg = {
    Strip: EcgStrip,
    RHYTHMS: RHYTHMS,
    constants: { MM_PER_S, MM_PER_MV, SMALL_MM, BIG_SQUARES },
    makeRng,
    // Internals exposed for ecg-rhythm-generators.js: it builds per-beat parts
    // with exactly the same maths the built-in rhythms use.
    _bump: bump,
    _buildBeatParts: buildBeatParts,
    _sequenceVoltage: sequenceVoltage,
  };
})(window);
