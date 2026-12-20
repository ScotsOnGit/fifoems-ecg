/* quiz.js: tiny inline quiz component.
   No dependencies. Renders questions, marks answers, explains why. */

(function (global) {
  "use strict";

  function render(host, questions) {
    if (!host) return;
    // Clearing only. All user-visible text below is set with textContent, never
    // innerHTML, so no markup from data can be injected here.
    while (host.firstChild) host.removeChild(host.firstChild);

    questions.forEach(function (q, qi) {
      var wrap = document.createElement("div");
      wrap.className = "quiz-q";

      var stem = document.createElement("p");
      stem.className = "stem";
      stem.textContent = (qi + 1) + ". " + q.stem;
      wrap.appendChild(stem);

      var opts = document.createElement("div");
      opts.className = "quiz-opts";
      var fb = document.createElement("div");
      fb.className = "quiz-fb";
      var answered = false;

      q.options.forEach(function (text, oi) {
        var b = document.createElement("button");
        b.type = "button";
        b.textContent = text;
        b.addEventListener("click", function () {
          if (answered) return;
          answered = true;
          var correct = oi === q.answer;
          b.classList.add(correct ? "correct" : "wrong");
          if (!correct) {
            var right = opts.children[q.answer];
            if (right) right.classList.add("correct");
          }
          fb.textContent = (correct ? "Correct. " : "Not quite. ") + q.why;
          var buttons = opts.querySelectorAll("button");
          for (var i = 0; i < buttons.length; i++) {
            buttons[i].setAttribute("aria-disabled", "true");
          }
        });
        opts.appendChild(b);
      });

      wrap.appendChild(opts);
      wrap.appendChild(fb);
      host.appendChild(wrap);
    });
  }

  global.EcgQuiz = { render: render };
})(window);
