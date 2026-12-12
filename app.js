// AI Flight Plan — screens and interaction. All text comes from data.js; nothing the visitor types is rendered.
(() => {
  const E = ENGINE, D = DATA, YEAR = new Date().getFullYear() + 5;
  const stage = document.getElementById('stage');
  const STEPS = ['Boarding', 'Aircraft', 'Pre-flight', 'Altitude', 'Destination', 'Flight plan'];
  const LINE = { fuel: ['Fuel', 'Token spend'], crew: ['Crew', 'People fluency'], aircraft: ['Aircraft', 'Infrastructure & platform'], engineers: ['Engineers', 'Builders'] };
  const WP = ['Waypoint 1 <span>by year 2</span>', 'Waypoint 2 <span>by year 3</span>', 'Waypoint 3 <span>by year 5</span>'];
  const fresh = () => ({ screen: 0, ind: null, role: null, rev: 2, emp: 2, itPct: 0, answers: [], q: 0, amb: [], dial: 'leader', plays: null, cur: 'inr', modal: null, copied: false });
  let S = fresh(), shared = false, busy = false;

  const M = cr => E.money(cr, S.cur), R = b => E.range(b.lo, b.hi, S.cur);
  const pct = x => (x >= 10 ? Math.round(x) : x.toFixed(1)) + '%';
  const keys = Object.keys;

  function calc() {
    const m = E.scoreMaturity(S.ind, S.answers);
    const plays = S.plays || E.recommendPlays(S.ind, S.amb, S.dial);
    const profile = { rev: D.revBands[S.rev].v, emp: D.empBands[S.emp].v, itPct: S.itPct };
    return { ind: D.industries[S.ind], m, plays, profile, fare: E.fareSheet(S.ind, profile, m.levels, plays, S.dial), goal: E.shapeGoal(S.ind, S.amb, S.dial, plays, YEAR) };
  }

  // ---------- shared pieces ----------
  const top = () => `<header class="top"><div class="mark">AI Flight Plan<i>.</i><small>DCIT · AI Zone</small></div>
    <ol class="steps">${STEPS.map((s, i) => `<li class="${i + 1 === S.screen ? 'now' : i + 1 < S.screen ? 'done' : ''}">${s}</li>`).join('')}</ol>
    <div class="tools">${S.screen >= 5 ? `<button class="chip" data-act="cur">Show in ${S.cur === 'inr' ? '$' : '₹'}</button>` : ''}<button class="chip" data-act="restart">Start over</button></div></header>`;
  const foot = (label, ok, hint = '') => `<footer class="foot"><button class="btn" data-act="back">← Back</button><span class="hint">${hint}</span>${label ? `<button class="btn go" data-act="next" ${ok ? '' : 'disabled'}>${label} →</button>` : '<span></span>'}</footer>`;
  const chips = (act, items, cur) => `<div class="row">${items.map(([v, label]) => `<button class="chip ${String(cur) === String(v) ? 'on' : ''}" data-act="${act}" data-v="${v}">${label}</button>`).join('')}</div>`;

  function gauge(v) { // half-dial, 0..5
    const arc = d => `<circle cx="50" cy="52" r="40" fill="none" stroke-width="9" pathLength="100" stroke-dasharray="${d} 100" transform="rotate(180 50 52)"`;
    return `<svg viewBox="0 0 100 58">${arc(50)} stroke="var(--line)"/>${arc(v / 5 * 50)} stroke="var(--green)"/><text x="50" y="50" text-anchor="middle">${v ? v.toFixed(1) : '–'}</text></svg>`;
  }

  function profileChart(alt) { // altitude today → year 2 → 3 → 5
    const xs = [0, 2, 3, 5].map(t => 34 + t * 50), ys = alt.map(l => 118 - (l - 1) / 4 * 96), lab = ['Today', 'Year 2', 'Year 3', 'Year 5'];
    return `<svg class="prof" viewBox="0 0 320 150">${[1, 2, 3, 4, 5].map(l => `<line x1="34" x2="300" y1="${118 - (l - 1) * 24}" y2="${118 - (l - 1) * 24}" stroke="var(--line)" stroke-width="1"/>`).join('')}
      <text x="34" y="16">Stratosphere</text><text x="300" y="131" text-anchor="end">Runway</text>
      <polyline points="${xs.map((x, i) => x + ',' + ys[i]).join(' ')}" fill="none" stroke="var(--green)" stroke-width="3" stroke-linejoin="round"/>
      ${xs.map((x, i) => `<circle cx="${x}" cy="${ys[i]}" r="5" fill="var(--green)"/><text class="v" x="${x}" y="${ys[i] - 10}" text-anchor="middle">${alt[i].toFixed(1)}</text><text x="${x}" y="146" text-anchor="middle">${lab[i]}</text>`).join('')}</svg>`;
  }

  // ---------- screens ----------
  const attract = () => `<section class="attract" data-act="start" role="button" tabindex="0">
    <div class="mark">AI Flight Plan<i>.</i></div>
    <svg viewBox="0 0 1200 380"><path id="route" d="M60 340 Q600 -140 1140 250" fill="none" stroke="var(--dim)" stroke-width="3" stroke-dasharray="3 14" stroke-linecap="round"/>
      <circle cx="60" cy="340" r="9" fill="var(--mute)"/><text x="60" y="374" text-anchor="middle">Today</text>
      <circle cx="1140" cy="250" r="9" fill="var(--green)"/><text x="1140" y="284" text-anchor="middle">Year 5</text>
      <path d="M-18 -11 L20 0 L-18 11 L-9 0 Z" fill="var(--green)"><animateMotion dur="9s" repeatCount="indefinite" rotate="auto"><mpath href="#route"/></animateMotion></path></svg>
    <h1>Where is your AI journey headed,<br>and what will it cost to get there?</h1>
    <p class="sub">Plot your flight plan in eight minutes. Touch to begin.</p></section>`;

  const boarding = () => top() + `<main class="col"><h1>Where are you flying from?</h1><p class="sub">Choose your industry and your seat.</p>
    <div class="inds">${keys(D.industries).map(k => `<button class="card ${S.ind === k ? 'on' : ''}" data-act="ind" data-v="${k}">${D.industries[k].name}</button>`).join('')}
      ${D.comingSoon.map(n => `<div class="card soon">${n}<span>Coming soon</span></div>`).join('')}</div>
    <h2>Your seat</h2>${chips('role', keys(D.roles).map(k => [k, D.roles[k].name]), S.role)}</main>` + foot('Board', S.ind && S.role);

  const itText = () => { const ind = D.industries[S.ind]; return `<b>${S.itPct.toFixed(1)}%</b> of ${ind.revLabel.toLowerCase()} = <b>${M(D.revBands[S.rev].v * S.itPct / 100)}</b> a year`; };
  const aircraft = () => { const ind = D.industries[S.ind], rev = D.revBands[S.rev]; return top() + `<main>
    <div class="controls"><h1>What are you flying?</h1><p class="sub">Three facts about ${ind.org}. Rough is fine.</p>
      <h2>${ind.revLabel} a year</h2>${chips('rev', D.revBands.map((b, i) => [i, b.label]), S.rev)}
      <h2>People</h2>${chips('emp', D.empBands.map((b, i) => [i, b.label]), S.emp)}
      <h2>IT spend a year</h2><input type="range" min="0.5" max="12" step="0.5" value="${S.itPct}" aria-label="IT spend as a share of ${ind.revLabel.toLowerCase()}">
      <div id="itOut">${itText()}</div><p class="note">The slider starts at our working assumption for ${ind.name.toLowerCase()}: ${ind.itPct}%.</p></div>
    <div class="card craft"><span class="k">Your aircraft</span><b>${rev.craft}</b>
      <dl><dt>${ind.revLabel}</dt><dd>${rev.label}</dd><dt>People</dt><dd>${D.empBands[S.emp].label}</dd><dt>Industry</dt><dd>${ind.name}</dd><dt>Seat</dt><dd>${D.roles[S.role].name}</dd></dl></div></main>` + foot('Start pre-flight check', true); };

  const preflight = () => {
    const qs = E.questionsFor(S.ind), q = qs[S.q];
    const part = k => { const a = qs.map((x, i) => x.inst === k ? S.answers[i] : 0).filter(Boolean); return a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0; };
    return top() + `<main><div class="ask"><span class="k">Check ${S.q + 1} of ${qs.length} · ${D.instruments[q.inst]}</span><h1>${q.q}</h1>
      <div class="answers">${q.a.map((a, i) => `<button class="card ${S.answers[S.q] === i + 1 ? 'on' : ''}" data-act="ans" data-v="${i + 1}"><i>${'ABCD'[i]}</i>${a}</button>`).join('')}</div></div>
      <div class="card panel"><span class="k">Instruments</span>${E.INST.map(k => `<div class="inst ${k === q.inst ? 'cur' : ''}">${gauge(part(k))}${D.instruments[k]}</div>`).join('')}</div></main>`
      + foot('', false, 'Tap the answer closest to how it works today.');
  };

  const altitude = () => { const { m, ind } = calc(), here = E.levelName(m.overall); return top() + `<main>
    <div class="card alt"><span class="k">Your current altitude</span><b>${here}</b><p class="sub">${m.overall.toFixed(1)} of 5</p>
      <ol class="ladder">${D.levels.slice(1).map(l => `<li class="${l === here ? 'here' : ''}">${l}</li>`).join('')}</ol>
      <p class="note">Stratosphere is a destination: the check tops out at Cruise. The dashed box on each bar is where we assume most ${ind.name.toLowerCase()} peers sit.</p></div>
    <div class="bars">${E.INST.map(k => { const l = m.levels[k], p = ind.peer[k]; return `<div class="bar"><span>${D.instruments[k]}</span>
      <div class="track"><div class="fill" style="width:${l * 20}%"></div><div class="peer" style="left:${p[0] * 20}%;width:${(p[1] - p[0]) * 20}%"></div></div>
      <em>${E.levelName(l)} · ${l.toFixed(1)}</em><p>${D.holding[k][Math.floor(l)]}</p></div>`; }).join('')}</div></main>` + foot('Set your destination', true); };

  const goalCard = goal => goal ? `<span class="k">Your shaped goal</span><h1>${goal.headline}</h1><p>Led by: ${goal.led.join(' · ') || 'no plays chosen yet'}</p>`
    : `<span class="k">Your shaped goal</span><h1>Tap one or two ambitions to shape your destination.</h1>`;

  const destination = () => {
    const { ind, plays, fare: f, goal } = calc();
    const card = s => { const p = ind.plays.find(x => x.id === s.id); return `<button class="play ${s.turbulence ? 'turb' : ''}" data-act="play" data-v="${p.id}" aria-label="Remove ${p.name}"><b>${p.name}</b><span>${p.line}</span>
      <em>${s.turbulence ? `<b>Turbulence:</b> ${s.steep.join(', ')} must climb fast. ` : ''}${p.demo ? 'See it in the AI Zone.' : ''}</em><u>×</u></button>`; };
    const out = ind.plays.filter(p => !plays.includes(p.id));
    return top() + `<main>
      <div class="amb"><h2>Your ambition <small>(up to two)</small></h2>${keys(D.ambitions).map(k => `<button class="chip ${S.amb.includes(k) ? 'on' : ''}" data-act="amb" data-v="${k}">${D.ambitions[k]}</button>`).join('')}
        <h2 style="margin-top:.8rem">How bold?</h2>${keys(D.dials).map(k => `<button class="chip dial ${S.dial === k ? 'on' : ''}" data-act="dial" data-v="${k}">${D.dials[k].name}<span>${D.dials[k].line}</span></button>`).join('')}</div>
      <div class="route"><div class="card goal">${goalCard(goal)}</div>
        <div class="wps">${WP.map((h, w) => `<div class="wp"><h2>${h}</h2>${f.seq.filter(s => s.wp === w + 1).map(card).join('') || '<p class="note">No plays land here.</p>'}</div>`).join('')}</div>
        <div class="hangar"><span class="note">${out.length ? 'In the hangar, tap to add:' : 'Every play is on the route.'}</span>${out.map(p => `<button class="chip" data-act="play" data-v="${p.id}">+ ${p.name}</button>`).join('')}</div></div>
      <div class="card meter"><span class="k">Fare meter · five years</span>
        ${E.LINES.map(k => `<div class="mline"><span>${LINE[k][0]} <small>${LINE[k][1]}</small></span><b>${R(f.five[k])}</b><div class="track"><div class="fill" style="width:${f.five[k].mid / f.grand.mid * 100}%"></div></div></div>`).join('')}
        <div class="total"><span class="note">Indicative total</span><b>${R(f.grand)}</b></div>
        <dl><dt>Share of IT spend</dt><dd>${pct(f.grand.mid / (f.it * 5) * 100)}</dd><dt>Value a year by year 5</dt><dd>${E.range(f.value.runRate[0], f.value.runRate[1], S.cur)}</dd></dl>
        ${profileChart(f.altitude)}</div></main>`
      + foot('File flight plan', S.amb.length && plays.length, 'Rule of the air: you cannot fly above your foundations. Plays that need more than you have add foundation work to the bill.');
  };

  const payback = p => p.best ? (p.worst ? (p.best === p.worst ? `Year ${p.best}` : `Year ${p.best} to ${p.worst}`) : `Year ${p.best} to beyond 5`) : 'Beyond year 5';
  const plan = () => {
    const { ind, profile, fare: f, goal, m } = calc(), role = D.roles[S.role], hl = k => role.focus === k ? ' hl' : '';
    return top() + `<main class="plan">
      <div class="head"><div class="goal"><span class="k">Flight plan · ${ind.name} · ${D.dials[S.dial].name} · from ${E.levelName(m.overall)}</span>${goal ? `<h1>${goal.headline}</h1><p>Led by: ${goal.led.join(' · ')}. For the ${role.name}: ${role.note}</p>` : ''}</div>${profileChart(f.altitude)}</div>
      <div class="fare"><div class="l h">Fare sheet</div>${E.PERIODS.map(P => `<div class="h">${P.label}</div>`).join('')}<div class="h">Five years</div>
        ${E.LINES.map(k => `<button class="l${hl(k)}" data-act="work" data-v="${k}">${LINE[k][0]}<small>${LINE[k][1]}</small></button>${f.lines[k].map(c => `<button class="${hl(k)}" data-act="work" data-v="${k}">${R(c)}</button>`).join('')}<button class="five${hl(k)}" data-act="work" data-v="${k}">${R(f.five[k])}</button>`).join('')}
        <button class="l t${hl('total')}" data-act="work" data-v="total">Total</button>${f.totals.map(c => `<button class="t${hl('total')}" data-act="work" data-v="total">${R(c)}</button>`).join('')}<button class="t five${hl('total')}" data-act="work" data-v="total">${R(f.grand)}</button></div>
      <div class="stats">
        <button class="card" data-act="work" data-v="total"><b>${pct(f.grand.lo / (f.it * 5) * 100)} – ${pct(f.grand.hi / (f.it * 5) * 100)}</b><span>of five years of today's IT spend</span></button>
        <button class="card" data-act="work" data-v="total"><b>${E.range(f.value.runRate[0], f.value.runRate[1], S.cur)}</b><span>value a year by year 5</span></button>
        <button class="card" data-act="work" data-v="total"><b>${payback(f.payback)}</b><span>payback</span></button>
        <button class="card" data-act="work" data-v="${f.largest}"><b>${LINE[f.largest][0]}</b><span>largest line: ${pct(f.five[f.largest].mid / f.grand.mid * 100)} of the fare</span></button></div>
      <div class="bill">${f.bill.map((b, p) => `<div class="card"><h2>${WP[p]}<em>about ${b.builders} builders</em></h2><div class="cols">
        <div><h3>Plays going live</h3><ul>${b.plays.map(n => `<li>${n}</li>`).join('') || '<li>None new</li>'}</ul></div>
        <div><h3>Stand up</h3><ul>${b.capabilities.map(n => `<li>${n}</li>`).join('') || '<li>Run and extend what is built</li>'}</ul></div></div></div>`).join('')}</div>
      <div class="actions"><p class="note">Indicative only. Built from the answers given today and stated working assumptions, not from ${ind.org}'s data. Tap any figure to see its working.</p>
        <button class="btn" data-act="back">← Adjust</button><button class="btn" data-act="copy">${S.copied ? 'Link copied ✓' : 'Copy link'}</button><button class="btn go" data-act="print">Print flight plan</button></div></main>`;
  };

  const modal = () => {
    const { fare: f, profile } = calc(), k = S.modal, A = D.assumptions;
    const rows = k === 'total'
      ? [...E.LINES.map(l => ({ label: `${LINE[l][0]} · ${LINE[l][1]}`, formula: `Central figure; range ×${A.range[l][0]} to ×${A.range[l][1]}`, value: f.five[l].mid })),
        { label: 'Today\'s IT spend, five years', formula: `${S.itPct}% of ${M(profile.rev)} × 5`, value: f.it * 5 },
        { label: 'Value over five years, low', formula: 'Each play\'s low value share × revenue, ramping 10% → 50% → 100% from its first year', value: f.value.five[0] },
        { label: 'Value over five years, high', formula: 'Same, with each play\'s high value share', value: f.value.five[1] },
        { label: 'Payback', formula: 'First year in which cumulative value covers cumulative cost: best case is high value against low cost, worst case the reverse', value: null }]
      : f.work[k];
    const title = k === 'total' ? 'Total, value and payback' : `${LINE[k][0]} · ${LINE[k][1]}`;
    return `<div class="veil" data-act="close"><div class="card modal" data-act="noop" role="dialog" aria-label="${title}"><h2>${title}: the working</h2>
      <table>${rows.map(r => `<tr><td>${r.label}</td><td>${r.formula}</td><td>${r.value === null ? payback(f.payback) : M(r.value)}</td></tr>`).join('')}</table>
      <p class="note">${k === 'total' ? '' : `Central five-year figure ${M(f.five[k].mid)}; the range on the sheet is ×${A.range[k][0]} to ×${A.range[k][1]} of it. `}Figures are five-year, central case. Every input is a working assumption held in one file, to be calibrated before use with a client.</p>
      <button class="btn" data-act="close">Close</button></div></div>`;
  };

  const SCREENS = [attract, boarding, aircraft, preflight, altitude, destination, plan];
  function render() { stage.innerHTML = SCREENS[S.screen]() + (S.modal ? modal() : ''); }

  // ---------- actions ----------
  const setHash = () => history.replaceState(null, '', S.screen === 6 ? '#' + E.encodeState({ ...S, plays: calc().plays }) : location.pathname + location.search);
  const ACT = {
    start() { S.screen = 1; },
    ind(v) { if (S.ind !== v) Object.assign(S, { ind: v, itPct: D.industries[v].itPct, answers: [], q: 0, amb: [], plays: null }); },
    role(v) { S.role = v; },
    rev(v) { S.rev = +v; },
    emp(v) { S.emp = +v; },
    ans(v) {
      if (busy) return;
      S.answers[S.q] = +v; busy = true;
      setTimeout(() => { busy = false; if (S.q < 9) S.q++; else S.screen = 4; render(); }, 280);
    },
    amb(v) { S.amb = S.amb.includes(v) ? S.amb.filter(a => a !== v) : [...S.amb, v].slice(-2); S.plays = null; },
    dial(v) { S.dial = v; S.plays = null; },
    play(v) { const cur = calc().plays; S.plays = cur.includes(v) ? cur.filter(p => p !== v) : [...cur, v]; },
    cur() { S.cur = S.cur === 'inr' ? 'usd' : 'inr'; },
    work(v) { S.modal = v; },
    close() { S.modal = null; },
    noop() {},
    next() { S.screen++; },
    back() { if (S.screen === 3 && S.q > 0) S.q--; else S.screen--; },
    print() { window.print(); },
    copy() { S.copied = true; if (navigator.clipboard) navigator.clipboard.writeText(location.href).catch(() => {}); },
    restart() { S = fresh(); shared = false; },
  };

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-act]');
    if (!t || t.disabled) return;
    if (t.dataset.act !== 'copy') S.copied = false;
    ACT[t.dataset.act](t.dataset.v);
    setHash(); render();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && S.modal) { S.modal = null; render(); }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button]')) e.target.click();
  });
  document.addEventListener('input', e => { // slider: update in place so the drag is not interrupted
    if (e.target.type !== 'range') return;
    S.itPct = +e.target.value; document.getElementById('itOut').innerHTML = itText();
  });

  // Unattended screen returns to the attract loop. ?idle=10 shortens the wait for testing.
  const IDLE = (+new URLSearchParams(location.search).get('idle') || 180) * 1000;
  let timer;
  const poke = () => { clearTimeout(timer); timer = setTimeout(() => { if (S.screen && !shared) { ACT.restart(); setHash(); render(); } }, IDLE); };
  ['pointerdown', 'keydown', 'input'].forEach(ev => addEventListener(ev, poke));
  poke();

  // A shared link carries a whole plan: open straight on the flight plan.
  const linked = E.decodeState(location.hash.slice(1));
  if (linked) { S = { ...fresh(), ...linked, screen: 6 }; shared = true; }
  render();
})();
