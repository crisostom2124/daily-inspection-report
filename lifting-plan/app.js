(() => {
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const dmy = LPCalc.dmy;
const uid = () => Math.random().toString(36).slice(2, 10);
const { PRESETS, ROLES } = LPPresets;
const ORD = (i) => { const n = i + 1, s = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'); return n + s; };
const TYPES = { block: 'Chain block', winch: 'Winch', crane: 'Crane', web: 'Webbing sling', chain: 'Chain sling', wire: 'Wire rope sling', shackle: 'Shackle', other: 'Other' };
if (window.pdfjsLib) pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';

// ---------- storage ----------
const ls = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { showMsg(['This phone is out of storage space. Save a backup and clear old items.']); } } };
const idb = new Promise((res, rej) => { const r = indexedDB.open('lp-app', 1); r.onupgradeneeded = () => r.result.createObjectStore('certs'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const certPut = async (id, blobs) => { const db = await idb; return new Promise((res, rej) => { const t = db.transaction('certs', 'readwrite'); t.objectStore('certs').put(blobs, id); t.oncomplete = res; t.onerror = () => rej(t.error); }); };
const certGet = async (id) => { const db = await idb; return new Promise((res) => { const r = db.transaction('certs').objectStore('certs').get(id); r.onsuccess = () => res(r.result || []); r.onerror = () => res([]); }); };
const certDel = async (id) => { const db = await idb; db.transaction('certs', 'readwrite').objectStore('certs').delete(id); };

let GEAR = ls.get('lp-gear', []), CREW = ls.get('lp-crew', []);
const saveGear = () => ls.set('lp-gear', GEAR), saveCrew = () => ls.set('lp-crew', CREW);
function freshPlan(preset) {
  const p = preset || PRESETS[1];
  return { preset: preset ? p.id : '', load: '', dims: '', weight: '', wt: p.wt, location: '', lpRef: p.lpRef, zoneFrom: '', zoneTo: '', date: todayISO(), validTo: '', time: p.time,
    lm: [], lg: [], gearWt: '', hookSwl: '', rig: { ...p.rig }, crew: [],
    title: p.title, crane: p.crane, routine: p.routine, eq: p.eq, eqOther: p.eqOther, boom: p.boom, radius: p.radius, swlRadius: p.swlRadius, cog: p.cog, anc: p.anc, fly: p.fly,
    see: p.see, com: p.com, comOther: p.comOther, env: { ...p.env }, tags: p.tags, travel: p.travel, ra: p.ra, swp: p.swp, stepsText: p.steps.join('\n'),
    docNo: '01', project: '194000021M0186', diagram: p.diagram, diagramOwn: null,
    names: { prep: '', assess: 'DANIEL', approve: '', wsh: '', pm: '' }, sigs: {}, sigAt: {} };
}
let P = Object.assign(freshPlan(), ls.get('lp-plan', {}));
let saveT; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => ls.set('lp-plan', P), 250); };
const getK = (k) => k.split('.').reduce((o, x) => (o == null ? o : o[x]), P);
const setK = (k, v) => { const ks = k.split('.'); const last = ks.pop(); ks.reduce((o, x) => (o[x] = o[x] || {}), P)[last] = v; };

// ---------- presets ----------
function renderPresets() {
  $('#presets').innerHTML = PRESETS.map((p) => `<button type="button" data-p="${p.id}" aria-pressed="${P.preset === p.id}"><img src="${p.diagram}" alt="" loading="lazy">${esc(p.name)}</button>`).join('');
}
$('#presets').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-p]'); if (!b) return;
  const p = PRESETS.find((x) => x.id === b.dataset.p);
  const keep = { load: P.load, dims: P.dims, weight: P.weight, location: P.location, zoneFrom: P.zoneFrom, zoneTo: P.zoneTo, date: P.date, validTo: P.validTo, lm: P.lm, lg: P.lg, gearWt: P.gearWt, hookSwl: P.hookSwl, crew: P.crew, names: P.names, sigs: P.sigs, sigAt: P.sigAt, docNo: P.docNo, project: P.project };
  P = { ...freshPlan(p), ...keep };
  save(); syncAll();
});

