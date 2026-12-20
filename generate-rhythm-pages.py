#!/usr/bin/env python3
"""generate-rhythm-pages.py: build every rhythm page from content/rhythms-data.js.

The data file is JS so the browser can read it, but the prose is plain enough that
a small parser plus json is enough here. Keeping one template means every rhythm
page has the same structure and the same controls, which is what makes the site
feel consistent as it grows.
"""

import json
import os
import re
import subprocess

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(ROOT, "content", "rhythms-data.js")
OUT = os.path.join(ROOT, "rhythms")

# Load the data in node. The file is our own build-time source (no user input),
# but we still avoid eval: strip the wrapper and hand the literal array to JSON.
loader = """
const fs = require('fs');
const src = fs.readFileSync(process.argv[2], 'utf8');
// Pull out the array literal and parse it. No eval of arbitrary source: this reads
// our own build-time data file and only ever evaluates a literal array.
const m = src.match(/const\\s+RHYTHM_CONTENT\\s*=\\s*(\\[[\\s\\S]*\\])\\s*;/);
if (!m) { process.stderr.write('no RHYTHM_CONTENT array found'); process.exit(1); }
const data = new Function('return ' + m[1])();
process.stdout.write(JSON.stringify(data));
"""
tmp = "/tmp/load_rhythms.js"
open(tmp, "w").write(loader)
out = subprocess.run(["node", tmp, DATA], capture_output=True, text=True)
if out.returncode != 0:
    raise SystemExit("Failed to load rhythms data:\n" + out.stderr)
RHYTHMS = json.loads(out.stdout)


def esc(s):
    return (s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
             if isinstance(s, str) else str(s))


def raw(s):
    """Content already contains intentional <strong> markup."""
    return s


PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}: ECG</title>
<meta name="description" content="{desc}">
<link rel="stylesheet" href="../assets/css/site.css">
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
      <a href="../rhythms/" aria-current="page">Rhythms</a>
      <a href="../twelve/">12-lead</a>
      <a href="../quiz/">Practice</a>
    </nav>
  </div>
</header>

<main class="wrap" id="main" tabindex="-1">

  <p class="crumbs"><a href="../">Home</a> / <a href="../rhythms/">Rhythms</a> / {title}</p>

  <h1>{title}</h1>
  <p class="muted" style="margin-top:-0.5rem">{meta}</p>

  <div class="strip-card">
    <div class="strip-canvas-holder">
      <canvas id="strip" role="img" aria-label="{aria}"></canvas>
    </div>
    <div class="strip-controls">
      <button class="ctl" id="btn-play" aria-pressed="true">❚❚ Pause</button>
      <button class="ctl" id="btn-labels" aria-pressed="false">Show labels</button>
      <button class="ctl" id="btn-calipers" aria-pressed="false">Measure</button>
      <button class="ctl" id="btn-reset-cal">Clear</button>
      <span class="ctl-note">25 mm/s · 10 mm/mV</span>
    </div>
    <div class="readout" id="readout">Click two points on the strip to measure between them.</div>
  </div>

  <h2>What you are looking at</h2>
  <p><strong>{lead}</strong></p>
{explain}

  <table class="ref">
    <thead><tr><th>Feature</th><th>Expected</th><th>On this strip</th></tr></thead>
    <tbody>
{table_rows}
    </tbody>
  </table>

  <div class="callout">
    <p><strong>The rule that names this rhythm:</strong> {rule}</p>
  </div>

  <h2>How to confirm it</h2>
  <p class="small muted">Work through these against the strip above.</p>
  <ul class="checklist">
{checklist_rows}
  </ul>

  <h2>Try it yourself</h2>
  <p>
    Press <strong>Measure</strong> and click two points on the strip. On a regular
    rhythm, click two adjacent R peaks to get the rate. On an irregular rhythm, do
    several: they will not match, and that is the finding.
  </p>

  <details class="deepen">
    <summary>Clinical depth</summary>
    <div class="body">
{depth_blocks}
    </div>
  </details>

  <h2>Test yourself</h2>
  <div class="panel" id="quiz"></div>

  <div class="pager">
    <a href="../rhythms/">← All rhythms</a>
    <a href="../reference/">Reference values →</a>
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

