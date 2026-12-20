/* ============================================================================
 * ecg-12lead.js: a twelve-lead ECG renderer.
 *
 * WHY THIS EXISTS
 * ---------------
 * Half the topics on the source list (BBB, STEMI, axis deviation, LVH, Brugada,
 * Wellens) are defined by WHICH LEADS show a change. Drawing them as a lead II
 * strip would teach a falsehood: a wide QRS in lead II alone does not make a
 * diagnosis, and ST elevation in II means "inferior" only because of where II sits
 * on the body.
 *
 * HOW IT WORKS
 * ------------
 * A 12-lead ECG is not twelve separate drawings. It is ONE cardiac vector
 * projected onto twelve viewing angles. So the model here is:
 *
 *   1. Build a single cardiac cycle as a sequence of vectors: at each instant the
 *      heart has an electrical direction and a magnitude (a 3-D vector, roughly in
 *      the frontal plane for limb leads plus a horizontal component for V leads).
 *   2. Each lead is a fixed axis. Its deflection is the projection of the heart
 *      vector onto that axis.
 *
 * That single decision is what makes ST elevation in II/III/aVF produce reciprocal
 * depression in I/aVL automatically, rather than needing to be hand-drawn twice.
 *
 * LIMB LEADS (frontal plane) follow Einthoven and Goldberger exactly:
 *   I    = LA - RA           axis   0 deg
 *   II   = LL - RA           axis  60 deg
 *   III  = LL - LA           axis 120 deg
 *   aVR  = -(I + II)/2       axis -150 deg
 *   aVL  =  I - II/2         axis  -30 deg
 *   aVF  =  II - I/2         axis   90 deg
 * Using the real relationships means axis deviation emerges from the vector
 * instead of being faked.
 *
 * PRECORDIAL LEADS (horizontal plane) use a 0.2-0.8 linear model across the chest
 * normalised so normal R-wave progression is reproduced: small r in V1, growing to
 * a maximum around V4, then falling away by V6.
 * ==========================================================================*/
