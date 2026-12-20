(function () {
  "use strict";

  var buttons = Array.prototype.slice.call(document.querySelectorAll("[data-mode]"));
  var frontPanel = document.getElementById("front-panel");
  var backPanel = document.getElementById("back-panel");
  var stage = document.getElementById("placement-stage");
  var frontTitle = document.getElementById("front-title");
  var frontCaption = document.getElementById("front-caption");
  var modeTitle = document.getElementById("mode-title");
  var modeDescription = document.getElementById("mode-description");
  var modeIndication = document.getElementById("mode-indication");
  var modeReference = document.getElementById("mode-reference");
  var modeStatus = document.getElementById("mode-status");
  var motionButton = document.getElementById("toggle-placement-motion");
  var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var frames = {};
  var guideTimer = null;
  var repeatTimer = null;
  var posteriorHideTimer = null;
  var motionRunning = false;
  var activeMode = "standard";

  var positions = {
    "p-ra": [167,108], "p-la": [333,108], "p-rl": [171,392], "p-ll": [329,392],
    "p-v1": [230,198], "p-v2": [270,198], "p-v3": [285,230],
    "p-v4": [310,230], "p-v5": [338,230], "p-v6": [359,230],
    "p-v7": [250,230], "p-v8": [250,230], "p-v9": [250,230]
  };
  var standardLabels = {
    "p-ra":"RA", "p-la":"LA", "p-rl":"RL", "p-ll":"LL",
    "p-v1":"V1", "p-v2":"V2", "p-v3":"V3", "p-v4":"V4", "p-v5":"V5", "p-v6":"V6"
  };
  var labelOffsets = {
    "p-ra":[-31,-12], "p-la":[12,-12], "p-rl":[-29,22], "p-ll":[12,22],
    "p-v1":[-27,-10], "p-v2":[10,-10], "p-v3":[10,-8],
    "p-v4":[10,-8], "p-v5":[10,-8], "p-v6":[10,-8],
    "p-v7":[-32,-9], "p-v8":[-8,-10], "p-v9":[10,-10]
  };
  var modes = {
    standard: {
      title: "Standard V1 to V6",
      description: "The standard anterior chest positions are shown first. Choose an alternative to animate the electrodes to a different configuration.",
      indication: "Use the standard 12-lead as the reference view when comparing ECGs. These alternatives provide additional or modified views.",
      reference: '<a href="https://litfl.com/ecg-lead-positioning/" rel="noopener">LITFL, ECG Lead Positioning</a>',
      status: "Standard positions shown."
    },
    mcl1: {
      title: "MCL1 monitoring",
      description: "MCL1 is a bipolar modified chest monitoring lead. The negative RA pole sits in the left infraclavicular fossa; the positive LA pole moves to the V1 position at the fourth intercostal space on the right sternal border.",
      indication: "Consider a modified chest view when a chest-oriented rhythm-monitoring view is useful. MCL leads are bipolar monitoring views, not substitutes for a diagnostic 12-lead ECG. Use only a lead configuration supported by the monitor.",
      reference: '<a href="https://johnsonfrancis.org/professional/ecg-monitoring-in-intensive-coronary-care-unit-iccu/" rel="noopener">Johnson Francis, ECG Monitoring in ICU</a>',
      status: "MCL1 electrode positions shown."
    },
    posterior: {
      title: "Posterior leads V7 to V9",
      description: "The posterior diagram reveals V7 at the left posterior axillary line, V8 at the tip of the left scapula and V9 in the left paraspinal region. All three sit in the same horizontal plane as V6.",
      indication: "With ischaemic symptoms, horizontal ST depression in V1 to V3, especially with tall broad R waves and upright T waves, should raise suspicion of posterior MI. Consider recording posterior leads.",
      reference: '<a href="https://litfl.com/posterior-myocardial-infarction-ecg-library/" rel="noopener">LITFL, Posterior Myocardial Infarction</a>',
      status: "Posterior V7 to V9 positions shown, aligned with V6."
    },
    right: {
      title: "Right-sided V4R to V6R",
      description: "V4 to V6 move to mirror-image positions on the right side of the chest. V4R is at the fifth intercostal space on the right midclavicular line; V5R and V6R remain level with V4R.",
      indication: "Consider right-sided leads when assessing an inferior STEMI for right ventricular involvement. V4R is the most useful right-sided lead.",
      reference: '<a href="https://litfl.com/right-ventricular-infarction-ecg-library/" rel="noopener">LITFL, Right Ventricular Infarction</a>',
      status: "Right-sided V4R to V6R positions shown."
    }
  };

  // MCL2 to MCL6 use the same negative pole as MCL1 and move the positive pole
  // to the corresponding standard chest-electrode position.
  for (var mclNumber = 2; mclNumber <= 6; mclNumber += 1) {
    var mclKey = "mcl" + mclNumber;
    modes[mclKey] = Object.assign({}, modes.mcl1, {
      title: "MCL" + mclNumber + " monitoring",
      description: "MCL" + mclNumber + " is a bipolar modified chest monitoring lead. The negative RA pole sits in the left infraclavicular fossa; the positive LA pole moves to the V" + mclNumber + " chest-electrode position.",
      status: "MCL" + mclNumber + " electrode positions shown."
    });
  }

  function marker(id) { return document.getElementById(id); }
  function setLabelOffset(id, xy) {
    var text = marker(id).querySelector("text");
    text.setAttribute("x", xy[0]);
    text.setAttribute("y", xy[1]);
  }
  function setTransform(id, xy) {
    positions[id] = [xy[0], xy[1]];
    marker(id).setAttribute("transform", "translate(" + xy[0] + " " + xy[1] + ")");
  }
  function animateTo(id, target, label) {
    if (frames[id]) cancelAnimationFrame(frames[id]);
    if (label) marker(id).querySelector("text").textContent = label;
    var start = positions[id].slice();
    var end = [target[0], target[1]];
    if (reducedMotion || (start[0] === end[0] && start[1] === end[1])) {
      setTransform(id, end);
      return;
    }
    var began;
    function tick(now) {
      if (!began) began = now;
      var t = Math.min(1, (now - began) / 850);
      var eased = t * t * (3 - 2 * t);
      setTransform(id, [start[0] + (end[0] - start[0]) * eased, start[1] + (end[1] - start[1]) * eased]);
      if (t < 1) frames[id] = requestAnimationFrame(tick);
      else delete frames[id];
    }
    frames[id] = requestAnimationFrame(tick);
  }
  function setMuted(id, muted) {
    marker(id).classList.toggle("is-muted", muted);
    marker(id).classList.toggle("is-target", !muted);
  }
  function setGuide(id, visible) {
    var path = document.getElementById(id);
    if (path) path.toggleAttribute("hidden", !visible);
  }
  function clearFrames() {
    Object.keys(frames).forEach(function (id) { cancelAnimationFrame(frames[id]); delete frames[id]; });
  }
  function stopRepeat() {
    motionRunning = false;
    if (repeatTimer) window.clearTimeout(repeatTimer);
    if (posteriorHideTimer) window.clearTimeout(posteriorHideTimer);
    if (guideTimer) window.clearTimeout(guideTimer);
    repeatTimer = null;
    posteriorHideTimer = null;
    guideTimer = null;
    clearFrames();
    ["right-guide-4", "right-guide-5", "right-guide-6", "posterior-guide"].forEach(function (id) { setGuide(id, false); });
  }
  function showGuides(mode) {
    if (reducedMotion) return;
    if (guideTimer) window.clearTimeout(guideTimer);
    if (mode === "right") ["right-guide-4", "right-guide-5", "right-guide-6"].forEach(function (id) { setGuide(id, true); });
    if (mode === "posterior") setGuide("posterior-guide", true);
    guideTimer = window.setTimeout(function () {
      ["right-guide-4", "right-guide-5", "right-guide-6", "posterior-guide"].forEach(function (id) { setGuide(id, false); });
    }, 950);
  }
  function moveToAlternative(mode) {
    if (mode.indexOf("mcl") === 0) {
      var mclLead = Number(mode.slice(3));
      var chestPositions = {1:[230,198],2:[270,198],3:[285,230],4:[310,230],5:[338,230],6:[359,230]};
      animateTo("p-ra", [333,108], "RA −");
      animateTo("p-la", chestPositions[mclLead], "LA +");
      setMuted("p-ra", false); setMuted("p-la", false);
      ["p-v1", "p-v2", "p-v3", "p-v4", "p-v5", "p-v6"].forEach(function (id) { setMuted(id, true); });
    } else if (mode === "right") {
      showGuides(mode);
      [["p-v4",[190,230],"V4R","right-guide-4",[-31,-10]],["p-v5",[162,230],"V5R","right-guide-5",[-29,22]],["p-v6",[141,230],"V6R","right-guide-6",[-31,-12]]].forEach(function (item) {
        animateTo(item[0], item[1], item[2]); setLabelOffset(item[0], item[4]); setMuted(item[0], false);
      });
    } else if (mode === "posterior") {
      backPanel.hidden = false;
      stage.classList.add("has-back");
      ["p-v4", "p-v5", "p-v6"].forEach(function (id) { setMuted(id, true); });
      frontCaption.textContent = "The standard anterior positions remain visible for comparison. The additional posterior electrodes are shown in the back view.";
      showGuides(mode);
      [["p-v7",[180,230]],["p-v8",[220,230]],["p-v9",[245,230]]].forEach(function (item) {
        animateTo(item[0], item[1]); setMuted(item[0], false);
      });
    }
  }
  function moveToStandard(mode) {
    if (mode.indexOf("mcl") === 0) {
      animateTo("p-ra", [167,108], "RA"); animateTo("p-la", [333,108], "LA");
      ["p-v1", "p-v2", "p-v3", "p-v4", "p-v5", "p-v6"].forEach(function (id) { setMuted(id, false); });
    } else if (mode === "right") {
      [["p-v4",[310,230],"V4","p-v4"],["p-v5",[338,230],"V5","p-v5"],["p-v6",[359,230],"V6","p-v6"]].forEach(function (item) {
        animateTo(item[0], item[1], item[2]); setLabelOffset(item[0], labelOffsets[item[3]]);
      });
    } else if (mode === "posterior") {
      ["p-v4", "p-v5", "p-v6"].forEach(function (id) { setMuted(id, false); });
      frontCaption.textContent = "Standard anterior chest positions shown. The posterior view will return for the next animation.";
      [["p-v7",[250,230]],["p-v8",[250,230]],["p-v9",[250,230]]].forEach(function (item) {
        setMuted(item[0], true); animateTo(item[0], item[1]);
      });
      if (posteriorHideTimer) window.clearTimeout(posteriorHideTimer);
      posteriorHideTimer = window.setTimeout(function () {
        if (activeMode === "posterior" && motionRunning) {
          backPanel.hidden = true;
          stage.classList.remove("has-back");
        }
      }, 900);
    }
  }
  function scheduleRepeat(mode) {
    if (!motionRunning || reducedMotion || mode !== activeMode) return;
    repeatTimer = window.setTimeout(function () {
      if (!motionRunning || mode !== activeMode) return;
      modeStatus.textContent = "Returning to standard positions before repeating " + modes[mode].title + ".";
      moveToStandard(mode);
      repeatTimer = window.setTimeout(function () {
        if (!motionRunning || mode !== activeMode) return;
        modeStatus.textContent = "Showing " + modes[mode].title + ". The movement will repeat after a short pause.";
        moveToAlternative(mode);
        scheduleRepeat(mode);
      }, 4850);
    }, 4000);
  }
  function setMotionControl(mode) {
    var canAnimate = mode !== "standard" && !reducedMotion;
    motionButton.disabled = !canAnimate;
    if (reducedMotion && mode !== "standard") {
      motionButton.textContent = "Animation off for reduced motion";
      motionButton.setAttribute("aria-pressed", "false");
      modeStatus.textContent = modes[mode].status + " Repeating motion is disabled by your reduced-motion preference.";
      return;
    }
    motionRunning = canAnimate;
    motionButton.textContent = canAnimate ? "Pause animation" : "Select an alternative placement";
    motionButton.setAttribute("aria-pressed", String(canAnimate));
  }
  function resetMarkers() {
    Object.keys(standardLabels).forEach(function (id) {
      animateTo(id, {
        "p-ra":[167,108], "p-la":[333,108], "p-rl":[171,392], "p-ll":[329,392],
        "p-v1":[230,198], "p-v2":[270,198], "p-v3":[285,230],
        "p-v4":[310,230], "p-v5":[338,230], "p-v6":[359,230]
      }[id], standardLabels[id]);
      setMuted(id, id === "p-rl" || id === "p-ll");
    });
    Object.keys(labelOffsets).forEach(function (id) { setLabelOffset(id, labelOffsets[id]); });
    ["right-guide-4", "right-guide-5", "right-guide-6", "posterior-guide"].forEach(function (id) { setGuide(id, false); });
  }
  function choose(mode) {
    var config = modes[mode];
    if (!config) return;
    stopRepeat();
    if (mode !== "posterior" && activeMode === "posterior") {
      [["p-v7",[250,230]],["p-v8",[250,230]],["p-v9",[250,230]]].forEach(function (item) { animateTo(item[0], item[1]); });
    }
    activeMode = mode;
    buttons.forEach(function (button) { button.setAttribute("aria-pressed", String(button.dataset.mode === mode)); });
    modeTitle.textContent = config.title;
    modeDescription.textContent = config.description;
    modeIndication.textContent = config.indication;
    modeReference.innerHTML = "Placement and indication source: " + config.reference;
    modeStatus.textContent = config.status;
    frontPanel.hidden = false;
    backPanel.hidden = mode !== "posterior";
    stage.classList.toggle("has-back", mode === "posterior");
    var isMcl = mode.indexOf("mcl") === 0;
    frontTitle.textContent = isMcl ? "Anterior " + config.title + " positions" : "Anterior view";
    frontCaption.textContent = mode === "mcl1"
      ? "RA − stays in the left infraclavicular fossa. LA + moves to the V1 position. These are the two active poles; the third electrode is ground."
      : isMcl
        ? "RA − stays in the left infraclavicular fossa. LA + moves to the selected chest position. These are the two active poles; the third electrode is ground."
      : mode === "right"
        ? "V4R to V6R are mirrored to the patient's right. V1 to V3 remain in their usual anterior positions in this illustration."
        : mode === "posterior"
          ? "The standard anterior positions remain visible for comparison. The additional posterior electrodes are shown in the back view."
          : "Standard chest electrodes V1 to V6 are shown over the anterior chest. The limb electrodes are shown on the torso to match the companion lead-view illustration.";
    document.getElementById("front-svg-title").textContent = isMcl ? config.title + " electrode positions" : mode === "right" ? "Right-sided V4R to V6R positions" : "Standard anterior ECG electrode positions";
    document.getElementById("front-svg-desc").textContent = isMcl || mode === "right" ? config.description : "Front view of the torso with standard limb electrodes on the torso and chest electrodes V1 to V6 in their usual anterior positions.";

    resetMarkers();
    ["p-v1", "p-v2", "p-v3", "p-v4", "p-v5", "p-v6"].forEach(function (id) { setMuted(id, isMcl || (mode === "posterior" && id !== "p-v1" && id !== "p-v2" && id !== "p-v3")); });
    ["p-v7", "p-v8", "p-v9"].forEach(function (id) { setMuted(id, true); });
    setMotionControl(mode);
    if (mode !== "standard") moveToAlternative(mode);
    if (motionRunning) scheduleRepeat(mode);
  }

  motionButton.addEventListener("click", function () {
    if (activeMode === "standard" || reducedMotion) return;
    if (motionRunning) {
      stopRepeat();
      motionButton.textContent = "Resume animation";
      motionButton.setAttribute("aria-pressed", "false");
      modeStatus.textContent = "Animation paused on " + modes[activeMode].title + ".";
    } else {
      motionRunning = true;
      motionButton.textContent = "Pause animation";
      motionButton.setAttribute("aria-pressed", "true");
      modeStatus.textContent = "Showing " + modes[activeMode].title + ". The movement will repeat after a short pause.";
      scheduleRepeat(activeMode);
    }
  });

  buttons.forEach(function (button) {
    button.addEventListener("click", function () { choose(button.dataset.mode); });
    button.addEventListener("keydown", function (event) {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      var index = buttons.indexOf(button);
      index = event.key === "ArrowRight" ? (index + 1) % buttons.length : (index + buttons.length - 1) % buttons.length;
      buttons[index].focus();
      choose(buttons[index].dataset.mode);
    });
  });

  var requestedMode = new URLSearchParams(window.location.search).get("mode");
  if (requestedMode && modes[requestedMode]) choose(requestedMode);
})();
