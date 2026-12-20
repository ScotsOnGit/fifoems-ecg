/* Remember the most recently opened lesson in this browser only. */
(function () {
  "use strict";
  var KEY = "ecg-learning-progress-v1";
  var lessons = [
    "01-the-paper.html", "02-paper-speed.html", "03-calibration-and-lead-placement.html",
    "02-rate.html", "03-intervals.html", "axis.html", "lead-views.html", "lead-placements.html"
  ];
  function read() {
    try {
      var data = JSON.parse(localStorage.getItem(KEY) || "{}");
      return data && typeof data === "object" && !Array.isArray(data) ? data : {};
    } catch (error) { return {}; }
  }
  var data = read();
  var page = window.location.pathname.split("/").pop() || "index.html";
  if (page !== "index.html" && lessons.indexOf(page) >= 0) {
    data.opened = Array.isArray(data.opened) ? data.opened : [];
    data.completed = Array.isArray(data.completed) ? data.completed : [];
    if (data.opened.indexOf(page) < 0) data.opened.push(page);
    data.last = { href: page, title: (document.querySelector("main h1") || document.querySelector("h1") || {}).textContent || page, openedAt: Date.now() };
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (error) { /* Learning remains available without storage. */ }
    var heading = document.querySelector("main h1") || document.querySelector("h1");
    if (heading) {
      var control = document.createElement("section");
      control.className = "panel";
      control.setAttribute("aria-label", "Lesson progress");
      var button = document.createElement("button");
      button.type = "button";
      button.className = "ctl";
      var status = document.createElement("p");
      status.className = "small muted";
      status.setAttribute("role", "status");
      status.setAttribute("aria-live", "polite");
      function updateControl() {
        var complete = data.completed.indexOf(page) >= 0;
        button.textContent = complete ? "Mark lesson incomplete" : "Mark lesson complete";
        button.setAttribute("aria-pressed", String(complete));
        status.textContent = complete ? "Marked complete in this browser." : "Not marked complete yet. Your lesson progress stays in this browser.";
      }
      button.addEventListener("click", function () {
        var index = data.completed.indexOf(page);
        if (index >= 0) data.completed.splice(index, 1);
        else data.completed.push(page);
        try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (error) { /* Keep the setting for this page view. */ }
        updateControl();
      });
      control.appendChild(button);
      control.appendChild(status);
      heading.insertAdjacentElement("afterend", control);
      updateControl();
    }
    return;
  }
  var panel = document.getElementById("learning-resume");
  var link = document.getElementById("learning-resume-link");
  var status = document.getElementById("learning-resume-status");
  if (!panel || !link || !status || !data.last || lessons.indexOf(data.last.href) < 0) return;
  link.href = data.last.href;
  link.textContent = "Continue: " + data.last.title;
  var openedCount = (data.opened || []).filter(function (href) { return lessons.indexOf(href) >= 0; }).length;
  var completedCount = (data.completed || []).filter(function (href) { return lessons.indexOf(href) >= 0; }).length;
  status.textContent = completedCount + " of " + lessons.length + " lessons marked complete · " + openedCount + " opened in this browser. Your written work is not saved.";
  panel.hidden = false;
})();