// ---------- simple fields ----------
function syncInputs() {
  for (const el of $$('[data-k]')) { const v = getK(el.dataset.k); el.value = v ?? ''; }
  for (const s of $$('[data-seg]')) for (const b of $$('button', s)) b.setAttribute('aria-pressed', String(getK(s.dataset.seg)) === b.dataset.v);
}
document.addEventListener('input', (e) => {
  const el = e.target.closest('[data-k]'); if (!el) return;
  let v = el.value; if (el.hasAttribute('data-num')) v = v === '' ? '' : +v;
  setK(el.dataset.k, v); save(); recalc(); clearDone();
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-seg] button'); if (!b) return;
  const k = b.parentElement.dataset.seg; let v = b.dataset.v; if (v === 'true' || v === 'false') v = v === 'true';
  setK(k, v); save(); syncInputs(); clearDone();
});
const ENV = [['ground', 'Ground made safe (e.g. steel plate)?'], ['outrigger', 'Outriggers evenly extended?'], ['overhead', 'Overhead obstacles such as power lines?'], ['nearby', 'Nearby structures or stacked materials in the way?'], ['light', 'Lighting adequate?'], ['barricade', 'Zone barricaded with signs?']];
$('#envSegs').innerHTML = ENV.map(([k, q]) => `<div class="fld">${q}<div class="seg" data-seg="env.${k}"><button type="button" data-v="yes">Yes</button><button type="button" data-v="no">No</button><button type="button" data-v="na">NA</button></div></div>`).join('')
  + '<div class="fld">Environment<div class="seg" data-seg="env.env"><button type="button" data-v="good">Good</button><button type="button" data-v="na">NA</button><button type="button" data-v="bad">Not safe</button></div></div>';