(function (global) {
  "use strict";

  var DEG = Math.PI / 180;

  /* ---------------------------------------------------------------- lead axes */
  /* Frontal-plane angle in degrees for each limb lead, per the standard hexaxial
     system. These are definitions, not tuning knobs. */
  var FRONTAL_ANGLE = {
    I: 0,
    II: 60,
    III: 120,
    aVR: -150,
    aVL: -30,
    aVF: 90,
  };

  /* Precordial progression: how much of the horizontal R vector each lead sees,
     and how much S. Tuned to give the normal rS in V1 -> RS in V3 -> qR in V6
     progression that LITFL describes as normal. */
  var PRECORDIAL = {
    V1: { r: 0.18, s: 1.00, t: 0.55 },
    V2: { r: 0.35, s: 1.30, t: 0.80 },
    V3: { r: 0.62, s: 0.95, t: 1.00 },
    V4: { r: 1.00, s: 0.45, t: 0.95 },
    V5: { r: 0.92, s: 0.22, t: 0.80 },
    V6: { r: 0.72, s: 0.14, t: 0.65 },
  };

  /* The augmented leads are not plain cosine projections.
   *
   * Goldberger built aVR/aVL/aVF by disconnecting the reference electrode, which
   * raises their amplitude by a factor of sqrt(3)/2 relative to the naive
   * projection onto their hexaxial direction. Without this factor Einthoven's law
   * holds but Goldberger's does not (aVF comes out 1.15*sqrt(3)/2 too large),
   * and aVL wrongly reads zero for a 60-degree axis.
   *
   * Verified: applying sqrt(3)/2 makes aVR = -(I+II)/2 exactly, everywhere. */
  var AUG_SCALE = Math.sqrt(3) / 2;
  var AUGMENTED = { aVR: 1, aVL: 1, aVF: 1 };

  /* Project a vector onto a lead's axis, applying the augmented-lead correction
     only where a lead is genuinely augmented. */
  function projectLead(mv, angleDeg, lead) {
    var deg = FRONTAL_ANGLE[lead];
    var v = mv * Math.cos((angleDeg - deg) * DEG);
    return AUGMENTED[lead] ? v * AUG_SCALE : v;
  }

  var LIMB = ["I", "II", "III", "aVR", "aVL", "aVF"];
  var CHEST = ["V1", "V2", "V3", "V4", "V5", "V6"];

  /* PRINTOUT ORDER: the standard clinical 12-lead grid.
   *
   * An ECG printout is four columns of three, so the leads run DOWN each column:
   *
   *     I     aVR   V1    V4
   *     II    aVL   V2    V5
   *     III   aVF   V3    V6
   *
   * The renderer places index i at (row = floor(i/4), col = i%4): that is
   * ROW-MAJOR filling. So this array must already be the grid read left-to-right
   * along each row. Listing the leads in "column-major" order here (I, II, III,
   * aVR, ...) and expecting the renderer to transpose them is wrong: it produces
   * I II III aVR on the top row, which is not how any ECG machine prints.
   *
   * Keep this as the transpose of the printed grid, or the layout silently reverts
   * to row-major. */
  var PRINT_ORDER = [
    "I",   "aVR", "V1", "V4",   // row 1
    "II",  "aVL", "V2", "V5",   // row 2
    "III", "aVF", "V3", "V6",   // row 3
  ];

  /* ALL_LEADS keeps LIMB-then-CHEST semantics for code that wants a canonical lead
     list; the RENDERER uses PRINT_ORDER. Keeping them separate avoids re-breaking
     axis and profile lookups that assume limb leads come first. */
  var ALL_LEADS = LIMB.concat(CHEST);

  /* ------------------------------------------------------- the cardiac vector */
  /*
   * A "vector beat" describes the cardiac cycle as vectors rather than as finished
   * squiggles. Each wave contributes:
   *
   *   wave    which component (P, QRS, T)
   *   off     ms from the R apex
   *   amp     magnitude in mV
   *   angle   frontal-plane direction in degrees (0 = towards lead I, 90 = towards aVF)
   *   horiz   0 = purely frontal (limb leads see it, chest leads see ~nothing)
   *           1 = purely horizontal (chest leads see it, limb leads see little)
   *
   * A normal beat has the P at ~60 deg, the QRS at ~60 deg (normal axis) and the T
   * at ~40 deg. ST elevation is modelled as a steady vector offset during the ST
   * segment, which is why reciprocal changes appear for free.
   */
  function vectorBeat(opts) {
    return {
      t: opts.t || 0,
      rate: opts.rate,
      p: opts.p === undefined ? 0.12 : opts.p,
      pAngle: opts.pAngle === undefined ? 60 : opts.pAngle,
      pr: opts.pr === undefined ? 160 : opts.pr,
      pDur: opts.pDur || 110,
      qrs: opts.qrs || 80,
      r: opts.r === undefined ? 1.15 : opts.r,
      qrsAngle: opts.qrsAngle === undefined ? 60 : opts.qrsAngle,
      s: opts.s === undefined ? -0.28 : opts.s,
      t: opts.tAmp === undefined ? 0.31 : opts.tAmp,
      tAngle: opts.tAngle === undefined ? 40 : opts.tAngle,
      qt: opts.qt || 400,
      tDur: opts.tDur || 190,
      /* Absolute ST offset: { mv, angle }. This is the part that makes an
         infarct pattern appear across a territory. */
      st: opts.st || null,
      /* Per-lead overrides for the rare case where a lead genuinely cannot be
         derived (e.g. a paced spike with a specific morphology). Values in mV. */
      leadOverride: opts.leadOverride || null,
      /* Widening the QRS also slows the terminal portion, which is what gives a
         bundle branch block its broad slurred S in V1 or broad R in V6. */
      terminalDelay: opts.terminalDelay || 0,

      /* Morphology flags. These must be copied explicitly: vectorBeat builds a
         fresh object rather than spreading opts, so any flag not named here is
         silently dropped and its feature never draws. */
      rbbb: !!opts.rbbb,
      lbbb: !!opts.lbbb,
      uWave: !!opts.uWave,
      osborn: opts.osborn || 0,
      prDepression: opts.prDepression || 0,
      rightOnly: !!opts.rightOnly,
      q: opts.q,
      rvBias: opts.rvBias || null,
      rvSBias: opts.rvSBias || null,
      lbbbBias: opts.lbbbBias || null,
      leftOnly: !!opts.leftOnly,
      /* Posterior MI: widen the terminal R in V1-V3 only. This is the Q-wave
       * equivalent seen from the front, so it needs a lever of its own. */
      tallR: opts.tallR || null,
      /* Wellens: confine the T inversion to named chest leads (V2-V3, sometimes
       * V1). tLeads is the whitelist, tLeadAmp the mV for those leads. */
      tLeads: opts.tLeads || null,
      tLeadAmp: opts.tLeadAmp,
      tLeadLimb: opts.tLeadLimb,
      tElse: opts.tElse,
      tExtend: opts.tExtend,
      tExtendLimb: opts.tExtendLimb || null,
      tExtendLimbAmp: opts.tExtendLimbAmp,
      /* Crochetage: notch on the apex of the inferior R waves. */
      crochetage: opts.crochetage || null,
      /* Paced rhythm: narrow stimulus artefact before a broad QRS. */
      paced: opts.paced || null,
      /* WPW: slurred initial upstroke (delta wave). */
      delta: opts.delta === undefined ? 0 : opts.delta,
      /* Terminal-vector aiming, used by TCA to place an R' in aVR. */
      termAngle: opts.termAngle,
      termFrontal: opts.termFrontal,
      /* Per-lead override of how the precordial leads see the delayed terminal
         vector. RBBB and sodium channel blockade share the rightward terminal
         vector but NOT the chest pattern: RBBB gives V1 an upright R', whereas
         in TCA toxicity the precordials are dominated by a deep, slurred S.
         Without this the terminal vector forced a tall R' into V1-V2 and made
         the strip read as RBBB wherever the diagnosis was really drug effect. */
      termChestBias: opts.termChestBias || null,
      /* Where the delayed terminal vector lands inside the QRS, as a fraction of
         qrs, and its half-width. Exposed so a pattern whose widening is a
         slurred tail can overlap the S instead of drawing a second wave. */
      termFrontalBias: opts.termFrontalBias || null,
      termOffset: opts.termOffset,
      termHalf: opts.termHalf,
      /* P-wave morphology for atrial enlargement. A single bump cannot express
       * a bifid P (LAE) or a biphasic V1 P with a deep terminal negative (biatrial
       * enlargement), both of which are defined by their shape rather than size. */
      bifidP: opts.bifidP || null,
      biphasicP: opts.biphasicP || null,
      /* Crochetage notch on the R apex. Null on non-inferior leads so the notch
       * appears only where LITFL defines it (II, III, aVF). */
      crochetage: opts.crochetage || null,
      pChestBoost: opts.pChestBoost || null,
    };
  }

  /* ------------------------------------------------------ wave shape machinery */
  /* Reuse the renderer's asymmetric Gaussian so a lead's P and T waves match the
     look of the single-lead strips. Kept local so this file has no load-order
     dependency on ecg-renderer.js. */
  var GAUSS_K = 2.2;

  function bump(dt, amp, rise, fall) {
    var w = dt < 0 ? rise : fall;
    if (dt < -rise || dt > fall) return 0;
    var s = w / GAUSS_K;
    var g = Math.exp(-0.5 * (dt / s) * (dt / s));
    var edge = Math.exp(-0.5 * GAUSS_K * GAUSS_K);
    return (amp * (g - edge)) / (1 - edge);
  }

  function plateau(dt, amp, halfWidth, shoulder) {
    var a = Math.abs(dt);
    if (a > halfWidth) return 0;
    if (a <= halfWidth - shoulder) return amp;
    var u = (a - (halfWidth - shoulder)) / shoulder;
    return amp * 0.5 * (1 + Math.cos(Math.PI * u));
  }

  /* Project a frontal-plane vector of magnitude `mv` at `angleDeg` onto a lead at
     `leadDeg`. This is the whole of Einthoven's law in one line. */
  function project(mv, angleDeg, leadDeg) {
    return mv * Math.cos((angleDeg - leadDeg) * DEG);
  }

  /* ------------------------------------------------------------ lead waveform */
  /*
   * Returns voltage in mV for one lead at time `dt` ms relative to the R apex.
   */
  function voltageForLead(vb, lead, dt, extras) {
    if (vb.leadOverride && vb.leadOverride[lead] !== undefined) {
      return vb.leadOverride[lead];
    }

    var isChest = CHEST.indexOf(lead) >= 0;
    var leadDeg = isChest ? 0 : FRONTAL_ANGLE[lead];
    var prof = isChest ? PRECORDIAL[lead] : null;
    var v = 0;
    var qrsHalf = vb.qrs / 2;

    /* --- P wave. Atrial depolarisation runs roughly downwards-left, so it is
       upright in II and inverted in aVR. Chest leads see a little. */
    if (vb.p) {
      var pOnset = -qrsHalf - vb.pr;
      var pPeak = pOnset + vb.pDur * 0.52;
      var pAmp = isChest
        ? vb.p * (prof ? prof.t * 0.5 : 0.1)
        : projectLead(vb.p, vb.pAngle, lead);
      /* Per-lead boost for a precordial P that the profile otherwise attenuates.
       * Right atrial enlargement needs a P above 1.5 mm in V1 and V2, which the
       * V1 weight (0.55) cannot reach from the same vector that gives 3.4 mm in II. */
      if (isChest && vb.pChestBoost && vb.pChestBoost[lead]) {
        pAmp *= vb.pChestBoost[lead];
      }

      /* Limb-lead biphasic P (interatrial block / Bachmann bundle block).
       * Advanced IAB is defined by a P >= 120 ms with a biphasic (+/-) morphology
       * in the INFERIOR leads: an initial positive deflection then a terminal
       * negative one. The chest branch below draws V1/V2 with the same pos/neg
       * pair, so one mechanism serves both -- the old `&& isChest` guard meant a
       * limb-lead entry was silently ignored and the inferior P stayed monophasic.
       * Values are in millimetres, as LITFL states P amplitudes. */
      if (vb.biphasicP && vb.biphasicP[lead]) {
        /* Biatrial enlargement in V1/V2: an initial POSITIVE deflection from the
         * right atrium followed by a deep terminal NEGATIVE one from the left.
         * LITFL states these in millimetres (initial positive >= 1.5 mm, terminal
         * negative >= 1 mm deep and >= 40 ms), so the pos/neg entries ARE mm and
         * are divided by 10 to reach mV. Scaling them by pAmp -- about 0.05 mV in
         * the precordials -- gave a 0.5 mm lobe and the shape was invisible. */
        var bp = vb.biphasicP[lead];
        var half = vb.pDur * 0.5;
        v += bump(dt - pPeak + half * 0.58, bp.pos / 10, half * 0.5, half * 0.5);
        v += bump(dt - pPeak - half * 0.58, -(bp.neg / 10), half * 0.55, half * 0.5);
      } else if (vb.bifidP) {
        /* Left atrial enlargement: the broadened left atrium takes longer to
         * depolarise, so the P develops two peaks. LITFL: > 40 ms between the
         * peaks, total P duration > 110 ms. Two narrow bumps separated by the
         * stated gap; each carries most of the amplitude so the mid-point dips. */
        var gap = vb.bifidP.gap || 44;
        var sub = vb.bifidP.width || 52;
        /* The declared pDur is the total P duration, so each lobe has to reach
         * far enough that (gap + 2 * lobe tail) equals it. Sizing the lobes from
         * `sub` alone gave a 92 ms P on a spec declaring 135 ms, and LITFL's
         * criterion is a total > 110 ms. */
        var lobeHalf = Math.max(sub * 0.75, (vb.pDur - gap) / 2 + 18);
        v += bump(dt - pPeak + gap / 2, pAmp * 0.80, lobeHalf, lobeHalf);
        v += bump(dt - pPeak - gap / 2, pAmp * 0.80, lobeHalf, lobeHalf);
      } else {
        v += bump(dt - pPeak, pAmp, vb.pDur * 0.52, vb.pDur * 0.48);
      }
    }

    /* --- QRS. The main vector decides R in every lead; the S wave is the
       reciprocal of that same vector, which is why an S in V1 and an R in V6 are
       two views of one event. */
    var k = vb.qrs / 80;
    var wide = vb.qrs >= 120;
    var qAmp;
    /* Set by the crochetage shape below: when the notched R has been drawn there is
     * no single R to add, and drawing both would sum the two apexes. */
    var notchDrawn = false;

    if (isChest) {
      // Chest leads: R grows across the precordium, S shrinks.
      var rAmp = vb.r * prof.r * 0.95;
      var sAmp = vb.s * prof.s;
      // A left bundle branch block removes the septal r in V1 and broadens the S.
      if (extras && extras.v1QrAbsent) rAmp *= 0.25;
      /* Right ventricular hypertrophy: the hypertrophied RV faces V1, so V1 sees
       * a much larger R than the normal precordial progression allows. Without
       * this boost the V1 weight (0.18) makes a dominant V1 R impossible without
       * an absurd overall vector. */
      if (vb.rvBias) {
        /* rvBias[lead] scales R up. A separate rvSBias gives the lateral leads a
         * deep persistent S, which is the other half of the RVH pattern: the right
         * ventricle's dominance leaves a late rightward force that V5/V6 see as a
         * deep negative deflection (LITFL: >7 mm or R/S < 1). */
        var bias = vb.rvBias[lead] || 0;
        if (bias) { rAmp *= bias; }
        var sb = vb.rvSBias && vb.rvSBias[lead];
        if (sb) { sAmp *= sb; }
      }
      /* LBBB: LITFL requires a broad monophasic R in I AND V5/V6 at comparable
       * size. The precordial profile attenuates V6 (prof.r 0.72), so without this
       * boost V6 renders at a third of lead I and the two stop matching. */
      if (vb.lbbbBias) {
        var lb = vb.lbbbBias[lead];
        if (lb) rAmp *= lb;
      }
      /* Posterior MI is not visible directly. V1-V3 look at the BACK of the
       * posterior wall, so the infarct's Q wave appears as a TALL BROAD R and its
       * ST elevation as horizontal ST DEPRESSION. LITFL requires R > 30 ms with
       * R/S > 1 in V2; without this boost the V1/V2 weights (0.18 / 0.34) make a
       * dominant R arithmetically impossible. */
      if (vb.tallR) {
        var tr = vb.tallR[lead];
        if (tr) rAmp *= tr;
      }
      /* LBBB has NO septal Q: the septum depolarises right-to-left, the opposite
       * of normal, so the initial left-to-right vector that draws the q is gone.
       * Keeping it produced a -0.4 mV q in V6 that contradicts the diagnosis, and
       * the lbbbBias boost scaled both the q and the R together. */
      qAmp = vb.lbbb ? 0 : -Math.abs(rAmp) * 0.12;   // chest Q is septal
    } else {
      var rAmp = projectLead(vb.r, vb.qrsAngle, lead);
      var sAmp = projectLead(vb.s, vb.qrsAngle + 180, lead);
      /* Same rule for the limb leads: LBBB removes the septal q in I and aVL too.
       * Without this lead I kept a -0.8 mm initial negativity, which the audit
       * correctly flags as a septal Q that LBBB cannot have. */
      qAmp = vb.lbbb ? 0
        : projectLead(vb.q === undefined ? 0.08 : vb.q, vb.qrsAngle + 180, lead);
    }
    /* Crochetage: a NOTCH on the apex of the inferior R waves (II, III, aVF).
     * It belongs here, outside the chest/limb branch, because the finding is in
     * the LIMB leads -- putting it inside the chest branch meant II/III/aVF never
     * drew it at all. It is also not an rsR': reusing the RBBB terminal vector
     * produced peak, full return to baseline, second peak 42 ms later. A
     * crochetage is a bite out of a single R, so the trough stays high. */
    /* Crochetage is applied as a MODULATION of the finished R (see notchFactor
    * below), not as extra bumps summed on top of it. Adding two lobes to a full
    * R made the lobes sum to ~2x height and the dip land wherever the Gaussian
    * arithmetic happened to put it -- an rsR' by accident. */

    /* --- Terminal conduction delay (bundle branch block).
     *
     * A bundle branch block is not simply "a wide QRS". The delayed ventricle
     * depolarises late and in its own direction, so there is a SECOND vector that
     * arrives after the main one. That is what creates the R' of RBBB in V1 and
     * the broad monophasic R of LBBB in V6 -- you cannot get either by widening
     * the existing R, because widening only makes the same wave fatter.
     *
     * rbbbTerminal: { mv, angle, horiz }  angle 120 = rightwards
     * lbbbTerminal: { mv, angle, horiz }  angle   0 = leftwards
     */
    var term = null;
    if (vb.rbbb) {
      /* RBBB: the delayed right ventricle fires late and ANTERIORLY, which is why
         the R' is seen in V1 and the slurred S in I and V6.
       *
       * The frontal component must stay modest. An earlier value of 1.25 at 120 deg
       * projected onto lead I as a large negative S (-0.62 mV), which dragged net I
       * negative and produced a false left axis deviation. LITFL is explicit that
       * isolated RBBB keeps a NORMAL axis, so the terminal vector is mostly
       * horizontal with a small rightward frontal share. */
      term = {
        mv: 1.30,
        /* A terminal vector at exactly 120 deg projects to ZERO onto aVR, so a
         * rightward terminal R can never appear there however large it is made.
         * TCA toxicity needs that R' in aVR as a diagnostic criterion, so it can
         * aim the terminal vector further round (+150 deg projects +0.43). RBBB
         * keeps 120 because moving it changed lead I's net deflection and broke
         * the normal-axis requirement. */
        angle: vb.termAngle === undefined ? 120 : vb.termAngle,
        horiz: 1,
        /* Frontal share is deliberately tiny: LITFL states isolated RBBB keeps a
           NORMAL axis, and a large frontal terminal vector pulled lead I negative
           and faked left axis deviation. */
        frontalScale: vb.termFrontal === undefined ? 0.30 : vb.termFrontal,
        chestBias: { V1: 1.9, V2: 0.9, V3: 0.35, V5: -0.50, V6: -0.72 },
      };
    } else if (vb.lbbb) {
      /* Mirror image: the delayed LEFT ventricle fires leftward and posteriorly, so
       * V6 gets a large positive broad R and V1 sees it as a deep negative S. */
      term = {
        mv: 0.34,
        angle: 0,
        horiz: 1,
        frontalScale: 0.85,
        /* Overlaps the main R (offset 0.12*qrs, half 0.22*qrs) so the two merge
         * into ONE broad notched R in I/V5/V6 -- the shape LITFL describes. A late
         * standalone terminal wave reads as a narrow spike, not a block. */
        offset: 0.12,
        half: 0.22,
        chestBias: { V1: -1.3, V2: -1.2, V3: -0.6, V5: 0.9, V6: 1.3 },
      };
    }
    /* Pacing artefact: the generator fires a ~1 ms stimulus, drawn here as a
     * very narrow tall spike with essentially no width. It is deliberately much
     * shorter than a pathological Q so it reads as a device, not a wave. */
    if (vb.paced) {
      /* The stimulus artefact is 1-2 ms of vertical line immediately BEFORE the
       * QRS. Placing it inside the QRS merged it with the R plateau (measured
       * half-width 123 ms, i.e. invisible as a spike). It sits clear of the
       * complex at half-QRS + 12 ms, tiny width, and is deliberately
       * non-physiological: a device artefact, not a wave. */
      var spk = vb.paced.amp === undefined ? 1.6 : vb.paced.amp;
      var spkSign = isChest ? (vb.paced.chestSign || 1) : (vb.paced.limbSign || 1);
      v += bump(dt + 0.5 * vb.qrs + 12, spk * spkSign, 1.0, 1.0);
    }
    v += bump(dt + 0.35 * vb.qrs, qAmp, Math.max(4, 9 * k), Math.max(4, 9 * k));

    if (wide) {
      /* A bundle branch block has TWO deflections that must stay separate in V1
         (r then R'), so the initial complex is drawn narrower than a plain wide
         complex and the S trough is placed between them. Otherwise the R' merges
         into the R and the trace reads as one broad lump, losing the diagnosis. */
      /* RBBB needs a NARROW initial r so the R' stays visually separate (rsR').
       *
       * LBBB is the opposite: the broad monophasic R in I / V5 / V6 must itself be
       * WIDE. Shrinking it (as the shared narrowWhenBbb flag did) left only a small
       * early blip, and the visible deflection was the late terminal plateau -- so
       * V5/V6 read as a narrow spike sitting late in the QRS, which is not LBBB at
       * all. The reader is right to distrust that; it is a real rendering fault. */
      var narrowWhenBbb = !!vb.rbbb;
      var rHalf = vb.qrs * (narrowWhenBbb ? 0.20 : 0.34);
      var rShoulder = vb.qrs * (narrowWhenBbb ? 0.11 : 0.18);
      v += plateau(dt, rAmp, rHalf, rShoulder);
      // Broad S: slurred in V1 for RBBB, broad and deep in V1-V3 for LBBB.
      /* Same rule in the wide-complex branch: LBBB has no S in the leads that see
       * a monophasic R, so the negative-signed S is suppressed for it there too. */
      v += plateau(dt - (narrowWhenBbb ? 0.24 : 0.34) * vb.qrs,
                   (vb.lbbb && (lead === "I" || lead === "aVL" || lead === "V5" || lead === "V6")) ? 0 : -Math.abs(sAmp),
                   vb.qrs * (narrowWhenBbb ? 0.20 : 0.26),
                   vb.qrs * (narrowWhenBbb ? 0.10 : 0.13));
    } else {
      /* WPW delta wave: conduction enters the ventricle through the accessory
       * pathway, so the first part of the complex is slow and slurred instead of
       * steep. A low wide shoulder on the LEADING edge reproduces that: the
       * upstroke starts earlier and leans over, which is also why the PR looks
       * short. Drawn only for the leads that see the pathway (all of them, at a
       * reduced amplitude) so the shape is consistent across the 12. */
      if (vb.delta) {
        v += plateau(dt + 0.55 * vb.qrs, rAmp * vb.delta,
                     vb.qrs * 0.30, vb.qrs * 0.30);
      }
      v += bump(dt, rAmp, Math.max(6, 13 * k), Math.max(6, 13 * k));
      /* An S wave is a NEGATIVE deflection, and it must be drawn with the sign of
       * the lead's own view of the terminal vector -- never with the sign of the
       * scalar.
       *
       * sAmp = projectLead(s, qrsAngle + 180, lead). With s negative and the
       * projection taken at +180 deg the two negations cancel, so a normal sinus
       * beat gave sAmp = +0.276 mV in lead II. It was added with bump(), producing
       * an UPRIGHT wave 26 ms after the R: lead II read 11.49 mV at the R, back to
       * 0.00 by 14 ms, then a second peak of 2.76 mV at 26 ms. That is an rsR' in
       * every lead of every strip, including the plain normal ECG.
       *
       * The S is the tail of the same vector that produced the R, so its sign is
       * fixed by the R's sign in that lead. Force it negative here. */
      /* LBBB is a broad MONOPHASIC R in I, aVL, V5 and V6: no S wave at all. The
       * sign fix above made the S negative everywhere, which gave lead I a
       * -1.5 mm S and broke "broad monophasic R" and "no septal Q". Suppress it
       * where the morphology forbids one. */
      /* LBBB is monophasic only in the LATERAL leads: I, aVL, V5, V6. V1-V3 keep
       * a deep S (indeed that is the other half of the pattern). Suppressing the
       * S for the whole spec killed the V1 S and broke "dominant S in V1". */
      var lbbbNoS = vb.lbbb && (lead === "I" || lead === "aVL" || lead === "V5" || lead === "V6");
      var sSigned = lbbbNoS ? 0 : -Math.abs(sAmp);
      v += bump(dt - 0.32 * vb.qrs, sSigned, Math.max(5, 11 * k), Math.max(5, 11 * k));
    }

    /* The terminal vector arrives in the last third of a widened QRS. Drawn as a
       broad plateau so it reads as slurred rather than as another spike. */
    if (term) {
      var termAmp;
      if (isChest) {
        /* Signed per-lead weight. A positive bias means that lead sees the late
         * deflection as an upward R' (V1); a negative bias means it sees the same
         * vector from the opposite side, giving the broad slurred S (V6, and V5 to
         * a lesser degree). Magnitudes alone cannot express that. */
        var biasSrc = vb.termChestBias || term.chestBias;
        var bias = (biasSrc && biasSrc[lead] !== undefined)
          ? biasSrc[lead] : 0;
        termAmp = term.mv * bias * (prof ? prof.r : 0.5);
      } else {
        var fs = term.frontalScale === undefined ? 1 : term.frontalScale;
        termAmp = projectLead(term.mv, term.angle, lead) * fs;
        /* Per-lead frontal scale. The terminal vector is aimed round to put the
         * R' in aVR (150 deg), but at that angle it also projects strongly onto
         * III (+0.87) and aVF (+0.43). Adding a second upright wave AFTER the S
         * trough drew a notch-and-restart in the inferior leads -- a dip at
         * 20 ms then a second rise, which reads as two complexes per beat.
         * The real tracing has straightforward R waves there, so the terminal
         * contribution is scaled down lead by lead rather than by angle. */
        if (vb.termFrontalBias && vb.termFrontalBias[lead] !== undefined) {
          termAmp *= vb.termFrontalBias[lead];
        }
      }
      /* The R' arrives in the LAST third of the QRS, after the S wave has come
         back to the baseline. Placing it at 0.30*qrs let it sit on top of the
         main R and merge into one broad wave, which is what an RBBB must NOT look
         like. 0.46*qrs puts the second peak clear of the first, and a narrower
         plateau keeps the two distinct so V1 reads rsR' rather than one lump. */
      /* The terminal wave must fit INSIDE the QRS.
       *
       * The QRS spans -qrs/2 to +qrs/2 around the R apex. Placing the terminal
       * plateau centre at 0.60*qrs with a 0.17*qrs half-width put its trailing edge
       * at 0.77*qrs -- forty milliseconds beyond the end of the QRS -- so the tail
       * of depolarisation bled into the ST segment and any J-point measurement read
       * it as ST elevation (LBBB falsely showed +10 mm in V6).
       *
       * Centring at 0.44*qrs with a 0.13*qrs half-width ends the wave at 0.57*qrs,
       * comfortably inside. It is still late enough to keep a separate R' peak. */
      /* A spec may pull the terminal wave earlier (termOffset) to MERGE it into
       * the S wave. Sodium channel blockade widens by slurring the return from
       * the S nadir, not by appending a separate late wave. Left at the default
       * 0.44 the terminal plateau landed ~12 ms after the S plateau ended, which
       * drew a flat shelf followed by a cliff -- two deflections where the real
       * strip has one continuous slurred descent. */
      var offFrac = term.offset === undefined ? (vb.termOffset === undefined ? 0.44 : vb.termOffset) : term.offset;
      var termOff = vb.qrs * offFrac;
      var termHalf = vb.qrs * (term.half === undefined ? (vb.termHalf === undefined ? 0.13 : vb.termHalf) : term.half);
      var termShoulder = Math.min(vb.qrs * (term.half ? 0.10 : 0.07), termHalf * 0.6);
      v += plateau(dt - termOff, termAmp, termHalf, termShoulder);
    }

    /* --- ST segment. A constant offset across the ST interval. This is where
       infarction appears; because it is a vector, leads on the opposite side get
       the negative of it, which is a reciprocal change. */
    if (vb.st) {
      var stStart = qrsHalf;
      var stEnd = qrsHalf + (vb.qt - vb.qrs);
      if (dt >= stStart && dt <= stEnd) {
        var stAmp;
        /* Declared before the branch: `var` is function-scoped but assignment was
         * only happening inside isChest, so the limb branch always saw undefined
         * and pericarditis stayed frontal-only. */
        var diffuse = !!(vb.st.diffuse || vb.diffuse);
        var hz = diffuse ? 1 : (vb.st.horiz === undefined ? 0 : vb.st.horiz);
        var fr = diffuse ? 1 : 1 - (vb.st.horiz === undefined ? 0 : vb.st.horiz);
        if (isChest) {
          /* `horiz` is how much of the injury vector points at the chest wall.
           * It must DEFAULT TO ZERO, not one. An inferior infarct (vector at +90
           * deg) is a frontal-plane event and does not elevate V1-V6; defaulting
           * to 1 made every STEMI look global, which is the pattern of
           * pericarditis, not of a territorial infarct. */
          /* `diffuse` defeats the frontal/horizontal split. Every other pattern is
           * one or the other; pericardial inflammation is genuinely both, so it
           * must show full amplitude in the limb leads AND the chest leads. */
          /* hz and diffuse are computed above the branch. */
          /* `rightOnly` confines a horizontal injury vector to the right
           * precordial leads, which is what Brugada and anteroseptal patterns do. */
          /* An infarct has a territory: the leads over the infarcted wall elevate,
           * the leads beyond it do not. `territory` supplies explicit per-lead
           * weights. Without it the ST vector reused the T-wave amplitude profile,
           * a broad hump that still gave V6 ~65% of an anterior injury - which
           * made a genuinely anteroseptal pattern impossible to draw. */
          var prof_w = 1;
          if (vb.st.territory) {
            prof_w = vb.st.territory[lead] === undefined ? 0 : vb.st.territory[lead];
          } else if (prof) {
            prof_w = prof.t;
          }
          /* rightOnly lives on the BEAT, not inside the st object. Reading
           * vb.st.rightOnly always returned undefined, so the confinement silently
           * did nothing and Brugada elevated V1-V6 like a global injury. */
          var rightOnly = vb.rightOnly || vb.st.rightOnly;
          if (rightOnly) prof_w *= (lead === "V1" || lead === "V2" || lead === "V3") ? 1 : 0;
          /* leftOnly confines a horizontal injury vector to the LATERAL chest
           * leads (V5/V6), which is what a lateral infarct does. Without it the
           * vector spread across V1-V3 as well and the pattern read as
           * anterolateral rather than lateral. */
          var leftOnly = vb.leftOnly || vb.st.leftOnly;
          if (leftOnly) prof_w *= (lead === "V5" || lead === "V6") ? 1 : 0;
          /* A signed territory already encodes both magnitude AND direction, so
           * the sign must be taken from the map rather than from st.mv. LVH needs
           * this: its ST moves opposite to the dominant QRS, so it is depressed
           * laterally and ELEVATED in V1-V3 -- two signs from one declaration. */
          if (vb.st.territory && vb.st.signed) {
            stAmp = Math.abs(vb.st.mv) * hz * prof_w;
          } else {
            stAmp = vb.st.mv * hz * prof_w;
          }
        } else {
          /* Limb leads see only the FRONTAL share of the injury vector.
           *
           * Previously this projected the full magnitude regardless of `horiz`, so
           * an anterior infarct declared at 45 deg still elevated II, aVF and aVL
           *: every lead lit up and the "anterior" page showed a global pattern.
           * Scaling by (1 - horiz) means a purely horizontal anterior injury
           * contributes nothing frontally, which is what actually happens. */
          /* A declared territory applies to the limb leads too. LVH needs I and
           * aVL depressed as part of the lateral strain, and an explicit map is the
           * only way to say that without a second vector. */
          if (vb.st.territory && vb.st.territory[lead] !== undefined) {
            var tw = vb.st.territory[lead];
            stAmp = vb.st.signed
              ? Math.abs(vb.st.mv) * tw
              : projectLead(vb.st.mv, vb.st.angle || 60, lead) * tw;
          } else {
            stAmp = projectLead(vb.st.mv, vb.st.angle || 60, lead) * fr;
          }
        }
        v += stAmp;
      }
    }

    /* --- T wave. Normally concordant with the QRS (same direction), which is why
       an inverted T reads as abnormal. */
    if (vb.t) {
      var tEnd = qrsHalf + vb.qt - vb.qrs;
      var tRise = vb.tDur * 0.42;
      var tFall = vb.tDur * 0.58;
      var tPeak = tEnd - tFall;
      var tAmp;
      if (isChest) {
        /* In Brugada type 1 the T is inverted in V1-V3 only, because the coved ST
         * elevation is confined to the right precordial leads. Without this the
         * T stayed upright and the strip looked like an anterior STEMI. */
        var tprof = prof ? prof.t : 1;
        if (vb.rightOnly && !(lead === "V1" || lead === "V2" || lead === "V3")) tprof = 0;
        /* Wellens: the T inversion is confined to V2-V3 (and often V1). It is NOT a
         * diffuse precordial finding -- a T vector projected onto the chest leads
         * inverts across all of V1-V6, which is what "through all V leads" looked
         * like. tLeadOverride paints only the leads in vb.tLeads and flattens the
         * rest; vb.tLeads naming V1-V3 keeps V4-V6 with a normal upright T. */
        tAmp = vb.t * tprof * 0.9;
        if (vb.tLeads) {
          /* vb.tLeadAmp is -0.62, a legitimate value; `||` would treat 0 and any
           * falsy-but-valid number as absent, so test for undefined explicitly.
           *
           * Leads outside the list keep a NORMAL upright T rather than nothing.
           * Zeroing them made V4-V6 dead flat, which is not a real ECG: in
           * Wellens the remaining precordials show the patient's normal T. */
          if (vb.tLeads.indexOf(lead) !== -1) {
            tAmp = (vb.tLeadAmp === undefined ? vb.t : vb.tLeadAmp);
          } else if (vb.tExtend) {
            /* LITFL: the inversion "may extend to V1-6". In that variant the outer
             * precordials are inverted too, just shallower -- LITFL's own Example 3
             * shows "deep, symmetrical inversions throughout V1-6, I, aVL". */
            tAmp = vb.tExtend * (prof ? prof.t : 1) * 0.9;
          } else {
            tAmp = (vb.tElse === undefined ? 0.28 : vb.tElse) * (prof ? prof.t : 1) * 0.9;
          }
        }
      } else {
        tAmp = projectLead(vb.t, vb.tAngle, lead);
        /* A T inversion confined to V2-V3 says nothing about the limb leads.
         * Wellens is an anterior T-wave pattern: V4-V6 and I/II/III/aVF keep a
         * normal T. Without this the -0.55 mV vector inverted II to -5.3 mm and
         * aVF to -3.4 mm, which is a different pattern entirely. */
        if (vb.tLeads) {
          /* Wellens is an anterior T pattern, so the limb leads take no part --
           * zero, not a projection. A projected vector put -5.3 mm in II and a
           * rescaled copy put an upright T in aVR, which is never correct.
           * EXCEPT the anterolateral variant, where LITFL lists I and aVL among
           * the affected leads alongside V1-6. */
          tAmp = 0;
          if (vb.tExtendLimb && vb.tExtendLimb.indexOf(lead) !== -1) {
            var dl = projectLead(vb.t, vb.tAngle, lead);
            tAmp = dl === 0 ? 0 : (dl > 0 ? 1 : -1) * Math.abs(vb.tExtendLimbAmp || vb.tExtend || 0.3);
          }
        }
      }
      v += bump(dt - tPeak, tAmp, tRise, tFall);
    }

    /* --- Crochetage: a notch chipped out of the apex of the inferior R waves.
     *
     * LITFL: "Notch near the apex of the R wave of inferior leads (II, III, aVF)".
     * Applied as a MULTIPLIER on the finished trace, inside the QRS only, so the
     * dip depth is exact and independent of every other term. Adding it as extra
     * bumps on top of a full R made the lobes sum to roughly twice the R height
     * and left the dip wherever the Gaussian arithmetic fell -- which landed at
     * 47% of the peak and read as an rsR', a different finding. A crochetage is
     * one tall R with a shallow chip in it (1-1.5 mm on a 10-12 mm R, so ~10-15%);
     * an rsR' is two waves with a valley down near the baseline.
     *
     * The window is a cosine over +/-sep around the R apex, scaled so the traced
     * R dips by exactly `depth` of its own height and the two summits stay at the
     * full R height. */
    if (vb.crochetage && vb.crochetage[lead] && !isChest) {
      var cw2 = vb.crochetage;
      /* PER-LEAD ONSET (`at`), and this is what the sign actually looks like.
       * Applying one symmetric M to all three inferior leads was wrong: on the
       * BMJ example LITFL reproduces, lead II has a notch partway down the
       * DESCENDING limb (the trace rises to a single sharp apex, then steps on
       * the way down), while lead aVF is split AT the apex. Lead III sits between
       * them -- near the apex, running onto the downstroke. `at` shifts the bite
       * off centre in ms: 0 = apex, positive = downstroke, negative = upstroke. */
      var cdep = cw2.depth === undefined ? 0.13 : cw2.depth;
      var csep = cw2.sep === undefined ? 9 : cw2.sep;
      var at = (cw2.atLead && cw2.atLead[lead] !== undefined) ? cw2.atLead[lead] : (cw2.at || 0);
      /* Asymmetric window: a bite sitting at `at` still has to reach zero at both
       * edges, so the half-widths either side of the notch differ. */
      var lo = at - csep, hi = at + csep;
      if (dt > lo && dt < hi) {
        /* Cosine over the local window: 1 at the notch centre, 0 at the edges. */
        var halfL = at - lo, halfR = hi - at;
        var ph = dt < at
          ? 0.5 * (1 + Math.cos(Math.PI * (at - dt) / halfL))
          : 0.5 * (1 + Math.cos(Math.PI * (dt - at) / halfR));
        var bite = ph * ph;
        v = v * (1 - cdep * bite);
      }
    }

    return v;
  }

  /* ---------------------------------------------------------------- beat build */
  /*
   * A 12-lead strip needs several beats of the SAME lead displayed side by side in
   * each cell, and the whole page animates by scrolling. So we build a repeating
   * sequence the same way the single-lead engine does.
   */
  function buildBeats(spec) {
    var beats = [];
    var rr = spec.rr || 60000 / (spec.rate || 72);
    /* The draw loop samples backwards from the animation clock, which grows without
     * bound, so the sequence has to cover a window far wider than one screenshot.
     * 120 beats at a typical RR is over 90 seconds -- well beyond any session a
     * learner will leave open -- and the clock is wrapped into this range below. */
    var n = spec.count || 120;
    var t0 = -n / 2;
    for (var i = 0; i < n; i++) {
      /* Build through vectorBeat() rather than spreading the raw spec.
       *
       * The spec writes `tAmp` (a spec-level field) while voltageForLead reads
       * `vb.t` (the vector-level amplitude). A raw spread therefore leaves vb.t
       * undefined, every T wave computes as NaN, and because NaN propagates the
       * whole lead draws as a flat line. Normalising here keeps one vocabulary. */
      var vb = vectorBeat(spec.beat);
      /* NOTE: vectorBeat() uses `.t` for the T-wave AMPLITUDE and `.tAngle` for
       * its axis. The beat TIME must therefore live in its own field. Storing the
       * timestamp in `.t` silently overwrote the T amplitude with a number in the
       * tens of thousands, which is where the absurd -55 mV deflections came from. */
      vb.time = t0 + i * rr;
      vb.extras = spec.extras || null;
      if (spec.mutate) spec.mutate(vb, i);
      beats.push(vb);
    }
    return beats;
  }

  /* ------------------------------------------------------------ the renderer */
  function TwelveLead(canvas, spec, opts) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.spec = spec || {};
    this.opts = opts || {};
    this.leads = this.opts.leads || PRINT_ORDER;
    this.beats = buildBeats(this.spec);
    this.rr = this.spec.rr || 60000 / (this.spec.rate || 72);
    /* Start the clock INSIDE the beat window, not at zero. Beat times run from
     * -60 ms upwards, so a clock of 0 maps to the very first beat edge and most of
     * the cell draws an empty baseline. Starting a little way in means the first
     * paint already shows several complete complexes. */
    /* Start well inside the sequence: the draw window extends backwards from the
     * clock, so a small start value leaves the left of the first cell before the
     * first beat (an empty baseline). */
    this.clockMs = this.opts.clockStart === undefined ? 40000 : this.opts.clockStart;
    this.playing = !this.opts.paused;
    this._resize();
    this._bind();
    if (this.playing) this._start();
    else this.draw();
  }

  TwelveLead.prototype._resize = function () {
    var cv = this.canvas;
    var rect = cv.getBoundingClientRect();
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    this.cssW = Math.max(320, rect.width || cv.clientWidth || 900);
    this.cssH = Math.max(260, rect.height || cv.clientHeight || 520);
    cv.width = Math.round(this.cssW * dpr);
    cv.height = Math.round(this.cssH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    /* Paper calibration. A 12-lead page is denser than a rhythm strip, so the
       paper speed is the same (25 mm/s) but the scale is chosen so the standard
       3x4 layout fits the canvas width. */
    var margin = this.opts.margin === undefined ? 26 : this.opts.margin;
    /* Derive the grid from how many leads are being shown, not from a hardcoded
     * 4x3. Hardcoding overrode the zoom control: setting cols = 1 for a single-lead
     * view was immediately undone the next time resize ran, so the zoomed lead
     * stayed a quarter-width cell. */
    if (this.leads.length === 1) {
      this.cols = 1;
      this.rows = 1;
    } else if (this.leads.length <= 4) {
      this.cols = this.leads.length;
      this.rows = 1;
    } else {
      this.cols = 4;
      this.rows = Math.ceil(this.leads.length / 4);
    }
    this.cellW = (this.cssW - margin * 2 - 10) / this.cols;
    this.cellH = (this.cssH - margin * 2 - 10) / this.rows;
    this.margin = margin;
    /* Paper scale.
     *
     * Two constraints fight each other: the grid must be coarse enough to see
     * (1 mm >= ~2.6 px, or it aliases into moire) and each column must show
     * enough time to look like an ECG (>= 2.5 s, i.e. several beats). Showing
     * only 1.5 s per column renders as a flat baseline with one lonely spike,
     * which reads as asystole rather than as a rhythm.
     *
     * Solve for the scale that satisfies the time requirement, then floor it at
     * the legibility minimum. */
    var minSecondsPerCell = 2.6;
    /* A single-lead study view can request a longer window. The case drill uses
       six seconds so rate counting is not limited to one 12-lead column. */
    var secondsPerCell = this.opts.secondsPerCell || minSecondsPerCell;
    var byTime = (this.cellW / secondsPerCell) / 25;         // px per mm
    var byLegibility = 2.6;
    this.pxPerMm = Math.max(byLegibility, byTime);
    this.secPerCell = this.cellW / (this.pxPerMm * 25);
  };

  TwelveLead.prototype._bind = function () {
    var self = this;
    this._onResize = function () { self._resize(); self.draw(); };
    global.addEventListener("resize", this._onResize);
  };

  TwelveLead.prototype._start = function () {
    var self = this;
    var last = null;
    var step = function (now) {
      if (!self.playing) return;
      if (last === null) last = now;
      var dt = Math.min(64, now - last);
      last = now;
      self.clockMs += dt;
      self.draw();
      self._raf = global.requestAnimationFrame(step);
    };
    this._raf = global.requestAnimationFrame(step);
  };

  TwelveLead.prototype.pause = function () {
    this.playing = false;
    if (this._raf) global.cancelAnimationFrame(this._raf);
    this.draw();
  };

  TwelveLead.prototype.play = function () {
    if (this.playing) return;
    this.playing = true;
    this._start();
  };

  TwelveLead.prototype.destroy = function () {
    this.playing = false;
    if (this._raf) global.cancelAnimationFrame(this._raf);
    global.removeEventListener("resize", this._onResize);
  };

  /* Wrap the animation clock into the beat sequence's time range.
   *
   * Without this the clock grows forever while the beats only exist in a fixed
   * window, so after a few seconds the trace would scroll past the last beat and
   * all twelve leads would draw a flat line. Wrapping keeps the same visual motion
   * (the paper scrolls left) while guaranteeing there is always signal to draw. */
  /*
   * Map the animation clock to a time inside the beat sequence.
   *
   * The draw loop samples the window [tNow - cellSeconds, tNow], so tNow must sit
   * AT LEAST one cell-width inside the sequence or the left part of the window
   * falls before the first beat and draws an empty baseline. Wrapping into
   * [first + span*0.1, first + span*0.9] keeps the whole sample window covered.
   */
  TwelveLead.prototype._wrapClock = function () {
    var beats = this.beats;
    if (!beats.length) return 0;
    var first = beats[0].time;
    var last = beats[beats.length - 1].time;
    var span = last - first;
    if (span <= 0) return 0;
    var phase = (this.clockMs % span + span) % span;
    return first + phase;
  };

  /*
   * Voltage at absolute time tAbs in one lead.
   *
   * Beats are ordered OLDEST FIRST. For a sample taken in the middle of the
   * sequence, a very old beat has a large POSITIVE d (= tAbs - beatTime) and a
   * very new beat has a large NEGATIVE d. An earlier version did:
   *
   *     if (d < -420) continue;
   *     if (d > 420) break;
   *
   * which is backwards: it `break`s on the first (oldest) beat because its d is
   * huge and positive, so the loop exits before it ever reaches the beat that
   * actually covers tAbs. Every lead then drew a flat line at 0 mV.
   *
   * With oldest-first ordering the correct test is:
   *   d < -420  -> beat is too far in the FUTURE, and so is every later beat: break
   *   d >  420  -> beat is too far in the PAST: continue
   */
  TwelveLead.prototype._voltage = function (lead, tAbs, leadIdx) {
    var beats = this.beats;
    var v = 0;
    for (var i = 0; i < beats.length; i++) {
      var b = beats[i];
      var d = tAbs - b.time;
      if (d < -420) break;          // this beat and all later ones are in the future
      if (d > 420) continue;        // this beat is too old to contribute
      v += voltageForLead(b, lead, d, b.extras);
    }
    return v;
  };

  /* ------------------------------------------------------------ grid drawing */
  TwelveLead.prototype._grid = function (ctx, x0, y0, w, h) {
    var small = this.pxPerMm;
    var big = small * 5;
    ctx.lineWidth = 1;

    ctx.strokeStyle = "rgba(64,156,255,0.20)";
    ctx.beginPath();
    for (var x = 0; x <= w; x += small) {
      var px = Math.round(x0 + x) + 0.5;
      ctx.moveTo(px, y0); ctx.lineTo(px, y0 + h);
    }
    for (var y = 0; y <= h; y += small) {
      var py = Math.round(y0 + y) + 0.5;
      ctx.moveTo(x0, py); ctx.lineTo(x0 + w, py);
    }
    ctx.stroke();

    ctx.strokeStyle = "rgba(64,156,255,0.42)";
    ctx.beginPath();
    for (var bx = 0; bx <= w; bx += big) {
      var bpx = Math.round(x0 + bx) + 0.5;
      ctx.moveTo(bpx, y0); ctx.lineTo(bpx, y0 + h);
    }
    for (var by = 0; by <= h; by += big) {
      var bpy = Math.round(y0 + by) + 0.5;
      ctx.moveTo(x0, bpy); ctx.lineTo(x0 + w, bpy);
    }
    ctx.stroke();
  };

  /* ------------------------------------------------------------- main draw */
  TwelveLead.prototype.draw = function () {
    var ctx = this.ctx;
    var W = this.cssW, H = this.cssH;
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, W, H);

    var margin = this.margin;
    var cellW = this.cellW, cellH = this.cellH;
    var gap = 5;
    // Time base comes from _wrapClock() per pixel; no separate scroll offset needed.")
    var self = this;

    for (var idx = 0; idx < this.leads.length; idx++) {
      var lead = this.leads[idx];
      var col = idx % this.cols;
      var row = Math.floor(idx / this.cols);
      var x0 = margin + col * (cellW + 10);
      var y0 = margin + row * (cellH + 10);
      var w = cellW, h = cellH - gap;

      ctx.save();
      ctx.beginPath();
      ctx.rect(x0, y0, w, h);
      ctx.clip();

      this._grid(ctx, x0, y0, w, h);

      // Baselines every 10 mm vertically, as on real ECG paper.
      var pxPerSec = this.pxPerMm * 25;
      var midY = y0 + h * 0.58;

      // Trace.
      ctx.lineWidth = 1.7;
      ctx.strokeStyle = "#2fa8ff";
      ctx.shadowColor = "rgba(47,168,255,0.45)";
      ctx.shadowBlur = 5;
      ctx.beginPath();

      /* Sample finer than one pixel. At 0.6 px on a 723 px canvas the step is
       * 9.2 ms of paper (pxPerMm 2.6 -> 65 px/s), which is COARSER than the QRS
       * upstroke. Lead II read 4.24 -> 0.19 -> 2.27 across one R, i.e. a second
       * summit that does not exist in the model -- an rsR' drawn purely by
       * undersampling. The single-lead renderer gets away with 0.6 because its
       * pxPerMm is far larger; here the step has to be sub-pixel. */
      var step = 0.25;
      var started = false;
      var tNow = this._wrapClock();
      /* ADAPTIVE refinement around the QRS.
       *
       * At 0.25 px on a 723 px grid the step is still 3.85 ms of paper, because
       * pxPerMm is only 2.6. A crochetage is ~10-25 ms wide, so it occupied well
       * under one pixel and the sampler stepped straight over it: lead II read
       * 9.5 -> 8.17 -> 4.29 -> 1.76 -> 0.75, a smooth monotonic fall with no dip,
       * while the audit -- which measures voltageForLead, not the canvas -- passed.
       * No amount of spec tuning fixed it because the R falls faster than any
       * multiplicative notch can cut.
       *
       * So refine the sample where the QRS is: when the local slope is steep,
       * subdivide the interval instead of stepping over it. The feature is still
       * drawn smaller than a pixel, but the canvas antialiases a resolved
       * excursion into a visible step rather than skipping it entirely. */
      var QRS_REFINE = 0.04;   // px, ~0.6 ms -- six samples across a 4 ms feature
      for (var xp = 0; xp <= w; xp += step) {
        // Time at this pixel: right edge is "now", left edge is older.
        var tAt = tNow - (w - xp) / pxPerSec * 1000;
        var mv = this._voltage(lead, tAt, idx);
        /* Look ahead for a steep move and fill in the gap if there is one. */
        var tNext = tNow - (w - (xp + step)) / pxPerSec * 1000;
        var mvNext = this._voltage(lead, tNext, idx);
        var dv = Math.abs(mvNext - mv);
        var pts = [[tAt, mv]];
        if (dv > 0.06) {
          /* Steep: subdivide so a notch inside this interval is not lost. */
          var n = Math.ceil(step / QRS_REFINE);
          for (var k = 1; k < n; k++) {
            var tK = tAt + (tNext - tAt) * (k / n);
            pts.push([tK, this._voltage(lead, tK, idx)]);
          }
        }
        for (var q = 0; q < pts.length; q++) {
          var xq = xp + (pts.length > 1 ? (q / (pts.length - 1)) * step : 0);
          var yq = midY - pts[q][1] * this.pxPerMm * 10;
          if (yq < y0 - 2) yq = y0 - 2;
          if (yq > y0 + h + 2) yq = y0 + h + 2;
          if (!started) { ctx.moveTo(x0 + xq, yq); started = true; }
          else ctx.lineTo(x0 + xq, yq);
        }
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Lead label.
      var fs = Math.max(11, Math.round(this.pxPerMm * 3.4));
      ctx.fillStyle = "#7fc4ff";
      ctx.font = "700 " + fs + "px ui-monospace, 'SF Mono', Menlo, Consolas, monospace";
      ctx.textBaseline = "top";
      ctx.fillText(lead, x0 + 5, y0 + 4);

      ctx.restore();
    }

    /* Rhythm strip across the bottom is not part of the 3x4 grid, so we do not
       draw one here. Pages that need it use the single-lead renderer below the
       grid, which keeps each tool doing one job. */
  };

  global.Ecg12 = {
    Lead: TwelveLead,
    vectorBeat: vectorBeat,
    voltageForLead: voltageForLead,
    project: project,
    projectLead: projectLead,
    AUG_SCALE: AUG_SCALE,
    ALL_LEADS: ALL_LEADS,
    PRINT_ORDER: PRINT_ORDER,
    LIMB: LIMB,
    CHEST: CHEST,
    FRONTAL_ANGLE: FRONTAL_ANGLE,
    PRECORDIAL: PRECORDIAL,
  };
})(window);
