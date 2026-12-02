const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), assert = require('node:assert/strict');
const output = path.resolve('docs/scanner-enhancement');
let version = 'before', checks = 0;
const check = (value, message) => { assert.ok(value,message); checks++; };
const server=http.createServer((req,res)=>{
  const name=req.url==='/'?'index.html':req.url.slice(1);
  if(!/^(index\.html|model\.js|spam\.js|assets\/[\w.-]+\.(js|css))$/.test(name))return res.writeHead(404).end();
  res.setHeader('Content-Type',name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html');
  fs.createReadStream(path.join(version==='before'?output+'/before-build':'dist',name)).pipe(res);
});
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({executablePath:process.env.HAMMER_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  const report={browser:browser.version(),scenarios:[],errors:[]};
  try{
    for(const width of [360,390,768,1024,1440])for(const motion of ['no-preference','reduce'])for(version of ['before','after']){
      const c=await browser.newContext({viewport:{width,height:900},reducedMotion:motion});
      let monitoring=false;const requests=[];
      await c.route('**/*',r=>{const u=r.request().url();if(monitoring && (!u.startsWith(base+'/') || !/\/assets\/[\w.-]+\.js$/.test(u)))requests.push(u);return u.startsWith(base)?r.continue():r.abort();});
      const p=await c.newPage();p.on('pageerror',e=>report.errors.push(e.message));await p.goto(base);await p.evaluate(()=>document.fonts.ready);monitoring=true;
      const initialWidth=await p.evaluate(()=>document.documentElement.scrollWidth);
      if(version==='after')check(initialWidth<=width,`${width}/${motion}: initial document has no overflow`);
      await p.locator('#scanner').scrollIntoViewIfNeeded();await p.waitForTimeout(1400);
      const screenshot=async stage=>{await p.screenshot({path:path.join(output,`${version}-${width}-${motion}-${stage}.png`)});};
      await screenshot('idle');
      if(version==='after'){
        await p.locator('#body').focus();
        check(await p.locator('.scan-box').evaluate(el=>getComputedStyle(el).boxShadow!=='none'),`${width}/${motion}: input focus feedback`);
        await p.locator('#body').fill('meeting tomorrow');
        check((await p.locator('#input-limit').textContent()).includes('16'),`${width}/${motion}: raw character counter`);
        await p.locator('#clear').click();
        await p.locator('#check').click();
        check(await p.locator('#error').isVisible(),`${width}/${motion}: actionable empty error`);
        check(await p.locator('#body').evaluate(el=>el===document.activeElement),`${width}/${motion}: error input focus`);
        await screenshot('error');
        await p.locator('#body').fill('未知语言 xyzzyqwerty');await p.locator('#check').click();
        check(await p.locator('#placeholder').getAttribute('class')==='inconclusive',`${width}/${motion}: explicit inconclusive state`);
        check(await p.locator('#result').isHidden(),`${width}/${motion}: no fabricated inconclusive probability`);
        await screenshot('inconclusive');
        await p.locator('#clear').click();
        await p.locator('#body').fill('x'.repeat(100001));
        check(await p.locator('#input-limit').getAttribute('data-limit')==='over',`${width}/${motion}: over-limit feedback`);
        await p.locator('#check').click();
        check((await p.locator('#ptext').textContent()).includes('100,000'),`${width}/${motion}: real length validation preserved`);
        await p.locator('#clear').click();
        await p.locator('.local-evidence summary').focus();await p.keyboard.press('Enter');
        check(await p.locator('.local-evidence').evaluate(el=>el.open),`${width}/${motion}: keyboard uploads`);
        const transfer=await p.evaluateHandle(()=>{const d=new DataTransfer();d.items.add(new File(['synthetic metadata only'],'invoice.pdf.exe',{type:'application/pdf'}));return d;});
        const zone=p.locator('.file-drop').first();await zone.dispatchEvent('dragover',{dataTransfer:transfer});
        check(await zone.getAttribute('data-drop')==='true',`${width}/${motion}: drag feedback`);
        await screenshot('upload');await zone.dispatchEvent('drop',{dataTransfer:transfer});await transfer.dispose();
        check((await p.locator('.selected-evidence').textContent()).includes('invoice.pdf.exe'),`${width}/${motion}: dropped metadata visible`);
        check(await zone.getAttribute('data-drop')==='false',`${width}/${motion}: drop feedback resets`);
        const textDrop=await p.evaluateHandle(()=>{const d=new DataTransfer();d.setData('text/plain','https://example.invalid/');return d;});
        await zone.dispatchEvent('drop',{dataTransfer:textDrop});await textDrop.dispose();
        check((await p.locator('.selected-evidence').textContent()).includes('invoice.pdf.exe'),`${width}/${motion}: non-file drops preserve evidence`);
        const png=fs.readFileSync('tests/qr-synthetic.png');
        const qrTransfer=await p.evaluateHandle(bytes=>{const d=new DataTransfer();d.items.add(new File([new Uint8Array(bytes)],'synthetic.png',{type:'image/png'}));return d;},Array.from(png));
        await p.locator('.file-drop').last().dispatchEvent('drop',{dataTransfer:qrTransfer});await qrTransfer.dispose();
        await p.waitForFunction(()=>document.querySelector('.local-evidence [role=status]').textContent.includes('QR decoded locally'));
        check(await p.locator('#check').isEnabled(),`${width}/${motion}: dropped QR decoding completes`);
      }
      await p.locator('#ex-spam').click();
      if(motion==='no-preference'){
        await p.locator('#scanbox.scanning').waitFor();await screenshot('scanning');
        if(version==='after')check(await p.locator('#ptext').textContent()==='Preparing local results...',`${width}: honest busy message`);
      }
      await p.locator('#result').waitFor({state:'visible'});await p.waitForTimeout(1000);
      if(version==='after'){
        check(await p.locator('.out').evaluate(el=>el===document.activeElement),`${width}/${motion}: completed result focus`);
        if(width<880)check(await p.locator('.out').evaluate(el=>{const r=el.getBoundingClientRect();return r.top>=0 && r.top<100;}),`${width}/${motion}: immediate mobile result discovery`);
        check((await p.locator('#verdict').textContent())==='Likely spam',`${width}/${motion}: unchanged spam classifier`);
        check(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${width}/${motion}: result no overflow`);
      }
      await screenshot('result');
      if(version==='after'){
        if(width<880){await p.locator('.result-back').click();check(await p.locator('#subject').evaluate(el=>el===document.activeElement),`${width}/${motion}: back to email focus`);}
        await p.locator('#clear').click();
        check(await p.locator('#subject').evaluate(el=>el===document.activeElement),`${width}/${motion}: clear focus`);
        check(await p.locator('#highlight').textContent()==='',`${width}/${motion}: clear removes retained text`);
        check((await p.locator('.selected-evidence').textContent()).includes('No attachment'),`${width}/${motion}: clear resets dropped metadata`);
        await p.locator('#ex-ham').click();await p.locator('#result').waitFor({state:'visible'});
        check(await p.locator('#verdict').textContent()==='Looks legitimate',`${width}/${motion}: rescan legitimate verdict`);
        if(motion==='reduce')check(await p.locator('#scanner').evaluate(el=>el.getAnimations({subtree:true}).filter(a=>a.playState==='running').length)===0,`${width}: no reduced-motion animation`);
        check(requests.length===0,`${width}/${motion}: analysis/upload interactions remain local`);
      }
      report.scenarios.push({version,width,motion,initialWidth,requests});await c.close();
    }
    check(report.errors.length===0,'no browser runtime errors');report.summary={passed:checks,failed:0};
  }catch(e){report.errors.push(e.stack);report.summary={passed:checks,failed:1};process.exitCode=1;}
  finally{fs.writeFileSync(path.join(output,'results.json'),JSON.stringify(report,null,2));console.log(report.summary,report.errors);await browser.close();server.close();}
})();
