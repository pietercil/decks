// Slide definitions. All visible text comes from i18n via t(); commands, branch names and file names stay untranslated.
// The thread: one model, three logbooks. Every environment keeps its own log of what happened to its database (a migration
// project); you write a change once, CI derives the throwaway one (Test), and a human confirms the one that cannot be undone
// (Production). Five gates in the pipeline catch the mistakes a person would otherwise have to remember.
// Slides 5, 8 and 9 are interactive: DECK.sim (js/sim.js) holds their small simulations.
(function () {
  const t = (k) => DECK.t(k);
  const { logo, mark, term, eyebrow, head, li } = DECK.h;
  DECK.id = 'migration-relay';

  // ---------- chapters (minutes = time budget; the reference part is not presented) ----------
  DECK.chapters = [
    { id: 'why', min: 1 },
    { id: 'model', min: 5 },
    { id: 'enforce', min: 3 },
    { id: 'wrap', min: 1 },
    { id: 'ref', min: 0 },
  ];

  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const CH = ['dev', 'test', 'prod'];

  // The scenario switch, shown on the slides where it matters (the ☰ menu has it too).
  const switcher = () => `
    <div class="switch" role="group" aria-label="${t('menu.scenario')}">
      ${DECK.scenarios.map((v) => `<button class="${DECK.scenario() === v ? 'on' : ''}" data-cmd="scenario-${v}">${t('cmd.scenario-' + v)}</button>`).join('')}
    </div>`;
  const headRow = (s, withSwitch) => `
    <div class="row headrow">
      <div class="stack" style="gap:8px">${eyebrow(s)}<h2>${t(s.id + '.title')}</h2></div>
      ${withSwitch ? switcher() : ''}
    </div>`;

  // Interactive slides share one frame: the live simulation and one closing remark.
  // The download of the agreements (a plain markdown file next to the deck); on paper it is just the file name.
  const dl = () => document.body.classList.contains('print')
    ? `<p class="xs dim">${t('dl.label')}: <code>${t('dl.file')}</code></p>`
    : `<a class="dl" href="${t('dl.file')}" download><span aria-hidden="true">↓</span> ${t('dl.label')} <code>${t('dl.file')}</code></a><span class="xs dim">${t('dl.hint')}</span>`;

  const simSlide = (kind, withSwitch) => (s) => `
    ${headRow(s, withSwitch)}
    <div class="fill" data-live="sim">${DECK.sim[kind]()}</div>
    <div class="callout sm" data-f="1"><p>${t(s.id + '.punch')}</p></div>`;

  // Title slide decoration: three logbook lanes with entries that line up across the environments.
  const logs = () => `
    <svg class="logs" viewBox="0 0 640 700" aria-hidden="true">
      ${CH.map((ch, i) => `<g class="lg ${ch}" transform="translate(${70 + i * 200} 0)">
        <rect class="sp" x="0" y="40" width="150" height="620" rx="6"/>
        ${[0, 1, 2, 3, 4, 5].map((r) => `<rect class="ln ${r > 3 - i ? 'dim' : ''}" x="18" y="${80 + r * 92}" width="${[114, 90, 114, 70, 100, 84][r]}" height="14" rx="3"/>`).join('')}
      </g>`).join('')}
      <path class="sync" d="M145 150 H345 M345 150 H545" />
    </svg>`;

  const plain = (h) => h.replace(/<[^>]+>/g, '').replace(/[^\p{L}\p{N} /]/gu, '').trim().toLowerCase();

  DECK.slides = [
    // ===== Why =====
    { id: 'title', ch: 'why', stage: 'analysis', dark: true, render: () => `
      ${logs()}
      ${logo(44)}
      <div class="kicker" style="margin-top:100px">${t('title.kicker')}</div>
      <h1>${t('title.h1')}</h1>
      <p class="lead" style="max-width:900px">${t('title.sub')}</p>
      <div class="row mt-auto" style="gap:10px">
        ${['a', 'b', 'c'].map((k) => `<span class="tag neon">${t('title.' + k)}</span>`).join('<span class="faint">·</span>')}
      </div>` },

    { id: 'question', ch: 'why', stage: 'analysis', render: (s) => `
      ${head(s)}
      <p class="lead">${t('question.lead')}</p>
      <div class="qgrid fill">
        <div class="qrow qhead"><span></span>${[1, 2, 3].map((c) => `<b>${t('question.c' + c)}</b>`).join('')}</div>
        ${CH.map((ch, i) => `
          <div class="qrow qe ${ch}" data-f="${i + 1}">
            <span class="qenv"><b>${t('lb.' + ch)}</b><i>${t('db.' + ch)}</i></span>
            ${[1, 2, 3].map(() => '<span class="qcell" aria-label="?">?</span>').join('')}
          </div>`).join('')}
      </div>
      <div class="callout" data-f="4"><p>${t('question.punch')}</p></div>` },

    // ===== The model =====
    { id: 'logbooks', ch: 'model', stage: 'planning', render: (s) => `
      ${head(s)}
      <p class="lead">${t('logbooks.lead')}</p>
      <div class="grid g3 fill">
        ${CH.map((ch, i) => `
          <div class="panel top env ${ch}" data-f="${i + 1}">
            <span class="label">${t('logbooks.' + ch + '.is')}</span>
            <h3>${term('migration-project', t('lb.' + ch))}</h3>
            <span class="envtag ${ch}">${t('logbooks.' + ch + '.risk')}</span>
            <p class="small">${t('logbooks.' + ch + '.d')}</p>
            <div class="holds"><span class="label ok">${t('logbooks.holds')}</span><p class="xs">${t('logbooks.' + ch + '.has')}</p></div>
            <div class="holds"><span class="label bad">${t('logbooks.never')}</span><p class="xs">${t('logbooks.' + ch + '.not')}</p></div>
          </div>`).join('')}
      </div>
      <div class="callout" data-f="4"><p>${t('logbooks.punch')}</p></div>` },

    { id: 'branches', ch: 'model', stage: 'planning', render: (s) => `
      ${head(s)}
      <p class="lead">${t('branches.lead')}</p>
      <div class="mapwrap">${DECK.map.render({ mode: 'static' })}</div>
      <div class="maplegend"><span class="xs dim">${t('map.legend.hint')}</span>${term('staging', t('map.lane.stg'))}${term('integration-branch', t('map.lane.int'))}${term('pull-request', 'pull request')}${term('gate', t('term.gate.name'))}</div>
      <div class="callout" data-f="5"><p>${t('branches.punch')}</p></div>` },

    { id: 'flow', ch: 'model', stage: 'planning', cls: 'simslide', render: simSlide('flow', true) },

    { id: 'test', ch: 'model', stage: 'planning', render: (s) => `
      ${head(s)}
      <div class="grid fill" style="grid-template-columns:1.1fr 1fr;gap:34px">
        <div class="stack" style="gap:12px">
          ${[1, 2, 3].map((i) => `
            <div class="dstep" data-f="${i}"><span class="n">${i}</span><div class="stack" style="gap:2px"><b>${t('test.s' + i)}</b><p class="xs dim">${t('test.s' + i + '.d')}</p></div></div>`).join('')}
        </div>
        <div class="stack" style="gap:14px" data-f="4">
          <span class="label">${t('test.gen')}</span>
          <div class="file"><div class="fname"><span>${t('test.file')}</span><span>${t('test.auto')}</span></div><pre>${esc(t('test.code'))}</pre></div>
          <p class="small dim">${t('test.why')}</p>
        </div>
      </div>
      <div class="callout" data-f="5"><p>${t('test.punch')}</p></div>` },

    { id: 'production', ch: 'model', stage: 'planning', render: (s) => `
      ${head(s)}
      <p class="lead">${t('production.lead')}</p>
      <div class="pflow fill">
        ${[1, 2, 3, 4].map((i) => `
          ${i > 1 ? '<span class="arr" aria-hidden="true">→</span>' : ''}
          <div class="pstep ${i === 3 ? 'human' : ''}" data-f="${i}">
            <span class="n">${i}</span>
            <span class="who ${['ci', 'ci', 'human', 'ci'][i - 1]}">${t('who.' + ['ci', 'ci', 'human', 'ci'][i - 1])}</span>
            <b>${t('production.s' + i)}</b>
            <p class="xs dim">${t('production.s' + i + '.d')}</p>
          </div>`).join('')}
      </div>
      <div class="never" data-f="5"><span class="label bad">${t('production.never')}</span>
        <ul class="clean small">${li(['production.n1', 'production.n2'])}</ul></div>
      <div class="callout" data-f="6"><p>${t('production.punch')}</p></div>` },

    // ===== Enforce (interactive) =====
    { id: 'gates', ch: 'enforce', stage: 'development', cls: 'simslide', render: simSlide('gates', false) },
    { id: 'quiz', ch: 'enforce', stage: 'development', cls: 'simslide', render: simSlide('quiz', false) },

    // ===== Wrap =====
    { id: 'closing', ch: 'wrap', stage: 'core', dark: true, render: () => `
      ${logs()}
      ${logo(40)}
      <div class="kicker" style="margin-top:70px">${t('closing.kicker')}</div>
      <h2 style="font-size:70px;max-width:1000px">${t('closing.h')}</h2>
      <div class="trysteps" style="max-width:1000px">
        ${[1, 2, 3, 4].map((i) => `<div class="r" data-f="${i}"><span class="n">${i}</span><div class="stack" style="gap:2px"><b>${t('closing.s' + i)}</b><p class="xs dim">${t('closing.s' + i + '.d')}</p></div></div>`).join('')}
      </div>
      <div class="dlrow">${dl()}</div>` },

    // ===== Reference (not presented; the manual) =====
    { id: 'r-checklist', ch: 'ref', stage: 'core', render: (s) => `
      ${eyebrow(s)}<h2 style="font-size:40px">${t('r-checklist.title')}</h2>
      <p class="lead" style="font-size:24px">${t('r-checklist.lead')}</p>
      <div class="grid fill" style="grid-template-columns:1fr 1fr;gap:16px 30px;align-content:start">
        ${[1, 2, 3, 4].map((i) => `<div class="fact"><span class="ck" aria-hidden="true">☐</span><div class="stack" style="gap:2px"><b>${t('r-checklist.c' + i)}</b><p class="xs dim">${t('r-checklist.c' + i + '.d')}</p></div></div>`).join('')}
      </div>
      <p class="xs faint">${t('r-checklist.note')}</p>` },

    { id: 'r-gates', ch: 'ref', stage: 'core', render: (s) => `
      ${eyebrow(s)}<h2 style="font-size:40px">${t('r-gates.title')}</h2>
      <div class="xtable gt-table fill">
        <div class="th">${t('r-gates.gate')}</div><div class="th">${t('r-gates.checks')}</div><div class="th">${t('r-gates.runs')}</div><div class="th">${t('r-gates.catches')}</div><div class="th">${t('r-gates.fix')}</div>
        ${['g1', 'g2', 'g3', 'g4', 'g5'].map((g) => `
          <div class="th-say"><b>${t('g.' + g)}</b></div>
          <div class="dim">${t('r-gates.' + g + '.checks')}</div>
          <div class="dim">${t('r-gates.' + g + '.runs')}</div>
          <div class="dim">${t('r-gates.' + g + '.catches')}</div>
          <div class="dim">${t('r-gates.' + g + '.fix')}</div>`).join('')}
      </div>
      <p class="xs faint">${t('r-gates.note')}</p>` },

    { id: 'r-setup', ch: 'ref', stage: 'core', render: (s) => `
      ${eyebrow(s)}<h2 style="font-size:40px">${t('r-setup.title')}</h2>
      <p class="lead" style="font-size:24px">${t('r-setup.lead')}</p>
      <div class="grid fill" style="grid-template-columns:repeat(3,1fr);gap:26px;align-content:start">
        ${[1, 2, 3].map((i) => `<div class="panel top"><span class="n">${i}</span><h3>${t('r-setup.s' + i)}</h3><p class="small dim">${t('r-setup.s' + i + '.d')}</p></div>`).join('')}
      </div>
      <p class="xs faint">${t('r-setup.note')}</p>
      <div class="dlrow">${dl()}</div>` },

    { id: 'r-tool', ch: 'ref', stage: 'core', render: (s) => `
      ${eyebrow(s)}<h2 style="font-size:40px">${t('r-tool.title')}</h2>
      <p class="lead" style="font-size:24px">${t('r-tool.lead')}</p>
      <div class="xtable tool fill">
        <div class="th">${t('r-tool.concept')}</div><div class="th">${t('r-tool.cmd')}</div><div class="th">${t('r-tool.note')}</div>
        ${['pending', 'apply', 'script', 'project'].map((k) => `
          <div class="th-say"><b>${t('r-tool.' + k)}</b></div>
          <div><code>${esc(t('r-tool.' + k + '.cmd'))}</code></div>
          <div class="dim">${t('r-tool.' + k + '.note')}</div>`).join('')}
      </div>` },

    { id: 'gloss', ch: 'ref', stage: 'core', render: (s) => {
      const ids = Object.keys(DECK.terms).sort((a, b) => plain(t('term.' + a + '.name')).localeCompare(plain(t('term.' + b + '.name'))));
      return `${eyebrow(s)}<h2 style="font-size:40px">${t('gloss.title')}</h2>
        <div class="gloss fill" style="grid-template-columns:repeat(3,1fr);gap:14px 32px">${ids.map((k) => `
          <div class="g"><b>${term(k)}</b><p>${t('term.' + k + '.def')}</p></div>`).join('')}</div>`;
    } },

    { id: 'sources', ch: 'ref', stage: 'core', render: (s) => `
      ${head(s)}
      <div class="grid g2 fill">
        <div class="stack" style="gap:16px">
          ${[['learn.microsoft.com · EF Core migrations', 'https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/', 'src.ef'],
             ['martinfowler.com · Evolutionary Database Design', 'https://martinfowler.com/articles/evodb.html', 'src.evodb'],
             ['martinfowler.com · Branching patterns', 'https://martinfowler.com/articles/branching-patterns.html', 'src.branching'],
             ['martinfowler.com · Deployment pipeline', 'https://martinfowler.com/bliki/DeploymentPipeline.html', 'src.pipeline'],
             ['atlassian.com · Gitflow workflow', 'https://www.atlassian.com/git/tutorials/comparing-workflows/gitflow-workflow', 'src.gitflow']].map(([label, url, k]) => `
            <div class="stack" style="gap:2px"><a class="mono small" href="${url}" target="_blank" rel="noopener" style="color:var(--brand-ink)">${label}</a><p class="xs dim">${t(k)}</p></div>`).join('')}
          <p class="xs faint">${t('src.invented')}</p>
        </div>
        <div class="stack" style="gap:12px">
          <span class="label">${t('src.keys')}</span>
          <div class="cmds">${DECK.cmdButtons(['all', 'theme', 'overview', 'presenter', 'pdf', 'pdfnotes', ...DECK.scenarios.map((v) => 'scenario-' + v)])}</div>
          <p class="xs dim">${t('src.keysd')}</p>
        </div>
      </div>` },
  ];
})();