$('#rMat').innerHTML = Object.entries(LPCalc.MATERIALS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
$('#rAng').innerHTML = Object.entries(LPCalc.ANGLES).map(([k, v]) => `<option value="${k}">${v.label} (factor ${v.f})</option>`).join('');
function renderModes() {
  const row = LPCalc.MODE_TABLE[P.rig.material] || [];
  $('#rMode').innerHTML = LPCalc.MODES.map((m, i) => `<option value="${i}">${m} (${typeof row[i] === 'number' ? 'factor ' + row[i] : row[i]})</option>`).join('');
  $('#rMode').value = P.rig.mode;
}
$('#rMat').addEventListener('change', () => { renderModes(); });
$('#cRole').innerHTML = ROLES.map((r) => `<option>${esc(r)}</option>`).join('');

// weight helper
function helperW() {
  const L = +$('#gL').value, W = +$('#gW').value, T = +$('#gT').value, sl = +$('#sL').value, sk = +$('#sK').value;
  const g = L && W && T ? L * W * T * 2.5e-6 : 0, s = sl && sk ? sl * sk : 0;
  $('#wcalc').textContent = g || s ? `Glass ${g.toFixed(1)} kg + steel ${s.toFixed(1)} kg = ${(g + s).toFixed(1)} kg` : 'Glass is 2,500 kg/m³. Add frames and brackets yourself.';
  return Math.ceil(g + s);
}
['gL', 'gW', 'gT', 'sL', 'sK'].forEach((id) => $('#' + id).addEventListener('input', helperW));
$('#useW').addEventListener('click', () => { const w = helperW(); if (w) { P.weight = w; P.wt = 'est'; save(); syncInputs(); recalc(); } });

// ---------- gear register ----------
const sel = (id) => GEAR.find((g) => g.id === id);
function gearItem(g, on) {
  const late = P.validTo && g.exp && g.exp < P.validTo;
  return `<div class="item ${on ? 'on' : ''}"><input type="checkbox" data-g="${g.id}" ${on ? 'checked' : ''} aria-label="Use ${esc(g.reg)}">
    <div class="grow"><b>${esc(g.reg)}<span class="tag">${esc(TYPES[g.type] || g.type)}</span></b>
    <small>SWL ${g.swl} kg · <span class="${late ? 'bad' : ''}">exp ${dmy(g.exp) || '?'}</span>${g.qty > 1 ? ` · qty ${g.qty}` : ''}${g.wt ? ` · ${g.wt} kg each` : ''}${g.certs ? '' : ' · no cert file'}</small>
    ${g.desc ? `<small>${esc(g.desc)}</small>` : ''}</div>
    <div class="tools"><button type="button" data-edit="${g.id}" aria-label="Edit ${esc(g.reg)}">✎</button><button type="button" data-del="${g.id}" aria-label="Delete ${esc(g.reg)}">🗑</button></div></div>`;
}
function renderGear() {
  for (const [kind, box, key] of [['LM', '#lmList', 'lm'], ['LG', '#lgList', 'lg']]) {
    const list = GEAR.filter((g) => g.kind === kind).sort((a, b) => (P[key].includes(b.id) - P[key].includes(a.id)) || a.reg.localeCompare(b.reg));
    $(box).innerHTML = list.length ? list.map((g) => gearItem(g, P[key].includes(g.id))).join('') : '<div class="empty">None yet. Add a certificate.</div>';
  }
  const items = [...P.lm, ...P.lg].map(sel).filter(Boolean);
  const sum = items.reduce((a, g) => a + (+g.wt || 0), 0);
  $('#gearWtHint').textContent = sum ? `Ticked items with a weight add up to ${sum} kg (one of each).` : '';
}
for (const box of ['#lmList', '#lgList']) $(box).addEventListener('click', async (e) => {
  const cb = e.target.closest('input[data-g]'), ed = e.target.closest('[data-edit]'), dl = e.target.closest('[data-del]');
  if (cb) { const g = sel(cb.dataset.g), key = g.kind === 'LM' ? 'lm' : 'lg'; P[key] = cb.checked ? [...P[key], g.id] : P[key].filter((x) => x !== g.id); save(); renderGear(); recalc(); clearDone(); }
  if (ed) { const g = sel(ed.dataset.edit); const r = await certDialog({ fields: g, pages: await certGet(g.id), source: 'edit' }); if (r) { Object.assign(g, r); saveGear(); renderGear(); recalc(); } }
  if (dl) { const g = sel(dl.dataset.del); if (!confirm(`Delete ${g.reg} from the register?`)) return; GEAR = GEAR.filter((x) => x !== g); P.lm = P.lm.filter((x) => x !== g.id); P.lg = P.lg.filter((x) => x !== g.id); certDel(g.id); saveGear(); save(); renderGear(); recalc(); }
});

// certificate dialog: resolves with the confirmed fields, or null when skipped
let dlgKind = 'LM';
function certDialog(r, title) {
  const dlg = $('#certDlg'), f = $('#certForm'), x = r.fields || {};
  $('#cdTitle').textContent = title || 'Check the certificate';
  $('#cdSrc').textContent = r.source === 'ocr' ? 'Read from the picture. Check every value against the certificate.' : r.source === 'text' ? 'Read from the e-certificate. Check the values.' : '';
  $('#cdProg').hidden = true;
  f.reg.value = x.reg || ''; f.swl.value = x.swl || ''; f.exp.value = x.exp || ''; f.type.value = TYPES[x.type] ? x.type : 'other'; f.wt.value = x.wt || ''; f.desc.value = x.desc || x.cls || '';
  dlgKind = x.kind || 'LM'; segCd();
  const img = $('#cdImg'); img.hidden = !(r.pages && r.pages[0]); if (r.pages && r.pages[0]) img.src = URL.createObjectURL(r.pages[0]);
  if (!dlg.open) dlg.showModal();
  return new Promise((res) => {
    dlg.onclose = () => {
      if (dlg.returnValue !== 'ok') return res(null);
      res({ reg: f.reg.value.trim().toUpperCase(), swl: +f.swl.value, exp: f.exp.value, type: f.type.value, wt: f.wt.value ? +f.wt.value : '', desc: f.desc.value.trim(), kind: dlgKind,
        qty: x.qty || 1 });
    };
  });
}
function segCd() { for (const b of $$('[data-cd] button')) b.setAttribute('aria-pressed', b.dataset.v === dlgKind); }
$('[data-cd]').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { dlgKind = b.dataset.v; segCd(); } });
$('#addCert').addEventListener('click', () => $('#certFile').click());
$('#certFile').addEventListener('change', async (e) => {
  const files = [...e.target.files]; e.target.value = '';
  for (const file of files) {
    const dlg = $('#certDlg'); $('#cdTitle').textContent = `Reading ${file.name}…`; $('#cdSrc').textContent = 'The first photo or scan takes longer while the reader loads.'; $('#cdImg').hidden = true;
    $('#cdProg').hidden = false; $('#cdProg i').style.width = '5%'; if (!dlg.open) dlg.showModal();
    let r;
    try { r = await LPCert.readCert(file, (p) => { $('#cdProg i').style.width = Math.round(10 + p * 90) + '%'; }); }
    catch (err) { r = { fields: {}, pages: [], source: 'fail' }; $('#cdSrc').textContent = 'Could not read this file. Type the values in.'; }
    const ok = await certDialog(r, `Check: ${file.name}`);
    if (!ok) continue;
    if (!ok.reg || !ok.swl || !ok.exp) { showMsg([`${file.name}: registration no., SWL and expiry are needed. Not saved.`]); continue; }
    const old = GEAR.find((g) => g.reg === ok.reg);
    const g = old || { id: uid() }; Object.assign(g, ok, { certs: r.pages.length });
    if (!old) GEAR.push(g);
    if (r.pages.length) await certPut(g.id, r.pages);
    const key = g.kind === 'LM' ? 'lm' : 'lg'; if (!P[key].includes(g.id)) P[key].push(g.id);
    saveGear(); save(); renderGear(); recalc();
  }
});

