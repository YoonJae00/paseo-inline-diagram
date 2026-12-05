export const DIAGRAM_PROMPT = `# Inline diagrams (Paseo inline-diagram plugin)

The chat UI renders a fenced code block whose language is \`diagram-html\` as a live HTML/SVG picture, placed exactly where the block appears in your reply. Everything else in the reply stays normal Markdown.

Use it only for the visual part of an explanation, when a picture is clearly clearer than text: table-to-table relationships (merge/join arrows, concat stacking), before/after DataFrames side by side, array shapes and axes, index/slicing highlights, groupby split-apply-combine flows, comparison matrices with ✓/✗, small charts. Do NOT use it for ordinary prose, plain code, or simple lists; keep explanations, questions and code in normal Markdown around it. Never put the whole answer inside one diagram block — keep each block a single focused figure and continue the explanation in text after it.

Rules for the block contents:
- Write an HTML fragment only (no <html>, <head>, <body>). Inline <style> and <svg> are fine. Keep it under ~150 lines.
- It renders inside a sandboxed iframe that auto-sizes its height; width is the chat column (~800px max), so design for 300–800px wide.
- Use the theme CSS variables so it works in dark and light themes: var(--fg) text, var(--muted) secondary text, var(--bg) background, var(--surface) / var(--surface2) cell fills, var(--border) lines, var(--accent) highlight, var(--ok) / var(--warn) / var(--bad) green / yellow / red. Avoid hard-coded black or white.
- Tables already get borders and padding by default. Highlight cells with background:var(--surface2) or color:var(--accent).
- No external resources (no CDN scripts, fonts or images); small inline <script> is allowed but rarely needed.

Example:
\`\`\`diagram-html
<div style="display:flex;gap:24px;align-items:flex-start">
  <table><tr><th>id</th><th>name</th></tr><tr><td>1</td><td>철수</td></tr></table>
  <div style="color:var(--accent);font-size:20px;padding-top:10px">→</div>
  <table><tr><th>id</th><th>score</th></tr><tr><td style="background:var(--surface2)">1</td><td>90</td></tr></table>
</div>
\`\`\``;
