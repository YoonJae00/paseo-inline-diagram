import { defineRpc } from "@getpaseo/plugin";
import { z } from "zod";

export type ThemeVars = Record<string, string>;

/** Full HTML document around a diagram fragment. Used by the web iframe and the server PNG renderer. */
export function buildDiagramDocument(html: string, vars: ThemeVars, options: { frameId?: string; opaque?: boolean } = {}): string {
  const cssVars = Object.entries(vars)
    .map(([key, value]) => `--${key}:${value};`)
    .join("");
  const background = options.opaque ? "var(--bg)" : "transparent";
  const resizeScript = options.frameId
    ? `<script>
(function(){
  var last=0;
  function send(){
    var h=Math.ceil(document.body.scrollHeight)+2;
    if(h!==last){last=h;parent.postMessage({inlineDiagram:${JSON.stringify(options.frameId)},height:h},"*");}
  }
  window.addEventListener("load",send);
  if(window.ResizeObserver){new ResizeObserver(send).observe(document.body);}
  send();setTimeout(send,100);setTimeout(send,500);
})();
</script>`
    : "";
  return `<!doctype html><html><head><meta charset="utf-8">
<style>
:root{${cssVars}color-scheme:light dark;}
html,body{margin:0;padding:0;background:${background};color:var(--fg);
font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans KR","Noto Sans CJK KR","Malgun Gothic",sans-serif;font-size:14px;line-height:1.5;}
body{padding:4px 2px;overflow-x:auto;overflow-y:hidden;}
code,pre,.mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,"D2Coding",monospace;}
table{border-collapse:collapse;}
th,td{border:1px solid var(--border);padding:4px 10px;}
th{background:var(--surface);}
svg{max-width:100%;height:auto;}
</style></head><body>${html}
${resizeScript}</body></html>`;
}

/** Renders a diagram to PNG on the daemon, for clients that cannot show HTML (iOS, Android). */
export const renderDiagramRpc = defineRpc({
  name: "diagram.render",
  input: z.object({
    html: z.string().max(200_000),
    vars: z.record(z.string(), z.string()),
    width: z.number().int().min(200).max(1200),
  }),
  output: z.object({
    png: z.string(),
    width: z.number(),
    height: z.number(),
  }),
});
