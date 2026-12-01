const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
const output = fs.mkdtempSync(path.join(os.tmpdir(), 'hammer-phase4a-'));
const root = path.resolve('dist');
const server = http.createServer((req, res) => {
  const name = req.url === '/' ? 'index.html' : req.url.slice(1);
  if (!/^(index\.html|model\.js|spam\.js|assets\/[\w.-]+\.(js|css))$/.test(name)) { res.writeHead(404).end(); return; }
  const file = path.join(root, name);
  res.setHeader('Content-Type', name.endsWith('.js') ? 'text/javascript' : name.endsWith('.css') ? 'text/css' : 'text/html');
  fs.createReadStream(file).pipe(res);
});
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  const browser = await chromium.launch({ headless: true, ...(fs.existsSync(chrome) ? { executablePath: chrome } : {}) });
  try {
    for (const width of [360, 390, 768, 1024, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      const page = await context.newPage(); let requests = 0, monitoring = false;
      await context.route('**/*', route => { if (monitoring) requests++; return route.request().url().startsWith(base) ? route.continue() : route.abort(); });
      await page.goto(base); await page.locator('#scanner').scrollIntoViewIfNeeded();
      await page.locator('#scanner').screenshot({ path: path.join(output, `before-${width}.png`) });
      monitoring = true;
      await page.locator('#body').fill('Please check http://paypal.example.invalid:8080/login and https://example.invalid/');
      await page.locator('#check').click();
      await page.getByRole('region', { name: 'URL Intelligence' }).waitFor();
      assert.equal(await page.locator('.url-text').count(), 2);
      assert.equal(await page.locator('.url-intelligence a').count(), 0);
      await page.locator('#check').focus();
      let focused = false;
      for (let i = 0; i < 20; i++) {
        await page.keyboard.press('Tab');
        if (await page.locator('.url-intelligence summary').first().evaluate(el => el === document.activeElement)) { focused = true; break; }
      }
      assert.equal(focused, true, 'findings reachable using Tab');
      await page.keyboard.press('Enter');
      assert.equal(await page.locator('.url-intelligence details').first().evaluate(el => el.open), true);
      assert.match(await page.locator('.url-intelligence').textContent(), /misleading/);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
      await page.locator('#scanner').screenshot({ path: path.join(output, `after-${width}.png`) });
      await page.locator('#clear').click();
      assert.equal(await page.locator('.url-intelligence').count(), 0);
      await page.locator('#body').fill('Please review https://second.invalid/ for our meeting tomorrow');
      await page.locator('#check').click();
      assert.match(await page.locator('.url-intelligence').textContent(), /second\.invalid/);
      assert.doesNotMatch(await page.locator('.url-intelligence').textContent(), /paypal/);
      assert.equal(requests, 0, `requests during scan at width ${width}`);
      await context.close();
    }
    const motionContext = await browser.newContext({ viewport: { width: 390, height: 900 }, reducedMotion: 'no-preference' });
    await motionContext.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
    const motionPage = await motionContext.newPage();
    await motionPage.goto(base);
    for (const key of ['Enter', 'Space']) {
      await motionPage.locator('#forge').focus();
      await motionPage.keyboard.press(key);
      await motionPage.waitForTimeout(100);
      assert.equal(await motionPage.locator('.hammer').evaluate(el => el.getAnimations().some(a => a.animationName === 'swing' && a.playState === 'running')), true);
    }
    const frames = await motionPage.evaluate(() => new Promise(resolve => {
      const times = []; const start = performance.now();
      function frame(now) { times.push(now); if (now - start < 800) requestAnimationFrame(frame); else resolve(times.slice(1).map((v, i) => v - times[i])); }
      requestAnimationFrame(frame);
    }));
    assert.ok(frames.length > 5, 'animation frames advanced');
    console.log(`Normal-motion sample: ${frames.length} frame intervals, max ${Math.max(...frames).toFixed(1)} ms (headless, observational)`);
    await motionContext.close();
    console.log(`Phase 4A browser checks passed at five widths; screenshots: ${output}`);
  } finally { await browser.close(); server.close(); }
})().catch(error => { console.error(error); server.close(); process.exitCode = 1; });
