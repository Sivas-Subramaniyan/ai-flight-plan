// AI Flight Plan — pure calculation. No DOM. Run `node engine.js` for the self-check.
// Money is ₹ crore throughout. Periods: 0 = years 1–2, 1 = year 3, 2 = years 4–5.

const ENGINE = (() => {
  const D = typeof require !== 'undefined' ? require('./data.js') : DATA;
  const A = D.assumptions;
  const INST = ['strategy', 'data', 'platform', 'people', 'governance'];
  const LINES = ['fuel', 'crew', 'aircraft', 'engineers'];
  const PERIODS = [{ label: 'Years 1–2', years: 2, start: 0 }, { label: 'Year 3', years: 1, start: 2 }, { label: 'Years 4–5', years: 2, start: 3 }];
  const YEAR_PERIOD = [0, 0, 1, 2, 2];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const num = n => Math.round(n).toLocaleString('en-IN');
  const blended = tier => A.prices[tier].in * A.inputShare + A.prices[tier].out * (1 - A.inputShare); // $ per 1M tokens
  const usdToCr = usd => usd * A.fx / 1e7;
  const levelName = l => D.levels[clamp(Math.floor(l + 1e-9), 1, 5)];

  function questionsFor(indId) {
    return D.industries[indId].questions.map(q => typeof q === 'string' ? D.commonQuestions[q] : q);
  }

  // answers: one score 1..4 per question, in question order.
  function scoreMaturity(indId, answers) {
    const sum = {}, n = {};
    questionsFor(indId).forEach((q, i) => { sum[q.inst] = (sum[q.inst] || 0) + answers[i]; n[q.inst] = (n[q.inst] || 0) + 1; });
    const levels = {};
    INST.forEach(k => levels[k] = sum[k] / n[k]);
    return { levels, overall: INST.reduce((s, k) => s + levels[k], 0) / INST.length };
  }

  // Plays that best match the chosen ambitions; earlier plays win ties.
  function recommendPlays(indId, amb, dial) {
    const plays = D.industries[indId].plays;
    const score = p => p.drivers.filter(d => amb.includes(d)).length;
    return plays.map((p, i) => ({ p, i })).sort((a, b) => score(b.p) - score(a.p) || a.p.wp - b.p.wp || a.i - b.i)
      .slice(0, A.playCount[dial]).map(x => x.p.id);
  }

  // Put each play on a waypoint (1..3). "Safe" is the first waypoint its foundations can
  // reach; a bolder ambition pulls plays ahead of safe, which is flagged as turbulence.
  function sequencePlays(indId, playIds, levels, dial) {
    return D.industries[indId].plays.filter(p => playIds.includes(p.id)).map(p => {
      const gap = w => Object.keys(p.need).filter(k => p.need[k] - levels[k] > A.climb[w - 1]);
      let safe = 4;
      for (let w = p.wp; w <= 3; w++) if (!gap(w).length) { safe = w; break; }
      const wp = clamp(Math.min(safe, 3) - A.pull[dial], p.wp, 3);
      return { id: p.id, wp, safe, turbulence: wp < safe, steep: gap(wp) };
    });
  }

  // Level each instrument must reach by the end of each period: never below today,
  // at least the ambition target, and at least what the plays flying by then need.
  function requiredLevels(indId, seq, levels, dial) {
    const plays = D.industries[indId].plays;
    let prev = levels;
    return PERIODS.map((_, p) => {
      const out = {};
      INST.forEach(k => {
        const needs = seq.filter(s => s.wp <= p + 1).map(s => plays.find(x => x.id === s.id).need[k] || 0);
        out[k] = Math.min(5, Math.max(prev[k], A.targets[dial][p], ...needs));
      });
      return prev = out;
    });
  }

  function shapeGoal(indId, amb, dial, playIds, year) {
    const ind = D.industries[indId];
    if (!amb.length) return null;
    const parts = amb.map(a => {
      const g = ind.goals[a], m = A.goalMult[dial];
      return g.t.replace('{lo}', Math.max(1, Math.round(g.b[0] * m))).replace('{hi}', Math.max(2, Math.round(g.b[1] * m)));
    });
    const led = ind.plays.filter(p => playIds.includes(p.id)).slice(0, 3).map(p => p.name);
    return { headline: `By ${year}, ${parts.join(' and ')}.`, led };
  }

  // profile: { rev (₹ cr), emp, itPct }
  function fareSheet(indId, profile, levels, playIds, dial) {
    const ind = D.industries[indId];
    const { rev, emp } = profile;
    const it = rev * profile.itPct / 100;
    const size = clamp(Math.sqrt(rev / 5000), 0.5, 3); // bigger companies: more integration work
    const seq = sequencePlays(indId, playIds, levels, dial);
    const req = requiredLevels(indId, seq, levels, dial);
    const y = { fuel: [0, 0, 0, 0, 0], crew: [0, 0, 0, 0, 0], aircraft: [0, 0, 0, 0, 0], engineers: [0, 0, 0, 0, 0] };
    const vLo = [0, 0, 0, 0, 0], vHi = [0, 0, 0, 0, 0];
    const work = { fuel: [], crew: [], aircraft: [], engineers: [] };
    const fteCr = A.builders.fteMonth / 1e7;

    // Fuel: workforce assistants
    const mix = Object.keys(A.assistant.mix).reduce((s, t) => s + A.assistant.mix[t] * blended(t), 0);
    const perUser = usdToCr(A.assistant.reqPerDay * A.assistant.tokensPerReq * A.workDays / 1e6 * mix);
    let tot = 0;
    for (let yr = 0; yr < 5; yr++) { const c = emp * ind.deskShare * A.adoption[dial][YEAR_PERIOD[yr]] * perUser; y.fuel[yr] += c; tot += c; }
    work.fuel.push({ label: 'Workforce assistants', formula: `${num(emp * ind.deskShare)} desk staff × ${A.adoption[dial].map(a => a * 100 + '%').join(' → ')} adoption × ${A.assistant.reqPerDay} requests a day × ${num(A.assistant.tokensPerReq)} tokens × ${A.workDays} days × $${mix.toFixed(2)} per 1M tokens`, value: tot });

    // Core AI team
    const coe = A.builders.coe[dial] * size;
    tot = 0;
    for (let yr = 0; yr < 5; yr++) { const c = coe * A.builders.coeRamp[yr] * fteCr * 12; y.engineers[yr] += c; tot += c; }
    work.engineers.push({ label: 'Core AI team', formula: `${Math.round(coe)} people at full strength (ramping from year 1) × ₹${A.builders.fteMonth / 1e5} lakh a month`, value: tot });

    // Plays: tokens, build + run, value
    seq.forEach(s => {
      const p = ind.plays.find(x => x.id === s.id);
      const txns = p.vol.n * (p.vol.per === 'emp' ? emp : rev);
      const annual = usdToCr(txns * p.tokens / 1e6 * blended(p.tier));
      const months = p.build * size, build = months * fteCr;
      const start = PERIODS[s.wp - 1].start;
      let fuel5 = 0, eng5 = 0;
      for (let yr = start; yr < 5; yr++) {
        const k = yr - start, ramp = k === 0 ? 0.25 : k === 1 ? 0.75 : 1;
        const f = annual * ramp;
        const e = build * (k === 0 ? 0.6 : k === 1 ? 0.4 : 0) + build * A.builders.runShare * (k === 0 ? 0 : k === 1 ? 0.5 : 1);
        y.fuel[yr] += f; fuel5 += f; y.engineers[yr] += e; eng5 += e;
        const vr = k === 0 ? 0.1 : k === 1 ? 0.5 : 1; // value lags usage
        vLo[yr] += rev * p.value[0] / 100 * vr; vHi[yr] += rev * p.value[1] / 100 * vr;
      }
      work.fuel.push({ label: p.name, formula: `${num(txns)} transactions a year × ${num(p.tokens)} tokens × $${blended(p.tier).toFixed(2)} per 1M (${p.tier} model), ramping from year ${start + 1}`, value: fuel5 });
      work.engineers.push({ label: p.name, formula: `${num(months)} person-months to build from year ${start + 1} × ₹${A.builders.fteMonth / 1e5} lakh, then ${A.builders.runShare * 100}% a year to run`, value: eng5 });
    });

    // Crew: fluency programme
    const F = A.fluency;
    const crew = [
      ['AI literacy for all', emp * F.coverage[dial] * F.literacy, `${num(emp * F.coverage[dial])} people × ₹${num(F.literacy)}`],
      ['Power users', emp * F.powerShare[dial] * F.power, `${num(emp * F.powerShare[dial])} people × ₹${num(F.power)}`],
      ['Leaders', emp * F.leaderShare * F.leader, `${num(emp * F.leaderShare)} leaders × ₹${num(F.leader)}`],
    ];
    const base = crew.reduce((s, r) => s + r[1], 0);
    crew.push(['Change management', base * F.change, `${F.change * 100}% of the programme`]);
    crew.forEach(r => work.crew.push({ label: r[0], formula: r[2], value: r[1] / 1e7 }));
    const prog = base * (1 + F.change) / 1e7;
    for (let yr = 0; yr < 5; yr++) { const p = YEAR_PERIOD[yr]; y.crew[yr] = prog * F.phase[dial][p] / PERIODS[p].years; }

    // Aircraft: climb data, platform and governance; then run what was built
    Object.keys(A.infra.pctPerLevel).forEach(k => {
      let prev = levels[k], built = 0, total = 0;
      PERIODS.forEach((P, p) => {
        const c = (req[p][k] - prev) * A.infra.pctPerLevel[k] * it + built * A.infra.runShare * P.years;
        for (let yr = P.start; yr < P.start + P.years; yr++) y.aircraft[yr] += c / P.years;
        built += (req[p][k] - prev) * A.infra.pctPerLevel[k] * it; prev = req[p][k]; total += c;
      });
      work.aircraft.push({ label: D.instruments[k], formula: `Climb from level ${levels[k].toFixed(1)} to ${req[2][k].toFixed(1)} × ${A.infra.pctPerLevel[k] * 100}% of annual IT spend (${num(it)} cr) per level, plus ${A.infra.runShare * 100}% a year to run what is built`, value: total });
    });

    // Roll up
    const band = (k, mid) => ({ lo: mid * A.range[k][0], mid, hi: mid * A.range[k][1] });
    const add = (a, b) => ({ lo: a.lo + b.lo, mid: a.mid + b.mid, hi: a.hi + b.hi });
    const zero = { lo: 0, mid: 0, hi: 0 };
    const lines = {}, five = {};
    LINES.forEach(k => {
      lines[k] = PERIODS.map((P, p) => band(k, y[k].slice(P.start, P.start + P.years).reduce((s, v) => s + v, 0)));
      five[k] = lines[k].reduce(add, zero);
    });
    const totals = PERIODS.map((_, p) => LINES.map(k => lines[k][p]).reduce(add, zero));
    const grand = totals.reduce(add, zero);

    // Payback: first year cumulative value covers cumulative cost
    const payYear = (val, side) => {
      let c = 0, v = 0;
      for (let yr = 0; yr < 5; yr++) {
        c += LINES.reduce((s, k) => s + y[k][yr] * A.range[k][side], 0); v += val[yr];
        if (v >= c && v > 0) return yr + 1;
      }
      return null;
    };
    const sum = a => a.reduce((s, v) => s + v, 0);
    const largest = LINES.slice().sort((a, b) => five[b].mid - five[a].mid)[0];

    // Bill of requirements per waypoint
    const bill = PERIODS.map((P, p) => {
      const before = p ? req[p - 1] : levels;
      return {
        plays: seq.filter(s => s.wp === p + 1).map(s => ind.plays.find(x => x.id === s.id).name),
        capabilities: INST.filter(k => Math.ceil(req[p][k]) > Math.ceil(before[k])).map(k => D.requirements[k][Math.ceil(req[p][k])]),
        builders: Math.round(lines.engineers[p].mid / (fteCr * 12 * P.years)),
      };
    });

    return {
      it, seq, req, lines, five, totals, grand, work, bill, largest,
      value: { runRate: [vLo[4], vHi[4]], five: [sum(vLo), sum(vHi)] },
      payback: { best: payYear(vHi, 0), worst: payYear(vLo, 1) },
      altitude: [levels, ...req].map(l => INST.reduce((s, k) => s + l[k], 0) / INST.length), // today, Y2, Y3, Y5
    };
  }

  // ---------- Money formatting ----------
  function parts(cr, cur) {
    if (cur === 'usd') {
      const m = cr * 10 / A.fx; // $ million
      if (m >= 1000) return ['$', (m / 1000).toFixed(1), 'B'];
      if (m >= 10) return ['$', num(m), 'M'];
      if (m >= 1) return ['$', m.toFixed(1), 'M'];
      return ['$', num(m * 1000), 'K'];
    }
    if (cr >= 10) return ['₹', num(cr), ' cr'];
    if (cr >= 1) return ['₹', cr.toFixed(1), ' cr'];
    return ['₹', num(cr * 100), ' lakh'];
  }
  const money = (cr, cur) => parts(cr, cur).join('');
  function range(lo, hi, cur) {
    const a = parts(lo, cur), b = parts(hi, cur);
    return a[2] === b[2] ? (a[1] === b[1] ? money(hi, cur) : `${a[0]}${a[1]}–${b[1]}${b[2]}`) : `${money(lo, cur)} – ${money(hi, cur)}`;
  }

  // ---------- Share link: the whole plan in a short string ----------
  const DIALS = Object.keys(D.dials), ROLES = Object.keys(D.roles), AMBS = Object.keys(D.ambitions);
  function encodeState(s) {
    const plays = D.industries[s.ind].plays.map(p => s.plays.includes(p.id) ? 1 : 0).join('');
    return ['v1', s.ind, s.role, s.rev, s.emp, Math.round(s.itPct * 10), s.answers.join(''), s.amb.join('-'), s.dial, plays].join('.');
  }
  // Untrusted input (comes from a URL): returns null unless every field is valid.
  function decodeState(str) {
    const f = String(str).split('.');
    if (f.length !== 10 || f[0] !== 'v1') return null;
    const ind = D.industries.hasOwnProperty(f[1]) ? D.industries[f[1]] : null;
    const rev = +f[3], emp = +f[4], itPct = +f[5] / 10, amb = f[7] ? f[7].split('-') : [];
    if (!ind || !ROLES.includes(f[2]) || !DIALS.includes(f[8])) return null;
    if (!Number.isInteger(rev) || !D.revBands[rev] || !Number.isInteger(emp) || !D.empBands[emp]) return null;
    if (!(itPct >= 0.5 && itPct <= 12) || !/^[1-4]{10}$/.test(f[6])) return null;
    if (amb.length < 1 || amb.length > 2 || !amb.every(a => AMBS.includes(a))) return null;
    if (!new RegExp(`^[01]{${ind.plays.length}}$`).test(f[9])) return null;
    return { ind: f[1], role: f[2], rev, emp, itPct, answers: [...f[6]].map(Number), amb, dial: f[8], plays: ind.plays.filter((_, i) => f[9][i] === '1').map(p => p.id) };
  }

  // ---------- Self-check ----------
  function selfCheck() {
    const assert = require('assert');
    const personas = [
      { ind: 'banking', profile: { rev: 10000, emp: 30000, itPct: 7 }, answers: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2] },
      { ind: 'manufacturing', profile: { rev: 2500, emp: 10000, itPct: 2 }, answers: [1, 2, 2, 1, 1, 2, 1, 2, 1, 1] },
      { ind: 'retail', profile: { rev: 30000, emp: 70000, itPct: 1.5 }, answers: [3, 3, 3, 2, 3, 3, 2, 3, 2, 3] },
    ];
    assert.strictEqual(scoreMaturity('banking', Array(10).fill(1)).overall, 1);
    assert.strictEqual(scoreMaturity('banking', Array(10).fill(4)).overall, 4);
    personas.forEach(P => {
      const { levels } = scoreMaturity(P.ind, P.answers);
      let last = 0;
      DIALS.forEach(dial => {
        const ids = recommendPlays(P.ind, ['cost'], dial);
        assert.strictEqual(ids.length, A.playCount[dial]);
        const f = fareSheet(P.ind, P.profile, levels, ids, dial);
        LINES.forEach(k => f.lines[k].forEach(c => assert(Number.isFinite(c.mid) && c.lo <= c.mid && c.mid <= c.hi, `${P.ind} ${dial} ${k} range`)));
        const lineSum = LINES.reduce((s, k) => s + f.five[k].mid, 0);
        assert(Math.abs(lineSum - f.grand.mid) < 1e-6, 'lines sum to total');
        assert(Math.abs(f.totals.reduce((s, t) => s + t.mid, 0) - f.grand.mid) < 1e-6, 'periods sum to total');
        assert(f.grand.mid >= last, `${P.ind}: higher ambition must not lower the fare`);
        assert(f.altitude.every((a, i) => i === 0 || a >= f.altitude[i - 1]), 'altitude never drops');
        last = f.grand.mid;
        console.log(`${P.ind.padEnd(14)} ${dial.padEnd(9)} 5-yr ${range(f.grand.lo, f.grand.hi, 'inr').padEnd(18)} fuel ${money(f.five.fuel.mid, 'inr').padEnd(11)} crew ${money(f.five.crew.mid, 'inr').padEnd(10)} aircraft ${money(f.five.aircraft.mid, 'inr').padEnd(10)} engineers ${money(f.five.engineers.mid, 'inr').padEnd(10)} value/yr@5 ${range(f.value.runRate[0], f.value.runRate[1], 'inr')}  payback ${f.payback.best}–${f.payback.worst}`);
      });
    });
    // Unmet prerequisites add foundation cost and are flagged
    const low = scoreMaturity('banking', Array(10).fill(1)).levels, prof = personas[0].profile;
    const without = fareSheet('banking', prof, low, [], 'follower'), withPlay = fareSheet('banking', prof, low, ['pricing'], 'follower');
    assert(withPlay.five.aircraft.mid > without.five.aircraft.mid, 'a play above your foundations adds foundation cost');
    assert(withPlay.seq[0].turbulence && withPlay.seq[0].steep.includes('data'), 'and is flagged as turbulence');
    assert(!fareSheet('banking', prof, scoreMaturity('banking', Array(10).fill(4)).levels, ['pricing'], 'follower').seq[0].turbulence, 'no turbulence when foundations are ready');
    // Share link round trip, and rejection of bad input
    const s = { ind: 'retail', role: 'cfo', rev: 3, emp: 3, itPct: 1.5, answers: personas[2].answers, amb: ['cost', 'risk'], dial: 'leader', plays: ['pricing', 'replen'] };
    assert.deepStrictEqual(decodeState(encodeState(s)), s);
    ['', 'v1.x', encodeState(s).replace('retail', 'constructor'), encodeState(s).replace('cfo', 'ceo2'), encodeState(s).replace('.15.', '.999.'), encodeState(s) + '1'].forEach(bad => assert.strictEqual(decodeState(bad), null, bad));
    assert.strictEqual(money(1240.4, 'inr'), '₹1,240 cr'); assert.strictEqual(money(0.42, 'inr'), '₹42 lakh'); assert.strictEqual(range(35, 60, 'inr'), '₹35–60 cr');
    console.log('self-check passed');
  }

  const api = { INST, LINES, PERIODS, questionsFor, scoreMaturity, recommendPlays, sequencePlays, shapeGoal, fareSheet, money, range, levelName, encodeState, decodeState };
  if (typeof module !== 'undefined') { module.exports = api; if (require.main === module) selfCheck(); }
  return api;
})();
