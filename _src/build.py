"""Builds the site: wraps each lesson in _src/ with the shared header, contents list and practice section.

Run from the repository root:  python3 _src/build.py
"""
import html
import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "_src"
ORDER = ["combinatorics", "probability", "statistics", "logic", "python", "ai"]
SITE = "IOAI Stage 1 Study Guide"

questions = json.loads((ROOT / "assets" / "questions.json").read_text(encoding="utf-8"))
per_topic = Counter(q["tp"] for q in questions)

pages = []
for slug in ORDER:
    raw = (SRC / f"{slug}.html").read_text(encoding="utf-8")
    meta = json.loads(re.match(r"<!--(.*?)-->", raw, re.S).group(1))
    meta["body"] = raw[raw.index("-->") + 3:].strip()
    pages.append(meta)

HEAD = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="claude:viewport-fit-sides" content="cover">
<meta name="description" content="{desc}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Sora:wght@500;600;700&family=Source+Sans+3:ital,wght@0,400;0,600;0,700;1,400&family=JetBrains+Mono:wght@400;500&display=swap">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.css">
<link rel="stylesheet" href="assets/style.css">
<script defer src="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.js"></script>
<script defer src="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/contrib/auto-render.min.js"></script>
<script defer src="assets/math.js"></script>
</head>
"""


def topbar(active):
    links = "".join(
        f'<a href="{p["slug"]}.html" style="--topic: var(--t-{p["topic"]})"'
        + (' aria-current="page"' if p["slug"] == active else "")
        + f'>{p["name"]}</a>'
        for p in pages
    )
    return (
        '<header class="topbar"><div class="topbar-inner">'
        '<a class="brand" href="index.html">IOAI <span>Stage 1</span></a>'
        f'<nav class="tabs" aria-label="Topics">{links}</nav></div></header>\n'
    )


def build_topic(p):
    n = per_topic[p["topic"]]
    levels = Counter(q["pts"] for q in questions if q["tp"] == p["topic"])
    sections = re.findall(r'<h2 id="([^"]+)">(.*?)</h2>', p["body"])
    toc = "".join(f'<li><a href="#{i}">{t}</a></li>' for i, t in sections)
    toc += '<li><a href="#practice-tests">Practice: test questions</a></li>'
    out = HEAD.format(title=f'{p["name"]} · IOAI Stage 1', desc=html.escape(p["lead"]))
    out += f'<body data-topic="{p["topic"]}" style="--topic: var(--t-{p["topic"]})">\n'
    out += topbar(p["slug"])
    out += f"""<main class="wrap">
