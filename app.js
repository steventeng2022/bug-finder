(function () {
  'use strict';
  const B = window.BugFinder, $ = id => document.getElementById(id);
  const stage = $('stage'), panel = $('thinking'), toggle = $('showThinking');
  let state = null, current = null, demo = null, timer = 0, retry = null, found = null;

  /* ---------- Showing maths ---------- */
  const F = (n, d) => `<span class="frac" role="img" aria-label="${n} over ${d}"><span>${n}</span><span>${d}</span></span>`;
  const fracText = s => { const [n, d] = s.split('/'); return d === '1' ? n : F(n, d); };
  function question(pack, q) {
    if (pack.kind === 'fraction') return `${F(q.a, q.b)} + ${F(q.c, q.d)}`;
    return pack.kind === 'compare' ? `${q.x} or ${q.y}` : `${q.a} − ${q.b}`;
  }
  function shown(pack, q, key) {
    if (key === null) return 'Not sure';
    if (pack.kind === 'fraction') return fracText(key);
    if (pack.kind === 'compare') return key === '=' ? 'Equal' : key === 'a' ? q.x : q.y;
    return key;
  }
  const column = (a, b, ans, bad) => `<div class="colsum math"><span>${a}</span><span>− ${b}</span><span class="line ${bad ? 'bad' : ''}">${ans}</span></div>`;

  function go(html, focus) {
    clearTimeout(timer);
    stage.innerHTML = html;
    const f = focus && stage.querySelector(focus);
    if (f) f.focus(); else stage.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    drawThinking();
  }

  /* ---------- Home ---------- */
  function home() {
    state = null; demo = null; retry = null; found = null;
    const sample = { fractions: `${F(1, 2)} + ${F(1, 3)}`, decimals: '0.125 or 0.3', subtraction: '304 − 138' };
    const sub = B.packs.subtraction, q = { a: 52, b: 38 };
    const trio = ['small-from-large', 'no-decrement', 'write-zero'].map(id => {
      const r = sub.rules.find(x => x.id === id);
      return `<div>${column(q.a, q.b, r.predict(q), true)}<p>${r.name}.</p></div>`;
    }).join('');
    go(`<h1>Wrong answers often follow a rule.</h1>
      <p>A mark of “wrong” treats these three students the same. Each one is carefully following a different faulty rule, and each needs different help.</p>
      <div class="sheet"><div class="trio">${trio}</div></div>
      <div class="block"><h2>Find the rule behind your answers</h2>
      <p>Answer a few questions your usual way. Bug Finder picks each one to narrow down how you are thinking.</p>
      <div class="packs">${Object.values(B.packs).map(p => `<button class="pack" type="button" data-pack="${p.id}"><span class="math">${sample[p.id]}</span><b>${p.title}</b></button>`).join('')}</div>
      <h3>Or watch it diagnose a simulated student</h3>
      <div class="demo"><select id="who" aria-label="Simulated student">${Object.values(B.packs).map(p => `<optgroup label="${p.title}">${p.rules.map(r => `<option value="${p.id}:${r.id}">${r.name}</option>`).join('')}<option value="${p.id}:correct">Uses the correct method</option></optgroup>`).join('')}</select>
      <button class="btn plain" id="watch" type="button">Watch</button></div></div>`);
    stage.querySelectorAll('[data-pack]').forEach(b => { b.onclick = () => begin(B.packs[b.dataset.pack]); });
    $('watch').onclick = () => {
      const [p, r] = $('who').value.split(':'), pack = B.packs[p];
      toggle.checked = true;
      begin(pack, r === 'correct' ? pack.correct : pack.rules.find(x => x.id === r).predict);
    };
  }

  function begin(pack, asStudent) {
    state = B.start(pack); demo = asStudent || null; retry = null; found = null;
    ask(B.next(state));
  }

  /* ---------- Asking ---------- */
  function ask(q) {
    current = q;
    const pack = state.pack, k = pack.kind;
    let body;
    if (k === 'fraction') body = `<span>${question(pack, q)}</span><span>=</span><span class="fracin"><input class="in" id="n" inputmode="numeric" autocomplete="off" maxlength="3" aria-label="Top number"><i></i><input class="in" id="d" inputmode="numeric" autocomplete="off" maxlength="3" aria-label="Bottom number"></span>`;
    else if (k === 'number') body = `<div class="colsum"><span>${q.a}</span><span>− ${q.b}</span><span class="line"><input class="in" id="n" inputmode="numeric" autocomplete="off" maxlength="4" aria-label="Your answer to ${q.a} minus ${q.b}"></span></div>`;
    else body = `<div class="choices"><button type="button" class="choice" data-k="a">${q.x}</button><button type="button" class="choice" data-k="b">${q.y}</button><button type="button" class="choice word" data-k="=">They are equal</button></div>`;
    const title = retry ? `Try again: question ${retry.i + 1} of ${retry.qs.length}` : `Question ${state.log.length + 1}`;
    go(`<p class="soft">${pack.title}${demo ? ', simulated student' : ''}</p><h2>${title}</h2>
      ${k === 'compare' ? '<p>Which number is larger?</p>' : ''}
      <form id="form" novalidate><div class="sheet"><div class="ask math">${body}</div></div>
      <p class="err" id="err" role="alert"></p>
      <div class="row">${k === 'compare' || demo ? '' : '<button class="btn" type="submit">Submit answer</button>'}
      ${demo ? '<button class="btn plain" type="button" id="stop">Stop watching</button>' : '<button class="btn plain" type="button" id="skip">I’m not sure</button>'}</div></form>`, demo ? null : '#n');
    $('form').onsubmit = e => { e.preventDefault(); if (!demo) submit(); };
    if (demo) { $('stop').onclick = home; play(q); return; }
    $('skip').onclick = () => take(null);
    stage.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => take(b.dataset.k); });
  }

  function submit() {
    const n = $('n').value.trim();
    if (state.pack.kind === 'number') {
      if (!/^\d+$/.test(n)) return fail('Type a whole number, or choose “I’m not sure”.');
      return take(String(Number(n)));
    }
    const d = $('d').value.trim();
    if (!/^\d+$/.test(n) || !/^\d+$/.test(d)) return fail('Fill in both the top and the bottom with whole numbers.');
    if (Number(d) === 0) return fail('The bottom of a fraction can’t be 0.');
    take(B.frac(Number(n), Number(d)));
  }
  const fail = m => { $('err').textContent = m; };

  function play(q) {
    const key = demo(q);
    timer = setTimeout(() => {
      if (state.pack.kind === 'compare') stage.querySelector(`[data-k="${key}"]`).classList.add('picked');
      else if (state.pack.kind === 'number') $('n').value = key;
      else { const [n, d] = key.split('/'); $('n').value = n; $('d').value = d; }
      timer = setTimeout(() => take(key), 1300);
    }, 900);
  }

  function take(key) {
    if (retry) {
      retry.keys.push(key); retry.i++;
      return retry.i < retry.qs.length ? ask(retry.qs[retry.i]) : retryResult();
    }
    B.answer(state, current, key);
    const v = B.verdict(state);
    if (!v) return ask(B.next(state));
    current = null; found = v;
    result(v);
  }

  /* ---------- Reasoning panel ---------- */
  function drawThinking() {
    const on = toggle.checked && state && !retry;
    panel.hidden = !on; $('layout').classList.toggle('split', !!on);
    if (!on) return;
    const name = id => id === 'correct' ? 'Uses a correct method' : id === 'other' ? 'Something not on this list' : state.pack.rules.find(r => r.id === id).name;
    const rows = Object.entries(state.belief).sort((a, b) => b[1] - a[1]).map(([id, p]) => `<div class="belief"><div><span>${name(id)}</span><span>${p > 0.99 ? 'over 99' : p < 0.01 ? 'under 1' : Math.round(p * 100)}%</span></div><div class="bar"><i style="width:${p * 100}%"></i></div></div>`).join('');
    const log = state.log.map(l => `<li><span class="math">${question(state.pack, l.q)}</span><span class="math">${shown(state.pack, l.q, l.key)}</span></li>`).join('');
    panel.innerHTML = `<h3>Which rule fits the answers?</h3>${found ? '' : '<p class="soft">Each question is chosen to separate these as well as possible.</p>'}${rows}${log ? `<ul class="log" aria-label="Answers so far">${log}</ul>` : ''}`;
  }

  /* ---------- Results ---------- */
  function answersTable(items, pack, rule) {
    return `<div class="scroll"><table><thead><tr><th>Question</th><th>${demo ? 'Their answer' : 'Your answer'}</th>${rule ? '<th>This rule gives</th>' : ''}<th>Correct answer</th></tr></thead><tbody>${items.map(l => `<tr><td class="math">${question(pack, l.q)}</td><td class="math">${shown(pack, l.q, l.key)}</td>${rule ? `<td class="math">${shown(pack, l.q, rule.predict(l.q))}</td>` : ''}<td class="math">${shown(pack, l.q, pack.correct(l.q))}</td></tr>`).join('')}</tbody></table></div>`;
  }

  function wholes(key) { // draw a fraction as shaded parts of one or more bars
    const [n, d] = key.split('/').map(Number), count = Math.max(1, Math.ceil(n / d));
    return `<div class="wholes">${Array.from({ length: count }, (_, w) => `<div class="whole">${Array.from({ length: d }, (_, i) => `<i class="${w * d + i < n ? 'on' : ''}"></i>`).join('')}</div>`).join('')}</div>`;
  }
  function picture(pack, rule) {
    const q = rule.counter, p = rule.predict(q), c = pack.correct(q);
    if (pack.kind === 'fraction') {
      const row = (cls, label, key) => `<div class="barrow ${cls}"><span>${label} <b class="math">${fracText(key)}</b></span>${wholes(key)}</div>`;
      return `<div class="show">${row('', 'Start with', `${q.a}/${q.b}`)}${row('', 'Add', `${q.c}/${q.d}`)}${row('claim', 'Rule says', p)}${row('truth', 'Really', c)}</div>`;
    }
    if (pack.kind === 'compare') {
      return `<div class="show"><div class="nline" role="img" aria-label="Number line from 0 to 1 showing ${q.x} and ${q.y}"><div class="axis"></div><span class="tick" style="left:0">0</span><span class="tick" style="left:50%">0.5</span><span class="tick" style="left:100%">1</span>${[q.x, q.y].map(v => `<span class="pt math" style="left:${v * 100}%">${v}</span>`).join('')}</div>
        <div>Rule says: <b class="bad">${p === '=' ? 'they are equal' : `${shown(pack, q, p)} is larger`}</b>. Really: <b class="good">${shown(pack, q, c)} is larger</b>.</div></div>`;
    }
    return `<div class="show"><div>${column(q.a, q.b, p, true)}</div><div class="check math">Check by adding back: ${p} + ${q.b} = <b class="bad">${Number(p) + q.b}</b>, not ${q.a}.</div><div>The real answer is <b class="good">${c}</b>.</div></div>`;
  }

  const again = '<button class="btn plain" type="button" data-home>Choose another skill</button>';
  const wireHome = () => stage.querySelectorAll('[data-home]').forEach(b => { b.onclick = home; });

  function result(v) {
    const pack = state.pack, n = state.log.length, wrong = state.log.filter(l => l.key !== null && l.key !== pack.correct(l.q));
    const who = demo ? 'This student' : 'You';
    if (v.type === 'rule') {
      const ev = B.evidence(state, v.rule);
      go(`<p class="soft">Found after ${n} questions</p>
        <p class="found"><mark>${v.rule.name}</mark></p>
        <p>${ev.length === wrong.length ? `${ev.length === 2 ? 'Both' : `All ${ev.length}`} wrong answers match` : `${ev.length} of ${wrong.length} wrong answers match`} what this rule would give. That points to a consistent method, not carelessness.</p>
        ${answersTable(ev, pack, v.rule)}
        <div class="block"><h2>Where the rule breaks</h2><div class="sheet">${picture(pack, v.rule)}</div>
        <p style="margin-top:16px">${v.rule.clash}</p></div>
        <div class="block"><h2>What works instead</h2><p>${pack.repair}</p></div>
        <div class="row">${demo ? '' : '<button class="btn" type="button" id="retry">Try 3 new questions</button>'}${again}</div>`);
      if ($('retry')) $('retry').onclick = () => { retry = { qs: B.recheck(state, v.rule), keys: [], i: 0 }; ask(retry.qs[0]); };
    } else if (v.type === 'correct') {
      go(`<p class="soft">Finished after ${n} questions</p><p class="found">No faulty rule found</p>
        <p>${wrong.length ? `${who} missed ${wrong.length}, but the pattern looks like a slip and not a wrong method.` : `${who} got every answered question right, including ones chosen to expose common faulty rules.`} This checks ${pack.rules.length} known faulty rules, so a rarer mix-up could still be missed.</p>
        ${wrong.length ? answersTable(wrong, pack) : ''}<div class="row">${again}</div>`);
    } else {
      go(`<p class="soft">Finished after ${n} questions</p><p class="found">${v.type === 'other' ? 'A pattern this tool doesn’t know' : 'Not enough to say'}</p>
        <p>${v.type === 'other' ? 'These answers don’t fit any faulty rule on the list, so Bug Finder won’t guess.' : 'The answers don’t point clearly to one rule, so Bug Finder won’t guess.'} ${demo ? 'A teacher could ask the student to talk through one of these.' : 'Try explaining one of these out loud to a teacher or a friend.'}</p>
        ${wrong.length ? answersTable(wrong, pack) : ''}<div class="block"><h2>The method that works</h2><p>${pack.repair}</p></div><div class="row">${again}</div>`);
    }
    wireHome();
  }

  function retryResult() {
    const pack = state.pack, rule = found.rule, items = retry.qs.map((q, i) => ({ q, key: retry.keys[i] }));
    const right = items.filter(l => l.key === pack.correct(l.q)).length, old = items.filter(l => l.key === rule.predict(l.q)).length;
    const head = right === items.length ? 'The old rule is gone from these answers' : old ? 'The old rule is still showing up' : 'You’ve moved off the old rule';
    const text = right === items.length ? 'You got all 3 right, on questions where the old rule would have failed every time. Try again tomorrow to see if it sticks.'
      : old ? `${old} of 3 answers still match the old rule. Look at the example again and compare each step with yours.`
      : `${right} of 3 are right, and none match the old rule. Check the steps on the ones you missed.`;
    go(`<p class="soft">${pack.title}</p><p class="found">${head}</p><p>${text}</p>${answersTable(items, pack, rule)}
      <div class="row">${right < items.length ? '<button class="btn" type="button" id="back">See the example again</button>' : ''}${again}</div>`);
    if ($('back')) $('back').onclick = () => { retry = null; result(found); };
    wireHome();
  }

  toggle.onchange = drawThinking;
  $('home').onclick = home;
  home();
})();
