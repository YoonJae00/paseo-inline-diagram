import { z } from "zod";

/** Fence language the agent uses for a drawn diagram. */
export const DIAGRAM_FENCE = "diagram-html";

export const TEXT_KIND = "diagram-text";
export const DIAGRAM_KIND = "diagram-figure";

export const textSchema = z.object({
  text: z.string(),
  phase: z.enum(["streaming", "complete"]),
});
export type TextData = z.output<typeof textSchema>;

export const diagramSchema = z.object({
  html: z.string(),
  /** False while the closing fence has not streamed in yet. */
  closed: z.boolean(),
});
export type DiagramData = z.output<typeof diagramSchema>;

export type Segment =
  | { type: "text"; text: string }
  | { type: "diagram"; html: string; closed: boolean };

// Opening fence on its own line: ```diagram-html (3+ backticks, optional indent).
const OPEN_RE = new RegExp("^[ \\t]{0,3}(`{3,})[ \\t]*" + DIAGRAM_FENCE + "[ \\t]*$", "m");

/** Split assistant markdown into text runs and diagram-html blocks. */
export function splitDiagrams(source: string): Segment[] | null {
  if (!source.includes(DIAGRAM_FENCE)) return null;
  const segments: Segment[] = [];
  let rest = source;
  let found = false;
  while (rest.length > 0) {
    const open = OPEN_RE.exec(rest);
    if (!open) {
      segments.push({ type: "text", text: rest });
      break;
    }
    found = true;
    const before = rest.slice(0, open.index);
    if (before.trim()) segments.push({ type: "text", text: before });
    const fence = open[1];
    const bodyStart = open.index + open[0].length + 1; // skip newline
    const closeRe = new RegExp("^[ \\t]{0,3}" + fence + "`*[ \\t]*$", "m");
    const body = rest.slice(bodyStart);
    const close = closeRe.exec(body);
    if (!close) {
      segments.push({ type: "diagram", html: body, closed: false });
      break;
    }
    segments.push({ type: "diagram", html: body.slice(0, close.index), closed: true });
    rest = body.slice(close.index + close[0].length);
  }
  return found ? segments : null;
}
