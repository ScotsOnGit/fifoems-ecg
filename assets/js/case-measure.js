/* Static, magnified measurements of the same model used by the case tracing. */
(function (global) {
  "use strict";
  var leads = ["I", "II", "III", "aVR", "aVL", "aVF", "V1", "V2", "V3", "V4", "V5", "V6"];
  var stLeads = {
    "normal-rate": ["II"], "inferior-stemi": ["II", "III", "aVF", "aVL"],
    "anterior-stemi": ["V2", "V3", "V4"], wellens: ["V2"], rbbb: ["V1"],
    wpw: ["II"], hyperkalaemia: ["II"], pericarditis: ["II"],
    "posterior-mi": ["V2"], "lateral-stemi": ["I", "aVL", "V5", "V6", "III", "aVF"],
    brugada: ["V1", "V2", "V3"], hypokalaemia: ["V2", "V3"],
    "tca-overdose": ["II", "aVR"], "de-winter": ["V3", "aVR"],
    "rv-infarct": ["II", "III", "V1"], "digoxin-effect": ["V5"]
  };

  function Measure(canvas, source, item, controls) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.source = source;
    this.item = item;
    this.ui = controls;
    this.seconds = 4;
    this.duration = this.seconds * 1000;
    this.isTwelve = item.type === "twelve";
    this.end = this.isTwelve ? source._wrapClock() : source.clockMs;
    this.start = this.end - this.duration;
    this.a = null;
    this.b = null;
    this.drag = null;
    this.task = "rr";
    this.lead = "II";
    this.handlers = [];
    var self = this;
    function on(node, event, fn) {
      node.addEventListener(event, fn);
      self.handlers.push(function () { node.removeEventListener(event, fn); });
    }
    on(global, "resize", function () { self.draw(); });
    on(controls.task, "change", function () { self.changeTask(); });
    on(controls.lead, "change", function () { self.lead = controls.lead.value; self.clear(); });
    on(controls.a, "input", function () { self.a = Number(controls.a.value); self.changed(); });
    on(controls.b, "input", function () { self.b = Number(controls.b.value); self.changed(); });
    on(controls.clear, "click", function () { self.clear(); });
    on(controls.check, "click", function () { self.check(); });
    on(controls.reveal, "click", function () { self.reveal(); });
    function pointerTime(ev) {
      var r = canvas.getBoundingClientRect();
      return Math.round(Math.max(0, Math.min(self.duration, (ev.clientX - r.left - self.pad) / self.scale)));
    }
    on(canvas, "pointerdown", function (ev) {
      var t = pointerTime(ev);
      if (self.a === null) self.drag = "a";
      else if (self.b === null) self.drag = "b";
      else self.drag = Math.abs(self.a - t) <= Math.abs(self.b - t) ? "a" : "b";
      self[self.drag] = t;
      canvas.setPointerCapture(ev.pointerId);
      self.changed();
      ev.preventDefault();
    });
    on(canvas, "pointermove", function (ev) {
      if (!self.drag) return;
      self[self.drag] = pointerTime(ev);
      self.changed();
    });
    function endDrag() { self.drag = null; }
    on(canvas, "pointerup", endDrag);
    on(canvas, "pointercancel", endDrag);
    controls.task.textContent = "";
    var tasks = [["rr", "R–R interval and rate"], ["qt", "QT interval and QTc"]];
    if (item.id !== "atrial-fibrillation" && item.id !== "complete-heart-block") tasks.push(["pr", "PR interval"]);
    tasks.push(["qrs", "QRS duration"]);
    if (this.isTwelve) (stLeads[item.id] || ["II"]).forEach(function (lead) {
      tasks.push(["st:" + lead, "ST level in " + lead]);
    });
    tasks.forEach(function (entry) { controls.task.add(new Option(entry[1], entry[0])); });
    controls.lead.textContent = "";
    (this.isTwelve ? leads : ["II"]).forEach(function (lead) { controls.lead.add(new Option(lead, lead)); });
    this.changeTask();
  }

  Measure.prototype.changeTask = function () {
    var selected = this.ui.task.value;
    this.task = selected.split(":")[0];
    this.lead = selected.indexOf(":") >= 0 ? selected.split(":")[1] : "II";
    this.ui.lead.value = this.lead;
    this.ui.lead.disabled = !this.isTwelve;
    this.ui.prompt.textContent = {
      rr: "Mark the R peaks of two consecutive ventricular beats. In an irregular rhythm, this gives the rate for that interval only.",
      qt: "Mark the start of the QRS and the end of the T wave on one beat. For an irregular rhythm, compare several beats and use each beat’s preceding R–R interval.",
      pr: "Mark the start of the P wave and the start of the QRS on the same conducted beat.",
      qrs: "Mark the beginning and end of one QRS complex.",
      st: "Mark a baseline point in the PR segment and the J point at the end of the QRS."
    }[this.task];
    this.clear();
  };

  Measure.prototype.voltage = function (ms) {
    return this.isTwelve ? this.source._voltage(this.lead, this.start + ms, 0)
      : this.source.voltageAt(this.start + ms);
  };

  Measure.prototype.references = function () {
    var self = this;
    var beats = this.isTwelve ? this.source.beats : (this.source.seq ? this.source.seq.beats : []);
    beats = beats.filter(function (b) {
      return self.isTwelve || !!(b.rAmp || b.qAmp || b.sAmp);
    });
    var time = function (b) { return (self.isTwelve ? b.time : b.t) - self.start; };
    var refs = [];
    beats.forEach(function (b, i) {
      var t = time(b), q = b.qrs;
      var a, z;
      if (self.task === "rr") {
        if (i + 1 >= beats.length) return;
        a = t; z = time(beats[i + 1]);
      } else if (self.task === "qt") {
        if (!b.qt || i === 0) return;
        a = t - q / 2; z = a + b.qt;
      } else if (self.task === "pr") {
        if (!b.p || !b.pr) return;
        z = t - q / 2; a = z - b.pr;
      } else if (self.task === "qrs") {
        a = t - q / 2; z = t + q / 2;
      } else {
        a = t - q / 2 - Math.min((b.pr || 160) / 2, 35);
        z = t + q / 2 + 10;
      }
      if (a >= 0 && z <= self.duration && z > a) {
        refs.push({ a: a, b: z, rr: i > 0 ? t - time(beats[i - 1]) : null });
      }
    });
    return refs;
  };

  Measure.prototype.clear = function () {
    this.a = this.b = null;
    this.ui.feedback.textContent = "";
    this.changed();
  };

  Measure.prototype.changed = function () {
    var a = this.a, b = this.b;
    this.ui.a.value = a === null ? 0 : Math.round(a);
    this.ui.b.value = b === null ? this.duration : Math.round(b);
    this.ui.feedback.textContent = "";
    if (a === null || b === null) {
      this.ui.readout.textContent = "Place both markers on the tracing or use the sliders.";
    } else if (this.task === "st") {
      var mv = this.voltage(b) - this.voltage(a);
      this.ui.readout.textContent = "B minus A: " + (mv >= 0 ? "+" : "") + mv.toFixed(2) + " mV (" + (mv * 10).toFixed(1) + " mm)";
    } else if (this.task === "qt") {
      var refs = this.references();
      var nearest = refs.reduce(function (best, ref) {
        return !best || Math.abs(ref.a - Math.min(a, b)) < Math.abs(best.a - Math.min(a, b)) ? ref : best;
      }, null);
      var qt = Math.abs(b - a);
      if (nearest && nearest.rr > 0) {
        var rrSeconds = nearest.rr / 1000;
        var bazett = Math.round(qt / Math.sqrt(rrSeconds));
        var fridericia = Math.round(qt / Math.cbrt(rrSeconds));
        this.ui.readout.textContent = "QT " + Math.round(qt) + " ms · preceding R–R " + Math.round(nearest.rr) +
          " ms · QTc Bazett " + bazett + " ms · Fridericia " + fridericia + " ms";
      } else {
        this.ui.readout.textContent = "QT " + Math.round(qt) + " ms · preceding R–R interval unavailable in this view";
      }
    } else {
      var ms = Math.abs(b - a);
      this.ui.readout.textContent = Math.round(ms) + " ms" +
        (this.task === "rr" && ms > 0 ? " · " + Math.round(60000 / ms) + " bpm for this interval" : "");
    }
    this.draw();
  };

  Measure.prototype.check = function () {
    if (this.task === "st" && this.lead !== this.ui.task.value.split(":")[1]) {
      this.ui.feedback.textContent = "Select the lead named in the measurement task first.";
      return;
    }
    if (this.a === null || this.b === null) {
      this.ui.feedback.textContent = "Place both markers first.";
      return;
    }
    var a = Math.min(this.a, this.b), b = Math.max(this.a, this.b);
    var tolerance = this.task === "rr" ? 45 : this.task === "st" ? 25 : 30;
    var match = this.references().some(function (r) {
      return Math.abs(a - r.a) <= tolerance && Math.abs(b - r.b) <= tolerance;
    });
    this.ui.feedback.textContent = match ? "The markers are close to the model landmarks." :
      "Check the marker positions against the requested landmarks and try again, or reveal an example.";
  };

  Measure.prototype.reveal = function () {
    if (this.task === "st") {
      this.lead = this.ui.task.value.split(":")[1];
      this.ui.lead.value = this.lead;
    }
    var refs = this.references();
    if (!refs.length) {
      this.ui.feedback.textContent = "No complete example is visible in this window.";
      return;
    }
    var r = refs[Math.floor(refs.length / 2)];
    this.a = Math.round(r.a); this.b = Math.round(r.b);
    this.changed();
    this.ui.feedback.textContent = this.task === "st"
      ? "Example markers show the PR baseline and the point just after the model J point."
      : "Example landmarks from the ECG model are shown.";
  };

  Measure.prototype.draw = function () {
    var cv = this.canvas, ctx = this.ctx;
    var w = Math.max(680, Math.round(cv.getBoundingClientRect().width || 680));
    this.pad = 16;
    this.scale = (w - 2 * this.pad) / this.duration;
    var mm = (w - 2 * this.pad) / (this.seconds * 25);
    var h = Math.round(40 * mm);
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    cv.style.height = h + "px";
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath(); ctx.rect(this.pad, 0, w - 2 * this.pad, h); ctx.clip();
    for (var n = 0; n <= this.seconds * 25; n++) {
      var x = this.pad + n * mm;
      ctx.strokeStyle = n % 5 ? "#172330" : "#294052";
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (var j = 0; j <= 40; j++) {
      ctx.strokeStyle = j % 5 ? "#172330" : "#294052";
      ctx.beginPath(); ctx.moveTo(this.pad, j * mm); ctx.lineTo(w - this.pad, j * mm); ctx.stroke();
    }
    ctx.strokeStyle = "#2fa8ff"; ctx.lineWidth = 1.6; ctx.beginPath();
    var key = w + ":" + this.lead;
    if (this.traceKey !== key) {
      this.trace = [];
      for (var sample = 0; sample <= w - 2 * this.pad; sample += 0.5) {
        this.trace.push(this.voltage(sample / this.scale));
      }
      this.traceKey = key;
    }
    for (var n = 0; n < this.trace.length; n++) {
      var px = n * 0.5;
      var y = h * 0.58 - this.trace[n] * 10 * mm;
      if (!px) ctx.moveTo(this.pad, y); else ctx.lineTo(this.pad + px, y);
    }
    ctx.stroke();
    var self = this;
    [this.a, this.b].forEach(function (t, i) {
      if (t === null) return;
      var x = self.pad + t * self.scale;
      ctx.strokeStyle = "#ffd666"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      ctx.fillStyle = "#ffd666"; ctx.font = "bold 14px sans-serif"; ctx.fillText(i ? "B" : "A", x + 3, 16);
    });
    ctx.restore();
  };

  Measure.prototype.destroy = function () {
    this.handlers.forEach(function (remove) { remove(); });
    this.handlers = [];
  };
  global.EcgCaseMeasure = Measure;
})(window);
