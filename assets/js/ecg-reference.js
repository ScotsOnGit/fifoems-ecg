/* ecg-reference.js: normal ECG values and the thresholds where each becomes abnormal.
 *
 * Every value here is sourced. Do not edit a number without updating its `src`.
 * The point of this module is that the site can never quote a range that is not
 * traceable to a citation, and the strip generator can never draw a "normal"
 * rhythm that violates its own stated ranges.
 *
 * Sources
 * -------
 * LITFL is the dominant source for this site: practising emergency physicians and
 * cardiologists, Australian, and the reference library used in the region.
 *
 * LITFL-RATE   "ECG Rate Interpretation" (Cadogan & Buttner, 2019)
 * LITFL-QRS    "QRS Interval" (Larkin, 2020)
 * LITFL-QT     "QT Interval" (Burns & Buttner, 2020)
 * LITFL-P      "P wave" (Cadogan & Buttner, 2020)
 * LITFL-PR     "PR Interval" (Cadogan, 2020)
 * LITFL-T      "T wave" (Burns, 2018)
 */

(function (global) {
  "use strict";

  const SOURCES = {
    "SWIRL": {
      short: "LITFL: Precordial swirl (Activate or Wait 001)",
      url: "https://litfl.com/activate-or-wait-001/",
    },
    "SWIRLPAPER": {
      short: "Goss, Meyers, Friedman, Smith: Precordial swirl sign, J Electrocardiol 2025",
      url: "https://pubmed.ncbi.nlm.nih.gov/40319770/",
    },
    "SWIRLSMITH": {
      short: "Smith SW: Precordial Swirl, 20 cases of Swirl or Look-Alikes",
      url: "https://drsmithsecgblog.com/precordial-swirl-20-cases-of-swirl-or/",
    },
    "LITFL-RATE": {
      short: "LITFL: ECG Rate Interpretation",
      url: "https://litfl.com/ecg-rate-interpretation/",
    },
    "LITFL-P": {
      short: "LITFL: P wave",
      url: "https://litfl.com/p-wave-ecg-library/",
    },
    "LITFL-PR": {
      short: "LITFL: PR Interval",
      url: "https://litfl.com/pr-interval-ecg-library/",
    },
    "LITFL-QRS": {
      short: "LITFL: QRS Interval",
      url: "https://litfl.com/qrs-interval-ecg-library/",
    },
    "LITFL-QT": {
      short: "LITFL: QT Interval",
      url: "https://litfl.com/qt-interval-ecg-library/",
    },
    "LITFL-T": {
      short: "LITFL: T wave",
      url: "https://litfl.com/t-wave-ecg-library/",
    },
  };

  /* Each parameter carries:
   *   normal   the reference range, with units
   *   abnormal what it means when outside
   *   src      citation key
   *
   * Where sources disagree the disagreement is recorded rather than averaged.
   */

  const PARAMS = [
    {
      id: "rate",
      label: "Ventricular rate",
      normal: "60 – 100 bpm",
      low: "Bradycardia (< 60 bpm)",
      high: "Tachycardia (> 100 bpm)",
      squares: "300 ÷ big squares between R peaks",
      src: "LITFL-RATE",
      note:
        "LITFL quotes 50–100 bpm as the adult normal range in its interpretation " +
        "list; 60–100 is the more commonly taught convention. Both appear in " +
        "practice: quote the one your service uses and say which.",
    },
    {
      id: "p-duration",
      label: "P wave duration",
      normal: "< 120 ms",
      high: "Broad or notched P: left atrial enlargement ('P mitrale')",
      squares: "3 small squares",
      src: "LITFL-P",
      note:
        "A P wave longer than 120 ms suggests left atrial enlargement and may carry " +
        "a notch near the peak. Normal P is smooth, monophasic in lead II and " +
        "biphasic in V1.",
    },
    {
      id: "p-amplitude",
      label: "P wave amplitude",
      normal: "< 2.5 mm limb · < 1.5 mm precordial",
      high: "Tall peaked P: right atrial enlargement ('P pulmonale')",
      squares: "2.5 small squares",
      src: "LITFL-P",
      note:
        "Right atrial enlargement raises P height above 2.5 mm in the limb leads " +
        "with the width unchanged. Left atrial enlargement widens the P without " +
        "making it taller.",
    },
    {
      id: "p-axis",
      label: "P wave axis",
      normal: "0° to +75°",
      high: "Upright in I and II, inverted in aVR",
      squares: "Not available",
      src: "LITFL-P",
      note:
        "P inversion in the inferior leads means a non-sinus origin. With a PR " +
        "under 120 ms the origin is junctional; with a PR of 120 ms or more it is " +
        "an ectopic atrial rhythm.",
    },
    {
      id: "pr",
      label: "PR interval",
      normal: "120 – 200 ms",
      low: "Short PR (< 120 ms): pre-excitation (WPW/LGL) or junctional rhythm",
      high: "Prolonged PR (> 200 ms): first-degree AV block",
      squares: "3 – 5 small squares",
      src: "LITFL-PR",
      note:
        "Measured from the onset of the P wave to the start of the QRS. A PR that " +
        "lengthens beat by beat until a beat drops is Mobitz I, not first-degree " +
        "block: the interval may be normal on any single beat.",
    },
    {
      id: "qrs",
      label: "QRS duration",
      normal: "70 – 100 ms",
      borderline: "100 – 119 ms: abnormal; intraventricular conduction delay",
      high: "≥ 120 ms: bundle branch block (LBBB or RBBB) or ventricular origin",
      squares: "under 2.5 small squares",
      src: "LITFL-QRS",
      note:
        "Three thresholds, not two. A QRS over 100 ms is abnormal; 120 ms or more " +
        "is required before bundle branch block or a ventricular rhythm is " +
        "diagnosed. So 100–119 ms is abnormal but not yet a block.",
    },
    {
      id: "qt",
      label: "QT interval",
      normal: "Rate-dependent",
      high: "QTc > 440 ms (men) or > 460 ms (women): prolonged QT",
      squares: "rule of thumb: less than half the preceding RR",
      src: "LITFL-QT",
      note:
        "QT cannot be judged without the rate. Corrected QT (QTc) estimates the QT " +
        "at 60 bpm. Bazett over-corrects above 100 bpm and under-corrects below " +
        "60 bpm; Fridericia or Framingham are more accurate outside 60–100 bpm.",
    },
    {
      id: "qtc-severity",
      label: "QTc severity",
      normal: "≤ 440 ms (men) / ≤ 460 ms (women)",
      high: "> 500 ms: increased risk of torsades de pointes",
      lowShort: "< 350 ms: abnormally short QT",
      src: "LITFL-QT",
      note:
        "QTc over 500 ms is the threshold associated with increased torsades risk. " +
        "Short QT is under 350 ms.",
    },
    {
      id: "t-shape",
      label: "T wave shape",
      normal: "Upright except aVR and V1",
      high:
        "Tall, narrow, symmetric T waves: hyperkalaemia. Broad, asymmetric T waves: hyperacute ischaemia.",
      squares: "duration is read against the QT",
      src: "LITFL-T",
      note:
        "LITFL gives no absolute T wave duration; its duration is read against the " +
        "QT interval. Shape carries the diagnosis. Peaked, narrow, symmetrically " +
        "tall T waves are hyperkalaemia. Broad asymmetric 'hyperacute' T waves " +
        "come before ST elevation in STEMI.",
    },
    {
      id: "t-amplitude",
      label: "T wave amplitude",
      normal: "< 5 mm limb · < 10 mm precordial (8 mm women)",
      high: "Tall T waves: hyperkalaemia or hyperacute ischaemia",
      squares: "5 small / 10 small",
      src: "LITFL-T",
      note:
        "T waves should be upright in every lead except aVR and V1. An upright T in " +
        "V1 is abnormal, particularly if it is tall or new.",
    },
  ];

  /* Thresholds as functions, so the site can evaluate a measurement rather than
   * just display a table. Each returns {status, label, src}. */
  const CHECKS = {
    pr(ms) {
      if (ms < 120) return { status: "low", label: "Short PR: pre-excitation or junctional", src: "LITFL-PR" };
      if (ms > 200) return { status: "high", label: "First-degree AV block", src: "LITFL-PR" };
      return { status: "normal", label: "Normal PR", src: "LITFL-PR" };
    },
    qrs(ms) {
      if (ms >= 120) return { status: "high", label: "Wide QRS: bundle branch block or ventricular", src: "LITFL-QRS" };
      if (ms > 100) return { status: "abnormal", label: "Intraventricular conduction delay", src: "LITFL-QRS" };
      return { status: "normal", label: "Narrow QRS: supraventricular", src: "LITFL-QRS" };
    },
    qtc(ms, sex) {
      const limit = sex === "female" ? 460 : 440;
      if (ms < 350) return { status: "low", label: "Abnormally short QT", src: "LITFL-QT" };
      if (ms > 500) return { status: "critical", label: "QTc > 500 ms: torsades risk", src: "LITFL-QT" };
      if (ms > limit) return { status: "high", label: "Prolonged QT for " + (sex === "female" ? "women" : "men"), src: "LITFL-QT" };
      return { status: "normal", label: "Normal QTc", src: "LITFL-QT" };
    },
    rate(bpm) {
      if (bpm < 60) return { status: "low", label: "Bradycardia", src: "LITFL-RATE" };
      if (bpm > 100) return { status: "high", label: "Tachycardia", src: "LITFL-RATE" };
      return { status: "normal", label: "Normal rate", src: "LITFL-RATE" };
    },
    pDuration(ms) {
      if (ms > 120) return { status: "high", label: "Broad P: left atrial enlargement", src: "LITFL-P" };
      return { status: "normal", label: "Normal P duration", src: "LITFL-P" };
    },
    pAmplitude(mm) {
      if (mm > 2.5) return { status: "high", label: "Tall P: right atrial enlargement", src: "LITFL-P" };
      return { status: "normal", label: "Normal P amplitude", src: "LITFL-P" };
    },
    tAmplitude(mm, lead) {
      const limit = lead === "precordial" ? 10 : 5;
      if (mm > limit) return { status: "high", label: "Tall T waves: hyperkalaemia or hyperacute ischaemia", src: "LITFL-T" };
      return { status: "normal", label: "Normal T amplitude", src: "LITFL-T" };
    },
  };

  // Bazett and Fridericia, so the site can show both rather than one.
  function qtcBazett(qtMs, rrMs) {
    return qtMs / Math.sqrt(rrMs / 1000);
  }
  function qtcFridericia(qtMs, rrMs) {
    return qtMs / Math.pow(rrMs / 1000, 1 / 3);
  }

  global.EcgReference = { SOURCES, PARAMS, CHECKS, qtcBazett, qtcFridericia };
})(window);
