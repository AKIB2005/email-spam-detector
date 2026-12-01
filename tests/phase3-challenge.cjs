// Synthetic examples only; these are observations, not accuracy estimates.
const detector=require('../spam.js').create(require('node:vm').runInNewContext(require('node:fs').readFileSync(require('node:path').join(__dirname,'../model.js'),'utf8')+';SPAM_MODEL'));
const cases=[
  ['obfuscated','f.r.e.e cash prize'],['lookalike','frее cash prize'],['zero-width','fr\u200bee cash prize'],
  ['mixed-language','नमस्ते claim free prize'],['html-entities','claim &#102;ree prize'],['punctuation','WIN!!!!!! FREE!!!!!'],
  ['legitimate-finance','Please review the quarterly bank statement for our scheduled audit.'],
  ['legitimate-security','Security team: please review the phishing awareness training agenda.'],
  ['empty',''],['oversized','a'.repeat(100001)]
];
const report=cases.map(([name,body])=>{const r=detector.predict('',body);return {name,label:r?.label??'empty',probability:r?.spamProbability??null,reason:r?.reason??null};});
const assert=require('node:assert/strict');
assert.equal(report.find(x=>x.name==='empty').label,'empty');
assert.equal(report.find(x=>x.name==='oversized').label,'inconclusive');
for (const result of report) assert.ok(['spam','ham','inconclusive','empty'].includes(result.label));
console.log(JSON.stringify(report,null,2));
