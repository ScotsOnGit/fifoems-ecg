/* Export and merge browser-local learning progress. Typed case answers are never stored. */
(function () {
  "use strict";
  var CASES = "ecg-case-progress-v1";
  var LEADS = "ecg-lead-choice-progress-v1";
  var LEARNING = "ecg-learning-progress-v1";
  var KEY = "ecg-learning-progress-export";
  var el = {
    export: document.getElementById("export-progress"),
    file: document.getElementById("import-progress-file"),
    previewButton: document.getElementById("preview-progress-import"),
    preview: document.getElementById("progress-import-preview"),
    previewText: document.getElementById("progress-import-preview-text"),
    confirm: document.getElementById("confirm-progress-import"),
    cancel: document.getElementById("cancel-progress-import"),
    status: document.getElementById("progress-transfer-status")
  };
  var imported = null;

  function readObject(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    var result = {};
    Object.keys(value).forEach(function (key) {
      if (key !== "__proto__" && key !== "prototype" && key !== "constructor") result[key] = value[key];
    });
    return result;
  }
  function readRecords(value) {
    var result = Object.create(null);
    Object.keys(readObject(value)).forEach(function (id) {
      if (!/^[a-z0-9-]+$/.test(id)) return;
      var record = readObject(value[id]);
      if (Object.keys(record).length) result[id] = record;
    });
    return result;
  }
  function stored(key) {
    try { return readRecords(JSON.parse(localStorage.getItem(key) || "{}")); }
    catch (error) { return {}; }
  }
  function storedLearning() {
    try { return readObject(JSON.parse(localStorage.getItem(LEARNING) || "{}")); }
    catch (error) { return {}; }
  }
  function exportProgress() {
    var payload = {
      format: KEY,
      version: 1,
      exportedAt: new Date().toISOString(),
      progress: { cases: stored(CASES), leadChoices: stored(LEADS), learning: storedLearning() }
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = "ecg-learning-progress-" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.appendChild(link); link.click(); link.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    el.status.textContent = "Progress file downloaded. Keep it somewhere you can access from the other browser.";
  }
  function validate(payload) {
    if (!payload || payload.format !== KEY || payload.version !== 1 || !payload.progress) return null;
    return {
      cases: readRecords(payload.progress.cases),
      leadChoices: readRecords(payload.progress.leadChoices),
      learning: readObject(payload.progress.learning)
    };
  }
  function mergeCases(current, incoming) {
    var result = Object.assign(Object.create(null), current);
    Object.keys(incoming).forEach(function (id) {
      var next = readObject(incoming[id]);
      var old = readObject(result[id]);
      if (!Object.keys(old).length) { result[id] = next; return; }
      var oldHistory = Array.isArray(old.history) ? old.history : [];
      var newHistory = Array.isArray(next.history) ? next.history : [];
      var history = Object.create(null);
      oldHistory.concat(newHistory).forEach(function (entry) {
        if (!entry || typeof entry !== "object") return;
        history[String(entry.at || 0) + "|" + String(entry.type || "") + "|" + String(entry.correct)] = entry;
      });
      var combinedHistory = Object.keys(history).map(function (key) { return history[key]; })
        .sort(function (a, b) { return (a.at || 0) - (b.at || 0); }).slice(-20);
      var oldAt = oldHistory.length ? Number(oldHistory[oldHistory.length - 1].at) || 0 : 0;
      var newAt = newHistory.length ? Number(newHistory[newHistory.length - 1].at) || 0 : 0;
      var winner = newAt > oldAt ? next : old;
      result[id] = Object.assign({}, winner, {
        completed: !!(old.completed || next.completed),
        attempts: Math.max(Number(old.attempts) || 0, Number(next.attempts) || 0),
        history: combinedHistory
      });
    });
    return result;
  }
  function mergeLeads(current, incoming) {
    var result = Object.assign(Object.create(null), current);
    Object.keys(incoming).forEach(function (id) {
      var next = readObject(incoming[id]);
      var old = readObject(result[id]);
      if (!Object.keys(old).length) { result[id] = next; return; }
      var winner = (Number(next.lastAt) || 0) > (Number(old.lastAt) || 0) ? next : old;
      result[id] = Object.assign({}, winner, {
        firstCorrect: typeof old.firstCorrect === "boolean" ? old.firstCorrect : next.firstCorrect,
        attempts: Math.max(Number(old.attempts) || 0, Number(next.attempts) || 0),
        lastAt: Math.max(Number(old.lastAt) || 0, Number(next.lastAt) || 0),
        reviewCorrect: old.reviewCorrect === true || next.reviewCorrect === true ? true : winner.reviewCorrect
      });
    });
    return result;
  }
  function mergeLearning(current, incoming) {
    var result = Object.assign({}, current, incoming);
    ["opened", "completed"].forEach(function (key) {
      var oldList = Array.isArray(current[key]) ? current[key] : [];
      var newList = Array.isArray(incoming[key]) ? incoming[key] : [];
      result[key] = Array.from(new Set(oldList.concat(newList).filter(function (value) { return typeof value === "string"; })));
    });
    if (!current.last || (Number(incoming.last && incoming.last.openedAt) || 0) <= (Number(current.last.openedAt) || 0)) result.last = current.last || incoming.last;
    return result;
  }
  function cancel() {
    imported = null;
    el.file.value = "";
    el.preview.hidden = true;
    el.confirm.disabled = true;
    el.status.textContent = "Import cancelled. Saved progress is unchanged.";
  }

  el.export.addEventListener("click", exportProgress);
  el.file.addEventListener("change", function () {
    imported = null; el.preview.hidden = true; el.confirm.disabled = true;
    el.previewButton.disabled = !el.file.files || !el.file.files.length;
    el.status.textContent = el.previewButton.disabled ? "" : "Progress file selected. Preview the merge before applying it.";
  });
  el.previewButton.addEventListener("click", function () {
    var file = el.file.files && el.file.files[0];
    if (!file) return;
    if (file.size > 5000000) { el.status.textContent = "This file is larger than the 5 MB limit."; return; }
    file.text().then(function (text) {
      var parsed;
      try { parsed = JSON.parse(text); } catch (error) { throw new Error("The selected file is not valid JSON."); }
      imported = validate(parsed);
      if (!imported) throw new Error("This is not a progress file exported by this site.");
      var caseCount = Object.keys(imported.cases).length;
      var leadCount = Object.keys(imported.leadChoices).length;
      var lessons = Array.isArray(imported.learning.completed) ? imported.learning.completed.length : 0;
      el.previewText.textContent = "Ready to merge " + caseCount + " case record" + (caseCount === 1 ? "" : "s") + ", " + leadCount + " lead-choice record" + (leadCount === 1 ? "" : "s") + " and " + lessons + " completed lesson" + (lessons === 1 ? "" : "s") + ". New records are added, case histories and lesson visits are combined, and the most recent case outcome is kept. If a lead-choice record exists in both places, this browser’s original first-try result stays and the latest retry is merged. No records are deleted.";
      el.preview.hidden = false; el.confirm.disabled = false; el.status.textContent = "Review the merge summary before applying it.";
    }).catch(function (error) {
      imported = null; el.preview.hidden = true; el.confirm.disabled = true;
      el.status.textContent = error.message || "The selected progress file could not be read.";
    });
  });
  el.confirm.addEventListener("click", function () {
    if (!imported) return;
    try {
      localStorage.setItem(CASES, JSON.stringify(mergeCases(stored(CASES), imported.cases)));
      localStorage.setItem(LEADS, JSON.stringify(mergeLeads(stored(LEADS), imported.leadChoices)));
      localStorage.setItem(LEARNING, JSON.stringify(mergeLearning(stored(LEARNING), imported.learning)));
    } catch (error) {
      el.status.textContent = "The browser could not save the merged progress. Check available storage and try again.";
      return;
    }
    imported = null; el.preview.hidden = true; el.confirm.disabled = true; el.file.value = ""; el.previewButton.disabled = true;
    el.status.textContent = "Progress merged in this browser. Refresh the page to update the totals.";
  });
  el.cancel.addEventListener("click", cancel);
})();
