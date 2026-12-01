// Optional standalone verification; no runtime dependency or project installation.
// Set HAMMER_PLAYWRIGHT to the temporary Playwright package directory.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { chromium } = require(process.env.HAMMER_PLAYWRIGHT || 'playwright');
const root = path.resolve(__dirname, '..');
const phase1Commit = process.env.HAMMER_VERIFY_PHASE1;
const production = !phase1Commit && fs.existsSync(path.join(root, 'package.json'));
if (production && !fs.existsSync(path.join(root, 'dist/index.html'))) throw new Error('Run npm run build before browser verification.');
// Preserve the approved Phase 1 evidence when checking the migrated application.
const output = process.env.HAMMER_VERIFY_OUTPUT ? path.resolve(root, process.env.HAMMER_VERIFY_OUTPUT) : fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'hammer-phase1-'));
if (process.env.HAMMER_VERIFY_OUTPUT && fs.existsSync(output)) throw new Error('Verification output already exists; choose a new directory.');
const files = ['index.html', 'spam.js', 'model.js'];
const original = Object.fromEntries(files.map(name => [name, execFileSync('git', ['show', `d7ef449:${name}`], {cwd:root})]));
const current = Object.fromEntries(files.map(name => [name, phase1Commit
  ? execFileSync('git', ['show', `${phase1Commit}:${name}`], {cwd:root})
  : fs.readFileSync(path.join(root,production ? 'dist' : '',name))]));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const report = {baselineCommit:'d7ef449', model:{baseline:sha(original['model.js']),current:sha(current['model.js'])},
  browser:null, fonts:'External requests blocked in both versions; system fallback used.', screenshots:[],checks:[], errors:[]};
