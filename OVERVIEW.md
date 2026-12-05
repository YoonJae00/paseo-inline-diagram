# Inline diagram

Shows diagrams drawn by the agent as real HTML/SVG pictures inside the chat, at the exact spot where they appear in the reply.

The plugin adds short instructions to each agent's system prompt: when a picture helps (table joins, before/after DataFrames, array shapes, comparison matrices), the agent writes a fenced code block with the language `diagram-html`. A timeline transformer splits the assistant message at those blocks, renders the text parts as normal Markdown and each block as a sandboxed, auto-sized frame that uses the current theme colors.

On iOS and Android, where HTML cannot be shown, the daemon renders the same block to a PNG with a headless Chrome or Chromium on the daemon host and the app shows the image. Tap it to view it larger. This needs Chrome or Chromium on the daemon host; set `INLINE_DIAGRAM_CHROME` to its path if it is not found automatically. Network requests from diagrams are blocked, and renders are cached in memory.

The plugin reads no files and sends no data outside the daemon host.