<section class="hero">
<div class="eyebrow">Topic {ORDER.index(p["slug"]) + 1} of 6</div>
<h1>{p["name"]}</h1>
<p class="lead">{p["lead"]}</p>
<div class="facts"><span>{n} test questions</span><span>{levels.get(1.2, 0)} easy · {levels.get(2.1, 0)} medium · {levels.get(3.4, 0)} hard</span><span>≈ {round(n / 6)} per 50-question test</span></div>
</section>
<div class="layout">
<aside class="toc"><strong>On this page</strong><ol>{toc}</ol></aside>
<div class="content">
{p["body"]}
<h2 id="practice-tests">Practice: test questions</h2>
<p>All {n} {p["name"]} questions from the six practice variants, with the official solutions. Pick an answer to check it. Your answers are saved in this browser.</p>
<div id="practice"></div>
</div>
</div>
<footer class="footer">Built from the IOAI Uzbekistan National Selection Stage 1 practice papers · <a href="index.html">All topics</a></footer>
</main>
<script src="assets/practice.js"></script>
<script src="assets/runner.js"></script>
</body>
</html>
"""
    (ROOT / f'{p["slug"]}.html').write_text(out, encoding="utf-8")


BLURBS = {
    "combinatorics": ["Product and sum rules", "Permutations and combinations", "Repeated letters, blocks and gaps", "Stars and bars, inclusion–exclusion"],
    "probability": ["Equally likely outcomes", "Conditional probability", "Bayes' theorem", "Binomial and expected value"],
    "statistics": ["Mean, median, mode", "Variance and standard deviation", "Transforming data, z-scores", "Outliers and correlation"],
    "logic": ["If–then and contrapositive", "Negating all / some", "Knights and knaves", "Calendars, clocks, patterns"],
    "python": ["Tracing code by hand", "Operators, strings, slicing", "Lists, aliasing, dictionaries", "Loops, comprehensions, recursion"],
    "ai": ["Supervised vs unsupervised", "Overfitting and gradient descent", "Neurons, parameters, metrics", "k-NN, k-means, decision trees"],
}


def build_index():
    total = len(questions)
    bar = "".join(
        f'<span style="width:{per_topic[p["topic"]] / total * 100:.2f}%; background: var(--t-{p["topic"]})" title="{p["name"]}"></span>'
        for p in sorted(pages, key=lambda p: -per_topic[p["topic"]])
    )
    legend = "".join(
        f'<span><i style="background: var(--t-{p["topic"]})"></i>{p["name"]} {per_topic[p["topic"]]}</span>'
        for p in sorted(pages, key=lambda p: -per_topic[p["topic"]])
    )
    cards = ""
    for p in pages:
        items = "".join(f"<li>{b}</li>" for b in BLURBS[p["slug"]])
        cards += (
            f'<a class="tcard" href="{p["slug"]}.html" style="--topic: var(--t-{p["topic"]})">'
            f'<span class="meta">{per_topic[p["topic"]]} test questions</span>'
            f'<h2>{p["name"]}</h2><ul>{items}</ul></a>'
        )
    out = HEAD.format(title=SITE, desc="Lessons, worked examples and all 300 practice questions for IOAI Stage 1, organised by topic.")
    out += "<body>\n" + topbar("") + f"""<main class="wrap">
<section class="home-hero">
<div class="eyebrow">International Olympiad in Artificial Intelligence · Uzbekistan selection</div>
<h1>Stage 1, one topic at a time</h1>
<p class="lead">The Stage 1 test has 50 questions in 120 minutes, worth 100 points, with no calculator. Every question belongs to one of six topics. Each topic page explains the ideas with worked examples, then lets you practise every matching question from the six practice variants.</p>
</section>
<section>
<h3>Where the {total} practice questions come from</h3>
<div class="bar" role="img" aria-label="Questions per topic">{bar}</div>
<div class="legend">{legend}</div>
</section>
<section class="topics">{cards}</section>
<section>
<h2 id="format">How the test is scored</h2>
<div class="table-wrap"><table>
<tr><th>Part</th><th>Questions</th><th>Type</th><th>Points each</th><th>Total</th></tr>
<tr><td>A · Easy</td><td>1–20</td><td>Multiple choice</td><td>1.2</td><td>24</td></tr>
<tr><td>B · Medium</td><td>21–40</td><td>Multiple choice</td><td>2.1</td><td>42</td></tr>
<tr><td>C · Hard</td><td>41–50</td><td>Write the answer</td><td>3.4</td><td>34</td></tr>
</table></div>
<h2 id="plan">A study plan</h2>
<ol>
<li><b>Combinatorics first.</b> Probability questions are mostly counting questions.</li>
<li><b>Then Probability and Statistics.</b> These are short calculations; learn the formulas until you use them without thinking.</li>
<li><b>Python every day.</b> It's the largest topic. Trace a few programs by hand daily, then run them to check.</li>
<li><b>Artificial Intelligence.</b> Learn the vocabulary, then practise the small calculations (metrics, gradient steps, Gini, parameter counts).</li>
<li><b>Logic last, and often.</b> Puzzles reward practice more than theory.</li>
<li>In the final week, filter each topic's practice to "Answered wrong" and redo those questions.</li>
</ol>
</section>
<footer class="footer">Built from the IOAI Uzbekistan National Selection Stage 1 practice papers.</footer>
</main>
</body>
</html>
"""
    (ROOT / "index.html").write_text(out, encoding="utf-8")


for p in pages:
    build_topic(p)
build_index()
print("built", len(pages) + 1, "pages")
