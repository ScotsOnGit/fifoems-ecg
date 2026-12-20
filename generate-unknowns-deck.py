#!/usr/bin/env python3
"""generate-unknowns-deck.py: build content/unknowns-deck.json from the real data.

The point of an unknowns deck is to survive scrutiny: if the page says "this is
Mobitz II" the strip must actually be Mobitz II. So the deck is generated from the
same rhythm and twelve-lead definitions the site renders, not typed by hand.

Each entry carries:
  kind    "rhythm" | "twelve"
  id      the engine id
  answer  what it is, in the wording the site uses
  hint    one distinguishing feature, revealed only on request
  group   the library section it belongs to
"""

import json
import os
import subprocess

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "content", "unknowns-deck.json")

LOADER = """
const fs = require('fs'), vm = require('vm');
const s = {}; s.window = s; s.devicePixelRatio = 1; vm.createContext(s);
for (const f of ['assets/js/ecg-renderer.js','assets/js/ecg-rhythm-generators.js',
                 'assets/js/ecg-12lead.js','assets/js/ecg-12lead-specs.js']) {
  vm.runInContext(fs.readFileSync(f, 'utf8'), s, { filename: f });
}
const out = {
  rhythms: Object.keys(s.Ecg.RHYTHMS).map((k) => ({
    id: k,
    label: s.Ecg.RHYTHMS[k].label,
    rate: s.Ecg.RHYTHMS[k].rate,
  })),
  specs: s.Ecg12Specs.ids.map((k) => ({ id: k, label: s.Ecg12Specs.get(k).label })),
};
process.stdout.write(JSON.stringify(out));
"""

tmp = os.path.join(ROOT, "content", "_loader.cjs")
open(tmp, "w").write(LOADER)
res = subprocess.run(["node", tmp], capture_output=True, text=True, cwd=ROOT)
os.remove(tmp)
if res.returncode != 0:
    raise SystemExit("loader failed:\n" + res.stderr)
raw = json.loads(res.stdout)

# ------------------------------------------------------------------ the hints
# One line per item: the single feature that most reliably separates it from its
# neighbours. Written to be revealed AFTER the learner has committed to an answer,
# so it teaches rather than gives the game away.
RHYTHM_HINTS = {
    "nsr": "P before every QRS, constant PR, rate 60–100. The reference for all of these.",
    "bradycardia": "Same sinus criteria, but the rate is under 60.",
    "tachycardia": "Same sinus criteria, rate over 100: a sign, not a diagnosis.",
    "sinusArrhythmia": "RR varies with breathing. Irregular but every beat is sinus.",
    "firstDegree": "PR over 200 ms and every P conducts. No dropped beats.",
    "wenckebach": "PR lengthens beat by beat, then a beat drops, then it resets.",
    "mobitzII": "Constant PR, then a beat drops. No warning lengthening.",
    "thirdDegree": "P waves and QRS complexes march independently. No relationship at all.",
    "twoToOneBlock": "Two P per QRS. Mobitz I cannot be told from II here: that is the point.",
    "threeToOneBlock": "Three P per QRS. A 3:1 ratio is high-grade by definition.",
    "highGradeBlock": "Four P per QRS. Very slow ventricular rate.",
    "af": "Irregularly irregular, no P waves, fibrillatory baseline.",
    "flutter": "Sawtooth baseline, atrial ~300, ventricular ~150. The 2:1 clue.",
    "svt": "Fast, regular, narrow, no visible P. Abrupt onset.",
    "acceleratedJunctional": "Narrow and regular at 60–100 with inverted P and a short PR.",
    "bigeminy": "Every second beat is a wide premature complex. Fixed pattern.",
    "isolatedPVC": "Occasional early wide beat on a sinus background, then a compensatory pause.",
    "ventricularEscape": "Wide regular under 50 bpm, no conducted P. A rescue rhythm.",
    "aivr": "Wide regular 50–120 with AV dissociation. Often reperfusion.",
    "vt": "Wide, regular, fast. VT until proven otherwise.",
    "torsades": "Wide complexes changing shape continuously on a long QT. Twisting.",
    "vf": "No identifiable complexes at all. Shockable.",
    "asystole": "Flat. Confirm the leads before believing it.",
    "avrt": "Regular, narrow, 200-300, with a RETROGRADE P visible well AFTER the QRS (long RP).",
    "afPreExcited": "Irregular, wide, faster than 200 (up to 300). The AXIS STAYS STABLE - unlike polymorphic VT.",
    "interpolatedPVC": "A wide early beat with NO pause after it - the sinus RRs are unchanged either side. Squeezed between two normal beats.",
    "pac": "Early beat with an ABNORMAL P (different shape/axis) and a narrow QRS. The pause is NOT fully compensatory.",
    "pjc": "Early narrow beat with an INVERTED P and a PR under 120 ms - or no P at all.",
    "atrialPaced": "A spike, then a P, then a NARROW QRS. Only the atrium is paced; the AV node is doing the rest.",
    "dualChamberPaced": "TWO spikes per cycle - one before the P, one before a wide LBBB-like QRS.",
}

