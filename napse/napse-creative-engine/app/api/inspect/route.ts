import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { NextResponse } from "next/server";
import { chromium } from "playwright";

import { isPublicAddress, validateInspectionUrl } from "@/src/lib/url-safety.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Address = { address: string; family: number };
type InspectionPayload = {
  url: string;
  title: string;
  description: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  text: string;
  headings: string[];
  internalLinks: string[];
  linkedPages: Array<{ url: string; title: string; description: string; headings: string[]; text: string }>;
  colors: string[];
  fonts: string[];
  images: Array<{ src: string; alt: string; width: number; height: number }>;
  favicon: string;
};

async function assertPublicDestination(input: string, pinnedAddresses: Map<string, string>): Promise<{ url: URL; address: string }> {
  const url = validateInspectionUrl(input);
  const hostname = url.hostname.toLowerCase().replace(/\.$/, "");
  url.hostname = hostname;

  let address = pinnedAddresses.get(hostname);
  if (!address) {
    let addresses: Address[];
    if (isIP(hostname)) {
      addresses = [{ address: hostname, family: isIP(hostname) }];
    } else {
      addresses = await lookup(hostname, { all: true, verbatim: true }) as Address[];
    }

    if (!addresses.length || addresses.some((item) => !isPublicAddress(item.address))) {
      throw new Error("O domínio resolve para um endereço privado ou reservado.");
    }

    // Pin Chromium to one of the public addresses that was validated here.
    address = addresses.find((item) => item.family === 4)?.address ?? addresses[0].address;
    pinnedAddresses.set(hostname, address);
  }

  return { url, address };
}

