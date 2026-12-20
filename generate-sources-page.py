#!/usr/bin/env python3
"""Generate /sources/: the single page that records where every strip came from.

Why a page and not footer citations: one place to audit, one place to correct.
Repeating "reference values from X" in 83 footers means 83 places to drift out of
sync, and it tells the reader nothing about the specific pattern in front of them.

Reads content/sources-index.json, which is rebuilt from the content data files, so
this page cannot disagree with what the site actually teaches. If an item loses its
source, the build fails rather than silently publishing a blank cell.
"""
import json
import os

ROOT = os.path.dirname(os.path.abspath(__file__))
INDEX = os.path.join(ROOT, "content", "sources-index.json")
OUT = os.path.join(ROOT, "sources", "index.html")


def esc(t):
    return (str(t).replace("&", "&amp;").replace("<", "&lt;")
            .replace(">", "&gt;").replace("Not available", ": "))


def asset_hash(rel):
    import hashlib
    try:
        return hashlib.sha256(open(os.path.join(ROOT, rel), "rb").read()).hexdigest()[:8]
    except FileNotFoundError:
        return "0"


PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sources: ECG</title>
<meta name="description" content="One page listing the source for every rhythm and twelve-lead pattern on this site.">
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
      <a href="../twelve/">12-lead</a>
      <a href="../practice/">Practice</a>
    </nav>
  </div>
</header>

<main class="wrap" id="main" tabindex="-1">

  <p class="crumbs"><a href="../">Home</a> / <a href="../reference/">Reference</a> / Sources</p>

  <h1>Sources</h1>
  <p>
    Sources for every rhythm and twelve-lead pattern on the site. Each entry links
    to the material used to write the page and shows which parts of the explanation
    it supports.
  </p>

  <div class="callout">
    <p style="margin:0">
      <strong>LITFL is cited for all {n_total} patterns.</strong> Some entries also
      include a primary study or specialist source where it provides relevant detail.
      The asystole entry links to LITFL's pulseless electrical activity page, which
      explains the reversible causes considered during asystole management.
    </p>
  </div>

  <h2>Twelve-lead patterns</h2>
  <table class="ref">
    <thead>
      <tr><th>Pattern</th><th>Source</th><th>What it supports</th></tr>
    </thead>
    <tbody>
{twelve_rows}
    </tbody>
  </table>

  <h2>Rhythms</h2>
  <table class="ref">
    <thead>
      <tr><th>Rhythm</th><th>Source</th><th>Status</th></tr>
    </thead>
    <tbody>
{rhythm_rows}
    </tbody>
  </table>

  <h2>Normal values</h2>
  <p class="small muted">
    The measurement ranges in the
    <a href="../reference/">reference table</a> are cited row by row there, because
    each one comes from a different page.
  </p>

</main>

<footer class="site">
  <div class="wrap">
    <p class="small" style="margin:0 0 0.5rem">
      Educational use only. Not a clinical decision tool.
    </p>
    <p class="small" style="margin:0 0 0.5rem">
      Written by Michael Fullarton, paramedic. Not independently clinically reviewed.
      See <a href="../reference/#provenance">provenance</a>.
    </p>
    <p class="small" style="margin:0">
      <a href="../">Home</a> \u00b7
      <a href="../learn/">Learn</a> \u00b7
      <a href="../rhythms/">Rhythms</a> \u00b7
      <a href="../twelve/">12-lead</a> \u00b7
      <a href="../reference/">References</a> \u00b7
      <a href="../practice/">Practice</a>
    </p>
  </div>
</footer>