// ---------- crew ----------
function renderCrew() {
  const list = [...CREW].sort((a, b) => (P.crew.includes(b.id) - P.crew.includes(a.id)) || ROLES.indexOf(a.role) - ROLES.indexOf(b.role));
  $('#crewList').innerHTML = list.length ? list.map((c) => `<div class="item ${P.crew.includes(c.id) ? 'on' : ''}"><input type="checkbox" data-c="${c.id}" ${P.crew.includes(c.id) ? 'checked' : ''} aria-label="On this lift: ${esc(c.name)}">
    <div class="grow"><b>${esc(c.name)}</b><small>${esc(c.role)}${c.exp ? ' · ' + esc(c.exp) : ''}</small></div>
    <div class="tools"><button type="button" data-cdel="${c.id}" aria-label="Remove ${esc(c.name)}">🗑</button></div></div>`).join('') : '<div class="empty">No crew yet. Add people below; they are saved for next time.</div>';
}
$('#crewList').addEventListener('click', (e) => {
  const cb = e.target.closest('input[data-c]'), dl = e.target.closest('[data-cdel]');
  if (cb) { P.crew = cb.checked ? [...P.crew, cb.dataset.c] : P.crew.filter((x) => x !== cb.dataset.c); save(); renderCrew(); clearDone(); }
  if (dl) { const c = CREW.find((x) => x.id === dl.dataset.cdel); if (!confirm(`Remove ${c.name} from the crew list?`)) return; CREW = CREW.filter((x) => x !== c); P.crew = P.crew.filter((x) => x !== c.id); saveCrew(); save(); renderCrew(); }
});
$('#cAdd').addEventListener('click', () => {
  const name = $('#cName').value.trim(); if (!name) { $('#cName').focus(); return; }
  const c = { id: uid(), role: $('#cRole').value, name, exp: $('#cExp').value.trim() }; CREW.push(c); P.crew.push(c.id);
  $('#cName').value = ''; $('#cExp').value = ''; saveCrew(); save(); renderCrew();
});

// ---------- diagram ----------
function renderDiag() { $('#diagImg').src = P.diagramOwn || P.diagram || PRESETS[1].diagram; }
$('#diagUp').addEventListener('click', () => $('#diagFile').click());
$('#diagFile').addEventListener('change', async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const bmp = await createImageBitmap(f, { imageOrientation: 'from-image' }); const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k); cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
  P.diagramOwn = cv.toDataURL('image/jpeg', 0.85); save(); renderDiag(); clearDone();
});
$('#diagReset').addEventListener('click', () => { P.diagramOwn = null; save(); renderDiag(); });

// ---------- signatures ----------
const SIGNERS = [['prep', 'Prepared by (also Applicant)'], ['assess', 'Assessed by'], ['approve', 'Approved by'], ['wsh', 'Reviewed by WH WSHE'], ['pm', 'Acknowledged by WH DPM / PM']];
$('#sigs').innerHTML = SIGNERS.map(([k, lab]) => `<div class="sig"><label class="fld">${lab}<input type="text" data-k="names.${k}"></label>
  <div class="sigwrap"><canvas data-sig="${k}" aria-label="Signature box for ${lab}"></canvas><div class="hint" data-hint="${k}">Sign here with your finger</div></div>
  <div class="sigbar"><span class="fine" data-at="${k}"></span><button class="link" type="button" data-sclear="${k}">Clear</button></div></div>`).join('')
  + '<p class="fine">Signatures go on the cover page and the sign-off table with the date and time you signed. Leave a box empty for a wet signature.</p>';
