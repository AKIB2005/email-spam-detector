const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const api = require('../spam.js');
const source = fs.readFileSync(require.resolve('../model.js'), 'utf8');
const model = JSON.parse(source.slice(source.indexOf('{'), source.lastIndexOf('}') + 1));
const detector = api.create(model);
const baseline = require('./baseline-spam.cjs').create(model);
const examples = [
  'Hi team please review the meeting agenda tomorrow',
  'Congratulations claim your free cash prize now',
  'Subject: Meeting\nPlease review the attached report by Friday.',
  '<p>Verify account at https://example.invalid now</p>',
  '<style>hidden</style><p>hello &amp; team &#65;</p>',
  '<p broken meeting tomorrow',
  'Hello team café résumé 😀',
];
test('production model bytes preserved', () => {
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(require.resolve('../model.js'))).digest('hex'),
    '059f1cf6c56a0dd81d75bab90ff8b6c90e554756008e60e1c19f1dd5335da8ce');
});
test('synthetic legitimate email', () => assert.equal(detector.predict('', examples[0]).label, 'ham'));
test('synthetic spam email', () => assert.equal(detector.predict('', examples[1]).label, 'spam'));
test('supported baseline predictions and cleaning unchanged', () => {
  for (const text of examples) assert.deepEqual(detector.predict('', text), baseline.predict('', text));
});
test('empty and whitespace input', () => {
  assert.equal(detector.predict('', ''), null);
  assert.equal(detector.predict('  ', '\n\t'), null);
});
test('unknown, stopword-only and non-English input is inconclusive', () => {
  for (const text of ['qzxv blorf', 'the and or', '你好世界', 'مرحبا', '😀', '<script>hidden</script>']) {
    const result = detector.predict('', text);
    assert.equal(result.label, 'inconclusive'); assert.equal(result.spamProbability, null);
  }
});
test('invalid numeric entities no longer throw (baseline reproduced)', () => {
  assert.throws(() => baseline.predict('', '&#999999999;'), RangeError);
  for (const text of ['&#999999999;', '&#x110000;', '&#' + '9'.repeat(400) + ';'])
    assert.equal(detector.predict('', text).label, 'inconclusive');
});
test('malformed HTML cleaning remains deterministic', () => {
  assert.equal(api.prepareEmail('<script>alert(1)</script><p>meeting'), 'meeting');
  assert.ok(Number.isFinite(detector.predict('', '<img src=x onerror=alert(1)> meeting').spamProbability));
});
test('length limit applies before trimming and preprocessing', () => {
  for (const [subject,body] of [['', ' '.repeat(100001)], ['a'.repeat(50001), 'b'.repeat(50000)]]) {
    const r = detector.predict(subject, body);
    assert.equal(r.label, 'inconclusive');
    assert.equal(r.spamProbability, null);
    assert.match(r.reason, /100,000/);
  }
  for (const length of [99999, 100000]) {
    const body = 'meeting '.repeat(12500).slice(0, length);
    const result = detector.predict('', body);
    assert.ok(Number.isFinite(result.spamProbability));
    assert.deepEqual(result, baseline.predict('', body));
  }
});
test('sigmoid, TF-IDF, contribution sum and 0.5 threshold', () => {
  for (const [bias,probability] of [[-1000,0], [0,0.5], [1000,1]]) {
    const r = api.create({terms:['meeting'], idf:[2], weights:[0], stop_words:[], bias}).predict('', 'meeting');
    assert.equal(r.spamProbability, probability);
    assert.equal(r.label, bias >= 0 ? 'spam' : 'ham');
  }
  // Independent hand-computable two-feature L2 fixture, including sublinear counts.
  const countWeight = 1 + Math.log(2);
  const norm = Math.sqrt(countWeight * countWeight + 4);
  const expectedScore = (3 * countWeight - 8) / norm + 0.25;
  const fixture = api.create({terms:['meeting','prize'], idf:[1,2], weights:[3,-4], stop_words:[], bias:0.25});
  const actual = fixture.predict('', 'meeting meeting prize');
  assert.equal(actual.featuresFound, 2);
  assert.ok(Math.abs(actual.score - expectedScore) < 1e-12);
  const r = detector.predict('', examples[1]);
  assert.ok(Math.abs(r.bias + r.contributions.reduce((s,c) => s+c.value, 0) - r.score) < 1e-12);
});
test('missing and malformed model fails validation', () => {
  for (const bad of [null, {}, {...model, bias:NaN}, {...model, weights:[1]},
    {...model, idf:model.idf.map((x,i)=>i ? x : Infinity)}, {...model, terms:model.terms.map(()=> 'same')},
    {...model, stop_words:null}]) assert.throws(() => api.create(bad), /Invalid model/);
});
test('inline browser scripts parse', () => {
  // Preserve the approved Phase 1 script-syntax regression after the entrypoint migration.
  const html = fs.readFileSync(require.resolve('./reference/phase1.html'), 'utf8');
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 3, 'entrypoint, visual effects and scanner scripts must be present');
  for (const match of scripts) new vm.Script(match[1]);
});
test('Python preprocessing and independent exported-model scoring parity', t => {
  if (!process.env.HAMMER_PYTHON) return t.skip('Set HAMMER_PYTHON to configured interpreter');
  const result = spawnSync(process.env.HAMMER_PYTHON, [require.resolve('./parity.py')], {input:JSON.stringify(examples), encoding:'utf8'});
  assert.equal(result.status, 0, result.stderr);
  const rows = JSON.parse(result.stdout);
  assert.equal(rows.length, examples.length);
  rows.forEach((row,i) => {
    const r = detector.predict('',examples[i]);
    assert.equal(r.cleaned, row.cleaned);
    assert.ok(Math.abs(r.spamProbability-row.probability) < 1e-12);
  });
});
test('known Python/JS preprocessing differences remain explicit', t => {
  if (!process.env.HAMMER_PYTHON) return t.skip('Set HAMMER_PYTHON to configured interpreter');
  const input = ['&copy; meeting', 'meeting १२'];
  const result = spawnSync(process.env.HAMMER_PYTHON, [require.resolve('./parity.py')], {input:JSON.stringify(input), encoding:'utf8'});
  assert.equal(result.status, 0, result.stderr);
  const rows = JSON.parse(result.stdout);
  assert.equal(rows.length, input.length);
  assert.equal(rows[0].cleaned, 'meeting');
  assert.equal(api.prepareEmail(input[0]), 'copy meeting');
  assert.equal(rows[1].cleaned, 'meeting numtoken');
  assert.equal(api.prepareEmail(input[1]), 'meeting');
});
