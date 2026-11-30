// Typesets the math on the page with KaTeX: $$…$$ for display formulas, \( … \) for inline ones.
// Also exposes window.renderMath(el) so practice questions can be typeset after they are added.
(function () {
  function render(el) {
    if (!window.renderMathInElement) return;
    window.renderMathInElement(el, {
      delimiters: [{ left: "$$", right: "$$", display: true }, { left: "\\(", right: "\\)", display: false }],
      throwOnError: false
    });
  }
  window.renderMath = render;
  render(document.body);
})();