const nowTime = (d) => { let h = d.getHours(); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return `${h}.${pad(d.getMinutes())}${ap}`; };
function sigCrop(cv) {
  const cx = cv.getContext('2d'), w = cv.width, h = cv.height, d = cx.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 16) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null;
  const p = 8; x0 = Math.max(0, x0 - p); y0 = Math.max(0, y0 - p); x1 = Math.min(w - 1, x1 + p); y1 = Math.min(h - 1, y1 + p);
  const c = document.createElement('canvas'); c.width = x1 - x0 + 1; c.height = y1 - y0 + 1; c.getContext('2d').drawImage(cv, x0, y0, c.width, c.height, 0, 0, c.width, c.height);
  return { url: c.toDataURL('image/png'), w: c.width, h: c.height };
}
function sizePads() {
  for (const cv of $$('canvas[data-sig]')) {
    const r = cv.getBoundingClientRect(); if (!r.width) continue; const dpr = Math.max(1, window.devicePixelRatio || 1);
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    const cx = cv.getContext('2d'); cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.lineWidth = 2.6; cx.lineCap = 'round'; cx.lineJoin = 'round'; cx.strokeStyle = '#0b1a2a';
    const s = P.sigs[cv.dataset.sig]; if (s) { const im = new Image(); im.onload = () => { const k = Math.min(1, (r.width - 8) / (s.w / dpr), (r.height - 8) / (s.h / dpr)); cx.drawImage(im, 4, 4, s.w / dpr * k, s.h / dpr * k); }; im.src = s.url; }
  }
  sigInfo();
}
function sigInfo() {
  for (const [k] of SIGNERS) { const at = P.sigAt[k]; $(`[data-hint="${k}"]`).style.display = P.sigs[k] ? 'none' : ''; $(`[data-at="${k}"]`).textContent = P.sigs[k] && at ? `Signed ${dmy(at.date)} ${at.time}` : ''; }
}
for (const cv of $$('canvas[data-sig]')) {
  const k = cv.dataset.sig, cx = cv.getContext('2d'); let drawing = false, last = null;
  const pt = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); drawing = true; last = pt(e); cx.beginPath(); cx.moveTo(last.x, last.y); cx.lineTo(last.x + 0.01, last.y); cx.stroke(); $(`[data-hint="${k}"]`).style.display = 'none'; e.preventDefault(); });
  cv.addEventListener('pointermove', (e) => { if (!drawing) return; const p = pt(e); cx.beginPath(); cx.moveTo(last.x, last.y); cx.lineTo(p.x, p.y); cx.stroke(); last = p; e.preventDefault(); });
  const end = () => { if (!drawing) return; drawing = false; P.sigs[k] = sigCrop(cv); const d = new Date(); P.sigAt[k] = { date: todayISO(), time: nowTime(d) }; save(); sigInfo(); clearDone(); };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
}
$('#sigs').addEventListener('click', (e) => { const b = e.target.closest('[data-sclear]'); if (!b) return; const k = b.dataset.sclear; const cv = $(`canvas[data-sig="${k}"]`); cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); delete P.sigs[k]; delete P.sigAt[k]; save(); sigInfo(); clearDone(); });
let lastW = 0; window.addEventListener('resize', () => { const w = $('#sigs').getBoundingClientRect().width; if (Math.abs(w - lastW) > 2) { lastW = w; sizePads(); } });

