(function () {
  "use strict";
  var input = document.getElementById("site-search-input");
  var form = document.getElementById("site-search-form");
  var results = document.getElementById("site-search-results");
  var status = document.getElementById("site-search-status");
  if (!input || !form || !results || !status) return;

  function normalise(value) {
    return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
      .replace(/[^a-z0-9]+/g, " ").trim();
  }

  function makeResult(item, hrefPrefix) {
    var li = document.createElement("li");
    li.className = "search-result";
    var link = document.createElement("a");
    link.href = hrefPrefix + item.url;
    var type = document.createElement("span");
    type.className = "result-type";
    type.textContent = item.type;
    var title = document.createElement("span");
    title.className = "result-title";
    title.textContent = item.title;
    var summary = document.createElement("span");
    summary.className = "result-summary";
    var text = (item.summary || "").replace(/\s+/g, " ").trim();
    if (text.length > 220) text = text.slice(0, 217).replace(/\s+\S*$/, "") + "…";
    summary.textContent = text;
    link.appendChild(type);
    link.appendChild(title);
    if (text) link.appendChild(summary);
    li.appendChild(link);
    return li;
  }

  var indexPromise = fetch("../content/search-index.json?v=checker-20261218").then(function (response) {
    if (!response.ok) throw new Error("Search index could not be loaded.");
    return response.json();
  });

  function search() {
    var query = input.value.trim();
    results.textContent = "";
    if (!query) {
      status.textContent = "Type a search to find matching pages and cases.";
      return;
    }
    status.textContent = "Searching…";
    var terms = normalise(query).split(/\s+/).filter(Boolean);
    var normalQuery = normalise(query);
    indexPromise.then(function (items) {
      var ranked = items.map(function (item) {
        var title = normalise(item.title);
        var body = normalise(item.text);
        var keywords = normalise(item.keywords || "");
        var combined = title + " " + body;
        var words = new Set(combined.split(/\s+/));
        if (!terms.every(function (term) { return words.has(term); })) return null;
        var numberTerms = terms.filter(function (term) { return /^\d+$/.test(term); });
        if (numberTerms.length && !combined.includes(numberTerms.join(" "))) return null;
        var score = title === normalQuery ? 100 : 0;
        if (title.includes(normalQuery)) score += 35;
        score += { "12-lead pattern": 4, "Rhythm": 4, "Lesson": 3, "Clinical case": 1,
          "Practice": 0, "ECG learning": -8, "Sources": -8, "Reference": -5 }[item.type] || 0;
        terms.forEach(function (term) {
          score += title.split(/\s+/).includes(term) ? 12 : keywords.split(/\s+/).includes(term) ? 8 : 2;
        });
        return { item: item, score: score };
      }).filter(Boolean).sort(function (a, b) {
        return b.score - a.score || a.item.title.localeCompare(b.item.title);
      });

      var shown = ranked.slice(0, 24);
      var prefix = new URL("../", window.location.href).pathname;
      shown.forEach(function (entry) { results.appendChild(makeResult(entry.item, prefix)); });
      status.textContent = ranked.length
        ? "Showing " + shown.length + " of " + ranked.length + " matches."
        : "No matches found. Try a shorter term, a lead name or a common abbreviation.";
      var nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set("q", query);
      window.history.replaceState(null, "", nextUrl);
    }).catch(function () {
      status.textContent = "Search is temporarily unavailable. Please refresh and try again.";
    });
  }

  form.addEventListener("submit", function (event) { event.preventDefault(); search(); });
  var timer;
  input.addEventListener("input", function () {
    window.clearTimeout(timer);
    timer = window.setTimeout(search, 120);
  });
  input.value = new URLSearchParams(window.location.search).get("q") || "";
  if (input.value) search();
})();
