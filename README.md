# inline-diagram (Paseo plugin)

Renders ```` ```diagram-html ```` fenced blocks in assistant replies as live HTML/SVG pictures, **in place** — the text before and after stays normal Markdown chat.

- Client: a timeline transformer splits `assistant_message` items at `diagram-html` fences; text runs render with Paseo's `Markdown`, each block renders in a sandboxed, auto-height iframe themed with CSS variables (`--fg`, `--muted`, `--surface`, `--surface2`, `--border`, `--accent`, `--ok`, `--warn`, `--bad`).
- Server: an `agent.open.before` hook appends a short system prompt teaching agents when and how to use the block.

Desktop and web only; mobile shows a notice.

## Install

```bash
git clone https://github.com/YoonJae00/paseo-inline-diagram
cd paseo-inline-diagram && npm install
paseo plugin install "$PWD"
```

Requires Paseo >= 0.18.2.
