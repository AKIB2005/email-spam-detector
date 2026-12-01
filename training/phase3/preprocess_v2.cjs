// Experimental contract v2; never loaded by the application.
const entities = {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};
function normalize(value) {
  return String(value || '').normalize('NFKC')
    .replace(/&(#x[0-9a-f]+|#[0-9]+|amp|lt|gt|quot|apos|nbsp);/gi, (_, v) => {
      v=v.toLowerCase(); if (v[0] !== '#') return entities[v];
      const n=v.startsWith('#x') ? parseInt(v.slice(2),16) : Number(v.slice(1));
      return n>0 && n<=0x10ffff && !(n>=0xd800 && n<=0xdfff) ? String.fromCodePoint(n) : '\ufffd';
    })
    .replace(/[\u200b-\u200d\ufeff]/g,'')
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ')
    .replace(/<[^>]*>/g,' ')
    .replace(/[A-Z]/g, c=>c.toLowerCase())
    .replace(/(?<![A-Za-z])(?:[a-z][ .]){2,}[a-z](?![A-Za-z])/g, m=>m.replace(/[ .]/g,''))
    .replace(/\s+/gu,' ').trim();
}
function prepare(subject,body) { return {subject:normalize(subject),body:normalize(body)}; }
function ngrams(text,n,mode='word') {
  if (!Number.isInteger(n)||n<1||!['word','char'].includes(mode)) throw Error('invalid n-gram parameters');
  const units=mode==='word' ? (text ? text.split(/\s+/u) : []) : Array.from(text);
  return Array.from({length:Math.max(0,units.length-n+1)},(_,i)=>units.slice(i,i+n).join(mode==='word'?' ':''));
}
module.exports={normalize,prepare,ngrams};
