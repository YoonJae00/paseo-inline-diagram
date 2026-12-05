import { createElement, useEffect, useMemo, useState, type ReactElement } from "react";
import { Platform } from "react-native";

// DOM-only code lives here. Every export is gated on web and is a no-op elsewhere.
declare const window: {
  addEventListener(type: "message", fn: (event: { data: unknown }) => void): void;
  removeEventListener(type: "message", fn: (event: { data: unknown }) => void): void;
};

export const canRenderHtml = Platform.OS === "web";

let counter = 0;

function buildDoc(id: string, html: string, vars: Record<string, string>): string {
  const cssVars = Object.entries(vars)
    .map(([key, value]) => `--${key}:${value};`)
    .join("");
  return `<!doctype html><html><head><meta charset="utf-8">
<style>
:root{${cssVars}color-scheme:light dark;}
html,body{margin:0;padding:0;background:transparent;color:var(--fg);
font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans KR","Malgun Gothic",sans-serif;font-size:14px;line-height:1.5;}
body{padding:4px 2px;overflow-x:auto;overflow-y:hidden;}
code,pre,.mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,"D2Coding",monospace;}
table{border-collapse:collapse;}
th,td{border:1px solid var(--border);padding:4px 10px;}
th{background:var(--surface);}
svg{max-width:100%;height:auto;}
</style></head><body>${html}
<script>
(function(){
  var last=0;
  function send(){
    var h=Math.ceil(document.body.scrollHeight)+2;
    if(h!==last){last=h;parent.postMessage({inlineDiagram:${JSON.stringify(id)},height:h},"*");}
  }
  window.addEventListener("load",send);
  if(window.ResizeObserver){new ResizeObserver(send).observe(document.body);}
  send();setTimeout(send,100);setTimeout(send,500);
})();
</script></body></html>`;
}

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
  const srcDoc = useMemo(() => buildDoc(id, html, vars), [id, html, vars]);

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
