/* Add a collapsible, text-first description beside generated teaching ECGs. */
(function () {
  "use strict";
  var style = document.createElement("style");
  style.textContent = ".ecg-text-alternative{margin:.85rem 0;padding:.75rem .9rem;border:1px solid rgba(47,168,255,.22);border-radius:8px;background:rgba(255,255,255,.025)}.ecg-text-alternative summary{cursor:pointer;font-weight:650}.ecg-text-alternative p{margin:.55rem 0 0}";
  document.head.appendChild(style);
  var main = document.querySelector("main");
  if (!main) return;
  var heading = Array.from(main.querySelectorAll("h2")).find(function (item) { return item.textContent.trim().toLowerCase() === "what you are looking at"; });
  var writtenDescription = heading && heading.nextElementSibling && heading.nextElementSibling.tagName === "P"
    ? heading.nextElementSibling.textContent.trim() : "";
  if (!writtenDescription) {
    var meta = document.querySelector('meta[name="description"]');
    writtenDescription = meta ? meta.content.trim() : "";
  }
  if (!writtenDescription) return;
  var cards = new Set(Array.from(main.querySelectorAll("canvas")).map(function (canvas) { return canvas.closest(".strip-card"); }).filter(Boolean));
  cards.forEach(function (card, index) {
    if (card.nextElementSibling && card.nextElementSibling.classList.contains("ecg-text-alternative")) return;
    var canvases = card.querySelectorAll("canvas");
    canvases.forEach(function (canvas) {
      if (!canvas.hasAttribute("role")) canvas.setAttribute("role", "img");
      if (!canvas.hasAttribute("aria-label")) canvas.setAttribute("aria-label", "ECG tracing. Open the written description below.");
      var descriptionId = "ecg-written-description-" + index;
      canvas.setAttribute("aria-describedby", descriptionId);
    });
    var details = document.createElement("details");
    details.className = "ecg-text-alternative";
    var summary = document.createElement("summary");
    summary.textContent = "Written description of this ECG";
    var paragraph = document.createElement("p");
    paragraph.id = "ecg-written-description-" + index;
    paragraph.textContent = writtenDescription;
    details.appendChild(summary);
    details.appendChild(paragraph);
    card.insertAdjacentElement("afterend", details);
  });
})();
