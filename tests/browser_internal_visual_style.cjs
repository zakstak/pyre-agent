/* Real-browser checks for the internal-visual-style specimen.
 * Run: PLAYWRIGHT_MODULE=/path/to/playwright CHROMIUM_PATH=/path/to/chromium node tests/browser_internal_visual_style.cjs
 * Uses existing Playwright/Chromium. No installation or global activation. It serves a temporary copy of the
 * complete skill on loopback only. Screenshots and results go to a temporary directory, or OUTPUT_DIR if set;
 * they are evidence for a review, not files to commit.
 *
 * To check a compiled Tailwind v4 build, copy the skill's assets into a temporary project whose build resolves
 * `tailwindcss`, and include the specimen plus this fixture in its source scan:
 *   <h1 class="text-4xl font-normal"></h1> <button class="bg-page p-8"></button>
 *   <span class="text-success bg-diff-added"></span> <code class="font-mono"></code> <div class="table"></div>
 * Compile assets/tailwind.css to compiled.css beside the assets so ./fonts/ URLs resolve, then run with
 * TAILWIND_CSS=/path/to/compiled.css.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const root = path.resolve(__dirname, '..');
const skill = path.join(root, 'skills/internal-visual-style');
const out = process.env.OUTPUT_DIR || fs.mkdtempSync(path.join(os.tmpdir(), 'internal-style-evidence-'));
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'internal-style-'));
// Exercise an installed copy outside the repository, with no sibling dependencies.
fs.cpSync(skill, path.join(temporary, 'internal-visual-style'), { recursive: true });
const assets = path.join(temporary, 'internal-visual-style/assets');
const compiled = process.env.TAILWIND_CSS;
if (compiled) {
  fs.copyFileSync(compiled, path.join(assets, 'compiled.css'));
  const html = path.join(assets, 'reference.html');
  fs.writeFileSync(html, fs.readFileSync(html, 'utf8').replace('./style.css', './compiled.css'));
}
const mode = compiled ? 'tailwind' : 'plain';
const report = { mode, browser: null, widths: [], checks: [], screenshots: [] };
const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.ttf': 'font/ttf' };
const server = http.createServer((request, response) => {
  const file = path.resolve(temporary, '.' + decodeURIComponent(request.url.split('?')[0]));
  if (!file.startsWith(temporary + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    response.writeHead(404).end(); return;
  }
  response.setHeader('Content-Type', mime[path.extname(file)] || 'text/plain');
  response.end(fs.readFileSync(file));
});

function auditReferences(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) auditReferences(file);
    else if (/\.(md|html|css)$/.test(file)) {
      const source = fs.readFileSync(file, 'utf8');
      const refs = [...source.matchAll(/\]\(([^)]+)\)|(?:src|href)="([^"]+)"|@import "([^"]+)"|url\("([^"]+)"\)/g)];
      for (const match of refs) {
        const ref = match[1] || match[2] || match[3] || match[4];
        if (/^(https?:|data:|#)/.test(ref) || ref === 'tailwindcss') continue;
        // The specimen's diffs quote links from other files.
        if (file.endsWith('reference.html') && match[1]) continue;
        assert.ok(fs.existsSync(path.resolve(path.dirname(file), ref.split('#')[0])), `${file}: missing ${ref}`);
      }
    }
  }
}

(async () => {
  let browser;
  try {
    auditReferences(path.join(temporary, 'internal-visual-style'));
    report.checks.push('every local reference resolves');
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const origin = `http://127.0.0.1:${server.address().port}`;
    const url = `${origin}/internal-visual-style/assets/reference.html`;
    browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
    report.browser = browser.version();
    fs.mkdirSync(out, { recursive: true });

    // A light system setting must not change the page.
    const context = await browser.newContext({ colorScheme: 'light' });
    const page = await context.newPage();
    const errors = [], failed = [], external = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    page.on('request', request => { if (!request.url().startsWith(origin) && !request.url().startsWith('data:')) external.push(request.url()); });
    page.on('response', response => { if (response.status() >= 400 && !response.url().endsWith('/favicon.ico')) failed.push(response.url()); });
    const settle = () => page.evaluate(() => document.fonts.ready.then(() => new Promise(requestAnimationFrame)));

    for (const width of [2560, 1280, 1200, 1161, 1160, 412, 360]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto(url); await settle();
      // Open everything so closed parts are measured too.
      await page.locator('details').evaluateAll(all => all.forEach(e => { e.open = true; }));
      const state = await page.evaluate(() => {
        const edge = document.documentElement.clientWidth;
        const scrolls = element => element.closest('.code, .diff-rows, .table-region');
        return {
          overflow: document.documentElement.scrollWidth - edge,
          outside: [...document.querySelectorAll('body *')].filter(e => !scrolls(e) && !e.closest('.skip-link, .sr-only')
            && e.getBoundingClientRect().right > edge + 1).map(e => e.outerHTML.slice(0, 80)),
          background: getComputedStyle(document.documentElement).backgroundColor,
          column: document.querySelector('main').getBoundingClientRect().width,
          size: getComputedStyle(document.querySelector('main p')).fontSize,
          // Code starts on the same left edge as the prose above it.
          offset: document.querySelector('.code code').getBoundingClientRect().left - document.querySelector('#code p').getBoundingClientRect().left,
          wrapped: [...document.querySelectorAll('.diff.prose .diff-rows')].every(e => e.scrollWidth <= e.clientWidth),
        };
      });
      assert.ok(state.overflow <= 0, `${width}: page scrolls sideways by ${state.overflow}`);
      assert.deepEqual(state.outside, [], `${width}: outside the window`);
      assert.equal(state.background, 'rgb(8, 8, 12)');
      assert.equal(state.size, '17px');
      assert.ok(Math.abs(state.offset) < 1, `${width}: code is ${state.offset}px off the text`);
      assert.ok(state.wrapped, `${width}: a prose diff scrolls`);
      if (width >= 1280) assert.equal(state.column, 700);
      report.widths.push({ width, ...state });
      if ([2560, 1280, 412].includes(width)) {
        const shot = path.join(out, `${mode}-${width}.png`);
        await page.screenshot({ path: shot, fullPage: true }); report.screenshots.push(shot);
      }
    }
    report.checks.push('no sideways page scroll, dark under a light system, code aligned with text, prose diffs wrap');

    // At full width, an 80-column line of a prose diff stays on one row.
    await page.setViewportSize({ width: 1280, height: 1000 }); await page.goto(url); await settle();
    const rows = await page.locator('.diff.prose .line code').evaluateAll(all => all.map(e => {
      const range = document.createRange(); range.selectNodeContents(e);
      return { length: e.textContent.length, rows: new Set([...range.getClientRects()].map(r => Math.round(r.top))).size };
    }));
    assert.ok(rows.some(row => row.length >= 75));
    assert.deepEqual(rows.filter(row => row.length <= 80 && row.rows > 1), []);
    report.checks.push('80-column prose lines stay on one row');

    const client = await context.newCDPSession(page);
    await client.send('DOM.enable'); await client.send('CSS.enable');
    const { root: dom } = await client.send('DOM.getDocument', { depth: -1 });
    for (const [selector, family] of [['main p', 'Atkinson Hyperlegible Next'], ['.code code', 'Atkinson Hyperlegible Mono']]) {
      const { nodeId } = await client.send('DOM.querySelector', { nodeId: dom.nodeId, selector });
      const { fonts } = await client.send('CSS.getPlatformFontsForNode', { nodeId });
      assert.ok(fonts.length && fonts.every(font => font.isCustomFont && font.familyName.startsWith(family)), JSON.stringify(fonts));
    }
    report.checks.push('both bundled fonts are the ones drawn');

    await page.keyboard.press('Tab'); assert.ok(await page.locator('.skip-link').evaluate(e => e === document.activeElement));
    await page.keyboard.press('Enter'); assert.equal(await page.evaluate(() => document.activeElement.id), 'content');
    await page.locator('.toc a[href="#tables"]').focus();
    assert.equal(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle), 'solid');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('.toc [aria-current]').hash === '#tables');
    await page.locator('.code').focus(); await page.keyboard.press('ArrowRight');
    await page.waitForFunction(() => document.querySelector('.code').scrollLeft > 0);
    const details = page.locator('main details');
    await details.locator('summary').focus(); await page.keyboard.press('Enter');
    assert.ok(await details.evaluate(e => e.open));
    await page.locator('#sample-form .primary').click();
    assert.notEqual(await page.locator('#said').textContent(), '');
    report.checks.push('keyboard: skip link, section list, visible focus, code scrolling, details; form answers');

    await page.setViewportSize({ width: 412, height: 915 });
    await page.waitForFunction(() => !document.querySelector('.toc details').open);
    await page.locator('.toc summary').click();
    assert.ok(await page.locator('.toc a').first().isVisible());
    report.checks.push('the section list folds on a narrow window and opens again');
    assert.deepEqual(errors, []); assert.deepEqual(failed, []); assert.deepEqual(external, []);

    const noScript = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 1000 } });
    const still = await noScript.newPage(); await still.goto(url);
    assert.ok(await still.locator('.toc a').first().isVisible());
    await noScript.close();
    const local = await browser.newPage(); await local.goto('file://' + path.join(assets, 'reference.html'));
    assert.ok(await local.evaluate(() => document.fonts.ready.then(fonts => [...fonts].filter(f => f.status === 'loaded').length === 2)));
    report.checks.push('works without scripts and from a file URL');

    if (compiled) {
      await page.evaluate(() => {
        const sample = document.createElement('section'); sample.id = 'utility-sample';
        sample.innerHTML = '<h1 class="text-4xl font-normal">Heading</h1><button class="bg-page p-8">Button</button><span class="text-success bg-diff-added">Passed</span><code class="font-mono">code</code><div class="table">Table</div>';
        document.body.append(sample);
      });
      const actual = await page.locator('#utility-sample').evaluate(e => {
        const style = selector => getComputedStyle(e.querySelector(selector));
        return { size: style('h1').fontSize, weight: style('h1').fontWeight, padding: style('button').paddingTop, button: style('button').backgroundColor,
          status: style('span').color, mono: style('code').fontFamily, table: style('div.table').display, collapse: style('div.table').borderCollapse };
      });
      assert.ok(actual.mono.startsWith('"Atkinson Hyperlegible Mono"')); delete actual.mono;
      assert.deepEqual(actual, { size: '36px', weight: '400', padding: '32px', button: 'rgb(8, 8, 12)',
        status: 'rgb(133, 188, 255)', table: 'table', collapse: 'separate' });
      report.checks.push('compiled utilities override the components');
    }
    report.result = 'PASS';
  } catch (error) { report.result = 'FAIL'; report.error = error.stack; process.exitCode = 1; }
  finally {
    if (browser) await browser.close();
    if (server.listening) await new Promise(resolve => server.close(resolve));
    fs.rmSync(temporary, { recursive: true, force: true });
    fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, `${mode}-results.json`), JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify({ result: report.result, evidence: out, browser: report.browser, widths: report.widths.length, checks: report.checks, error: report.error }, null, 2));
  }
})();
