import type { PluginTimelineItem } from "@getpaseo/plugin";
import type { PluginClientContext } from "@getpaseo/plugin/client";
import { DiagramFigure, DiagramText } from "./client/renderers";
import {
  DIAGRAM_KIND,
  TEXT_KIND,
  diagramSchema,
  splitDiagrams,
  textSchema,
} from "./shared/diagram";

export default function contribute(client: PluginClientContext) {
  client.addTimelineTransformer({
    id: "inline-diagram",
    query: { itemType: "assistant_message" },
    transform: ({ item, phase }) => {
      const segments = splitDiagrams(item.text);
      if (!segments) return undefined;
      return {
        items: segments.map((segment, index): PluginTimelineItem =>
          segment.type === "text"
            ? {
                type: "plugin",
                id: `seg-${index}`,
                kind: TEXT_KIND,
                version: 1,
                data: { text: segment.text, phase },
              }
            : {
                type: "plugin",
                id: `seg-${index}`,
                kind: DIAGRAM_KIND,
                version: 1,
                data: { html: segment.html, closed: segment.closed },
              },
        ),
      };
    },
  });
  client.addTimelineRenderer({ kind: TEXT_KIND, version: 1, schema: textSchema, Component: DiagramText });
  client.addTimelineRenderer({
    kind: DIAGRAM_KIND,
    version: 1,
    schema: diagramSchema,
    Component: DiagramFigure,
  });
  return () => {};
}