TWELVE_HINTS = {
    "normal": "aVR inverted, normal axis, no ST deviation, R grows V1→V4.",
    "rbbb": "rsR′ in V1 with R′ dominant, broad slurred S in I and V6, normal axis.",
    "lbbb": "Dominant S in V1, broad monophasic R in I and V6, no septal Q.",
    "lafb": "Left axis past −45, qR in I/aVL, rS in II/III/aVF, narrow QRS.",
    "lpfb": "Right axis past +90, rS in I/aVL, qR in III/aVF. Diagnosis of exclusion.",
    "lvh": "Sokolow S_V1+R_V5 ≥ 35 mm. Strain is discordant: elevated V1–V3, depressed laterally.",
    "rvh": "Right axis, dominant R in V1, dominant S in V5/V6, P pulmonale.",
    "brugada": "Coved ST ≥ 2 mm in V1–V3 with an inverted T. Narrow QRS: not RBBB.",
    "wellens": "Deep symmetric T inversion V2–V3, no ST elevation, no Q wave.",
    "inferiorStemi": "ST up in II/III/aVF, reciprocal down aVL, precordials flat.",
    "anteriorStemi": "ST up V2–V5 peaking V3/V4, limb leads flat, V6 spared.",
    "lateralStemi": "ST up in I/aVL/V5/V6, reciprocal down III, V2–V4 flat.",
    "pericarditis": "Widespread elevation, PR depression, reciprocal only in aVR.",
    "hyperkalaemia": "Tall tented T, flattened P, long PR, widening QRS.",
    "hypokalaemia": "Flat T, ST depression, prominent U wave, long apparent QT.",
    "hypothermia": "J-point notch (Osborn wave), bradycardia, long QT.",
    "digoxin": "Scooped 'reverse tick' ST depression, short QT, flat T.",
    "posterior": "Horizontal ST depression V1-V3 with a TALL dominant R and an UPRIGHT T. The mirror image of an anterior infarct.",
    "rvInfarct": "STE in V1 exceeding that in V2, and STE in III greater than in II, on top of an inferior infarct.",
    "hypercalcaemia": "The QT is SHORT. Look for a space that should be there and is not; an Osborn wave appears when severe.",
    "tca": "Wide QRS with a terminal R wave in aVR, plus sinus tachycardia. QRS width predicts seizures.",
    "wpw": "PR under 120 ms with a slurred upstroke (delta wave) and a QRS over 110 ms.",
    "deWinter": "Upsloping ST depression with TALL symmetrical precordial T waves and NO ST elevation. An anterior STEMI equivalent.",
    "sgarbossa": "LBBB with CONCORDANT ST elevation where the QRS is positive - the block should never produce that.",
    "paced": "A narrow spike immediately before a broad LBBB-like QRS. Spike, then wide.",
    "hypocalcaemia": "QT prolonged, but the T wave itself is normal: the extra time is flat ST segment.",
    "hypomagnesaemia": "PR prolonged, QT prolonged, QRS and ST normal. Isolated magnesium loss.",
    "bifascicular": "RBBB (wide, rsR' V1) PLUS left axis deviation past -45.",
    "trifascicular": "Bifascicular pattern with a slow, wide ventricular escape: complete AV block on top.",
    "lae": "Broad BIFID P in II (>40 ms between peaks), biphasic P in V1 with a deep terminal negative.",
    "biatrial": "P tall AND broad in II (>=2.5 mm, >=120 ms) with a large biphasic P in V1: both atria.",
    "prwp": "R wave <=3 mm in V3: it fails to grow across the precordium. Not diagnostic alone.",
    "avrElevation": "ST UP in aVR with widespread ST depression in I, II, V4-V6. Subendocardial ischaemia.",
    "s1q3t3": "S in I, Q in III, inverted T in III. Right heart strain: think PE, but only 25% show it.",
    "crochetage": "A NOTCH cut into the R apex in II, III and aVF (trough stays high), with an incomplete RBBB: think ASD.",
    "pPulmonale": "P is TALL and peaked: over 2.5 mm in II/III/aVF and over 1.5 mm in V1-V2, but NOT broad.",
    "brugadaBiphasicP": "Coved ST >2 mm in V1-V3 with an inverted T, NARROW QRS, and biphasic P in V1-V2.",
}

