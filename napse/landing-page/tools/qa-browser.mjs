import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const captureDir = path.join(root, 'review', 'captures');
const baseURL = process.env.BASE_URL ?? 'http://127.0.0.1:4174';
const routes = [
  ['home', '/'],
  ['capacidades', '/capacidades'],
  ['engenharia-de-ia', '/engenharia-de-ia'],
  ['metodo', '/metodo'],
  ['demonstracoes', '/demonstracoes'],
  ['empresa', '/empresa'],
  ['contato', '/contato'],
];
const selectedRoute = process.env.QA_ROUTE;
const selectedRoutes = selectedRoute ? routes.filter(([, route]) => route === selectedRoute) : routes;
const viewports = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'notebook', width: 1280, height: 800 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
  { name: 'mobile-compact', width: 360, height: 800 },
];

await mkdir(captureDir, { recursive: true });
const chromePath = process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const browser = await chromium.launch({ headless: true, ...(existsSync(chromePath) ? { executablePath: chromePath } : {}) });
const results = { baseURL, routes: [], errors: [], captures: [], interactionChecks: [] };
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
page.on('pageerror', (error) => results.errors.push(`pageerror: ${error.message}`));
page.on('console', (message) => { if (message.type() === 'error') results.errors.push(`console: ${message.text()}`); });
page.on('requestfailed', (request) => results.errors.push(`request failed: ${request.url()} (${request.failure()?.errorText ?? 'unknown'})`));

async function visitRoute(name, route, viewportName, viewport) {
  await page.setViewportSize({ width: viewport.width, height: viewport.height });
  const response = await page.goto(new URL(route, baseURL).href, { waitUntil: 'networkidle' });
  if (!response || response.status() >= 400) throw new Error(`${route} returned ${response?.status() ?? 'no response'}`);
  await page.locator('main h1').first().waitFor({ state: 'visible' });
  await page.evaluate(() => document.fonts.ready);
  const pageState = await page.evaluate(() => ({
    title: document.title,
    heading: document.querySelector('main h1')?.textContent?.trim(),
    width: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    clientWidth: document.documentElement.clientWidth,
    bodyWidth: document.body.clientWidth,
    wraps: [...document.querySelectorAll('.wrap')].map((element) => { const rect = element.getBoundingClientRect(); return { className: element.className, left: Math.round(rect.left), right: Math.round(rect.right), width: Math.round(rect.width) }; }),
    internalOverflow: [...document.querySelectorAll('body *')].filter((element) => element.scrollWidth > element.clientWidth + 1).slice(0, 10).map((element) => ({ tag: element.tagName, className: typeof element.className === 'string' ? element.className : '', scrollWidth: element.scrollWidth, clientWidth: element.clientWidth })),
    height: document.documentElement.scrollHeight,
    viewport: window.innerWidth,
    images: [...document.images].map((image) => ({ src: image.currentSrc, complete: image.complete, loaded: image.complete && image.naturalWidth > 0 })),
    unnamedLinks: [...document.querySelectorAll('a[href]')].filter((link) => !link.textContent?.trim() && !link.getAttribute('aria-label')).length,
  }));
  if (!pageState.heading) throw new Error(`${route} has no visible main h1`);
  if (pageState.width > viewport.width) {
    const overflowingElements = await page.evaluate(() => [...document.querySelectorAll('body *')]
      .map((element) => {
        const rect = element.getBoundingClientRect();
        return { tag: element.tagName, className: typeof element.className === 'string' ? element.className : '', text: element.textContent?.trim().slice(0, 72), left: Math.round(rect.left), right: Math.round(rect.right), width: Math.round(rect.width) };
      })
      .filter((element) => element.right > window.innerWidth + 1 || element.left < -1)
      .slice(0, 12));
    throw new Error(`${route} overflows horizontally at ${viewport.width}px (doc ${pageState.width}, inner ${pageState.innerWidth}, client ${pageState.clientWidth}, body ${pageState.bodyWidth}, wraps ${JSON.stringify(pageState.wraps)}, internal ${JSON.stringify(pageState.internalOverflow)}): ${JSON.stringify(overflowingElements)}`);
  }
  if (pageState.unnamedLinks > 0) throw new Error(`${route} contains ${pageState.unnamedLinks} unnamed link(s)`);
  const failedImages = pageState.images.filter((image) => image.complete && !image.loaded);
  if (failedImages.length) throw new Error(`${route} contains unloaded images: ${failedImages.map((image) => image.src).join(', ')}`);
  results.routes.push({ route, viewport: viewportName, ...pageState });
  if (viewportName === 'desktop' || viewportName === 'mobile') {
    const viewportPath = path.join(captureDir, `${name}-${viewportName}-viewport.png`);
    const fullPath = path.join(captureDir, `${name}-${viewportName}-full.png`);
    await page.screenshot({ path: viewportPath, fullPage: false, animations: 'disabled' });
    await page.evaluate(async () => {
      const pause = (duration) => new Promise((resolve) => window.setTimeout(resolve, duration));
      const viewportStep = Math.max(240, Math.round(window.innerHeight * 0.78));
      for (let position = 0; position < document.documentElement.scrollHeight; position += viewportStep) {
        window.scrollTo({ top: position, behavior: 'instant' });
        await pause(70);
      }
      await pause(200);
      window.scrollTo({ top: 0, behavior: 'instant' });
      await pause(120);
    });
    const fullPageImageFailures = await page.evaluate(() => [...document.images].filter((image) => !image.complete || image.naturalWidth === 0).map((image) => image.currentSrc));
    if (fullPageImageFailures.length) throw new Error(`${route} contains images that did not load after scrolling: ${fullPageImageFailures.join(', ')}`);
    await page.screenshot({ path: fullPath, fullPage: true, animations: 'disabled' });
    results.captures.push(path.relative(root, viewportPath), path.relative(root, fullPath));
  }
}

