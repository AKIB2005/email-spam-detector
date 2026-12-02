const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve('dist');
const server = http.createServer((req, res) => {
  const name = req.url === '/' ? 'index.html' : req.url.slice(1);
  if (!/^(index\.html|model\.js|spam\.js|assets\/[\w.-]+\.(js|css))$/.test(name)) return res.writeHead(404).end();
  res.setHeader('Content-Type', name.endsWith('.js') ? 'text/javascript' : name.endsWith('.css') ? 'text/css' : 'text/html');
  fs.createReadStream(path.join(root, name)).pipe(res);
});
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  const browser = await chromium.launch({ headless: true, ...(fs.existsSync(chrome) ? { executablePath: chrome } : {}) });
  try {
    for (const width of [360, 390, 768, 1024, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      const page = await context.newPage(); let monitoring = false, requests = 0;
      await context.route('**/*', route => { if (monitoring) requests++; return route.request().url().startsWith(base) ? route.continue() : route.abort(); });
      await page.goto(base); monitoring = true;
      await page.locator('#body').fill('From: PayPal <test@evil.invalid>\nReply-To: reply@other.invalid\nAuthentication-Results: mx.invalid;\n spf=pass; dkim=fail; dmarc=none\n\nUrgent: send your password at https://example.invalid/');
      await page.locator('#check').click();
      const header = page.getByRole('region', { name: 'Header Intelligence' }), social = page.getByRole('region', { name: 'Social Engineering' });
      assert.equal(await header.evaluate(el => getComputedStyle(el).animationName), 'none');
      assert.match(await header.textContent(), /not independently verified/);
      assert.match(await header.textContent(), /Replies go to a different address/);
      assert.match(await social.textContent(), /password or verification code/);
      assert.equal(await page.locator('.url-text').count(), 1);
      await page.locator('#check').focus(); let reached = false;
      for (let i = 0; i < 40; i++) { await page.keyboard.press('Tab'); if (await header.locator('summary').first().evaluate(el => el === document.activeElement)) { reached = true; break; } }
      assert.equal(reached, true); await page.keyboard.press('Enter');
      assert.equal(await header.locator('details').first().evaluate(el => el.open), true);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
      await page.locator('#clear').click(); assert.equal(await header.count(), 0);
      await page.locator('#body').fill('Hello team, meeting tomorrow.'); await page.locator('#check').click();
      assert.match(await header.textContent(), /headers unavailable/i); assert.doesNotMatch(await social.textContent(), /password or verification code/);
      assert.equal(requests, 0); await context.close();
    }
    const normal = await browser.newContext({ viewport: { width: 390, height: 900 }, reducedMotion: 'no-preference' });
    await normal.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
    const page = await normal.newPage(); await page.goto(base);
    await page.locator('#body').fill('Urgent, please provide your password.'); await page.locator('#check').click();
    const panel = page.getByRole('region', { name: 'Social Engineering' }); await panel.waitFor();
    assert.equal(await panel.evaluate(el => getComputedStyle(el).animationName), 'rise');
    await normal.close();
    console.log('Phase 4B browser checks passed at 360, 390, 768, 1024 and 1440 pixels.');
  } finally { await browser.close(); server.close(); }
})().catch(error => { console.error(error); server.close(); process.exitCode = 1; });
