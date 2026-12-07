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
  function cellState(ch, step, kind) {
    if (ch === 'dev') return step >= 1 ? 'applied' : 'none';
    if (ch === 'test') return step >= 2 ? 'applied' : 'none';
    if (kind === 'seed') return 'na';
    return step >= 5 ? 'applied' : step >= 4 ? 'validated' : step >= 3 ? 'proposed' : 'none';
  }
  const PREFIX = { dev: 'dev_', test: 'test_', prod: 'prod_' };

  function flow() {
    const { step } = S.flow, kind = kindOf();
    const cards = CH.map((ch) => {
      const st = cellState(ch, step, kind);
      return `<div class="lb ${ch} ${st}">
        <div class="lb-h"><b>${t('lb.' + ch)}</b><span class="db">${t('db.' + ch)}</span></div>
        <code class="mig ${st === 'none' || st === 'na' ? 'ghost' : ''}">${esc(PREFIX[ch] + t('fl.mig.' + kind))}</code>
        <span class="stt ${st}">${t('st.' + st)}</span>
      </div>`;
    }).join('');
    const strip = [1, 2, 3, 4, 5].map((n) => btn('flow-go', `<span class="n">${n}</span>${t('fl.b.' + n)}`, { id: n, on: step === n, cls: 'stp ' + (step >= n ? 'seen' : '') })).join('');
    const seed = kind === 'seed' && step >= 3 ? '.seed' : '';
    const info = step === 0
      ? `<div class="say"><span class="who none">${t('fl.s0.who')}</span><div class="stack" style="gap:2px"><b>${t('fl.s0.title')}</b><p class="small dim">${t('fl.s0')}</p></div></div>`
      : `<div class="say"><span class="who ${WHO[step - 1]}">${t('who.' + WHO[step - 1])}</span><div class="stack" style="gap:2px"><b>${t(`fl.s${step}.title${kind === 'seed' && step === 5 ? '.seed' : ''}`)}</b><p class="small dim">${t(`fl.s${step}${seed}`)}</p></div></div>`;
    const kinds = DECK.scenario() === 'data'
      ? `<div class="srow"><span class="xs dim">${t('fl.kind')}</span>${btn('flow-kind', t('fl.kind.fix'), { id: 'fix', on: kind === 'fix', cls: 'tog' })}${btn('flow-kind', t('fl.kind.seed'), { id: 'seed', on: kind === 'seed', cls: 'tog' })}</div>` : '';
    return `<div class="flowsim">
      <div class="sbar"><div class="chg"><span class="lbl">${t('fl.chg')}</span><b>${t('fl.chg.' + kind)}</b></div>${kinds}</div>
      <div class="stp-row">${strip}</div>
      <div class="lbs">${cards}</div>
      ${info}
      <div class="srow">${btn('flow-prev', '← ' + t('sim.prev'), { off: step === 0 })}${btn('flow-next', t('sim.next') + ' →', { off: step === LAST, cls: 'go' + (step < LAST ? ' next' : '') })}${resetBtn('flow-reset')}</div>
    </div>`;
  }

  // ---------- slide 8: five gates, one mistake at a time ----------
  const STAGES = [
    { id: 'pr1', gates: ['g2', 'g3'] },
    { id: 'test', gates: ['g3'] },
    { id: 'pr2', gates: ['g3', 'rv'] },
    { id: 'rel', gates: ['g1', 'g4'] },
    { id: 'prod', gates: ['g5'] },
  ];
  const FAULTS = [['none', null], ['nomig', ['pr1', 'g2']], ['broken', ['pr1', 'g3']], ['seedprod', ['pr2', 'rv']], ['noprod', ['rel', 'g1']], ['drift', ['rel', 'g4']], ['manual', ['prod', 'g5']]];

  function gates() {
    const f = S.gates.fault, hit = (FAULTS.find(([id]) => id === f) || [])[1];
    const si = hit ? STAGES.findIndex((s) => s.id === hit[0]) : -1;
    const cols = STAGES.map((st, i) => {
      const chips = st.gates.map((g) => {
        let state = 'pass';
        if (hit) {
          if (i > si) state = 'skip';
          else if (i === si) { const gi = st.gates.indexOf(g), hi = st.gates.indexOf(hit[1]); state = gi < hi ? 'pass' : gi === hi ? 'fail' : 'skip'; }
        }
        const icon = { pass: '✓', fail: '✕', skip: '·' }[state];
        return `<div class="gt ${state} ${g === 'g4' ? 'opt' : ''} ${g === 'rv' ? 'human' : ''}"><i>${icon}</i><span>${t('g.' + g + '.short')}</span></div>`;
      }).join('');
      return `<div class="pcol ${hit && i === si ? 'hit' : ''} ${hit && i > si ? 'later' : ''}"><div class="ph"><span class="n">${i + 1}</span><b>${t('stg.' + st.id)}</b></div><p class="xs dim">${t('stg.' + st.id + '.d')}</p><div class="gts">${chips}</div></div>`;
    }).join('<span class="parr" aria-hidden="true">›</span>');
    const faults = FAULTS.map(([id]) => btn('gate-pick', esc(t('fault.' + id)), { id, on: f === id, cls: 'opt' + (id === 'none' ? ' okopt' : '') })).join('');
    const res = !hit
      ? `<div class="gres ok"><b>${t('gr.none.title')}</b><p class="small">${t('gr.none')}</p></div>`
      : `<div class="gres ${hit[1] === 'rv' ? 'human' : 'caught'}"><b>${hit[1] === 'rv' ? t('gr.human.title') : fmt(t('gr.caught.title'), { g: t('g.' + hit[1]) })}</b><p class="small">${t('fault.' + f + '.res')}</p><p class="xs dim"><b>${t('gr.fix')}</b> ${t('fault.' + f + '.fix')}</p></div>`;
    return `<div class="gatesim">
      <div class="gl"><span class="lbl">${t('gr.pick')}</span><div class="stack" style="gap:6px">${faults}</div>${resetBtn('gate-reset')}</div>
      <div class="gr"><div class="pipe">${cols}</div>${res}</div>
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
    if (name === 'flow-go') S.flow.step = +d.id;
    else if (name === 'flow-next') S.flow.step = Math.min(LAST, S.flow.step + 1);
    else if (name === 'flow-prev') S.flow.step = Math.max(0, S.flow.step - 1);
    else if (name === 'flow-kind') S.flow.kind = d.id;
    else if (name === 'flow-reset') S.flow = fresh().flow;
    else if (name === 'gate-pick') S.gates.fault = d.id;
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
