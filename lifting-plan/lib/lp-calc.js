// Lifting plan checks. Rules from Daniel (16 Dec 2026):
//  - every lifting machine (each chain block / winch) must carry the FULL load on its own, no load sharing
//  - safety factor (SWL / applied load) must be above 1.5
(function (root) {
  const MIN_SF = 1.5;
  // WH attachment "Mode factors" table: columns 2..9, rows by sling material
  const MODES = ['Single leg in line', 'Single leg choked', 'Single leg basket', 'Single leg back hooked', 'Single leg hitched', 'Endless in line', 'Endless choked', 'Endless basket 0-90°'];
  const MATERIALS = { chain: 'Chain', wire: 'Wire rope', web: 'Webbing', fibre: 'Fibre rope', round: 'Roundsling' };
  const MODE_TABLE = {
    chain: [1, 0.8, 1.4, 1, 'NP', 'NP', 1, 'NP'],
    wire: [1, 1, 1.4, 1, 2, 'NP', 1, 1.4],
    web: [1, 0.8, 1.4, 'NA', 'NP', 1, 0.8, 1.4],
    fibre: [1, 0.8, 1.4, 1, 1.6, 1, 0.8, 1.4],
    round: ['NA', 'NA', 'NA', 'NA', 'NA', 1, 0.8, 1.4],
  };
  const ANGLES = { lt30: { label: '< 30°', f: 1 }, '30to45': { label: '≥30°, ≤45°', f: 0.8 }, '60': { label: '60°', f: 0.6 } };
  const SLINGS = ['chain', 'wire', 'web'];
  const kg = (n) => `${+(+n).toFixed(1)}kg`;
  const f2 = (n) => (Math.floor(n * 100) / 100).toFixed(2); // round down: never overstate a safety factor

  // plan: { weight, gearWt, hookSwl, hookWt, validTo, rig:{material, mode (0-7), angle, legs} }
  // lms / lgs: gear register items { reg, swl, exp, type }
  function calc(plan, lms, lgs) {
    const load = +plan.weight || 0, gw = +plan.gearWt || 0, hw = +plan.hookWt || 0;
    const total = load + gw + hw;
    const rig = plan.rig || {};
    const mf = (MODE_TABLE[rig.material] || [])[rig.mode];
    const af = (ANGLES[rig.angle] || ANGLES.lt30).f;
    const flags = [], checks = [];
    if (typeof mf !== 'number' && lgs.some((g) => SLINGS.includes(g.type))) flags.push(`Rigging method "${MODES[rig.mode] || '?'}" is ${mf || 'not set'} for ${MATERIALS[rig.material] || 'this sling'}. Pick a usable mode.`);
    if ((+rig.legs || 1) >= 2 && rig.angle && rig.angle !== 'lt30') flags.push('Two or more legs: the WH note says the rigging angle should not exceed 30°.');
    for (const m of lms) {
      const sf = m.swl / total;
      checks.push({ kind: 'LM', reg: m.reg, swl: m.swl, need: total, sf, ok: sf > MIN_SF });
    }
    for (const g of lgs) {
      const f = SLINGS.includes(g.type) && typeof mf === 'number' ? mf * af : 1;
      const eff = g.swl * f, sf = eff / load;
      checks.push({ kind: 'LG', reg: g.reg, swl: g.swl, factor: f, eff, need: load, sf, ok: sf > MIN_SF });
    }
    if (+plan.hookSwl) { const sf = plan.hookSwl / total; checks.push({ kind: 'HOOK', reg: 'Hook block', swl: +plan.hookSwl, need: total, sf, ok: sf > MIN_SF }); }
    for (const c of checks) if (!c.ok) flags.push(`${c.reg}: safety factor ${f2(c.sf)} is not above ${MIN_SF} (SWL ${kg(c.eff || c.swl)} vs ${kg(c.need)}).`);
    for (const g of [...lms, ...lgs]) {
      if (!g.exp) flags.push(`${g.reg}: no certificate expiry date.`);
      else if (plan.validTo && g.exp < plan.validTo) flags.push(`${g.reg}: certificate expires ${dmy(g.exp)}, before the plan's validity ends (${dmy(plan.validTo)}).`);
    }
    if (!lms.length) flags.push('Add at least one lifting machine (LM).');
    if (!load) flags.push('Enter the weight of the load.');

    const lmMin = lms.length ? lms.reduce((a, b) => (b.swl < a.swl ? b : a)) : null;
    const lgMin = checks.filter((c) => c.kind === 'LG').reduce((a, b) => (!a || b.eff < a.eff ? b : a), null);
    const sfMin = checks.length ? Math.min(...checks.map((c) => c.sf)) : 0;
    const lines = {
      chk1: `Crane SWL > Load + Weight of LGs/LAs   ${lmMin ? kg(lmMin.swl) : '-'} > ${kg(load)} + ${kg(gw + hw)}${lmMin ? (lmMin.swl > total ? '  OK' : '  NOT OK') : ''}`,
      chk2: `LG/LA's SWL > Load   ${lgMin ? `${kg(lgMin.eff)}${lgMin.factor !== 1 ? ` (${kg(lgMin.swl)} × ${+lgMin.factor.toFixed(2)})` : ''} > ${kg(load)}${lgMin.eff > load ? '  OK' : '  NOT OK'}` : '-'}`,
      chk3: `Hook block SWL > Load + Weight of LGs/LAs   ${+plan.hookSwl ? `${kg(plan.hookSwl)} > ${kg(total)}` : 'N/A'}`,
      cc_sf: lmMin ? `${f2(total / lmMin.swl)}cc   ${f2(sfMin)}SF` : '',
    };
    return { load, total, checks, flags, sfMin, ok: !flags.length, lines, lmMin, mf, af, minSf: MIN_SF };
  }
  function dmy(iso) { if (!iso) return ''; const [y, m, d] = iso.split('-'); return `${d}/${m}/${y}`; }

  const api = { calc, MODES, MATERIALS, MODE_TABLE, ANGLES, MIN_SF, dmy };
  if (typeof module !== 'undefined') module.exports = api; else root.LPCalc = api;
})(this);
