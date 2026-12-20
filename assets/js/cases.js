/* Free-response clinical case practice. The answer key is deliberately broad,
   with a manual self-check for clinically equivalent wording it does not know. */
(function () {
  "use strict";

  var el = {
    category: document.getElementById("case-category"),
    title: document.getElementById("case-title"),
    scenario: document.getElementById("case-scenario"),
    position: document.getElementById("case-position"),
    total: document.getElementById("case-total"),
    scope: document.getElementById("case-scope"),
    checked: document.getElementById("case-checked"),
    correct: document.getElementById("case-correct"),
    completed: document.getElementById("case-completed"),
    reviewCount: document.getElementById("case-review-count"),
    setProgress: document.getElementById("case-set-progress"),
    sessionSummary: document.getElementById("case-session-summary"),
    sessionSummaryBody: document.getElementById("case-session-summary-body"),
    reviewMissed: document.getElementById("review-missed"),
    comparisonSection: document.getElementById("comparison-section"),
    comparisonDetails: document.getElementById("comparison-details"),
    comparisonPrompt: document.getElementById("comparison-prompt"),
    comparisonCurrent: document.getElementById("comparison-current"),
    comparisonOther: document.getElementById("comparison-other"),
    comparisonReveal: document.getElementById("comparison-reveal"),
    comparisonNotes: document.getElementById("comparison-notes"),
    comparisonCurrentLink: document.getElementById("comparison-current-link"),
    comparisonOtherLink: document.getElementById("comparison-other-link"),
    comparisonHeadings: document.querySelectorAll(".comparison-card h3"),
    twelveView: document.getElementById("twelve-view"),
    twelveCanvas: document.getElementById("twelve-canvas"),
    lead2View: document.getElementById("lead2-view"),
    lead2Canvas: document.getElementById("lead2-canvas"),
    rhythmView: document.getElementById("rhythm-view"),
    rhythmCanvas: document.getElementById("rhythm-canvas"),
    ecgDescription: document.getElementById("ecg-text-alternative"),
    ecgTextFindings: document.getElementById("ecg-text-findings"),
    ecgAccessibilityHint: document.getElementById("ecg-accessibility-hint"),
    toggleTwelve: document.getElementById("toggle-twelve"),
    zoomButtons: document.querySelectorAll(".ecg-zoom-toggle"),
    summaryBuilderButton: document.getElementById("build-summary"),
    summaryBuilderFeedback: document.getElementById("summary-builder-feedback"),
    rateAnswer: document.getElementById("rate-answer"),
    checkRate: document.getElementById("check-rate"),
    rateFeedback: document.getElementById("rate-feedback"),
    mode: document.getElementById("case-mode"),
    modeDescription: document.getElementById("mode-description"),
    confidenceChoices: document.querySelectorAll('input[name="case-confidence"]'),
    confidenceHistory: document.getElementById("confidence-history"),
    caseHistory: document.getElementById("case-attempt-history"),
    caseHistorySummary: document.getElementById("case-attempt-history-summary"),
    caseHistoryList: document.getElementById("case-attempt-history-list"),
    timerDurationControl: document.getElementById("timer-duration-control"),
    timerDuration: document.getElementById("timer-duration"),
    timerStatus: document.getElementById("case-timer"),
    measureSection: document.getElementById("measure-section"),
    measureDetails: document.getElementById("measure-details"),
    guideSection: document.getElementById("guide-section"),
    guideDetails: document.getElementById("guide-details"),
    guideStripNote: document.getElementById("guide-strip-note"),
    guideProgress: document.getElementById("guide-progress"),
    guideFieldset: document.getElementById("guide-fieldset"),
    guideQuestion: document.getElementById("guide-question"),
    guideOptions: document.getElementById("guide-options"),
    guideFeedback: document.getElementById("guide-feedback"),
    guideCheck: document.getElementById("guide-check"),
    guideExplain: document.getElementById("guide-explain"),
    guideNext: document.getElementById("guide-next"),
    guideRestart: document.getElementById("guide-restart"),
    diagnosisAnswer: document.getElementById("diagnosis-answer"),
    summaryAnswer: document.getElementById("summary-answer"),
    checkDiagnosis: document.getElementById("check-diagnosis"),
    diagnosisFeedback: document.getElementById("diagnosis-feedback"),
    reveal: document.getElementById("reveal-discussion"),
    discussion: document.getElementById("discussion"),
    revealedDiagnosis: document.getElementById("revealed-diagnosis"),
    findingsScore: document.getElementById("findings-score"),
    findings: document.getElementById("findings-list"),
    additionalLeads: document.getElementById("additional-leads-question"),
    additionalLeadsPrompt: document.getElementById("additional-leads-prompt"),
    additionalLeadsProgress: document.getElementById("additional-leads-progress"),
    additionalLeadsOptions: document.getElementById("additional-leads-options"),
    checkAdditionalLeads: document.getElementById("check-additional-leads"),
    additionalLeadsFeedback: document.getElementById("additional-leads-feedback"),
    additionalLeadsSource: document.getElementById("additional-leads-source"),
    additionalLeadsPlacementLink: document.getElementById("additional-leads-placement-link"),
    openAdditionalLeadsPlacement: document.getElementById("open-additional-leads-placement"),
    leadChoiceStats: document.getElementById("lead-choice-stats"),
    fullPage: document.getElementById("full-page-link"),
    selfCorrect: document.getElementById("self-correct"),
    next: document.getElementById("next-case"),
  };

  var cases = [];
  var caseBank = [];
  var currentIndex = 0;
  var currentCase = null;
  var strip = null;
  var twelve = null;
  var lead2 = null;
  var checkedCount = 0;
  var correctCount = 0;
  var guideSteps = [];
  var guideIndex = 0;
  var measurement = null;
  var mode = "guided";
  var submitted = false;
  var timerInterval = null;
  var timerStartedAt = 0;
  var timerLimitSeconds = 90;
  var timerExpired = false;
  var suggestedFindings = 0;
  var normalCases = [];
  var reviewCases = [];
  var reviewing = false;
  var comparisonCurrentLead = null;
  var comparisonOtherLead = null;
  var comparisonPair = null;
  var comparisonOtherCase = null;
  var comparisonAvailable = false;
  var sessionAttempts = [];
  var sessionLeadAttempts = [];
  var progress = readProgress();
  var progressKey = "ecg-case-progress-v1";
  var leadChoiceProgressKey = "ecg-lead-choice-progress-v1";
  var leadChoiceProgress = readLeadChoiceProgress();

  function readProgress() {
    try {
      var value = JSON.parse(localStorage.getItem("ecg-case-progress-v1") || "{}");
      if (!value || typeof value !== "object" || Array.isArray(value)) return {};
      var total = totalCaseAttempts(value);
      Object.keys(value).forEach(function (id) {
        var item = value[id];
        if (!item || !item.completed || typeof item.spacedDueAfter === "number") return;
        item.spacedLevel = 0;
        item.spacedDueAfter = Math.max(0, total - (item.attempts || 0)) + 3;
      });
      try { localStorage.setItem("ecg-case-progress-v1", JSON.stringify(value)); } catch (error) { /* Progress remains available in memory. */ }
      return value;
    }
    catch (error) { return {}; }
  }

  var REVIEW_GAPS = [3, 6, 10, 15, 21];

  function totalCaseAttempts(records) {
    return Object.keys(records || {}).reduce(function (total, id) {
      return total + (records[id] && Number(records[id].attempts) || 0);
    }, 0);
  }

  function caseIsDue(item, records) {
    var record = records && records[item.id];
    if (!record || typeof record.spacedDueAfter !== "number") return false;
    var otherAttempts = totalCaseAttempts(records) - (Number(record.attempts) || 0);
    return otherAttempts >= record.spacedDueAfter;
  }

  function dueCases(items) {
    return (items || []).filter(function (item) { return caseIsDue(item, progress); });
  }

  function readLeadChoiceProgress() {
    try {
      var value = JSON.parse(localStorage.getItem("ecg-lead-choice-progress-v1") || "{}");
      return value && typeof value === "object" && !Array.isArray(value) ? value : {};
    } catch (error) { return {}; }
  }

  function updateLeadChoiceStats() {
    var tracked = caseBank.filter(function (item) { return item.additionalLeads && leadChoiceProgress[item.id]; });
    var firstTryCorrect = tracked.filter(function (item) { return leadChoiceProgress[item.id].firstCorrect; }).length;
    el.leadChoiceStats.textContent = firstTryCorrect + "/" + tracked.length + " answered";
  }

  function saveLeadChoiceResult(correct) {
    var record = leadChoiceProgress[currentCase.id];
    if (!record) {
      record = { firstCorrect: correct, attempts: 1, lastAt: Date.now() };
      leadChoiceProgress[currentCase.id] = record;
    } else {
      record.attempts = (record.attempts || 1) + 1;
      record.lastCorrect = correct;
      record.lastAt = Date.now();
      if (record.firstCorrect === false) record.reviewCorrect = correct;
    }
    try { localStorage.setItem(leadChoiceProgressKey, JSON.stringify(leadChoiceProgress)); }
    catch (error) { /* Keep the score for this session if storage is unavailable. */ }
    updateLeadChoiceStats();
  }

  function saveProgress() {
    try { localStorage.setItem(progressKey, JSON.stringify(progress)); }
    catch (error) { /* Progress remains usable for this session if storage is unavailable. */ }
    updateStats();
  }

  function renderCaseSetProgress() {
    if (!normalCases.length) { el.setProgress.hidden = true; return; }
    var completed = normalCases.filter(function (item) { return progress[item.id] && progress[item.id].completed; }).length;
    var missed = normalCases.filter(function (item) { return progress[item.id] && progress[item.id].review; }).length;
    var due = dueCases(normalCases).length;
    el.setProgress.textContent = "Saved progress in this set: " + completed + " of " + normalCases.length + " checked · " + missed + " latest misses · " + due + " due to revisit. Overall saved progress is shown in the case library.";
    el.setProgress.hidden = false;
  }

  function resetECGZoom() {
    document.querySelectorAll(".ecg-zoom-toggle").forEach(function (button) {
      var region = document.getElementById(button.getAttribute("data-scroll"));
      if (region) { region.classList.remove("is-zoomed"); region.scrollLeft = 0; }
      button.setAttribute("aria-pressed", "false");
      button.textContent = button.getAttribute("data-zoom");
    });
  }

  function buildStructuredSummary() {
    var fields = [
      ["Rate", "summary-rate"], ["Rhythm", "summary-rhythm"], ["Axis", "summary-axis"],
      ["Intervals", "summary-intervals"], ["Key changes", "summary-changes"]
    ];
    var parts = fields.map(function (field) {
      var value = document.getElementById(field[1]).value.trim();
      return value ? field[0] + ": " + value : "";
    }).filter(Boolean);
    if (!parts.length) {
      el.summaryBuilderFeedback.textContent = "Enter at least one observation first.";
      return;
    }
    el.summaryAnswer.value = parts.join(". ") + ".";
    el.summaryBuilderFeedback.textContent = "Structured summary added to the interpretation box. It remains on this page only.";
    el.summaryAnswer.focus();
  }

  function setProgress(review, countAttempt, forceCorrect) {
    var item = progress[currentCase.id] || { completed: false, review: false };
    var previousAttempts = Number(item.attempts) || 0;
    var otherAttemptsBefore = totalCaseAttempts(progress) - previousAttempts;
    var wasDue = caseIsDue(currentCase, progress);
    item.completed = true;
    item.review = !!review;
    if (countAttempt) {
      var correct = !!currentCase.recognised;
      var confidenceChoice = document.querySelector('input[name="case-confidence"]:checked');
      item.attempts = (item.attempts || 0) + 1;
      item.correct = correct;
      item.confidence = confidenceChoice ? Number(confidenceChoice.value) : null;
      item.confidentMiss = !correct && item.confidence === 3;
      item.practiceMode = mode;
      if (!correct) {
        item.spacedLevel = 0;
        item.spacedDueAfter = otherAttemptsBefore + 3;
      } else if (typeof item.spacedDueAfter !== "number") {
        item.spacedLevel = 0;
        item.spacedDueAfter = otherAttemptsBefore + 3;
      } else if (wasDue) {
        item.spacedLevel = Math.min((item.spacedLevel || 0) + 1, REVIEW_GAPS.length - 1);
        item.spacedDueAfter = otherAttemptsBefore + REVIEW_GAPS[item.spacedLevel];
      }
      if (mode === "timed") {
        item.timeLimitSeconds = timerLimitSeconds;
        item.timeElapsedSeconds = Math.floor((Date.now() - timerStartedAt) / 1000);
        item.timedOut = timerExpired;
      }
      item.history = item.history || [];
      item.history.push({
        type: "answer",
        at: Date.now(),
        correct: correct,
        confidence: item.confidence,
        mode: mode,
        timedOut: mode === "timed" ? timerExpired : null,
        timeLimitSeconds: mode === "timed" ? timerLimitSeconds : null,
        timeElapsedSeconds: mode === "timed" ? item.timeElapsedSeconds : null
      });
      if (item.history.length > 20) item.history = item.history.slice(-20);
    } else if (forceCorrect) {
      item.correct = true;
      item.review = false;
      item.confidentMiss = false;
      item.spacedLevel = 0;
      item.spacedDueAfter = totalCaseAttempts(progress) - previousAttempts + 3;
      item.history = item.history || [];
      item.history.push({ type: "self-review", at: Date.now(), correct: true });
      if (item.history.length > 20) item.history = item.history.slice(-20);
    }
    progress[currentCase.id] = item;
    saveProgress();
  }

  function measureControls() {
    function byId(id) { return document.getElementById("measure-" + id); }
    return { task: byId("task"), lead: byId("lead"), prompt: byId("prompt"),
      a: byId("a"), b: byId("b"), readout: byId("readout"), feedback: byId("feedback"),
      check: byId("check"), reveal: byId("reveal"), clear: byId("clear") };
  }

  function updateMode() {
    var timed = mode === "timed";
    var awaiting = (mode === "assessment" || timed) && !submitted;
    el.timerDurationControl.hidden = !timed;
    el.timerStatus.hidden = !timed;
    el.timerDuration.disabled = submitted;
    el.confidenceChoices.forEach(function (input) { input.disabled = submitted; });
    el.guideSection.hidden = mode === "independent" || awaiting || !guideSteps.length;
    el.measureSection.hidden = awaiting;
    el.comparisonSection.hidden = awaiting || !comparisonAvailable;
    el.checkRate.hidden = awaiting;
    el.reveal.hidden = awaiting;
    el.checkDiagnosis.textContent = awaiting ? "Submit interpretation" : "Check answer";
    el.modeDescription.textContent = {
      guided: "Use the optional guide and calipers as you interpret the ECG.",
      independent: "Interpret the ECG independently. Calipers are available if you need them.",
      assessment: "Submit your interpretation to unlock feedback and review tools. Changing mode restarts this case.",
      timed: "Work independently against the selected time limit. If time runs out, finish when ready; the attempt will be marked over time."
    }[mode];
  }

  function stopCaseTimer() {
    if (timerInterval) window.clearInterval(timerInterval);
    timerInterval = null;
  }

  function startCaseTimer() {
    stopCaseTimer();
    timerExpired = false;
    timerStartedAt = 0;
    if (mode !== "timed") return;
    timerLimitSeconds = Number(el.timerDuration.value) || 90;
    timerStartedAt = Date.now();
    el.timerStatus.className = "case-feedback case-timer";
    function tick() {
      var remaining = timerLimitSeconds - Math.floor((Date.now() - timerStartedAt) / 1000);
      if (remaining <= 0) {
        timerExpired = true;
        stopCaseTimer();
        el.timerStatus.setAttribute("aria-live", "polite");
        el.timerStatus.className = "case-feedback case-timer neutral";
        el.timerStatus.textContent = "Time limit reached. Finish your interpretation when ready; this attempt will be recorded as over time.";
        return;
      }
      var minutes = Math.floor(remaining / 60);
      var seconds = String(remaining % 60).padStart(2, "0");
      el.timerStatus.textContent = "Time remaining: " + minutes + ":" + seconds;
    }
    tick();
    timerInterval = window.setInterval(tick, 1000);
  }

  function openMeasure() {
    if (!el.measureDetails.open || !currentCase) return;
    if (!measurement) {
      measurement = new EcgCaseMeasure(document.getElementById("measure-canvas"),
        twelve || strip, currentCase, measureControls());
    } else measurement.draw();
  }

  function renderGuideStep() {
    var step = guideSteps[guideIndex];
    el.guideOptions.textContent = "";
    el.guideFieldset.hidden = false;
    el.guideCheck.hidden = false;
    el.guideExplain.hidden = false;
    el.guideNext.hidden = true;
    el.guideRestart.hidden = true;
    setFeedback(el.guideFeedback, "", "");
    el.guideProgress.textContent = "Feature " + (guideIndex + 1) + " of " + guideSteps.length + " · " + step.title;
    el.guideQuestion.textContent = step.question;
    shuffle(Object.keys(step.options)).forEach(function (key) {
      var label = document.createElement("label");
      var input = document.createElement("input");
      input.type = "radio";
      input.name = "guide-option";
      input.value = key;
      label.appendChild(input);
      label.appendChild(document.createTextNode(step.options[key]));
      el.guideOptions.appendChild(label);
    });
  }

  function finishGuideStep(revealed) {
    var step = guideSteps[guideIndex];
    setFeedback(el.guideFeedback, (revealed ? "Explanation. " : "Correct. ") + step.note, revealed ? "neutral" : "good");
    el.guideFieldset.disabled = true;
    el.guideCheck.hidden = true;
    el.guideExplain.hidden = true;
    el.guideNext.textContent = guideIndex === guideSteps.length - 1 ? "Finish guide" : "Next feature →";
    el.guideNext.hidden = false;
  }

  function checkGuideStep() {
    var selected = el.guideOptions.querySelector("input:checked");
    if (!selected) {
      setFeedback(el.guideFeedback, "Select a finding first.", "neutral");
    } else if (selected.value === guideSteps[guideIndex].answer) {
      finishGuideStep(false);
    } else {
      setFeedback(el.guideFeedback, "Look at the tracing again and try another finding, or show the explanation.", "neutral");
    }
  }

  function nextGuideStep() {
    if (guideIndex < guideSteps.length - 1) {
      guideIndex++;
      el.guideFieldset.disabled = false;
      renderGuideStep();
      return;
    }
    el.guideProgress.textContent = "Guide complete · " + guideSteps.length + " features reviewed";
    el.guideFieldset.hidden = true;
    el.guideCheck.hidden = true;
    el.guideExplain.hidden = true;
    el.guideNext.hidden = true;
    el.guideRestart.hidden = false;
    setFeedback(el.guideFeedback, "Use your findings to write the overall interpretation below.", "good");
  }

  function resetGuide() {
    guideSteps = window.EcgCaseGuide ? window.EcgCaseGuide.steps(currentCase.id) : [];
    guideIndex = 0;
    el.guideDetails.open = false;
    el.guideStripNote.hidden = currentCase.type !== "rhythm";
    el.guideDetails.parentElement.hidden = !guideSteps.length;
    el.guideFieldset.disabled = false;
    if (guideSteps.length) renderGuideStep();
  }

  function shuffle(list) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = list[i]; list[i] = list[j]; list[j] = tmp;
    }
    return list;
  }

  function normaliseAnswer(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/[’']/g, "")
      .replace(/\btype\s+1\b/g, "type i")
      .replace(/\btype\s+2\b/g, "type ii")
      .replace(/\b1\b/g, "i")
      .replace(/\b2\b/g, "ii")
      .replace(/\bfirst degree\b/g, "first degree")
      .replace(/\bsecond degree\b/g, "second degree")
      .replace(/[^a-z0-9]+/g, " ")
      .trim()
      .replace(/\s+/g, " ")
      .replace(/\bste\b/g, "st elevation")
      .replace(/\br\s+prime\b/g, "rprime")
      .replace(/\b(?:waves|complexes|leads|intervals|resets|lengthens|followed|preceded|precedes)\b/g,
        function (word) {
          return { waves: "wave", complexes: "complex", leads: "lead", intervals: "interval",
            resets: "reset", lengthens: "lengthen", followed: "follow", preceded: "precede",
            precedes: "precede" }[word];
        })
      .replace(/\b(?:widened|widening)\b/g, "widen")
      .replace(/\bindependently\b/g, "independent")
      .replace(/\bdropped\b/g, "drop");
  }

  function summarySuggestsFinding(summary, alternatives) {
    var words = normaliseAnswer(summary).split(" ").filter(Boolean);
    if (!words.length) return false;
    var set = Object.create(null);
    words.forEach(function (word) { set[word] = true; });
    return (alternatives || []).some(function (group) {
      return group.every(function (word) { return set[normaliseAnswer(word)]; });
    });
  }

  function matchedDiagnosisGroup(answer, groups) {
    var normalised = normaliseAnswer(answer);
    // Do not mark negated or provisional wording correct. Previously, a bag of
    // matching keywords could accept phrases such as “not inferior STEMI” or a differential.
    if (/\b(?:not|no|without|unlikely|exclude|excluding|rule out|rules out|cannot|cant|possible|possibly|maybe|suspect|suspected|consider|versus|vs|differential|uncertain)\b/.test(normalised)) return null;
    var words = normalised.split(" ").filter(Boolean);
    return (groups || []).find(function (group) {
      if (!group.length) return false;
      // Keep accepted terms in order, allowing a few natural connector words.
      // This avoids collecting unrelated keywords while accepting phrases such
      // as “inferior territory ST elevation myocardial infarction”.
      var phraseWords = group.reduce(function (all, term) {
        return all.concat(normaliseAnswer(term).split(" ").filter(Boolean));
      }, []);
      if (!phraseWords.length) return false;
      for (var start = 0; start < words.length; start++) {
        if (words[start] !== phraseWords[0]) continue;
        var cursor = start + 1;
        var matched = true;
        for (var part = 1; part < phraseWords.length; part++) {
          var limit = Math.min(words.length, cursor + 3);
          while (cursor < limit && words[cursor] !== phraseWords[part]) cursor++;
          if (cursor >= limit || words[cursor] !== phraseWords[part]) { matched = false; break; }
          cursor++;
        }
        if (matched && cursor - start <= phraseWords.length + 4) return true;
      }
      return false;
    }) || null;
  }

  function showDiagnosisFeedback(matched, revealed) {
    var box = el.diagnosisFeedback;
    box.textContent = "";
    box.className = "case-feedback " + (matched ? "good" : "neutral");
    var message = document.createElement("p");
    message.textContent = matched
      ? "Recognised as " + currentCase.diagnosis + ". Compare the ECG features that support this interpretation:"
      : (revealed
        ? "The checker did not match your wording. The case's teaching label is " + currentCase.diagnosis + ". Compare it with the ECG findings below; if your wording is equivalent, use the self-review button."
        : "I could not match this wording to an accepted label. That does not automatically make your interpretation wrong. Check whether you named the specific rhythm or territory, then reveal the findings and use self-review if your wording is equivalent.");
    box.appendChild(message);
    if (!matched) {
      var accepted = (currentCase.matchGroups || []).slice(0, 4).map(function (group) { return group.join(" "); });
      if (accepted.length) {
        var hint = document.createElement("p");
        hint.className = "case-muted small";
        hint.textContent = "Labels the checker recognises include: " + accepted.join("; ") + ". Review the findings, then use self-review if your wording means the same thing.";
        box.appendChild(hint);
      }
    }
    if (matched) {
      var features = currentCase.findings.length > 1 ? currentCase.findings.slice(0, -1) : currentCase.findings;
      var list = document.createElement("ul");
      list.className = "case-findings";
      features.forEach(function (finding) {
        var item = document.createElement("li");
        item.textContent = finding;
        list.appendChild(item);
      });
      box.appendChild(list);
    }
  }

  function setFeedback(node, message, style) {
    node.className = message ? "case-feedback " + (style || "") : "";
    node.textContent = message || "";
  }

  function destroyViews() {
    if (measurement) measurement.destroy();
    measurement = null;
    document.getElementById("measure-task").textContent = "";
    document.getElementById("measure-lead").textContent = "";
    if (strip && strip.destroy) strip.destroy();
    if (twelve && twelve.destroy) twelve.destroy();
    if (lead2 && lead2.destroy) lead2.destroy();
    if (comparisonCurrentLead && comparisonCurrentLead.destroy) comparisonCurrentLead.destroy();
    if (comparisonOtherLead && comparisonOtherLead.destroy) comparisonOtherLead.destroy();
    strip = twelve = lead2 = null;
    comparisonCurrentLead = comparisonOtherLead = null;
  }

  function renderComparison(item) {
    var pair = window.EcgCaseGuide && window.EcgCaseGuide.comparison(item.id);
    var other = pair && caseBank.filter(function (candidate) { return candidate.id === pair.with; })[0];
    comparisonAvailable = !!(pair && other && item.type === "twelve" && other.type === "twelve");
    comparisonPair = comparisonAvailable ? pair : null;
    comparisonOtherCase = comparisonAvailable ? other : null;
    el.comparisonSection.hidden = !comparisonAvailable || (mode === "assessment" && !submitted);
    if (!comparisonAvailable) return;
    comparisonPair = pair;
    comparisonOtherCase = other;
    el.comparisonDetails.open = false;
    el.comparisonPrompt.textContent = pair.prompt;
    el.comparisonNotes.textContent = "";
    el.comparisonNotes.hidden = true;
    el.comparisonReveal.hidden = false;
    el.comparisonCurrentLink.href = item.page;
    el.comparisonOtherLink.href = other.page;
    el.comparisonHeadings[0].textContent = "ECG A · " + (item.title || "This case");
    el.comparisonHeadings[1].textContent = "ECG B · " + (other.title || "Similar pattern");
    el.comparisonCurrentLead = null;
    el.comparisonOtherLead = null;
    el.comparisonReveal.onclick = function () {
      el.comparisonNotes.textContent = "";
      pair.notes.forEach(function (note) {
        var li = document.createElement("li");
        li.textContent = note;
        el.comparisonNotes.appendChild(li);
      });
      el.comparisonNotes.hidden = false;
      el.comparisonReveal.hidden = true;
    };
  }

  function rateFor(item) {
    if (item.rate) return item.rate;
    if (item.type === "twelve") return Ecg12Specs.get(item.spec).rate || 72;
    var rhythm = Ecg.RHYTHMS[item.rhythm];
    return rhythm && rhythm.rate ? rhythm.rate : 72;
  }

  function renderViews(item) {
    destroyViews();
    el.twelveView.hidden = item.type !== "twelve";
    el.lead2View.hidden = item.type !== "twelve";
    el.rhythmView.hidden = item.type !== "rhythm";
    el.toggleTwelve.setAttribute("aria-pressed", "false");
    el.toggleTwelve.textContent = "▶ Play 12-lead";

    if (item.type === "twelve") {
      var spec = Ecg12Specs.get(item.spec);
      twelve = new Ecg12.Lead(el.twelveCanvas, spec, { paused: true });
      lead2 = new Ecg12.Lead(el.lead2Canvas, spec, {
        paused: true,
        leads: ["II"],
        secondsPerCell: 6,
      });
      return;
    }

    strip = new Ecg.Strip(el.rhythmCanvas, item.rhythm, {
      seconds: 6,
      labels: false,
      animate: false,
    });
  }

  function updateStats() {
    el.position.textContent = String(currentIndex + 1);
    el.total.textContent = String(cases.length);
    el.checked.textContent = String(checkedCount);
    el.correct.textContent = String(correctCount);
    var ids = Object.keys(progress);
    el.completed.textContent = String(ids.filter(function (id) { return progress[id].completed; }).length);
    var missed = ids.filter(function (id) { return progress[id] && progress[id].review; });
    var due = dueCases(caseBank);
    el.reviewCount.textContent = String(missed.length);
    updateLeadChoiceStats();
    el.reviewMissed.hidden = reviewing ? false : !due.length;
    el.reviewMissed.textContent = reviewing ? "Return to all cases" : "Review due cases (" + due.length + ")";
    renderCaseSetProgress();
  }

  function updateConfidenceHistory() {
    var item = progress[currentCase.id];
    if (!item || !item.confidence) {
      el.confidenceHistory.textContent = "";
      return;
    }
    var confidenceLabels = { 1: "Guessing", 2: "Fairly sure", 3: "Very sure" };
    var message = "Last saved attempt: " + confidenceLabels[item.confidence] +
      (typeof item.correct === "boolean" ? (item.correct ? ", answer recognised." : ", answer needs review.") : ".");
    if (item.practiceMode === "timed") {
      var elapsed = item.timeElapsedSeconds || 0;
      message += " Timed: " + Math.floor(elapsed / 60) + ":" + String(elapsed % 60).padStart(2, "0") +
        " of " + item.timeLimitSeconds + " seconds" + (item.timedOut ? " (over the limit)." : " (within the limit).");
    }
    el.confidenceHistory.textContent = message;
  }

  function renderCaseAttemptHistory() {
    var record = progress[currentCase.id];
    var history = record && Array.isArray(record.history) ? record.history.slice().reverse() : [];
    el.caseHistoryList.textContent = "";
    el.caseHistory.open = false;
    if (!history.length) {
      el.caseHistorySummary.textContent = "Attempt history";
      var empty = document.createElement("li");
      empty.textContent = record && record.attempts
        ? "Earlier attempt details were not saved. New attempts will appear here."
        : "No saved attempts for this case yet.";
      el.caseHistoryList.appendChild(empty);
      return;
    }
    el.caseHistorySummary.textContent = "Attempt history (" + history.length + ")";
    var confidenceLabels = { 1: "Guessing", 2: "Fairly sure", 3: "Very sure" };
    var modeLabels = { guided: "Guided", independent: "Independent", assessment: "Assessment", timed: "Timed challenge" };
    history.forEach(function (entry) {
      var item = document.createElement("li");
      var date = new Date(entry.at);
      var status = entry.type === "self-review" ? "Marked equivalent in self-review" :
        entry.correct ? "Answer recognised" : "Answer needs review";
      var details = [date.toLocaleString("en-AU", { dateStyle: "medium", timeStyle: "short" }), status];
      if (entry.confidence) details.push(confidenceLabels[entry.confidence] + " confidence");
      if (entry.mode) details.push(modeLabels[entry.mode] || entry.mode);
      if (entry.mode === "timed" && typeof entry.timeElapsedSeconds === "number") {
        var elapsed = entry.timeElapsedSeconds;
        details.push(Math.floor(elapsed / 60) + ":" + String(elapsed % 60).padStart(2, "0") +
          (entry.timedOut ? " over " : " of ") + entry.timeLimitSeconds + " seconds");
      }
      item.textContent = details.join(" · ");
      el.caseHistoryList.appendChild(item);
    });
  }

  function renderCase() {
    currentCase = cases[currentIndex];
    resetECGZoom();
    stopCaseTimer();
    currentCase.checked = false;
    currentCase.recognised = false;
    currentCase.correctCounted = false;
    submitted = false;
    el.measureDetails.open = false;
    el.rateAnswer.disabled = false;
    el.diagnosisAnswer.disabled = false;
    el.summaryAnswer.disabled = false;
    el.checkDiagnosis.disabled = false;
    el.reveal.disabled = !!currentCase.additionalLeads;

    el.category.textContent = currentCase.type === "twelve" ? "12-lead case" : "Rhythm case";
    el.title.textContent = currentCase.title || "Case " + (currentIndex + 1);
    el.scenario.textContent = currentCase.scenario;
    el.twelveCanvas.setAttribute("aria-label", "Unlabelled standard twelve-lead ECG at 25 mm/s and 10 mm/mV. Open the text description for written ECG observations.");
    el.lead2Canvas.setAttribute("aria-label", "Unlabelled six-second Lead II rhythm strip at 25 mm/s and 10 mm/mV. Open the text description for written ECG observations.");
    el.rhythmCanvas.setAttribute("aria-label", "Unlabelled six-second Lead II rhythm strip at 25 mm/s and 10 mm/mV. Open the text description for written ECG observations.");
    el.ecgTextFindings.textContent = "";
    var textFindings = (currentCase.findings || []).slice(0, -1);
    if (!textFindings.length) textFindings = currentCase.findings || [];
    textFindings.forEach(function (finding) {
      var item = document.createElement("li"); item.textContent = finding; el.ecgTextFindings.appendChild(item);
    });
    el.ecgDescription.open = false;
    el.rateAnswer.value = "";
    el.diagnosisAnswer.value = "";
    el.summaryAnswer.value = "";
    ["summary-rate", "summary-rhythm", "summary-axis", "summary-intervals", "summary-changes"].forEach(function (id) { document.getElementById(id).value = ""; });
    el.summaryBuilderFeedback.textContent = "";
    el.confidenceChoices.forEach(function (input) { input.checked = false; });
    el.confidenceChoices.forEach(function (input) { input.disabled = false; });
    el.discussion.hidden = true;
    el.additionalLeads.hidden = true;
    el.additionalLeadsPrompt.textContent = "";
    el.additionalLeadsProgress.textContent = "";
    el.additionalLeadsOptions.textContent = "";
    el.additionalLeadsSource.textContent = "";
    el.additionalLeadsPlacementLink.hidden = true;
    setFeedback(el.additionalLeadsFeedback, "", "");
    el.checkAdditionalLeads.disabled = false;
    el.selfCorrect.hidden = true;
    el.selfCorrect.disabled = false;
    el.selfCorrect.textContent = "I had an equivalent answer";
    setFeedback(el.rateFeedback, "", "");
    setFeedback(el.diagnosisFeedback, "", "");
    el.findings.textContent = "";
    renderAdditionalLeadsQuestion();
    resetGuide();
    updateMode();
    renderViews(currentCase);
    renderComparison(currentCase);
    updateMode();
    startCaseTimer();
    updateConfidenceHistory();
    renderCaseAttemptHistory();
    updateStats();
  }

  function checkRate() {
    var estimate = Number(el.rateAnswer.value);
    if (!el.rateAnswer.value || !Number.isFinite(estimate)) {
      setFeedback(el.rateFeedback, "Enter an estimated rate first.", "neutral");
      return;
    }
    var actual = Math.round(rateFor(currentCase));
    var tolerance = currentCase.rateTolerance || 15;
    if (Math.abs(estimate - actual) <= tolerance) {
      setFeedback(el.rateFeedback,
        "Good estimate. The model rate is " + actual + " bpm; six-second counting is approximate.", "good");
    } else {
      setFeedback(el.rateFeedback,
        "The model rate is " + actual + " bpm. Recount the QRS complexes across the full six seconds, then multiply by ten.", "neutral");
    }
  }

  function checkDiagnosis() {
    var answer = el.diagnosisAnswer.value.trim();
    if (!answer) {
      setFeedback(el.diagnosisFeedback, "Write your interpretation first.", "neutral");
      return;
    }
    if (!document.querySelector('input[name="case-confidence"]:checked')) {
      setFeedback(el.diagnosisFeedback, "Choose a confidence rating before checking your answer.", "neutral");
      return;
    }
    if ((mode === "assessment" || mode === "timed") && !submitted) {
      if (mode === "timed" && Math.floor((Date.now() - timerStartedAt) / 1000) >= timerLimitSeconds) timerExpired = true;
      submitted = true;
      stopCaseTimer();
      if (mode === "timed") {
        el.timerStatus.setAttribute("aria-live", "polite");
        if (timerExpired) {
          el.timerStatus.className = "case-feedback case-timer neutral";
          el.timerStatus.textContent = "Submitted after the time limit. This attempt is recorded as over time.";
        } else {
          var elapsed = Math.floor((Date.now() - timerStartedAt) / 1000);
          el.timerStatus.className = "case-feedback case-timer good";
          el.timerStatus.textContent = "Submitted in " + Math.floor(elapsed / 60) + ":" + String(elapsed % 60).padStart(2, "0") + ".";
        }
      }
      el.rateAnswer.disabled = true;
      el.diagnosisAnswer.disabled = true;
      el.summaryAnswer.disabled = true;
      el.checkDiagnosis.disabled = true;
      updateMode();
    }
    if (!currentCase.checked) {
      currentCase.checked = true;
      checkedCount++;
    }
    currentCase.matchedDiagnosis = matchedDiagnosisGroup(answer, currentCase.matchGroups);
    currentCase.recognised = !!currentCase.matchedDiagnosis;
    var confidenceChoice = document.querySelector('input[name="case-confidence"]:checked');
    sessionAttempts.push({ id: currentCase.id, title: currentCase.title || currentCase.diagnosis, page: currentCase.page || "", correct: currentCase.recognised, confidence: confidenceChoice ? Number(confidenceChoice.value) : null, topics: currentCase.topics || [] });
    setProgress(!currentCase.recognised, true);
    updateConfidenceHistory();
    renderCaseAttemptHistory();
    if (currentCase.recognised) {
      if (!currentCase.correctCounted) {
        correctCount++;
        currentCase.correctCounted = true;
      }
      showDiagnosisFeedback(true);
      el.selfCorrect.hidden = true;
    } else {
      showDiagnosisFeedback(false);
      el.selfCorrect.hidden = false;
    }
    updateStats();
  }

  function renderAdditionalLeadsQuestion() {
    var question = currentCase.additionalLeads;
    el.additionalLeads.hidden = !question;
    el.additionalLeadsOptions.textContent = "";
    el.additionalLeadsProgress.textContent = "";
    el.additionalLeadsPlacementLink.hidden = true;
    el.additionalLeadsSource.textContent = "";
    setFeedback(el.additionalLeadsFeedback, "", "");
    el.checkAdditionalLeads.disabled = false;
    if (!question) return;

    el.additionalLeadsPrompt.textContent = question.prompt;
    var savedRecord = leadChoiceProgress[currentCase.id];
    if (savedRecord) {
      if (savedRecord.firstCorrect === false && savedRecord.reviewCorrect === true) {
        el.additionalLeadsProgress.textContent = "Progress saved: missed on the first try, then answered correctly on review.";
      } else if (savedRecord.firstCorrect === false) {
        el.additionalLeadsProgress.textContent = "Progress saved: missed on the first try. Review is still due until you choose the best answer.";
      } else {
        el.additionalLeadsProgress.textContent = "Progress saved: correct on the first try.";
      }
    }
    question.options.forEach(function (option, index) {
      var label = document.createElement("label");
      var input = document.createElement("input");
      input.type = "radio";
      input.name = "additional-lead-choice";
      input.value = String(index);
      label.appendChild(input);
      label.appendChild(document.createTextNode(" " + option));
      el.additionalLeadsOptions.appendChild(label);
    });

    var sourceLink = document.createElement("a");
    sourceLink.href = question.sourceUrl;
    sourceLink.rel = "noopener";
    sourceLink.textContent = question.source;
    el.additionalLeadsSource.appendChild(document.createTextNode("Source: "));
    el.additionalLeadsSource.appendChild(sourceLink);
    Object.keys(question.optionSources || {}).forEach(function (optionIndex) {
      var source = question.optionSources[optionIndex];
      el.additionalLeadsSource.appendChild(document.createTextNode(" · MCL reference: "));
      var optionSourceLink = document.createElement("a");
      optionSourceLink.href = source.url;
      optionSourceLink.rel = "noopener";
      optionSourceLink.textContent = source.title;
      el.additionalLeadsSource.appendChild(optionSourceLink);
    });
    el.openAdditionalLeadsPlacement.href = "../learn/lead-placements.html?mode=" + encodeURIComponent(question.placementMode || "standard");
  }

  function checkAdditionalLeads() {
    var question = currentCase.additionalLeads;
    var selected = el.additionalLeadsOptions.querySelector("input:checked");
    if (!question || !selected) {
      setFeedback(el.additionalLeadsFeedback, "Choose a lead option first.", "neutral");
      return;
    }
    var correct = Number(selected.value) === question.answer;
    sessionLeadAttempts.push({ id: currentCase.id, correct: correct });
    var selectedIndex = Number(selected.value);
    var answerExplanation = question.optionExplanations && question.optionExplanations[question.answer] || question.explanation;
    var selectedExplanation = question.optionExplanations && question.optionExplanations[selectedIndex] || question.explanation;
    var priorRecord = leadChoiceProgress[currentCase.id];
    var isReview = !!priorRecord && priorRecord.attempts > 0;
    var wasMissed = !!priorRecord && priorRecord.firstCorrect === false;
    saveLeadChoiceResult(correct);
    var feedbackLead = correct
      ? (isReview && wasMissed ? "Correct on review. Your saved review status is now complete. " : "Correct. ")
      : "Not quite. " + selectedExplanation + " Best answer: " + question.options[question.answer] + ". ";
    setFeedback(el.additionalLeadsFeedback,
      feedbackLead + (correct ? answerExplanation : "Why: " + answerExplanation),
      correct ? "good" : "neutral");
    if (wasMissed) {
      el.additionalLeadsProgress.textContent = correct
        ? "Progress saved: missed on the first try, then answered correctly on review."
        : "Progress saved: missed on the first try and still needs review.";
    }
    el.additionalLeadsOptions.querySelectorAll("input").forEach(function (input) { input.disabled = true; });
    el.checkAdditionalLeads.disabled = true;
    el.reveal.disabled = false;
    el.additionalLeadsPlacementLink.hidden = !question.placementMode;
  }

  function revealDiscussion() {
    el.discussion.hidden = false;
    el.revealedDiagnosis.textContent = currentCase.diagnosis;
    if (currentCase.checked && !currentCase.recognised) showDiagnosisFeedback(false, true);
    el.findings.textContent = "";
    suggestedFindings = 0;
    var summaryTerms = window.EcgCaseGuide.summaryTerms(currentCase.id);
    currentCase.findings.forEach(function (finding, index) {
      var li = document.createElement("li");
      var label = document.createElement("label");
      var checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = summarySuggestsFinding(el.summaryAnswer.value, summaryTerms[index]);
      checkbox.dataset.phraseMatch = String(checkbox.checked);
      if (checkbox.checked) suggestedFindings++;
      checkbox.addEventListener("change", updateFindingsScore);
      label.appendChild(checkbox);
      label.appendChild(document.createTextNode(" " + finding));
      li.appendChild(label);
      var status = document.createElement("span");
      status.className = "finding-status case-muted";
      li.appendChild(status);
      el.findings.appendChild(li);
    });
    updateFindingsScore();
    el.fullPage.href = currentCase.page;
    el.selfCorrect.hidden = !!currentCase.recognised || !el.diagnosisAnswer.value.trim();
    el.discussion.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function updateFindingsScore() {
    var checks = el.findings.querySelectorAll("input[type=checkbox]");
    var marked = 0;
    var missed = 0;
    checks.forEach(function (input) {
      if (input.checked) marked++; else missed++;
      var status = input.closest("li").querySelector(".finding-status");
      status.textContent = input.checked
        ? (input.dataset.phraseMatch === "true" ? "Phrase cue found" : "Marked by you")
        : "Review this finding";
    });
    el.findingsScore.textContent = "Phrase cues found in your summary: " + suggestedFindings + " of " + checks.length +
      ". Self-review marked " + marked + "; " + missed + " still need your review. Phrase matching is only a prompt, not a clinical grade.";
  }

  function markSelfCorrect() {
    if (!currentCase.checked) {
      currentCase.checked = true;
      checkedCount++;
    }
    if (!currentCase.correctCounted) {
      correctCount++;
      currentCase.correctCounted = true;
    }
    currentCase.recognised = true;
    if (sessionAttempts.length && sessionAttempts[sessionAttempts.length - 1].id === currentCase.id) sessionAttempts[sessionAttempts.length - 1].correct = true;
    setProgress(false, false, true);
    updateConfidenceHistory();
    renderCaseAttemptHistory();
    el.selfCorrect.disabled = true;
    el.selfCorrect.textContent = "Marked as equivalent";
    setFeedback(el.diagnosisFeedback,
      "Counted as correct based on your self-review. The answer matcher is only a guide.", "good");
    updateStats();
  }

  function nextCase() {
    if (currentIndex < cases.length - 1) {
      currentIndex++;
      renderCase();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      if (reviewing) {
        reviewing = false;
        cases = normalCases;
        currentIndex = 0;
        renderCase();
        setFeedback(el.diagnosisFeedback, "Review complete. You are back in the full case set.", "good");
        return;
      }
      renderSessionSummary();
      currentIndex = 0;
      cases = [cases[0]].concat(shuffle(cases.slice(1)));
      renderCase();
      setFeedback(el.diagnosisFeedback, "You have reached the end. The cases have been reshuffled for another round.", "good");
    }
  }

  function renderSessionSummary() {
    var attempted = Object.create(null);
    sessionAttempts.forEach(function (item) { attempted[item.id] = item; });
    var unique = Object.keys(attempted).map(function (id) { return attempted[id]; });
    var correct = unique.filter(function (item) { return item.correct; }).length;
    var missedCases = unique.filter(function (item) { return !item.correct; });
    var topicNames = { rhythm: "Rhythm and rate", rate: "Rate estimation", intervals: "Intervals", axis: "Axis and territories", conduction: "Conduction patterns", ischaemia: "Ischaemia and infarction", repolarisation: "ST and T-wave patterns", electrolytes: "Electrolytes", "drugs-toxicology": "Drugs and toxicology" };
    var nextLessons = { rhythm: ["Rate and rhythm", "../learn/02-rate.html"], rate: ["Rate", "../learn/02-rate.html"], intervals: ["Intervals", "../learn/03-intervals.html"], axis: ["Axis", "../learn/axis.html"], conduction: ["Rhythm library", "../rhythms/"], ischaemia: ["12-lead patterns", "../twelve/"], repolarisation: ["12-lead patterns", "../twelve/"], electrolytes: ["12-lead patterns", "../twelve/"], "drugs-toxicology": ["12-lead patterns", "../twelve/"] };
    var body = document.createElement("div");
    var result = document.createElement("p");
    result.textContent = unique.length + " case" + (unique.length === 1 ? "" : "s") + " attempted; " + correct + " recognised by the checker; " + (unique.length - correct) + " to review. This summary is for this session only.";
    body.appendChild(result);
    if (sessionLeadAttempts.length) {
      var leadResult = document.createElement("p");
      leadResult.textContent = "Additional lead choices: " + sessionLeadAttempts.filter(function (item) { return item.correct; }).length + " correct of " + sessionLeadAttempts.length + ".";
      body.appendChild(leadResult);
    }
    if (missedCases.length) {
      var heading = document.createElement("h3"); heading.textContent = "Cases to revisit"; body.appendChild(heading);
      var list = document.createElement("ul");
      missedCases.forEach(function (item) {
        var li = document.createElement("li");
        var name = document.createElement("strong"); name.textContent = item.title; li.appendChild(name);
        var retry = document.createElement("a"); retry.href = "cases.html?ids=" + encodeURIComponent(item.id); retry.textContent = "Retry this case"; li.appendChild(document.createTextNode(" · ")); li.appendChild(retry);
        if (item.page) { var teaching = document.createElement("a"); teaching.href = item.page; teaching.textContent = "Read the teaching page"; li.appendChild(document.createTextNode(" · ")); li.appendChild(teaching); }
        li.appendChild(document.createElement("br"));
        li.appendChild(document.createTextNode(item.confidence === 3 ? "You marked this one very sure. " : "Review the features and try it again. "));
        var topics = (item.topics || []).map(function (topic) { return topicNames[topic] || topic; });
        if (topics.length) li.appendChild(document.createTextNode("Focus: " + topics.join(", ") + ". "));
        var lesson = nextLessons[(item.topics || [])[0]];
        if (lesson) { var lessonLink = document.createElement("a"); lessonLink.href = lesson[1]; lessonLink.textContent = "Next lesson: " + lesson[0]; li.appendChild(lessonLink); }
        list.appendChild(li);
      });
      body.appendChild(list);
    } else if (unique.length) {
      var note = document.createElement("p"); note.textContent = "No very-confident misses were recorded. Revisit any cases you marked for review."; body.appendChild(note);
    }
    var link = document.createElement("a"); link.href = "case-library.html"; link.textContent = "Browse cases by topic"; body.appendChild(link);
    el.sessionSummaryBody.textContent = "";
    el.sessionSummaryBody.appendChild(body);
    el.sessionSummary.hidden = false;
  }

  function bind() {
    el.zoomButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        var region = document.getElementById(button.getAttribute("data-scroll"));
        if (!region) return;
        var zoomed = region.classList.toggle("is-zoomed");
        button.setAttribute("aria-pressed", String(zoomed));
        button.textContent = zoomed ? button.getAttribute("data-fit") : button.getAttribute("data-zoom");
        region.scrollLeft = 0;
        window.dispatchEvent(new Event("resize"));
      });
    });
    el.summaryBuilderButton.addEventListener("click", buildStructuredSummary);
    el.measureDetails.addEventListener("toggle", openMeasure);
    el.comparisonDetails.addEventListener("toggle", function () {
      if (!el.comparisonDetails.open || el.comparisonSection.hidden || comparisonCurrentLead) return;
      comparisonCurrentLead = new Ecg12.Lead(el.comparisonCurrent, Ecg12Specs.get(currentCase.spec), { paused: true });
      comparisonOtherLead = new Ecg12.Lead(el.comparisonOther, Ecg12Specs.get(comparisonOtherCase.spec), { paused: true });
    });
    el.mode.addEventListener("change", function () {
      if (currentCase.checked) checkedCount--;
      if (currentCase.correctCounted) correctCount--;
      mode = el.mode.value;
      renderCase();
    });
    el.timerDuration.addEventListener("change", function () {
      if (mode === "timed" && !submitted) startCaseTimer();
    });
    el.guideCheck.addEventListener("click", checkGuideStep);
    el.guideExplain.addEventListener("click", function () { finishGuideStep(true); });
    el.guideNext.addEventListener("click", nextGuideStep);
    el.guideRestart.addEventListener("click", function () {
      guideIndex = 0;
      el.guideFieldset.disabled = false;
      renderGuideStep();
    });
    el.checkRate.addEventListener("click", checkRate);
    el.rateAnswer.addEventListener("keydown", function (event) {
      if (event.key === "Enter") checkRate();
    });
    el.checkDiagnosis.addEventListener("click", checkDiagnosis);
    el.diagnosisAnswer.addEventListener("keydown", function (event) {
      if (event.key === "Enter") checkDiagnosis();
    });
    el.reveal.addEventListener("click", revealDiscussion);
    el.checkAdditionalLeads.addEventListener("click", checkAdditionalLeads);
    el.selfCorrect.addEventListener("click", markSelfCorrect);
    el.next.addEventListener("click", nextCase);
    el.reviewMissed.addEventListener("click", function () {
      if (reviewing) {
        reviewing = false;
        cases = normalCases;
      } else {
        reviewCases = dueCases(caseBank);
        if (!reviewCases.length) return;
        reviewing = true;
        cases = reviewCases;
      }
      currentIndex = 0;
      renderCase();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    el.toggleTwelve.addEventListener("click", function () {
      if (!twelve) return;
      if (twelve.playing) {
        twelve.pause();
        el.toggleTwelve.textContent = "▶ Play 12-lead";
        el.toggleTwelve.setAttribute("aria-pressed", "false");
      } else {
        twelve.play();
        el.toggleTwelve.textContent = "❚❚ Pause 12-lead";
        el.toggleTwelve.setAttribute("aria-pressed", "true");
      }
    });
  }

  fetch("../content/cases.json?v=answer-feedback-20261218")
    .then(function (response) {
      if (!response.ok) throw new Error("Could not load the case set.");
      return response.json();
    })
    .then(function (loaded) {
      if (!Array.isArray(loaded) || !loaded.length) throw new Error("The case set is empty.");
      caseBank = loaded;
      var params = new URLSearchParams(window.location.search);
      var focus = params.get("focus");
      var requestedReview = params.get("review") === "1";
      var requestedIds = (params.get("ids") || "").split(",").filter(Boolean);
      var selected = loaded.filter(function (item) {
        return requestedIds.length ? requestedIds.indexOf(item.id) >= 0 :
          focus ? (item.topics || []).indexOf(focus) >= 0 : true;
      });
      if (!selected.length) selected = loaded;
      var first = selected.find(function (item) { return item.id === "normal-rate"; });
      cases = first ? [first].concat(shuffle(selected.filter(function (item) { return item !== first; }))) : shuffle(selected);
      normalCases = cases.slice();
      renderCaseSetProgress();
      if (requestedReview) {
        reviewCases = dueCases(normalCases);
        if (reviewCases.length) {
          reviewing = true;
          cases = shuffle(reviewCases.slice());
        }
      }
      if (focus) {
        var focusLabels = { rhythm: "Rhythm and rate", rate: "Rate estimation", intervals: "Intervals",
          axis: "Axis and territories", conduction: "Conduction patterns", ischaemia: "Ischaemia and infarction",
          repolarisation: "ST and T-wave patterns", electrolytes: "Electrolytes", "drugs-toxicology": "Drugs and toxicology" };
        el.scope.textContent = requestedReview && reviewing
          ? "Spaced review · " + (focusLabels[focus] || focus.replace(/-/g, " "))
          : requestedReview ? "No cases are due in this topic; the regular practice set is shown below" : "Focused practice · " + (focusLabels[focus] || focus.replace(/-/g, " "));
        el.scope.hidden = false;
      } else if (requestedReview) {
        el.scope.textContent = reviewing ? "Reviewing due cases" : "No cases are due yet; the full practice set is shown below";
        el.scope.hidden = false;
      } else if (requestedIds.length) {
        el.scope.textContent = "Selected practice set · " + cases.length + " cases";
        el.scope.hidden = false;
      } else {
        el.scope.hidden = true;
      }
      bind();
      renderCase();
    })
    .catch(function (error) {
      el.title.textContent = "Cases could not be loaded";
      el.scenario.textContent = error.message + " Refresh the page to try again.";
    });
})();
