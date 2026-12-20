/* Browse and select case practice sets. */
(function () {
  "use strict";
  var TOPICS = {
    rhythm: "Rhythm and rate",
    rate: "Rate estimation",
    intervals: "Intervals",
    axis: "Axis and territories",
    conduction: "Conduction patterns",
    ischaemia: "Ischaemia and infarction",
    repolarisation: "ST and T-wave patterns",
    electrolytes: "Electrolytes",
    "drugs-toxicology": "Drugs and toxicology"
  };
  var progressKey = "ecg-case-progress-v1";
  var progress = {};
  var allCases = [];
  var selected = Object.create(null);
  var el = {
    progress: document.getElementById("topic-progress"),
    topics: document.getElementById("topic-grid"),
    search: document.getElementById("case-search"),
    topic: document.getElementById("topic-filter"),
    difficulty: document.getElementById("difficulty-filter"),
    leadSelectionFilter: document.getElementById("lead-selection-filter"),
    setSize: document.getElementById("case-set-size"),
    spacedReviewMessage: document.getElementById("spaced-review-message"),
    spacedReviewLink: document.getElementById("spaced-review-link"),
    resetScope: document.getElementById("reset-progress-scope"),
    resetPreviewButton: document.getElementById("preview-progress-reset"),
    resetPreview: document.getElementById("progress-reset-preview"),
    resetPreviewText: document.getElementById("progress-reset-preview-text"),
    resetConfirm: document.getElementById("confirm-progress-reset"),
    resetCancel: document.getElementById("cancel-progress-reset"),
    resetStatus: document.getElementById("progress-reset-status"),
    count: document.getElementById("case-count"),
    list: document.getElementById("case-list"),
    selectVisible: document.getElementById("select-visible"),
    clear: document.getElementById("clear-selection"),
    start: document.getElementById("start-selection"),
    presets: document.querySelectorAll(".practice-preset")
  };

  function readProgress() {
    try {
      var value = JSON.parse(localStorage.getItem(progressKey) || "{}");
      if (!value || typeof value !== "object" || Array.isArray(value)) return {};
      var total = totalCaseAttempts(value);
      Object.keys(value).forEach(function (id) {
        var item = value[id];
        if (!item || !item.completed || typeof item.spacedDueAfter === "number") return;
        item.spacedLevel = 0;
        item.spacedDueAfter = Math.max(0, total - (item.attempts || 0)) + 3;
      });
      try { localStorage.setItem(progressKey, JSON.stringify(value)); } catch (error) { /* Keep the migrated view in memory. */ }
      return value;
    } catch (error) { return {}; }
  }

  function totalCaseAttempts(records) {
    return Object.keys(records || {}).reduce(function (total, id) {
      return total + (records[id] && Number(records[id].attempts) || 0);
    }, 0);
  }

  function otherAttempts(item) {
    var record = progress[item.id];
    return totalCaseAttempts(progress) - (record && Number(record.attempts) || 0);
  }

  function isSpacedReviewDue(item) {
    var record = progress[item.id];
    return !!record && typeof record.spacedDueAfter === "number" && otherAttempts(item) >= record.spacedDueAfter;
  }

  function updateSpacedReviewSummary() {
    var scheduled = allCases.filter(function (item) { return progress[item.id] && typeof progress[item.id].spacedDueAfter === "number"; });
    var due = scheduled.filter(isSpacedReviewDue);
    el.spacedReviewLink.hidden = !due.length;
    el.spacedReviewLink.textContent = "Review due cases (" + due.length + ")";
    if (due.length) {
      el.spacedReviewMessage.textContent = due.length + " cases are ready to revisit. A missed answer returns after three other case attempts; correct reviews extend the gap.";
      return;
    }
    if (!scheduled.length) {
      el.spacedReviewMessage.textContent = "Your review queue builds as you complete cases. Missed cases return sooner; correct reviews create longer gaps.";
      return;
    }
    var nextGap = Math.min.apply(null, scheduled.map(function (item) {
      return Math.max(0, progress[item.id].spacedDueAfter - otherAttempts(item));
    }));
    el.spacedReviewMessage.textContent = "No cases are due now. The next review is after " + nextGap + " more checked " + (nextGap === 1 ? "case" : "cases") + " outside its own review.";
  }

  function readStoredObject(key) {
    try {
      var value = JSON.parse(localStorage.getItem(key) || "{}");
      return value && typeof value === "object" && !Array.isArray(value) ? value : {};
    } catch (error) { return {}; }
  }

  function storedRecordCount(value, kind) {
    return Object.keys(value).filter(function (id) {
      var item = value[id];
      if (!item || typeof item !== "object") return false;
      return kind === "cases"
        ? !!(item.completed || item.attempts || (item.history && item.history.length))
        : !!(item.attempts || typeof item.firstCorrect === "boolean");
    }).length;
  }

  function previewProgressReset() {
    var scope = el.resetScope.value;
    var caseCount = storedRecordCount(readStoredObject(progressKey), "cases");
    var leadCount = storedRecordCount(readStoredObject("ecg-lead-choice-progress-v1"), "leads");
    var preview;
    if (scope === "cases") {
      preview = "This will clear " + caseCount + " case record" + (caseCount === 1 ? "" : "s") +
        ", including case outcomes, confidence ratings, timed results, spaced-review schedules and saved attempt history. Lead-choice progress will be preserved.";
      if (!caseCount) preview = "No case records were found. This will still remove the case-progress data for this browser. Lead-choice progress will be preserved.";
      el.resetConfirm.textContent = "Reset case progress";
    } else if (scope === "leads") {
      preview = "This will clear " + leadCount + " lead-choice record" + (leadCount === 1 ? "" : "s") +
        ", including first-try outcomes, retry results and attempt counts. Case progress and history will be preserved.";
      if (!leadCount) preview = "No lead-choice records were found. This will still remove the lead-choice data for this browser. Case progress will be preserved.";
      el.resetConfirm.textContent = "Reset lead-choice progress";
    } else {
      preview = "This will clear " + caseCount + " case record" + (caseCount === 1 ? "" : "s") + " and " + leadCount + " lead-choice record" +
        (leadCount === 1 ? "" : "s") + ". It includes case outcomes, confidence ratings, timed results, spaced-review schedules, attempt history and lead-choice results.";
      if (!caseCount && !leadCount) preview = "No practice records were found. This will still remove both practice-progress data sets for this browser.";
      el.resetConfirm.textContent = "Reset all practice progress";
    }
    el.resetPreviewText.textContent = preview;
    el.resetPreview.hidden = false;
    el.resetConfirm.disabled = false;
    el.resetStatus.textContent = "";
  }

  function cancelProgressReset() {
    el.resetPreview.hidden = true;
    el.resetConfirm.disabled = true;
    el.resetStatus.textContent = "Reset cancelled. Your saved progress is unchanged.";
  }

  function confirmProgressReset() {
    var scope = el.resetScope.value;
    try {
      if (scope === "cases" || scope === "all") localStorage.removeItem(progressKey);
      if (scope === "leads" || scope === "all") localStorage.removeItem("ecg-lead-choice-progress-v1");
    } catch (error) {
      el.resetStatus.textContent = "The browser could not clear this progress. Check storage settings and try again.";
      return;
    }
    progress = readProgress();
    selected = Object.create(null);
    el.resetPreview.hidden = true;
    el.resetConfirm.disabled = true;
    el.resetStatus.textContent = scope === "cases" ? "Case practice progress cleared." :
      scope === "leads" ? "Lead-choice progress cleared." : "All practice progress cleared.";
    renderTopics();
    renderList();
  }

  function casesForTopic(topic) {
    return allCases.filter(function (item) { return (item.topics || []).indexOf(topic) >= 0; });
  }

  function readLeadChoiceProgress() {
    try {
      var value = JSON.parse(localStorage.getItem("ecg-lead-choice-progress-v1") || "{}");
      return value && typeof value === "object" && !Array.isArray(value) ? value : {};
    } catch (error) { return {}; }
  }

  function leadChoiceScore(items) {
    var progress = readLeadChoiceProgress();
    var answered = items.filter(function (item) { return progress[item.id]; });
    var missed = items.filter(function (item) {
      return progress[item.id] && progress[item.id].firstCorrect === false && progress[item.id].reviewCorrect !== true;
    });
    return {
      answered: answered.length,
      correct: answered.filter(function (item) { return progress[item.id].firstCorrect; }).length,
      missed: missed
    };
  }

  function renderTopics() {
    el.topics.textContent = "";
    el.progress.textContent = "";
    Object.keys(TOPICS).forEach(function (topic) {
      var items = casesForTopic(topic);
      if (!items.length) return;
      var completed = items.filter(function (item) { return progress[item.id] && progress[item.id].completed; }).length;
      var review = items.filter(function (item) { return progress[item.id] && progress[item.id].review; }).length;
      var spacedDue = items.filter(isSpacedReviewDue);
      var outcomes = items.filter(function (item) { return progress[item.id] && typeof progress[item.id].correct === "boolean"; });
      var correctLast = outcomes.filter(function (item) { return progress[item.id].correct; }).length;
      var confidentMisses = items.filter(function (item) { return progress[item.id] && progress[item.id].correct === false && progress[item.id].confidence === 3; });
      var lowConfidenceCorrect = items.filter(function (item) { return progress[item.id] && progress[item.id].correct === true && progress[item.id].confidence === 1; }).length;
      var timedLatest = items.filter(function (item) { return progress[item.id] && progress[item.id].practiceMode === "timed"; });
      var timedWithin = timedLatest.filter(function (item) { return !progress[item.id].timedOut; }).length;
      var card = document.createElement("article");
      card.className = "topic-card";
      var heading = document.createElement("h3");
      heading.textContent = TOPICS[topic];
      var count = document.createElement("p");
      count.className = "topic-progress";
      count.textContent = items.length + " cases · " + completed + " completed · " + review + " missed · " + spacedDue.length + " spaced due" +
        (outcomes.length ? " · " + correctLast + "/" + outcomes.length + " correct on last check" : "");
      var link = document.createElement("a");
      link.className = "ctl";
      link.href = "cases.html?focus=" + encodeURIComponent(topic);
      link.textContent = "Practise this topic";
      card.appendChild(heading); card.appendChild(count); card.appendChild(link);
      el.topics.appendChild(card);

      var progressCard = document.createElement("article");
      progressCard.className = "topic-card";
      var progressHeading = document.createElement("h3");
      progressHeading.textContent = TOPICS[topic];
      var progressText = document.createElement("p");
      progressText.className = "topic-progress";
      progressText.textContent = completed + " of " + items.length + " completed · " + review + " latest misses · " + spacedDue.length + " due to revisit";
      progressCard.appendChild(progressHeading); progressCard.appendChild(progressText);
      if (outcomes.length) {
        var accuracyText = document.createElement("p");
        accuracyText.className = "case-muted";
        accuracyText.textContent = correctLast + " of " + outcomes.length + " most recently checked answers recognised";
        progressCard.appendChild(accuracyText);
      }
      if (confidentMisses.length || lowConfidenceCorrect) {
        var calibrationText = document.createElement("p");
        calibrationText.className = "case-muted";
        calibrationText.textContent = confidentMisses.length + " very-sure miss" + (confidentMisses.length === 1 ? "" : "es") +
          " · " + lowConfidenceCorrect + " correct answer" + (lowConfidenceCorrect === 1 ? "" : "s") + " marked as a guess";
        progressCard.appendChild(calibrationText);
      }
      if (timedLatest.length) {
        var timingText = document.createElement("p");
        timingText.className = "case-muted";
        timingText.textContent = "Latest timed results: " + timedWithin + " of " + timedLatest.length + " within the limit";
        progressCard.appendChild(timingText);
      }
      if (spacedDue.length) {
        var reviewLink = document.createElement("a");
        reviewLink.href = "cases.html?review=1&focus=" + encodeURIComponent(topic);
        reviewLink.textContent = "Review due cases";
        progressCard.appendChild(reviewLink);
      }
      if (confidentMisses.length) {
        var confidentMissLink = document.createElement("a");
        confidentMissLink.href = "cases.html?ids=" + encodeURIComponent(confidentMisses.map(function (item) { return item.id; }).join(","));
        confidentMissLink.textContent = "Review " + confidentMisses.length + " high-confidence miss" + (confidentMisses.length === 1 ? "" : "es");
        progressCard.appendChild(confidentMissLink);
      }
      el.progress.appendChild(progressCard);
    });
    var leadCases = allCases.filter(function (item) { return !!item.additionalLeads; });
    if (leadCases.length) {
      var score = leadChoiceScore(leadCases);
      var practiceCard = document.createElement("article");
      practiceCard.className = "topic-card";
      var practiceHeading = document.createElement("h3");
      practiceHeading.textContent = "Additional lead selection";
      var practiceText = document.createElement("p");
      practiceText.className = "topic-progress";
      practiceText.textContent = leadCases.length + " cases · first try " + score.correct + "/" + score.answered + " correct · " + score.missed.length + " still to review";
      var practiceLink = document.createElement("a");
      practiceLink.className = "ctl";
      practiceLink.href = "cases.html?ids=" + encodeURIComponent(leadCases.map(function (item) { return item.id; }).join(","));
      practiceLink.textContent = "Practise lead choices";
      practiceCard.appendChild(practiceHeading); practiceCard.appendChild(practiceText); practiceCard.appendChild(practiceLink);
      if (score.missed.length) {
        var missedPracticeLink = document.createElement("a");
        missedPracticeLink.href = "cases.html?ids=" + encodeURIComponent(score.missed.map(function (item) { return item.id; }).join(","));
        missedPracticeLink.textContent = "Review missed first tries (" + score.missed.length + ")";
        practiceCard.appendChild(missedPracticeLink);
      }
      el.topics.appendChild(practiceCard);

      var leadProgressCard = document.createElement("article");
      leadProgressCard.className = "topic-card";
      var leadProgressHeading = document.createElement("h3");
      leadProgressHeading.textContent = "Lead-choice progress";
      var leadProgressText = document.createElement("p");
      leadProgressText.className = "topic-progress";
      leadProgressText.textContent = "First try: " + score.correct + " of " + score.answered + " answered cases correct";
      leadProgressCard.appendChild(leadProgressHeading); leadProgressCard.appendChild(leadProgressText);
      if (score.missed.length) {
        var missedProgressLink = document.createElement("a");
        missedProgressLink.href = "cases.html?ids=" + encodeURIComponent(score.missed.map(function (item) { return item.id; }).join(","));
        missedProgressLink.textContent = "Review missed lead choices";
        leadProgressCard.appendChild(missedProgressLink);
      }
      el.progress.appendChild(leadProgressCard);
    }
    el.topics.setAttribute("aria-busy", "false");
    el.progress.setAttribute("aria-busy", "false");
    updateSpacedReviewSummary();
  }

  function visibleCases() {
    var query = el.search.value.trim().toLowerCase();
    var topic = el.topic.value;
    var difficulty = el.difficulty.value;
    var leadSelectionMode = el.leadSelectionFilter.value;
    var leadChoiceProgress = leadSelectionMode === "missed" ? readLeadChoiceProgress() : null;
    return allCases.filter(function (item) {
      if (topic && (item.topics || []).indexOf(topic) < 0) return false;
      if (difficulty && item.difficulty !== difficulty) return false;
      if (leadSelectionMode === "only" && !item.additionalLeads) return false;
      if (leadSelectionMode === "missed" && (!item.additionalLeads || !leadChoiceProgress[item.id] || leadChoiceProgress[item.id].firstCorrect !== false || leadChoiceProgress[item.id].reviewCorrect === true)) return false;
      if (!query) return true;
      return [item.title, item.scenario, item.difficulty, (item.topics || []).map(function (tag) { return TOPICS[tag] || tag; }).join(" ")]
        .join(" ").toLowerCase().indexOf(query) >= 0;
    });
  }

  function renderList() {
    var visible = visibleCases();
    el.list.textContent = "";
    el.count.textContent = "Showing " + visible.length + " of " + allCases.length + " cases. " + Object.keys(selected).length + " selected.";
    visible.forEach(function (item) {
      var card = document.createElement("article");
      card.className = "case-card";
      var label = document.createElement("label");
      var checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = !!selected[item.id];
      checkbox.setAttribute("aria-label", "Select " + item.title);
      checkbox.addEventListener("change", function () {
        if (checkbox.checked) selected[item.id] = true;
        else delete selected[item.id];
        renderList();
      });
      var labelText = document.createElement("span");
      var heading = document.createElement("strong");
      heading.textContent = item.title;
      var difficulty = document.createElement("span");
      difficulty.className = "case-muted";
      difficulty.textContent = " · " + (item.difficulty || "Unrated");
      labelText.appendChild(heading); labelText.appendChild(difficulty);
      label.appendChild(checkbox); label.appendChild(labelText);
      card.appendChild(label);
      var tags = document.createElement("div");
      tags.className = "case-tags";
      (item.topics || []).forEach(function (topic) {
        var tag = document.createElement("span");
        tag.className = "case-tag";
        tag.textContent = TOPICS[topic] || topic;
        tags.appendChild(tag);
      });
      card.appendChild(tags);
      var details = document.createElement("details");
      var summary = document.createElement("summary");
      summary.textContent = "Show presentation";
      var scenario = document.createElement("p");
      scenario.textContent = item.scenario;
      details.appendChild(summary); details.appendChild(scenario);
      card.appendChild(details);
      el.list.appendChild(card);
    });
    el.start.disabled = !Object.keys(selected).length;
    el.list.setAttribute("aria-busy", "false");
  }

  function buildTopicFilter() {
    Object.keys(TOPICS).forEach(function (topic) {
      if (!casesForTopic(topic).length) return;
      var option = document.createElement("option");
      option.value = topic; option.textContent = TOPICS[topic];
      el.topic.appendChild(option);
    });
  }

  el.search.addEventListener("input", renderList);
  el.topic.addEventListener("change", renderList);
  el.difficulty.addEventListener("change", renderList);
  el.leadSelectionFilter.addEventListener("change", renderList);
  el.selectVisible.addEventListener("click", function () {
    visibleCases().forEach(function (item) { selected[item.id] = true; });
    renderList();
  });
  el.clear.addEventListener("click", function () { selected = Object.create(null); renderList(); });
  el.start.addEventListener("click", function () {
    var ids = Object.keys(selected);
    if (!ids.length) return;
    var size = el.setSize.value === "all" ? ids.length : Number(el.setSize.value);
    for (var i = ids.length - 1; i > 0; i--) {
      var swap = Math.floor(Math.random() * (i + 1));
      var hold = ids[i]; ids[i] = ids[swap]; ids[swap] = hold;
    }
    ids = ids.slice(0, size);
    window.location.href = "cases.html?ids=" + encodeURIComponent(ids.join(","));
  });
  el.presets.forEach(function (button) {
    button.addEventListener("click", function () {
      var preset = button.getAttribute("data-preset");
      var candidates = allCases.filter(function (item) {
        if (preset === "foundation") return item.difficulty === "Foundation";
        if (preset === "rhythm") return (item.topics || []).indexOf("rhythm") >= 0 || (item.topics || []).indexOf("rate") >= 0;
        return item.type === "twelve" && (item.topics || []).some(function (topic) {
          return ["axis", "conduction", "ischaemia", "repolarisation", "electrolytes", "drugs-toxicology"].indexOf(topic) >= 0;
        });
      });
      for (var i = candidates.length - 1; i > 0; i--) {
        var swap = Math.floor(Math.random() * (i + 1));
        var hold = candidates[i]; candidates[i] = candidates[swap]; candidates[swap] = hold;
      }
      var count = preset === "twelve" ? 8 : 5;
      var ids = candidates.slice(0, count).map(function (item) { return item.id; });
      if (ids.length) window.location.href = "cases.html?ids=" + encodeURIComponent(ids.join(","));
    });
  });
  el.resetPreviewButton.addEventListener("click", previewProgressReset);
  el.resetScope.addEventListener("change", function () {
    el.resetPreview.hidden = true;
    el.resetConfirm.disabled = true;
    el.resetStatus.textContent = "";
  });
  el.resetCancel.addEventListener("click", cancelProgressReset);
  el.resetConfirm.addEventListener("click", confirmProgressReset);

  fetch("../content/cases.json?v=answer-feedback-20261218").then(function (response) {
    if (!response.ok) throw new Error("Could not load case data.");
    return response.json();
  }).then(function (loaded) {
    allCases = loaded;
    progress = readProgress();
    buildTopicFilter();
    renderTopics();
    renderList();
  }).catch(function () {
    el.count.textContent = "Cases could not be loaded. Refresh the page to try again.";
  });
})();
