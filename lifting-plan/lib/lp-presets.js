// Lift types from past NPP lifting plans. {load} in steps is replaced with the load description.
(function (root) {
  const stdSteps = (rig, extra) => [
    'Mobilize trained lifting personnel and informing of the hoisting operation to be carried out.',
    `Rigging of {load} by the use of ${rig}.`,
    'Rigger / signalman to warn others around the area of the lifting operation by using whistle.',
    'Rigger / signalman to check the hoisting chain / wire rope and ensure its verticality.',
    'Follow 3-3-3 Safe lifting method: lift the load 0.3m, hold the load 3 Sec, stay away from the load 3m.',
    'Rigger / signalman also to check for any overhead obstruction before giving signal for further hoisting.',
    'After all inspections done, signal to operator and the other rigger / signalman who is stationed at the unloading area.',
    'Upon reaching the desired unloading location, the rigger / signalman to signal to the operator for stopping of further swinging and the hoisting down of the load slow & steady with controlling by tag-lines.',
    'Double check unloading place and ensure it is adequate capacity to take load.',
    ...(extra || []),
    'Ensure the secured {load} will not obstruct access after unload.',
  ];
  const SWP6 = 'Façade / Louver / Mullion / Fin / Trellis / Cladding & Steel Bracket Installation Using Lifting Equipment';
  const base = { routine: true, wt: 'est', cog: 'dwg', anc: 'pe', fly: 'no', boom: 'NA', radius: 'NA', swlRadius: 'NA', see: 'no', com: 'radio', comOther: 'Mobile Phone',
    env: { ground: 'na', outrigger: 'na', overhead: 'no', nearby: 'no', light: 'yes', barricade: 'yes', env: 'good' }, tags: 2, travel: 'NA', time: '8am – 8am',
    rig: { material: 'web', mode: 0, angle: 'lt30', legs: 1 } };
  const PRESETS = [
    { id: 'blocks', name: 'Chain blocks both sides', crane: 'CHAIN BLOCK', title: 'FACADE PANEL INSTALLATION', lpRef: 'Chain Block LP-1', eq: 'other', eqOther: 'Chain Block',
      ra: 'S/N 16 – Hoisting and installation of façade/louver panels/fin using chain blocks', swp: SWP6, diagram: 'img/d-blocks.png',
      steps: stdSteps('two lifting Chain Blocks (one each side) connected to the lifting brackets') },
    { id: 'block-winch', name: 'Chain block + lifting winch', crane: 'CHAIN BLOCK / LIFTING WINCH', title: 'FACADE PANEL INSTALLATION', lpRef: 'Lifting Winch LP-1', eq: 'other', eqOther: 'Chain Block / Electric Winch',
      ra: 'S/N 15 & 16 – Hoisting and installation of façade/louver panels/fin using electrical winch / chain blocks', swp: SWP6, diagram: 'img/d-block-winch.png',
      steps: stdSteps('a lifting Chain Block on one side and the Lifting Winch on the other side') },
    { id: 'winch', name: 'Lifting winch', crane: 'LIFTING WINCH', title: 'FACADE PANEL INSTALLATION', lpRef: 'Lifting Winch LP-1', eq: 'other', eqOther: 'Electric Winch',
      ra: 'S/N 15 – Hoisting and installation of façade/louver panels/fin using electrical winch', swp: SWP6, diagram: 'img/d-winch.png',
      steps: stdSteps('the Lifting Winch connected to the lifting bracket') },
    { id: 'material', name: 'Material / steel beam (chain blocks)', crane: 'CHAIN BLOCK', title: 'MATERIAL HOISTING', lpRef: 'Chain Block LP-1', eq: 'other', eqOther: 'Chain Block',
      ra: 'S/N 88 – Hoisting of steel brackets to the installation position using chain block on the lifting brackets', swp: SWP6, diagram: 'img/d-material.png',
      steps: stdSteps('two lifting Chain Blocks with webbing slings c/w shackles') },
    { id: 'fin-tc', name: 'Fin panel by tower crane', crane: 'TOWER CRANE', title: 'FAÇADE FIN PANEL INSTALLATION', lpRef: 'TC LP-1', eq: 'tower', eqOther: '', anc: 'good', cog: 'dwg', see: 'no', boom: '', radius: '',
      ra: 'S/N 18 – Hoisting and installation of façade/louver panels/fin/ trellis using tower crane', swp: 'Unloading / Loading & Hoisting of Façade Materials Using Mobile / Lorry / Tower Crane', diagram: 'img/d-fin-tc.jpg',
      rig: { material: 'chain', mode: 0, angle: 'lt30', legs: 2 },
      steps: stdSteps('a lifting beam, 2-leg chain sling and webbing slings connected to the crane main hook', ['Pre-use inspection to be done to all lifting gears before commencing of work.']) },
  ].map((p) => ({ ...base, ...p, env: { ...base.env, ...(p.env || {}) }, rig: { ...base.rig, ...(p.rig || {}) } }));
  const ROLES = ['Crane/LM operator', 'Lifting supervisor', 'Assist Lifting supervisor', 'Job Supervisor', 'Rigger / Signalman', 'Others- L/S'];
  root.LPPresets = { PRESETS, ROLES };
})(typeof window !== 'undefined' ? window : globalThis);
