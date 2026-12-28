const assert = require('assert'), B = require('./engine.js');
const f = B.packs.fractions, d = B.packs.decimals, s = B.packs.subtraction;
const rule = (p, id) => p.rules.find(r => r.id === id).predict;
assert.equal(f.correct({ a: 1, b: 2, c: 1, d: 3 }), '5/6');
assert.equal(rule(f, 'add-both')({ a: 1, b: 2, c: 1, d: 3 }), '2/5');
assert.equal(d.correct({ x: '0.5', y: '0.50' }), '=');
assert.equal(rule(d, 'whole-number')({ x: '0.125', y: '0.3' }), 'a');
assert.equal(rule(s, 'small-from-large')({ a: 52, b: 38 }), '26');
assert.equal(rule(s, 'no-decrement')({ a: 52, b: 38 }), '24');
assert.equal(rule(s, 'write-zero')({ a: 52, b: 38 }), '20');
assert.equal(rule(s, 'stops-at-zero')({ a: 304, b: 128 }), '276');
assert.equal(rule(s, 'zero-minus-n')({ a: 304, b: 128 }), '176');
assert.equal(rule(s, 'zero-minus-n')({ a: 70, b: 36 }), '46');
for (const p of Object.values(B.packs)) {
  for (const x of p.rules) for (const y of p.rules) if (x !== y)
    assert(p.bank.some(q => x.predict(q) !== y.predict(q)), `${x.id} and ${y.id} must be distinguishable`);
  assert(p.bank.filter(q => p.heldOut.predict(q) !== p.correct(q)).length >= 4, `${p.id}: bank must be able to expose the unlisted rule`);
  for (const r of p.rules) {
    assert.notEqual(r.predict(r.counter), p.correct(r.counter), `${r.id}: counterexample must break the rule`);
    assert(p.bank.filter(q => B.exposes(p, r, q)).length >= 15, `${r.id}: needs exposing questions`);
    for (let seed = 1; seed <= 30; seed++) { // a perfectly consistent student is always diagnosed
      const rnd = B.rng(seed), st = B.start(p); let v;
      while (!(v = B.verdict(st))) { const q = B.next(st, rnd); B.answer(st, q, r.predict(q)); }
      assert.equal(v.rule && v.rule.id, r.id);
      assert.equal(B.recheck(st, r, 3, rnd).length, 3);
    }
  }
  for (const q of p.bank) for (const r of [...p.rules, p.heldOut]) assert(!/NaN|undefined|-/.test(r.predict(q)), r.id + q.id);
}
console.log('all tests passed');