function isWebAsset(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production" && process.env.CREATIVE_ENGINE_ENABLE_SITE_INSPECTION !== "true") {
    return NextResponse.json({ error: "Inspeção de sites está desabilitada neste ambiente." }, { status: 403 });
  }

  const contentLength = Number(request.headers.get("content-length") || "0");
  if (contentLength > 4096) {
    return NextResponse.json({ error: "A solicitação excede o limite permitido." }, { status: 413 });
  }

  let input: unknown;
  try {
    const rawBody = await request.text();
    if (Buffer.byteLength(rawBody, "utf8") > 4096) {
      return NextResponse.json({ error: "A solicitação excede o limite permitido." }, { status: 413 });
    }
    input = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Envie um JSON válido." }, { status: 400 });
  }

  const rawUrl = typeof input === "object" && input !== null && "url" in input
    ? String((input as { url?: unknown }).url ?? "")
    : "";

  const pinnedAddresses = new Map<string, string>();
  let target: URL;
  let targetAddress = "";
  try {
    const validated = await assertPublicDestination(rawUrl, pinnedAddresses);
    target = validated.url;
    targetAddress = validated.address;
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "URL não permitida."
    }, { status: 400 });
  }

  let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
  try {
    const resolverAddress = targetAddress.includes(":") ? "[" + targetAddress + "]" : targetAddress;
    const resolverArgs = isIP(target.hostname)
      ? []
      : ["--host-resolver-rules=MAP " + target.hostname + " " + resolverAddress + ",EXCLUDE localhost"];
    browser = await chromium.launch({ headless: true, args: resolverArgs });
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      deviceScaleFactor: 1,
      serviceWorkers: "block",
      acceptDownloads: false,
      ignoreHTTPSErrors: false
    });
    // The capture process does not need arbitrary WebSocket connections.
    await context.routeWebSocket("**/*", (socket) => socket.close());

    const page = await context.newPage();

    let requestCount = 0;
    let blockedRequests = 0;
    await context.route("**/*", async (route) => {
      requestCount += 1;
      if (requestCount > 100) {
        blockedRequests += 1;
        await route.abort("blockedbyclient");
        return;
      }

      try {
        const requestUrl = new URL(route.request().url());
        const requestHost = requestUrl.hostname.toLowerCase().replace(/\.$/, "");
        if (requestHost !== target.hostname) {
          throw new Error("A captura inicial permite apenas recursos do mesmo host.");
        }
        await assertPublicDestination(requestUrl.toString(), pinnedAddresses);
        await route.continue();
      } catch {
        blockedRequests += 1;
        await route.abort("blockedbyclient");
      }
    });

    await page.goto(target.toString(), {
      waitUntil: "domcontentloaded",
      timeout: 18_000
    });

    await page.waitForLoadState("networkidle", { timeout: 4_000 }).catch(() => undefined);

    const extracted = await page.evaluate(() => {
      const toHex = (value: string) => {
        const match = value.match(/^rgba?\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
        if (!match) return "";
        return "#" + match.slice(1, 4).map((part) => Number(part).toString(16).padStart(2, "0")).join("");
      };

      const colors = new Set<string>();
      const selectors = ["body", "header", "nav", "a", "button", "h1", "h2", "[class*='hero']"];
      for (const selector of selectors) {
        const element = document.querySelector(selector);
        if (!element) continue;
        const style = getComputedStyle(element);
        for (const candidate of [style.color, style.backgroundColor, style.borderColor]) {
          const hex = toHex(candidate);
          if (hex && hex !== "#000000" && hex !== "#ffffff") colors.add(hex);
        }
      }

      const fontCandidates = [
        getComputedStyle(document.body).fontFamily,
        ...Array.from(document.querySelectorAll("h1,h2,h3,button")).slice(0, 8).map((element) => getComputedStyle(element).fontFamily)
      ];
      const fonts = [...new Set(fontCandidates.flatMap((item) => item.split(",").map((part) => part.trim().replace(/^['"]|['"]$/g, ""))).filter(Boolean))].slice(0, 8);

      const headings = Array.from(document.querySelectorAll("h1,h2,h3"))
        .map((element) => (element.textContent || "").trim().replace(/\s+/g, " "))
        .filter(Boolean)
        .slice(0, 18);

      const images = Array.from(document.images)
        .filter((image) => image.currentSrc && image.naturalWidth >= 100 && image.naturalHeight >= 70)
        .slice(0, 20)
        .map((image) => ({
          src: image.currentSrc,
          alt: (image.alt || "").slice(0, 180),
          width: image.naturalWidth,
          height: image.naturalHeight
        }));

      const description = document.querySelector('meta[name="description"]')?.getAttribute("content")
        || document.querySelector('meta[property="og:description"]')?.getAttribute("content")
        || document.querySelector('meta[name="twitter:description"]')?.getAttribute("content")
        || "";
      const ogTitle = document.querySelector('meta[property="og:title"]')?.getAttribute("content") || "";
      const ogDescription = document.querySelector('meta[property="og:description"]')?.getAttribute("content") || "";
      const ogImage = document.querySelector('meta[property="og:image"]')?.getAttribute("content")
        || document.querySelector('meta[name="twitter:image"]')?.getAttribute("content")
        || "";
      const favicon = document.querySelector('link[rel~="icon"]')?.getAttribute("href") || "";
      const text = (document.body?.innerText || "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, 14000);
      const internalLinks = Array.from(document.querySelectorAll("a[href]"))
        .map((anchor) => {
          try {
            const candidate = new URL((anchor as HTMLAnchorElement).href);
            if (candidate.hostname !== location.hostname || candidate.protocol !== location.protocol) return null;
            if (/login|entrar|conta|account|checkout|carrinho|cart|busca|pesquisa|filtro|admin|logout|sair/i.test(candidate.pathname)) return null;
            candidate.hash = "";
            candidate.search = "";
            return candidate.toString();
          } catch {
            return null;
          }
        })
        .filter((value): value is string => Boolean(value) && value !== location.href.split("#")[0]);
      const uniqueLinks = [...new Set(internalLinks)];
      const scoreLink = (value: string) => {
        const path = new URL(value).pathname.toLowerCase();
        return /sobre|quem-somos|empresa|about|servic|soluc|imobili|loca|compra|venda|empreendimento|contato/i.test(path) ? 10 : path.split("/").filter(Boolean).length === 1 ? 3 : 0;
      };
      const selectedLinks = uniqueLinks.sort((a, b) => scoreLink(b) - scoreLink(a)).slice(0, 3);

      return {
        title: ogTitle || document.title || location.hostname,
        description: description.slice(0, 500),
        ogTitle: ogTitle.slice(0, 300),
        ogDescription: ogDescription.slice(0, 800),
        ogImage: ogImage.slice(0, 1200),
        text,
        headings,
        internalLinks: selectedLinks,
        colors: Array.from(colors).slice(0, 12),
        fonts,
        images,
        favicon
      };
    });

    const screenshot = await page.screenshot({
      type: "jpeg",
      quality: 72,
      fullPage: false,
      animations: "disabled",
      timeout: 8_000
    });

    if (screenshot.byteLength > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "A captura ultrapassou o limite de 5 MB." }, { status: 413 });
    }

    const initialFinalUrl = page.url();
    const linkedPages: InspectionPayload["linkedPages"] = [];
    for (const linkedUrl of extracted.internalLinks) {
      try {
        await assertPublicDestination(linkedUrl, pinnedAddresses);
        await page.goto(linkedUrl, { waitUntil: "domcontentloaded", timeout: 7_000 });
        const pageContent = await page.evaluate(() => {
          const description = document.querySelector('meta[name="description"]')?.getAttribute("content") || "";
          const headings = Array.from(document.querySelectorAll("h1,h2,h3"))
            .map((element) => (element.textContent || "").trim().replace(/\s+/g, " "))
            .filter(Boolean)
            .slice(0, 12);
          const text = (document.body?.innerText || "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, 6000);
          return { url: location.href, title: document.title || location.hostname, description: description.slice(0, 500), headings, text };
        });
        linkedPages.push(pageContent);
      } catch {
        // Individual pages can be blocked or unavailable; retain the main-site analysis.
      }
    }

    const safeImages = extracted.images.filter((image) => isWebAsset(image.src));
    let safeFavicon = "";
    if (extracted.favicon) {
      try {
        const candidate = new URL(extracted.favicon, target).toString();
        if (isWebAsset(candidate)) safeFavicon = candidate;
      } catch {
        // Ignore malformed favicon declarations from untrusted pages.
      }
    }

    const payload: InspectionPayload = {
      url: target.toString(),
      ...extracted,
      images: safeImages,
      favicon: safeFavicon,
      linkedPages
    };

    return NextResponse.json({
      requestedUrl: target.toString(),
      finalUrl: initialFinalUrl,
      capturedAt: new Date().toISOString(),
      screenshotDataUrl: "data:image/jpeg;base64," + screenshot.toString("base64"),
      data: payload,
      requestCount,
      blockedRequests
    });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Não foi possível inspecionar este site."
    }, { status: 422 });
  } finally {
    await browser?.close().catch(() => undefined);
  }
}
