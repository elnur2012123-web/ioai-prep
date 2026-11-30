// Turns every <pre class="run"> into an editable Python example with a Run button (Python runs in the browser via Pyodide).
(function () {
  const blocks = document.querySelectorAll("pre.run");
  if (!blocks.length) return;
  let pyReady = null;

  function loadPy() {
    if (pyReady) return pyReady;
    pyReady = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js";
      s.onload = () => window.loadPyodide().then(resolve, reject);
      s.onerror = reject;
      document.head.append(s);
    });
    pyReady.catch(() => { pyReady = null; });
    return pyReady;
  }

  blocks.forEach((pre, i) => {
    const box = document.createElement("div");
    box.className = "runbox";
    pre.replaceWith(box);
    pre.setAttribute("contenteditable", "plaintext-only");
    pre.setAttribute("spellcheck", "false");
    pre.id = "code-" + i;
    const original = pre.textContent;
    const bar = document.createElement("div");
    bar.className = "runbar";
    const run = document.createElement("button");
    run.type = "button";
    run.textContent = "▶ Run";
    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.textContent = "Reset";
    resetBtn.style.background = "transparent";
    resetBtn.style.color = "var(--ink)";
    resetBtn.style.borderColor = "var(--line)";
    const hint = document.createElement("small");
    hint.textContent = "You can edit the code, then run it.";
    const out = document.createElement("pre");
    out.className = "runout";
    out.setAttribute("aria-live", "polite");
    bar.append(run, resetBtn, hint, out);
    box.append(pre, bar);

    resetBtn.addEventListener("click", () => { pre.textContent = original; out.textContent = ""; });
    run.addEventListener("click", async () => {
      out.textContent = "Starting Python (the first run takes a few seconds)…";
      try {
        const py = await loadPy();
        let buf = "";
        py.setStdout({ batched: (t) => (buf += t + "\n") });
        py.setStderr({ batched: (t) => (buf += t + "\n") });
        try {
          await py.runPythonAsync(pre.innerText);
        } catch (err) {
          const msg = String(err.message || err).trim().split("\n");
          buf += msg[msg.length - 1] + "\n";
        }
        out.textContent = buf.trimEnd() || "(no output)";
      } catch (e) {
        out.textContent = "Python could not be loaded here. On the published GitHub Pages site it runs in your browser.";
      }
    });
  });
})();