# Which library group each item belongs to, for the deck's filtering.
GROUP = {
    "nsr": "Sinus", "bradycardia": "Sinus", "tachycardia": "Sinus", "sinusArrhythmia": "Sinus",
    "firstDegree": "AV block", "wenckebach": "AV block", "mobitzII": "AV block",
    "twoToOneBlock": "AV block", "threeToOneBlock": "AV block", "highGradeBlock": "AV block",
    "thirdDegree": "AV block",
    "af": "Atrial", "flutter": "Atrial", "svt": "Atrial",
    "acceleratedJunctional": "Junctional",
    "bigeminy": "Ventricular", "isolatedPVC": "Ventricular", "ventricularEscape": "Ventricular",
    "aivr": "Ventricular", "vt": "Ventricular", "torsades": "Ventricular", "vf": "Ventricular",
    "asystole": "Arrest",
    "normal": "Normal",
    "rbbb": "Conduction", "lbbb": "Conduction", "lafb": "Conduction", "lpfb": "Conduction",
    "lvh": "Chamber", "rvh": "Chamber",
    "brugada": "Inherited", "wellens": "Ischaemia",
    "inferiorStemi": "Ischaemia", "anteriorStemi": "Ischaemia", "lateralStemi": "Ischaemia",
    "pericarditis": "Ischaemia",
    "hyperkalaemia": "Metabolic", "hypokalaemia": "Metabolic", "hypothermia": "Metabolic",
    "hypercalcaemia": "Metabolic",
    "digoxin": "Drugs", "tca": "Drugs",
    "posterior": "Ischaemia", "rvInfarct": "Ischaemia", "deWinter": "Ischaemia", "sgarbossa": "Ischaemia",
    "wpw": "Conduction",
    "paced": "Devices",
    "avrt": "Atrial", "afPreExcited": "Atrial",
    "interpolatedPVC": "Ventricular", "pac": "Atrial", "pjc": "Junctional",
    "atrialPaced": "Devices", "dualChamberPaced": "Devices",
    "hypocalcaemia": "Metabolic", "hypomagnesaemia": "Metabolic",
    "bifascicular": "Conduction", "trifascicular": "Conduction",
    "lae": "Chamber", "biatrial": "Chamber", "prwp": "Chamber",
    "avrElevation": "Ischaemia", "s1q3t3": "Chamber", "crochetage": "Chamber",
    "pPulmonale": "Chamber", "brugadaBiphasicP": "Inherited",
}

deck = []
missing = []

for r in raw["rhythms"]:
    if r["id"] not in RHYTHM_HINTS:
        missing.append(r["id"])
        continue
    deck.append({
        "kind": "rhythm", "id": r["id"], "answer": r["label"],
        "hint": RHYTHM_HINTS[r["id"]], "group": GROUP.get(r["id"], "Rhythm"),
    })

for sp in raw["specs"]:
    if sp["id"] not in TWELVE_HINTS:
        missing.append(sp["id"])
        continue
    deck.append({
        "kind": "twelve", "id": sp["id"], "answer": sp["label"],
        "hint": TWELVE_HINTS[sp["id"]], "group": GROUP.get(sp["id"], "12-lead"),
    })

if missing:
    raise SystemExit("no hint written for: " + ", ".join(missing))

json.dump(deck, open(OUT, "w"), indent=1)
print("%d items -> %s" % (len(deck), os.path.relpath(OUT, ROOT)))
kinds = {}
for d in deck:
    kinds[d["kind"]] = kinds.get(d["kind"], 0) + 1
print("  rhythms: %d, twelve-lead: %d" % (kinds.get("rhythm", 0), kinds.get("twelve", 0)))
groups = {}
for d in deck:
    groups[d["group"]] = groups.get(d["group"], 0) + 1
print("  groups: " + ", ".join("%s %d" % (k, v) for k, v in sorted(groups.items())))