// ---------- calc ----------
let CALC = null;
function recalc() {
  if (P.rig.material && +P.rig.mode >= 0) renderModes();
  const lms = P.lm.map(sel).filter(Boolean), lgs = P.lg.map(sel).filter(Boolean);
  CALC = LPCalc.calc({ ...P, weight: +P.weight || 0, gearWt: +P.gearWt || 0, hookSwl: +P.hookSwl || 0 }, lms, lgs);
  const c = CALC;
  $('#calcOut').innerHTML = (c.checks.length ? `<div class="checks">${c.checks.map((k) => `<div class="chk ${k.ok ? '' : 'no'}"><span>${esc(k.reg)}: ${Math.round(k.eff || k.swl)} kg vs ${Math.round(k.need)} kg</span><b>SF ${(Math.floor(k.sf * 100) / 100).toFixed(2)} ${k.ok ? 'OK' : 'NOT OK'}</b></div>`).join('')}</div>` : '')
    + (c.flags.length ? `<ul class="flags">${c.flags.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : `<div class="okbox">All checks pass. Lowest safety factor ${(Math.floor(c.sfMin * 100) / 100).toFixed(2)} (needs above ${LPCalc.MIN_SF}). Total ${c.total} kg.</div>`);
}

// ---------- build ----------
const kgS = (n) => `${n}Kg`;
const stepsOf = () => (P.stepsText || '').split('\n').map((s) => s.trim()).filter(Boolean).map((s, i) => `Step ${i + 1}: ${s.replace(/^step\s*\d+\s*[:.-]\s*/i, '').replace(/\{load\}/g, (P.load || 'the load').trim())}`);
const bytes = async (b) => new Uint8Array(await b.arrayBuffer());
async function imgInfo(src) { const r = await fetch(src); const b = await r.blob(); const bmp = await createImageBitmap(b); return { data: await bytes(b), w: bmp.width, h: bmp.height, ext: /png/.test(b.type) ? 'png' : 'jpeg' }; }
async function attachImage() {
  const im = await createImageBitmap(await (await fetch('img/attach.png')).blob());
  const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const cx = cv.getContext('2d'); cx.drawImage(im, 0, 0);
  cx.strokeStyle = '#d00000'; cx.lineWidth = 3;
  const COLX = [197, 297, 398, 498, 599, 700, 800, 901], ROWY = { chain: 404, wire: 435, web: 466, fibre: 496, round: 528 }, ANGY = { lt30: 643, '30to45': 698, '60': 743 };
  const ring = (x, y, r) => { cx.beginPath(); cx.ellipse(x, y, r * 1.25, r, 0, 0, Math.PI * 2); cx.stroke(); };
  if (P.lg.some((id) => ['web', 'chain', 'wire'].includes((sel(id) || {}).type)) && ROWY[P.rig.material]) ring(COLX[+P.rig.mode], ROWY[P.rig.material], 15);
  ring(838, ANGY[P.rig.angle] || 643, 20);
  const b = await new Promise((r) => cv.toBlob(r, 'image/png'));
  return { data: await bytes(b), w: cv.width, h: cv.height };
}
async function buildData() {
  const c = CALC, lms = P.lm.map(sel).filter(Boolean), lgs = P.lg.map(sel).filter(Boolean);
  const types = new Set([...lgs, ...lms].map((g) => g.type));
  const sigAt = (k) => P.sigAt[k] || {};
  const v = {
    contractor_cover: 'JANGHO CURTAIN WALL SINGAPORE', site: 'NEWPORT PLAZA', title: P.title, crane: P.crane, doc_no: P.docNo, review_last: dmy(P.date), review_next: dmy(P.validTo),
    lp_ref: P.lpRef, project: P.project, location: P.location, contractor: 'Jangho Curtain Wall Singapore Pte Ltd', date: dmy(P.date), time: P.time, validity: `${dmy(P.date)} TO ${dmy(P.validTo)}`,
    load: P.load, dims: P.dims, weight: kgS(P.weight), eq_other: P.eq === 'other' ? P.eqOther : '', lm_swl: c.lmMin ? kgS(c.lmMin.swl) : '', lm_exp: '', boom: P.boom, radius: P.radius, swl_radius: P.swlRadius,
    g_other: '', gear_wt: P.gearWt === '' ? 'NA' : kgS(P.gearWt), hook: +P.hookSwl ? kgS(P.hookSwl) + ' SWL' : 'NA', ...c.lines,
    com_other: P.com === 'other' ? P.comOther : P.comOther, zone_from: P.zoneFrom, zone_to: P.zoneTo, travel: P.travel, tag_n: P.tags || '', ra: P.ra, swp: P.swp,
    factor_line: `Rigging used: ${LPCalc.MATERIALS[P.rig.material]}, ${LPCalc.MODES[+P.rig.mode]} (mode factor ${c.mf ?? '-'}), sling angle ${LPCalc.ANGLES[P.rig.angle].label} (angle factor ${c.af}). Lowest safety factor ${(Math.floor(c.sfMin * 100) / 100).toFixed(2)}.`,
  };
  for (const k of ['prep', 'assess', 'approve', 'wsh', 'pm']) v[`s.${k}.name`] = P.names[k] || '';
  v['s.app.name'] = P.names.prep || '';
  for (const [k, from] of [['app', 'prep'], ['prep', 'prep'], ['assess', 'assess'], ['approve', 'approve']]) { v[`s.${k}.date`] = P.sigs[from] ? dmy(sigAt(from).date) : ''; v[`s.${k}.time`] = P.sigs[from] ? sigAt(from).time : ''; }
  const cb = { [`op.${P.routine ? 'routine' : 'nonroutine'}`]: 1, [`wt.${P.wt}`]: 1, [`cog.${P.cog}`]: 1, [`anc.${P.anc}`]: 1, [`eq.${P.eq}`]: 1, [`fly.${P.fly}`]: 1, [`see.${P.see}`]: 1, [`com.${P.com}`]: 1, [`tag.${+P.tags ? 'yes' : 'no'}`]: 1 };
  for (const [k] of ENV) cb[`${k}.${P.env[k]}`] = 1; cb[`env.${P.env.env}`] = 1;
  for (const t of ['chain', 'wire', 'web', 'shackle']) if (types.has(t)) cb[`g.${t}`] = 1;
  if (types.has('block')) cb['g.block'] = 1;
  if (types.has('other')) { cb['g.other'] = 1; v.g_other = lgs.filter((g) => g.type === 'other').map((g) => g.desc).filter(Boolean).join(', ').slice(0, 60); }
  const sigs = {}; for (const [k, s] of Object.entries(P.sigs)) if (s) sigs[k] = { data: await bytes(await (await fetch(s.url)).blob()), w: s.w, h: s.h };
  const certs = [];
  for (const g of [...lms, ...lgs]) for (const b of await certGet(g.id)) { const bmp = await createImageBitmap(b); certs.push({ data: await bytes(b), w: bmp.width, h: bmp.height }); }
  return {
    v, c: cb, sigs, certs,
    lm: lms.map((g, i) => ({ label: i ? '' : 'LM No.', no: g.reg, swl: `${g.swl}KG`, exp: dmy(g.exp) })),
    lg: lgs.map((g, i) => ({ ord: ORD(i), no: g.reg, swl: kgS(g.swl), exp: dmy(g.exp) })),
    p: P.crew.map((id) => CREW.find((x) => x.id === id)).filter(Boolean).sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role)).map((x) => ({ role: x.role, name: x.name, exp: x.exp })),
    steps: stepsOf(), diagram: await imgInfo(P.diagramOwn || P.diagram), attach: await attachImage(),
  };
}
function validate() {
  const e = [];
  if (!P.load.trim()) e.push('Describe the load.'); if (!(+P.weight > 0)) e.push('Enter the weight of the load.');
  if (!P.date) e.push('Pick the date of lifting.'); if (!P.validTo) e.push('Pick the "valid until" date.'); else if (P.validTo < P.date) e.push('"Valid until" is before the lifting date.');
  if (!P.lm.length) e.push('Tick at least one lifting machine.');
  if (!P.crew.length) e.push('Tick the lifting crew.');
  const bad = CALC.checks.filter((k) => !k.ok); if (bad.length) e.push(`Safety factor not above ${LPCalc.MIN_SF} for ${bad.map((k) => k.reg).join(', ')}. Change the gear or the load.`);
  if (CALC.flags.some((f) => f.includes('expires') || f.includes('no certificate expiry'))) e.push('A certificate expires before the plan ends. Shorten "valid until" or use other gear.');
  if (CALC.flags.some((f) => f.includes('Pick a usable mode'))) e.push('Pick a usable rigging method for the sling.');
  return e;
}
const fileBase = () => `Lifting Plan - ${(P.lpRef || 'LP').replace(/[\\/:*?"<>|]+/g, '-')} - ${dmy(P.date).replace(/\//g, '.')}`;
let fonts = null;
async function loadFonts() {
  if (fonts) return fonts;
  const bin = async (u) => { const a = new Uint8Array(await (await fetch(u)).arrayBuffer()); let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode.apply(null, a.subarray(i, i + 8192)); return s; };
  const logo = await imgInfo('img/wh-logo.jpg');
  fonts = { fonts: { reg: await bin('lib/fonts/LiberationSans-Regular.ttf'), bold: await bin('lib/fonts/LiberationSans-Bold.ttf') }, logo };
  return fonts;
}
let out = null, downloads = null;
if (window.claude && claude.use) claude.use('downloads').then((d) => { downloads = d; }).catch(() => {});
function clearDone() { out = null; $('#done').hidden = true; }
async function make(kind) {
  recalc(); const errs = validate(); showMsg(errs); if (errs.length) return;
  const btn = kind === 'pdf' ? $('#makePdf') : $('#makeDocx'); const label = btn.textContent; btn.disabled = true; btn.textContent = 'Creating…';
  try {
    const d = await buildData();
    let blob, name;
    if (kind === 'pdf') { blob = LPPdf.build(d, await loadFonts()); name = fileBase() + '.pdf'; }
    else { blob = await LPDocx.fill(await (await fetch('data/template.docx')).arrayBuffer(), d); name = fileBase() + '.docx'; }
    const file = new File([blob], name, { type: blob.type || (kind === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') });
    out = { blob, name, file, url: URL.createObjectURL(blob) };
    $('#doneTxt').textContent = `${name} (${(blob.size / 1048576).toFixed(1)} MB)`;
    $('#share').hidden = kind !== 'pdf' || !!downloads || !(navigator.canShare && navigator.canShare({ files: [file] }));
    $('#done').hidden = false; $('#done').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } catch (e) { console.error(e); showMsg(['Could not create the file: ' + (e && e.message || e)]); }
  finally { btn.disabled = false; btn.textContent = label; }
}
$('#makePdf').addEventListener('click', () => make('pdf'));
$('#makeDocx').addEventListener('click', () => make('docx'));
$('#share').addEventListener('click', async () => { if (!out) return; try { await navigator.share({ files: [out.file] }); } catch (e) { if (e.name !== 'AbortError') showMsg(['Sharing did not work here. Use Download, then send it from WhatsApp.']); } });
$('#dl').addEventListener('click', async () => {
  if (!out) return;
  if (downloads) { try { await downloads.save({ filename: out.name, data: out.blob }); return; } catch (e) { if (e && e.code === 'declined') return; } }
  const a = document.createElement('a'); a.href = out.url; a.download = out.name; document.body.appendChild(a); a.click(); a.remove();
});
function showMsg(list) {
  const m = $('#msg'); if (!list.length) { m.hidden = true; return; }
  m.innerHTML = list.length === 1 ? esc(list[0]) : 'Before creating the file:<ul>' + list.map((x) => `<li>${esc(x)}</li>`).join('') + '</ul>'; m.hidden = false;
}

// ---------- new plan / backup ----------
$('#newPlan').addEventListener('click', () => {
  if (!confirm('Start a new plan? The gear register and crew list stay; this plan\'s answers and signatures are cleared.')) return;
  const keep = { lm: P.lm, lg: P.lg, crew: P.crew, names: { ...P.names } };
  const pr = PRESETS.find((x) => x.id === P.preset);
  P = { ...freshPlan(pr), ...keep, preset: P.preset }; save(); syncAll(); window.scrollTo(0, 0);
});
const b64 = (b) => new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
$('#exp').addEventListener('click', async () => {
  const certs = {}; for (const g of GEAR) { const bl = await certGet(g.id); if (bl.length) certs[g.id] = await Promise.all(bl.map(b64)); }
  const blob = new Blob([JSON.stringify({ app: 'lifting-plan', v: 1, gear: GEAR, crew: CREW, plan: P, certs })], { type: 'application/json' });
  out = { blob, name: `Lifting plan backup ${dmy(todayISO()).replace(/\//g, '.')}.json`, url: URL.createObjectURL(blob) }; $('#dl').click();
});
$('#imp').addEventListener('click', () => $('#impFile').click());
$('#impFile').addEventListener('change', async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const j = JSON.parse(await f.text()); if (j.app !== 'lifting-plan') throw new Error('not a lifting plan backup');
    if (!confirm(`Restore ${j.gear.length} gear items and ${j.crew.length} crew? This replaces the lists on this phone.`)) return;
    GEAR = j.gear; CREW = j.crew; saveGear(); saveCrew();
    for (const [id, urls] of Object.entries(j.certs || {})) await certPut(id, await Promise.all(urls.map(async (u) => (await fetch(u)).blob())));
    if (j.plan) { P = Object.assign(freshPlan(), j.plan); save(); }
    syncAll(); showMsg([]);
  } catch (err) { showMsg(['That file could not be restored: ' + err.message]); }
});

function syncAll() { renderPresets(); syncInputs(); renderModes(); renderGear(); renderCrew(); renderDiag(); sizePads(); recalc(); clearDone(); }
syncAll();
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !window.claude) navigator.serviceWorker.register('sw.js').catch(() => {});
window.__lp = { get P() { return P; }, get GEAR() { return GEAR; }, buildData, recalc };
})();
