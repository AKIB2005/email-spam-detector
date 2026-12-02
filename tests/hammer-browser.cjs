// Real production SVG geometry, sampled with the browser's own transform matrices.
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const assert = require('node:assert/strict');
const output = path.resolve(process.env.HAMMER_MOTION_OUTPUT || 'docs/hammer-enhancement');
if (process.env.HAMMER_MOTION_OUTPUT && fs.existsSync(output)) throw new Error('Choose a fresh hammer evidence directory.');
fs.mkdirSync(output, { recursive: true });
const server = http.createServer((req, res) => {
  const match = /^\/(before|after)\/(index\.html|model\.js|spam\.js|assets\/[\w.-]+\.(js|css))$/.exec(req.url);
  if (!match) return res.writeHead(404).end();
  const file = path.resolve(match[1] === 'before' ? 'docs/hammer-enhancement/before-build' : 'dist', match[2]);
  res.setHeader('Content-Type', file.endsWith('.js') ? 'text/javascript' : file.endsWith('.css') ? 'text/css' : 'text/html');
  fs.createReadStream(file).pipe(res);
});
let checks = 0;
const check = (value, message) => { assert.ok(value, message); checks++; };
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: process.env.HAMMER_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const report = { browser: browser.version(), scenarios: [], errors: [] };
  try {
    for (const width of [360, 390, 768, 1024, 1440]) {
      for (const version of ['before', 'after']) {
        const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'no-preference' });
        let monitoring = false, requests = 0;
        // Root absolute assets are routed to the correct preserved production build.
        await context.route('**/*', route => {
          const url = new URL(route.request().url());
          if (monitoring) requests++;
          if (url.origin !== base) return route.abort();
          if (!url.pathname.startsWith(`/${version}/`)) return route.continue({ url: base + '/' + version + url.pathname });
          return route.continue();
        });
        const page = await context.newPage();
        page.on('pageerror', error => report.errors.push(error.message));
        await page.goto(`${base}/${version}/index.html`);
        await page.evaluate(() => document.fonts.ready);
        monitoring = true;
        const frames = [];
        for (const [stage, time] of [['anticipation', 528], ['downswing', 864], ['impact', 960], ['rebound', 1128], ['recovery', 2400]]) {
          await page.evaluate(time => {
            for (const a of document.querySelector('#forge').getAnimations({ subtree: true })) { a.pause(); a.currentTime = time; }
          }, time);
          const geometry = await page.evaluate(() => {
            const svg = document.querySelector('.hammer'), plate = document.querySelector('.plate').getBoundingClientRect();
            const point = (x, y) => { const p = svg.createSVGPoint(); p.x = x; p.y = y; const q = p.matrixTransform(svg.getScreenCTM()); return { x: q.x, y: q.y }; };
            const head = svg.querySelector(".hammer-head") || svg.querySelectorAll("rect")[1];
            const outline = parseFloat(getComputedStyle(head).strokeWidth) / 2;
            const face = point(head.x.baseVal.value + head.width.baseVal.value / 2, head.y.baseVal.value + head.height.baseVal.value + outline);
            return { face, plate: { top: plate.top, center: (plate.left + plate.right) / 2 }, angle: getComputedStyle(svg).getPropertyValue('--strike-angle') };
          });
          if (version === 'after' && stage === 'impact') {
            check(Math.abs(geometry.face.y - geometry.plate.top) < .1, `${width}: exact face contact`);
            check(Math.abs(geometry.face.x - geometry.plate.center) < .1, `${width}: centered contact`);
            const origins = await page.locator('.ring, .spark').evaluateAll(nodes => nodes.map(el => ({ x: parseFloat(getComputedStyle(el).left), y: parseFloat(getComputedStyle(el).top) })));
            check(origins.every(p => p.x === 170 && p.y === 126), `${width}: shared effect contact origin`);
          }
          const rect = await page.locator('#forge').boundingBox();
          const file = `${version}-${width}-${stage}.png`;
          await page.screenshot({ path: path.join(output, file), clip: { x: rect.x, y: rect.y - 55, width: rect.width, height: rect.height + 65 } });
          frames.push({ stage, time, file, ...geometry });
        }
        if (version === 'after') {
          const samples = await page.evaluate(() => {
            const forge = document.querySelector('#forge'), svg = document.querySelector('.hammer');
            const animations = forge.getAnimations({ subtree: true });
            const metal = svg.querySelector('.hammer-head');
            const box = metal.getBBox(), stroke = parseFloat(getComputedStyle(metal).strokeWidth) / 2;
            const x1 = box.x - stroke, x2 = box.x + box.width + stroke;
            const y1 = box.y - stroke, y2 = box.y + box.height + stroke;
            const wood = svg.querySelector('rect'), grip = wood.getBBox();
            const rows = [];
            for (let t = 0; t <= 2400; t += 4) {
              for (const a of animations) { a.pause(); a.currentTime = t; }
              const matrix = svg.getScreenCTM(), plate = document.querySelector('.plate').getBoundingClientRect();
              const at = (x, y) => { const p = svg.createSVGPoint(); p.x = x; p.y = y; return p.matrixTransform(matrix); };
              // Conservative head/handle envelopes include the metal outline stroke.
              const head = [[x1,y1],[x2,y1],[x1,y2],[x2,y2]].map(([x,y]) => at(x,y));
              const handle = [[grip.x,grip.y],[grip.x+grip.width,grip.y],[grip.x,grip.y+grip.height],[grip.x+grip.width,grip.y+grip.height]].map(([x,y]) => at(x,y));
              rows.push({ time: t, gap: plate.top - Math.max(...head.map(p => p.y)), headLeads: Math.max(...head.map(p => p.y)) - Math.max(...handle.map(p => p.y)), minX: Math.min(...head.map(p => p.x)), maxX: Math.max(...head.map(p => p.x)), angle: parseFloat(getComputedStyle(svg).getPropertyValue('--strike-angle')) });
            }
            return rows;
          });
          check(samples.every((s,i) => !i || Math.abs(s.angle - samples[i-1].angle) < 4), `${width}: continuous motion without angular jumps`);
          check(samples.every(s => s.gap >= -.1), `${width}: no penetration across 601 samples`);
          check(samples.every(s => s.headLeads > 0), `${width}: head always leads handle`);
          check(samples.every(s => s.minX >= 0 && s.maxX <= width), `${width}: hammer remains within viewport`);
          const angle = t => samples.find(s => s.time === t).angle;
          const speeds = [600, 700, 800, 900].map(t => (angle(t) - angle(t + 4)) / 4);
          check(speeds.every((v,i) => v > 0 && (!i || v > speeds[i-1])), `${width}: accelerating downswing`);
          await page.locator('#forge').focus();
          for (const key of ['Enter', 'Space']) {
            await page.evaluate(() => { for (const a of document.querySelector('#forge').getAnimations({subtree:true})) a.finish(); });
            await page.keyboard.press(key);
            check(await page.locator('.hammer').evaluate(el => el.getAnimations().some(a => a.animationName === 'swing' && a.playState === 'running')), `${width}: keyboard replay ${key}`);
          }
          await page.locator('.hammer').evaluate(el => { window.__replayAnimation = el.getAnimations().find(a => a.animationName === 'swing'); });
          await page.locator('#forge').click();
          check(await page.locator('.hammer').evaluate(el => el.getAnimations().find(a => a.animationName === 'swing') === window.__replayAnimation), `${width}: rapid replay does not snap`);
          const intervals = await page.evaluate(() => new Promise(resolve => { const times=[]; const start=performance.now(); function frame(now){times.push(now); if(now-start<1000)requestAnimationFrame(frame); else resolve(times.slice(1).map((v,i)=>v-times[i]));} requestAnimationFrame(frame); }));
          report.scenarios.push({ width, version, frames, minGap: Math.min(...samples.map(s=>s.gap)), maxFrameInterval: Math.max(...intervals), samples, downswingSpeeds: speeds });
          check(intervals.length > 10, `${width}: animation frame delivery`);
          check(requests === 0, `${width}: replay makes no network requests`);
        } else report.scenarios.push({ width, version, frames });
        await context.close();
      }
      const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      await context.route('**/*', r => { const u=new URL(r.request().url()); return u.origin !== base ? r.abort() : r.continue({url:base+'/after/'+u.pathname.replace(/^\/after\//,'').replace(/^\//,'')}); });
      const page = await context.newPage(); await page.goto(base+'/after/index.html');
      await page.locator('#forge').press('Enter');
      check(await page.locator('#forge').evaluate(el=>el.getAnimations({subtree:true}).length) === 0, `${width}: reduced motion disables effects and replay`);
      await page.screenshot({path:path.join(output,`after-${width}-reduced.png`)});
      await context.close();
    }
    check(report.errors.length === 0, 'no runtime errors');
    report.summary = { passed: checks, failed: 0 };
  } catch (error) { report.summary = { passed: checks, failed: 1 }; report.errors.push(error.stack); process.exitCode = 1; }
  finally { fs.writeFileSync(path.join(output,'results.json'),JSON.stringify(report,null,2)); console.log(report.summary, report.errors); await browser.close(); server.close(); }
})();
