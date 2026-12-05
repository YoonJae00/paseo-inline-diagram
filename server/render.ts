import { type ChildProcess, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import type { Readable, Writable } from "node:stream";
import type { RpcInput } from "@getpaseo/plugin";
import { buildDiagramDocument, type renderDiagramRpc } from "../shared/document";

type RenderInput = RpcInput<typeof renderDiagramRpc>;
type RenderOutput = { png: string; width: number; height: number };

const SCALE = 2;
const MAX_HEIGHT = 4000;
const IDLE_MS = 5 * 60 * 1000;
const CACHE_LIMIT = 200;

/** Finds a Chrome/Chromium binary. INLINE_DIAGRAM_CHROME overrides the search. */
function findChrome(): string | null {
  const env = process.env.INLINE_DIAGRAM_CHROME;
  if (env && existsSync(env)) return env;
  const candidates: string[] = [];
  const pw = path.join(homedir(), ".cache", "ms-playwright");
  if (existsSync(pw)) {
    const dirs = readdirSync(pw).sort().reverse();
    for (const dir of dirs.filter((d) => d.startsWith("chromium_headless_shell-"))) {
      candidates.push(path.join(pw, dir, "chrome-linux", "headless_shell"));
      candidates.push(path.join(pw, dir, "chrome-headless-shell-linux64", "chrome-headless-shell"));
      candidates.push(path.join(pw, dir, "chrome-mac", "headless_shell"));
    }
    for (const dir of dirs.filter((d) => /^chromium-\d+$/.test(d))) {
      candidates.push(path.join(pw, dir, "chrome-linux64", "chrome"));
      candidates.push(path.join(pw, dir, "chrome-linux", "chrome"));
    }
  }
  candidates.push(
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/snap/bin/chromium",
  );
  return candidates.find((candidate) => existsSync(candidate)) ?? null;
}

type Pending = { resolve(value: any): void; reject(error: Error): void };

/** Minimal Chrome DevTools Protocol client over --remote-debugging-pipe. */
class Browser {
  private nextId = 1;
  private pending = new Map<number, Pending>();
  private waiters: { method: string; sessionId?: string; resolve(params: any): void }[] = [];
  private buffer = "";
  private closed = false;
  sessionId = "";

  constructor(private proc: ChildProcess) {
    const out = proc.stdio[4] as Readable;
    out.setEncoding("utf8");
    out.on("data", (chunk: string) => {
      this.buffer += chunk;
      let index: number;
      while ((index = this.buffer.indexOf("\0")) >= 0) {
        const raw = this.buffer.slice(0, index);
        this.buffer = this.buffer.slice(index + 1);
        this.dispatch(JSON.parse(raw));
      }
    });
    proc.on("exit", () => this.fail(new Error("Chromium exited")));
    proc.on("error", (error) => this.fail(error));
  }

  get alive() {
    return !this.closed;
  }

  private fail(error: Error) {
    this.closed = true;
    for (const pending of this.pending.values()) pending.reject(error);
    this.pending.clear();
  }

  private dispatch(message: any) {
    if (typeof message.id === "number") {
      const pending = this.pending.get(message.id);
      if (!pending) return;
      this.pending.delete(message.id);
      if (message.error) pending.reject(new Error(message.error.message));
      else pending.resolve(message.result);
      return;
    }
    const index = this.waiters.findIndex(
      (waiter) => waiter.method === message.method && (!waiter.sessionId || waiter.sessionId === message.sessionId),
    );
    if (index >= 0) this.waiters.splice(index, 1)[0].resolve(message.params);
  }

  send(method: string, params: object = {}, sessionId?: string): Promise<any> {
    if (this.closed) return Promise.reject(new Error("Chromium is not running"));
    const id = this.nextId++;
    const message = JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) });
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      (this.proc.stdio[3] as Writable).write(message + "\0");
    });
  }

  page(method: string, params: object = {}) {
    return this.send(method, params, this.sessionId);
  }

  waitFor(method: string, timeoutMs: number): Promise<any> {
    return new Promise((resolve, reject) => {
      const waiter = { method, sessionId: this.sessionId, resolve: (params: any) => {
        clearTimeout(timer);
        resolve(params);
      } };
      const timer = setTimeout(() => {
        this.waiters.splice(this.waiters.indexOf(waiter), 1);
        reject(new Error(`Timed out waiting for ${method}`));
      }, timeoutMs);
      this.waiters.push(waiter);
    });
  }

  close() {
    this.closed = true;
    this.proc.kill();
  }

  static async launch(): Promise<Browser> {
    const chrome = findChrome();
    if (!chrome) {
      throw new Error("No Chrome/Chromium found on the daemon host. Set INLINE_DIAGRAM_CHROME to its path.");
    }
    const proc = spawn(
      chrome,
      [
        "--headless",
        "--remote-debugging-pipe",
        "--no-sandbox",
        "--disable-gpu",
        "--hide-scrollbars",
        "--no-first-run",
        "--no-default-browser-check",
        "--mute-audio",
        "--disable-extensions",
        "--disable-background-networking",
        "about:blank",
      ],
      { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] },
    );
    const browser = new Browser(proc);
    const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
    browser.sessionId = sessionId;
    await browser.page("Page.enable");
    // Block every network request: diagrams must be self-contained.
    await browser.page("Network.enable");
    await browser.page("Network.setBlockedURLs", { urls: ["http://*", "https://*", "ws://*", "wss://*"] });
    return browser;
  }
}

