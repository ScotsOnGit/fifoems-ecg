/* ============================================================================
 * ecg-12lead-specs.js: twelve-lead definitions.
 *
 * Each spec describes ONE cardiac cycle as a cardiac vector, plus the rhythm it
 * repeats in. Everything the leads show is derived from that vector, so a change
 * declared once (an ST vector at 60 deg) shows up in II, III and aVF and its
 * reciprocal appears in I and aVL without being written twice.
 *
 * Angles are frontal-plane degrees (0 = lead I, 90 = aVF, -30 = aVL).
 * "horiz" on an ST vector means how strongly it shows in the precordial leads.
 * ==========================================================================*/
(function (global) {
  "use strict";

  var specs = {};

  /* ------------------------------------------------------------ normal */
  specs.normal = {
    rate: 72, rr: 833,
    label: "Normal 12-lead",
    beat: {
      p: 0.12, pAngle: 58, pr: 160,
      qrs: 84, r: 1.15, qrsAngle: 62, s: -0.28,
      tAmp: 0.31, tAngle: 42, qt: 400, tDur: 190,
      /* A NORMAL transition is at V3-V4 (LITFL R wave page). The shared
       * PRECORDIAL weights alone put it at V2, because the V2 R weight (0.35) is
       * large next to its S weight (1.3) -- so "normal" was quietly showing an
       * EARLY transition, and every pattern was being compared against a
       * mislabelled reference. This is the reference strip, so it gets an explicit
       * profile: V1-V2 clearly negative, V3 the transition, V4-V6 R dominant. */
      tallR: { V1: 0.763, V2: 0.785, V3: 1.033, V4: 1.19, V5: 1.194, V6: 1.081 },
    },
  };

  /* ------------------------------------------------- right bundle branch block
   * LITFL: RBBB has QRS >= 120 ms, rsR' ("rabbit ears") in V1, and a broad slurred
   * S wave in leads I and V6. The terminal delay vector points rightwards and
   * anteriorly, which in this model is a second, later vector at ~+120 deg plus a
   * horizontal anterior component - that is what draws the R' in V1 and the S in
   * I/V6 from one declaration.
   */
  specs.rbbb = {
    rate: 72, rr: 833,
    label: "Right bundle branch block",
    beat: {
      p: 0.12, pAngle: 58, pr: 160,
      qrs: 140, r: 1.0, qrsAngle: 62, s: -0.25,
      tAmp: -0.28, tAngle: 62, qt: 430, tDur: 200,
      rbbb: true,
    },
  };

  /* -------------------------------------------------- left bundle branch block
   * LITFL: QRS >= 120 ms, broad notched R in I, aVL, V5 and V6, deep broad S in
   * V1-V3, absent septal Q. No R' in V1 - the septal r is lost, so V1 shows a
   * dominant QS or rS.
   */
  specs.lbbb = {
    rate: 72, rr: 833,
    label: "Left bundle branch block",
    beat: {
      p: 0.12, pAngle: 58, pr: 160,
      /* In LBBB the septal depolarisation is reversed, so the normal small q and
         the early R are gone; the broad R you see in I/V5/V6 IS the delayed
         left-ventricular vector. Setting r low leaves the terminal vector to
         supply the amplitude, which is why I and V6 end up matching. */
      /* LITFL: broad monophasic R in I, aVL, V5 and V6. The delayed LV vector has
         to carry real amplitude or lead I reads as a small complex rather than a
         dominant broad R. */
      /* The MAIN R carries the lateral amplitude in LBBB. It was set to 0.35 so
       * the terminal vector could supply the peak, but the precordial profile then
       * scaled that 0.35 down by prof.r (V6 = 0.72) to 0.24 -- a small early blip
       * -- while the terminal wave arrived late and tall. The result was a NARROW
       * late spike in V5/V6 instead of a broad monophasic R. Put the amplitude back
       * in the main vector, where it belongs, and let the terminal wave merely
       * notch it. */
      qrs: 150, r: 1.25, qrsAngle: 0, s: -0.15,
      /* Match V5/V6 to lead I after the precordial profile attenuates them. */
      lbbbBias: { V5: 1.7, V6: 2.1 },
      tAmp: -0.30, tAngle: 20, qt: 450, tDur: 205,
      lbbb: true,
    },
    extras: { v1QrAbsent: true },
  };

  /* ------------------------------------------------------ inferior STEMI
   * LITFL: ST elevation in II, III and aVF, with reciprocal depression in I and
   * aVL. The injury vector points straight down (+90 deg) because the inferior
   * wall faces downwards.
   */
  specs.inferiorStemi = {
    rate: 88, rr: 682,
    label: "Inferior STEMI",
    beat: {
      p: 0.12, pAngle: 58, pr: 160,
      qrs: 84, r: 1.0, qrsAngle: 62, s: -0.28,
      tAmp: 0.10, tAngle: 90, qt: 400, tDur: 190,
      st: { mv: 0.28, angle: 90 },
    },
  };

  /* ----------------------------------------------------- anterior STEMI
   * LITFL: ST elevation in V1-V4 (anteroseptal) or V1-V6 (extensive). Injury
   * vector is anterior, so it is modelled as purely horizontal and strongest in
   * the mid-precordial leads.
   */
  specs.anteriorStemi = {
    rate: 88, rr: 682,
    label: "Anterior STEMI",
    beat: {
      p: 0.12, pAngle: 58, pr: 160,
      qrs: 84, r: 0.55, qrsAngle: 62, s: -0.30,
      tAmp: 0.20, tAngle: 45, qt: 400, tDur: 190,
      /* LITFL nomenclature: "Anterior = V2-5" with maximal elevation over V3-V4.
       * V1 is spared (that is septal territory) and V6 falls away because it is a
       * lateral lead - elevating it would make this an anterolateral infarct,
       * which is a different and larger territory. */
      st: {
        mv: 0.34,
        angle: 45,
        horiz: 1,
        territory: { V1: 0.45, V2: 0.90, V3: 1.00, V4: 0.95, V5: 0.55, V6: 0.15 },
      },
    },
  };

  /* ----------------------------------------------------- lateral STEMI
   * LITFL: ST elevation in I, aVL, V5 and V6, reciprocal depression in III and
   * aVF. Vector points left and slightly up (-20 deg).
   */
  specs.lateralStemi = {
    rate: 88, rr: 682,
    label: "Lateral STEMI",
    beat: {
      p: 0.12, pAngle: 58, pr: 160,
      qrs: 84, r: 1.0, qrsAngle: 62, s: -0.28,
      tAmp: 0.15, tAngle: -10, qt: 400, tDur: 190,
      /* Lateral = I, aVL, V5, V6. The horizontal share must go to the lateral
         chest leads only; V1-V3 belong to a different territory. */
      st: { mv: 0.26, angle: -20, horiz: 0.5, leftOnly: true },
    },
  };

  /* ----------------------------------------------------------- hyperkalaemia
   * LITFL: tall tented symmetrical T waves, then PR prolongation, P flattening,
   * QRS widening and finally a sine wave. This is the moderate-severe stage:
   * peaked T plus early QRS widening and a small P.
   */
  specs.hyperkalaemia = {
    rate: 62, rr: 968,
    label: "Hyperkalaemia",
    beat: {
      p: 0.06, pAngle: 58, pr: 230,
      qrs: 104, r: 1.0, qrsAngle: 62, s: -0.25,
      tAmp: 0.85, tAngle: 55, qt: 400, tDur: 150, tRiseFrac: 0.5,
    },
  };

  /* ------------------------------------------------------------- hypokalaemia
   * LITFL: ST depression, flattened or inverted T, prominent U wave, and a
   * prolonged QT (apparent, because the U merges with the T).
   */
  specs.hypokalaemia = {
    rate: 76, rr: 789,
    label: "Hypokalaemia",
    beat: {
      p: 0.12, pAngle: 58, pr: 160,
      qrs: 84, r: 1.0, qrsAngle: 62, s: -0.28,
      tAmp: 0.07, tAngle: 50, qt: 460, tDur: 210,
      st: { mv: -0.10, angle: 55 },
      uWave: true,
    },
  };

  /* ----------------------------------------------------------- hypothermia
   * LITFL: Osborn (J) waves - a positive deflection at the junction of the QRS
   * and ST segment - plus bradycardia and QT prolongation.
   */
  specs.hypothermia = {
    rate: 46, rr: 1304,
    label: "Hypothermia (Osborn waves)",
    beat: {
      p: 0.10, pAngle: 58, pr: 180,
      qrs: 96, r: 1.0, qrsAngle: 62, s: -0.28,
      tAmp: 0.18, tAngle: 45, qt: 480, tDur: 220,
      osborn: 0.30,
    },
  };

  /* ------------------------------------------------------- left ventricular hypertrophy
   * LITFL: Sokolow-Lyon (S in V1 + R in V5/V6 > 35 mm), with strain pattern -
   * ST depression and T inversion in the lateral leads.
   */
  specs.lvh = {
    rate: 72, rr: 833,
    label: "Left ventricular hypertrophy",
    beat: {
      /* Sokolow-Lyon needs S_V1 + R_V5/V6 >= 35 mm (3.5 mV). The precordial
         profile caps how much of `r` reaches V5, so the vector has to be large:
         r 3.6 gives R_V5 ~ 3.4 mV, and the deep V1 S supplies the rest. */
      p: 0.16, pAngle: 45, pr: 175,
      qrs: 104, r: 3.6, qrsAngle: 25, s: -1.10,
      tAmp: -0.30, tAngle: 25, qt: 440, tDur: 205,
      /* LVH strain is DISCORDANT to the dominant QRS.
         LITFL: "ST depression and T wave inversion in the lateral leads" plus
         "ST elevation in the right precordial leads V1-3, discordant to the deep S
         waves". One vector cannot give two opposite signs across the precordium,
         so the territory carries signed weights and `signed: true` tells the
         renderer to take direction from the map. */
      st: {
        mv: 0.15,
        angle: -25,
        horiz: 0.7,
        signed: true,
        territory: {
          I: -1.0, aVL: -0.9,
          V1: 1.0, V2: 1.2, V3: 0.8,
          V4: -0.3, V5: -1.0, V6: -0.9,
        },
      },
    },
  };

  /* ---------------------------------------------------------------- Brugada
   * LITFL: type 1 has a coved ST elevation >= 2 mm with T inversion in V1-V3.
   * This is modelled as a very strong horizontal anterior ST vector in the right
   * precordial leads only, with an inverted T in those leads.
   */
  specs.brugada = {
    rate: 68, rr: 882,
    label: "Brugada (type 1)",
    beat: {
      p: 0.12, pAngle: 58, pr: 160,
      qrs: 100, r: 0.45, qrsAngle: 62, s: -0.20,
      /* Type 1 Brugada: coved ST elevation followed by a deeply INVERTED T in
         V1-V3. The T needs real amplitude: with the precordial profile applied
         it came out at only -0.06 mV, which reads as a flat T rather than the
         conspicuous inversion that defines the pattern. */
      tAmp: -0.90, tAngle: 60, qt: 420, tDur: 200,
      st: { mv: 0.30, angle: 60, horiz: 1 },
      rightOnly: true,
    },
  };

  /* --------------------------------------------------------- Wellens type B
   * LITFL: deeply inverted, symmetrically inverted T waves in V2 and V3 in a
   * patient with a critical LAD stenosis. No ST elevation, minimal QRS change.
   */
  specs.wellens = {
    rate: 74, rr: 811,
    label: "Wellens syndrome (type B)",
    beat: {
      p: 0.12, pAngle: 58, pr: 160,
      qrs: 84, r: 0.6, qrsAngle: 62, s: -0.28,
      /* The inversion is confined to V2-V3. Wellens is a critical LAD lesion
         seen from the front, so V4-V6 (and the limb leads) keep a normal T -- a
         projected T vector would invert every precordial lead. */
      tAmp: -0.55, tAngle: 45, qt: 420, tDur: 200,
      tLeads: ["V1", "V2", "V3"], tLeadAmp: -0.62,
    },
  };

  /* ------------------------------------------------- wellens anterolateral
   * LITFL lists the wellens criteria as inverted T waves in V2-3 that "may
   * extend to V1-6", and its own Example 3 shows deep symmetrical inversions
   * "throughout the anterolateral leads (V1-6, I, aVL)". When the inversion
   * does extend, V4-V6 and I/aVL invert too -- they do NOT stay upright. This
   * is a separate spec so the confined pattern (V1-V3 only) and the extended
   * pattern both exist and neither is misrepresented.
   */
  specs.wellensExtensive = {
    rate: 74, rr: 811,
    label: "Wellens syndrome (anterolateral extension)",
    beat: {
      p: 0.12, pAngle: 58, pr: 160,
      qrs: 84, r: 0.6, qrsAngle: 62, s: -0.28,
      tAmp: -0.62, tAngle: 45, qt: 420, tDur: 210,
      tLeads: ["V1", "V2", "V3"], tLeadAmp: -0.62,
      tExtend: -0.36,
      tExtendLimb: ["I", "aVL"], tExtendLimbAmp: -0.30,
    },
  };

  /* -------------------------------------------------------------- digoxin
   * LITFL: "reverse tick" or scooped ST depression, often with a short QT and
   * almost any arrhythmia.
   */
  specs.digoxin = {
    rate: 58, rr: 1034,
    label: "Digoxin effect",
    beat: {
      p: 0.11, pAngle: 58, pr: 180,
      qrs: 86, r: 1.0, qrsAngle: 62, s: -0.28,
      tAmp: 0.10, tAngle: 40, qt: 360, tDur: 180,
      /* The reverse-tick / scooped ST depression is classically seen in the
         lateral leads (I, aVL, V5-V6). It needs a horizontal component or it never
         reaches the precordials, which is where it is looked for. */
      st: {
        mv: -0.20,
        angle: 20,
        horiz: 0.8,
        territory: { I: 1.0, aVL: 1.0, V4: 0.5, V5: 1.0, V6: 0.9 },
      },
    },
  };

  /* ------------------------------------------------------------- LAFB / LAD
   * LITFL: left anterior fascicular block = left axis deviation (-45 to -90 deg),
   * qR in I and aVL, rS in II, III and aVF, normal QRS duration.
   */
  specs.lafb = {
    rate: 70, rr: 857,
    label: "Left anterior fascicular block",
    beat: {
      p: 0.12, pAngle: 58, pr: 160,
      qrs: 94, r: 1.0, qrsAngle: -55, s: -0.35,
      tAmp: 0.20, tAngle: -40, qt: 400, tDur: 190,
    },
  };

  /* -------------------------------------------------------------------- LPFB
   * LITFL: right axis deviation (+90 to +180), rS in I and aVL, qR in III and aVF.
   */
  specs.lpfb = {
    rate: 70, rr: 857,
    label: "Left posterior fascicular block",
    beat: {
      p: 0.12, pAngle: 58, pr: 160,
      qrs: 94, r: 0.85, qrsAngle: 110, s: -0.35,
      tAmp: 0.16, tAngle: 100, qt: 400, tDur: 190,
    },
  };

  /* ------------------------------------------------------------- RVH / RAD
   * LITFL: right axis deviation, dominant R in V1, S in V5/V6, right ventricular
   * strain.
   */
  specs.rvh = {
    rate: 72, rr: 833,
    label: "Right ventricular hypertrophy",
    beat: {
      /* RVH gives a dominant R in V1 (R/S > 1 there is the hallmark). The V1
         precordial weight is only 0.18, so `r` has to be large for the trace to
         show a dominant R rather than a small blip. */
      p: 0.20, pAngle: 80, pr: 175,
      qrs: 100, r: 1.30, qrsAngle: 120, s: -0.28,
      /* RVH reverses the normal precordial progression: dominant R in V1, and a
         persistent dominant S in V5/V6 (LITFL: >7 mm or R/S < 1). rvBias boosts the
         right precordial R; the deep S is supplied by a large `s` that the profile
         carries into the lateral leads. */
      rvBias: { V1: 3.2, V2: 1.6 },
      /* The lateral S must be genuinely deep, not the normal small lateral S. */
      rvSBias: { V5: 19.0, V6: 19.0 },
      tAmp: -0.25, tAngle: 110, qt: 415, tDur: 200,
      st: { mv: -0.10, angle: 120 },
    },
  };

  /* ------------------------------------------------------------ pericarditis
   * LITFL: widespread concave ST elevation and PR depression, with reciprocal
   * changes only in aVR and V1. Modelled as a diffuse vector plus PR shift.
   */
  specs.pericarditis = {
    rate: 88, rr: 682,
    label: "Pericarditis",
    beat: {
      p: 0.12, pAngle: 58, pr: 160,
      qrs: 84, r: 1.0, qrsAngle: 62, s: -0.28,
      tAmp: 0.28, tAngle: 45, qt: 400, tDur: 195,
      /* Pericarditis is diffuse: elevation in most leads with reciprocal change
         only in aVR and V1. That needs a strong horizontal component as well as
         the frontal one, otherwise only II/aVF/V3 elevate and the pattern reads
         as an infarct. */
      st: { mv: 0.22, angle: 60, horiz: 0.85, diffuse: true },
      prDepression: -0.05,
    },
  };


  /* ------------------------------------------------------ posterior MI
   * LITFL: posterior injury is never seen directly. V1-V3 look at the BACK of the
   * posterior wall, so the infarct appears INVERTED: ST elevation becomes
   * horizontal ST depression, the Q wave becomes a tall broad R, and terminal T
   * inversion becomes an upright T. Criteria: horizontal STD in V1-3, tall broad
   * R (>30 ms), R/S > 1 in V2, upright T.
   */
  specs.posterior = {
    rate: 88, rr: 682,
    label: "Posterior MI",
    beat: {
      p: 0.12, pAngle: 58, pr: 160,
      qrs: 84, r: 0.55, qrsAngle: 62, s: -0.26,
      /* LITFL: the T in V1-V3 is UPRIGHT in posterior MI (the terminal T
       * inversion of an anterior infarct appears inverted here). This has to be
       * a big, broad T, because it must climb clear of a 2.6 mm ST depression --
       * a modest T just sits below the baseline and the strip reads as
       * ischaemia with inverted T, which is a different pattern. */
      tAmp: 0.62, tAngle: 30, qt: 420, tDur: 210,
      /* The injury vector points POSTERIORLY, which in the frontal plane is
       * meaningless -- so it must not leak into the limb leads. horiz 1 with an
       * all-negative chest territory confines it to the precordials.
       *
       * signed: the negative weights MEAN depression. Without this flag the
       * engine treats the negative as a magnitude, hz clamps it to zero, and the
       * horizontal ST depression that defines posterior MI simply does not draw. */
      st: { mv: 0.20, angle: 300, horiz: 1, signed: true,
            territory: { V1: -0.62, V2: -1.00, V3: -0.90, V4: -0.30 } },
      tallR: { V1: 5.4, V2: 3.2, V3: 1.4 },
    },
  };

  /* ------------------------------------------- right ventricular infarction
   * LITFL: suspect in every inferior STEMI (up to 40%). ST elevation in V1 (the
   * only standard lead looking at the RV), STE in III > II, and V1 elevation
   * exceeding V2 -- V1 up with V2 down is highly specific.
   */
  specs.rvInfarct = {
    rate: 88, rr: 682,
    label: "Right ventricular infarction",
    beat: {
      p: 0.12, pAngle: 58, pr: 160,
      qrs: 84, r: 0.95, qrsAngle: 70, s: -0.28,
      tAmp: 0.10, tAngle: 95, qt: 400, tDur: 190,
      /* Inferior vector at 90 deg gives II/III/aVF elevation; the extra rightward
       * tilt (angle 100) is what makes III > II, which LITFL uses to separate RV
       * involvement from a plain inferior infarct. V1 elevates, V2 does not. */
      st: { mv: 0.30, angle: 100, horiz: 0.7,
            territory: { V1: 0.90, V2: 0.10, V3: 0.0, V4: 0.0, V5: 0.0, V6: 0.0 } },
    },
  };

  /* ------------------------------------------------------- hypercalcaemia
   * LITFL: the main abnormality is SHORTENING OF THE QT. Severe cases show Osborn
   * waves and bizarre QRS. A short QT with a normal-looking T is the whole point.
   */
  specs.hypercalcaemia = {
    rate: 76, rr: 789,
    label: "Hypercalcaemia",
    beat: {
      p: 0.12, pAngle: 58, pr: 150,
      qrs: 84, r: 1.05, qrsAngle: 62, s: -0.26,
      tAmp: 0.22, tAngle: 45, qt: 260, tDur: 150,
      /* Osborn wave: a J-point notch, most obvious in V1 and the limb leads. */
      osborn: 0.18,
    },
  };

  /* ------------------------------------------- tricyclic / sodium channel block
   * LITFL: intraventricular conduction delay with QRS > 100 ms in II, a TERMINAL
   * R wave > 3 mm in aVR (or R/S > 0.7), sinus tachycardia from M1 blockade, and
   * QT prolongation. QRS > 100 ms predicts seizures; > 160 ms predicts VT.
   */
  specs.tca = {
    rate: 118, rr: 508,
    label: "Tricyclic overdose",
    beat: {
      p: 0.10, pAngle: 58, pr: 150,
      /* Sinus tachycardia at 118 bpm is part of the picture -- anticholinergic. */
      qrs: 150, r: 0.90, qrsAngle: 70, s: -0.30,
      /* Large DISCORDANT T waves are part of the picture, not decoration: a
       * delayed QRS repolarises abnormally, so the T points opposite the main
       * deflection. At 0.18 the T was only 1.3-1.6 mm -- barely visible -- and
       * the strip lost the most conspicuous feature of a real sodium channel
       * block tracing, where the T waves in V2-V5 stand taller than the R. */
      tAmp: 0.50, tAngle: 45, qt: 400, tDur: 185,
      /* The right bundle is more susceptible to sodium channel blockade, so the
       * terminal delay is RIGHTWARD -- which is what draws the dominant terminal
       * R in aVR. Same mechanism as RBBB, hence the rbbb flag. */
      rbbb: true,
      q: 0.02,
      terminalDelay: 55,
      /* The R' in aVR is a diagnostic criterion (LITFL: terminal R > 3 mm or
       * R/S > 0.7). At 120 deg the terminal vector projects to zero onto aVR, so
       * it is aimed round to 150 deg with full frontal weight to put it there. */
      termAngle: 150,
      termFrontal: 1.15,
      /* --- Precision on the shape, matched against a real TCA strip.
       *
       * The shared RBBB chest bias gives V1 an upright R' and V6 a broad R. That
       * is correct for a bundle branch block and WRONG here: a sodium channel
       * blocker slows depolarisation GLOBALLY, so every precordial lead shows a
       * dominant, deep, slurred S (rS in V1-V3, deep S through V6). Reusing the
       * RBBB bias made the strip read as RBBB where the diagnosis was drug
       * effect. These weights turn the same terminal vector NEGATIVE in the
       * chest, which is what the real tracing shows.
       *
       * termOffset pulls the terminal wave back onto the S wave so the widening
       * reads as one slurred descent. At the 0.44 default it landed after the S
       * plateau had closed, drawing a flat shelf followed by a cliff - two
       * deflections where the real strip has a single continuous slur.
       */
      termChestBias: { V1: -1.6, V2: -1.3, V3: -1.15, V4: -0.85, V5: -0.95, V6: -0.75 },
      /* The terminal vector is aimed at 150 deg to put the R' in aVR, but that
       * angle also projects +0.87 onto III and +0.43 onto aVF. Adding a second
       * upright wave after the S trough drew a notch-and-restart in the inferior
       * leads -- a dip at 20 ms then a second rise, which reads as two beats.
       * The real tracing has plain R waves there, so the contribution is scaled
       * down per lead. II needs nothing: at 150 deg it projects exactly zero. */
      termFrontalBias: { III: 0.15, aVF: 0.10 },
      termOffset: 0.34,
      termHalf: 0.20,
    },
  };

  /* --------------------------------------------------------- precordial swirl
   * A NEWER pattern than the rest of this library, and deliberately labelled as
   * such on the page. Derived by Meyers and Smith (2022); formally published by
   * Goss, Meyers, Friedman and Smith, J Electrocardiol 2025. LITFL describe it in
   * their Top 100 "Activate or Wait" case.
   *
   * Definition (all three sources agree): abnormal ST elevation and/or hyperacute
   * T waves in V1-V2 (+/- aVR), with reciprocal ST depression and/or T-wave
   * inversion in V5-V6. The ST-T shifts rotate as you sweep V1 -> V6, which is
   * the "swirl". Mechanism: transmural septal ischaemia in addition to anterior/
   * apical, from an LAD occlusion usually proximal to the first septal perforator.
   *
   * THE DISCRIMINATOR IS QRS VOLTAGE. LVH produces the same STE-in-V1-3 /
   * STD-in-V5-6 picture through appropriate discordance, so the pattern only
   * means anything with a normal-amplitude, narrow QRS. Written down because the
   * single most common way to get this wrong is to render LVH amplitude and call
   * it swirl: r here is 0.92 with a narrow 84 ms QRS, and the audit asserts the
   * voltage stays normal.
   *
   * The territory map is what allows STE in one lead and STD in another from a
   * single injury vector -- V5/V6 carry negative multipliers, which is the
   * reciprocal depression, and tLeads/tLeadAmp inverts the lateral T with it.
   * Projecting one vector would elevate all of V1-V6 (the Wellens mistake again).
   */
  specs.precordialSwirl = {
    rate: 84, rr: 714,
    label: "Precordial swirl",
    beat: {
      p: 0.11, pAngle: 58, pr: 158,
      /* Narrow, normal-voltage QRS -- the whole point. */
      qrs: 84, r: 0.92, qrsAngle: 58, s: -0.35,
      tAmp: 0.30, tAngle: 52, qt: 400, tDur: 190,
      st: {
        mv: 0.28, angle: 40, horiz: 1,
        /* Positive = elevation, negative = reciprocal depression. The zero at V4
         * is the pivot between the two halves of the swirl, not a mistake. */
        territory: { V1: 1.0, V2: 1.0, V3: 0.45, V4: 0.0, V5: -0.55, V6: -0.65 },
      },
      /* Lateral T inversion accompanies the lateral ST depression. */
      tLeads: ["V5", "V6"], tLeadAmp: -0.22, tElse: 0.30,
    },
  };

  /* --------------------------------------------------- WPW / pre-excitation
   * LITFL: PR < 120 ms, delta wave (slurred slow upstroke of the QRS), QRS > 110 ms,
   * and discordant ST/T. Short PR plus a delta wave IS the diagnosis.
   */
  specs.wpw = {
    rate: 72, rr: 833,
    label: "Wolff-Parkinson-White",
    beat: {
      p: 0.12, pAngle: 58, pr: 100,
      qrs: 130, r: 1.0, qrsAngle: 55, s: -0.24,
      tAmp: -0.22, tAngle: 55, qt: 400, tDur: 195,
      delta: 0.42,
    },
  };

  /* --------------------------------------------------------- De Winter T
   * LITFL: an ANTERIOR STEMI EQUIVALENT. Tall prominent symmetrical precordial T
   * waves, upsloping ST DEPRESSION > 1 mm at the J point, NO precordial ST
   * elevation, and reciprocal ST elevation 0.5-1 mm in aVR.
   */
  specs.deWinter = {
    rate: 92, rr: 652,
    label: "De Winter T waves",
    beat: {
      p: 0.12, pAngle: 58, pr: 160,
      qrs: 84, r: 0.75, qrsAngle: 62, s: -0.28,
      /* The T is the star: tall, symmetrical, and the ST leaves the J point going
       * UP into it (upsloping depression), not flat. */
      tAmp: 0.95, tAngle: 35, qt: 400, tDur: 200,
      /* ST DEPRESSION is the whole diagnosis. signed:true is mandatory here --
       * without it the depression was clamped to zero and the De Winter pattern
       * rendered as precordial ST ELEVATION, i.e. as the condition it mimics. */
      st: { mv: 0.16, angle: 35, horiz: 1, signed: true,
            territory: { V1: -0.5, V2: -0.9, V3: -1.0, V4: -0.85, V5: -0.5, V6: -0.2 } },
      /* Reciprocal elevation in aVR is a required criterion, so it is forced. */
      leadOverride: { aVR: 0.10 },
    },
  };

  /* ------------------------------------------------ LBBB with Sgarbossa
   * LITFL: diagnosing MI in the presence of LBBB. Concordant ST elevation > 1 mm,
   * concordant ST depression > 1 mm in V1-V3, or (modified) proportionally
   * excessive discordant elevation. Score >= 3 is 90% specific.
   */
  specs.sgarbossa = {
    rate: 84, rr: 714,
    label: "LBBB with Sgarbossa criteria",
    beat: {
      p: 0.12, pAngle: 58, pr: 160,
      qrs: 160, r: 1.25, qrsAngle: 0, s: -0.15,
      tAmp: -0.30, tAngle: 0, qt: 420, tDur: 200,
      lbbb: true,
      /* Softer than plain LBBB (3.2/4.0): the added concordant ST was stacking on
       * top and pushed V5/V6 to 3.78 mV = 38 mm, which is not a trace anyone could
       * draw on paper, let alone diagnose from. */
      lbbbBias: { V5: 1.1, V6: 1.35 },
      /* CONCORDANT elevation: the ST rises in a lead where the QRS is POSITIVE
       * (I, aVL, V5, V6). In plain LBBB the ST is discordant (down) there, so a
       * positive ST in these leads is the manufactured sign of infarction. */
      st: { mv: 0.16, angle: 0, horiz: 1,
            territory: { I: 0.9, aVL: 0.8, V5: 1.0, V6: 0.9, V2: 0.0, V3: 0.0 } },
    },
  };

  /* ------------------------------------------------------ paced rhythm
   * LITFL: a paced ventricular beat shows a narrow stimulus artefact immediately
   * before a BROAD QRS (a right ventricular lead depolarises the RV first, so the
   * complex looks like LBBB), with discordant ST/T. VVI is pacing and sensing the
   * ventricle.
   */
  specs.paced = {
    rate: 60, rr: 1000,
    label: "Ventricular paced rhythm",
    beat: {
      p: 0, pAngle: 58, pr: 0,
      qrs: 155, r: 1.75, qrsAngle: -45, s: -0.22,
      /* -45 deg: a right ventricular apical lead depolarises the ventricle from
       * apex upwards and leftwards, giving a broad dominant R in I/aVL and a deep
       * S in V1-V3 -- the LBBB pattern of a paced beat. At -20 the main complex
       * measured only 0.34 mV in lead II, far too small to be a paced QRS. */
      tAmp: -0.26, tAngle: -45, qt: 430, tDur: 200,
      lbbb: true,
      /* Raised r to 1.75 for the limb leads, so the chest bias must come DOWN to
       * compensate -- at 2.6/3.2 combined with r=1.75, V5 rendered 4.26 mV (43 mm),
       * which is off any real paper. */
      lbbbBias: { V5: 0.75, V6: 0.95 },
      /* Amplitude ~1.1 mV: visible and unmistakable, but not so tall that it
       * masquerades as the R wave. limbSign/chestSign let the spike face the same
       * way as the complex, as a real unipolar stimulus does. */
      paced: { amp: 1.1, chestSign: 1, limbSign: 1 },
    },
  };


  /* ------------------------------------------------------- hypocalcaemia
   * LITFL: QTc prolongation caused primarily by LENGTHENING OF THE ST SEGMENT.
   * The T wave itself is typically left unchanged -- that is the distinguishing
   * feature from hypokalaemia, which flattens the T and adds a U wave.
   */
  specs.hypocalcaemia = {
    rate: 74, rr: 811,
    label: "Hypocalcaemia",
    beat: {
      p: 0.12, pAngle: 58, pr: 160,
      qrs: 84, r: 1.10, qrsAngle: 62, s: -0.28,
      /* QT 500 ms with the T shape normal: the extra time is spent flat in the
       * ST segment, not in a broadened T. */
      tAmp: 0.30, tAngle: 45, qt: 500, tDur: 190,
    },
  };

  /* ------------------------------------------------------- hypomagnesaemia
   * LITFL: prolonged PR, prolonged QT, atrial and ventricular ectopy, and a
   * predisposition to VT/torsades. Isolated hypomagnesaemia shows no significant
   * QRS or ST change -- which is itself the teaching point.
   */
  specs.hypomagnesaemia = {
    rate: 78, rr: 769,
    label: "Hypomagnesaemia",
    beat: {
      p: 0.12, pAngle: 58,
      /* PR prolonged, QT prolonged, QRS and ST normal. */
      pr: 215,
      qrs: 84, r: 1.10, qrsAngle: 62, s: -0.28,
      tAmp: 0.28, tAngle: 45, qt: 480, tDur: 200,
    },
  };

  /* --------------------------------------------- bifascicular block (RBBB+LAFB)
   * LITFL: RBBB plus left anterior fascicular block, seen as left axis deviation
   * past -45. RBBB + LAFB is the commoner of the two patterns.
   */
  specs.bifascicular = {
    rate: 70, rr: 857,
    label: "Bifascicular block",
    beat: {
      p: 0.12, pAngle: 58, pr: 165,
      /* QRS wide from the RBBB, axis strongly left from the LAFB. */
      qrs: 140, r: 1.0, qrsAngle: -60, s: -0.30,
      tAmp: -0.24, tAngle: -60, qt: 430, tDur: 200,
      rbbb: true,
      /* RBBB's own terminal vector is rightward, which fights the left axis the
       * LAFB demands. Aim it forward (90 deg) and trim its frontal share so the
       * net axis stays left while the R' still shows in V1. */
      termAngle: 90,
      termFrontal: 0.18,
    },
  };

  /* ----------------------------------------------- trifascicular block (true)
   * LITFL: conduction delay in all three fascicles = bifascicular block PLUS
   * third degree AV block. The escape rhythm comes from whichever fascicle still
   * works, so the QRS looks like RBBB + LAFB or RBBB + LPFB.
   */
  specs.trifascicular = {
    rate: 34, rr: 1765,
    label: "Trifascicular block",
    beat: {
      /* Complete AV block: the atrium and ventricle are dissociated, so the P
       * runs at its own rate well above the ventricular escape rate. */
      p: 0.12, pAngle: 58, pr: 420,
      qrs: 155, r: 0.95, qrsAngle: -60, s: -0.32,
      tAmp: -0.26, tAngle: -60, qt: 470, tDur: 210,
      rbbb: true,
      termAngle: 90,
      termFrontal: 0.18,
    },
  };

  /* ---------------------------------------------------- left atrial enlargement
   * LITFL: broad bifid P in lead II (>40 ms between peaks, total >110 ms), and in
   * V1 a biphasic P with a terminal negative portion >40 ms and >1 mm deep.
   */
  specs.lae = {
    rate: 72, rr: 833,
    label: "Left atrial enlargement",
    beat: {
      p: 0.20, pAngle: 58, pr: 175, pDur: 150,
      qrs: 88, r: 1.10, qrsAngle: 62, s: -0.28,
      tAmp: 0.30, tAngle: 45, qt: 400, tDur: 190,
      /* bifid in the limb leads, terminal negativity in V1 */
      /* LAE needs a terminal negative portion > 1 mm deep and > 40 ms in V1.
       * Values here are in MILLIMETRES. */
      bifidP: { gap: 62, width: 50 },
      biphasicP: { V1: { pos: 0.7, neg: 1.3 }, V2: { pos: 0.9, neg: 0.6 } },
    },
  };

  /* --------------------------------------------------------- biatrial enlargement
   * LITFL: criteria for BOTH right and left atrial enlargement on the same ECG.
   * In II a bifid P >= 2.5 mm tall AND >= 120 ms; in V1/V2 a biphasic P with an
   * initial positive >= 1.5 mm AND a terminal negative >= 1 mm deep lasting >= 40 ms.
   */
  specs.biatrial = {
    rate: 74, rr: 811,
    label: "Biatrial enlargement",
    beat: {
      /* Taller than LAE alone because the right atrium is also enlarged. */
      p: 0.33, pAngle: 62, pr: 180, pDur: 160,
      qrs: 88, r: 1.05, qrsAngle: 62, s: -0.28,
      tAmp: 0.28, tAngle: 45, qt: 400, tDur: 190,
      /* Biatrial: initial positive >= 1.5 mm AND terminal negative >= 1 mm. */
      bifidP: { gap: 66, width: 50 },
      biphasicP: { V1: { pos: 1.7, neg: 1.4 }, V2: { pos: 1.6, neg: 1.0 } },
    },
  };

  /* ------------------------------------------------ poor R wave progression
   * LITFL: R wave height <= 3 mm in V3. Not diagnostic of anything on its own --
   * causes include prior anteroseptal MI, LVH, RVH, lead misplacement, dilated
   * cardiomyopathy, and normal variant.
   *
   * R-WAVE TRANSITION is the concept that makes this pattern legible, and LITFL's
   * R-wave page states it:
   *   normal transition  V3-V4   (R becomes taller than S)
   *   early transition   V1-V2
   *   poor / late        R < 3 mm in V3, transition at V5-V6 if at all
   *
   * The previous spec got this wrong twice over. It kept tallR weights that GREW
   * across the precordium (V1 0.5 -> V6 1.9), i.e. perfectly normal progression
   * from a low base, and it transitioned at V4 -- which is normal, not poor. A
   * strip labelled "poor R wave progression" was showing normal progression.
   *
   * The fix is a transition that genuinely stays right-sided: V1-V4 all keep
   * R smaller than S, so the transition lands at V5 or not at all.
   */
  specs.prwp = {
    rate: 72, rr: 833,
    label: "Poor R wave progression",
    beat: {
      p: 0.12, pAngle: 58, pr: 160,
      qrs: 88, r: 0.30, qrsAngle: 62, s: -0.34,
      tAmp: 0.26, tAngle: 45, qt: 400, tDur: 190,
      /* R stays small through V4 and only overtakes S at V6. Values are the
       * per-lead R multiplier: V3 lands under LITFL's 3 mm ceiling while V5/V6
       * remain dominant-negative, which is what "transition at V5-V6 if at all"
       * means. */
      tallR: { V1: 0.22, V2: 0.30, V3: 0.34, V4: 0.42, V5: 0.55, V6: 1.70 },
      /* Carry the S well leftwards too: a late transition needs a deep S in
       * V4-V5, not just a small R. */
      rvSBias: { V4: 1.35, V5: 1.5, V6: 0.9 },
    },
  };

  /* ------------------------------------------- early R wave transition
   * LITFL R wave: "early transition R>S in V1/2". The right ventricular forces
   * dominate unusually early, so the R already exceeds the S by V1-V2. Benign in
   * isolation; the differential is RVH, posterior MI and normal variant.
   */
  specs.earlyTransition = {
    rate: 72, rr: 833,
    label: "Early R wave transition",
    beat: {
      p: 0.12, pAngle: 58, pr: 160,
      qrs: 88, r: 0.85, qrsAngle: 55, s: -0.30,
      tAmp: 0.28, tAngle: 45, qt: 400, tDur: 190,
      /* R already dominant in V1 and V2, then a normal leftward shape after. */
      tallR: { V1: 2.6, V2: 2.2, V3: 1.35, V4: 1.05, V5: 0.95, V6: 0.85 },
    },
  };

  /* ---------------------------------------------------- ST elevation in aVR
   * LITFL: ST elevation in aVR with co-existent MULTI-LEAD ST depression means
   * subendocardial ischaemia from supply/demand mismatch -- left main stenosis,
   * proximal LAD, severe triple vessel disease, or hypoxia/hypotension. The aVR
   * elevation is reciprocal to widespread depression in I, II, V4-V6.
   */
  specs.avrElevation = {
    rate: 96, rr: 625,
    label: "ST elevation in aVR",
    beat: {
      p: 0.12, pAngle: 58, pr: 160,
      qrs: 88, r: 0.95, qrsAngle: 62, s: -0.28,
      tAmp: 0.10, tAngle: 30, qt: 400, tDur: 190,
      /* Widespread depression with reciprocal aVR elevation. The territory map is
       * signed so the depression actually draws; aVR is forced positive. */
      st: { mv: 0.16, angle: 45, horiz: 1, signed: true,
            territory: { I: -0.75, II: -0.85, III: -0.35, aVL: -0.30, aVF: -0.55,
                         V1: -0.10, V2: -0.25, V3: -0.55, V4: -0.95, V5: -1.00, V6: -0.85 } },
      leadOverride: { aVR: 0.13 },
    },
  };

  /* ------------------------------------------------ McGinn-White (S1Q3T3)
   * LITFL: a prominent S wave in lead I, a Q wave in lead III, and an inverted T
   * wave in lead III. A marker of right ventricular strain in acute cor pulmonale,
   * most often pulmonary embolism. Present in fewer than 25% of PE cases -- it is
   * specific, not sensitive, and its absence means nothing.
   */
  specs.s1q3t3 = {
    rate: 108, rr: 556,
    label: "McGinn-White pattern (S1Q3T3)",
    beat: {
      /* Right heart strain: the vector swings right, so lead I develops a
       * prominent S. Lead III is at +120 deg and the vector sits near it, giving
       * a dominant R there.
       *
       * There is NO leadOverride here. `leadOverride` returns one constant for
       * the whole cardiac cycle, so `{ III: -0.26 }` drew lead III as a flat line
       * at -2.6 mm -- no Q, no R, no T. The S1Q3T3 shape has to come from the
       * vector like everything else: a rightward axis puts the Q in III (the
       * initial negative of the main vector) and the S in I (its reciprocal). */
      p: 0.14, pAngle: 75, pr: 160,
      qrs: 92, r: 0.80, qrsAngle: 118,
      /* s MUST be 0, with the terminal deflection drawn as a real vector.
       *
       * This spec set s: -0.45 at qrsAngle 118 meaning "a deep S". But the S term
       * is projected at (qrsAngle + 180), so onto lead II that is
       * -0.45 * cos(298 - 60) = +0.238 -- a POSITIVE bump. II, III and aVF each
       * grew an upright wave ~30 ms after the R, and the strip showed an rsR' in
       * I, II, III, aVF and aVL that the pattern does not have. Diagnosed by
       * zeroing terms one at a time: with s: 0 the second peak disappeared.
       *
       * Physically S1Q3T3 is a TERMINAL vector pointing rightward and superior --
       * negative in I (the S) and positive in III (helping form the R). That is
       * what termAngle -150 does. A negative scalar cannot express it, because
       * the projection already carries the sign.
       */
      s: 0,
      termFrontal: 0.42, termAngle: -150, terminalDelay: 18,
      /* T inverts in III: a T vector pointing left-up (~-150) projects negative
       * onto III at +120 while II at +60 stays near zero. */
      /* T vector at -30 deg: cos(-30-120) = -0.87 inverts III, while II at +60
       * gives cos(-90) = 0 and stays flat -- the S1Q3T3 pattern inverts III
       * specifically. An angle of -150 projected to exactly zero on III. */
      tAmp: 0.34, tAngle: -30, qt: 400, tDur: 195,
      q: 0.18,
    },
  };

  /* ------------------------------------------------------- crochetage sign
   * LITFL: a notch near the APEX of the R wave in the inferior leads (II, III,
   * aVF), seen in 73% of secundum atrial septal defects versus 7% of the general
   * population. Specificity rises to 92-100% when present in all three inferior
   * leads or combined with an incomplete RBBB pattern.
   */
  specs.crochetage = {
    rate: 76, rr: 789,
    label: "Crochetage sign",
    beat: {
      p: 0.18, pAngle: 65, pr: 170,
      /* ---- QRS ----
       * QRS is SLIGHTLY widened to 120 ms, on the incomplete-RBBB boundary. Two
       * reasons, and the second is the honest one:
       *   1. LITFL: crochetage is commonly accompanied by an incomplete RBBB, so
       *      the upper end of 100-119 ms is the right neighbourhood.
       *   2. A notch needs QRS width to be visible. At 92 ms the whole QRS was
       *      ~2.3 mm of paper and the notch had nowhere to sit.
       *
       * rbbb is DELIBERATELY OFF. `rbbb: true` adds a terminal R' in the last
       * third of the QRS, i.e. it draws a second positive wave after the S --
       * an rsR'. That is what the user kept seeing and called a "J wave": with
       * rbbb on, lead II went R -> S at -2.7 -> up through zero -> a +1.8 mm hump
       * at 52 ms. With rbbb off the trace recovers from the S and sits FLAT on
       * the baseline. The rsR' was the RBBB terminal vector, not a notch. */
      qrs: 118, r: 0.95, qrsAngle: 60,
      /* S is SHALLOW. It was -0.28 mV, producing a -2.7 mm S in lead II deeper
       * than the notch is high, which made the notch read as the valley between
       * two waves. Lead II in the reference has only a small S before the
       * baseline resumes; -0.09 mV keeps it visible without competing. */
      s: -0.09,
      tAmp: -0.20, tAngle: 60, qt: 410, tDur: 195,
      rbbb: false,
      /* Crochetage notch. `sep` is the half-width of the bite in ms, `depth` the
       * fraction of R height it falls by, and `atLead` its position measured from
       * the R apex -- which differs by lead:
       *   II   on the descending limb, as a step/hook
       *   III  near the apex, running onto the downstroke
       *   aVF  at the apex, giving the split "M"
       * A single symmetric M for all three is not what the sign looks like.
       * sep is wide (8 ms) because the notch has to survive being drawn: at the
       * twelve-lead scale one draw step is 3.85 ms, so a narrower feature is
       * stepped over entirely. */
      crochetage: { II: true, III: true, aVF: true, sep: 7, depth: 0.45,
                    atLead: { II: 6, III: 4, aVF: 0 } },
    },
  };


  /* ----------------------------------------- Bachmann bundle block (IAB)
   * Bachmann's bundle carries activation from the right atrium to the left. When
   * it blocks, left-atrial activation arrives late and from below, so the P wave
   * splits into an initial positive and a terminal negative deflection in the
   * inferior leads -- advanced interatrial block, the substrate for Bayes
   * syndrome (IAB + atrial arrhythmia + stroke risk).
   *
   * SOURCING NOTE: LITFL's P-wave page describes the biphasic P concept and the
   * >120 ms duration rule, but LITFL has no interatrial-block page. The biphasic
   * (+/-) inferior-lead criterion itself is from the primary IAB literature
   * (Bayes de Luna et al), which is cited on the page.
   */
  specs.bachmann = {
    rate: 68, rr: 882,
    label: "Bachmann bundle block (interatrial block)",
    beat: {
      p: 0.14, pAngle: 62, pr: 175,
      /* The P itself is prolonged past 120 ms -- that duration is half the
       * criterion, so it cannot be left at the normal 110. */
      pDur: 150,
      qrs: 92, r: 1.0, qrsAngle: 58, s: -0.26,
      tAmp: 0.26, tAngle: 42, qt: 400, tDur: 190,
      /* Biphasic (+/-) in the inferior leads. Values in mm: an initial positive
       * then a deeper terminal negative, which is what advanced IAB looks like. */
      biphasicP: {
        II:  { pos: 1.2, neg: 1.6 },
        III: { pos: 1.0, neg: 1.4 },
        aVF: { pos: 1.1, neg: 1.5 },
      },
    },
  };

  /* ------------------------------------- Brugada pattern with biphasic P waves
   * The Brugada page already covers the coved ST and inverted T. What this adds
   * is the P-wave finding: biphasic P waves in the right precordial leads, which
   * LITFL associates with conduction delay in the right atrium and is part of the
   * wider Brugada conduction-abnormality picture. A biphasic P in V1 alone is not
   * diagnostic -- it is one more sign in a syndrome diagnosed on ECG PLUS clinical
   * criteria.
   */
  specs.brugadaBiphasicP = {
    rate: 66, rr: 909,
    label: "Brugada pattern with biphasic P waves",
    beat: {
      /* Slightly prolonged PR and a broad P: the atrial conduction delay that
         produces the biphasic morphology. */
      p: 0.16, pAngle: 55, pr: 195, pDur: 130,
      qrs: 104, r: 0.90, qrsAngle: 62, s: -0.26,
      tAmp: -0.90, tAngle: 0, qt: 420, tDur: 200,
      /* Type 1: coved ST elevation >= 2 mm in V1-V3 followed by an inverted T.
       * The coved shape comes from an ST vector confined to the right precordial
       * leads (rightOnly), and the T is inverted to complete the coved appearance. */
      st: { mv: 0.24, angle: 30, horiz: 1, rightOnly: true },
      rightOnly: true,
      /* Biphasic P in V1-V2: initial positive from right atrial activation, then
       * a terminal negative lobe from delayed right atrial conduction. */
      biphasicP: { V1: { pos: 0.6, neg: 0.7 }, V2: { pos: 0.55, neg: 0.45 } },
      /* No RBBB: LITFL is explicit that the Brugada pattern has a NARROW QRS,
       * unlike RBBB with which it is often confused. */
      v1QrAbsent: true,
    },
  };

  /* ------------------------------------------------- P pulmonale (RAE)
   * LITFL: right atrial enlargement produces a PEAKED P wave (P pulmonale) with
   * amplitude > 2.5 mm in the inferior leads (II, III, aVF) and > 1.5 mm in V1
   * and V2. The principal cause is pulmonary hypertension.
   *
   * Unlike LAE the P is TALL and narrow rather than broad and notched -- the two
   * are distinguished by height versus width, not by which leads they appear in.
   */
  specs.pPulmonale = {
    rate: 84, rr: 714,
    label: "P pulmonale (right atrial enlargement)",
    beat: {
      /* Tall and narrow: p 0.34 gives about 3.4 mm in II, and the P duration is
         kept SHORT (90 ms) because right atrial enlargement makes the P peaked,
         not broad. A broad P here would be left atrial, not right. */
      p: 0.34, pAngle: 78, pr: 165, pDur: 90,
      /* LITFL requires the P to exceed 1.5 mm in V1 AND V2 as well as 2.5 mm in
       * the inferior leads. The precordial P profile attenuates V1 to 0.55, so
       * without a boost V1 measured 0.9 mm and the criterion failed. */
      pChestBoost: { V1: 1.9, V2: 1.25 },
      qrs: 88, r: 0.85, qrsAngle: 78, s: -0.28,
      tAmp: 0.14, tAngle: 88, qt: 400, tDur: 190,
      /* Right axis and a dominant R in V1 as supporting signs of the underlying
         pulmonary hypertension. */
      rvBias: { V1: 1.8 },
    },
  };

  global.Ecg12Specs = {
    get: function (id) { return specs[id] || specs.normal; },
    all: specs,
    ids: Object.keys(specs),
  };
})(window);