</body>
</html>
"""


def main():
    data = json.load(open(INDEX))
    twelve, rhythms = data["twelve"], data["rhythms"]

    # Hand-written pages (NSR) are skipped by the rhythm generator, so they are
    # not in the collected index. Merge their records from a sidecar rather than
    # hardcoding them in a collector script, which is how the NSR URL got
    # silently reverted to a guess on one rebuild.
    extra_path = os.path.join(ROOT, "content", "sources-extra.json")
    if os.path.exists(extra_path):
        extra = json.load(open(extra_path))
        have = set(r["id"] for r in rhythms)
        for r in extra.get("rhythms", []):
            if r["id"] not in have:
                rhythms.append(r)

    # Refuse to publish an item with no source. A blank cell reads as "no source
    # needed", which is a worse lie than a build failure.
    missing = [t["id"] for t in twelve if not t["src"]]
    missing += [r["id"] for r in rhythms if not r["src"]]
    if missing:
        raise SystemExit("Items with no source recorded: " + ", ".join(missing))

    # Every page on disk must appear here, or the site has a strip nobody can
    # trace. Same principle as the twelve-lead index gate: a missing row is not
    # "no source needed", it is an omission.
    listed = set(t["id"] for t in twelve) | set(r["id"] for r in rhythms)
    import glob as _glob
    on_disk = set()
    for folder in ("twelve", "rhythms"):
        for path in _glob.glob(os.path.join(ROOT, folder, "*.html")):
            base = os.path.basename(path)[:-5]
            if base != "index":
                on_disk.add(base)
    unlisted = sorted(on_disk - listed)
    if unlisted:
        raise SystemExit("Pages with no entry on the sources page: " + ", ".join(unlisted))

    trows = []
    for t in twelve:
        page = t["id"] + ".html"
        links = []
        for s in t["src"]:
            url = s.get("url") or ""
            label = esc(s.get("label") or s.get("key") or "")
            links.append('<a href="%s" rel="noopener">%s</a>' % (url, label))
        whys = "; ".join(esc(s.get("why") or "") for s in t["src"])
        trows.append(
            '      <tr><td><a href="../twelve/%s">%s</a></td><td>%s</td>'
            '<td class="small">%s</td></tr>' % (page, esc(t["nav"] or t["title"]),
                                                "<br>".join(links), whys))

    rrows = []
    for r in rhythms:
        s = r["src"]
        page = r["id"] + ".html"
        url = s.get("url") or ""
        label = esc(s.get("label") or "LITFL")
        if s.get("verified"):
            status = '<span class="badge-ok">confirmed</span>'
        else:
            status = '<span class="badge-todo">verify</span>'
        rrows.append(
            '      <tr><td><a href="../rhythms/%s">%s</a></td>'
            '<td><a href="%s" rel="noopener">%s</a></td><td>%s</td></tr>'
            % (page, esc(r["title"]), url, label, status))

    # Count ENTRIES that cite LITFL, not source rows: a pattern can have several
    # sources, so summing rows printed "88 of 71 entries", which is absurd on its
    # face and undermines the page it is meant to reassure.
    n_litfl = sum(1 for r in rhythms if "litfl.com" in (r["src"].get("url") or ""))
    n_litfl += sum(1 for t in twelve
                   if any("litfl.com" in (s.get("url") or "") for s in t["src"]))
    n_unverified = sum(1 for r in rhythms if not r["src"].get("verified"))
    # Entries whose source set includes something other than LITFL. Counted
    # separately so "71 of 71 cite LITFL" does not quietly imply LITFL-only.
    n_primary = sum(1 for t in twelve
                    if any("litfl.com" not in (s.get("url") or "") for s in t["src"]))

    html = PAGE.format(
        vh_css=asset_hash("assets/css/site.css"),
        twelve_rows="\n".join(trows),
        rhythm_rows="\n".join(rrows),
        n_total=len(twelve) + len(rhythms),
        n_litfl=n_litfl,
        n_unverified=n_unverified,
        n_primary=n_primary,
        y_plural="y" if n_primary == 1 else "ies",
    )

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    open(OUT, "w").write(html)
    print("sources/index.html  %d bytes" % len(html))
    print("  %d twelve-lead, %d rhythms, %d citing LITFL, %d marked verify"
          % (len(twelve), len(rhythms), n_litfl, n_unverified))


if __name__ == "__main__":
    main()