let browser: Browser | null = null;
let launching: Promise<Browser> | null = null;
let idleTimer: ReturnType<typeof setTimeout> | null = null;
let queue: Promise<unknown> = Promise.resolve();
const cache = new Map<string, RenderOutput>();

async function getBrowser(): Promise<Browser> {
  if (browser?.alive) return browser;
  if (!launching) {
    launching = Browser.launch().finally(() => {
      launching = null;
    });
  }
  browser = await launching;
  return browser;
}

function scheduleIdleClose() {
  if (idleTimer) clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    browser?.close();
    browser = null;
  }, IDLE_MS);
}

async function renderOnce({ html, vars, width }: RenderInput): Promise<RenderOutput> {
  const page = await getBrowser();
  await page.page("Emulation.setDeviceMetricsOverride", {
    width,
    height: 200,
    deviceScaleFactor: SCALE,
    mobile: false,
  });
  const doc = buildDiagramDocument(html, vars, { opaque: true });
  const loaded = page.waitFor("Page.loadEventFired", 10_000);
  await page.page("Page.navigate", { url: "data:text/html;base64," + Buffer.from(doc).toString("base64") });
  await loaded;
  const { result } = await page.page("Runtime.evaluate", {
    expression:
      "document.fonts.ready.then(()=>({w:Math.ceil(document.documentElement.scrollWidth),h:Math.ceil(document.body.getBoundingClientRect().height)}))",
    awaitPromise: true,
    returnByValue: true,
  });
  const clipWidth = Math.max(width, Math.min(result.value.w, 2400));
  const clipHeight = Math.min(Math.max(result.value.h, 20), MAX_HEIGHT);
  const shot = await page.page("Page.captureScreenshot", {
    format: "png",
    clip: { x: 0, y: 0, width: clipWidth, height: clipHeight, scale: 1 },
    captureBeyondViewport: true,
  });
  return { png: shot.data, width: clipWidth, height: clipHeight };
}

export async function renderDiagram(input: RenderInput): Promise<RenderOutput> {
  const key = createHash("sha1").update(JSON.stringify(input)).digest("hex");
  const hit = cache.get(key);
  if (hit) {
    cache.delete(key);
    cache.set(key, hit);
    return hit;
  }
  // One page, one render at a time.
  const job = queue.then(() => renderOnce(input));
  queue = job.catch(() => undefined);
  try {
    const output = await job;
    cache.set(key, output);
    if (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value as string);
    return output;
  } catch (error) {
    browser?.close();
    browser = null;
    throw error;
  } finally {
    scheduleIdleClose();
  }
}

export function shutdownRenderer() {
  if (idleTimer) clearTimeout(idleTimer);
  browser?.close();
  browser = null;
}
