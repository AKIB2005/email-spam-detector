const { chromium } = require('playwright');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const output = process.env.HAMMER_PHASE4C_OUTPUT ? path.resolve(process.env.HAMMER_PHASE4C_OUTPUT) : fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'hammer-phase4c-'));
if (process.env.HAMMER_PHASE4C_OUTPUT && fs.existsSync(output)) throw new Error('Choose a new output directory; prior evidence is preserved.');
fs.mkdirSync(output, { recursive: true });
let checks = 0; const check = (value, message) => { assert.ok(value, message); checks++; };
const server = http.createServer((req, res) => {
  const name = req.url === '/' ? 'index.html' : req.url.slice(1);
  if (!/^(index\.html|model\.js|spam\.js|assets\/[\w.-]+\.(js|css))$/.test(name)) return res.writeHead(404).end();
  res.setHeader('Content-Type', name.endsWith('.js') ? 'text/javascript' : name.endsWith('.css') ? 'text/css' : 'text/html');
  fs.createReadStream(path.resolve('dist', name)).pipe(res);
});
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`, chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  const browser = await chromium.launch({ headless: true, ...(fs.existsSync(chrome) ? { executablePath: chrome } : {}) });
  const results = [];
  try {
    for (const width of [1440, 1024, 768, 390, 360]) for (const motion of ['no-preference', 'reduce']) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: motion });
      let monitoring = false; const unexpected = [], errors = [];
      await context.route('**/*', route => {
        const req = route.request(), local = req.url().startsWith(base + '/');
        if (monitoring && (!local || req.method() !== 'GET' || !/\/assets\/[\w.-]+\.js$/.test(req.url()))) unexpected.push(req.url());
        return local ? route.continue() : route.abort();
      });
      const page = await context.newPage(); page.on('pageerror', e => errors.push(e.message));
      await page.goto(base); await page.locator('#body').waitFor(); monitoring = true;
      await page.locator('#clear').focus(); await page.keyboard.press('Tab');
      check(await page.locator('.local-evidence summary').evaluate(el => el === document.activeElement), 'Tab reaches evidence controls');
      await page.keyboard.press('Enter');
      check(await page.locator('.local-evidence').evaluate(el => el.open), 'keyboard evidence expansion');
      await page.locator('#attachments').setInputFiles({ name: 'invoice.pdf.exe', mimeType: 'application/pdf', buffer: Buffer.from('synthetic, never executed') });
      await page.locator('#qr-image').setInputFiles('tests/qr-synthetic.png');
      await page.waitForFunction(() => document.querySelector('.local-evidence [role=status]').textContent.includes('QR decoded locally'));
      check(await page.locator('#check').isEnabled(), 'decode releases scanner');
      await page.locator('#body').fill('From: Test <a@example.invalid>\nReply-To: b@other.invalid\n\nUrgent verify your password. <a href="https://evil.invalid/?a=1&amp;b=2">https://good.invalid</a><img src="https://pixel.invalid/x" onerror="globalThis.pwned=1"><script>globalThis.pwned=1</script><form action="https://submit.invalid"><input type=password></form><p hidden>concealed</p>');
      await page.locator('#check').click();
      if (motion === 'no-preference') {
        check(await page.locator('#scanbox').evaluate(el => el.classList.contains('scanning')), 'normal scanning state');
        await page.locator('#scanner').screenshot({ path: path.join(output, `${width}-${motion}-scanning.png`) });
        await page.locator('#check').click({ force: true });
      }
      const html = page.getByRole('region', { name: 'HTML Intelligence', exact: true }); await html.waitFor();
      check((await html.textContent()).includes('different hosts'), 'HTML mismatch');
      check((await html.textContent()).includes('remote image'), 'tracking disclosure');
      const attachments = page.getByRole('region', { name: 'Attachment Metadata', exact: true });
      check((await attachments.textContent()).includes('executable'), 'attachment metadata finding');
      const qr = page.getByRole('region', { name: 'QR Intelligence', exact: true });
      check((await qr.textContent()).includes('qr.example.invalid'), 'QR destination uses URL engine');
      check((await page.getByRole('region', { name: 'Header Intelligence', exact: true }).textContent()).includes('different address'), 'headers preserved');
      check((await page.getByRole('region', { name: 'Social Engineering', exact: true }).textContent()).includes('password'), 'social preserved');
      check(await page.evaluate(() => !globalThis.pwned && document.querySelectorAll('.phase4c-results script,.phase4c-results iframe,.phase4c-results img,.phase4c-results a').length === 0), 'untrusted evidence remains inert text');
      check(await html.evaluate(el => getComputedStyle(el).animationName) === (motion === 'reduce' ? 'none' : 'rise'), 'motion preference');
      await qr.locator('summary').first().focus(); await page.keyboard.press('Enter');
      check(await qr.locator('details').first().evaluate(el => el.open), 'keyboard QR evidence');
      check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no horizontal overflow');
      await page.locator('#scanner').screenshot({ path: path.join(output, `${width}-${motion}-result.png`) });
      await page.locator('#clear').click();
      check(await html.count() === 0 && await page.locator('#attachments').evaluate(el => el.files.length) === 0, 'clear resets panels and files');
      await page.locator('#qr-image').setInputFiles({ name: 'bad.png', mimeType: 'image/png', buffer: Buffer.from('<svg onload="alert(1)"></svg>') });
      await page.waitForFunction(() => document.querySelector('.local-evidence [role=status]').textContent.includes('valid PNG'));
      check(await page.locator('#check').isEnabled(), 'invalid QR releases scanner');
      await page.locator('#body').fill('xyzzyqv'); await page.locator('#check').click();
      check((await page.locator('#ptext').textContent()).includes('Inconclusive'), 'inconclusive classifier preserved');
      check((await html.textContent()).includes('No listed HTML'), 'stale HTML cleared');
      await page.locator('#clear').click(); await page.locator('#ex-ham').click();
      await page.waitForFunction(() => document.querySelector('#result')?.style.display !== 'none' && document.querySelector('#verdict')?.textContent);
      check((await page.locator('#verdict').textContent()) === 'Looks legitimate', 'normal email verdict preserved');
      check(unexpected.length === 0, `network isolation: ${unexpected}`); check(errors.length === 0, `page errors: ${errors}`);
      results.push({ width, motion, unexpected, errors }); await context.close();
    }
    fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify({ browser: browser.version(), checks, results }, null, 2));
    console.log(`Phase 4C: ${checks} checks passed; 10 fresh contexts, five widths, both motion modes.`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); server.close(); process.exitCode = 1; });
