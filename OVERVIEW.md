# Inline diagram

Shows diagrams drawn by the agent as real HTML/SVG pictures inside the chat, at the exact spot where they appear in the reply.

The plugin adds short instructions to each agent's system prompt: when a picture helps (table joins, before/after DataFrames, array shapes, comparison matrices), the agent writes a fenced code block with the language `diagram-html`. A timeline transformer splits the assistant message at those blocks, renders the text parts as normal Markdown and each block as a sandboxed, auto-sized frame that uses the current theme colors.

Pictures render on desktop and web. On iOS and Android a short notice is shown in their place. The plugin reads no files and sends no data anywhere.
