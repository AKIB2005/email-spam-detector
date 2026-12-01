const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
const baseline = process.env.HAMMER_BASELINE_DIST;
if (!baseline || !fs.existsSync(path.join(baseline, 'index.html'))) throw Error('Set HAMMER_BASELINE_DIST to an isolated pre-Phase-4A build');
const output = fs.mkdtempSync(path.join(os.tmpdir(), 'hammer-visual-'));
const roots = { before: baseline, after: path.resolve('dist') };
const server = http.createServer((req, res) => {
  const match = /^\/(before|after)\/(index\.html|model\.js|spam\.js|assets\/[\w.-]+\.(?:js|css))$/.exec(req.url);
  if (!match) return res.writeHead(404).end();
  const file = path.join(roots[match[1]], match[2]);
  res.setHeader('Content-Type', file.endsWith('.js') ? 'text/javascript' : file.endsWith('.css') ? 'text/css' : 'text/html');
  fs.createReadStream(file).on('error', () => res.end()).pipe(res);
});
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  const browser = await chromium.launch({ headless: true, ...(fs.existsSync(chrome) ? { executablePath: chrome } : {}) });
  const report = { scenarios: [], output };
  try {
    for (const width of [360, 390, 768, 1024, 1440]) for (const motion of ['reduce', 'no-preference']) for (const scheme of ['dark', 'light']) for (const version of ['before', 'after']) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: motion, colorScheme: scheme });
      const page = await context.newPage(); let active = false, outbound = 0;
      await context.route('**/*', route => {
        if (active && !route.request().url().startsWith(origin)) outbound++;
        return route.request().url().startsWith(origin) ? route.continue() : route.abort();
      });
      // Root-relative Vite assets are routed to the corresponding isolated build.
      await context.route(`${origin}/**`, route => {
        const u = new URL(route.request().url());
        if (/^\/(assets\/|model\.js|spam\.js)/.test(u.pathname)) return route.continue({ url: `${origin}/${version}${u.pathname}` });
        return route.continue();
      });
      await page.goto(`${origin}/${version}/index.html`);
      await page.evaluate(() => { for (const el of document.querySelectorAll('.reveal')) el.classList.add('in', 'done'); });
      await page.locator('#body').fill('Please verify your account at https://paypal.example.invalid/login for the meeting tomorrow.');
      await page.evaluate(() => { window.__layoutShift = 0; new PerformanceObserver(list => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.__layoutShift += e.value; }).observe({ type: 'layout-shift', buffered: false }); });
      active = true; await page.locator('#check').click(); await page.locator('#result').waitFor({ state: 'visible' });
      if (motion === 'no-preference') await page.waitForTimeout(1500);
      if (version === 'after') {
        assert.equal(await page.locator('.url-intelligence a').count(), 0);
        const summary = page.locator('.url-intelligence summary').first(); await summary.focus(); await page.keyboard.press('Enter');
        assert.equal(await summary.evaluate(el => el.parentElement.open), true);
      }
      assert.equal(outbound, 0); assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
      const details = await page.evaluate(() => ({ shift: window.__layoutShift, bg: getComputedStyle(document.body).backgroundColor, result: document.querySelector('#verdict').textContent, hammer: getComputedStyle(document.querySelector('.hammer')).animationName }));
      await page.locator('#scanner').screenshot({ path: path.join(output, `${version}-${width}-${motion}-${scheme}.png`), animations: 'disabled' });
      report.scenarios.push({ version, width, motion, scheme, outbound, ...details });
      await context.close();
    }
    fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify(report, null, 2));
    console.log(`Passed ${report.scenarios.length} before/after scenarios; evidence ${output}`);
  } finally { await browser.close(); server.close(); }
})().catch(error => { console.error(error); server.close(); process.exitCode = 1; });