<script src="../assets/js/ecg-renderer.js"></script>
<script src="../assets/js/ecg-rhythm-generators.js"></script>
<script src="../assets/js/ecg-reference.js"></script>
<script src="../assets/js/quiz.js"></script>
<script>
(function () {{
  var RHYTHM_ID = "{rid}";
  var strip = new Ecg.Strip(document.getElementById("strip"), RHYTHM_ID,
    {{ seconds: 6, labels: false }});

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var playBtn = document.getElementById("btn-play");
  var labelsBtn = document.getElementById("btn-labels");
  var calBtn = document.getElementById("btn-calipers");
  var resetBtn = document.getElementById("btn-reset-cal");
  var readout = document.getElementById("readout");

  function setPlay(p) {{
    playBtn.textContent = p ? "❚❚ Pause" : "▶ Play";
    playBtn.setAttribute("aria-pressed", String(p));
  }}

  // Rhythm strips can be chaotic; respect reduced-motion by freezing instead.
  if (reduced) {{ strip.freezeAt(4200); setPlay(false); }} else {{ strip.play(); setPlay(true); }}

  playBtn.addEventListener("click", function () {{ setPlay(strip.toggle()); }});

  labelsBtn.addEventListener("click", function () {{
    strip.opts.labels = !strip.opts.labels;
    labelsBtn.setAttribute("aria-pressed", String(strip.opts.labels));
    strip.draw();
  }});

  calBtn.addEventListener("click", function () {{
    var on = calBtn.getAttribute("aria-pressed") !== "true";
    calBtn.setAttribute("aria-pressed", String(on));
    strip.enableCalipers(on);
    readout.textContent = on
      ? "Click one point, then another. Drag either marker to fine-tune."
      : "Measurement off.";
  }});

  resetBtn.addEventListener("click", function () {{
    if (strip._calipers) {{
      strip._calipers.a = null;
      strip._calipers.b = null;
      strip.draw();
      readout.textContent = "Cleared. Click two points to measure again.";
    }}
  }});

  strip.onCaliperChange = function (m) {{
    if (!m) {{ readout.textContent = "Click a second point to measure."; return; }}
    readout.textContent =
      m.ms + " ms  ·  " + m.smallSquares + " small squares (" + m.bigSquares +
      " big)  ·  rate " + m.rateFrom1500 + " bpm";
  }};

  var QUESTIONS = {quiz_json};
  EcgQuiz.render(document.getElementById("quiz"), QUESTIONS);
}})();
</script>
</body>
</html>
"""


def build(r):
    explain = "\n".join("  <p>%s</p>" % e for e in r["explain"])
    table_rows = "\n".join(
        "      <tr><td>%s</td><td>%s</td><td class=\"num\">%s</td></tr>" % (a, b, c)
        for a, b, c in r["table"]
    )
    checklist_rows = "\n".join(
        '    <li><input type="checkbox" id="c%d"><label for="c%d">%s</label>'
        '<span class="answer">%s</span></li>' % (i + 1, i + 1, q, a)
        for i, (q, a) in enumerate(r["checklist"])
    )
    depth_blocks = "\n".join(
        "      <h3>%s</h3>\n      <p>%s</p>" % (h, b) for h, b in r["depth"]
    )

    return PAGE.format(
        title=esc(r["title"]),
        desc=esc(r.get("lead", r["title"])),
        meta=esc(r["meta"]),
        aria=esc("%s ECG strip at 25 mm/s" % r["title"]),
        lead=raw(r["lead"]),
        explain=explain,
        table_rows=table_rows,
        rule=raw(r["rule"]),
        checklist_rows=checklist_rows,
        depth_blocks=depth_blocks,
        rid=r["id"],
        quiz_json=json.dumps(r["quiz"], indent=2),
    )


def main():
    os.makedirs(OUT, exist_ok=True)
    # nsr is hand-written and richer than the template, so leave it alone.
    skip = {"nsr"}
    written = []
    for r in RHYTHMS:
        if r["id"] in skip:
            continue
        path = os.path.join(OUT, r["id"] + ".html")
        open(path, "w").write(build(r))
        written.append(os.path.basename(path))
    print("generated %d pages:" % len(written))
    for w in written:
        print("  ", w)


if __name__ == "__main__":
    main()
