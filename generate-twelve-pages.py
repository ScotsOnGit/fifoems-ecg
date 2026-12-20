#!/usr/bin/env python3
"""generate-twelve-pages.py: build every twelve-lead page from content/twelve-data.js.

Each twelve-lead page has the same structure as a rhythm page (strip, controls,
what you are looking at, table, checklist, depth, quiz) but the canvas is a twelve-
lead grid rather than a single rhythm strip, so it needs its own renderer and a
taller holder.
"""

import json
import os
import subprocess

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(ROOT, "content", "twelve-data.js")
OUT = os.path.join(ROOT, "twelve")

# Load the data by running the file in node with a fake window, which is honest:
# the file is an IIFE that attaches to global, so we just read what it attaches.
LOADER = """
const fs = require('fs');
const src = fs.readFileSync(process.argv[2], 'utf8');
const sandbox = { window: {} };
sandbox.window = sandbox;
const vm = require('vm');
vm.createContext(sandbox);
vm.runInContext(src, sandbox);
const d = sandbox.Ecg12Content;
if (!d) { process.stderr.write('Ecg12Content not found'); process.exit(1); }
process.stdout.write(JSON.stringify(d));
"""

tmp = os.path.join(os.path.dirname(DATA), "_load_twelve.cjs")
open(tmp, "w").write(LOADER)
res = subprocess.run(["node", tmp, DATA], capture_output=True, text=True)
os.remove(tmp)
if res.returncode != 0:
    raise SystemExit("Failed to load twelve data:\n" + res.stderr)
CONTENT = json.loads(res.stdout)
ITEMS = CONTENT["items"]
SOURCES = CONTENT["sources"]

PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}: ECG</title>
<meta name="description" content="{desc}">
<link rel="stylesheet" href="../assets/css/site.css?v={vh_css}">
<link rel="icon" href="../favicon.ico" sizes="any">
<link rel="icon" type="image/svg+xml" href="../assets/img/icon.svg">
<link rel="icon" type="image/png" sizes="32x32" href="../assets/img/favicon-32.png">
<link rel="icon" type="image/png" sizes="16x16" href="../assets/img/favicon-16.png">
<link rel="apple-touch-icon" sizes="180x180" href="../assets/img/apple-touch-icon.png">
<link rel="manifest" href="../site.webmanifest">
<meta name="theme-color" content="#07090d">
<meta name="apple-mobile-web-app-title" content="ECG">
<meta name="application-name" content="ECG">
</head>
<body>
<a class="skip-link" href="#main">Skip to main content</a>

<header class="site">
  <div class="wrap">
    <a class="brand" href="../"><span class="pip"></span>ecg.fifoems.app</a>
    <nav class="main">
      <a href="../search/" class="site-search-link">Search</a>
      <a href="../learn/">Learn</a>
      <a href="../rhythms/">Rhythms</a>
      <a href="../twelve/" aria-current="page">12-lead</a>
      <a href="../quiz/">Practice</a>
    </nav>
  </div>
</header>

<main class="wrap" id="main" tabindex="-1">

  <p class="crumbs"><a href="../">Home</a> / <a href="../twelve/">12-lead</a> / {title}</p>

  <h1>{title}</h1>
  <p class="muted" style="margin-top:-0.5rem">{subtitle}</p>

  <div class="strip-card">
    <div class="strip-canvas-holder twelve">
      <canvas id="lead" role="img" aria-label="Twelve-lead ECG showing {title}"></canvas>
    </div>
    <div class="strip-controls">
      <button class="ctl" id="btn-play" aria-pressed="true">❚❚ Pause</button>
      <button class="ctl" id="btn-focus" aria-pressed="false">Zoom {leadOn}</button>
      <span class="ctl-note">25 mm/s · 10 mm/mV · 3×4 layout</span>
    </div>
    <div class="readout" id="readout">All twelve leads, scrolling continuously.</div>
  </div>

  <h2>What you are looking at</h2>
{what}

  <table class="ref">
    <thead><tr><th>Feature</th><th>Expected</th><th>On this ECG</th></tr></thead>
    <tbody>
{table}
    </tbody>
  </table>

  <div class="callout">
    <p>{callout}</p>
  </div>

  <h2>How to confirm it</h2>
  <p class="small muted">Work through these against the ECG above.</p>
  <ul class="checklist">
{checklist}
  </ul>

{seealso}
  <details class="deepen">
    <summary>Clinical depth</summary>
    <div class="body">
{depth}
    </div>
  </details>

  <h2>Test yourself</h2>
  <div class="panel" id="quiz"></div>

  <p class="small muted">
    Reference: {sources}.
  </p>

  <div class="pager">
    <a href="../twelve/">← All 12-lead patterns</a>
    <a href="../learn/axis.html">ECG axis explained →</a>
  </div>

