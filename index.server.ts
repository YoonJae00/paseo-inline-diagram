import type { PluginServerContext } from "@getpaseo/plugin/server";
import { DIAGRAM_PROMPT } from "./server/prompt";
import { renderDiagram, shutdownRenderer } from "./server/render";
import { renderDiagramRpc } from "./shared/document";

export default function contribute(server: PluginServerContext) {
  server.handle(renderDiagramRpc, renderDiagram);
  server.addHook("agent.open.before", async ({ request }) => {
    if (request.background || request.purpose === "history") return;
    return {
      ...request,
      appendSystemPrompt: [...(request.appendSystemPrompt ?? []), DIAGRAM_PROMPT],
    };
  });
  return () => shutdownRenderer();
}
