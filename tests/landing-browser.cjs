const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), assert = require('node:assert/strict');
const output = path.resolve(process.env.HAMMER_LANDING_OUTPUT || 'docs/landing-enhancement');
if (process.env.HAMMER_LANDING_OUTPUT && fs.existsSync(output)) throw new Error('Choose a fresh landing evidence directory.');
fs.mkdirSync(output, {recursive:true});
let version = 'before', checks = 0;
const check = (value, name) => { assert.ok(value, name); checks++; };
const server = http.createServer((req,res) => {
  const file = req.url === '/' ? 'index.html' : req.url.slice(1);
  if (!/^(index\.html|model\.js|spam\.js|assets\/[\w.-]+\.(js|css))$/.test(file)) return res.writeHead(404).end();
  res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');
  fs.createReadStream(path.join(version==='before'?'docs/landing-enhancement/before-build':'dist',file)).pipe(res);
});
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({executablePath:process.env.HAMMER_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  const report={browser:browser.version(),scenarios:[],errors:[]};
  try {
    for(const width of [360,390,768,1024,1440]) for(const motion of ['no-preference','reduce']) {
      let before;
      for(version of ['before','after']) {
        const context=await browser.newContext({viewport:{width,height:900},reducedMotion:motion,hasTouch:width<400,isMobile:width<400});
        let monitoring=false, requests=0;
        await context.route('**/*',r=>{if(monitoring)requests++;return r.request().url().startsWith(base)?r.continue():r.abort();});
        const page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
        await page.goto(base);await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(motion==='reduce'?100:3200);monitoring=true;
        const geometry=await page.evaluate(()=>{
          const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height];};
          const h=getComputedStyle(document.querySelector('h1'));
          return {hero:rect('.hero'),heading:rect('h1'),proof:rect('#proof'),cta:rect('#start'),font:h.fontFamily,color:h.color,body:getComputedStyle(document.body).backgroundColor,scrollWidth:document.documentElement.scrollWidth};
        });
        await page.screenshot({path:path.join(output,`${version}-${width}-${motion}-landing.png`)});
        if(version==='before')before=geometry;
        else {
          for(const key of ['hero','heading','proof','cta'])check(geometry[key].every((n,i)=>Math.abs(n-before[key][i])<.2),`${width}/${motion}: ${key} composition unchanged`);
          check(geometry.font===before.font && geometry.color===before.color && geometry.body===before.body,`${width}/${motion}: original typography/palette`);
          check(geometry.hero[0]>=0 && geometry.hero[0]+geometry.hero[2]<=width,`${width}/${motion}: landing fits viewport`);
          check(geometry.scrollWidth<=Math.max(width,before.scrollWidth),`${width}/${motion}: no new document overflow`);
          check(await page.locator('.sn[aria-current="location"]').count()===1,`${width}/${motion}: current navigation announced`);
          await page.locator('#start').focus();
          check(await page.locator('#start').evaluate(el=>getComputedStyle(el).outlineStyle==='solid'),`${width}/${motion}: visible CTA keyboard focus`);
          await page.mouse.move(width*.7,350);await page.waitForTimeout(100);
          const lit=await page.locator('.hero').getAttribute('data-pointer-lit');
          check(motion==='reduce'||width<400 ? lit===null : lit!==null,`${width}/${motion}: pointer light respects capability/preference`);
          if(width===1440 && motion==='no-preference')await page.screenshot({path:path.join(output,'after-1440-pointer.png')});
          await page.mouse.move(1,1);
          check(await page.locator('.hero').getAttribute('data-pointer-lit')===null,`${width}/${motion}: pointer leave clears state`);
          if(motion==='reduce')check(await page.locator('.hero').evaluate(el=>el.getAnimations({subtree:true}).filter(a=>a.playState==='running').length)===0,`${width}: reduced motion remains static`);
          await page.locator('#start').press('Enter');
          await page.waitForTimeout(750);
          check(await page.locator('#subject').evaluate(el=>el===document.activeElement),`${width}/${motion}: Start preserves scanner focus`);
          await page.locator('#how').scrollIntoViewIfNeeded();await page.waitForTimeout(1200);
          check(await page.locator('#how .reveal:not(.in)').count()===0,`${width}/${motion}: informational reveals complete`);
          await page.locator('#model').scrollIntoViewIfNeeded();await page.waitForTimeout(1200);
          check(await page.locator('.sn[aria-current="location"]').getAttribute('href')==='#model',`${width}/${motion}: navigation tracks actual section`);
          check(requests===0,`${width}/${motion}: landing interactions local`);
        }
        report.scenarios.push({version,width,motion,geometry});await context.close();
      }
    }
    check(report.errors.length===0,'no browser runtime errors');report.summary={passed:checks,failed:0};
  }catch(e){report.errors.push(e.stack);report.summary={passed:checks,failed:1};process.exitCode=1;}
  finally{fs.writeFileSync(path.join(output,'results.json'),JSON.stringify(report,null,2));console.log(report.summary,report.errors);await browser.close();server.close();}
})();
