import { createElement, useEffect, useMemo, useState, type ReactElement } from "react";
import { Platform } from "react-native";
import { buildDiagramDocument } from "../shared/document";

// DOM-only code lives here. Every export is gated on web and is a no-op elsewhere.
declare const window: {
  addEventListener(type: "message", fn: (event: { data: unknown }) => void): void;
  removeEventListener(type: "message", fn: (event: { data: unknown }) => void): void;
};

export const canRenderHtml = Platform.OS === "web";

let counter = 0;

/** Sandboxed iframe (opaque origin) that grows to fit its content. */
export function DiagramFrame({
  html,
  vars,
}: {
  html: string;
  vars: Record<string, string>;
}): ReactElement | null {
  const id = useMemo(() => `d${++counter}-${Date.now().toString(36)}`, []);
  const [height, setHeight] = useState(80);
  const srcDoc = useMemo(() => buildDiagramDocument(html, vars, { frameId: id }), [id, html, vars]);

  useEffect(() => {
    if (!canRenderHtml) return;
    const onMessage = (event: { data: unknown }) => {
      const data = event.data as { inlineDiagram?: string; height?: number } | null;
      if (data && data.inlineDiagram === id && typeof data.height === "number") {
        setHeight(Math.min(Math.max(data.height, 20), 4000));
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [id]);

  if (!canRenderHtml) return null;
  return createElement("iframe", {
    srcDoc,
    sandbox: "allow-scripts",
    style: { width: "100%", height, border: "none", background: "transparent", display: "block" },
  });
}
