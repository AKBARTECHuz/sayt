import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { openBrowser, renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import {
  FORMATS,
  assertRenderable,
  defaultDurations,
  totalFrames,
  transitionFrames,
  sceneFrames,
} from "@freus/templates";
import type { RenderProps, TemplateDefinition } from "@freus/templates";
import { ENTRY_POINT } from "./paths";

type HeadlessBrowser = Awaited<ReturnType<typeof openBrowser>>;

let cachedServeUrl: string | null = null;

/** Webpack bundle is built once per process and reused by every render. */
export async function getServeUrl(): Promise<string> {
  if (cachedServeUrl) return cachedServeUrl;
  const url = await bundle({
    entryPoint: ENTRY_POINT,
    onProgress: (percent) => {
      if (percent === 100) process.stdout.write("  bundle: 100%\n");
    },
  });
  cachedServeUrl = url;
  return url;
}

const BROWSER_ERRORS = /Target closed|Protocol error|Session closed|browser has disconnected|Browser closed|ECONNRESET|socket hang up/i;

/**
 * One long-lived Chrome shared by every render in the process.
 *
 * The previous design spawned a new Node + Chrome per item and created a new
 * browser inside every renderStill/renderMedia call; on a 2-CPU container the
 * overlapping launches exhausted memory and Chrome died with "Target closed".
 * Now: a single browser is passed as `puppeteerInstance`, recycled every
 * `recycleEvery` jobs to cap memory growth, and a job that dies with a
 * browser-level error is retried on a fresh browser.
 */
export class BrowserSession {
  private browser: HeadlessBrowser | null = null;
  private uses = 0;

  constructor(private readonly recycleEvery = 10) {}

  private async acquire(): Promise<HeadlessBrowser> {
    if (this.browser && this.uses >= this.recycleEvery) await this.close();
    if (!this.browser) {
      // Remotion already passes --disable-dev-shm-usage, --no-sandbox and
      // swiftshader GL; we only pin the renderer so stills and videos match.
      this.browser = await openBrowser("chrome", {
        chromiumOptions: { gl: "swangle" },
        logLevel: "error",
      });
      this.uses = 0;
    }
    this.uses += 1;
    return this.browser;
  }

  async close(): Promise<void> {
    const browser = this.browser;
    this.browser = null;
    if (browser) await browser.close({ silent: true }).catch(() => undefined);
  }

  async run<T>(label: string, job: (browser: HeadlessBrowser) => Promise<T>, retries = 2): Promise<T> {
    for (let attempt = 0; ; attempt += 1) {
      const browser = await this.acquire();
      try {
        return await job(browser);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        await this.close();
        if (attempt >= retries || !BROWSER_ERRORS.test(message)) throw error;
        console.warn(`\n  ⚠ ${label}: brauzer uzildi (${message.slice(0, 80)}), yangi brauzer bilan qayta urinish ${attempt + 1}/${retries}`);
      }
    }
  }
}

export function planFor(
  def: TemplateDefinition,
  format: RenderProps["format"],
  overrides?: Partial<RenderProps>,
): RenderProps {
  const props: RenderProps = {
    templateId: def.id,
    format,
    content: def.demoData,
    theme: def.defaultTheme ?? { primary: "#111318", secondary: "#1C2230", accent: "#6E5BFF" },
    fontId: "inter",
    logo: null,
    sceneDurations: defaultDurations(def),
    ...overrides,
  };
  assertRenderable(def, props);
  return props;
}

export async function renderVideo(
  session: BrowserSession,
  def: TemplateDefinition,
  props: RenderProps,
  output: string,
): Promise<number> {
  fs.mkdirSync(path.dirname(output), { recursive: true });
  const serveUrl = await getServeUrl();
  const inputProps = props as unknown as Record<string, unknown>;
  const started = Date.now();
  await session.run(`${def.id} ${props.format}`, async (browser) => {
    const composition = await selectComposition({
      serveUrl,
      id: def.id,
      inputProps,
      puppeteerInstance: browser,
      logLevel: "error",
    });
    await renderMedia({
      composition,
      serveUrl,
      codec: "h264",
      outputLocation: output,
      inputProps,
      puppeteerInstance: browser,
      concurrency: 2,
      logLevel: "error",
      overwrite: true,
      onProgress: ({ progress }) => {
        process.stdout.write(`\r  render ${Math.round(progress * 100)}%   `);
      },
    });
  });
  const seconds = (Date.now() - started) / 1000;
  process.stdout.write(`\r  done in ${seconds.toFixed(1)}s            \n`);
  return seconds;
}

/** Catalog preview: scaled, muted H.264 for hover/autoplay in the web app. */
export async function renderPreview(
  session: BrowserSession,
  def: TemplateDefinition,
  props: RenderProps,
  output: string,
  scale: number,
  crf: number,
): Promise<number> {
  fs.mkdirSync(path.dirname(output), { recursive: true });
  const serveUrl = await getServeUrl();
  const inputProps = props as unknown as Record<string, unknown>;
  const started = Date.now();
  await session.run(`${def.id} preview`, async (browser) => {
    const composition = await selectComposition({ serveUrl, id: def.id, inputProps, puppeteerInstance: browser, logLevel: "error" });
    await renderMedia({
      composition,
      serveUrl,
      codec: "h264",
      crf,
      x264Preset: "veryfast",
      pixelFormat: "yuv420p",
      scale,
      muted: true,
      outputLocation: output,
      inputProps,
      puppeteerInstance: browser,
      concurrency: 2,
      logLevel: "error",
      overwrite: true,
      onProgress: ({ progress }) => {
        process.stdout.write(`\r  ${def.id} ${Math.round(progress * 100)}%   `);
      },
    });
  });
  const seconds = (Date.now() - started) / 1000;
  process.stdout.write(`\r  ${def.id} done in ${seconds.toFixed(1)}s            \n`);
  return seconds;
}

export async function renderPosterStill(
  session: BrowserSession,
  def: TemplateDefinition,
  props: RenderProps,
  output: string,
  frame: number,
  scale: number,
): Promise<void> {
  fs.mkdirSync(path.dirname(output), { recursive: true });
  const serveUrl = await getServeUrl();
  const inputProps = props as unknown as Record<string, unknown>;
  await session.run(`${def.id} poster`, async (browser) => {
    const composition = await selectComposition({ serveUrl, id: def.id, inputProps, puppeteerInstance: browser, logLevel: "error" });
    await renderStill({
      composition,
      serveUrl,
      output,
      frame: Math.min(frame, composition.durationInFrames - 1),
      inputProps,
      imageFormat: "webp",
      scale,
      puppeteerInstance: browser,
      logLevel: "error",
      overwrite: true,
    });
  });
}

export async function renderThumb(
  session: BrowserSession,
  def: TemplateDefinition,
  props: RenderProps,
  output: string,
  frame: number,
  imageFormat: "webp" | "png",
): Promise<void> {
  fs.mkdirSync(path.dirname(output), { recursive: true });
  const serveUrl = await getServeUrl();
  const inputProps = props as unknown as Record<string, unknown>;
  await session.run(`${def.id} ${props.format} still`, async (browser) => {
    const composition = await selectComposition({
      serveUrl,
      id: def.id,
      inputProps,
      puppeteerInstance: browser,
      logLevel: "error",
    });
    await renderStill({
      composition,
      serveUrl,
      output,
      frame: Math.min(frame, composition.durationInFrames - 1),
      inputProps,
      imageFormat,
      puppeteerInstance: browser,
      logLevel: "error",
      overwrite: true,
    });
  });
}

export function expectedFrames(def: TemplateDefinition, durations: number[]): number {
  const frames = sceneFrames(durations);
  const overlap = transitionFrames(def.transition) * Math.max(0, frames.length - 1);
  return frames.reduce((a, b) => a + b, 0) - overlap;
}

export function aspectOf(format: RenderProps["format"]): { width: number; height: number } {
  const spec = FORMATS[format];
  return { width: spec.width, height: spec.height };
}

export { totalFrames };
