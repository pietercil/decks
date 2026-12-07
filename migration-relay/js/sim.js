// The three interactive parts of the deck, all small simulations (no real database, no real pipeline):
//  - flow:  slide 5, follow one change through the branches and see which migration project gets what, and where it runs;
//  - gates: slide 8, inject a mistake and see which gate in the pipeline catches it (and which mistake no gate catches);
//  - quiz:  slide 9, "in which migration project does this belong?".
// Rendering never changes state, so the overview, handout and PDF simply show the starting position.
// All visible text comes from i18n; names of migrations and commands are never translated.
(function () {
  const t = (k) => DECK.t(k);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const fmt = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => (o[k] != null ? o[k] : ''));

  const fresh = () => ({
    flow: { step: 0, kind: 'fix' },
    gates: { fault: 'none' },
    quiz: { i: 0, sel: [], checked: false, score: 0, done: false },
  });
  let S = fresh();

  const btn = (act, label, o = {}) => `<button class="sbtn ${o.cls || ''}" data-act="${act}" ${o.id != null ? `data-id="${esc(o.id)}"` : ''} ${o.off ? 'disabled' : ''} ${o.on != null ? `aria-pressed="${!!o.on}"` : ''}>${label}</button>`;
  const resetBtn = (act) => btn(act, '↺ ' + t('sim.reset'), { cls: 'ghost' });
  const CH = ['dev', 'test', 'prod'];

  // ---------- slide 5: one change, one bron ----------
  const LAST = 5;
  const WHO = ['dev', 'ci', 'ci', 'human', 'pipeline'];
  // The kind of change follows the scenario: a schema change, or (in the data scenario) a real correction or test data.
  const kindOf = () => (DECK.scenario() === 'schema' ? 'schema' : S.flow.kind === 'seed' ? 'seed' : 'fix');
  // The baton only travels when the change is fresh, and never for print or reduced motion.
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('print');
  const fresh_ = (at) => !!at && Date.now() - at < 1200 && !calm();

  function flow() {
    const { step } = S.flow, kind = kindOf();
    const strip = [1, 2, 3, 4, 5].map((n) => btn('flow-go', '<span class="n">' + n + '</span>' + t('fl.b.' + n), { id: n, on: step === n, cls: 'stp ' + (step >= n ? 'seen' : '') })).join('');
    const seed = kind === 'seed' && step >= 3 ? '.seed' : '';
    const info = step === 0
      ? `<div class="say"><span class="who none">${t('fl.s0.who')}</span><div class="stack" style="gap:2px"><b>${t('fl.s0.title')}</b><p class="small dim">${t('fl.s0')}</p></div></div>`
      : `<div class="say"><span class="who ${WHO[step - 1]}">${t('who.' + WHO[step - 1])}</span><div class="stack" style="gap:2px"><b>${t(`fl.s${step}.title${kind === 'seed' && step === 5 ? '.seed' : ''}`)}</b><p class="small dim">${t(`fl.s${step}${seed}`)}</p></div></div>`;
    const kinds = DECK.scenario() === 'data'
      ? `<div class="srow"><span class="xs dim">${t('fl.kind')}</span>${btn('flow-kind', t('fl.kind.fix'), { id: 'fix', on: kind === 'fix', cls: 'tog' })}${btn('flow-kind', t('fl.kind.seed'), { id: 'seed', on: kind === 'seed', cls: 'tog' })}</div>` : '';
    // what the map shows has "arrived" after each step: 1 Dev, 2 Test, 3-4 PR 2 proposed/validated, 5 released
    const reach = [0, 1, 2, 3, 4, 5][step];
    const map = DECK.map.render({ mode: 'flow', step, kind, reach, anim: step >= 1 && fresh_(S.flow.at), prod: step >= 5 && kind !== 'seed' });
    return `<div class="flowsim">
      <div class="sbar"><div class="chg"><span class="lbl">${t('fl.chg')}</span><b>${t('fl.chg.' + kind)}</b></div>${kinds}</div>
      <div class="mapwrap">${map}</div>
      <div class="stp-row">${strip}<span class="stp-act">${btn('flow-next', t('sim.next') + ' →', { off: step === LAST, cls: 'go' + (step < LAST ? ' next' : '') })}${resetBtn('flow-reset')}</span></div>
      ${info}
    </div>`;
  }

  // ---------- slide 8: five gates, one mistake at a time ----------
  const FAULTS = [['none', null], ['nomig', 'pr1:g2'], ['broken', 'pr1:g3'], ['seedprod', 'pr2:rv'], ['noprod', 'rel:g1'], ['drift', 'rel:g4'], ['manual', 'prod:g5']];
  // The order the change meets the gates in: Test deploy, PR 1, PR 2, release, production.
  const ORDER = ['test:g3', 'pr1:g2', 'pr1:g3', 'pr2:g3', 'pr2:rv', 'rel:g1', 'rel:g4', 'prod:g5'];
  const LEGEND = ['g1', 'g2', 'g3', 'g4', 'g5', 'rv'];

  function gates() {
    const f = S.gates.fault, hit = (FAULTS.find(([id]) => id === f) || [])[1] || null;
    const hi = hit ? ORDER.indexOf(hit) : -1;
    const states = {};
    ORDER.forEach((k, i) => { states[k] = hi < 0 || i < hi ? 'pass' : i === hi ? 'fail' : 'skip'; });
    const hg = hit ? hit.split(':')[1] : null;
    const map = DECK.map.render({ mode: 'gates', states, hit, reach: 5, prod: hi < 0, anim: fresh_(S.gates.at) });
    const legend = LEGEND.map((g) => `<span class="gl-i ${g === hg ? 'hit' : ''} ${g === 'g4' ? 'opt' : ''}"><i class="gl-n">${g === 'rv' ? '<svg viewBox="-8 -8 16 16" width="14" height="14"><circle cy="-3.5" r="3.4"/><path d="M-6.5 7.5a6.5 6.5 0 0 1 13 0z"/></svg>' : g.slice(1)}</i>${t('g.' + g + '.short')}</span>`).join('');
    const faults = FAULTS.map(([id]) => btn('gate-pick', esc(t('fault.' + id)), { id, on: f === id, cls: 'opt' + (id === 'none' ? ' okopt' : '') })).join('');
    const res = !hit
      ? `<div class="gres ok"><b>${t('gr.none.title')}</b><p class="small">${t('gr.none')}</p></div>`
      : `<div class="gres ${hg === 'rv' ? 'human' : 'caught'}"><b>${hg === 'rv' ? t('gr.human.title') : fmt(t('gr.caught.title'), { g: t('g.' + hg) })}</b><p class="small">${t('fault.' + f + '.res')}</p><p class="xs dim"><b>${t('gr.fix')}</b> ${t('fault.' + f + '.fix')}</p></div>`;
    return `<div class="gatesim">
      <div class="gl"><span class="lbl">${t('gr.pick')}</span><div class="stack" style="gap:6px">${faults}</div>${resetBtn('gate-reset')}</div>
      <div class="gr"><div class="mapwrap">${map}</div><div class="glegend">${legend}</div>${res}</div>
    </div>`;
  }

  // ---------- slide 9: the quiz ----------
  const QUIZ = [['col', ['dev', 'test', 'prod']], ['demo', ['dev', 'test']], ['fix', ['dev', 'test', 'prod']], ['seq', ['test']], ['ref', ['dev', 'test', 'prod']], ['dbg', ['dev']]];
  const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

  function quiz() {
    const q = S.quiz;
    if (q.done) {
      return `<div class="quizsim"><div class="qcard done"><span class="lbl">${t('quiz.done')}</span><h3>${fmt(t('quiz.score'), { n: q.score, m: QUIZ.length })}</h3><p class="small dim">${t('quiz.rule')}</p><div class="srow">${resetBtn('quiz-reset')}</div></div></div>`;
    }
    const [id, ans] = QUIZ[q.i];
    const ok = q.checked && sameSet(q.sel, ans);
    const opts = CH.map((ch) => `<button class="sbtn pick ${ch} ${q.sel.includes(ch) ? 'on' : ''} ${q.checked ? (ans.includes(ch) ? 'right' : q.sel.includes(ch) ? 'wrong' : '') : ''}" data-act="quiz-toggle" data-id="${ch}" aria-pressed="${q.sel.includes(ch)}" ${q.checked ? 'disabled' : ''}>${t('lb.' + ch)}</button>`).join('');
    const fb = q.checked
      ? `<div class="gres ${ok ? 'ok' : 'caught'}"><b>${ok ? t('quiz.ok') : t('quiz.no')}</b><p class="small">${t(`quiz.q.${id}.why`)}</p></div>`
      : `<p class="xs dim">${t('quiz.hint')}</p>`;
    return `<div class="quizsim"><div class="qcard">
      <div class="sbar"><span class="lbl">${fmt(t('quiz.n'), { n: q.i + 1, m: QUIZ.length })}</span>${resetBtn('quiz-reset')}</div>
      <h3>${t(`quiz.q.${id}`)}</h3>
      <div class="picks">${opts}</div>
      ${fb}
      <div class="srow">${q.checked ? btn('quiz-next', (q.i === QUIZ.length - 1 ? t('quiz.finish') : t('quiz.nextq')) + ' →', { cls: 'go next' }) : btn('quiz-check', t('quiz.check'), { cls: 'go', off: !q.sel.length })}</div>
    </div></div>`;
  }

  // ---------- actions ----------
  function act(name, d) {
    const now = Date.now();
    if (name === 'flow-go') { S.flow.step = +d.id; S.flow.at = now; }
    else if (name === 'flow-next') { S.flow.step = Math.min(LAST, S.flow.step + 1); S.flow.at = now; }
    else if (name === 'flow-prev') S.flow.step = Math.max(0, S.flow.step - 1);
    else if (name === 'flow-kind') S.flow.kind = d.id;
    else if (name === 'flow-reset') S.flow = fresh().flow;
    else if (name === 'gate-pick') { S.gates.fault = d.id; S.gates.at = now; }
    else if (name === 'gate-reset') S.gates = fresh().gates;
    else if (name === 'quiz-toggle') { const q = S.quiz; if (!q.checked) q.sel = q.sel.includes(d.id) ? q.sel.filter((x) => x !== d.id) : [...q.sel, d.id]; }
    else if (name === 'quiz-check') { const q = S.quiz; if (q.sel.length && !q.checked) { q.checked = true; if (sameSet(q.sel, QUIZ[q.i][1])) q.score++; } }
    else if (name === 'quiz-next') { const q = S.quiz; if (q.i === QUIZ.length - 1) q.done = true; else { q.i++; q.sel = []; q.checked = false; } }
    else if (name === 'quiz-reset') S.quiz = fresh().quiz;
  }

  DECK.act = act;
  DECK.sim = { flow, gates, quiz, reset: () => { S = fresh(); } };
  // Presenter view and audience window are separate pages: the engine passes this state between them.
  DECK.getState = () => JSON.stringify(S);
  DECK.setState = (json) => { try { S = Object.assign(fresh(), JSON.parse(json) || {}); } catch (e) { /* ignore a broken message */ } };
})();
