// The branch map: one SVG that comes back on three slides (4: the branches, 5: a change travels over them, 8: the gates).
// Lanes run left to right in time. From top to bottom: the integration branch, the feature branches, staging, master.
// Databases sit at the right; a dashed "apply" line leads from the commit that runs a migration to its database.
// A baton (the change) rides the lanes; gates are numbered barriers standing on the line where they run.
// Everything is drawn from the geometry below, so the baton route and the gate positions always agree with the picture.
(function () {
  const t = (k) => DECK.t(k);
  const Y = { int: 40, fy: 85, fx: 125, mig: 165, stg: 205, mst: 290 };
  const DB_X = 1140, LINK_X = 1100;

  // ---------- geometry ----------
  const link = (x1, y1, x2, y2) => { const m = (x1 + x2) / 2; return [x1, y1, m, y1, m, y2, x2, y2]; };
  const bez = (p, u) => { const v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u; return [a * p[0] + b * p[2] + c * p[4] + d * p[6], a * p[1] + b * p[3] + c * p[5] + d * p[7]]; };
  const dOf = (p) => `M${p[0]} ${p[1]}C${p[2]} ${p[3]} ${p[4]} ${p[5]} ${p[6]} ${p[7]}`;
  const sample = (p, n = 24) => Array.from({ length: n + 1 }, (_, i) => bez(p, i / n));
  const row = (x1, x2, y, step = 10) => { const a = []; for (let x = x1; x < x2; x += step) a.push([x, y]); a.push([x2, y]); return a; };

  const LK = {
    fxOut: link(150, Y.stg, 210, Y.fx),      // feature/x branches off staging
    intOut: link(215, Y.stg, 270, Y.int),    // the integration branch branches off staging
    fxInt: link(450, Y.fx, 560, Y.int),      // feature/x merges into the integration branch
    fyInt: link(500, Y.fy, 630, Y.int),      // so does the ghost feature/y
    pr1: link(500, Y.fx, 660, Y.stg),        // PR 1: feature/x merges into staging
    migOut: link(700, Y.stg, 750, Y.mig),    // CI branches migrations/x off staging
    migIn: link(810, Y.mig, 890, Y.stg),     // PR 2: migrations/x merges into staging
    rel: link(920, Y.stg, 1010, Y.mst),      // release PR: staging merges into master
  };
  const ARC1 = [630, 40, 645, 40, 650, 14, 675, 14], ARC2 = [1040, 14, 1075, 14, 1085, 40, 1100, 40];
  const ARC_D = `M630 40C645 40 650 14 675 14H1040C1075 14 1085 40 1100 40`;

  // The five legs of the journey, as polylines (the baton rides these).
  const P = {
    1: [...sample(LK.fxOut), ...row(210, 430, Y.fx)],
    2: [...row(430, 450, Y.fx), ...sample(LK.fxInt), ...row(560, 630, Y.int), ...sample(ARC1, 10), ...row(675, 1040, 14), ...sample(ARC2, 10)],
    3: [...row(430, 500, Y.fx), ...sample(LK.pr1)],
    4: [...row(660, 700, Y.stg), ...sample(LK.migOut), ...row(750, 810, Y.mig), ...sample(LK.migIn)],
    5: [...row(890, 920, Y.stg), ...sample(LK.rel), ...row(1010, LINK_X, Y.mst)],
  };
  const cumOf = (pts) => { let l = 0; return pts.map((p, i) => { if (i) l += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); return l; }); };
  const route = (pts) => ({ pts, cum: cumOf(pts) });
  const FLOW_LEG = { 1: route(P[1]), 2: route(P[2]), 3: route(P[3]), 4: route(P[4]), 5: route(P[5]) };
  // In the gates simulation the change goes feature -> Test -> PR 1 -> PR 2 -> release as four legs.
  const GATE_LEG = [route([...P[1], ...P[2]]), FLOW_LEG[3], FLOW_LEG[4], FLOW_LEG[5]];

  // Gates: where they stand, and on which leg of the gates journey.
  const GATES = {
    'test:g3': { pos: [860, 14], below: true, leg: 0, label: '3' },
    'pr1:g2': { pos: bez(LK.pr1, 0.33), leg: 1, label: '2' },
    'pr1:g3': { pos: bez(LK.pr1, 0.67), leg: 1, label: '3' },
    'pr2:g3': { pos: [795, Y.mig], leg: 2, label: '3' },
    'pr2:rv': { pos: bez(LK.migIn, 0.5), leg: 2, label: 'H' },
    'rel:g1': { pos: bez(LK.rel, 0.3), leg: 3, label: '1' },
    'rel:g4': { pos: bez(LK.rel, 0.7), leg: 3, label: '4', opt: true },
    'prod:g5': { pos: [1060, Y.mst], leg: 3, label: '5' },
  };
  const nearest = (r, pos) => { let bi = 0, bd = 1e9; r.pts.forEach((p, i) => { const d = Math.hypot(p[0] - pos[0], p[1] - pos[1]); if (d < bd) { bd = d; bi = i; } }); return r.cum[bi]; };
  Object.values(GATES).forEach((g) => { g.at = nearest(GATE_LEG[g.leg], g.pos); });

  // A route cut at a length (the baton stops there).
  function cut(r, L) {
    const pts = [];
    for (let i = 0; i < r.pts.length; i++) {
      if (r.cum[i] <= L) { pts.push(r.pts[i]); continue; }
      const a = r.pts[i - 1], b = r.pts[i], f = (L - r.cum[i - 1]) / (r.cum[i] - r.cum[i - 1]);
      pts.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
      break;
    }
    return pts;
  }
  const pathOf = (pts) => 'M' + pts.map((p) => `${Math.round(p[0])} ${Math.round(p[1])}`).join('L');
  const lenOf = (pts) => pts.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);

  // ---------- pieces ----------
  const dot = (x, y, cls = '') => `<circle class="cm ${cls}" cx="${x}" cy="${y}" r="7"/>`;
  const merge = (x, y, cls = '') => `<circle class="cm mg ${cls}" cx="${x}" cy="${y}" r="10"/><circle class="in ${cls}" cx="${x}" cy="${y}" r="4"/>`;
  const lane = (cls, d) => `<path class="lane ${cls}" d="${d}"/>`;
  const lbl = (cls, y, txt) => `<text class="ll ${cls}" x="8" y="${y + 5}">${txt}</text>`;
  const cyl = (ch, cy, applied, name, cls) => `<g class="db ${ch} ${applied ? 'on' : ''}">
      <path d="M${DB_X - 32} ${cy - 16}v32a32 9 0 0 0 64 0v-32"/><ellipse cx="${DB_X}" cy="${cy - 16}" rx="32" ry="9"/>
      <text class="dbn" x="${DB_X}" y="${cy + 5}" text-anchor="middle">${t('map.db.' + ch)}</text>
      ${name ? `<text class="dbl ${cls || ''}" x="1196" y="${cy + 44}" text-anchor="end">${name}</text>` : ''}</g>`;
  const gate = (key, state) => {
    const g = GATES[key], [x, y] = g.pos, by = g.below ? 30 : -30;
    const face = g.label === 'H'
      ? '<circle cy="-3.5" r="3.4"/><path d="M-6.5 7.5a6.5 6.5 0 0 1 13 0z"/>'
      : `<text dy="4.5">${g.label}</text>`;
    return `<g class="gate ${state} ${g.opt ? 'opt' : ''}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><line class="bar" y1="-17" y2="17"/><g transform="translate(0 ${by})"><circle r="12"/>${face}</g></g>`;
  };
  const PREFIX = { dev: 'dev_', test: 'test_', prod: 'prod_' };
  const migName = (ch, kind) => PREFIX[ch] + t('fl.mig.' + kind);

  // The baton: a dark disc with a yellow rim and the name of the migration it carries.
  function baton(legs, label, o) {
    const last = legs[legs.length - 1], end = last[last.length - 1];
    const ly = end[1] < 52 ? 34 : -20;
    const body = `<circle r="10"/><circle class="rim" r="10"/>${end[0] > 1080 ? "" : `<text class="bl" y="${ly}" text-anchor="middle">${label}</text>`}`;
    if (!o.anim) return `<g class="baton ${o.stuck ? 'stuck' : ''}" transform="translate(${end[0].toFixed(1)} ${end[1].toFixed(1)})">${body}</g>`;
    let at = 0;
    return legs.map((pts, i) => {
      const dur = Math.max(0.3, lenOf(pts) / 1100), b = at.toFixed(2);
      at += dur + 0.12;
      const lastLeg = i === legs.length - 1;
      return `<g class="baton ${o.stuck && lastLeg ? 'stuck' : ''}" visibility="hidden">
        <set attributeName="visibility" to="visible" begin="${b}s"/>
        <animateMotion path="${pathOf(pts)}" dur="${dur.toFixed(2)}s" begin="${b}s" fill="freeze" calcMode="linear"/>
        ${lastLeg ? '' : `<set attributeName="visibility" to="hidden" begin="${(+b + dur + 0.02).toFixed(2)}s"/>`}${body}</g>`;
    }).join('');
  }

  // ---------- the map ----------
  // o.mode: 'static' (slide 4, reveals in four click groups) | 'flow' (slide 5) | 'gates' (slide 8)
  function render(o) {
    const mode = o.mode, kind = o.kind || 'schema';
    const reach = mode === 'static' ? 9 : o.reach;
    const seed = kind === 'seed';
    const items = [];
    const add = (at, svg) => items.push({ at, svg });

    // base: staging and master
    add(0, lane('stg', 'M110 205H940') + lane('mst', 'M110 290H1010') + lbl('stg', Y.stg, t('map.lane.stg')) + lbl('mst', Y.mst, t('map.lane.mst')) + dot(120, Y.stg, 'stg') + dot(120, Y.mst, 'mst') +
      `<text class="nodb" x="${DB_X}" y="${Y.stg + 5}" text-anchor="middle">${t('map.nodb')}</text>`);
    // feature/x and Development
    add(1, lane('fx', dOf(LK.fxOut) + 'M210 125H500') + lbl('fx', Y.fx, t('map.lane.fx')) + [300, 365, 430].map((x) => dot(x, Y.fx, 'fx')).join('') +
      `<path class="apply dev" d="M430 125H${LINK_X}"/>` + cyl('dev', Y.fx, reach >= 1 && o.dev !== false, reach >= 1 && o.dev !== false ? migName('dev', kind) : ''));
    // integration branch, ghost feature/y, Test
    add(2, lane('int', dOf(LK.intOut) + 'M270 40H690' + dOf(LK.fxInt)) + lane('fy ghost', 'M330 85H500' + dOf(LK.fyInt)) +
      lbl('int', Y.int, t('map.lane.int')) + lbl('fy', Y.fy, t('map.lane.fy')) + dot(270, Y.int, 'int') + dot(330, Y.fy, 'ghost') + merge(560, Y.int, 'int') + merge(630, Y.int, 'int') +
      `<path class="cross" d="M698 33l14 14M712 33l-14 14"/><text class="gone" x="705" y="64" text-anchor="middle">${t('map.discard')}</text>` +
      `<path class="apply test" d="${ARC_D}"/>` + cyl('test', Y.int, reach >= 2 && o.test !== false, reach >= 2 && o.test !== false ? migName('test', kind) : ''));
    // PR 1 and the start of PR 2; the Production database shows what is proposed
    const prodApplied = o.prod != null ? o.prod : reach >= 5 && !seed;
    const prodName = seed ? '' : reach >= 3 ? migName('prod', kind) : '';
    const prodCls = reach >= 5 ? '' : 'prop';
    add(3, lane('fx', dOf(LK.pr1)) + merge(660, Y.stg, 'fx') +
      lane('mig prop', dOf(LK.migOut) + 'M750 165H810') + dot(770, Y.mig, 'mig') + `<text class="ll small mig" x="770" y="${Y.mig - 14}" text-anchor="middle">${t('map.lane.mig')}</text>` +
      cyl('prod', Y.mst, prodApplied, seed ? `<tspan class="na">${t('map.na')}</tspan>` : prodName, prodCls));
    // PR 2 merged back
    add(4, lane('mig', dOf(LK.migIn)) + merge(890, Y.stg, 'mig'));
    // release
    add(5, lane('mst', dOf(LK.rel)) + merge(1010, Y.mst, 'mst') + `<text class="tagl" x="1000" y="${Y.mst + 34}" text-anchor="middle">⚑ ${t('map.tag')}</text>` +
      `<path class="apply prod" d="M1010 290H${LINK_X}"/>`);

    const groupOf = (at) => (at <= 0 ? 1 : at === 1 ? 2 : at === 2 ? 3 : 4);
    let out = items.map((it) => {
      if (mode === 'static') return `<g data-f="${groupOf(it.at)}">${it.svg}</g>`;
      return `<g class="${it.at > reach ? 'fut' : ''} ${it.at === 3 && reach >= 4 ? 'p2done' : ''}">${it.svg}</g>`;
    }).join('');

    // gates
    if (mode !== 'static') {
      out += Object.keys(GATES).map((k) => gate(k, mode === 'flow' ? 'dim' : (o.states[k] || 'pass'))).join('');
    }
    // baton
    if (mode === 'flow' && o.step >= 1) {
      let pts = FLOW_LEG[o.step].pts, label = migName(o.step >= 4 ? 'prod' : o.step === 2 ? 'test' : 'dev', kind);
      if (seed && o.step === 4) label = migName('dev', kind);
      if (seed && o.step === 5) { pts = cut(FLOW_LEG[5], FLOW_LEG[5].cum[FLOW_LEG[5].cum.length - 1] - 90); label = t('map.bt.none'); }
      out += baton([pts], label, { anim: o.anim });
    }
    if (mode === 'gates') {
      const legs = []; let stuck = false;
      const hit = o.hit ? GATES[o.hit] : null;
      GATE_LEG.forEach((r, i) => {
        if (stuck) return;
        if (hit && hit.leg === i) { legs.push(cut(r, Math.max(0, hit.at - 32))); stuck = true; } else legs.push(r.pts);
      });
      out += baton(legs, migName('dev', 'schema'), { anim: o.anim, stuck });
    }
    return `<svg class="bmap ${mode}" viewBox="0 0 1200 345" role="img" aria-label="${t('map.aria')}">${out}</svg>`;
  }

  DECK.map = { render, GATES };
})();
