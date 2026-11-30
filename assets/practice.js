// Practice engine: loads every test question for this page's topic and lets the reader answer them.
(function () {
  const root = document.getElementById("practice");
  if (!root) return;
  const topic = document.body.dataset.topic;
  const LEVEL = { 1.2: "Easy", 2.1: "Medium", 3.4: "Hard" };
  const KEY = "ioai-answers-" + topic;
  const store = {
    get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } },
    set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }
  };
  let saved = store.get();
  let all = [];

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // Compare open answers: exact text first, then as numbers (so 0.5 = 1/2 = 2/4).
  function toNum(s) {
    s = s.replace(/\s+/g, "");
    const m = s.match(/^(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)$/);
    if (m) return parseFloat(m[1]) / parseFloat(m[2]);
    if (/^-?\d+(?:\.\d+)?$/.test(s)) return parseFloat(s);
    return NaN;
  }
  function sameAnswer(given, key) {
    const g = given.trim(), k = key.trim();
    if (!g) return false;
    if (g.toLowerCase() === k.toLowerCase()) return true;
    const a = toNum(g), b = toNum(k);
    return !isNaN(a) && !isNaN(b) && Math.abs(a - b) < 1e-9;
  }

  // Turn plain fractions such as 5/36 or (1 + 2)/36 into KaTeX \frac so they display stacked.
  const SIDE = "(\\((?:[^()]|\\([^()]*\\)){1,60}\\)[²³⁴]?|\\d+(?:\\.\\d+)?!?[²³⁴]?)";
  const FRAC = new RegExp(SIDE + "\\s?\\/\\s?" + SIDE, "g");
  const TEXMAP = [["·", " \\cdot "], ["−", "-"], ["²", "^2"], ["³", "^3"], ["⁴", "^4"], ["×", " \\times "], ["…", "\\dots "]];
  function tex(x) {
    x = x.trim();
    if (/^\(.*\)$/.test(x) && x.slice(1, -1).indexOf("(") === -1) x = x.slice(1, -1);
    TEXMAP.forEach(([a, b]) => { x = x.split(a).join(b); });
    return x;
  }
  function fracify(text) {
    if (topic === "py" || !text) return text;
    return text.replace(FRAC, (m, a, b) => "\\(\\dfrac{" + tex(a) + "}{" + tex(b) + "}\\)");
  }

  function qid(q) { return q.v + "-" + q.n; }

  function showWhy(card, q) {
    if (card.querySelector(".why")) return;
    const w = el("div", "why");
    const b = el("b", null, "Solution. ");
    w.append(b, document.createTextNode(fracify(q.why)));
    if (window.renderMath) window.renderMath(w);
    card.append(w);
  }

  function renderCard(q) {
    const card = el("article", "q");
    card.id = "q-" + qid(q);
    const meta = el("div", "qmeta");
    meta.append(el("span", null, "Variant " + q.v + " · Q" + q.n), el("span", "lvl", LEVEL[q.pts] || ""), el("span", null, q.pts + " pts"));
    card.append(meta, el("p", "qtext", fracify(q.t)));
    if (q.code) { const pre = el("pre"); pre.append(el("code", null, q.code)); card.append(pre); }
    const prev = saved[qid(q)];

    if (q.kind === "mc") {
      const opts = el("div", "opts");
      const buttons = q.opts.map((o, i) => {
        const b = el("button");
        b.type = "button";
        b.append(el("b", null, "ABCD"[i]), document.createTextNode(fracify(o)));
        b.addEventListener("click", () => answerMc(i));
        opts.append(b);
        return b;
      });
      card.append(opts);
      function answerMc(i, quiet) {
        buttons.forEach((b) => (b.disabled = true));
        buttons[q.key].classList.add("is-key");
        const ok = i === q.key;
        if (!ok) buttons[i].classList.add("is-wrong");
        card.classList.add(ok ? "right" : "wrong");
        showWhy(card, q);
        if (!quiet) { saved[qid(q)] = { a: i, ok }; store.set(saved); updateScore(); }
      }
      if (prev) answerMc(prev.a, true);
    } else {
      const row = el("div", "openrow");
      const input = el("input");
      input.id = "in-" + qid(q);
      input.setAttribute("aria-label", "Your answer");
      input.placeholder = "Your answer";
      const btn = el("button", null, "Check");
      btn.type = "button";
      const verdict = el("span", "verdict");
      row.append(input, btn, el("small", null, "Format: " + q.fmt), verdict);
      card.append(row);
      function check(value, quiet) {
        const ok = sameAnswer(value, q.ans);
        input.value = value;
        input.disabled = btn.disabled = true;
        verdict.className = "verdict " + (ok ? "ok" : "no");
        verdict.textContent = ok ? "Correct" : "Answer: " + q.ans;
        card.classList.add(ok ? "right" : "wrong");
        showWhy(card, q);
        if (!quiet) { saved[qid(q)] = { a: value, ok }; store.set(saved); updateScore(); }
      }
      btn.addEventListener("click", () => { if (input.value.trim()) check(input.value); });
      input.addEventListener("keydown", (e) => { if (e.key === "Enter" && input.value.trim()) check(input.value); });
      if (prev) check(prev.a, true);
    }
    return card;
  }

  // Controls
  const controls = el("div", "pcontrols");
  const vSel = el("select"); vSel.id = "f-variant";
  vSel.append(new Option("All variants", "all"));
  for (let i = 1; i <= 6; i++) vSel.append(new Option("Variant " + i, String(i)));
  const lSel = el("select"); lSel.id = "f-level";
  [["all", "All levels"], ["1.2", "Easy (1.2 pts)"], ["2.1", "Medium (2.1 pts)"], ["3.4", "Hard (3.4 pts)"]].forEach(([v, t]) => lSel.append(new Option(t, v)));
  const sSel = el("select"); sSel.id = "f-status";
  [["all", "All questions"], ["todo", "Not answered yet"], ["wrong", "Answered wrong"]].forEach(([v, t]) => sSel.append(new Option(t, v)));
  const reset = el("button", null, "Clear my answers"); reset.type = "button";
  const score = el("span", "score");
  const l1 = el("label", null, "Variant"); l1.append(vSel);
  const l2 = el("label", null, "Difficulty"); l2.append(lSel);
  const l3 = el("label", null, "Show"); l3.append(sSel);
  controls.append(l1, l2, l3, reset, score);
  const list = el("div", "qlist");
  root.append(controls, list);

  let armed = false;
  reset.addEventListener("click", () => {
    if (!armed) { armed = true; reset.textContent = "Click again to clear"; setTimeout(() => { armed = false; reset.textContent = "Clear my answers"; }, 3000); return; }
    armed = false; reset.textContent = "Clear my answers";
    saved = {}; store.set(saved); render();
  });

  function updateScore() {
    const ids = all.map(qid);
    const done = ids.filter((i) => saved[i]);
    const right = done.filter((i) => saved[i].ok);
    score.textContent = right.length + " correct · " + done.length + " / " + ids.length + " answered";
  }

  function render() {
    list.replaceChildren();
    const qs = all.filter((q) =>
      (vSel.value === "all" || String(q.v) === vSel.value) &&
      (lSel.value === "all" || String(q.pts) === lSel.value) &&
      (sSel.value === "all" || (sSel.value === "todo" ? !saved[qid(q)] : saved[qid(q)] && !saved[qid(q)].ok))
    );
    if (!qs.length) list.append(el("p", "loadnote", "No questions match these filters."));
    qs.forEach((q) => list.append(renderCard(q)));
    if (window.renderMath) window.renderMath(list);
    updateScore();
  }
  [vSel, lSel, sSel].forEach((s) => s.addEventListener("change", render));

  const note = el("p", "loadnote", "Loading questions…");
  list.append(note);
  fetch("assets/questions.json")
    .then((r) => r.json())
    .then((data) => {
      all = data.filter((q) => q.tp === topic).sort((a, b) => a.pts - b.pts || a.v - b.v || a.n - b.n);
      render();
    })
    .catch(() => {
      note.textContent = "The questions could not be loaded. Open this page through a web server (for example GitHub Pages) rather than as a local file.";
    });
})();