</main>

<footer class="site">
  <div class="wrap">
    <p class="small" style="margin:0 0 0.5rem">
      Educational use only. Not a clinical decision tool.
    </p>
    <p class="small" style="margin:0 0 0.5rem">
      Written by Michael Fullarton, paramedic. Not independently clinically reviewed.
      see <a href="../reference/#provenance">provenance</a>.
    </p>
    <p class="small" style="margin:0">
      <a href="../">Home</a> ·
      <a href="../learn/">Learn</a> ·
      <a href="../rhythms/">Rhythms</a> ·
      <a href="../twelve/">12-lead</a> ·
      <a href="../reference/">References</a> ·
      <a href="../sources/">Sources</a> · <a href="../feedback/">Feedback</a> ·
      <a href="../quiz/">Practice</a>
    </p>
  </div>
</footer>

<script src="../assets/js/ecg-12lead.js?v={vh_lead}"></script>
<script src="../assets/js/ecg-12lead-specs.js?v={vh_specs}"></script>
<script src="../assets/js/quiz.js?v={vh_quiz}"></script>
<script>
(function () {{
  var SPEC = "{spec}";
  var FOCUS = "{leadOn}";
  var lead = new Ecg12.Lead(document.getElementById("lead"), Ecg12Specs.get(SPEC),
    {{ paused: true }});
  /* Exposed deliberately: lets the page be inspected and driven from the console, and
     lets the build's regression tests assert the rendered lead layout. */
  window.ecgLead = lead;

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var playBtn = document.getElementById("btn-play");
  var focusBtn = document.getElementById("btn-focus");
  var readout = document.getElementById("readout");

  function setPlay(p) {{
    playBtn.textContent = p ? "\\u275A\\u275A Pause" : "\\u25B6 Play";
    playBtn.setAttribute("aria-pressed", String(p));
  }}

  /* A twelve-lead is dense; animating it by default is distracting and, for
     reduced-motion users, unhelpful. Start paused unless motion is fine. */
  if (reduced) {{ lead.pause(); setPlay(false); }}
  else {{ lead.play(); setPlay(true); }}

  playBtn.addEventListener("click", function () {{
    if (lead.playing) {{ lead.pause(); setPlay(false); }}
    else {{ lead.play(); setPlay(true); }}
  }});

  var zoomed = false;
  focusBtn.addEventListener("click", function () {{
    zoomed = !zoomed;
    focusBtn.setAttribute("aria-pressed", String(zoomed));
    if (zoomed) {{
      lead.leads = [FOCUS];
      lead.cols = 1;
      lead.rows = 1;
      focusBtn.textContent = "Show all 12";
      readout.textContent = "Single lead " + FOCUS + ": the diagnostic lead for this pattern.";
    }} else {{
      lead.leads = Ecg12.PRINT_ORDER.slice();
      lead.cols = 4;
      lead.rows = 3;
      focusBtn.textContent = "Zoom " + FOCUS;
      readout.textContent = "All twelve leads, scrolling continuously.";
    }}
    /* _resize() derives cellW and pxPerMm from cols/rows, so it must run after the
       layout change or the single-lead view stays a quarter-width cell. */
    lead._resize();
    lead.draw();
  }});

  var QUESTIONS = {quiz};
  EcgQuiz.render(document.getElementById("quiz"), QUESTIONS);
}})();
</script>
</body>
</html>
"""


def asset_hash(rel):
    """Short content hash for cache-busting a static asset."""
    import hashlib
    p = os.path.join(ROOT, rel)
    try:
        return hashlib.sha256(open(p, "rb").read()).hexdigest()[:8]
    except FileNotFoundError:
        return "0"


def build(item):
    what = "\n".join("  <p>%s</p>" % p for p in item["what"])

    table = "\n".join(
        '      <tr><td>%s</td><td>%s</td><td class="num">%s</td></tr>' % (a, b, c)
        for a, b, c in item["table"]
    )

    checklist = "\n".join(
        '    <li><input type="checkbox" id="c%d"><label for="c%d">%s</label>'
        '<span class="answer">%s</span></li>' % (i + 1, i + 1, q, a)
        for i, (q, a) in enumerate(item["checklist"])
    )

    sa = item.get("seeAlso") or []
    seealso = ""
    if sa:
        links = " · ".join(
            '<a href="%s.html">%s</a>' % (x[0], x[1]) for x in sa
        )
        seealso = '  <p class="small muted">Also see: %s</p>\n' % links

    depth = "\n".join(
        "      <h3>%s</h3>\n      <p>%s</p>" % (h, p) for h, p in item["depth"]
    )

    quiz = json.dumps(item["quiz"], ensure_ascii=False, indent=2)

    srcs = " and ".join(
        '<a href="%s" rel="noopener">%s</a>' % (SOURCES[k]["url"], SOURCES[k]["label"])
        for k, _ in item["src"]
    )

    # Description for meta: reuse the subtitle, stripped of markup.
    desc = item["subtitle"].replace('"', "'")

    html = PAGE.format(
        vh_lead=asset_hash("assets/js/ecg-12lead.js"),
        vh_specs=asset_hash("assets/js/ecg-12lead-specs.js"),
        vh_quiz=asset_hash("assets/js/quiz.js"),
        vh_css=asset_hash("assets/css/site.css"),
        title=item["title"],
        desc=desc,
        subtitle=item["subtitle"],
        what=what,
        table=table,
        callout=item["callout"],
        checklist=checklist,
        seealso=seealso,
        depth=depth,
        leadOn=item["leadOn"],
        spec=item["spec"],
        quiz=quiz,
        sources=srcs,
    )
    path = os.path.join(OUT, item["id"] + ".html")
    open(path, "w").write(html)
    return path, len(html)



def check_landing_counts():
    """Fail if the landing page's advertised counts disagree with what is on disk.

    The page said "40 patterns" while 41 existed. Same failure as "forty possible
    answers" on the practice page: a number typed into prose drifts the moment the
    library grows, and a reader who counts will find it. Derive, then assert.
    """
    import glob as _glob
    root = os.path.dirname(os.path.abspath(__file__))
    n_twelve = len([p for p in _glob.glob(os.path.join(root, "twelve", "*.html"))
                    if not p.endswith("index.html")])
    n_rhythm = len([p for p in _glob.glob(os.path.join(root, "rhythms", "*.html"))
                    if not p.endswith("index.html")])
    html = open(os.path.join(root, "index.html")).read()
    bad = []
    if ('<b>%d</b>twelve-lead patterns' % n_twelve) not in html:
        bad.append("landing stats: expected %d twelve-lead patterns" % n_twelve)
    if ('<span class="door-tag">%d patterns</span>' % n_twelve) not in html:
        bad.append("landing door tag: expected %d patterns" % n_twelve)
    if ('<b>%d</b>rhythm pages' % n_rhythm) not in html:
        bad.append("landing stats: expected %d rhythm pages" % n_rhythm)
    # The audit count drifts the same way. Read it from the audit's own output
    # rather than trusting a second copy of the number.
    import re as _re, subprocess as _sp
    audit = os.path.join(root, "dev", "audit-12lead.js")
    if os.path.exists(audit):
        res = _sp.run(["node", audit], capture_output=True, text=True)
        mm = _re.search(r"(\d+)/(\d+) LITFL criteria pass", res.stdout)
        if mm:
            claimed = "%s/%s" % (mm.group(1), mm.group(2))
            if ("<b>%s</b>criteria verified" % claimed) not in html:
                bad.append("landing stats: expected %s criteria verified" % claimed)
    if bad:
        for b in bad:
            print("  COUNT MISMATCH: " + b)
        raise SystemExit(1)
    print("landing counts match disk (%d twelve-lead, %d rhythms)" % (n_twelve, n_rhythm))



def main():
    os.makedirs(OUT, exist_ok=True)
    total = 0
    for item in ITEMS:
        path, size = build(item)
        total += size
        print("  %-34s %6d bytes" % (os.path.basename(path), size))
    print("\n%d twelve-lead pages, %d bytes total" % (len(ITEMS), total))

    check_landing_counts()

if __name__ == "__main__":
    main()

# ---------------------------------------------------------------- link gate
# The twelve-lead index is hand-maintained and silently omitted a new page three
# times. Generate the check instead of trusting attention. Keep A-Za-z0-9 in the
# class: a lowercase-only pattern skips every camelCase filename and reports
# phantom misses.
import glob as _glob
import re as _re

_idx = os.path.join(OUT, "index.html")
if os.path.exists(_idx):
    _linked = set(_re.findall(r'href="([A-Za-z0-9_\-]+\.html)"', open(_idx).read()))
    _disk = {os.path.basename(p) for p in _glob.glob(os.path.join(OUT, "*.html"))} - {"index.html"}
    _missing = sorted(_disk - _linked)
    if _missing:
        raise SystemExit("twelve/index.html is missing links to: " + ", ".join(_missing))
    print("index links all %d pages" % len(_disk))