report.stabilizedCommit = phase1Commit || null;
report.pngComparison = production ? {method:'perceptual',threshold:0.01,maxDiffPixels:0} : {method:'sha256'};
const check = (name, fn) => {
  try { fn(); report.checks.push({name,passed:true}); }
  catch(e) { report.checks.push({name,passed:false,error:e.message}); }
};
const server = http.createServer((req,res) => {
  if (production && /^\/(model\.js|spam\.js|assets\/[\w.-]+\.(js|css))$/.test(req.url)) {
    const file = path.join(root, 'dist', req.url.slice(1));
    if (!fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, {'Content-Type':file.endsWith('.css') ? 'text/css; charset=utf-8' : 'text/javascript; charset=utf-8'});
    return res.end(fs.readFileSync(file));
  }
  const match = /^\/(baseline|current)\/(index\.html|spam\.js|model\.js)$/.exec(req.url);
  if (!match) { res.writeHead(404); return res.end(); }
  res.writeHead(200, {'Content-Type':match[2].endsWith('.js') ? 'text/javascript; charset=utf-8' : 'text/html; charset=utf-8', 'Cache-Control':'no-store'});
  res.end((match[1] === 'baseline' ? original : current)[match[2]]);
});
let browser;
async function contextFor(width, motion) {
  const context = await browser.newContext({viewport:{width,height:900},deviceScaleFactor:1,reducedMotion:motion});
  await context.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
  return context;
}
let base;
async function shot(page, name, section) {
  const destination = path.join(output,name);
  if (section) await page.locator(section).screenshot({path:destination});
  else await page.screenshot({path:destination,fullPage:true});
  const bytes = fs.readFileSync(destination);
  report.screenshots.push({name,width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20),sha256:sha(bytes)});
}
async function layout(page, prefix, width) {
  const state = await page.evaluate(() => {
    const rect = selector => { const r=document.querySelector(selector).getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,width:r.width}; };
    return {width:innerWidth,clientWidth:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,
      columns:getComputedStyle(document.querySelector('.grid')).gridTemplateColumns.split(' ').length,
      navigation:getComputedStyle(document.querySelector('.sidenav')).flexDirection,
      cards:[...document.querySelectorAll('.grid .card')].map(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right};}),
      subject:rect('#subject'),body:rect('#body')};
  });
  check(`${prefix}: viewport/layout/overflow`, () => {
    assert.equal(state.width,width); assert.ok(state.scrollWidth <= state.clientWidth,JSON.stringify(state));
    assert.equal(state.columns,width >= 880 ? 2 : 1);
    assert.equal(state.navigation,width <= 720 ? 'row' : 'column');
    for(const r of [...state.cards,state.subject,state.body]) assert.ok(r.left >= 0 && r.right <= width + 1,JSON.stringify(r));
  });
  return state;
}
async function supportedStates(version,width) {
  const context = await contextFor(width,'reduce');
  const page = await context.newPage();
  page.on('pageerror',e=>report.errors.push({version,width,message:e.message}));
  try {
    await page.goto(`${base}/${version}/index.html`);
    await page.locator('#forge').waitFor();
    await page.evaluate(async () => { for(let y=0;y<document.documentElement.scrollHeight;y+=600) { scrollTo(0,y); await new Promise(r=>requestAnimationFrame(r)); } scrollTo(0,0); });
    await page.waitForTimeout(1600);
    const state = await layout(page,`${version}/${width}/idle`,width);
    await shot(page,`${version}-${width}-idle.png`);
    check(`${version}/${width}: reduced motion idle`,()=>assert.equal(state.width,width));
    await page.locator('#ex-spam').click();
    await page.waitForTimeout(600); // explanation classes settle, no animation under reduced motion
    const r = await page.evaluate(()=>({verdict:document.querySelector('#verdict').textContent,
      busy:document.querySelector('#check').disabled,marks:document.querySelectorAll('#highlight mark').length,
      highlighted:document.querySelector('#highlight').textContent,
      expected:(document.querySelector('#subject').value+'\n'+document.querySelector('#body').value).trim(),
      animations:document.getAnimations().filter(a=>a.playState==='running').map(a=>a.animationName)}));
    check(`${version}/${width}: reduced-motion result/highlighting`,()=>{
      assert.equal(r.verdict,'Likely spam');assert.equal(r.busy,false);assert.ok(r.marks>0);
      assert.equal(r.highlighted,r.expected);assert.deepEqual(r.animations,[]);
    });
    await layout(page,`${version}/${width}/result`,width);
    await shot(page,`${version}-${width}-result.png`,'#scanner');
    if(version==='current') {
      for(const input of ['qzxv blorf','你好世界','&#999999999;',' '.repeat(100001)]) {
        await page.locator('#subject').fill('');await page.locator('#body').fill(input);await page.locator('#check').click();
        const ui=await page.evaluate(()=>({message:document.querySelector('#ptext').textContent,result:getComputedStyle(document.querySelector('#result')).display,
          disabled:document.querySelector('#check').disabled,readOnly:document.querySelector('#body').readOnly,
          preview:document.querySelector('#s1c').textContent,highlight:document.querySelector('#highlight').textContent}));
        check(`${version}/${width}: unsupported input UI ${input.length}`,()=>{
          assert.match(ui.message,/Inconclusive/);assert.equal(ui.result,'none');assert.equal(ui.disabled,false);
          assert.equal(ui.readOnly,false);assert.equal(ui.preview,'');assert.equal(ui.highlight,'');
        });
      }
      await page.locator('#body').fill('meeting '.repeat(12500));await page.locator('#check').click();
      assert.equal(await page.locator('#result').isVisible(),true);
      await layout(page,`${version}/${width}/long-result`,width);
      await page.locator('#clear').click();await page.locator('#check').click();
      assert.match(await page.locator('#error').textContent(),/Enter a subject/);
      await page.locator('#ex-ham').click();
      assert.equal(await page.locator('#verdict').textContent(),'Looks legitimate');
    }
    report.checks.push({name:`${version}/${width}: completed`,passed:true});
  } catch(e) {report.checks.push({name:`${version}/${width}: completion`,passed:false,error:e.stack});}
  finally { await context.close(); }
}
async function animatedStates(version,width) {
  const context=await contextFor(width,'no-preference');const page=await context.newPage();
  try {
    await page.goto(`${base}/${version}/index.html`);await page.locator('#forge').waitFor();await page.waitForTimeout(2600);
    await page.locator('#forge').click();
    const hammer=await page.locator('.hammer').evaluate(el=>el.getAnimations().map(a=>({name:a.animationName,duration:a.effect.getTiming().duration})));
    check(`${version}/${width}: hammer replay`,()=>assert.ok(hammer.some(a=>a.name==='swing'&&a.duration===2400)));
    if(version==='current') {
      await page.locator('#forge').focus();await page.keyboard.press('Space');
      assert.ok((await page.locator('.hammer').evaluate(el=>el.getAnimations().length))>0);
      await page.locator('#forge').focus();await page.keyboard.press('Enter');
      assert.ok((await page.locator('.hammer').evaluate(el=>el.getAnimations().length))>0);
    }
    await page.locator('#ex-spam').click();
    const loading=await page.evaluate(()=>({disabled:document.querySelector('#check').disabled,
      readonly:document.querySelector('#body').readOnly,scanning:document.querySelector('#scanbox').classList.contains('scanning'),
      sweep:document.querySelector('.line').getAnimations().some(a=>a.animationName==='sweepLine')}));
    check(`${version}/${width}: loading state`,()=>assert.deepEqual(loading,{disabled:true,readonly:true,scanning:true,sweep:true}));
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('#result')).display==='block');
    const transitioned=await page.evaluate(()=>({verdict:document.querySelector('#verdict').textContent,
      animated:document.querySelector('#result').getAnimations().some(a=>a.animationName==='rise'),
      unlocked:!document.querySelector('#check').disabled&&!document.querySelector('#body').readOnly}));
    check(`${version}/${width}: result transition`,()=>assert.deepEqual(transitioned,{verdict:'Likely spam',animated:true,unlocked:true}));
    await page.locator('#clear').click();await page.waitForTimeout(700);
    if(version==='current') {
      const cleared=await page.evaluate(()=>({highlight:document.querySelector('#highlight').textContent,live:document.querySelectorAll('.step.live').length}));
      check(`${version}/${width}: clear state`,()=>assert.deepEqual(cleared,{highlight:'',live:0}));
      for(const input of ['qzxv blorf',' '.repeat(100001)]) {
        await page.locator('#body').fill(input);await page.locator('#check').click();
        const unsupported=await page.evaluate(()=>({message:document.querySelector('#ptext').textContent,
          locked:document.querySelector('#check').disabled||document.querySelector('#body').readOnly,
          scanning:document.querySelector('#scanbox').classList.contains('scanning')}));
        check(`${version}/${width}: normal-motion unsupported ${input.length}`,()=>{
          assert.match(unsupported.message,/Inconclusive/);assert.equal(unsupported.locked,false);assert.equal(unsupported.scanning,false);
        });
      }
    }
  }catch(e){report.checks.push({name:`${version}/${width}/motion`,passed:false,error:e.stack});}
  finally{await context.close();}
}
(async()=>{
  fs.mkdirSync(output,{recursive:true});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));base=`http://127.0.0.1:${server.address().port}`;
  browser=await chromium.launch({headless:true,executablePath:process.env.HAMMER_BROWSER || 'C:/Program Files/Google/Chrome/Application/chrome.exe'});
  report.browser=browser.version();
  for(const width of [1440,1024,768,390,360]) for(const version of ['baseline','current']) await supportedStates(version,width);
  for(const width of [1440,390]) for(const version of ['baseline','current']) await animatedStates(version,width);
  for(const width of [1440,1024,768,390,360]) for(const state of ['idle','result']) {
    const a=report.screenshots.find(s=>s.name===`baseline-${width}-${state}.png`);
    const b=report.screenshots.find(s=>s.name===`current-${width}-${state}.png`);
    check(`${width}/${state}: baseline/current ${production ? 'perceptual PNG parity' : 'PNG equality'}`,()=>{
      assert.ok(a && b, 'both screenshots must exist');
      if(state === 'idle') { assert.equal(a.width,width);assert.equal(b.width,width); }
      if (production) {
        // Alpha-blended rounded edges can differ by one channel level between equivalent paints.
        // Phase 2 additionally compares exact text/geometry/styles and reports raw pixel deltas.
        const compare = require(path.join(path.dirname(require.resolve('playwright-core/package.json')), 'lib/coreBundle.js')).utils.getComparator('image/png');
        const difference = compare(fs.readFileSync(path.join(output,b.name)), fs.readFileSync(path.join(output,a.name)),
          {threshold:0.01,maxDiffPixels:0});
        assert.equal(difference?.errorMessage ?? null,null);
      } else assert.equal(a.sha256,b.sha256);
    });
  }
})().catch(e=>report.errors.push({fatal:e.stack})).finally(async()=>{
  if(browser) await browser.close();server.close();
  report.summary={passed:report.checks.filter(c=>c.passed).length,failed:report.checks.filter(c=>!c.passed).length,errors:report.errors.length};
  fs.writeFileSync(path.join(output,'results.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report.summary));
  for(const c of report.checks.filter(c=>!c.passed))console.log(c.name,c.error);
  for(const e of report.errors) console.log(e);
  if(report.summary.failed||report.summary.errors) process.exitCode=1;
});
