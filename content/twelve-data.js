/* ============================================================================
 * twelve-data.js: page content for the twelve-lead patterns.
 *
 * One entry per pattern. The generator (generate-twelve-pages.py) turns each
 * entry into a page, so every twelve-lead page is structurally identical and
 * adding a pattern is one object here.
 *
 * RULES
 *  - Every clinical threshold is LITFL-derived. `src` records which page.
 *  - `expect` values are the *targets the model was tuned to*, and
 *    dev/test-12lead-criteria.py asserts the rendered strip meets them. If you
 *    change a spec, that test must still pass.
 *  - Prose is written for a paramedic audience: what it looks like, why it
 *    matters, what to do. Not a textbook recital.
 * ==========================================================================*/
(function (global) {
  "use strict";

  var SOURCES = {
    /* LITFL has no interatrial-block page. These two entries are the split the
     * site uses for Bachmann bundle block: LITFL for the biphasic-P concept and
     * the 120 ms duration rule, the primary literature for the (+/-) inferior
     * criterion that defines advanced IAB. */
    R_WAVE: {
      label: "LITFL: R wave (transition: normal V3-4, early R>S in V1/2, PRWP R<3 mm V3)",
      url: "https://litfl.com/r-wave-ecg-library/",
    },
    P_WAVE: {
      label: "LITFL: P wave (biphasic P, duration, atrial activation)",
      url: "https://litfl.com/p-wave-ecg-library/",
    },
    IAB: {
      label: "Bayes de Luna et al: interatrial block criteria (primary literature)",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5460060/",
    },
    RBBB: {
      label: "LITFL: Right Bundle Branch Block",
      url: "https://litfl.com/right-bundle-branch-block-rbbb-ecg-library/",
    },
    LBBB: {
      label: "LITFL: Left Bundle Branch Block",
      url: "https://litfl.com/left-bundle-branch-block-lbbb-ecg-library/",
    },
    LAFB: {
      label: "LITFL: Left Anterior Fascicular Block",
      url: "https://litfl.com/left-anterior-fascicular-block-lafb-ecg-library/",
    },
    LPFB: {
      label: "LITFL: Left Posterior Fascicular Block",
      url: "https://litfl.com/left-posterior-fascicular-block-lpfb-ecg-library/",
    },
    LAD: {
      label: "LITFL: Left Axis Deviation",
      url: "https://litfl.com/left-axis-deviation-lad-ecg-library/",
    },
    RAD: {
      label: "LITFL: Right Axis Deviation",
      url: "https://litfl.com/right-axis-deviation-rad-ecg-library/",
    },
    AXIS: {
      label: "LITFL: ECG Axis Interpretation",
      url: "https://litfl.com/ecg-axis-interpretation/",
    },
    LVH: {
      label: "LITFL: Left Ventricular Hypertrophy",
      url: "https://litfl.com/left-ventricular-hypertrophy-lvh-ecg-library/",
    },
    RVH: {
      label: "LITFL: Right Ventricular Hypertrophy",
      url: "https://litfl.com/right-ventricular-hypertrophy-rvh-ecg-library/",
    },
    BRUGADA: {
      label: "LITFL: Brugada Syndrome",
      url: "https://litfl.com/brugada-syndrome-ecg-library/",
    },
    WELLENS: {
      label: "LITFL: Wellens Syndrome",
      url: "https://litfl.com/wellens-syndrome-ecg-library/",
    },
    HYPERK: {
      label: "LITFL: Hyperkalaemia",
      url: "https://litfl.com/hyperkalaemia-ecg-library/",
    },
    HYPOK: {
      label: "LITFL: Hypokalaemia",
      url: "https://litfl.com/hypokalaemia-ecg-library/",
    },
    HYPOTHERMIA: {
      label: "LITFL: Hypothermia",
      url: "https://litfl.com/hypothermia-ecg-library/",
    },
    DIGOXIN: {
      label: "LITFL: Digoxin Toxicity",
      url: "https://litfl.com/digoxin-toxicity-ecg-library/",
    },
    INFERIOR: {
      label: "LITFL: Inferior STEMI",
      url: "https://litfl.com/inferior-stemi-ecg-library/",
    },
    ANTERIOR: {
      label: "LITFL: Anterior Myocardial Infarction",
      url: "https://litfl.com/anterior-myocardial-infarction-ecg-library/",
    },
    LATERAL: {
      label: "LITFL: Lateral STEMI",
      url: "https://litfl.com/lateral-stemi-ecg-library/",
    },
    PERICARDITIS: {
      label: "LITFL: Pericarditis",
      url: "https://litfl.com/pericarditis-ecg-library/",
    },
    POSTERIOR: {
      label: "LITFL: Posterior Myocardial Infarction",
      url: "https://litfl.com/posterior-myocardial-infarction-ecg-library/",
    },
    RVINFARCT: {
      label: "LITFL: Right Ventricular Infarction",
      url: "https://litfl.com/right-ventricular-infarction/",
    },
    HYPERCA: {
      label: "LITFL: Hypercalcaemia",
      url: "https://litfl.com/hypercalcaemia-ecg-library/",
    },
    TCA: {
      label: "LITFL: Tricyclic Overdose / Sodium Channel Blockade",
      url: "https://litfl.com/tricyclic-overdose-sodium-channel-blocker-toxicity/",
    },
    WPW: {
      label: "LITFL: Pre-excitation Syndromes",
      url: "https://litfl.com/pre-excitation-syndromes-ecg-library/",
    },
    DEWINTER: {
      label: "LITFL: De Winter T Wave",
      url: "https://litfl.com/de-winter-t-wave/",
    },
    SGARBOSSA: {
      label: "LITFL: Sgarbossa Criteria",
      url: "https://litfl.com/sgarbossa-criteria-history/",
    },
    PACED: {
      label: "LITFL: Pacemaker Rhythms, Normal Patterns",
      url: "https://litfl.com/pacemaker-rhythms-normal-patterns/",
    },
    OSBORN: {
      label: "LITFL: Osborn Wave (J Wave)",
      url: "https://litfl.com/osborn-wave-j-wave-ecg-library/",
    },
    QT: {
      label: "LITFL: QT Interval",
      url: "https://litfl.com/qt-interval-ecg-library/",
    },
    HYPOCA: {
      label: "LITFL: Hypocalcaemia",
      url: "https://litfl.com/hypocalcaemia-ecg-library/",
    },
    HYPOMG: {
      label: "LITFL: Hypomagnesaemia",
      url: "https://litfl.com/hypomagnesaemia-ecg-library/",
    },
    BIFASCICULAR: {
      label: "LITFL: Bifascicular Block",
      url: "https://litfl.com/bifascicular-block-ecg-library/",
    },
    TRIFASCICULAR: {
      label: "LITFL: Trifascicular Block",
      url: "https://litfl.com/trifascicular-block-ecg-library/",
    },
    LAE: {
      label: "LITFL: Left Atrial Enlargement",
      url: "https://litfl.com/left-atrial-enlargement-ecg-library/",
    },
    BIATRIAL: {
      label: "LITFL: Biatrial Enlargement",
      url: "https://litfl.com/biatrial-enlargement-ecg-library/",
    },
    PRWP: {
      label: "LITFL: Poor R Wave Progression",
      url: "https://litfl.com/poor-r-wave-progression-prwp-ecg-library/",
    },
    AVRELEV: {
      label: "LITFL: ST Elevation in aVR",
      url: "https://litfl.com/st-elevation-in-avr/",
    },
    SWIRL: {
      label: "LITFL: Precordial Swirl (Activate or Wait 001)",
      url: "https://litfl.com/activate-or-wait-001/",
    },
    SWIRLPAPER: {
      label: "Goss, Meyers, Friedman, Smith: Precordial Swirl Sign, J Electrocardiol 2025",
      url: "https://pubmed.ncbi.nlm.nih.gov/40319770/",
    },
    SWIRLSMITH: {
      label: "Smith SW: Precordial Swirl, 20 Cases",
      url: "https://drsmithsecgblog.com/precordial-swirl-20-cases-of-swirl-or/",
    },
    S1Q3T3: {
      label: "LITFL: McGinn-White Pattern (S1Q3T3)",
      url: "https://litfl.com/mcginn-white-pattern/",
    },
    CROCHETAGE: {
      label: "LITFL: Crochetage Sign",
      url: "https://litfl.com/crochetage-sign-ecg-library/",
    },
    RAE: {
      label: "LITFL: Right Atrial Enlargement",
      url: "https://litfl.com/right-atrial-enlargement-ecg-library/",
    },
    BRUGADA: {
      label: "LITFL: Brugada Syndrome",
      url: "https://litfl.com/brugada-syndrome-ecg-library/",
    },
  };

  /* ------------------------------------------------------------------ items */
  var items = [

    /* ================================================================ normal */
    {
      id: "normal-twelve",
      spec: "normal",
      nav: "Normal 12-lead",
      title: "The normal twelve-lead",
      subtitle: "Sinus rhythm · axis +60° · all twelve leads",
      group: "Foundations",
      blurb: "Every pattern on this site is a deviation from this. Learn the normal first.",
      leadOn: "II",
      what: [
        "This is the reference. Nothing here is abnormal, and everything else on the site is a described change to it.",
        "The electrical signal starts at the sinus node, travels down and to the left, and that direction is why <strong>lead II is upright and aVR is upside down</strong>. Those two facts alone orient you on any ECG.",
      ],
      table: [
        ["Rate", "50–100 bpm (LITFL notes 60–100 is the commonly taught range)", "72 bpm"],
        ["Axis", "−30° to +90°", "+60°"],
        ["QRS", "Under 120 ms", "84 ms"],
        ["P waves", "Upright in II, inverted in aVR", "Present, normal"],
        ["R progression", "R grows from V1 to V4–V5", "Yes"],
      ],
      callout: "<strong>The one thing to memorise:</strong> aVR looks upside down in every normal ECG. If aVR is upright, either the leads are on backwards or something is very wrong.",
      checklist: [
        ["Is aVR negative?", "Yes, P, QRS and T all inverted"],
        ["Are P waves upright in II?", "Yes"],
        ["Is the QRS under 120 ms?", "Yes, 84 ms"],
        ["Does R grow from V1 to V4?", "Yes, 0.20 → 1.09 mV"],
        ["Is there any ST elevation?", "No, all leads flat"],
      ],
      depth: [
        ["Why lead II looks tallest", "Lead II sits at +60°, which is almost exactly the normal axis of depolarisation. A lead pointing the same way as the current sees the biggest deflection: that is the whole of axis in one sentence."],
        ["Why aVR is inverted", "aVR looks at the heart from the right shoulder, pointing away from the wavefront. A lead pointing away sees a downward deflection."],
        ["R wave progression", "V1–V2 sit over the right ventricle so they see a small r and deep S. By V4 the leads sit over the left ventricle, which is much thicker, so R dominates. Loss of this progression is a real finding."],
      ],
      quiz: [
        {
          stem: "On a normal twelve-lead, which lead should be upside down?",
          options: ["Lead II", "aVR", "V4", "aVF"],
          answer: 1,
          why: "aVR points away from the normal wavefront, so its P wave, QRS and T wave are all inverted. An upright aVR means check the lead placement.",
        },
        {
          stem: "Lead II is the tallest limb lead. Why?",
          options: [
            "It has the largest electrode",
            "It points roughly along the normal axis of depolarisation",
            "It is closest to the heart",
            "It records both ventricles",
          ],
          answer: 1,
          why: "Lead II sits at +60° and the normal axis is around +60°, so the current runs almost straight at it and the deflection is maximal.",
        },
      ],
      src: [["AXIS", "Axis and normal ranges"]],
    },

    /* ============================================================== inferior */
    {
      id: "inferior-stemi",
      spec: "inferiorStemi",
      nav: "Inferior STEMI",
      title: "Inferior STEMI",
      subtitle: "ST elevation II, III, aVF · reciprocal in I and aVL",
      group: "Ischaemia",
      blurb: "The most common STEMI you will see. The reciprocal change is the tell.",
      leadOn: "II",
      what: [
        "ST elevation in the <strong>inferior leads</strong>, II, III and aVF, with <strong>reciprocal depression in I and aVL</strong>.",
        "The reciprocal change is not a separate lesion. It is the same injury seen from the opposite side of the heart, which is why you only have to recognise it once to trust the elevation.",
      ],
      table: [
        ["ST elevation", "II, III, aVF", "all +0.24 mV"],
        ["Reciprocal depression", "I and aVL", "aVL −0.12 mV"],
        ["Precordial leads", "Usually not elevated (may be depressed)", "Flat"],
        ["Territory", "Inferior wall", "RCA or circumflex"],
      ],
      callout: "<strong>Why aVL matters:</strong> aVL depression is often the earliest and most sensitive sign of an inferior infarct: it can appear before the elevation is obvious in III.",
      checklist: [
        ["Is there ST elevation in II, III and aVF?", "Yes, 0.24 mV in all"],
        ["Is there any depression in I or aVL?", "Yes, aVL −0.12 mV"],
        ["Are the precordials spared?", "Yes, flat"],
        ["Is the right ventricle involved? (V1, V4R)", "Search for it if infero-posterior or RVI suspected"],
        ["Does the rhythm show a block?", "Check PR: AV block is common in inferior MI"],
      ],
      depth: [
        ["Why inferior MI causes AV block", "The right coronary artery usually supplies both the inferior wall and the AV node. Occlusion can produce first-degree, Wenckebach or complete heart block: which is why inferior MI is the commonest cause of heart block you will meet in the field."],
        ["Right ventricular involvement", "Around a third of inferior infarcts involve the right ventricle. It matters because RV infarcts are preload-dependent: nitrates can drop the pressure catastrophically. Suspect it with V1 elevation, or confirm with V4R."],
        ["Reciprocal change is your evidence", "An ST elevation in II can be pericarditis, early repolarisation or an aneurysm. Focal reciprocal depression in aVL makes it ischaemia. It is the cheapest specificity you will ever get."],
      ],
      quiz: [
        {
          stem: "ST elevation in II, III and aVF with depression in aVL. What is the territory?",
          options: ["Anterior", "Inferior", "Lateral", "Posterior"],
          answer: 1,
          why: "II, III and aVF look at the inferior wall. aVL depression is the reciprocal change you expect from the opposite side.",
        },
        {
          stem: "A patient with an inferior STEMI becomes bradycardic at 38 bpm with a wide rhythm. What should you suspect?",
          options: [
            "Sinus arrest from vagal tone only",
            "Complete heart block from AV nodal ischaemia",
            "Ventricular escape from hyperkalaemia",
            "Drug effect",
          ],
          answer: 1,
          why: "The RCA supplies the AV node. Inferior infarction commonly produces AV block, which may be complete.",
        },
      ],
      src: [["INFERIOR", "Criteria and reciprocal change"]],
    },

    /* ============================================================== anterior */
    {
      id: "anterior-stemi",
      spec: "anteriorStemi",
      nav: "Anterior STEMI",
      title: "Anterior STEMI",
      subtitle: "ST elevation V2–V5, maximal V3–V4 · anterior territory",
      group: "Ischaemia",
      blurb: "The largest territory and the worst prognosis. LAD occlusion.",
      leadOn: "V3",
      what: [
        "ST elevation in the <strong>precordial leads</strong>: classically V2 to V5, with the maximal elevation over V3 and V4.",
        "LITFL classifies by the leads showing <em>maximal</em> elevation: <strong>septal V1–2, anterior V2–5, anteroseptal V1–4, anterolateral V3–6 plus I and aVL</strong>. Elevating V6 and the lateral leads too would make this a larger anterolateral infarct, which is a different diagnosis.",
      ],
      table: [
        ["ST elevation", "V2–V5, maximal V3–V4", "3.1 / 3.4 / 3.2 / 1.9 mm"],
        ["V1 and V6", "Largely spared", "1.5 / 0.5 mm"],
        ["Reciprocal change", "Often none; may be seen inferiorly", "Not available"],
        ["Rhythm", "Sinus tachycardia common", "88 bpm"],
        ["Territory", "Anterior wall / septum", "LAD"],
      ],
      callout: "<strong>No reciprocal change does not mean no infarct.</strong> In anterior territory there is no lead facing the opposite wall, so absence of depression means nothing.",
      checklist: [
        ["Is there ST elevation in V2–V5?", "Yes, maximal at V3–V4"],
        ["Does it extend to V6 and I/aVL?", "Minimally here: that would make it anterolateral"],
        ["Are hyperacute T waves present?", "Early sign, precedes elevation"],
        ["Is the inferior territory depressed?", "Suggests more extensive infarction"],
        ["Is there new RBBB or LAFB?", "Suggests proximal LAD occlusion"],
      ],
      depth: [
        ["V5 and V6 are lateral leads","V5 and V6 sit over the lateral wall. Elevation confined to V2–V5 is an anterior infarct; once V6 and I/aVL join in the territory is larger and it is called anterolateral. That is why the far lateral leads stay near the baseline here."],
        ["Why proximal LAD is worse", "A proximal LAD lesion takes out the septum and often the bundle branches too, which is why a new RBBB or LAFB alongside an anterior pattern signals a proximal, high-risk occlusion."],
        ["Hyperacute T waves", "Before the ST segment lifts, the T waves become tall, broad and peaked. This is the earliest sign and is easy to dismiss as normal."],
        ["Wellens comes afterwards", "If the LAD lesion does not occlude fully, the ECG can evolve into Wellens pattern, deeply inverted T waves in V2–V3, which signals critical stenosis and imminent occlusion."],
      ],
      quiz: [
        {
          stem: "ST elevation in V2–V4 with no reciprocal depression anywhere. Which artery, and how worrying?",
          options: [
            "RCA, low risk",
            "LAD, high risk: large territory",
            "Circumflex, moderate risk",
            "No infarct, because there is no reciprocal change",
          ],
          answer: 1,
          why: "V2–V4 is anterior/septal territory supplied by the LAD. No reciprocal change is expected here because there is no lead opposite the anterior wall.",
        },
      ],
      src: [["ANTERIOR", "Territory and criteria"]],
    },

    /* =============================================================== lateral */
    {
      id: "lateral-stemi",
      spec: "lateralStemi",
      nav: "Lateral STEMI",
      title: "Lateral STEMI",
      subtitle: "ST elevation I, aVL, V5–V6 · reciprocal in III and aVF",
      group: "Ischaemia",
      blurb: "Easily missed because the elevation is small and the depression is loud.",
      leadOn: "I",
      what: [
        "ST elevation in <strong>I, aVL, V5 and V6</strong> with <strong>reciprocal depression in III and aVF</strong>.",
        "Lateral infarction is often subtle in absolute millimetres. The reciprocal depression in III is frequently more obvious than the elevation itself: look for it first if you suspect lateral involvement.",
      ],
      table: [
        ["ST elevation", "I, aVL, V5, V6", "0.24 / 0.22 mV"],
        ["Reciprocal depression", "III and aVF", "III −0.20 mV"],
        ["Territory", "Lateral wall", "Circumflex or diagonal branch"],
        ["Trap", "Elevation can be under 1 mm", "Check reciprocal leads"],
      ],
      callout: "<strong>Look for the depression, not the elevation.</strong> Lateral elevation is often only 1 mm. The reciprocal depression in III and aVF is usually clearer.",
      checklist: [
        ["Is there elevation in I and aVL?", "Yes, 0.24 and 0.22 mV"],
        ["Is III depressed?", "Yes, −0.20 mV"],
        ["Is aVF depressed?", "Yes"],
        ["Does it extend into V5–V6?", "Yes, indicating true lateral not just high lateral"],
        ["Is the inferior territory involved too?", "Inferolateral infarction is a larger territory"],
      ],
      depth: [
        ["High lateral versus lateral", "I and aVL alone is a high lateral infarct. With V5–V6 as well it is a true lateral infarct and the territory is bigger."],
        ["Why III is depressed", "Lead III points at +120°, roughly opposite aVL at −30°. Elevation in one produces depression in the other: that is the geometry, not two lesions."],
        ["Circumflex occlusion is quiet", "Circumflex territory is small and can produce minimal ECG change. A normal ECG does not exclude it in a convincing clinical picture."],
      ],
      quiz: [
        {
          stem: "1 mm of ST elevation in aVL with 1 mm of depression in III. Is this significant?",
          options: [
            "No, 1 mm is too small",
            "Yes, focal reciprocal change makes it ischaemic",
            "Only if the patient has chest pain",
            "No, aVL elevation is a normal variant",
          ],
          answer: 1,
          why: "Absolute elevation can be small in lateral infarction, but focal reciprocal depression in III shows the change is real and directional.",
        },
      ],
      src: [["LATERAL", "Criteria and reciprocal leads"]],
    },

    /* ================================================================ RBBB */
    {
      id: "rbbb",
      spec: "rbbb",
      nav: "Right bundle branch block",
      title: "Right bundle branch block",
      subtitle: "rsR′ in V1 · wide slurred S in I and V6 · QRS ≥ 120 ms",
      group: "Conduction",
      blurb: "Usually benign, but a NEW RBBB in chest pain is not.",
      leadOn: "V1",
      what: [
        "The right bundle is blocked, so the right ventricle is activated late: across the septum, from the left ventricle. That late vector points rightwards and anteriorly, which draws the second R wave in V1.",
        "The left ventricle is activated normally, so <strong>the axis stays normal</strong> in isolated RBBB. If the axis is deviated, something else is going on.",
      ],
      table: [
        ["QRS", "≥ 120 ms", "140 ms"],
        ["V1", "rsR′ (\"M-shaped\", rabbit ears)", "r 0.17 → S −0.25 → R′ 0.49"],
        ["Lateral leads", "Wide, slurred S in I, aVL, V5–V6", "I S −0.62 mV"],
        ["Axis", "Normal in isolated RBBB", "Normal"],
        ["Discordance", "ST depression / T inversion V1–V3 is appropriate", "Present"],
      ],
      callout: "<strong>Appropriate discordance:</strong> ST depression and T inversion in V1–V3 are <em>expected</em> with RBBB. Do not call them ischaemia. Concordant ST changes are the worrying ones.",
      checklist: [
        ["Is the QRS 120 ms or more?", "Yes, 140 ms"],
        ["Is there an rsR′ in V1–V3?", "Yes, R′ is taller than the initial r"],
        ["Is there a wide slurred S in I and V6?", "Yes, I −0.62 mV"],
        ["Is the axis normal?", "Yes, isolated RBBB keeps normal axis"],
        ["Is this NEW, and is there chest pain?", "New RBBB with chest pain is an OMI-equivalent"],
      ],
      depth: [
        ["New RBBB in chest pain is serious", "LITFL notes increasing evidence that a new RBBB in the context of chest pain is highly concerning for occlusion myocardial infarction, and may be an indication for immediate reperfusion. The right bundle is supplied by LAD perforators, so proximal LAD occlusion can present this way."],
        ["Incomplete RBBB", "An rsR′ in V1–V3 with a QRS under 120 ms is incomplete RBBB. It is a normal variant, common in children and of no clinical significance."],
        ["The Brugada trap", "An rsR′-type pattern in V1–V3 can also be Brugada syndrome. Brugada has coved ST elevation and an inverted T, which RBBB does not. Getting this wrong has real consequences."],
      ],
      quiz: [
        {
          stem: "rsR′ in V1 with a QRS of 130 ms, normal axis, and T wave inversion in V1–V2. The patient has no symptoms. Interpretation?",
          options: [
            "Anterior ischaemia",
            "Isolated RBBB with appropriate discordance",
            "Brugada syndrome",
            "Left ventricular hypertrophy",
          ],
          answer: 1,
          why: "The rsR′, wide QRS with normal axis and T inversion in V1–V2 is RBBB with the expected discordance. Without symptoms this is usually a chronic finding.",
        },
        {
          stem: "A patient with chest pain has a new RBBB and concordant ST elevation in V2. What does this mean?",
          options: [
            "Normal for RBBB",
            "Highly concerning for proximal LAD occlusion",
            "Pericarditis",
            "Lead misplacement",
          ],
          answer: 1,
          why: "Concordant ST change breaks the expected discordance, and a new RBBB in chest pain suggests proximal LAD occlusion.",
        },
      ],
      src: [["RBBB", "Diagnostic criteria and discordance"]],
    },

    /* ================================================================ LBBB */
    {
      id: "lbbb",
      spec: "lbbb",
      nav: "Left bundle branch block",
      title: "Left bundle branch block",
      subtitle: "Dominant S in V1 · broad monophasic R in I, aVL, V5–V6",
      group: "Conduction",
      blurb: "Rarely normal. Always look for the cause.",
      leadOn: "V6",
      what: [
        "The left bundle is blocked, so the right ventricle activates first via the right bundle, then the impulse crosses the septum to the left ventricle. Septal activation runs right-to-left instead of left-to-right, which <strong>abolishes the normal lateral Q waves</strong>.",
        "The result: a deep S in V1, a broad monophasic R in the lateral leads, and a QRS of 120 ms or more.",
      ],
      table: [
        ["QRS", "≥ 120 ms", "150 ms"],
        ["V1", "Dominant S (rS or QS)", "r 0.05, S −0.15"],
        ["Lateral leads", "Broad monophasic / notched R, no Q wave", "V6 R 0.59 mV"],
        ["Axis", "Often left axis deviation", "Leftward"],
        ["Discordance", "ST/T opposite the QRS is appropriate", "Present"],
      ],
      callout: "<strong>LBBB is almost never normal.</strong> LITFL: it is unusual for LBBB to exist in the absence of organic disease. In an asymptomatic older patient it may be incidental, but it always warrants a cause being sought.",
      checklist: [
        ["Is the QRS 120 ms or more?", "Yes, 150 ms"],
        ["Is there a dominant S in V1?", "Yes"],
        ["Is there a broad monophasic R in I, aVL, V5–V6?", "Yes"],
        ["Are lateral Q waves absent?", "Yes, a hallmark"],
        ["Is there concordant ST change?", "Concordant change suggests ischaemia: use Sgarbossa"],
      ],
      depth: [
        ["Why lateral Q waves disappear", "The normal septal Q comes from left-to-right septal activation. LBBB reverses that direction, so the Q disappears. Finding a Q wave in I or V6 with an LBBB pattern means the diagnosis needs revisiting."],
        ["New LBBB is no longer automatically a STEMI-equivalent", "LITFL: new LBBB in chest pain was once treated as a STEMI-equivalent, but current data shows little increased risk of acute MI at presentation. Practice has moved to looking for excessive discordance or concordant change using the Sgarbossa criteria."],
        ["The 25% rule", "Allowable discordant ST elevation in V1–V3 is generally under 25% of the depth of the preceding S wave. More than that is disproportionate and concerning."],
      ],
      quiz: [
        {
          stem: "Which finding argues against LBBB?",
          options: [
            "Deep S wave in V1",
            "Q wave in lead I",
            "Broad R in V6",
            "QRS of 150 ms",
          ],
          answer: 1,
          why: "LBBB reverses septal activation and abolishes lateral Q waves. A Q wave in lead I suggests the diagnosis is wrong or an infarct is present.",
        },
        {
          stem: "In LBBB, ST elevation in V2 is 40% of the preceding S wave depth. Interpretation?",
          options: [
            "Expected discordance",
            "Excessive discordance: concerning for ischaemia",
            "Normal variant",
            "Artifact",
          ],
          answer: 1,
          why: "Allowable discordant elevation is generally under 25% of the S wave depth. 40% is disproportionate and should raise concern for infarction.",
        },
      ],
      src: [["LBBB", "Criteria, causes and discordance"]],
    },

    /* ================================================================ LAFB */
    {
      id: "lafb",
      spec: "lafb",
      nav: "Left anterior fascicular block",
      title: "Left anterior fascicular block",
      subtitle: "Left axis deviation · qR in I and aVL · rS in II, III, aVF",
      group: "Conduction",
      blurb: "The commonest cause of a left axis in an adult.",
      leadOn: "II",
      what: [
        "The anterior fascicle of the left bundle is blocked, so activation of the left ventricle proceeds from the inferior and posterior wall upwards and leftwards. The axis swings left, typically to between −45° and −90°.",
        "The QRS is <strong>not</strong> prolonged: the fascicles are small branches, so blocking one slows the direction of activation but not much of the total time.",
      ],
      table: [
        ["Axis", "−45° to −90° (LAD)", "−55°"],
        ["QRS", "Usually under 120 ms", "94 ms"],
        ["I, aVL", "qR (small q, tall R)", "I net +0.52"],
        ["II, III, aVF", "rS (small r, deep S)", "aVF net −0.65"],
        ["Cause", "Ischaemia, hypertension, fibrosis", "Often incidental"],
      ],
      callout: "<strong>Physiological versus pathological LAD:</strong> an axis of −30° with an equiphasic lead II is often normal. An axis past −45° with a clearly negative lead II is LAFB and warrants attention.",
      checklist: [
        ["Is the axis left of −30°?", "−55°"],
        ["Is lead I positive?", "Yes, net +0.52"],
        ["Is lead II negative?", "Yes, net −0.39"],
        ["Is lead aVF negative?", "Yes, net −0.65"],
        ["Is the QRS under 120 ms?", "Yes, otherwise think LBBB instead"],
      ],
      depth: [
        ["Why LAFB alone is usually harmless", "In isolation it does not change the patient's immediate management. It is a marker of conduction disease, not an emergency."],
        ["Where it does matter: bifascicular block", "RBBB plus LAFB is bifascicular block. If the remaining fascicle fails, the patient drops into complete heart block. That is the group to flag for pacing."],
        ["Commonest causes", "Ischaemia, hypertension, cardiomyopathy and degenerative fibrosis. In an older patient with no other findings it is often an incidental marker of age-related conduction disease."],
      ],
      quiz: [
        {
          stem: "Axis −55°, QRS 94 ms, qR in I and aVL, rS in II and aVF. Diagnosis?",
          options: ["LBBB", "LAFB", "LPFB", "LVH"],
          answer: 1,
          why: "Left axis with a narrow QRS and this morphology is LAFB. LBBB would have a QRS of 120 ms or more.",
        },
        {
          stem: "RBBB plus LAFB. Why does this matter more than either alone?",
          options: [
            "It does not: both are benign",
            "It is bifascicular block and risks complete heart block",
            "It always means infarction",
            "It prevents pacing",
          ],
          answer: 1,
          why: "Two of the three fascicles are blocked. Failure of the third produces complete heart block.",
        },
      ],
      src: [["LAFB", "Criteria"], ["LAD", "Axis thresholds"]],
    },

    /* ================================================================ LPFB */
    {
      id: "lpfb",
      spec: "lpfb",
      nav: "Left posterior fascicular block",
      title: "Left posterior fascicular block",
      subtitle: "Right axis deviation · rS in I, aVL · qR in III, aVF",
      group: "Conduction",
      blurb: "Rare, and a diagnosis of exclusion: always exclude RVH first.",
      leadOn: "II",
      what: [
        "The posterior fascicle is blocked, so activation runs forwards and rightwards. The axis swings right, typically beyond +90°.",
        "It is <strong>far less common</strong> than LAFB because the posterior fascicle has a dual blood supply and is thicker. When you see RAD in an adult, look for RVH or lateral infarction before calling this.",
      ],
      table: [
        ["Axis", "Greater than +90°", "+110°"],
        ["QRS", "Usually under 120 ms", "94 ms"],
        ["I, aVL", "rS (small r, deep S)", "I net −0.26"],
        ["III, aVF", "qR (small q, tall R)", "aVF net +0.62"],
        ["Differential", "RVH, lateral MI, acute cor pulmonale", "Exclude these first"],
      ],
      callout: "<strong>A diagnosis of exclusion.</strong> Right axis deviation has many causes and most are more important than LPFB. Exclude RVH, lateral infarction and acute right heart strain first.",
      checklist: [
        ["Is the axis past +90°?", "+110°"],
        ["Is lead I negative?", "Yes, net −0.26"],
        ["Is aVF positive?", "Yes, net +0.62"],
        ["Is the QRS narrow?", "Yes, 94 ms"],
        ["Is there any cause for RVH?", "Check R in V1 and the causes"],
      ],
      depth: [
        ["Why it is rare", "The posterior fascicle is thicker and has a dual blood supply from the LAD and the posterior descending artery. It takes more to knock it out."],
        ["Why it matters", "It is a marker of significant conduction disease. Combined with RBBB it becomes bifascicular block."],
      ],
      quiz: [
        {
          stem: "Right axis deviation at +110°, narrow QRS, tall R in V1. What should you consider before LPFB?",
          options: [
            "LBBB",
            "Right ventricular hypertrophy",
            "LAFB",
            "Hyperkalaemia",
          ],
          answer: 1,
          why: "A tall R in V1 with right axis points to RVH. LPFB is a diagnosis of exclusion.",
        },
      ],
      src: [["LPFB", "Criteria"], ["RAD", "Causes and thresholds"]],
    },

    /* ================================================================= LVH */
    {
      id: "lvh",
      spec: "lvh",
      nav: "Left ventricular hypertrophy",
      title: "Left ventricular hypertrophy",
      subtitle: "Sokolow-Lyon voltage · lateral strain pattern",
      group: "Chamber",
      blurb: "Big voltage, with the strain pattern that makes it believable.",
      leadOn: "V5",
      what: [
        "More muscle mass produces a bigger electrical signal, so the QRS voltage rises: a deep S in V1 and a tall R in V5–V6.",
        "<strong>Sokolow-Lyon</strong> is the standard criterion: S in V1 plus R in V5 or V6 greater than 35 mm. The strain pattern is what turns voltage into a believable diagnosis.",
        "Strain is <strong>discordant</strong>: the ST segment and T wave move <em>opposite</em> to the dominant QRS. Laterally the QRS is a huge positive R, so the ST is depressed and the T inverted in I, aVL, V5 and V6. In V1–V3 the QRS is a deep negative S, so the ST goes the other way: <strong>elevation</strong> in the right precordial leads. Two directions from one process.",
      ],
      table: [
        ["Sokolow-Lyon", "S_V1 + R_V5/V6 > 35 mm", "S 11 + R 31 = 42 mm"],
        ["Strain (lateral)", "ST depression + T inversion, I aVL V5 V6", "I −1.5, V5 −1.1 mm"],
        ["Strain (right precordial)", "ST ELEVATION V1–V3, discordant", "V1 +1.1, V2 +1.3 mm"],
        ["Axis", "Often leftward", "Leftward"],
        ["Causes", "Hypertension, aortic stenosis, cardiomyopathy", "Most commonly hypertension"],
      ],
      callout: "<strong>Voltage alone is soft.</strong> Young thin people can meet voltage criteria with a normal heart. Voltage plus a strain pattern plus a clinical cause is a much stronger call.",
      checklist: [
        ["Is S_V1 + R_V5/V6 over 35 mm?", "Yes, 42 mm"],
        ["Is there lateral ST depression or T inversion?","Yes, I −1.5, V5 −1.1 mm"],
        ["Is V1–V3 ST elevated (the other half of strain)?","Yes, V1 +1.1, V2 +1.3 mm"],
        ["Is the axis leftward?", "Yes"],
        ["Is there a cause? (hypertension, AS)", "Usually hypertension"],
        ["Is the patient young and thin?", "Voltage criteria over-call in this group"],
      ],
      depth: [
        ["Why strain points two ways","The ST segment and T wave move opposite to the dominant QRS. Where the R is tall, I, aVL, V5, V6, the ST sits below the baseline. Where the S is deep, V1 to V3, the ST sits above it. This is expected behaviour, not ischaemia, and mistaking the V1–V3 elevation for an anterior infarct is a classic error."],
        ["Strain is the discriminator", "Asymmetric downsloping ST depression with T inversion in I, aVL, V5 and V6 is strain. It reflects real hypertrophy rather than just a big signal."],
        ["Why it mimics LBBB", "LVH can widen the QRS and produce lateral ST depression with T inversion, looking like LBBB. LBBB has a QRS of 120 ms or more and no lateral Q waves: that is how you separate them."],
      ],
      quiz: [
        {
          stem: "S_V1 is 15 mm and R_V5 is 22 mm with lateral T inversion. Does this meet LVH criteria?",
          options: [
            "No, the total is under 35 mm",
            "Yes, 37 mm plus a strain pattern",
            "Only with left axis deviation",
            "Only if the patient is hypertensive",
          ],
          answer: 1,
          why: "Sokolow-Lyon adds S_V1 and R_V5: 15 + 22 = 37 mm, which exceeds 35 mm. The strain pattern supports it.",
        },
      ],
      src: [["LVH", "Sokolow-Lyon and strain"]],
    },

    /* ================================================================= RVH */
    {
      id: "rvh",
      spec: "rvh",
      nav: "Right ventricular hypertrophy",
      title: "Right ventricular hypertrophy",
      subtitle: "Right axis deviation · dominant R in V1",
      group: "Chamber",
      blurb: "The right ventricle taking over. Look for the cause.",
      leadOn: "V1",
      what: [
        "The right ventricle hypertrophies and its electrical influence grows, pulling the axis rightward and producing a <strong>dominant R in V1</strong>: the reverse of the normal rS pattern.",
        "Right atrial enlargement often accompanies it, giving a tall peaked P wave in lead II.",
      ],
      table: [
        ["Axis", "Right axis deviation, past +90°", "+120°"],
        ["V1", "Dominant R (R/S > 1)", "R 0.71, S −0.09"],
        ["V6", "Persistent S wave", "Present"],
        ["P wave", "Tall peaked P in II (right atrial enlargement)", "P 0.20 mV"],
        ["Causes", "Cor pulmonale, pulmonary hypertension, ASD, PE", "Look for one"],
      ],
      callout: "<strong>RVH always has a cause.</strong> Chronic lung disease, pulmonary hypertension, valvular disease or congenital heart disease. If you find RVH, the next question is always why.",
      checklist: [
        ["Is the axis past +90°?", "Yes, +120°"],
        ["Is there a dominant R in V1?", "Yes, R/S > 1"],
        ["Is there a tall peaked P in II?", "Yes, right atrial enlargement"],
        ["Is there a cause? (COPD, PE, pulmonary hypertension)", "Always ask"],
        ["Is this acute? (PE, pneumothorax)", "Acute right strain looks different from chronic RVH"],
      ],
      depth: [
        ["Acute versus chronic right strain", "Chronic RVH gives a dominant R in V1. Acute right heart strain from a PE usually gives sinus tachycardia, an S1Q3T3 pattern and T inversion in V1–V4: not a dominant R."],
        ["Why right axis appears at birth", "In a newborn the right ventricle is as thick as the left. As the left ventricle grows through infancy the axis swings leftward: which is why a right axis is normal in a neonate and abnormal in an adult."],
      ],
      quiz: [
        {
          stem: "Dominant R in V1 with right axis deviation in a 68-year-old with COPD. What is this?",
          options: [
            "Normal variant",
            "Right ventricular hypertrophy from chronic lung disease",
            "Posterior infarction",
            "WPW",
          ],
          answer: 1,
          why: "Dominant R in V1 plus right axis in known chronic lung disease is cor pulmonale causing RVH.",
        },
      ],
      src: [["RVH", "Criteria"], ["RAD", "Causes"]],
    },

    /* ============================================================== Brugada */
    {
      id: "brugada",
      spec: "brugada",
      nav: "Brugada syndrome",
      title: "Brugada syndrome (type 1)",
      subtitle: "Coved ST elevation V1–V3 · inverted T · no RBBB",
      group: "Inherited",
      blurb: "A normal-looking patient with a lethal ECG. Do not miss it.",
      leadOn: "V2",
      what: [
        "A <strong>coved (convex upward) ST elevation of 2 mm or more</strong> in V1–V3, followed by an <strong>inverted T wave</strong>, with no true RBBB and no widened QRS.",
        "It looks superficially like RBBB because of the raised terminal portion in V1. The difference is the coved ST segment and the inverted T.",
      ],
      table: [
        ["ST segment", "Coved elevation ≥ 2 mm in V1–V3", "0.17–0.30 mV in V1–V3"],
        ["T wave", "Inverted in V1–V3", "−0.28 / −0.41 / −0.51 mV"],
        ["QRS", "Not truly widened (no RBBB)", "100 ms"],
        ["Confined to", "Right precordial leads only", "V5–V6 flat"],
        ["Risk", "Polymorphic VT / VF, sudden death", "Structural heart normal"],
      ],
      callout: "<strong>This is the one to over-call.</strong> The heart is structurally normal and the patient usually feels well, yet the risk is sudden cardiac death from VF. A coved ST with an inverted T in V1–V3 needs senior review.",
      checklist: [
        ["Is there coved ST elevation 2 mm or more in V1–V3?", "Yes"],
        ["Is the T wave inverted in those leads?", "Yes"],
        ["Is it confined to V1–V3, not global?", "Yes, V5–V6 flat"],
        ["Is there a true RBBB?", "No, RBBB keeps an upright T and has a wide QRS"],
        ["Has the patient had syncope or a family history of sudden death?", "That decides urgency"],
      ],
      depth: [
        ["Why it gets missed", "The pattern can be intermittent. A normal ECG does not exclude Brugada: it may appear only during fever or with certain drugs."],
        ["Fever unmasks it", "Febrile illness is a classic trigger for the Brugada pattern to appear, and for arrhythmia. Aggressive fever control in known Brugada is a real intervention."],
        ["Not the same as RBBB", "RBBB has a wide QRS with an upright or appropriately discordant T. Brugada has a narrow QRS, coved ST and an inverted T. The distinction has enormous consequences."],
      ],
      quiz: [
        {
          stem: "A 25-year-old with syncope while at rest has coved ST elevation in V1–V2 with an inverted T. QRS is 100 ms. What is this?",
          options: [
            "Anterior STEMI",
            "Brugada syndrome type 1",
            "RBBB",
            "Normal early repolarisation",
          ],
          answer: 1,
          why: "Coved ST elevation with an inverted T confined to V1–V3 with a narrow QRS is Brugada type 1. Syncope makes it high risk.",
        },
      ],
      src: [["BRUGADA", "Type 1 criteria"]],
    },

    /* ============================================================== Wellens */
    {
      id: "wellens",
      spec: "wellens",
      nav: "Wellens syndrome",
      title: "Wellens syndrome (type B)",
      subtitle: "Deeply inverted T waves in V2–V3 · critical LAD stenosis",
      group: "Ischaemia",
      blurb: "Looks like a resolved event. It is a warning of imminent occlusion.",
      leadOn: "V3",
      what: [
        "Biphasic or <strong>deeply and symmetrically inverted T waves in V2 and V3</strong>, with minimal or no ST elevation and minimal QRS change.",
        "It appears in a pain-free interval after an episode of chest pain. The stenosis is critical and the LAD is about to occlude: but the ECG looks calmer than it has all day.",
      ],
      table: [
        ["T waves", "Deeply inverted, symmetric, V2–V3", "−0.40 / −0.49 mV"],
        ["ST segment", "Minimal elevation (&lt; 1 mm)", "Flat"],
        ["QRS", "Normal, no significant Q wave", "84 ms"],
        ["Clinical", "Pain-free interval after chest pain", "The trap"],
        ["Meaning", "Critical proximal LAD stenosis", "Imminent occlusion"],
      ],
      callout: "<strong>A reassuring-looking ECG with a dangerous meaning.</strong> Patients with Wellens pattern are often pain-free and comfortable. The risk of progression to anterior infarction is high, and stress testing is contraindicated.",
      checklist: [
        ["Are T waves deeply inverted in V2–V3?", "Yes"],
        ["Is the inversion symmetric?", "Yes, characteristic"],
        ["Is there ST elevation?", "No, under 1 mm"],
        ["Is there a Q wave or loss of R?", "No, that would mean established infarct"],
        ["Is the patient pain-free right now?", "Typically yes: that is the trap"],
      ],
      depth: [
        ["Type A and type B", "Type A has biphasic (up-down) T waves in V2–V3. Type B has deeply and symmetrically inverted T waves. Both signal the same problem; this page shows type B."],
        ["Why not to stress test", "Exertional testing in Wellens pattern has precipitated infarction. It is a recognised contraindication."],
        ["It looks like a normal variant", "Inverted T waves in V1–V2 can be normal. In V2–V3, deep and symmetric, in a patient who just had chest pain, it is not."],
      ],
      quiz: [
        {
          stem: "A patient's chest pain has resolved. ECG shows deep symmetric T inversion in V2–V3, no ST elevation. How should they be treated?",
          options: [
            "Discharge: pain has resolved",
            "Urgent cardiology review: critical LAD stenosis",
            "Stress test to confirm",
            "Routine follow-up in a week",
          ],
          answer: 1,
          why: "This is Wellens pattern. The patient is in a danger window with critical LAD stenosis. Stress testing is contraindicated.",
        },
      ],
      src: [["WELLENS", "Pattern and significance"]],
      seeAlso: [["wellens-extensive", "Wellens with anterolateral extension (V1–V6, I, aVL)"]],
    },

    /* ============================================ Wellens anterolateral variant */
    {
      id: "wellens-extensive",
      spec: "wellensExtensive",
      nav: "Wellens (anterolateral)",
      title: "Wellens syndrome (anterolateral extension)",
      subtitle: "Inversion extends through V1–V6 with I and aVL · critical LAD stenosis",
      group: "Ischaemia",
      blurb: "The same warning of imminent LAD occlusion, with deeper spread.",
      leadOn: "V4",
      what: [
        "LITFL writes the criteria as <strong>deeply inverted or biphasic T waves in V2–V3, which may extend to V1–V6</strong>. When it does extend, the outer precordial leads and the anterolateral limb leads I and aVL invert as well: they do not stay upright.",
        "This is the pattern shown in LITFL's own Example 3: deep, symmetrical inversions throughout V1–V6, I and aVL. The confinement is what differs, not the diagnosis or the danger.",
      ],
      table: [
        ["T waves V2–V3", "Deeply inverted, symmetric", "−6.2 / −6.2 mm"],
        ["T waves V4–V6", "Also inverted, shallower", "−3.1 / −2.6 / −2.1 mm"],
        ["Limb leads", "I and aVL inverted", "−3.0 / −3.0 mm"],
        ["Inferior leads", "Spared", "Flat"],
        ["ST segment", "Minimal elevation (&lt; 1 mm)", "Flat"],
      ],
      callout: "<strong>Do not dismiss the outer leads as a different disease.</strong> Diffuse inversion across V1–V6 with I and aVL after resolved chest pain is still Wellens. The identical pattern also appears in apical hypertrophic cardiomyopathy and post-cardiac-arrest cerebral patterns: which is exactly why the history does the work.",
      checklist: [
        ["Is the inversion in V2–V3?", "Yes, always the core"],
        ["Does it reach V4–V6 and I/aVL?", "Yes, the extension variant"],
        ["Are the inferior leads spared?", "Yes, III and aVF flat"],
        ["Is there ST elevation or a Q wave?", "No"],
        ["Was there chest pain that has resolved?", "The history that makes the pattern mean Wellens"],
      ],
      depth: [
        ["Why the two variants differ", "Type B is defined by deep and symmetric inversion. How many leads it reaches depends on how much of the anterior and anterolateral wall is involved. The confined V1–V3 form is the commonly taught image; the extended form is documented in the same criteria."],
        ["What else looks like this", "Apical hypertrophic cardiomyopathy gives giant negative T waves with high voltage. Raised intracranial pressure gives broad, deep, widespread inversion. Both are diagnoses made with the clinical picture, not from the tracing alone."],
        ["Pseudonormalisation", "If the T waves invert in the anterior leads and then become upright and prominent, the artery may have re-occluded. Upright here is the dangerous sign."],
      ],
      quiz: [
        {
          stem: "Resolved chest pain. Deep symmetric T inversion in V1–V6, I and aVL. V2–V3 show no ST elevation. What is the most appropriate action?",
          options: [
            "Treat as anterior ischaemia and seek urgent cardiology review",
            "Discharge for outpatient echo",
            "Look for a normal variant and reassure",
            "Repeat ECG in a week",
          ],
          answer: 0,
          why: "LITFL's criteria allow the inversion to extend to V1–V6 including I and aVL. This is Wellens with anterolateral extension: critical LAD stenosis, and a contraindication to stress testing.",
        },
      ],
      src: [["WELLENS", "Pattern and significance"]],
      seeAlso: [["wellens", "Wellens confined to V2–V3"]],
    },

    /* ================================================ Bachmann bundle block */
    {
      id: "bachmann",
      spec: "bachmann",
      nav: "Bachmann bundle block",
      title: "Bachmann bundle block (interatrial block)",
      subtitle: "P ≥120 ms with a biphasic P in the inferior leads · Bayes syndrome substrate",
      group: "Atrial",
      blurb: "A P wave that splits in two because the left atrium is activated late.",
      leadOn: "II",
      what: [
        "<strong>Bachmann's bundle</strong> is the muscular bridge carrying activation from the right atrium to the left. When it blocks, the left atrium is depolarised late and from below, so in the inferior leads the P wave splits into an <strong>initial positive and a terminal negative deflection</strong>, with a total duration of 120 ms or more.",
        "This is <strong>advanced interatrial block</strong>. The clinical concern is not the P wave itself: it is that a delayed, disorganised left atrium predicts atrial fibrillation and cardioembolic stroke.",
      ],
      table: [
        ["P duration", "≥ 120 ms", "184 ms"],
        ["P in II", "Biphasic, positive then negative", "+1.2 / −1.6 mm"],
        ["P in III and aVF", "Also biphasic", "+1.0/−1.4, +1.1/−1.5 mm"],
        ["Terminal negative", "Often the larger deflection", "1.6 vs 1.2 mm"],
        ["QRS", "Narrow: this is an atrial finding", "92 ms"],
      ],
      callout: "<strong>Look at the P before you look at anything else.</strong> A wide, biphasic P in the inferior leads is easy to skim past because the QRS and T are unremarkable. It is a marker of atrial cardiopathy, and it matters when the patient has had a stroke or paroxysmal palpitations.",
      checklist: [
        ["Is the P wider than 120 ms (3 small squares)?", "Yes, measure it"],
        ["Is the terminal portion negative in II, III and aVF?", "Yes, the (+/−) pattern"],
        ["Is the negative part larger than the positive?", "Usually: that is 'advanced'"],
        ["Is the QRS narrow?", "Yes, otherwise this is a bundle branch block instead"],
        ["Is lead I biphasic too?", "No, it is an inferior-lead finding"],
      ],
      depth: [
        ["Why it is called a bundle 'block'", "Bachmann's bundle is not a nerve bundle. It is a band of atrial muscle. When conduction across it fails, the two atria activate one after the other instead of together, and the P wave shows the two events separately."],
        ["Bayes syndrome", "The combination of advanced interatrial block, atrial arrhythmia and cardioembolic risk is called Bayes syndrome. The P wave is the visible marker; the risk is the point."],
        ["Sourcing", "LITFL's P-wave page gives the biphasic P concept and the 120 ms duration rule. LITFL has no interatrial-block page, so the biphasic (+/−) inferior-lead criterion comes from the primary interatrial-block literature (Bayes de Luna et al)."],
      ],
      quiz: [
        {
          stem: "An older patient with a previous stroke has a narrow-complex ECG. The P wave in II, III and aVF is biphasic and 170 ms wide. What does this mean?",
          options: [
            "Advanced interatrial block: a marker of atrial cardiopathy and stroke risk",
            "Left atrial enlargement, nothing more",
            "A normal variant in the elderly",
            "First-degree AV block",
          ],
          answer: 0,
          why: "A P over 120 ms with a biphasic (+/−) morphology in the inferior leads is advanced interatrial block. In a patient with prior stroke this is the Bayes syndrome pattern, and it points to atrial arrhythmia as a plausible mechanism.",
        },
      ],
      src: [["P_WAVE", "Biphasic P, duration < 120 ms normal"], ["IAB", "Interatrial block criteria"]],
    },

    /* ========================================================== hyperkalaemia */
    {
      id: "hyperkalaemia",
      spec: "hyperkalaemia",
      nav: "Hyperkalaemia",
      title: "Hyperkalaemia",
      subtitle: "Tall tented T waves · broad QRS · flattened P",
      group: "Metabolic",
      blurb: "The ECG changes in a predictable order. Learn the sequence.",
      leadOn: "II",
      what: [
        "Potassium rises and repolarisation speeds up and becomes abnormal, producing <strong>tall, peaked, narrow-based T waves</strong>: often described as tented.",
        "As it worsens the changes progress: PR prolongation, then flattening and loss of the P wave, then QRS widening, and finally a sine wave and cardiac arrest.",
      ],
      table: [
        ["K⁺ roughly", "Change", "On this strip"],
        ["5.5–6.5", "Tall tented T, usually first in precordial leads", "T 0.85 mV in II"],
        ["6.5–7.5", "PR prolongs, P flattens", "P 0.06 mV, PR 200 ms"],
        ["7.5–8.5", "QRS widens, P disappears", "QRS 104 ms"],
        ["Above 8.5", "Sine wave, arrest", "Not shown"],
      ],
      callout: "<strong>The first change is the T wave, and it is easiest to miss.</strong> Tall peaked T waves are the earliest sign. By the time the QRS widens the patient is close to arrest and calcium is urgent.",
      checklist: [
        ["Are the T waves tall, peaked and narrow-based?", "Yes, 0.85 mV"],
        ["Is the T taller than the R wave in any lead?", "Check: a hallmark"],
        ["Are the P waves flattened or absent?", "Flattened, 0.06 mV"],
        ["Is the QRS widened?", "Yes, 104 ms and widening"],
        ["Is the patient on dialysis, ACE inhibitors or spironolactone?", "Always ask"],
      ],
      depth: [
        ["Why the T wave peaks", "Raised extracellular potassium accelerates repolarisation and makes it more uniform, producing a tall narrow T with a narrow base. The narrow base is what distinguishes it from the broad T of early repolarisation."],
        ["The sine wave is the last chance", "A sine wave pattern means the myocardium is barely conducting in an organised way. Cardiac arrest follows. Calcium chloride or gluconate buys time by stabilising the membrane, without lowering potassium."],
        ["ECG is a poor screening test", "A normal ECG does not exclude dangerous hyperkalaemia. Treat the potassium, not the ECG."],
      ],
      quiz: [
        {
          stem: "Tall peaked T waves, flattened P waves and a QRS of 110 ms in a dialysis patient. First drug?",
          options: ["Insulin and dextrose", "Calcium chloride or gluconate", "Salbutamol", "Sodium bicarbonate"],
          answer: 1,
          why: "With QRS widening the priority is myocardial stabilisation. Calcium acts within minutes to protect the membrane. Insulin and dextrose shift potassium but take longer.",
        },
      ],
      src: [["HYPERK", "Progressive changes"]],
    },

    /* ========================================================== hypokalaemia */
    {
      id: "hypokalaemia",
      spec: "hypokalaemia",
      nav: "Hypokalaemia",
      title: "Hypokalaemia",
      subtitle: "ST depression · flat T · prominent U waves",
      group: "Metabolic",
      blurb: "The U wave is the tell, and the QT prolongation is the danger.",
      leadOn: "V3",
      what: [
        "Low potassium slows repolarisation: the T wave flattens or inverts, the ST segment sags, and a <strong>U wave appears</strong> after the T wave.",
        "The apparent QT prolongation is usually the T and U waves merging. The real risk is torsades de pointes.",
      ],
      table: [
        ["T wave", "Flattened or inverted", "0.07 mV: nearly flat"],
        ["ST segment", "Depression", "Slight"],
        ["U wave", "Prominent, best seen V2–V3", "Present"],
        ["Apparent QT", "Prolonged (T–U fusion)", "460 ms"],
        ["Risk", "Torsades de pointes", "If severe or with drugs"],
      ],
      callout: "<strong>The U wave is the finding.</strong> A small positive deflection after the T wave in V2–V3 is the classic sign. QT measurement becomes unreliable because you cannot tell where T ends and U begins.",
      checklist: [
        ["Are the T waves flat or inverted?", "Yes"],
        ["Is there a U wave in V2–V3?", "Yes"],
        ["Is the apparent QT prolonged?", "Yes, 460 ms"],
        ["Is the patient on diuretics, or vomiting?", "Common causes"],
        ["Is magnesium normal?", "Low magnesium makes potassium correction fail"],
      ],
      depth: [
        ["Fix the magnesium too", "Hypokalaemia is often accompanied by hypomagnesaemia, and potassium will not correct until magnesium does. This is a common reason potassium replacement seems not to work."],
        ["The torsades link", "Prolonged repolarisation sets up early afterdepolarisations. Add a QT-prolonging drug or bradycardia and torsades can follow."],
      ],
      quiz: [
        {
          stem: "Flat T waves, a U wave in V3 and an apparent QT of 480 ms. What is the main danger?",
          options: ["Asystole", "Torsades de pointes", "Heart block", "Atrial fibrillation"],
          answer: 1,
          why: "Prolonged repolarisation from hypokalaemia predisposes to torsades de pointes.",
        },
      ],
      src: [["HYPOK", "Criteria"]],
    },

    /* =========================================================== hypothermia */
    {
      id: "hypothermia",
      spec: "hypothermia",
      nav: "Hypothermia",
      title: "Hypothermia and Osborn waves",
      subtitle: "J-point elevation notch · bradycardia · long QT",
      group: "Metabolic",
      blurb: "The Osborn wave is the named sign. Bradycardia is the practical problem.",
      leadOn: "II",
      what: [
        "Cooling produces a <strong>positive deflection at the junction of the QRS and ST segment</strong>, the Osborn wave, or J wave, in addition to bradycardia and QT prolongation.",
        "The Osborn wave is best seen in the inferior and lateral leads. It is not specific to hypothermia, but in the right context it is strongly suggestive.",
      ],
      table: [
        ["Osborn (J) wave", "Positive notch at the QRS–ST junction", "Present"],
        ["Rate", "Bradycardia", "46 bpm"],
        ["QT", "Prolonged", "480 ms"],
        ["Other", "Shivering, then loss of shivering as it worsens", "Not available"],
        ["Risk", "VF, especially with rough handling", "Handle gently"],
      ],
      callout: "<strong>Handle the patient gently.</strong> A cold myocardium is irritable, and rough movement can precipitate ventricular fibrillation. That is why hypothermic patients are immobilised and moved carefully.",
      checklist: [
        ["Is there a J-point notch (Osborn wave)?", "Yes"],
        ["Is the patient bradycardic?", "Yes, 46 bpm"],
        ["Is the QT prolonged?", "Yes, 480 ms"],
        ["What is the core temperature?", "Measure it: the ECG does not grade severity"],
        ["Is the patient still shivering?", "Loss of shivering means more severe hypothermia"],
      ],
      depth: [
        ["Not dead until warm and dead", "Severe hypothermia can produce an ECG that looks like asystole or a very slow rhythm with an apparently lifeless patient who can still recover. Prolonged resuscitation with rewarming is appropriate."],
        ["Why the J point notches", "The transmural temperature gradient across the myocardium alters the boundary currents at the end of depolarisation, producing the characteristic notch."],
      ],
      quiz: [
        {
          stem: "A patient found in a cold environment at 28°C has bradycardia at 40 bpm with notched J points. What is the handling priority?",
          options: [
            "Rapid active movement to warm them",
            "Gentle handling: rough movement can trigger VF",
            "Immediate defibrillation",
            "Warm fluids only",
          ],
          answer: 1,
          why: "The hypothermic myocardium is irritable. Rough handling can precipitate ventricular fibrillation.",
        },
      ],
      src: [["HYPOTHERMIA", "Osborn waves"]],
    },

    /* ============================================================== digoxin */
    {
      id: "digoxin",
      spec: "digoxin",
      nav: "Digoxin effect",
      title: "Digoxin effect and toxicity",
      subtitle: "Scooped ST depression · short QT · any arrhythmia",
      group: "Drugs and toxins",
      blurb: "The ST change is the cosmetic part. The arrhythmia is the danger.",
      leadOn: "V5",
      what: [
        "Digoxin produces a characteristic <strong>scooped, downsloping ST depression</strong>, the \"reverse tick\", along with a short QT and flattened T waves. This is the <em>effect</em>, and it can occur at therapeutic levels.",
        "Toxicity is a different matter: it can produce <strong>almost any arrhythmia</strong>, classically atrial tachycardia with block, bidirectional VT, or bradyarrhythmias.",
      ],
      table: [
        ["ST segment", "Scooped, downsloping (\"reverse tick\")", "Present"],
        ["QT", "Shortened", "360 ms"],
        ["T wave", "Flattened", "0.10 mV"],
        ["Effect vs toxicity", "Effect at therapeutic level; toxicity is arrhythmia", "Effect shown here"],
        ["Classic toxicity", "AT with block, bidirectional VT, bradyarrhythmia", "Learn the list"],
      ],
      callout: "<strong>Never diagnose toxicity from the ST segment.</strong> The scooped ST is a pharmacological effect that can be present at normal levels. Toxicity is a clinical and arrhythmic diagnosis.",
      checklist: [
        ["Is there scooped ST depression?", "Yes, the reverse tick"],
        ["Is the QT short?", "Yes, 360 ms"],
        ["Is there any arrhythmia?", "That is what makes it toxicity"],
        ["Are there symptoms? (nausea, visual change, confusion)", "Ask specifically"],
        ["Renal function and potassium?", "Both determine toxicity risk"],
      ],
      depth: [
        ["Hypokalaemia potentiates digoxin", "Low potassium increases digoxin binding at the sodium-potassium ATPase, so toxicity can occur at a therapeutic level. Always check potassium."],
        ["Bidirectional VT", "Alternating QRS axis beat to beat is classic for severe digoxin toxicity and is a genuine emergency."],
        ["Renal impairment is the usual cause", "Digoxin is renally cleared, so a creatinine rise can tip a stable patient into toxicity."],
      ],
      quiz: [
        {
          stem: "Scooped ST depression in a patient on digoxin at a therapeutic level with no symptoms. Does this mean toxicity?",
          options: [
            "Yes, stop the drug",
            "No, this is the digoxin effect and can occur at therapeutic levels",
            "Yes, give digoxin antibody",
            "It means the dose must be halved",
          ],
          answer: 1,
          why: "The scooped ST is a pharmacological effect, not proof of toxicity. Toxicity is diagnosed on arrhythmia and clinical features.",
        },
      ],
      src: [["DIGOXIN", "Effect versus toxicity"]],
    },

    /* ========================================================= pericarditis */
    {
      id: "pericarditis",
      spec: "pericarditis",
      nav: "Pericarditis",
      title: "Pericarditis",
      subtitle: "Widespread concave ST elevation · PR depression · aVR reciprocal",
      group: "Ischaemia",
      blurb: "The differential that matters most against STEMI.",
      leadOn: "II",
      what: [
        "<strong>Widespread</strong> concave ST elevation across most leads, with <strong>PR depression</strong>, and reciprocal change confined to aVR and V1.",
        "The key discriminator from STEMI is distribution: pericarditis is diffuse because it affects the whole pericardium, while infarction follows a coronary territory.",
      ],
      table: [
        ["ST elevation", "Widespread, concave, most leads", "7 leads elevated"],
        ["Reciprocal change", "Only aVR and V1", "aVR −0.17 mV"],
        ["PR segment", "Depressed", "Present"],
        ["QRS", "No Q waves, no loss of R", "84 ms"],
        ["Distribution", "Diffuse, not territorial", "The discriminator"],
      ],
      callout: "<strong>Diffuse versus territorial.</strong> STEMI elevates what one artery supplies and depresses the opposite wall. Pericarditis elevates almost everything and depresses only aVR and V1. That pattern difference is your main tool.",
      checklist: [
        ["Is the elevation widespread rather than territorial?", "Yes, 7 leads"],
        ["Is the shape concave rather than convex?", "Yes"],
        ["Is PR depression present?", "Yes"],
        ["Is aVR reciprocal?", "Yes"],
        ["Are there Q waves?", "No, that would favour infarct"],
      ],
      depth: [
        ["Why aVR is reciprocal", "Pericardial inflammation produces an injury current towards the epicardium everywhere, so the lead looking from the right shoulder sees the opposite: depression rather than elevation."],
        ["The stages", "Pericarditis evolves: widespread elevation, then normalisation, then T inversion, then resolution. Finding a single ECG does not exclude it."],
        ["Troponin and risk", "Pericarditis can raise troponin through myocardial involvement, so a positive troponin does not rule it out: distribution is more reliable than the troponin."],
      ],
      quiz: [
        {
          stem: "ST elevation in I, II, aVF, V3–V6 with PR depression and depression in aVR. STEMI or pericarditis?",
          options: ["Inferior STEMI", "Pericarditis", "Anterior STEMI", "Lateral STEMI"],
          answer: 1,
          why: "Widespread concave elevation with PR depression and reciprocal change confined to aVR is pericarditis. No coronary territory covers this distribution.",
        },
      ],
      src: [["PERICARDITIS", "Criteria"]],
    },
    /* ============================================================= posterior */
    {
      id: "posterior",
      spec: "posterior",
      nav: "Posterior MI",
      title: "Posterior myocardial infarction",
      subtitle: "Horizontal ST depression V1–V3 · tall broad R · upright T",
      group: "Ischaemia",
      blurb: "You cannot see the posterior wall. You see it mirrored, and the mirror is easy to miss.",
      leadOn: "V2",
      what: [
        "V1–V3 do not look at the posterior wall from the front. They look at its <strong>back</strong>, so every injury change is inverted. ST elevation becomes <strong>ST depression</strong>, the Q wave becomes a <strong>tall broad R</strong>, and terminal T inversion becomes an <strong>upright T</strong>.",
        "This is why posterior MI is missed. There is no ST elevation to see. What you get is horizontal depression in V1–V3 in a patient with ischaemic symptoms, and if you read that as anterior ischaemia you have the territory exactly backwards.",
      ],
      table: [
        ["ST segment V1–V3", "Horizontal depression", "V2 −2.0 mm"],
        ["R wave V2", "Tall, broad, R/S &gt; 1", "R/S 1.73"],
        ["T wave V1–V3", "Upright", "V2 +0.25 mV"],
        ["Limb leads", "No ST elevation: this is not a frontal injury", "All 0.0 mm"],
        ["Confirmed by", "ST elevation and Q waves in V7–V9", "Only 0.5 mm needed"],
      ],
      callout: "<strong>Only 0.5 mm.</strong> The threshold for posterior MI on V7–V9 is half a millimetre, because the posterior leads sit further from the heart and see less voltage. Do not wait for a dramatic elevation on those leads.",
      checklist: [
        ["Is there horizontal (not downsloping) ST depression in V1–V3?", "Required"],
        ["Is the R wave in V2 dominant (R/S &gt; 1)?", "Required"],
        ["Is the T wave upright rather than inverted?", "Required: inverted T argues against"],
        ["Is there an inferior or lateral infarct as well?", "Look: posterior extension accompanies 15–20%"],
        ["Have posterior leads V7–V9 been applied?", "Confirms the diagnosis"],
      ],
      depth: [
        ["Why it is missed", "Posterior MI accompanies 15–20% of STEMIs, usually with an inferior or lateral infarct. Isolated posterior MI is only 5–10% of infarcts, and because it has no ST elevation it is the one people send home."],
        ["The flip test", "Take the V2 complex and turn it upside down. If the result looks like a STEMI, you are looking at a posterior infarct. That is the reciprocal relationship drawn out literally."],
        ["Why it matters for the patient", "Posterior extension means a much larger area of myocardium is infarcted, with more left ventricular dysfunction and higher mortality. Always look for it in an inferior or lateral infarct."],
      ],
      quiz: [
        {
          stem: "A 62-year-old with chest pain has horizontal ST depression in V1–V3, a tall dominant R in V2, and upright T waves in V2–V3. What is happening?",
          options: ["Anterior ischaemia", "Posterior myocardial infarction", "Normal variant", "Left ventricular hypertrophy"],
          answer: 1,
          why: "Horizontal depression with a dominant R and upright T in V1–V3 is the mirror image of an anterior STEMI. The depression is the reciprocal of posterior ST elevation, and the tall R is the reciprocal of a Q wave.",
        },
      ],
      src: [["POSTERIOR", "Criteria and interpretation"]],
    },

    /* ============================================================ RV infarct */
    {
      id: "rv-infarct",
      spec: "rvInfarct",
      nav: "RV infarction",
      title: "Right ventricular infarction",
      subtitle: "ST elevation V1 · III &gt; II · V1 above V2",
      group: "Ischaemia",
      blurb: "Complicates up to 40% of inferior STEMIs. It changes what you do in the back of the ambulance.",
      leadOn: "III",
      what: [
        "The right ventricle is thin-walled and usually survives occlusion better than the left, but when it is infarcted the patient becomes <strong>preload-dependent</strong>. That single fact changes management: they need fluid, and they will crash if you give nitrates.",
        "V1 is the only standard lead that looks squarely at the right ventricle, which is why ST elevation there matters. Lead III faces further right than lead II, so <strong>STE III &gt; STE II</strong> suggests RV involvement on top of an inferior infarct.",
      ],
      table: [
        ["ST elevation V1", "Suggests RV injury", "+1.9 mm"],
        ["V1 versus V2", "V1 elevation exceeding V2 is highly specific", "V1 +1.9 vs V2 +0.2 mm"],
        ["III versus II", "STE III &gt; STE II", "III +0.8 vs II +0.7 mm"],
        ["Inferior injury", "Present in almost all cases", "II, III, aVF elevated"],
        ["Confirmed by", "V4R elevation (sens 88%, spec 78%)", "Right-sided leads"],
      ],
      callout: "<strong>Avoid nitrates.</strong> An RV infarct is preload-dependent. Nitrates drop preload and can produce profound hypotension. Give fluid boluses instead, and maintain rate and AV synchrony: the atrium is doing more work than usual here.",
      checklist: [
        ["Is there an inferior STEMI to begin with?", "Look for it first: RV infarct rarely occurs alone"],
        ["Is ST elevation in III greater than in II?", "Suggests RV involvement"],
        ["Is V1 elevated more than V2?", "Highly specific combination"],
        ["Have right-sided leads (V4R) been applied?", "Confirms: V4R is usually sufficient"],
        ["Are the lungs clear with distended neck veins?", "Classic picture"],
        ["Have nitrates been withheld?", "Critical: preload dependent"],
      ],
      depth: [
        ["Why the lungs are clear", "The right ventricle fails to pump, so the lungs are not congested. Instead blood backs up into the venous system: distended neck veins, Kussmaul sign, hypotension. Clear lungs with shock is the giveaway."],
        ["Why the ECG can be normal later", "RV infarct changes are often transient: around half resolve within ten hours. A normal ECG taken late does not exclude it."],
        ["Mortality", "From the thrombolytic era: inferior MI alone 6.3% mortality, inferior MI with RV infarction 17%. The relative risk is 2.6, which is why it is worth actively looking for."],
      ],
      quiz: [
        {
          stem: "Inferior STEMI with ST elevation in III greater than II, V1 elevated more than V2, clear lungs and a systolic BP of 82. What do you do first?",
          options: ["Give sublingual GTN", "Give a fluid bolus and avoid nitrates", "Give frusemide", "Start a nitrate infusion"],
          answer: 1,
          why: "These findings indicate right ventricular infarction. The RV is preload-dependent, so nitrates and diuretics will drop the blood pressure further. Fluid boluses (if CVP is not already high) plus avoidance of nitrates is the management.",
        },
      ],
      src: [["RVINFARCT", "ECG findings and management"]],
    },

    /* ======================================================== hypercalcaemia */
    {
      id: "hypercalcaemia",
      spec: "hypercalcaemia",
      nav: "Hypercalcaemia",
      title: "Hypercalcaemia",
      subtitle: "Short QT · Osborn waves when severe",
      group: "Metabolic",
      blurb: "The QT shortens. Everything else you were taught is a severe-case curiosity.",
      leadOn: "II",
      what: [
        "The main ECG abnormality in hypercalcaemia is <strong>shortening of the QT interval</strong>. The ST segment is shortened, which brings the T wave early, and the total QT can fall well under 300 ms.",
        "In severe hypercalcaemia, above about 3.4 mmol/L, <strong>Osborn waves</strong> (J waves) appear, and the QRS can become bizarre. Ventricular irritability and VF arrest have been reported at extreme levels.",
      ],
      table: [
        ["QT interval", "Shortened", "260 ms"],
        ["QTc", "Short for the rate", "Under 400 ms"],
        ["Osborn (J) wave", "Severe cases only", "Present"],
        ["PR interval", "Normal or slightly short", "150 ms"],
        ["QRS", "Normal unless severe", "84 ms"],
      ],
      callout: "<strong>A short QT is easy to miss because it looks normal.</strong> You are not looking for a wave that is present, you are looking for a space that is absent. If the T wave seems to start immediately after the QRS, measure the QT.",
      checklist: [
        ["Is the QT shorter than you expect?", "Measure it: under 350 ms is suspicious"],
        ["Is the QT short relative to the rate (QTc under 400)?", "Yes"],
        ["Is there a J-point notch (Osborn wave)?", "Seen when severe"],
        ["Is the calcium actually measured?", "The ECG is suggestive, the biochemistry is diagnostic"],
        ["Consider causes", "Hyperparathyroidism, myeloma, bony metastases, malignancy"],
      ],
      depth: [
        ["Why the QT shortens", "Calcium drives the plateau phase of the action potential. More extracellular calcium shortens the plateau, so repolarisation finishes sooner and the QT falls. It is the mirror image of hypocalcaemia, which lengthens it."],
        ["Osborn waves are not specific", "They are classically taught as hypothermia, but severe hypercalcaemia produces them too. A J wave in a warm patient should make you check the calcium."],
        ["Severity thresholds", "Normal corrected calcium 2.1–2.6 mmol/L. Mild 2.7–2.9, moderate 3.0–3.4, severe above 3.4. ECG changes track severity."],
      ],
      quiz: [
        {
          stem: "A patient with known myeloma has an ECG showing a QT of 260 ms and a notch at the end of the QRS in V1. What electrolyte problem fits?",
          options: ["Hyperkalaemia", "Hypocalcaemia", "Hypercalcaemia", "Hypokalaemia"],
          answer: 2,
          why: "A shortened QT with a J-point notch (Osborn wave) and a history of myeloma points to hypercalcaemia. Hypocalcaemia lengthens the QT; the other electrolytes affect T-wave shape and QRS width rather than shortening the QT.",
        },
      ],
      src: [["HYPERCA", "QT shortening and severity"], ["OSBORN", "J waves"], ["QT", "Measurement"]],
    },

    /* ================================================================== TCA */
    {
      id: "tca",
      spec: "tca",
      nav: "TCA overdose",
      title: "Tricyclic overdose and sodium channel blockade",
      subtitle: "Wide QRS · terminal R in aVR · sinus tachycardia",
      group: "Drugs and toxins",
      blurb: "The ECG is the bedside test. QRS width predicts seizures and ventricular arrhythmia.",
      leadOn: "aVR",
      what: [
        "Tricyclics block the cardiac fast sodium channel. That slows intraventricular conduction, so the <strong>QRS widens</strong>, and because the right bundle is more susceptible the terminal delay points rightwards: producing a <strong>dominant terminal R wave in aVR</strong>.",
        "They also block muscarinic receptors, which gives <strong>sinus tachycardia</strong>, and potassium channels, which prolongs the QT. Seizures and ventricular dysrhythmias are the things that kill people.",
      ],
      table: [
        ["QRS", "&gt; 100 ms", "145 ms"],
        ["aVR terminal R", "&gt; 3 mm, or R/S &gt; 0.7", "R 5.6 mm, R/S 0.75"],
        ["Rate", "Sinus tachycardia", "118 bpm"],
        ["QT", "Prolonged", "400 ms"],
        ["QRS &gt; 100 ms", "Predicts seizures", "Threshold crossed"],
        ["QRS &gt; 160 ms", "Predicts ventricular arrhythmia", "Not yet"],
      ],
      callout: "<strong>The QRS width is the number that matters.</strong> Under 100 ms is reassuring. Over 100 ms predicts seizures. Over 160 ms predicts ventricular arrhythmia. Sodium bicarbonate is the treatment, and the QRS narrowing as you give it is your evidence that it is working.",
      checklist: [
        ["Is the QRS over 100 ms in lead II?", "Primary criterion"],
        ["Is there a terminal R wave in aVR over 3 mm?", "Highly suggestive"],
        ["Is the R/S ratio in aVR greater than 0.7?", "Criterion met at 0.75"],
        ["Is there sinus tachycardia?", "Anticholinergic effect"],
        ["Was an ECG taken in a deliberate self-poisoning?", "Should be routine: it screens for this"],
        ["Avoid Ia and Ic antiarrhythmics", "They worsen the block"],
      ],
      depth: [
        ["Why aVR specifically", "The right-sided conducting system is more vulnerable to sodium channel blockade, so the terminal delay of the QRS points to the right, towards aVR. That is why a dominant R in aVR is such a good sign of sodium channel blockade."],
        ["What else blocks sodium channels", "Type Ia (quinidine, procainamide) and Ic (flecainide) antiarrhythmics, local anaesthetics (bupivacaine, ropivacaine), antimalarials (chloroquine, hydroxychloroquine), carbamazepine, propranolol, quinine. The pattern is the same."],
        ["Treatment", "IV sodium bicarbonate, hyperventilate to pH 7.50–7.55, benzodiazepines for seizures, crystalloid for hypotension. Avoid procainamide, flecainide, beta-blockers and amiodarone."],
      ],
      quiz: [
        {
          stem: "A patient who took an unknown overdose has sinus tachycardia at 118, a QRS of 145 ms in lead II, and a terminal R wave of 5 mm in aVR. What is the diagnosis and first treatment?",
          options: ["SVT, give adenosine", "Tricyclic overdose, give sodium bicarbonate", "Hyperkalaemia, give calcium", "VT, give amiodarone"],
          answer: 1,
          why: "The combination of wide QRS, dominant terminal R in aVR and sinus tachycardia is sodium channel blockade, most commonly tricyclics. Sodium bicarbonate is the treatment. Amiodarone and class Ic antiarrhythmics would worsen the conduction delay.",
        },
      ],
      src: [["TCA", "ECG features and QRS thresholds"]],
    },

    /* ================================================================== WPW */
    {
      id: "wpw",
      spec: "wpw",
      nav: "WPW",
      title: "Wolff-Parkinson-White and pre-excitation",
      subtitle: "Short PR · delta wave · wide QRS",
      group: "Conduction",
      blurb: "An extra pathway between atrium and ventricle. In sinus rhythm it is a slur; in AF it is a killer.",
      leadOn: "II",
      what: [
        "An accessory pathway conducts from atrium to ventricle without passing through the AV node, so part of the ventricle is activated <strong>early</strong>. That early, slow cell-to-cell activation is the <strong>delta wave</strong>: the slurred initial upstroke of the QRS.",
        "Because the pathway bypasses the AV node, the <strong>PR interval is short</strong> (under 120 ms) and the QRS is wide (over 110 ms), but not as wide as a bundle branch block. ST and T changes are discordant to the QRS.",
      ],
      table: [
        ["PR interval", "&lt; 120 ms", "100 ms"],
        ["Delta wave", "Slurred initial upstroke", "Present"],
        ["QRS", "&gt; 110 ms, less than a BBB", "130 ms"],
        ["ST / T", "Discordant to the main QRS", "II T −0.22"],
        ["Pseudo-infarction", "Up to 70%: pseudo-Q or tall R V1–V3", "Look for it"],
      ],
      callout: "<strong>Why it matters.</strong> If this patient goes into atrial fibrillation, the accessory pathway can conduct to the ventricle at up to 300 bpm and degenerate into VF. AV-blocking drugs are the dangerous choice in pre-excited AF: they block the node and funnel everything down the pathway.",
      checklist: [
        ["Is the PR interval under 120 ms?", "Required"],
        ["Is there a slurred upstroke (delta wave)?", "The defining feature"],
        ["Is the QRS over 110 ms?", "Supporting"],
        ["Are there pseudo-Q waves mimicking infarct?", "Up to 70% of cases"],
        ["Is the patient in AF with a wide irregular tachycardia?", "Pre-excited AF: do not use AV nodal blockers"],
      ],
      depth: [
        ["Left versus right pathway", "Left-sided pathways produce a positive delta in I and a negative one in V1. Right-sided pathways do the opposite. The axis of the delta wave tells you roughly where the pathway is."],
        ["Why pseudo-infarction happens", "A negatively deflected delta wave in the inferior or anterior leads looks exactly like a Q wave. Prominent R waves in V1–V3 look like posterior infarction. This is why WPW is a classic cause of mistaken infarct calls."],
        ["In pre-excited AF", "The ECG shows a wide, irregular, very fast tachycardia. Use procainamide, or synchronised cardioversion if unstable. Avoid digoxin, verapamil, diltiazem and adenosine."],
      ],
      quiz: [
        {
          stem: "PR 100 ms, slurred upstroke of the QRS, QRS 130 ms, discordant T waves. What is this?",
          options: ["Left bundle branch block", "WPW pre-excitation", "Hyperkalaemia", "Normal variant"],
          answer: 1,
          why: "A short PR with a slurred upstroke (delta wave) is pre-excitation. LBBB also widens the QRS but has a normal or long PR and no delta wave.",
        },
      ],
      src: [["WPW", "Criteria and pathophysiology"]],
    },

    /* ============================================================= De Winter */
    {
      id: "de-winter",
      spec: "deWinter",
      nav: "De Winter T waves",
      title: "De Winter T waves",
      subtitle: "Upsloping ST depression · tall symmetric T · aVR elevation",
      group: "Ischaemia",
      blurb: "An anterior STEMI equivalent with no ST elevation. Being unfamiliar with it delays reperfusion.",
      leadOn: "V3",
      what: [
        "De Winter is an <strong>anterior STEMI equivalent</strong>: it means occlusion of the LAD, and the patient needs immediate reperfusion. The trap is that it has <strong>no ST elevation</strong>, so it fails the usual STEMI criterion.",
        "What you see instead is <strong>upsloping ST depression</strong> at the J point followed by a <strong>tall, prominent, symmetrical T wave</strong> in the precordial leads, with reciprocal ST elevation in aVR. It is seen in about 2% of acute LAD occlusions.",
      ],
      table: [
        ["Precordial ST", "Upsloping depression &gt; 1 mm at J point", "V3 −1.6 mm"],
        ["Precordial T", "Tall, prominent, symmetrical", "V3 +0.69 mV"],
        ["Precordial ST elevation", "Absent: this is the point", "Max −0.3 mm"],
        ["aVR", "Reciprocal elevation 0.5–1 mm", "+1.0 mm"],
        ["Evolution", "May precede or follow a classic anterior STEMI", "Not static"],
      ],
      callout: "<strong>This is an occlusion, not ischaemia.</strong> Familiarity with de Winter is the difference between activating the cath lab and sending the patient to the waiting room with a diagnosis of 'non-specific ST changes'. It looks like ischaemia and behaves like a STEMI.",
      checklist: [
        ["Is there upsloping ST depression at the J point in V2–V4?", "&gt; 1 mm"],
        ["Are the precordial T waves tall and symmetrical?", "Prominent"],
        ["Is there any precordial ST elevation?", "There should be none"],
        ["Is aVR elevated by 0.5–1 mm?", "Reciprocal"],
        ["Has the cath lab been activated?", "This is an occlusion equivalent"],
      ],
      depth: [
        ["The history", "First described by William Dressler in 1947 as high T waves without ST elevation in early infarction, then named after Robbert de Winter after his 2008 case series in the New England Journal of Medicine."],
        ["Why it happens", "The tall T waves are thought to reflect hyperacute ischaemia with loss of the normal ST-T transition, while the upsloping depression represents subendocardial injury current. The mechanism is still debated, but the clinical meaning is not."],
        ["It is not static", "Early reports described the pattern as unchanged until the artery was opened. Cases have since been reported evolving into and out of classic anterior STEMI, so repeat the ECG."],
      ],
      quiz: [
        {
          stem: "Chest pain, upsloping ST depression of 1.5 mm at the J point in V3 and V4, tall symmetrical T waves, no ST elevation anywhere in the precordials, aVR elevated 1 mm. What do you do?",
          options: ["Treat as non-specific changes and observe", "Activate the cath lab: this is a de Winter occlusion equivalent", "Repeat the ECG in 6 hours", "Give GTN and discharge if pain free"],
          answer: 1,
          why: "Upsloping ST depression with tall symmetrical precordial T waves and reciprocal aVR elevation is the de Winter pattern, an anterior STEMI equivalent caused by LAD occlusion. It needs immediate reperfusion despite containing no ST elevation.",
        },
      ],
      src: [["DEWINTER", "Criteria and significance"], ["ANTERIOR", "Territory it represents"]],
    },

    /* ============================================================= Sgarbossa */
    {
      id: "sgarbossa",
      spec: "sgarbossa",
      nav: "Sgarbossa in LBBB",
      title: "Sgarbossa criteria: infarction in the presence of LBBB",
      subtitle: "Concordant ST change · excessive discordance",
      group: "Ischaemia",
      blurb: "How to tell real infarction from the expected weirdness of a bundle branch block.",
      leadOn: "I",
      what: [
        "In LBBB the ST segment normally moves <strong>opposite</strong> to the QRS: that is appropriate discordance. So you cannot apply ordinary ST criteria, and you cannot dismiss every ST change as 'just the block' either.",
        "Sgarbossa's insight was to look for change in the <strong>same direction</strong> as the QRS, which the block should never produce. Concordant ST elevation over 1 mm scores 5. Concordant ST depression over 1 mm in V1–V3 scores 3. A score of 3 or more has 90% specificity for infarction.",
      ],
      table: [
        ["Concordant ST elevation &gt; 1 mm", "Where QRS is positive: scores 5", "I, aVL, V5, V6 elevated"],
        ["Concordant ST depression &gt; 1 mm", "In V1–V3: scores 3", "Not present here"],
        ["Excessively discordant STE", "Modified: ST/S ratio &lt; −0.25: scores 2", "Smith modification"],
        ["Total score", "≥ 3 is 90% specific for MI", "Score 5"],
        ["QRS", "Still an LBBB", "160 ms"],
      ],
      callout: "<strong>Specific, not sensitive.</strong> Sgarbossa is good at ruling infarction in and poor at ruling it out. A score of zero does not mean the patient is not having an infarct: it means these particular criteria are not met. Clinical context still governs.",
      checklist: [
        ["Is the QRS genuinely wide (≥ 120 ms) with LBBB morphology?", "160 ms"],
        ["Is any ST elevation concordant with a positive QRS?", "Scores 5"],
        ["Is there concordant ST depression in V1–V3?", "Scores 3"],
        ["Is the discordant elevation disproportionate (ST/S &lt; −0.25)?", "Smith-modified, scores 2"],
        ["Is the total 3 or more?", "90% specific for infarction"],
        ["Does a score of 0 exclude infarct?", "No, it is specific, not sensitive"],
      ],
      depth: [
        ["Concordant versus discordant", "Discordant means the ST moves opposite the QRS, which LBBB does normally. Concordant means it moves the same way, which the block should never do: that is the manufactured sign of real injury."],
        ["The Smith modification", "Sgarbossa's third criterion required 5 mm of absolute discordant elevation, which was too strict. Smith replaced it with a proportion: ST elevation exceeding 25% of the preceding S wave depth. That improved sensitivity without losing specificity."],
        ["Why this is worth knowing prehospital", "LBBB is common in the patients who have infarcts. Being unable to assess for STEMI in those patients means missing a large, treatable territory. Sgarbossa gives you a defensible way to act."],
      ],
      quiz: [
        {
          stem: "An LBBB with 1.5 mm of ST elevation in lead I, where the QRS is dominantly positive. What does this mean?",
          options: ["Expected discordance: ignore it", "Concordant ST elevation, Sgarbossa score 5, suspicious for infarction", "Artifact from the wide QRS", "Insufficient information"],
          answer: 1,
          why: "In LBBB the ST segment should be discordant, moving opposite the QRS. Concordant elevation over 1 mm where the QRS is positive is the first Sgarbossa criterion, scoring 5: enough on its own to exceed the score of 3 that gives 90% specificity for infarction.",
        },
      ],
      src: [["SGARBOSSA", "The criteria and their scores"], ["LBBB", "Underlying morphology"]],
    },

    /* ================================================================ paced */
    {
      id: "paced",
      spec: "paced",
      nav: "Paced rhythm",
      title: "Ventricular paced rhythm",
      subtitle: "Pacing spike · broad LBBB-like QRS · discordant ST",
      group: "Devices",
      blurb: "A spike, then a wide complex that is not a bundle branch block.",
      leadOn: "V1",
      what: [
        "A ventricular pacemaker fires a stimulus, which appears as a <strong>narrow vertical spike</strong>, immediately followed by a <strong>broad QRS</strong>. The lead is usually in the right ventricular apex, so the right ventricle depolarises first and the complex looks like an LBBB: broad, with a deep S in V1–V3.",
        "ST and T waves are <strong>discordant</strong> to the QRS, exactly as in LBBB, and for the same reason. That means the ordinary ST criteria do not apply, and Sgarbossa-type reasoning does.",
      ],
      table: [
        ["Pacing spike", "Narrow, immediately before the QRS", "Present"],
        ["QRS", "Broad, ≥ 120 ms", "155 ms"],
        ["Morphology", "LBBB-like (RV apical lead)", "Dominant R in I, aVL"],
        ["V1–V3", "Deep S waves", "S −0.22 to −0.29"],
        ["Preceding P wave", "Absent in VVI", "No P wave"],
        ["ST / T", "Discordant: do not apply normal criteria", "Consistent"],
      ],
      callout: "<strong>Spike, then wide.</strong> If you see a wide complex and are unsure whether it is a bundle branch block or a paced beat, look for the spike. It is narrow enough to be easy to miss at normal sweep speed and impossible to miss when you are looking for it.",
      checklist: [
        ["Is there a narrow pacing spike before the QRS?", "The defining feature"],
        ["Is the QRS broad (≥ 120 ms)?", "155 ms"],
        ["Is the morphology LBBB-like?", "Dominant R in I and aVL, deep S in V1–V3"],
        ["Is there a P wave before each paced complex?", "Absent in VVI, present in DDD"],
        ["Is the rate appropriate to the programmed rate?", "A paced rate at the lower limit is normal"],
        ["Have you looked for failure to capture or sense?", "Spike without a complex, or pacing when it should be inhibited"],
      ],
      depth: [
        ["The pacing code", "First letter is the chamber paced, second the chamber sensed, third the response (T for trigger, I for inhibit). VVI paces and senses the ventricle and inhibits on sensing: used when the atrium is in chronic AF. DDD paces and senses both, and is the commonest mode."],
        ["Failure to capture", "A spike with no QRS following means the stimulus did not depolarise the myocardium: lead displacement, fibrosis, or a dying battery. This is a finding, not an artefact."],
        ["Magnet mode", "A magnet puts most pacemakers into asynchronous pacing (AOO, VOO or DOO), pacing at a fixed rate regardless of native activity. On the ECG that looks like pacing without regard to the underlying rhythm."],
      ],
      quiz: [
        {
          stem: "A narrow vertical spike immediately precedes a broad QRS with a deep S in V1 and a dominant R in I. No P waves are visible. What is this?",
          options: ["Left bundle branch block", "Ventricular paced rhythm (VVI)", "Ventricular tachycardia", "WPW"],
          answer: 1,
          why: "The narrow spike before a broad LBBB-like complex identifies a paced ventricular beat. LBBB and VT do not produce a pacing spike. No P waves suggests VVI pacing, which is used when the atrium is in chronic fibrillation.",
        },
      ],
      src: [["PACED", "Pacing modes and normal patterns"], ["LBBB", "Why the complex looks like a block"]],
    },

    /* ======================================================= hypocalcaemia */
    {
      id: "hypocalcaemia",
      spec: "hypocalcaemia",
      nav: "Hypocalcaemia",
      title: "Hypocalcaemia",
      subtitle: "Long QT from a long ST segment · T wave unchanged",
      group: "Metabolic",
      blurb: "The mirror of hypercalcaemia. The QT lengthens, but not because the T got wider.",
      leadOn: "II",
      what: [
        "Hypocalcaemia prolongs the QT interval by lengthening the <strong>ST segment</strong>, not the T wave. The T wave itself looks normal: that is the whole trick of recognising it.",
        "So you are not looking for an abnormal wave, you are looking for a <strong>long flat gap</strong> between the end of the QRS and the start of a perfectly ordinary T wave.",
      ],
      table: [
        ["QT", "Prolonged", "500 ms"],
        ["QTc", "Prolonged for the rate", "Over 440 ms"],
        ["ST segment", "Lengthened: this is the mechanism", "The long flat part"],
        ["T wave", "Normal shape and height", "Unchanged"],
        ["QRS", "Normal", "84 ms"],
      ],
      callout: "<strong>Position of the T wave is the clue.</strong> In hypokalaemia the QT looks long because a U wave fuses with the T. In hypocalcaemia it looks long because there is genuinely nothing happening for an extra 100 ms. Measure from QRS onset to T end and look at what fills the space.",
      checklist: [
        ["Is the QT prolonged?", "500 ms"],
        ["Is the T wave normal in shape and height?", "Yes, key discriminator"],
        ["Is the ST segment flat and long?", "Yes"],
        ["Is there a U wave fusing with the T?", "If yes, think hypokalaemia instead"],
        ["Has calcium been measured?", "The ECG suggests, the biochemistry confirms"],
      ],
      depth: [
        ["Why calcium lengthens the QT", "Calcium drives the plateau phase of the action potential. Less extracellular calcium lengthens the plateau, so repolarisation takes longer and the QT falls late. Hypercalcaemia does the exact opposite."],
        ["Symptoms", "Neuromuscular excitability, carpopedal spasm, tetany, Chvostek and Trousseau signs, and seizures. The ECG change precedes symptoms in many patients, which is why it is worth looking for."],
        ["Causes", "Hypoparathyroidism, vitamin D deficiency, acute pancreatitis, hyperphosphataemia, hypomagnesaemia, frusemide, and critical illness. Note that hypomagnesaemia causes hypocalcaemia: check both."],
      ],
      quiz: [
        {
          stem: "QT 500 ms with a completely normal-looking T wave. What is the likely electrolyte cause?",
          options: ["Hyperkalaemia", "Hypokalaemia", "Hypocalcaemia", "Hypercalcaemia"],
          answer: 2,
          why: "A long QT with a normal T wave means the ST segment is lengthened, which is the hypocalcaemia pattern. Hypokalaemia also lengthens the apparent QT, but it flattens the T and adds a prominent U wave.",
        },
      ],
      src: [["HYPOCA", "Mechanism and criteria"], ["QT", "Measurement"]],
    },

    /* ====================================================== hypomagnesaemia */
    {
      id: "hypomagnesaemia",
      spec: "hypomagnesaemia",
      nav: "Hypomagnesaemia",
      title: "Hypomagnesaemia",
      subtitle: "Long PR · long QT · normal QRS and ST · ectopy",
      group: "Metabolic",
      blurb: "The electrolyte that keeps the QT long after you have corrected the potassium.",
      leadOn: "II",
      what: [
        "Magnesium is the quiet one. The ECG changes are <strong>prolonged PR and prolonged QT</strong>, with a normal QRS and normal ST segments: and a predisposition to atrial and ventricular ectopy, VT and torsades de pointes.",
        "It is the reason a long QT that will not correct after you have fixed the potassium is still a long QT. <strong>Check magnesium.</strong>",
      ],
      table: [
        ["PR interval", "Prolonged", "215 ms"],
        ["QT", "Prolonged", "480 ms"],
        ["QRS", "Normal: isolated Mg loss does not widen it", "84 ms"],
        ["ST segment", "Normal", "No deviation"],
        ["Rhythm", "Ectopy, VT, torsades", "The dangerous part"],
      ],
      callout: "<strong>LITFL is careful here.</strong> Most studies of magnesium and the ECG did not exclude patients with low potassium or low calcium, so the changes attributed to magnesium alone are uncertain. The one study of genuinely isolated hypomagnesaemia found no significant QRS or ST difference. So treat the PR/QT changes as suggestive, not diagnostic.",
      checklist: [
        ["Is the PR prolonged?", "215 ms"],
        ["Is the QT prolonged?", "480 ms"],
        ["Are the QRS and ST segments normal?", "Yes, supporting, not against"],
        ["Is there ectopy, VT or torsades?", "The clinical consequence"],
        ["Has magnesium been checked?", "Especially if potassium correction did not fix the QT"],
        ["Is potassium also low?", "They usually travel together"],
      ],
      depth: [
        ["Why it matters for torsades", "Magnesium is the treatment for torsades de pointes: 2 g IV bolus is standard. Recognising hypomagnesaemia as the cause means you treat the cause rather than just the rhythm."],
        ["The honest caveat", "LITFL notes that the literature on the ECG in hypomagnesaemia is confounded. Most patients with low magnesium also have low potassium or calcium, and those produce their own changes. Say \"suggestive\" rather than \"diagnostic\"."],
        ["Correction targets", "Magnesium above 1.0 mmol/L, and potassium above 4.0 mmol/L. Correcting both is often what actually suppresses the ectopy and supraventricular tachyarrhythmias."],
      ],
      quiz: [
        {
          stem: "A patient's QT remains prolonged despite potassium correction, with a long PR and a normal QRS and ST. What should you check next?",
          options: ["Calcium only", "Magnesium", "Digoxin level", "Thyroid function"],
          answer: 1,
          why: "Hypomagnesaemia prolongs the PR and QT while leaving the QRS and ST normal. It commonly accompanies hypokalaemia and is a reason the QT fails to correct once potassium alone is replaced.",
        },
      ],
      src: [["HYPOMG", "ECG changes and the confounding caveat"], ["QT", "Measurement"]],
    },

    /* ===================================================== bifascicular block */
    {
      id: "bifascicular",
      spec: "bifascicular",
      nav: "Bifascicular block",
      title: "Bifascicular block",
      subtitle: "RBBB + left anterior fascicular block · left axis deviation",
      group: "Conduction",
      blurb: "Two of three fascicles down. One wire left, and it is the one that matters at syncope.",
      leadOn: "V1",
      what: [
        "Bifascicular block is <strong>RBBB plus either LAFB or LPFB</strong>. Conduction to the ventricles goes through the single remaining fascicle, so the ECG shows RBBB combined with axis deviation.",
        "<strong>RBBB + LAFB is the commoner pattern</strong>, because the anterior fascicle has a single blood supply from the LAD. RBBB + LPFB is rarer, has a dual blood supply, and tends to indicate more extensive disease.",
      ],
      table: [
        ["QRS", "Wide (the RBBB)", "140 ms"],
        ["V1", "rsR′ with dominant R′", "Present"],
        ["Axis", "Left past −45° (the LAFB)", "−53°"],
        ["I and aVL", "qR with a slurred S", "Present"],
        ["II, III, aVF", "rS: deep S waves", "Present"],
      ],
      callout: "<strong>Syncope changes everything.</strong> In a symptom-free patient the annual risk of progressing to complete heart block is about 1%. In a patient presenting with syncope it is <strong>17% per year</strong>. Same ECG, completely different urgency.",
      checklist: [
        ["Is the QRS wide (≥120 ms)?", "140 ms"],
        ["Is there an rsR′ in V1?", "Yes"],
        ["Is the axis left of −45°?", "−53°"],
        ["Is there a slurred S in I and V6?", "Yes"],
        ["Has the patient had syncope or presyncope?", "The single most important question"],
        ["Bifascicular or just RBBB?", "RBBB alone keeps a normal axis"],
      ],
      depth: [
        ["Why the axis matters", "RBBB alone keeps a normal axis: the +67° you see on the RBBB page. Adding LAFB swings it left past −45°. The axis is what turns one block into two."],
        ["Progression risk", "Overall 1–4% per year to complete heart block. Symptom-free patients about 1% per year. Patients with syncope 17% per year. Those numbers should drive the disposition, not the ECG alone."],
        ["What \"bifascicular\" does not include", "LBBB is sometimes called bifascicular because it may represent LAFB plus LPFB, but clinically the term is reserved for RBBB with LAFB or LPFB."],
      ],
      quiz: [
        {
          stem: "RBBB with left axis deviation of −55° in a patient who has had two blackouts. What is the significance?",
          options: ["A normal variant needing no action", "Bifascicular block with approximately 17% annual risk of complete heart block", "Anterior STEMI", "Left ventricular hypertrophy"],
          answer: 1,
          why: "RBBB plus LAFB is bifascicular block. In a patient with syncope the annual risk of progression to complete heart block is around 17%, versus about 1% in an asymptomatic patient: so syncope is what makes this urgent.",
        },
      ],
      src: [["BIFASCICULAR", "Criteria and progression risk"], ["RBBB", "The RBBB half"], ["LAFB", "The fascicular half"]],
    },

    /* ==================================================== trifascicular block */
    {
      id: "trifascicular",
      spec: "trifascicular",
      nav: "Trifascicular block",
      title: "Trifascicular block",
      subtitle: "Bifascicular block + complete heart block · slow wide escape",
      group: "Conduction",
      blurb: "The term is mostly used wrongly. True trifascicular block means all three fascicles are gone.",
      leadOn: "II",
      what: [
        "True trifascicular block means conduction delay in <strong>all three fascicles</strong>, RBBB, LAFB and LPFB, which presents as bifascicular block <em>plus complete AV block</em>. The escape rhythm comes from whichever fascicle still works, so it looks like RBBB with LAFB or LPFB.",
        "The common clinical misuse of the term is bifascicular block with first-degree AV block. That is <strong>not</strong> trifascicular block: the PR prolongation usually happens in the AV node, not the third fascicle.",
      ],
      table: [
        ["Ventricular rate", "Slow escape", "34 bpm"],
        ["QRS", "Wide (bifascicular escape)", "155 ms"],
        ["Axis", "Left (escape via RBBB + LAFB)", "−54°"],
        ["AV relationship", "Complete dissociation", "No relationship"],
        ["Meaning", "All three fascicles down", "Needs pacing"],
      ],
      callout: "<strong>The term is a misnomer in common use.</strong> LITFL is blunt about it: the AHA/ACCF/HRS recommends against the term \"trifascicular block\" because it has no unique anatomical association. Bifascicular block with first-degree AV block carries the same 1% annual risk as bifascicular block alone: so calling it trifascicular does not make it more urgent. Syncope does.",
      checklist: [
        ["Is there complete AV block?", "The defining requirement"],
        ["Is the QRS bifascicular in shape?", "RBBB + LAFB pattern"],
        ["Is the ventricular escape slow and wide?", "34 bpm, 155 ms"],
        ["Are P waves dissociated from the QRS?", "Yes"],
        ["Or is this bifascicular block with a long PR?", "That is not trifascicular block"],
        ["Does the patient need pacing?", "True trifascicular block does"],
      ],
      depth: [
        ["The imprecise use", "Most clinicians use \"trifascicular\" for bifascicular block plus first or second degree AV block. The conduction delay causing the long PR is usually in the AV node, not the third fascicle, and the progression risk is identical: about 1% per year."],
        ["Impending trifascicular block", "Two rarer signs: normal sinus rhythm alternating between LBBB and RBBB, or RBBB with alternating fascicular blocks beat to beat. Both herald failure of all three fascicles."],
        ["Management", "True trifascicular block, with complete AV block, requires a pacemaker. Bifascicular block with syncope or presyncope should be admitted for monitoring and probably pacing."],
      ],
      quiz: [
        {
          stem: "Bifascicular block with a PR of 240 ms and no dropped beats. Is this trifascicular block?",
          options: ["Yes, three fascicles are blocked", "No, the PR delay is usually AV nodal, and the risk is the same as bifascicular block", "Only if the patient is symptomatic", "Only if the QRS exceeds 160 ms"],
          answer: 1,
          why: "This is the common misnomer. The PR prolongation usually reflects AV nodal delay, not disease in the third fascicle, and the progression risk to complete heart block is the same 1% per year as bifascicular block alone.",
        },
      ],
      src: [["TRIFASCICULAR", "Definition and the misnomer"], ["BIFASCICULAR", "The underlying pattern"]],
    },

    /* =========================================== left atrial enlargement */
    {
      id: "lae",
      spec: "lae",
      nav: "Left atrial enlargement",
      title: "Left atrial enlargement",
      subtitle: "Broad bifid P (P mitrale) · biphasic P in V1 with terminal negativity",
      group: "Chamber",
      blurb: "The P wave gets wide and notched. Often the precursor to atrial fibrillation.",
      leadOn: "II",
      what: [
        "A pressure- or volume-loaded left atrium takes longer to depolarise, so the P wave <strong>broadens and becomes bifid</strong>: the classic P mitrale. Total duration exceeds 110 ms with more than 40 ms between the two peaks.",
        "In V1 the same enlargement shows as a <strong>biphasic P with a deep terminal negative portion</strong>: the right atrium gives the initial positive deflection, the enlarged left atrium the late negative one.",
      ],
      table: [
        ["P in lead II", "Bifid, >40 ms between peaks", "Two distinct peaks"],
        ["P duration", "Over 110 ms", "193 ms"],
        ["P in V1", "Biphasic, terminal negative >1 mm and >40 ms", "−1.3 mm"],
        ["P height in II", "Not tall: that would be right atrial", "Under 2.5 mm"],
        ["Meaning", "Left atrial pressure or volume load", "Precursor to AF"],
      ],
      callout: "<strong>Do not confuse the two enlargements.</strong> Right atrial enlargement makes the P TALL and peaked in II (P pulmonale). Left atrial enlargement makes it WIDE and notched (P mitrale). Biatrial enlargement, which is uncommon, does both.",
      checklist: [
        ["Is the P wave in II broad (>110 ms)?", "193 ms"],
        ["Are there two peaks more than 40 ms apart?", "Yes"],
        ["Is the P in V1 biphasic with a deep terminal negative?", "−1.3 mm"],
        ["Is the P under 2.5 mm tall in II?", "Yes, otherwise consider right atrial too"],
        ["Is the patient in sinus rhythm?", "If AF, the P waves are gone and this cannot be assessed"],
        ["Is there an associated cause?", "Mitral stenosis classically; hypertension and LVH commonly"],
      ],
      depth: [
        ["Why it matters", "Left atrial enlargement is often the precursor to atrial fibrillation, and atrial fibrillation is a stroke risk. Finding LAE in sinus rhythm is a reason to look harder at the patient's history and risk factors."],
        ["Classic associations", "In isolation, mitral stenosis. Combined with LVH, it suggests systemic hypertension, aortic stenosis, mitral incompetence or hypertrophic cardiomyopathy."],
        ["The limitation", "The ECG is a blunt instrument for atrial size. An echo measures it properly: the ECG is a clue to request one, not a substitute."],
      ],
      quiz: [
        {
          stem: "A broad, notched P wave in lead II measuring 140 ms, with a biphasic P in V1 whose terminal portion is 1.5 mm deep. What is this?",
          options: ["Right atrial enlargement", "Left atrial enlargement", "Hyperkalaemia", "Normal variant"],
          answer: 1,
          why: "A broad bifid P in II with a deep terminal negative deflection in V1 is left atrial enlargement. Right atrial enlargement makes the P tall and peaked rather than broad and notched.",
        },
      ],
      src: [["LAE", "Criteria and causes"]],
    },

    /* ==================================================== biatrial enlargement */
    {
      id: "biatrial",
      spec: "biatrial",
      nav: "Biatrial enlargement",
      title: "Biatrial enlargement",
      subtitle: "Tall AND broad P in II · large biphasic P in V1",
      group: "Chamber",
      blurb: "Both atria enlarged. Uncommon, and the criteria have to be met together.",
      leadOn: "V1",
      what: [
        "Biatrial enlargement requires the criteria for <strong>both</strong> right and left atrial enlargement to be present on the same ECG. In lead II the P is bifid, at least 2.5 mm tall <em>and</em> at least 120 ms wide.",
        "In V1 or V2 the P is biphasic with an initial positive deflection of at least 1.5 mm <strong>and</strong> a terminal negative deflection at least 1 mm deep lasting 40 ms or more. Both lobes have to be present.",
      ],
      table: [
        ["P in lead II", "Bifid, ≥2.5 mm tall, ≥120 ms", "2.6 mm, 206 ms"],
        ["P in V1", "Initial positive ≥1.5 mm", "1.7 mm"],
        ["P in V1 terminal", "Negative ≥1 mm deep, ≥40 ms", "−1.4 mm"],
        ["Meaning", "Both atria enlarged", "Right AND left criteria"],
        ["Commoner than it sounds", "Cor pulmonale plus left-sided disease", "Look for both causes"],
      ],
      callout: "<strong>All four, not two.</strong> A tall P in II on its own is right atrial enlargement. A broad notched P on its own is left atrial. Biatrial needs the tall and the broad together, plus both lobes of the V1 P: which is why it is much less common than either alone.",
      checklist: [
        ["Is the P in II at least 2.5 mm tall?", "2.6 mm"],
        ["Is the P in II at least 120 ms wide?", "206 ms"],
        ["Is the V1 P initial positive ≥1.5 mm?", "1.7 mm"],
        ["Is the V1 P terminal negative ≥1 mm?", "−1.4 mm"],
        ["Are all four criteria met together?", "Required for the diagnosis"],
        ["Is there a cause for both?", "Pulmonary hypertension plus left-sided disease"],
      ],
      depth: [
        ["Causes", "You need a reason for both atria. Right: pulmonary hypertension from chronic lung disease, tricuspid stenosis, congenital heart disease. Left: mitral or aortic valve disease, hypertension, hypertrophic cardiomyopathy."],
        ["Why it is rare", "It requires two separate pathologies to coexist. A patient with cor pulmonale from COPD who also has hypertensive left ventricular disease is the classic setting."],
        ["What it tells you", "Enlargement of both atria suggests long-standing, multi-chamber disease. It is a marker of chronicity rather than an acute finding."],
      ],
      quiz: [
        {
          stem: "P in lead II is 2.8 mm tall and 130 ms wide with two peaks; P in V1 has an initial positive deflection of 1.5 mm and a terminal negative of 1.2 mm. What is this?",
          options: ["Right atrial enlargement alone", "Left atrial enlargement alone", "Biatrial enlargement", "Normal P waves"],
          answer: 2,
          why: "The P is both tall (right atrial criterion) and broad with two peaks (left atrial criterion), and V1 shows large deflections in both directions. All four criteria are met, so this is biatrial enlargement.",
        },
      ],
      src: [["BIATRIAL", "Criteria and causes"], ["LAE", "Left-sided component"]],
    },

    /* =================================================== poor R wave progression */
    {
      id: "prwp",
      spec: "prwp",
      nav: "Poor R wave progression",
      title: "Poor R wave progression",
      subtitle: "R wave ≤3 mm in V3 · transition at V5–V6, if at all",
      group: "Chamber",
      blurb: "A finding, not a diagnosis. The question is which of six causes you are looking at.",
      leadOn: "V3",
      what: [
        "Poor R wave progression is defined simply: an <strong>R wave of 3 mm or less in V3</strong>. The concept that makes it legible is the <strong>transition</strong>: the lead where R first becomes taller than S. Normal transition is V3–V4. Here it is delayed to V5 or V6, or never arrives.",
        "On its own it means very little. It is described as <em>suggestive but not diagnostic</em> of anterior infarction. The work is in deciding which of the causes you are dealing with.",
      ],
      table: [
        ["R in V3", "≤3 mm", "0.6 mm"],
        ["Transition (R>S)", "V5–V6, or never", "V5"],
        ["R vs S at V4", "R still smaller than S", "R 1.2 vs S 1.5 mm"],
        ["Q waves", "None here", "PRWP alone is not an infarct"],
        ["Differential", "Six causes", "See below"],
      ],
      callout: "<strong>Six causes, one finding.</strong> Prior anteroseptal infarct, LVH, RVH, <strong>inaccurate lead placement</strong>, dilated cardiomyopathy, and normal variant. Before you call it an old infarct, check the leads were put on properly: V1 and V2 placed too high is a common and entirely reversible explanation.",
      checklist: [
        ["Is the R wave ≤3 mm in V3?", "0.6 mm"],
        ["Is there a Q wave or loss of R suggesting infarct?", "None: favours a non-infarct cause"],
        ["Is R still smaller than S at V4?", "Yes, 1.2 vs 1.5 mm"],
        ["Is there LVH voltage?", "Exclude it"],
        ["Were V1 and V2 sited in the 4th intercostal space?", "Check before diagnosing"],
        ["Any prior ECG for comparison?", "The most useful single investigation"],
      ],
      depth: [
        ["Why it is a weak sign", "PRWP appears in a large proportion of normal ECGs and in many non-ischaemic conditions. Its value is almost entirely in combination with history and prior ECGs."],
        ["Lead misplacement as a cause", "V1 and V2 placed too high produce PRWP, an rSr′ pattern, and a fully negative P in V1. Moving the leads reproduces a normal ECG and settles the question in two minutes."],
        ["What to do with it", "Compare with any previous ECG. If new, treat as possible anterior injury until excluded. If unchanged and longstanding, it is usually incidental."],
      ],
      quiz: [
        {
          stem: "An R wave of 0.6 mm in V3 with the transition delayed to V5, no Q waves and a normal axis. What is the most useful next step?",
          options: ["Activate the cath lab", "Compare with a previous ECG and check lead placement", "Diagnose old anterior infarct", "Repeat in 6 hours"],
          answer: 1,
          why: "Isolated poor R wave progression, R under 3 mm in V3 with a late transition and no Q waves, is a weak finding with six possible causes. A previous ECG for comparison and confirming V1/V2 are in the correct intercostal space will answer most of the question.",
        },
      ],
      src: [["PRWP", "Definition and the six causes"]],
    },

    /* ============================================== early R wave transition */
    {
      id: "early-r-transition",
      spec: "earlyTransition",
      nav: "Early R wave transition",
      title: "Early R wave transition",
      subtitle: "R taller than S in V1–V2 · counterclockwise rotation",
      group: "Chamber",
      blurb: "The transition arrives early. Usually benign: if nothing else is going on.",
      leadOn: "V2",
      what: [
        "The <strong>transition</strong> is the lead where the R wave first becomes taller than the S wave. Normally that happens at <strong>V3–V4</strong>.",
        "Here it happens at <strong>V1 or V2</strong>. On its own it is a normal variant, produced by a more anteriorly rotated heart, and it needs no action.",
      ],
      table: [
        ["Transition", "V1–V2", "V1"],
        ["R in V1", "Taller than S", "3.8 vs 3.0 mm"],
        ["R in V2", "Clearly dominant", "6.2 vs 3.9 mm"],
        ["QRS", "Narrow, normal axis", "88 ms"],
        ["Meaning", "Benign variant: unless RVH or posterior MI", "Check the rest"],
      ],
      callout: "<strong>Early transition is the mirror image of poor progression.</strong> Neither is a diagnosis. Early transition can reflect right ventricular hypertrophy, a posterior infarct, or simply how the heart sits in the chest: so read it alongside RVH voltage, inferior ST changes and any Q waves in V6.",
      checklist: [
        ["Is R taller than S in V1 or V2?", "Yes, V1 3.8 vs 3.0 mm"],
        ["Is the QRS narrow with a normal axis?", "Yes, otherwise consider RVH"],
        ["Is there right axis deviation?", "No, that would favour RVH"],
        ["Any T-wave inversion in V1–V3?", "No, that would favour RVH strain"],
        ["Any tall R or ST depression in V1–V3?", "No, that would suggest posterior MI"],
      ],
      depth: [
        ["Why the transition moves", "The precordial leads look at the heart from the front. Where the R first exceeds the S depends on how the heart sits and on the balance of right and left ventricular muscle. A more anteriorly rotated heart transitions early; more posteriorly, late."],
        ["Two ends of one spectrum", "Early transition (V1–V2), normal (V3–V4) and late/poor progression (V5–V6) are the same measurement read at three points. Learning them together stops each one being memorised as an isolated rule."],
        ["What would make it serious", "Right ventricular hypertrophy, tall R with right axis deviation and T inversion in V1–V3. Or a posterior infarct, tall wide R in V2–V3 with ST depression. Neither is present here."],
      ],
      quiz: [
        {
          stem: "A well patient has an R wave taller than S in V1 and V2, a narrow QRS, normal axis and no ST or T changes. What does this mean?",
          options: [
            "A normal variant: early transition",
            "Right ventricular hypertrophy",
            "A posterior myocardial infarct",
            "Anterior ischaemia",
          ],
          answer: 0,
          why: "Early transition in isolation, with normal axis, narrow QRS and no T-wave changes, is a benign variant. RVH would give right axis deviation and T inversion in V1-V3; posterior MI would give a tall wide R with ST depression.",
        },
      ],
      src: [["R_WAVE", "Transition: normal V3-4, early V1-2"]],
      seeAlso: [["prwp", "Poor (late) R wave progression"]],
    },

    /* ================================================ ST elevation in aVR */
    {
      id: "avr-elevation",
      spec: "avrElevation",
      nav: "ST elevation in aVR",
      title: "ST elevation in aVR",
      subtitle: "aVR elevation + widespread ST depression",
      group: "Ischaemia",
      blurb: "Not an infarct pattern. It is subendocardial ischaemia from supply and demand mismatch.",
      leadOn: "aVR",
      what: [
        "ST elevation in aVR is electrically the <strong>mirror</strong> of widespread ST depression in I, II, aVL and V4–V6. So it is not an injury pattern at all: it is subendocardial ischaemia from an oxygen supply/demand mismatch.",
        "Causes are left main stenosis, proximal LAD stenosis, severe triple vessel disease, and simple hypoxia or hypotension: including after cardiac arrest.",
      ],
      table: [
        ["aVR", "ST elevation", "+1.3 mm"],
        ["I, II", "ST depression", "−1.2, −1.4 mm"],
        ["V4–V6", "ST depression", "−1.5, −1.6, −1.4 mm"],
        ["Distribution", "≥5 leads depressed", "All except aVR"],
        ["Meaning", "Subendocardial ischaemia", "Supply/demand mismatch"],
      ],
      callout: "<strong>Look at the whole pattern, not just aVR.</strong> aVR elevation alone means little. aVR elevation <em>with</em> multi-lead depression is the finding: and it points at the left main or severe triple vessel disease, or at a patient who is simply profoundly hypoxic or hypotensive. Fix the oxygen and the pressure before assuming a coronary lesion.",
      checklist: [
        ["Is there ST elevation in aVR ≥1 mm?", "+1.3 mm"],
        ["Is there widespread ST depression?", "Yes, 11 leads"],
        ["Does the depression include I, II and V4–V6?", "Yes"],
        ["Is the patient hypoxic or hypotensive?", "Treat this first"],
        ["Post cardiac arrest?", "A common and often transient cause"],
        ["Could this be left main or triple vessel disease?", "If the pattern persists once perfusion is restored"],
      ],
      depth: [
        ["Why it is reciprocal", "Lead aVR sits at −150° and looks at the heart from the right shoulder. The left-sided leads are roughly opposite it, so diffuse subendocardial injury producing depression in those leads necessarily produces elevation in aVR. It is geometry, not a second lesion."],
        ["ST depression does not localise", "LITFL makes this point explicitly. ST depression reflects subendocardial ischaemia somewhere, not a specific territory: which is why widespread depression with aVR elevation is a supply/demand picture rather than a territorial infarct."],
        ["The one exception", "aVR elevation with ST elevation in the anteroseptal leads can indicate an anterior STEMI from a LAD occlusion proximal to the first septal branch. If the anteroseptal leads are also elevated, treat it as a STEMI."],
      ],
      quiz: [
        {
          stem: "ST elevation of 1.5 mm in aVR with 1 mm depression in I, II, aVF, V4, V5 and V6, in a patient with a systolic BP of 70. What is the mechanism?",
          options: ["Left main STEMI requiring immediate PCI", "Subendocardial ischaemia from supply/demand mismatch", "Pericarditis", "Normal variant"],
          answer: 1,
          why: "Widespread ST depression with reciprocal aVR elevation is a supply/demand pattern, not a territorial infarct. In a hypotensive patient the first move is to restore perfusion, blood pressure and oxygen, and then reassess.",
        },
      ],
      src: [["AVRELEV", "Mechanism and causes"]],
    },

    /* ========================================== Precordial swirl (LAD OMI) */
    {
      id: "precordial-swirl",
      spec: "precordialSwirl",
      nav: "Precordial swirl",
      title: "Precordial swirl",
      subtitle: "STE V1–V2 · reciprocal STD V5–V6 · normal QRS",
      group: "Ischaemia",
      blurb: "A newer LAD occlusion pattern that rotates across the precordium. Easily mistaken for LVH.",
      leadOn: "V2",
      newPattern: true,
      what: [
        "Precordial swirl is <strong>ST elevation and/or hyperacute T waves in V1–V2, with reciprocal ST depression and/or T wave inversion in V5–V6</strong> <a href=\"https://litfl.com/activate-or-wait-001/\" rel=\"noopener\">(LITFL)</a>. As you sweep from V1 to V6 the ST-T shifts rotate from up to down, which is where the name comes from.",
        "It reflects transmural ischaemia of the <strong>septum as well as the anterior wall and apex</strong>, and so points to an LAD occlusion usually <strong>proximal to the first septal perforator</strong>.",
        "Two things make it worth knowing. It is a pattern of <strong>occlusion myocardial infarction that commonly does not meet STEMI criteria</strong>: in the published series, 70% of the cases it identified were missed by STEMI criteria <a href=\"https://pubmed.ncbi.nlm.nih.gov/40319770/\" rel=\"noopener\">(Goss 2025)</a>. And it is easy to <strong>mistake for left ventricular hypertrophy</strong>, which produces the same up-then-down picture.",
      ],
      depth: [
        ["Why it looks like this", "The injury vector points rightward and posteriorly away from the lateral chest wall. The right precordial leads face it and show elevation; the lateral precordial leads V5–V6 face the opposite way and show reciprocal depression. That single vector is the whole of the swirl."],
        ["The discriminator is voltage", "LVH gives you ST elevation in V1–V3 and ST depression in V5–V6 too: but that is <em>appropriate discordance</em> in a huge QRS. Precordial swirl happens in a <strong>narrow QRS of normal amplitude</strong>. If the voltages are enormous, think LVH first."],
        ["The one that is easy to miss", "ST elevation of 1–2 mm in V2–V3 is common and normal. What is <em>not</em> normal is <strong>ST elevation in V1</strong>: so a normal-looking V2 with an abnormal V1 should make you look again."],
        ["Never call it early repolarisation if anything is depressed", "If there is ST depression in any precordial lead, “benign early repolarisation” is off the table. Benign elevation does not come with reciprocal depression."],
      ],
      table: [
        ["ST at V1", "≥ 1 mm elevation", "The lead that should not be elevated"],
        ["ST at V2", "≥ 1 mm elevation", "Often 2–3 mm, hyperacute T"],
        ["ST at V5, V6", "≥ 1 mm depression", "Reciprocal: the other half of the swirl"],
        ["T/S ratio in V2", "&gt; 0.40", "Published cut-off; PPV 42% &rarr; 70% <a href=\"https://pubmed.ncbi.nlm.nih.gov/40319770/\" rel=\"noopener\">(Goss 2025)</a>"],
        ["QRS duration", "&lt; 120 ms", "Wide QRS means a bundle branch block, not swirl"],
        ["Voltage", "S V1 + R V5 ≤ 35 mm", "Normal amplitude is what separates it from LVH"],
      ],
      checklist: [
        ["S V1 + R V5 \u2264 35 mm", "normal voltage :  this is what rules out LVH"],
        ["QRS &lt; 120 ms", "narrow :  wide means bundle branch block"],
        ["ST elevation in V1", "\u2265 1 mm :  the lead that should not be elevated"],
        ["Reciprocal depression in V5\u2013V6", "\u2265 1 mm :  the other half of the swirl"],
        ["T/S ratio in V2 > 0.40", "published cut-off; PPV rises from 42% to 70%"],
      ],
      callout: "This is an occlusion pattern that commonly does <strong>not</strong> meet STEMI criteria :  in the published series, 70% of the cases it flagged were missed by them. A normal-looking V2 with an abnormal V1, plus depression in V5\u2013V6, in a patient with normal voltages, is the picture to act on.",
      quiz: [
        {
          stem: "A 52-year-old with 40 minutes of central chest pain. V1 shows 1.5 mm ST elevation with a coved ST segment, V2 shows 2 mm ST elevation with a hyperacute T wave, V5 and V6 show 1.5 mm horizontal ST depression with T wave inversion. The QRS is 88 ms and voltages are normal. What is this?",
          options: ["Left ventricular hypertrophy with strain", "Benign early repolarisation", "Precordial swirl: proximal LAD occlusion", "Anterior pericarditis"],
          answer: 2,
          why: "Elevation in V1–V2 with reciprocal depression and T inversion in V5–V6, in a narrow QRS of normal voltage, is the precordial swirl pattern. LVH is excluded by the normal voltages, early repolarisation by the reciprocal depression, and pericarditis by the fact that it does not produce territorial depression.",
        },
      ],
      src: [
        ["SWIRL", "Definition, mechanism and the LVH mimic"],
        ["SWIRLPAPER", "Validation cohort: T/S ratio > 0.40, PPV 70%, 70% missed by STEMI criteria"],
      ],
      updated: "2026-12-14",
      newNote: "Published 2025: newer than the rest of this library",
    },

    /* ============================================== McGinn-White S1Q3T3 */
    {
      id: "s1q3t3",
      spec: "s1q3t3",
      nav: "McGinn-White (S1Q3T3)",
      title: "McGinn-White pattern (S1Q3T3)",
      subtitle: "S in I · Q in III · inverted T in III",
      group: "Chamber",
      blurb: "Right heart strain. Specific for large PE, but only about a quarter of them show it.",
      leadOn: "III",
      what: [
        "The McGinn-White pattern is a <strong>prominent S wave in lead I, a Q wave in lead III, and an inverted T wave in lead III</strong>. It reflects acute right ventricular strain and axis deviation from sudden pulmonary hypertension.",
        "It is <strong>specific but not sensitive</strong>: it appears in fewer than 25% of pulmonary emboli. Its presence suggests a large PE with right ventricular dysfunction. Its absence means nothing at all.",
      ],
      table: [
        ["S in lead I", "Prominent", "−3.8 mm"],
        ["Q in lead III", "Present", "Yes"],
        ["T in lead III", "Inverted", "−2.9 mm"],
        ["Axis", "Rightward from RV strain", "+122°"],
        ["Rate", "Often sinus tachycardia", "108 bpm"],
        ["Sensitivity", "Under 25% of PE", "Absence proves nothing"],
      ],
      callout: "<strong>Do not use it to rule out PE.</strong> Fewer than one in four pulmonary emboli show S1Q3T3. It is taught because it is memorable and specific for a large embolus, not because it is a screening test. A normal ECG does not exclude PE: nothing on the ECG does.",
      checklist: [
        ["Is there a deep S wave in lead I?", "−3.8 mm"],
        ["Is there a Q wave in lead III?", "Yes"],
        ["Is the T wave inverted in lead III?", "−2.9 mm"],
        ["Is there right axis deviation?", "+122°"],
        ["Is the patient tachycardic?", "108 bpm"],
        ["Does the patient have pleuritic pain, hypoxia or risk factors?", "The clinical picture is what matters"],
        ["Are there other RV strain signs?", "T inversion V1–V4, RBBB, P pulmonale"],
      ],
      depth: [
        ["The history", "Described in 1935 by Sylvester McGinn and Paul Dudley White in JAMA, in patients with confirmed pulmonary embolism and acute right heart strain. It has been a fixture of ECG teaching since, despite its low sensitivity."],
        ["What it actually represents", "Acute right ventricular pressure overload swings the QRS axis rightward: that produces the deep S in I (the vector moving away from lead I) and the tall R with a Q in III. The T inversion in III is the strain pattern."],
        ["How to use it", "As one piece of evidence in a patient you already suspect has a PE. Combine it with the clinical score, D-dimer and imaging. Never let a normal ECG reassure you out of investigating."],
      ],
      quiz: [
        {
          stem: "A patient with pleuritic chest pain and hypoxia has an S wave in I, a Q wave in III and an inverted T in III. A colleague says this confirms pulmonary embolism. Are they right?",
          options: ["Yes, S1Q3T3 is diagnostic", "No, it is specific but appears in under 25% of PE, and its absence proves nothing", "Yes, but only with a D-dimer", "No, it indicates inferior STEMI"],
          answer: 1,
          why: "S1Q3T3 is specific for large PE with right heart strain but present in fewer than a quarter of cases. It supports the diagnosis in a patient you already suspect, but it is not diagnostic and a normal ECG does not exclude PE.",
        },
      ],
      src: [["S1Q3T3", "Criteria and the sensitivity caveat"], ["RVH", "Right heart strain"]],
    },

    /* ==================================================== crochetage sign */
    {
      id: "crochetage",
      spec: "crochetage",
      nav: "Crochetage sign",
      title: "Crochetage sign",
      subtitle: "Notch on the R in II, III and aVF · with incomplete RBBB",
      group: "Chamber",
      blurb: "A small hook on the inferior R waves. 73% of secundum ASDs, 7% of everyone else.",
      leadOn: "II",
      what: [
        "Crochetage means a <strong>notch on the R wave in the inferior leads</strong>: II, III and aVF. Its position varies by lead, and that variation is visible on a real ECG: in <strong>lead II</strong> it sits partway down the descending limb as a small step or hook, in <strong>aVF</strong> it splits the apex giving an \"M\", and in <strong>lead III</strong> it sits near the apex running onto the downstroke.",
        "<strong>Use the Zoom button.</strong> The notch is 1–1.5 mm wide on a 10–12 mm R. In the twelve-lead grid below, each lead is only about 165 px wide, so the notch is narrower than a single pixel: you will not see it there. Zooming to one lead gives it enough width to read.",
        "It is found in about <strong>73% of patients with an ostium secundum atrial septal defect</strong>, versus 7% of the general population. Specificity rises to 92–100% when it appears in all three inferior leads or alongside an incomplete RBBB.",
      ],
      table: [
        ["Notch position", "Varies: II downstroke, aVF apex, III near apex", "II 6.5 ms after the apex"],
        ["Inferior leads involved", "All three raises specificity to 92–100%", "II, III, aVF"],
        ["QRS", "Often incomplete RBBB", "112 ms"],
        ["Prevalence in secundum ASD", "73%", "Versus 7% general population"],
        ["Mechanism", "Unknown", "Described by Toscano, 1958"],
      ],
      callout: "<strong>The mechanism is not understood.</strong> LITFL says so plainly. What is known is the association: the sign becomes more common with a larger defect and a greater left-to-right shunt, which is why finding it in all three inferior leads matters more than finding it in one.",
      checklist: [
        ["Is there a notch on the R in the inferior leads?", "Yes, zoom in to see it"],
        ["Is it present in all three of II, III and aVF?", "Raises specificity to 92–100%"],
        ["Is there an incomplete RBBB?", "112 ms: supports it"],
        ["Is the right atrium enlarged (P in II)?", "Often accompanies it"],
        ["Is there a murmur or a fixed split second heart sound?", "The clinical correlate"],
        ["Does the patient have unexplained breathlessness?", "Consider an ASD"],
      ],
      depth: [
        ["What an ASD does to the ECG", "A left-to-right shunt loads the right heart, giving right atrial enlargement and often an incomplete RBBB pattern from right ventricular volume overload. The crochetage sign correlates with shunt severity."],
        ["Beyond ASD", "Described in 36% of ventricular septal defects, and later work found a similar pattern in cryptogenic stroke patients with a patent foramen ovale: sensitivity 36%, specificity 91%."],
        ["Practical use", "It is a small, easily missed finding that should prompt the question: is this an ASD I have not thought about? It will not make the diagnosis, but it can start the right investigation."],
      ],
      quiz: [
        {
          stem: "A notch on the apex of the R wave in leads II, III and aVF, with a QRS of 112 ms, in a young adult with unexplained exertional breathlessness. What should this prompt?",
          options: ["Anterior ischaemia workup", "Consideration of an atrial septal defect", "Hypertrophic cardiomyopathy screening", "No action: it is a normal variant"],
          answer: 1,
          why: "Crochetage in all three inferior leads with an incomplete RBBB is highly specific for an ostium secundum ASD, and exertional breathlessness in a young adult fits. An echo would be the next step.",
        },
      ],
      src: [["CROCHETAGE", "Definition and the ASD association"], ["LAE", "Atrial effects of a shunt"]],
    },

    /* ================================================ P pulmonale (RAE) */
    {
      id: "p-pulmonale",
      spec: "pPulmonale",
      nav: "P pulmonale",
      title: "P pulmonale (right atrial enlargement)",
      subtitle: "Tall peaked P in II, III, aVF · over 1.5 mm in V1–V2",
      group: "Chamber",
      blurb: "Tall and peaked, not broad and notched. Height versus width is the distinction.",
      leadOn: "II",
      what: [
        "Right atrial enlargement makes the P wave <strong>tall and peaked</strong>, P pulmonale, because a hypertrophied right atrium generates more voltage, not more time.",
        "LITFL sets the thresholds at <strong>over 2.5 mm in the inferior leads</strong> (II, III and aVF) and <strong>over 1.5 mm in V1 and V2</strong>. The principal cause is pulmonary hypertension.",
      ],
      table: [
        ["P in II, III, aVF", "> 2.5 mm, peaked", "3.2 / 2.5 / 2.9 mm"],
        ["P in V1, V2", "> 1.5 mm", "1.8 / 1.7 mm"],
        ["P duration", "Normal or slightly short", "73–79 ms"],
        ["P shape", "Peaked, narrow", "Not broad, not notched"],
        ["Axis", "Often rightward", "+78°"],
      ],
      callout: "<strong>Height versus width.</strong> Right atrial enlargement makes the P TALL. Left atrial enlargement makes the P BROAD and notched. Both can appear in lead II, so if you only look at which lead, you will mix them up. Look at the shape: peaked versus bifid.",
      checklist: [
        ["Is the P over 2.5 mm in II, III or aVF?", "3.2 mm in II"],
        ["Is the P over 1.5 mm in V1 and V2?", "1.8 and 1.7 mm"],
        ["Is the P peaked rather than broad?", "Narrow: 73–79 ms"],
        ["Are there two peaks more than 40 ms apart?", "No, that would be left atrial"],
        ["Is there right axis or a dominant R in V1?", "Supports the underlying cause"],
        ["Is there a cause for pulmonary hypertension?", "COPD, pulmonary stenosis, cor pulmonale"],
      ],
      depth: [
        ["Why it happens", "Chronic right atrial pressure or volume overload, cor pulmonale, tricuspid stenosis, pulmonary stenosis, primary pulmonary hypertension, increases right atrial muscle mass and therefore the voltage it generates during depolarisation. The duration stays normal because conduction is not slowed."],
        ["P pulmonale versus P mitrale", "P mitrale (left atrial) is broad, notched, over 110 ms. P pulmonale (right atrial) is tall, peaked, under about 110 ms. Getting these two the right way round matters because they point to different sides of the heart."],
        ["A caveat", "Tall P waves also occur transiently with sympathetic drive, hypokalaemia, and in fit young people. The ECG suggests atrial enlargement; an echo measures it."],
      ],
      quiz: [
        {
          stem: "A peaked P wave of 3 mm in lead II, 2 mm in V1, with a P duration of 80 ms. Left or right atrial enlargement?",
          options: ["Left atrial enlargement", "Right atrial enlargement (P pulmonale)", "Biatrial enlargement", "Normal variant"],
          answer: 1,
          why: "A tall peaked P over 2.5 mm in II and over 1.5 mm in V1 with a normal or short duration is P pulmonale: right atrial enlargement. Left atrial enlargement produces a broad bifid P over 110 ms instead.",
        },
      ],
      src: [["RAE", "Criteria and causes"]],
    },

    /* ================================= Brugada pattern with biphasic P waves */
    {
      id: "brugada-biphasic-p",
      spec: "brugadaBiphasicP",
      nav: "Brugada with biphasic P",
      title: "Brugada pattern with biphasic P waves",
      subtitle: "Coved ST elevation V1–V3 · inverted T · biphasic P in V1–V2",
      group: "Inherited",
      blurb: "The coved ST is the diagnosis. The biphasic P is the conduction abnormality underneath it.",
      leadOn: "V1",
      what: [
        "The diagnostic finding in Brugada is a <strong>coved ST elevation over 2 mm in more than one of V1–V3, followed by a negative T wave</strong>: type 1. The QRS is <strong>narrow</strong>, which is what separates it from RBBB with which it is constantly confused.",
        "Alongside that, the right atrium shows <strong>biphasic P waves in V1 and V2</strong>: an initial positive deflection then a terminal negative one. That reflects conduction delay in the right atrium and belongs to the same sodium channelopathy.",
      ],
      table: [
        ["ST segment V1–V3", "Coved elevation > 2 mm", "1.3 / 1.9 / 2.4 mm"],
        ["T wave V1–V3", "Inverted", "−0.31 / −0.46 / −0.57 mV"],
        ["QRS", "Narrow: NOT RBBB", "104 ms"],
        ["P in V1–V2", "Biphasic", "Pos +0.6 / neg −0.7 mm"],
        ["V4–V6", "Normal", "Flat"],
      ],
      callout: "<strong>A Brugada ECG is not a Brugada diagnosis.</strong> LITFL is explicit: the type 1 ECG is only potentially diagnostic, and the diagnosis needs the ECG <em>plus</em> clinical criteria: documented VF or polymorphic VT, family history of sudden death under 45, coved ECGs in relatives, or inducible VT on electrophysiology study. An isolated Brugada sign is of questionable significance.",
      checklist: [
        ["Is there coved ST elevation >2 mm in V1–V3?", "Yes, up to 2.4 mm"],
        ["Is the T inverted in those leads?", "Yes"],
        ["Is the QRS narrow?", "104 ms: not RBBB"],
        ["Are the P waves biphasic in V1–V2?", "Yes"],
        ["Are V4–V6 normal?", "Yes, the pattern is confined rightward"],
        ["Is there a clinical criterion?", "Required for the diagnosis"],
        ["Could something else be unmasking it?", "Fever, sodium channel blockers, hypokalaemia"],
      ],
      depth: [
        ["Why it is confused with RBBB", "Both show an rSr'-like pattern in V1 with a raised ST. The difference is that Brugada has a coved ST and an inverted T and a narrow QRS overall, whereas RBBB widens the whole QRS and has a slurred S in I and V6."],
        ["What unmasks it", "Fever is the classic one, along with sodium channel blockers (flecainide, propafenone), calcium channel blockers, beta-blockers, nitrates, cocaine and alcohol, plus hypokalaemia, hyperkalaemia and hypothermia. A normal ECG does not exclude Brugada syndrome."],
        ["The biphasic P", "Right atrial conduction delay is part of the wider conduction abnormality in Brugada. It is a supporting feature, not a diagnostic one: do not use it alone to make the call."],
        ["Treatment", "Definitive treatment is an ICD in patients who meet criteria. Risk stratification beyond that is controversial, which is why the clinical criteria matter so much."],
      ],
      quiz: [
        {
          stem: "Coved ST elevation of 3 mm in V1 and V2 with inverted T waves and a QRS of 100 ms. Does this patient have Brugada syndrome?",
          options: ["Yes, the ECG is diagnostic", "Not necessarily, the type 1 ECG is only potentially diagnostic and clinical criteria are also required", "No, it must be >5 mm", "Only if there is a family history of any cardiac disease"],
          answer: 1,
          why: "The type 1 Brugada ECG is only potentially diagnostic. The syndrome requires the ECG plus a clinical criterion such as documented VF or polymorphic VT, a family history of sudden death under 45, or inducibility at electrophysiology study.",
        },
      ],
      src: [["BRUGADA", "Type 1 criteria and the clinical requirement"], ["RAE", "Atrial conduction findings"]],
    },

  ];

  global.Ecg12Content = { items: items, sources: SOURCES };
})(window);
