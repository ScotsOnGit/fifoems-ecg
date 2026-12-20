/* Guided feature review. Answers describe observations from the case ECG model. */
(function (global) {
  "use strict";

  var features = {
    rhythm: {
      title: "Rhythm",
      question: "How do the P waves and QRS complexes relate?",
      options: {
        sinus: "A consistent P wave precedes each QRS",
        af: "The QRS intervals are irregularly irregular, with no consistent P waves",
        wenckebach: "P waves continue while some QRS complexes are dropped in groups",
        mobitz: "Some P waves are not followed by a QRS, with a similar PR on conducted beats",
        complete: "P waves and QRS complexes occur independently"
      },
      notes: {
        sinus: "Look for a consistent P wave before each QRS and a regular ventricular rhythm.",
        af: "The ventricular intervals vary without a repeating pattern and there are no consistent discrete P waves.",
        wenckebach: "The atrial rhythm continues through the dropped ventricular beat. Examine the PR intervals within each group.",
        mobitz: "Some atrial impulses do not conduct. Compare the PR intervals on the beats that do conduct.",
        complete: "The atria and ventricles run independently. A P wave may fall near a QRS by chance."
      }
    },
    axis: {
      title: "Axis",
      question: "What is the approximate frontal QRS axis?",
      options: {
        normal: "Within the normal adult range",
        left: "Left axis deviation",
        right: "Right axis deviation",
        extreme: "Extreme axis deviation"
      },
      notes: { normal: "The main QRS deflections in I and aVF are positive in this model. Use the limb leads to refine the direction." }
    },
    pr: {
      title: "PR interval",
      question: "What do you notice about the PR interval?",
      options: {
        normal: "Consistent and within the usual adult range",
        long: "Consistently prolonged",
        short: "Short",
        progressive: "Lengthens before a dropped QRS",
        fixed: "Stays similar on conducted beats despite dropped QRS complexes",
        absent: "No consistent PR can be measured",
        independent: "The P waves have no fixed relationship to the QRS complexes"
      },
      notes: {
        normal: "Measure from the start of P to the start of QRS on a conducted beat.",
        long: "The interval from P onset to QRS onset is prolonged in this model.",
        short: "The QRS begins shortly after the P wave. Inspect the start of the QRS for slurring.",
        progressive: "The PR grows longer through the group before a P wave fails to conduct.",
        fixed: "The conducted PR intervals remain similar before and after the dropped beat.",
        absent: "Without consistent discrete P waves, a reliable PR interval cannot be measured.",
        independent: "The changing relationship between P and QRS prevents measurement of a single PR interval."
      }
    },
    qrs: {
      title: "QRS duration and shape",
      question: "Which description best fits the QRS complexes?",
      options: {
        narrow: "Narrow complexes",
        mild: "Slightly prolonged complexes, below 120 ms",
        wide: "Wide complexes",
        rbbb: "Wide complexes with a terminal R′ in V1 and a broad S in I or V6",
        delta: "A widened complex with a slurred initial upstroke",
        lbbb: "Broad complexes with a dominant S in V1 and broad R waves laterally"
      },
      notes: {
        narrow: "The QRS duration is under 120 ms in this model. Check the onset and end across the available leads.",
        mild: "The QRS is slightly prolonged in this model. Compare the duration with the usual adult range and inspect the T waves.",
        wide: "The ventricular escape complexes in this strip are broad.",
        rbbb: "The delayed terminal activation produces the R′ in V1 and a broad terminal S in the lateral leads.",
        delta: "The short PR and slurred initial QRS reflect early ventricular activation through an accessory pathway.",
        lbbb: "The broad QRS morphology is the key. Review the lateral leads and compare for a dominant S in V1."
      }
    },
    st: {
      title: "ST segments",
      question: "Where are the main ST changes?",
      options: {
        baseline: "No clear regional ST elevation or depression",
        inferior: "Elevation in II, III and aVF, with reciprocal depression in aVL",
        anterior: "Elevation most evident in the anterior chest leads",
        diffuse: "Widespread elevation with PR-segment changes",
        posterior: "Depression in V1 to V3 that may be reciprocal to posterior injury",
        lateral: "Elevation in I, aVL, V5 and V6 with reciprocal inferior depression",
        brugada: "Coved elevation confined to the right precordial leads",
        hypokalaemia: "ST depression with flattened T waves and visible U waves",
        deWinter: "Upsloping precordial ST depression with tall symmetrical T waves",
        rvInfarct: "Inferior elevation with additional right-sided involvement",
        scooped: "Scooped, downsloping ST depression"
      },
      notes: {
        baseline: "Look at the ST segment relative to the baseline in each lead. No focal injury pattern is modelled here.",
        inferior: "The inferior leads face the inferior wall. Depression in aVL supports the regional pattern.",
        anterior: "The elevation is greatest in the anterior precordial leads. Review its distribution across the chest leads.",
        diffuse: "The changes extend across several territories. Look for PR depression and reciprocal changes in aVR.",
        posterior: "Horizontal depression in V1 to V3 with prominent R waves can reflect posterior injury. Posterior leads can help confirm it.",
        lateral: "The lateral leads face the lateral wall. Check the reciprocal inferior leads as well.",
        brugada: "This model has a right-precordial pattern. Consider it with the presentation and compare it with RBBB.",
        hypokalaemia: "Review the ST segment, T wave and the deflection after the T wave together.",
        deWinter: "This is a specific pattern of precordial ST depression and tall T waves without the usual precordial elevation pattern.",
        rvInfarct: "Compare the inferior leads and V1. The model suggests additional right-ventricular involvement.",
        scooped: "A scooped ST segment is a drug effect pattern. It does not by itself establish toxicity."
      }
    },
    t: {
      title: "T waves",
      question: "Which T-wave finding stands out?",
      options: {
        upright: "Mostly upright in the usual left-facing leads",
        anterior: "Deep inversion in the anterior chest leads",
        peaked: "Tall, narrow, peaked T waves",
        right: "Inverted T waves in the right chest leads with a terminal R′",
        secondary: "Repolarisation changes accompanying the slurred QRS",
        coved: "Inverted T waves after a coved ST pattern in the right precordial leads",
        tallSymmetric: "Tall, symmetrical T waves across the precordial leads",
        flatU: "Flattened T waves with a visible U wave after them"
      },
      notes: {
        upright: "Assess T-wave direction and shape in each lead alongside the QRS and ST segment.",
        anterior: "Deep, symmetric anterior T-wave inversion is the key feature in this model. The history of recent pain matters.",
        peaked: "Tall, narrow-based T waves are a clue to raised potassium. ECG findings alone cannot establish the potassium level.",
        right: "Right precordial T-wave inversion can accompany delayed right ventricular activation.",
        secondary: "Early ventricular activation can alter repolarisation. Interpret the T waves alongside the short PR and delta wave.",
        coved: "Read the T waves with the ST shape and QRS width in the right precordial leads.",
        tallSymmetric: "Assess the symmetry and distribution of the T waves alongside the ST segments.",
        flatU: "The U wave follows the T wave. T–U fusion can make the end of repolarisation difficult to identify."
      }
    },
    qt: {
      title: "QT interval",
      question: "How does the QT interval compare with the preceding R–R interval?",
      options: {
        under: "The QT is shorter than half of the preceding R–R interval",
        over: "The QT reaches or exceeds half of the preceding R–R interval",
        caution: "The rate or QRS width makes QT interpretation less straightforward"
      },
      notes: {
        under: "The QT should be interpreted in relation to heart rate. Corrected QT uses a formula such as Bazett or Fridericia. The half-RR check is only a rule of thumb.",
        over: "The QT reaches or exceeds half the preceding R–R interval in this model. Measure several beats and consider a rate-corrected QT. Bazett can overcorrect above 100 bpm and undercorrect below 60 bpm.",
        caution: "QT interpretation depends on heart rate and QRS duration. Measure carefully and consider whether a rate correction is appropriate."
      }
    },
    progression: {
      title: "R-wave progression",
      question: "What is the R-wave pattern across the chest leads?",
      options: {
        normal: "R waves grow across the chest leads, with transition around V3–V4",
        posterior: "Prominent R waves in V1–V3 provide a reciprocal view of posterior injury",
        poor: "R-wave progression is reduced or delayed"
      },
      notes: {
        normal: "The R wave normally grows from the right chest leads towards the left, with transition around V3–V4.",
        posterior: "A tall, broad R wave in V1–V3 can mirror a posterior Q wave. Read it with the ST depression and T-wave direction.",
        poor: "Reduced R-wave progression is nonspecific. Consider lead placement and the clinical context before assigning a cause."
      }
    }
  };

  var cases = {
    "normal-rate": { rhythm: "sinus", axis: "normal", pr: "normal", qrs: "narrow", st: "baseline", t: "upright", qt: "under", progression: "normal" },
    "inferior-stemi": { rhythm: "sinus", axis: "normal", pr: "normal", qrs: "narrow", st: "inferior", t: "upright", qt: "over" },
    "anterior-stemi": { rhythm: "sinus", axis: "normal", pr: "normal", qrs: "narrow", st: "anterior", t: "upright", qt: "over" },
    wellens: { rhythm: "sinus", axis: "normal", pr: "normal", qrs: "narrow", st: "baseline", t: "anterior", qt: "over" },
    rbbb: { rhythm: "sinus", axis: "normal", pr: "normal", qrs: "rbbb", st: "baseline", t: "right" },
    wpw: { rhythm: "sinus", axis: "normal", pr: "short", qrs: "delta", st: "baseline", t: "secondary" },
    hyperkalaemia: { rhythm: "sinus", axis: "normal", pr: "long", qrs: "mild", st: "baseline", t: "peaked", qt: "under" },
    pericarditis: { rhythm: "sinus", axis: "normal", pr: "normal", qrs: "narrow", st: "diffuse", t: "upright", qt: "over" },
    "posterior-mi": { rhythm: "sinus", axis: "normal", pr: "normal", qrs: "narrow", st: "posterior", t: "upright", qt: "over", progression: "posterior" },
    "atrial-fibrillation": { rhythm: "af", pr: "absent", qrs: "narrow" },
    wenckebach: { rhythm: "wenckebach", pr: "progressive", qrs: "narrow" },
    "mobitz-ii": { rhythm: "mobitz", pr: "fixed", qrs: "narrow" },
    "complete-heart-block": { rhythm: "complete", pr: "independent", qrs: "wide" },
    "lateral-stemi": { rhythm: "sinus", axis: "normal", pr: "normal", qrs: "narrow", st: "lateral", t: "upright" },
    lbbb: { rhythm: "sinus", axis: "left", pr: "normal", qrs: "lbbb", st: "baseline", t: "secondary", qt: "caution" },
    brugada: { rhythm: "sinus", qrs: "narrow", st: "brugada", t: "coved" },
    hypokalaemia: { rhythm: "sinus", axis: "normal", pr: "normal", qrs: "narrow", st: "hypokalaemia", t: "flatU", qt: "caution" },
    "tca-overdose": { rhythm: "sinus", qrs: "wide", st: "baseline", t: "upright", qt: "over" },
    "de-winter": { rhythm: "sinus", qrs: "narrow", st: "deWinter", t: "tallSymmetric" },
    "rv-infarct": { rhythm: "sinus", qrs: "narrow", st: "rvInfarct", t: "upright" },
    "digoxin-effect": { rhythm: "sinus", qrs: "narrow", st: "scooped", t: "upright", qt: "under" }
  };

  /* Alternative key-term groups align with the findings revealed for each case.
     These only suggest likely matches. Learners can edit the checklist when they
     expressed a correct finding in different words. */
  var summaryTerms = {
    "normal-rate": [
      [["70", "bpm"], ["72", "bpm"], ["rate", "70"], ["rate", "72"]], [["p", "wave", "qrs", "pr"]],
      [["narrow", "qrs"]], [["normal", "sinus", "rhythm"], ["nsr"]]
    ],
    "inferior-stemi": [
      [["st", "elevation", "ii", "iii", "avf"], ["ste", "ii", "iii", "avf"]],
      [["reciprocal", "depression", "avl"], ["depression", "avl"]],
      [["inferior", "territory"]], [["inferior", "stemi"], ["inferior", "mi"], ["inferior", "infarction"]]
    ],
    "anterior-stemi": [
      [["st", "elevation", "v3", "v4"], ["ste", "v3", "v4"], ["elevation", "v3", "v4"]], [["anterior", "territory"]],
      [["anterior", "stemi"], ["anterior", "mi"], ["anterior", "infarction"]]
    ],
    wellens: [
      [["t", "waves", "anterior"], ["inverted", "v2", "v3"]], [["pain", "free"], ["chest", "pain", "resolved"]],
      [["wellens"]]
    ],
    rbbb: [
      [["wide", "qrs"]], [["terminal", "v1"], ["rprime", "v1"]],
      [["broad", "s", "i", "v6"]], [["right", "bundle", "branch", "block"], ["rbbb"]]
    ],
    wpw: [
      [["short", "pr"]], [["delta", "wave"]], [["widened", "qrs"], ["wide", "qrs"]],
      [["wolff", "parkinson", "white"], ["wpw"], ["pre", "excitation"]]
    ],
    hyperkalaemia: [
      [["peaked", "t", "waves"]], [["prolonged", "pr", "widen", "qrs"], ["prolonged", "pr", "widening", "qrs"]],
      [["hyperkalaemia"], ["hyperkalemia"], ["potassium"]]
    ],
    pericarditis: [
      [["widespread", "st", "elevation"]], [["pr", "segment"]], [["pericarditis"]]
    ],
    "posterior-mi": [
      [["st", "depression", "v1", "v3"]], [["tall", "broad", "r", "waves"]],
      [["posterior", "infarction"], ["posterior", "mi"], ["posterior", "stemi"]]
    ],
    "atrial-fibrillation": [
      [["irregularly", "irregular"]], [["no", "consistent", "p", "waves"], ["absent", "p", "waves"]],
      [["atrial", "fibrillation"], ["af"]]
    ],
    wenckebach: [
      [["pr", "lengthens"]], [["p", "wave", "dropped"]], [["pr", "resets"]],
      [["mobitz", "i"], ["wenckebach"]]
    ],
    "mobitz-ii": [
      [["constant", "pr"]], [["p", "waves", "qrs", "dropped"]],
      [["no", "progressive", "lengthening"]], [["mobitz", "ii"]]
    ],
    "complete-heart-block": [
      [["p", "waves", "qrs", "independently"], ["p", "waves", "qrs", "independent"]], [["no", "fixed", "pr"]],
      [["ventricular", "slower", "atrial"]], [["third", "degree"], ["complete", "heart", "block"], ["complete", "av", "block"]]
    ],
    "lateral-stemi": [
      [["st", "elevation", "i", "avl", "v5", "v6"]], [["reciprocal", "depression", "iii", "avf"]], [["lateral", "territory"]]
    ],
    lbbb: [
      [["wide", "qrs"]], [["dominant", "s", "v1"]], [["broad", "r", "lateral"]], [["left", "bundle", "branch", "block"], ["lbbb"]]
    ],
    brugada: [
      [["coved", "st", "elevation", "v1", "v3"]], [["inverted", "t", "waves"]], [["narrow", "qrs"]], [["brugada", "pattern"], ["brugada"]]
    ],
    hypokalaemia: [
      [["flattened", "t", "waves"]], [["u", "waves", "v2", "v3"]], [["qt", "t", "u", "fusion"]], [["hypokalaemia"], ["hypokalemia"]]
    ],
    "tca-overdose": [
      [["wide", "qrs"]], [["terminal", "r", "avr"], ["r", "wave", "avr"]], [["sinus", "tachycardia"]], [["sodium", "channel", "blockade"], ["tricyclic", "toxicity"]]
    ],
    "de-winter": [
      [["upsloping", "st", "depression", "precordial"]], [["tall", "symmetrical", "t", "waves"]], [["no", "precordial", "st", "elevation"]], [["de", "winter"], ["anterior", "occlusion"]]
    ],
    "rv-infarct": [
      [["inferior", "st", "elevation"]], [["iii", "greater", "ii"]], [["v1", "greater", "v2"]], [["right", "ventricular", "involvement"]]
    ],
    "digoxin-effect": [
      [["scooped", "st", "depression"]], [["short", "qt"]], [["digoxin", "effect"]]
    ]
  };

  var comparisons = {
    "inferior-stemi": {
      with: "pericarditis",
      prompt: "Compare the lead distribution, reciprocal changes and PR segments.",
      notes: [
        "The inferior pattern has ST elevation in II, III and aVF, with reciprocal ST depression in aVL.",
        "The pericarditis pattern has widespread ST elevation and PR-segment changes.",
        "Use the history and the full ECG. This comparison is a learning aid, not a stand-alone rule-out."
      ]
    },
    pericarditis: {
      with: "inferior-stemi",
      prompt: "Compare the lead distribution, reciprocal changes and PR segments.",
      notes: [
        "The inferior pattern has ST elevation in II, III and aVF, with reciprocal ST depression in aVL.",
        "The pericarditis pattern has widespread ST elevation and PR-segment changes.",
        "Use the history and the full ECG. This comparison is a learning aid, not a stand-alone rule-out."
      ]
    },
    "anterior-stemi": {
      with: "wellens",
      prompt: "Compare ST segments and T waves, then consider whether the person has ongoing pain or is pain-free.",
      notes: [
        "The anterior STEMI model has ST elevation maximal in V3 and V4 in a person with acute chest pain.",
        "The Wellens model has deep anterior T-wave inversion in a person who is pain-free after chest discomfort.",
        "The history is essential to interpreting these different anterior patterns."
      ]
    },
    wellens: {
      with: "anterior-stemi",
      prompt: "Compare ST segments and T waves, then consider whether the person has ongoing pain or is pain-free.",
      notes: [
        "The anterior STEMI model has ST elevation maximal in V3 and V4 in a person with acute chest pain.",
        "The Wellens model has deep anterior T-wave inversion in a person who is pain-free after chest discomfort.",
        "The history is essential to interpreting these different anterior patterns."
      ]
    },
    "posterior-mi": {
      with: "anterior-stemi",
      prompt: "Compare the direction of ST change and the R waves in V1 to V4.",
      notes: [
        "The posterior MI model shows reciprocal ST depression and prominent R waves in V1 to V3.",
        "The anterior STEMI model shows ST elevation maximal in V3 and V4.",
        "The two patterns face different territories. Interpret the tracing with the history and the other leads."
      ]
    },
    "lateral-stemi": {
      with: "pericarditis",
      prompt: "Compare the territorial distribution, reciprocal changes and PR segments.",
      notes: [
        "The lateral infarction model has changes in I, aVL, V5 and V6 with reciprocal inferior depression.",
        "The pericarditis model has widespread ST elevation and PR-segment changes.",
        "Use the full ECG and clinical context when comparing these patterns."
      ]
    },
    lbbb: {
      with: "rbbb",
      prompt: "Compare QRS width and the shape of the QRS in V1 and the lateral leads.",
      notes: [
        "Both models have a broad QRS, so inspect morphology rather than width alone.",
        "The LBBB model has a dominant S in V1 and broad lateral R waves. The RBBB model has a terminal R′ in V1 and a broad terminal S laterally.",
        "The comparison is a pattern-recognition aid. Assess the complete tracing."
      ]
    },
    brugada: {
      with: "rbbb",
      prompt: "Compare the right-precordial ST-T pattern and the QRS duration.",
      notes: [
        "The Brugada model has coved ST elevation and T-wave inversion in the right precordial leads, without a truly wide QRS.",
        "The RBBB model has a wide QRS with a terminal R′ in V1 and a broad terminal S in lateral leads.",
        "The clinical history matters; this comparison cannot establish a syndrome diagnosis by itself."
      ]
    },
    "de-winter": {
      with: "anterior-stemi",
      prompt: "Compare the precordial ST segments and T waves.",
      notes: [
        "The de Winter model has upsloping precordial ST depression with tall symmetrical T waves and no precordial ST elevation.",
        "The anterior STEMI model has regional precordial ST elevation.",
        "Both patterns need urgent clinical interpretation in context."
      ]
    },
    "rv-infarct": {
      with: "inferior-stemi",
      prompt: "Compare the inferior changes, then inspect V1 and the relative elevation in III and II.",
      notes: [
        "Both models show an inferior injury pattern.",
        "The right-ventricular model adds elevation in V1 and has greater elevation in III than II.",
        "Use right-sided leads and the clinical assessment when indicated."
      ]
    },
    hypokalaemia: {
      with: "hyperkalaemia",
      prompt: "Compare the repolarisation pattern and the direction of the T-wave changes.",
      notes: [
        "The hypokalaemia model has flattened T waves and visible U waves.",
        "The hyperkalaemia model has tall peaked T waves with early conduction changes.",
        "ECG patterns alone cannot determine an electrolyte concentration."
      ]
    }
  };

  global.EcgCaseGuide = {
    steps: function (id) {
      var answers = cases[id];
      if (!answers) return [];
      return ["rhythm", "axis", "pr", "qrs", "st", "t", "qt", "progression"].filter(function (key) {
        return !!answers[key];
      }).map(function (key) {
        var feature = features[key];
        var answer = answers[key];
        return { title: feature.title, question: feature.question, options: feature.options,
          answer: answer, note: feature.notes[answer] };
      });
    },
    summaryTerms: function (id) { return summaryTerms[id] || []; },
    comparison: function (id) { return comparisons[id] || null; }
  };
})(window);