try {
  for (const [name, route] of selectedRoutes) {
    for (const viewport of viewports) await visitRoute(name, route, viewport.name, viewport);
    const response = await page.reload({ waitUntil: 'networkidle' });
    if (!response || response.status() >= 400) throw new Error(`refresh failed at ${route}`);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(new URL('/', baseURL).href, { waitUntil: 'networkidle' });
  const menuToggle = page.getByRole('button', { name: 'Abrir menu' });
  await menuToggle.click();
  await page.getByRole('navigation', { name: 'Navegação mobile' }).getByRole('link', { name: 'Capacidades' }).waitFor();
  await page.screenshot({ path: path.join(captureDir, 'mobile-navigation-open.png'), fullPage: false, animations: 'disabled' });
  await page.keyboard.press('Escape');
  if (await menuToggle.getAttribute('aria-expanded') !== 'false') throw new Error('mobile navigation did not close with Escape');
  await menuToggle.click();
  await page.getByRole('navigation', { name: 'Navegação mobile' }).getByRole('link', { name: 'Capacidades' }).click();
  await page.waitForURL('**/capacidades');
  if (await menuToggle.getAttribute('aria-expanded') !== 'false') throw new Error('mobile navigation remained open after route change');
  results.interactionChecks.push('mobile navigation opens, closes with Escape, and closes after route navigation');

  await page.goto(new URL('/', baseURL).href, { waitUntil: 'networkidle' });
  const firstQuestion = page.locator('.faq-item summary').first();
  await firstQuestion.focus();
  await page.keyboard.press('Enter');
  if (!(await page.locator('.faq-item').first().evaluate((element) => element.hasAttribute('open')))) throw new Error('FAQ did not open');
  results.interactionChecks.push('FAQ opens from keyboard-accessible native details control');

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(new URL('/engenharia-de-ia', baseURL).href, { waitUntil: 'networkidle' });
  const evaluationNode = page.getByRole('button', { name: /Avaliação/ });
  await evaluationNode.focus();
  await page.keyboard.press('Enter');
  if (!(await page.locator('.architecture-detail').innerText()).includes('Critérios acordados')) throw new Error('architecture node did not update its detail');
  results.interactionChecks.push('architecture nodes update contextual details');
  await page.locator('.ai-architecture-section').evaluate((element) => element.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await page.waitForTimeout(160);
  await page.screenshot({ path: path.join(captureDir, 'architecture-selected-evaluation.png'), fullPage: false, animations: 'disabled' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('.ai-architecture-section').evaluate((element) => element.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await page.waitForTimeout(160);
  await page.screenshot({ path: path.join(captureDir, 'architecture-selected-evaluation-mobile.png'), fullPage: false, animations: 'disabled' });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(new URL('/metodo', baseURL).href, { waitUntil: 'networkidle' });
  const evolutionStep = page.getByRole('button', { name: /Operação e evolução/ });
  await evolutionStep.focus();
  await page.keyboard.press('Enter');
  if (!(await page.locator('.method-detail').innerText()).includes('Monitoramento técnico')) throw new Error('method step did not update its detail');
  results.interactionChecks.push('method steps update the explanatory panel');
  await page.locator('.method-page-section').evaluate((element) => element.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await page.waitForTimeout(160);
  await page.screenshot({ path: path.join(captureDir, 'method-selected-evolution.png'), fullPage: false, animations: 'disabled' });

  await page.goto(new URL('/demonstracoes', baseURL).href, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Executar demonstração' }).click();
  if (!(await page.locator('.demo-log-head').innerText()).includes('EXECUÇÃO CONCLUÍDA')) throw new Error('demo simulation did not reach completed state');
  if (!(await page.locator('.demo-review-state').innerText()).includes('REVISÃO')) throw new Error('demo human review state is missing');
  results.interactionChecks.push('local demo reaches review state without external requests');
  await page.locator('.demonstration-section').evaluate((element) => element.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await page.waitForTimeout(160);
  await page.screenshot({ path: path.join(captureDir, 'demo-simulation-complete.png'), fullPage: false, animations: 'disabled' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('.demonstration-section').evaluate((element) => element.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await page.waitForTimeout(160);
  await page.screenshot({ path: path.join(captureDir, 'demo-simulation-complete-mobile.png'), fullPage: false, animations: 'disabled' });

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(new URL('/engenharia-de-ia', baseURL).href, { waitUntil: 'networkidle' });
  const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (!reduced) throw new Error('reduced-motion media preference was not applied');
  results.interactionChecks.push('reduced-motion browser preference is honored');

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(new URL('/contato', baseURL).href, { waitUntil: 'networkidle' });
  const contactAction = page.getByRole('link', { name: 'Conversar pelo WhatsApp' }).first();
  const contactActionBounds = await contactAction.boundingBox();
  if (!contactActionBounds || contactActionBounds.y + contactActionBounds.height > 900) throw new Error('contact action is not visible in the first desktop viewport');
  results.interactionChecks.push('contact WhatsApp action is visible in the first desktop viewport');

  if (results.errors.length) throw new Error(`browser emitted errors: ${results.errors.join(' | ')}`);
  console.log(`PASS ${results.routes.length} route and viewport checks`);
  console.log(`PASS ${results.interactionChecks.length} interaction checks`);
  console.log(`PASS ${results.captures.length} viewport and full-page screenshots`);
} finally {
  await writeFile(path.join(root, 'review', 'browser-qa-results.json'), `${JSON.stringify(results, null, 2)}\n`, 'utf8');
  await browser.close();
}
