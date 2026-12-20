(function () {
  "use strict";

  var points = {
    RA: [167, 108], LA: [333, 108], RL: [171, 392], LL: [329, 392],
    V1: [230, 198], V2: [270, 198], V3: [285, 230],
    V4: [310, 230], V5: [338, 230], V6: [359, 230], WCT: [300, 215]
  };
  var leads = {
    I:   { plane: "Limb lead · frontal plane", degrees: "0°", positive: "Left arm (LA)", reference: "Right arm (RA)", formula: "LA − RA", start: "RA", end: "LA", active: ["RA", "LA"], direction: "RA (−) → LA (+)", summary: "Lead I records the voltage difference between the right arm and left arm electrodes." },
    II:  { plane: "Limb lead · frontal plane", degrees: "+60°", positive: "Left leg (LL)", reference: "Right arm (RA)", formula: "LL − RA", start: "RA", end: "LL", active: ["RA", "LL"], direction: "RA (−) → LL (+)", summary: "Lead II records the voltage difference between the right arm and left leg electrodes." },
    III: { plane: "Limb lead · frontal plane", degrees: "+120°", positive: "Left leg (LL)", reference: "Left arm (LA)", formula: "LL − LA", start: "LA", end: "LL", active: ["LA", "LL"], direction: "LA (−) → LL (+)", summary: "Lead III records the voltage difference between the left arm and left leg electrodes." },
    aVR: { plane: "Augmented limb lead · frontal plane", degrees: "−150°", positive: "Right arm (RA)", reference: "Average of LA and LL", formula: "RA − (LA + LL) / 2", start: "WCT", end: "RA", active: ["RA", "LA", "LL"], direction: "Calculated reference → RA (+)", summary: "aVR uses the right arm as its positive pole and compares it with the averaged potential from the left arm and left leg." },
    aVL: { plane: "Augmented limb lead · frontal plane", degrees: "−30°", positive: "Left arm (LA)", reference: "Average of RA and LL", formula: "LA − (RA + LL) / 2", start: "WCT", end: "LA", active: ["LA", "RA", "LL"], direction: "Calculated reference → LA (+)", summary: "aVL uses the left arm as its positive pole and compares it with the averaged potential from the right arm and left leg." },
    aVF: { plane: "Augmented limb lead · frontal plane", degrees: "+90°", positive: "Left leg (LL)", reference: "Average of RA and LA", formula: "LL − (RA + LA) / 2", start: "WCT", end: "LL", active: ["LL", "RA", "LA"], direction: "Calculated reference → LL (+)", summary: "aVF uses the left leg as its positive pole and compares it with the averaged potential from the right and left arms." },
    V1: { plane: "Chest lead · horizontal plane", degrees: "Anterior, right of sternum", positive: "Chest electrode V1", reference: "Wilson central terminal (WCT)", formula: "V1 − (RA + LA + LL) / 3", start: "WCT", end: "V1", active: ["V1", "RA", "LA", "LL"], direction: "WCT (− reference) → V1 (+)", summary: "V1 is positioned at the fourth intercostal space on the right sternal border." },
    V2: { plane: "Chest lead · horizontal plane", degrees: "Anterior, left of sternum", positive: "Chest electrode V2", reference: "Wilson central terminal (WCT)", formula: "V2 − (RA + LA + LL) / 3", start: "WCT", end: "V2", active: ["V2", "RA", "LA", "LL"], direction: "WCT (− reference) → V2 (+)", summary: "V2 is positioned at the fourth intercostal space on the left sternal border." },
    V3: { plane: "Chest lead · horizontal plane", degrees: "Anterior, between V2 and V4", positive: "Chest electrode V3", reference: "Wilson central terminal (WCT)", formula: "V3 − (RA + LA + LL) / 3", start: "WCT", end: "V3", active: ["V3", "RA", "LA", "LL"], direction: "WCT (− reference) → V3 (+)", summary: "V3 is positioned midway between V2 and V4." },
    V4: { plane: "Chest lead · horizontal plane", degrees: "Anterior, left midclavicular line", positive: "Chest electrode V4", reference: "Wilson central terminal (WCT)", formula: "V4 − (RA + LA + LL) / 3", start: "WCT", end: "V4", active: ["V4", "RA", "LA", "LL"], direction: "WCT (− reference) → V4 (+)", summary: "V4 is positioned at the fifth intercostal space on the left midclavicular line." },
    V5: { plane: "Chest lead · horizontal plane", degrees: "Left anterior axillary line", positive: "Chest electrode V5", reference: "Wilson central terminal (WCT)", formula: "V5 − (RA + LA + LL) / 3", start: "WCT", end: "V5", active: ["V5", "RA", "LA", "LL"], direction: "WCT (− reference) → V5 (+)", summary: "V5 is positioned on the left anterior axillary line, level with V4." },
    V6: { plane: "Chest lead · horizontal plane", degrees: "Left midaxillary line", positive: "Chest electrode V6", reference: "Wilson central terminal (WCT)", formula: "V6 − (RA + LA + LL) / 3", start: "WCT", end: "V6", active: ["V6", "RA", "LA", "LL"], direction: "WCT (− reference) → V6 (+)", summary: "V6 is positioned on the left midaxillary line, level with V4 and V5." }
  };
  var leadOrder = window.Ecg12.PRINT_ORDER.slice();
  var body = document.getElementById("lead-view-page");
  var axis = document.getElementById("axis-guide");
  var buttonNodes = Array.prototype.slice.call(document.querySelectorAll(".lead-button[data-lead]"));
  var elements = {
    plane: document.getElementById("lead-plane"), name: document.getElementById("lead-name"),
    direction: document.getElementById("lead-direction"), positive: document.getElementById("lead-positive"),
    reference: document.getElementById("lead-reference"), formula: document.getElementById("lead-formula"),
    summary: document.getElementById("lead-summary"), caption: document.getElementById("diagram-caption"),
    desc: document.getElementById("body-desc"), title: document.getElementById("body-title"),
    motion: document.getElementById("toggle-motion"),
    cycle: document.getElementById("toggle-cycle"), grid: document.getElementById("ecg-hit-grid"),
    status: document.getElementById("ecg-status")
  };
  var selected = null;
  var cycleTimer = null;
  var ecg = new Ecg12.Lead(document.getElementById("lead-ecg"), Ecg12Specs.get("normal"), { paused: true });

  function makeTraceButtons() {
    elements.grid.textContent = "";
    leadOrder.forEach(function (id) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "ecg-hit";
      button.dataset.lead = id;
      button.setAttribute("aria-label", "Select lead " + id);
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", function () { updateLead(id); });
      elements.grid.appendChild(button);
    });
  }

  function positionTraceButtons() {
    var rect = elements.grid.getBoundingClientRect();
    var margin = ecg.margin, gap = 10;
    var cellW = ecg.cellW, cellH = ecg.cellH;
    Array.prototype.forEach.call(elements.grid.children, function (button, index) {
      var col = index % ecg.cols, row = Math.floor(index / ecg.cols);
      var left = margin + col * (cellW + gap);
      var top = margin + row * (cellH + gap);
      button.style.position = "absolute";
      button.style.left = (left / rect.width * 100) + "%";
      button.style.top = (top / rect.height * 100) + "%";
      button.style.width = (cellW / rect.width * 100) + "%";
      button.style.height = ((cellH - 5) / rect.height * 100) + "%";
    });
  }

  function updateLead(id) {
    var lead = leads[id];
    if (!lead) return;
    selected = id;
    var start = points[lead.start], end = points[lead.end];
    axis.removeAttribute("hidden");
    axis.setAttribute("d", "M" + start[0] + " " + start[1] + " L" + end[0] + " " + end[1]);
    elements.plane.textContent = lead.plane;
    elements.name.textContent = "Lead " + id;
    elements.direction.textContent = lead.direction + " · " + lead.degrees;
    elements.positive.textContent = lead.positive;
    elements.reference.textContent = lead.reference;
    elements.formula.textContent = lead.formula;
    elements.summary.textContent = lead.summary;
    elements.caption.textContent = "The dashed arrow shows the " + id + " lead axis towards its positive pole. It does not show current travelling through the body. For chest leads, the arrow starts near the heart for illustration; WCT is calculated, not a physical electrode here.";
    elements.title.textContent = "Lead " + id + " selected on an anterior torso diagram";
    elements.desc.textContent = "Anterior torso from clavicles to hips, with RA and LA over the clavicles, RL and LL at the iliac fossae, and chest electrodes V1 to V6. Lead " + id + " is selected: " + lead.direction + ". " + lead.plane + ".";
    buttonNodes.concat(Array.prototype.slice.call(elements.grid.children)).forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.dataset.lead === id));
    });
    document.querySelectorAll(".electrode[data-node]").forEach(function (node) {
      var name = node.dataset.node;
      node.classList.remove("is-positive", "is-reference", "is-ground");
      if (name === "RL") node.classList.add("is-ground");
      if (name === lead.end) node.classList.add("is-positive");
      if (lead.active.indexOf(name) !== -1 && name !== lead.end) node.classList.add("is-reference");
    });
    elements.status.textContent = "Lead " + id + " selected in the body view and 12-lead trace.";
  }

  buttonNodes.forEach(function (button, index) {
    button.addEventListener("click", function () { updateLead(button.dataset.lead); });
    button.addEventListener("keydown", function (event) {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      var next = event.key === "ArrowRight" ? (index + 1) % buttonNodes.length : (index + buttonNodes.length - 1) % buttonNodes.length;
      buttonNodes[next].focus();
      updateLead(buttonNodes[next].dataset.lead);
    });
  });

  function setCycle(on) {
    if (cycleTimer) window.clearInterval(cycleTimer);
    cycleTimer = null;
    elements.cycle.setAttribute("aria-pressed", String(on));
    elements.cycle.textContent = on ? "Stop cycling" : "Cycle through leads";
    if (!on) return;
    var index = selected ? leadOrder.indexOf(selected) : -1;
    cycleTimer = window.setInterval(function () {
      index = (index + 1) % leadOrder.length;
      updateLead(leadOrder[index]);
    }, 1800);
  }
  elements.cycle.addEventListener("click", function () {
    setCycle(elements.cycle.getAttribute("aria-pressed") !== "true");
  });

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) {
    body.classList.add("motion-paused");
    elements.motion.textContent = "Play animation";
    elements.motion.setAttribute("aria-pressed", "false");
  }
  elements.motion.addEventListener("click", function () {
    var paused = body.classList.toggle("motion-paused");
    elements.motion.textContent = paused ? "Play animation" : "Pause animation";
    elements.motion.setAttribute("aria-pressed", String(!paused));
  });
  window.addEventListener("beforeunload", function () { setCycle(false); ecg.destroy(); });

  makeTraceButtons();
  positionTraceButtons();
  window.addEventListener("resize", positionTraceButtons);
})();
