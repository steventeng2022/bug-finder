/* Bug Finder engine: shared by the web app and the evaluation script.
   A "pack" is one skill: a question bank, the correct rule, and faulty rules.
   Every rule is a function from a question to the answer that rule produces. */
(function (root) {
  'use strict';

  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const lcm = (a, b) => (a * b) / gcd(a, b);
  const frac = (n, d) => { const g = gcd(n, d) || 1; return `${n / g}/${d / g}`; };

  /* ---------- Pack 1: adding fractions ---------- */
  const fq = (a, b, c, d) => ({ id: `${a}/${b}+${c}/${d}`, a, b, c, d });
  function fractionBank() {
    const out = [], ds = [2, 3, 4, 5, 6, 8, 10];
    for (const b of ds) for (const d of ds) for (let a = 1; a < b; a++) for (let c = 1; c < d; c++) {
      if (gcd(a, b) > 1 || gcd(c, d) > 1 || a > 5 || c > 5 || lcm(b, d) > 30) continue;
      out.push(Object.assign(fq(a, b, c, d), { cost: (lcm(b, d) + a + c) / 40 }));
    }
    return out;
  }
  const fractions = {
    id: 'fractions', title: 'Adding fractions', kind: 'fraction', K: 20, otherCorrect: 0.35,
    bank: fractionBank(),
    show: q => `${q.a}/${q.b} + ${q.c}/${q.d}`,
    correct: q => frac(q.a * q.d + q.c * q.b, q.b * q.d),
    rules: [
      { id: 'add-both', name: 'Adds the tops and adds the bottoms',
        predict: q => frac(q.a + q.c, q.b + q.d), counter: fq(1, 2, 1, 2),
        clash: 'Two halves make a whole. This rule says two halves make one half, so adding the second half did nothing.' },
      { id: 'keep-tops', name: 'Finds a shared bottom but leaves the tops unchanged',
        predict: q => frac(q.a + q.c, lcm(q.b, q.d)), counter: fq(1, 2, 1, 3),
        clash: 'You start with one half and add more. This rule leaves you with one third, which is less than you started with.' },
      { id: 'bigger-bottom', name: 'Adds the tops and keeps the bigger bottom',
        predict: q => frac(q.a + q.c, Math.max(q.b, q.d)), counter: fq(1, 2, 1, 4),
        clash: 'You start with one half and add a quarter. This rule still gives one half, as if the quarter vanished.' },
      { id: 'multiply-bottoms', name: 'Adds the tops and multiplies the bottoms',
        predict: q => frac(q.a + q.c, q.b * q.d), counter: fq(1, 2, 1, 2),
        clash: 'Two halves make a whole. This rule says they make one half.' },
      { id: 'multiply-all', name: 'Multiplies instead of adding',
        predict: q => frac(q.a * q.c, q.b * q.d), counter: fq(1, 2, 1, 2),
        clash: 'Two halves make a whole. This rule gives one quarter, which is smaller than either piece you added.' }
    ],
    heldOut: { id: 'cross-then-add', name: 'Cross-multiplies the tops, then adds the bottoms',
      predict: q => frac(q.a * q.d + q.c * q.b, q.b + q.d) },
    repair: 'The bottom number says what size the pieces are. Cut both fractions into pieces of the same size first, changing the top to match, and then count the pieces.',
    fixed: [fq(1, 4, 2, 4), fq(1, 5, 3, 5), fq(1, 2, 1, 4), fq(1, 3, 1, 6), fq(1, 2, 1, 3),
      fq(2, 3, 1, 4), fq(3, 4, 1, 8), fq(2, 5, 1, 2), fq(1, 4, 1, 6), fq(3, 5, 1, 4)],
    slip: (key, rnd) => {
      let [n, d] = key.split('/').map(Number);
      if (rnd() < 0.7) n += rnd() < 0.5 && n > 1 ? -1 : 1; else d += rnd() < 0.5 && d > 2 ? -1 : 1;
      return frac(n, d);
    }
  };

  /* ---------- Pack 2: comparing decimals ---------- */
  const dq = (x, y) => ({ id: `${x}|${y}`, x, y });
  const digits = s => s.split('.')[1];
  const cmp = (m, n) => (m > n ? 'a' : m < n ? 'b' : '=');
  function decimalBank() {
    const xs = ['3', '4', '5', '7', '8', '05', '08', '30', '35', '40', '46', '52', '57', '62', '75', '80', '125', '305', '348', '352', '406', '465', '512', '570', '736'];
    const out = [];
    for (const x of xs) for (const y of xs) if (x !== y) out.push(Object.assign(dq('0.' + x, '0.' + y), { cost: (x.length + y.length) / 8 }));
    return out;
  }
  const decCorrect = q => cmp(Number(q.x), Number(q.y));
  const byLength = (q, sign) => {
    const l = digits(q.x).length - digits(q.y).length;
    return l === 0 ? decCorrect(q) : cmp(sign * l, 0);
  };
  const decimals = {
    id: 'decimals', title: 'Comparing decimals', kind: 'compare', K: 2, otherCorrect: 1 / 3,
    bank: decimalBank(),
    show: q => `${q.x} or ${q.y}`,
    correct: decCorrect,
    rules: [
      { id: 'whole-number', name: 'Reads the digits after the point as a whole number',
        predict: q => cmp(Number(digits(q.x)), Number(digits(q.y))), counter: dq('0.10', '0.9'),
        clash: 'As money, 0.10 is ten cents and 0.9 is ninety cents. This rule picks the ten cents because 10 is more than 9.' },
      { id: 'longer-larger', name: 'Thinks the longer decimal is larger',
        predict: q => byLength(q, 1), counter: dq('0.01', '0.5'),
        clash: 'One cent against fifty cents. This rule picks the one cent because it has more digits.' },
      { id: 'shorter-larger', name: 'Thinks the shorter decimal is larger',
        predict: q => byLength(q, -1), counter: dq('0.1', '0.95'),
        clash: 'Ten cents against ninety-five cents. This rule picks the ten cents because it has fewer digits.' },
      { id: 'reversed', name: 'Thinks bigger digits make a smaller decimal',
        predict: q => cmp(Number(digits(q.y)), Number(digits(q.x))), counter: dq('0.2', '0.9'),
        clash: 'Twenty cents against ninety cents. This rule picks the twenty cents.' },
      { id: 'first-digit', name: 'Looks only at the first digit after the point',
        predict: q => cmp(Number(digits(q.x)[0]), Number(digits(q.y)[0])), counter: dq('0.51', '0.59'),
        clash: 'Fifty-one cents and fifty-nine cents. This rule calls them equal because both start with 5.' }
    ],
    heldOut: { id: 'two-places', name: 'Ignores everything after two decimal places',
      predict: q => cmp(Math.floor(Number(q.x) * 100 + 1e-9), Math.floor(Number(q.y) * 100 + 1e-9)) },
    repair: 'Compare place by place from the left: tenths first, then hundredths, then thousandths. Adding zeros at the end so both have the same length makes the places line up.',
    fixed: [dq('0.3', '0.7'), dq('0.45', '0.62'), dq('0.5', '0.35'), dq('0.8', '0.75'), dq('0.4', '0.46'),
      dq('0.125', '0.3'), dq('0.05', '0.4'), dq('0.7', '0.70'), dq('0.348', '0.35'), dq('0.62', '0.6')],
    slip: (key, rnd) => { const o = ['a', 'b', '='].filter(k => k !== key); return o[rnd() < 0.8 ? 0 : 1]; }
  };

  /* ---------- Pack 3: column subtraction ---------- */
  const sq = (a, b) => ({ id: `${a}-${b}`, a, b });
  const cols = q => {
    const n = String(q.a).length;
    const f = v => String(v).padStart(n, '0').split('').reverse().map(Number);
    return [f(q.a), f(q.b)];
  };
  const join = ds => String(Number(ds.slice().reverse().join('')));
  const columnwise = fn => q => { const [t, b] = cols(q); return join(t.map((x, i) => fn(x, b[i]))); };
  function subtractionBank() {
    const out = [];
    const tops = [42, 53, 61, 70, 84, 90, 203, 304, 325, 402, 430, 506, 541, 600, 612, 705, 731, 800, 820, 904];
    const bots = [15, 18, 27, 29, 36, 48, 57, 64, 126, 138, 154, 175, 207, 219, 263, 285, 347, 358];
    for (const a of tops) for (const b of bots) if (a > b) out.push(Object.assign(sq(a, b), { cost: String(a).length / 3 }));
    return out;
  }
  const subtraction = {
    id: 'subtraction', title: 'Column subtraction', kind: 'number', K: 20, otherCorrect: 0.35,
    bank: subtractionBank(),
    show: q => `${q.a} − ${q.b}`,
    correct: q => String(q.a - q.b),
    rules: [
      { id: 'small-from-large', name: 'Takes the smaller digit from the larger one in every column',
        predict: columnwise((t, b) => Math.abs(t - b)), counter: sq(21, 19),
        clash: 'From 19 up to 21 is only 2 steps.' },
      { id: 'no-decrement', name: 'Borrows ten but forgets to reduce the next column',
        predict: columnwise((t, b) => (t < b ? t + 10 - b : t - b)), counter: sq(21, 19),
        clash: 'From 19 up to 21 is only 2 steps.' },
      { id: 'write-zero', name: 'Writes 0 when the top digit is too small',
        predict: columnwise((t, b) => Math.max(0, t - b)), counter: sq(21, 19),
        clash: 'From 19 up to 21 is only 2 steps.' },
      { id: 'stops-at-zero', name: 'Turns a 0 into 9 when borrowing, but stops there',
        predict: q => {
          const [t, b] = cols(q), r = [];
          for (let i = 0; i < t.length; i++) {
            if (t[i] < b[i]) {
              t[i] += 10;
              if (i + 1 < t.length) { if (t[i + 1] === 0) t[i + 1] = 9; else t[i + 1]--; }
            }
            r.push(t[i] - b[i]);
          }
          return join(r);
        }, counter: sq(101, 99),
        clash: 'You took 99 away and ended up with more than you started with.' },
      { id: 'zero-minus-n', name: 'Treats 0 − n as n',
        predict: q => {
          const [t, b] = cols(q), orig = t.slice(), r = [];
          for (let i = 0; i < t.length; i++) {
            if (orig[i] === 0 && t[i] === 0) { r.push(b[i]); continue; }
            if (t[i] < b[i]) {
              let j = i + 1;
              while (t[j] === 0) { t[j] = 9; j++; }
              t[j]--; t[i] += 10;
            }
            r.push(t[i] - b[i]);
          }
          return join(r);
        }, counter: sq(20, 19),
        clash: 'You took 19 away from 20 and still had 19 left.' }
    ],
    heldOut: { id: 'n-minus-zero', name: 'Treats n − 0 as 0',
      predict: q => { const [, b] = cols(q), r = String(q.a - q.b).padStart(b.length, '0').split('').reverse().map(Number);
        return join(r.map((x, i) => (b[i] === 0 ? 0 : x))); } },
    repair: 'When the top digit is too small, trade one from the next column for ten in this one. That column really loses one. If it holds a 0, the trade has to start further left. Check by adding your answer back.',
    fixed: [sq(58, 23), sq(42, 18), sq(61, 27), sq(70, 36), sq(325, 154), sq(541, 263), sq(430, 126), sq(304, 138), sq(600, 285), sq(731, 358)],
    slip: (key, rnd) => { const n = Number(key), s = rnd() < 0.7 ? 1 : 10; return String(rnd() < 0.5 && n >= s ? n - s : n + s); }
  };

  const packs = { fractions, decimals, subtraction };

  /* ---------- Diagnosis ---------- */
  const SURE = 0.95, LIKELY = 0.8, MIN_Q = 4, MAX_Q = 12, NEED_EVIDENCE = 2;

  function start(pack) {
    const belief = { correct: 0.3, other: 0.1 };
    pack.rules.forEach(r => { belief[r.id] = 0.6 / pack.rules.length; });
    return { pack, belief, log: [] };
  }

  // Each rule's answer to each question never changes, so work it out once.
  const cache = new WeakMap();
  function answersTo(pack, q) {
    let a = cache.get(q);
    if (!a) {
      a = { correct: pack.correct(q) };
      pack.rules.forEach(r => { a[r.id] = r.predict(q); });
      cache.set(q, a);
    }
    return a;
  }

  // How likely is this answer if the student holds hypothesis h?
  function likelihood(pack, h, q, key) {
    const known = answersTo(pack, q), c = known.correct, K = pack.K;
    if (h === 'other') return key === c ? pack.otherCorrect : (1 - pack.otherCorrect) / K;
    const p = known[h];
    if (p === c) return key === c ? 0.92 : 0.08 / K;
    return key === p ? 0.84 : key === c ? 0.1 : 0.06 / (K - 1);
  }

  function answer(state, q, key, raw) { // key === null means "not sure": no evidence either way
    if (key !== null) {
      let total = 0;
      for (const h in state.belief) { state.belief[h] *= likelihood(state.pack, h, q, key); total += state.belief[h]; }
      for (const h in state.belief) state.belief[h] /= total;
    }
    state.log.push({ q, key, raw: raw === undefined ? key : raw });
    return state;
  }

  const entropy = ps => ps.reduce((s, p) => (p > 1e-12 ? s - p * Math.log2(p) : s), 0);
  const top = state => Object.entries(state.belief).sort((a, b) => b[1] - a[1])[0];

  // Expected drop in uncertainty from asking q.
  function infoGain(state, q) {
    const { pack, belief } = state, hs = Object.keys(belief);
    const outcomes = new Set(Object.values(answersTo(pack, q)));
    if (pack.kind === 'compare') ['a', 'b', '='].forEach(k => outcomes.add(k));
    const rest = hs.map(() => 1);
    let after = 0;
    for (const o of outcomes) {
      const joint = hs.map((h, i) => { const l = likelihood(pack, h, q, o); rest[i] -= l; return belief[h] * l; });
      const p = joint.reduce((a, b) => a + b, 0);
      if (p > 0) after += p * entropy(joint.map(x => x / p));
    }
    const joint = hs.map((h, i) => belief[h] * Math.max(0, rest[i]));
    const p = joint.reduce((a, b) => a + b, 0);
    if (p > 1e-9) after += p * entropy(joint.map(x => x / p));
    return entropy(hs.map(h => belief[h])) - after;
  }

  // The faulty rule and the correct rule disagree here, so this question can expose it.
  const exposes = (pack, rule, q) => answersTo(pack, q)[rule.id] !== answersTo(pack, q).correct;

  function next(state, rnd = Math.random) {
    const asked = new Set(state.log.map(l => l.q.id));
    const [h, p] = top(state);
    const lead = p > 0.8 && state.pack.rules.find(r => r.id === h);
    const scored = state.pack.bank.filter(q => !asked.has(q.id)).map(q => ({
      q, s: infoGain(state, q) - 0.05 * q.cost + (lead && exposes(state.pack, lead, q) ? 0.2 : 0)
    })).sort((a, b) => b.s - a.s);
    const near = scored.filter(x => x.s > scored[0].s - 0.02).slice(0, 8);
    return near[Math.floor(rnd() * near.length)].q;
  }

  function evidence(state, rule) {
    return state.log.filter(l => l.key !== null && l.key === rule.predict(l.q) && l.key !== state.pack.correct(l.q));
  }

  // Returns null while undecided. A named rule always needs two matching wrong answers.
  function verdict(state, force = false) {
    const n = state.log.length, [h, p] = top(state);
    const last = force || n >= MAX_Q;
    if (p >= SURE || (last && p >= LIKELY)) {
      if (h === 'correct' || h === 'other') { if (n >= MIN_Q || last) return { type: h, p }; }
      else {
        const rule = state.pack.rules.find(r => r.id === h);
        if (evidence(state, rule).length >= NEED_EVIDENCE) return { type: 'rule', rule, p };
      }
    }
    return last ? { type: 'unsure', p } : null;
  }

  // Fresh questions on which the old rule and the correct rule disagree.
  function recheck(state, rule, n = 3, rnd = Math.random) {
    const asked = new Set(state.log.map(l => l.q.id));
    const pool = state.pack.bank.filter(q => !asked.has(q.id) && exposes(state.pack, rule, q))
      .sort((a, b) => a.cost - b.cost).slice(0, 24);
    const out = [];
    while (out.length < n && pool.length) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
    return out;
  }

  function rng(seed) { // mulberry32, so evaluation runs are repeatable
    return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  const api = { packs, start, answer, next, verdict, evidence, recheck, top, rng, frac, exposes, MAX_Q, MIN_Q };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.BugFinder = api;
})(this);
