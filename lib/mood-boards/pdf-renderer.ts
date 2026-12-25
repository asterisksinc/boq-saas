import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { buildMoodBoardPresentationHtml } from "./presentation-html";
import type { MoodBoard } from "./types";

let cachedEmbeddedFontsCss: string | null = null;

async function getEmbeddedFontsCss(): Promise<string> {
  if (cachedEmbeddedFontsCss !== null) return cachedEmbeddedFontsCss;

  const fontFiles: Array<{
    family: string;
    style: string;
    weight: number;
    file: string;
  }> = [
    {
      family: "Aldrich",
      style: "normal",
      weight: 400,
      file: "aldrich-latin-400-normal.woff2",
    },
    {
      family: "Inter",
      style: "normal",
      weight: 400,
      file: "inter-latin-400-normal.woff2",
    },
    {
      family: "Inter",
      style: "italic",
      weight: 400,
      file: "inter-latin-400-italic.woff2",
    },
    {
      family: "Inter",
      style: "normal",
      weight: 500,
      file: "inter-latin-500-normal.woff2",
    },
    {
      family: "Inter",
      style: "normal",
      weight: 600,
      file: "inter-latin-600-normal.woff2",
    },
    {
      family: "Inter",
      style: "normal",
      weight: 700,
      file: "inter-latin-700-normal.woff2",
    },
  ];

  const rules: string[] = [];
  for (const item of fontFiles) {
    const absPath = resolve(process.cwd(), "public", "fonts", "moodboard", item.file);
    if (!existsSync(absPath)) continue;
    try {
      const buf = await readFile(absPath);
      const b64 = buf.toString("base64");
      rules.push(`
@font-face {
  font-family: '${item.family}';
  font-style: ${item.style};
  font-weight: ${item.weight};
  font-display: block;
  src: url('data:font/woff2;base64,${b64}') format('woff2');
}`);
    } catch {
      // ignore missing individual font file
    }
  }

  cachedEmbeddedFontsCss = rules.join("\n");
  return cachedEmbeddedFontsCss;
}

function findBrowserExecutable(): string | undefined {
  const candidates = [
    process.env.CHROME_EXECUTABLE_PATH,
    process.env.CHROMIUM_EXECUTABLE_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
  ].filter(Boolean) as string[];

  for (const p of candidates) {
    if (existsSync(p)) return p;
  }
  return undefined;
}

/** The server could not produce the designed PDF. Never swapped for a plainer file. */
export class MoodBoardPdfError extends Error {
  constructor(cause: unknown) {
    super("The moodboard PDF could not be created.", { cause });
    this.name = "MoodBoardPdfError";
  }
}

const LOCAL_BROWSER_ARGS = [
  "--no-sandbox",
  "--disable-setuid-sandbox",
  "--disable-dev-shm-usage",
  "--disable-gpu",
];

/** Uses an installed Chrome when there is one, else the Chromium bundled for serverless. */
async function resolveBrowser(): Promise<{ executablePath: string; args: string[] }> {
  const installed = findBrowserExecutable();
  if (installed) return { executablePath: installed, args: LOCAL_BROWSER_ARGS };
  const { default: bundled } = await import("@sparticuz/chromium");
  return { executablePath: await bundled.executablePath(), args: bundled.args };
}

export async function renderMoodBoardPdfWithBrowser(
  board: MoodBoard
): Promise<{ pdfBytes: Uint8Array; pageCount: number; renderer: "chromium" }> {
  const embeddedFontsCss = await getEmbeddedFontsCss();
  const { html, pageCount } = buildMoodBoardPresentationHtml(board, {
    embeddedFontsCss,
    mode: "pdf",
  });

  try {
    const { chromium } = await import("playwright-core");
    const browser = await chromium.launch({ ...(await resolveBrowser()), headless: true });

    try {
      const page = await browser.newPage({
        viewport: { width: 1123, height: 794 },
        deviceScaleFactor: 2,
      });

      // Every image and font is already embedded, so the page never needs the network.
      await page.route("**/*", (route) => route.abort());
      await page.setContent(html, { waitUntil: "load", timeout: 30000 });
      await page.evaluate(async () => {
        if (document.fonts && document.fonts.ready) {
          await document.fonts.ready;
        }
        const imgs = Array.from(document.querySelectorAll("img"));
        await Promise.all(
          imgs.map(
            (img) =>
              new Promise<void>((res) => {
                if (img.complete) {
                  res();
                  return;
                }
                const done = () => res();
                img.addEventListener("load", done, { once: true });
                img.addEventListener("error", done, { once: true });
                setTimeout(done, 5000);
              })
          )
        );
      });

      const pdfBuffer = await page.pdf({
        width: "297mm",
        height: "210mm",
        printBackground: true,
        preferCSSPageSize: true,
        margin: { top: "0", right: "0", bottom: "0", left: "0" },
      });

      return {
        pdfBytes: new Uint8Array(pdfBuffer),
        pageCount,
        renderer: "chromium",
      };
    } finally {
      await browser.close().catch(() => null);
    }
  } catch (err) {
    console.error("Moodboard PDF rendering failed:", err);
    throw new MoodBoardPdfError(err);
  }
}
