#!/usr/bin/env python3
"""Build the public search index from site pages and the clinical case bank."""
from html.parser import HTMLParser
from pathlib import Path
import json
import re
import unicodedata

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "content" / "search-index.json"
SKIP = {"script", "style", "nav", "header", "footer", "canvas", "noscript"}
ALIASES = {
    "atrial fibrillation": "AF AFib a-fib irregularly irregular",
    "atrial flutter": "AFl flutter 2:1 flutter",
    "supraventricular tachycardia": "SVT narrow complex tachycardia AVNRT AVRT",
    "ventricular tachycardia": "VT VTach wide complex tachycardia",
    "ventricular fibrillation": "VF VFib vfibrillation",
    "premature ventricular complex": "PVC ventricular ectopic ectopics",
    "premature atrial complex": "PAC atrial ectopic",
    "premature junctional complex": "PJC junctional ectopic",
    "right bundle branch block": "RBBB rsR prime",
    "left bundle branch block": "LBBB",
    "wolff parkinson white": "WPW pre-excitation delta wave",
    "tricyclic": "TCA overdose sodium channel blockade terminal R aVR",
    "myocardial infarction": "MI STEMI NSTEMI heart attack coronary occlusion",
    "left axis deviation": "LAD left axis",
    "right axis deviation": "RAD right axis",
    "hyperkalaemia": "hyperkalemia high potassium",
    "hypokalaemia": "hypokalemia low potassium",
    "complete heart block": "CHB third-degree AV block 3rd degree",
    "mobitz i": "Wenckebach type 1 second-degree AV block",
    "mobitz ii": "Mobitz 2 second-degree AV block",
    "long QT": "long QTc QT prolongation prolonged QT",
    "short QT": "short QTc QT shortening",
}


def normalise(value):
    value = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode().lower()
    value = value.replace("′", " prime ").replace("’", "'")
    return re.sub(r"[^a-z0-9]+", " ", value).strip()


class PageText(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.skip = 0
        self.parts = []
        self.title = ""
        self.in_title = False
        self.h1 = ""
        self.in_h1 = False
        self.description = ""

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in SKIP:
            self.skip += 1
        if tag == "title": self.in_title = True
        if tag == "h1": self.in_h1 = True
        if tag == "meta" and attrs.get("name", "").lower() == "description":
            self.description = attrs.get("content", "")

    def handle_endtag(self, tag):
        if tag == "title": self.in_title = False
        if tag == "h1": self.in_h1 = False
        if tag in SKIP and self.skip: self.skip -= 1

    def handle_data(self, data):
        clean = " ".join(data.split())
        if not clean: return
        if self.in_title: self.title += clean + " "
        if self.in_h1: self.h1 += clean + " "
        if not self.skip: self.parts.append(clean)


def category(path):
    folder = path.parts[0] if len(path.parts) > 1 else ""
    return {
        "learn": "Lesson", "rhythms": "Rhythm", "twelve": "12-lead pattern",
        "practice": "Practice", "quiz": "Practice", "reference": "Reference",
        "sources": "Sources",
    }.get(folder, "ECG learning")


items = []
for path in sorted(ROOT.rglob("*.html")):
    rel = path.relative_to(ROOT)
    if rel.parts[0] in {"search"} or path.name in {"case-library.html", "cases.html"}:
        continue
    parser = PageText()
    parser.feed(path.read_text(encoding="utf-8"))
    title = (parser.h1 or parser.title or path.stem).strip()
    desc = parser.description.strip()
    text = " ".join(parser.parts)
    alias_text = []
    norm = normalise(title + " " + desc + " " + text)
    for phrase, aliases in ALIASES.items():
        needle = normalise(phrase)
        if (" " + norm + " ").find(" " + needle + " ") >= 0:
            alias_text.append(aliases)
    items.append({
        "title": title,
        "type": category(rel),
        "url": rel.as_posix(),
        "summary": desc or " ".join(parser.parts[:5]),
        "keywords": " ".join(alias_text),
        "text": " ".join([title, desc, text, *alias_text]),
    })

case_data = json.loads((ROOT / "content" / "cases.json").read_text(encoding="utf-8"))
for case in case_data:
    topics = " ".join(case.get("topics", []))
    diagnosis = case.get("diagnosis", "")
    match_words = " ".join(word for group in case.get("matchGroups", []) for word in group)
    searchable = " ".join([case.get("title", ""), case.get("scenario", ""), topics, diagnosis, match_words])
    normal = normalise(searchable)
    alias_text = " ".join(aliases for phrase, aliases in ALIASES.items()
                           if (" " + normal + " ").find(" " + normalise(phrase) + " ") >= 0)
    items.append({
        "title": case.get("title", "Clinical case"),
        "type": "Clinical case",
        "url": "practice/cases.html?ids=" + case.get("id", ""),
        "summary": case.get("scenario", ""),
        "keywords": " ".join([topics, diagnosis, match_words, alias_text]),
        "text": searchable + " " + alias_text,
    })

OUT.write_text(json.dumps(items, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
print(f"Wrote {len(items)} entries to {OUT.relative_to(ROOT)}")
