// PDF version of the RA compliance set (same 4 parts as ra-build.js), for sharing to WhatsApp.
// Browsers' share sheets accept PDF but not .docx. Needs jsPDF 2.5.1 + jspdf-autotable 3.8.
(function (root) {
const PROJECT = 'FJX – Newport Plaza Project (NPP)', SITE = 'FJX-Newport Plaza';
const SHADE = [220, 227, 240], YEL = [255, 255, 0];
// jsPDF's built-in fonts only cover cp1252; map the few other characters the RA uses.
const clean = (s) => String(s ?? '').replace(/\t/g, ' ').replace(/→/g, '->').replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/[‐‑]/g, '-')
  .replace(/[^\n\r\x20-\x7E -ÿ–—‘’“”•…€]/g, '?');

function build(o) {
  const { jsPDF } = root.jspdf;
  const H = o.header, RA = o.rows, items = o.items, hl = o.highlight || [];
  const REF = H.docRev.replace(/\s*\/\s*/, ' / '), COMPANY = H.company || 'Jangho Curtain Wall Singapore Pte Ltd';
  const logo = 'data:image/jpeg;base64,' + o.logo;
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  doc.setFont('helvetica');
  const L = 15; // left margin
  const base = { theme: 'grid', styles: { font: 'helvetica', fontSize: 9, textColor: 0, lineColor: 0, lineWidth: 0.2, cellPadding: 1.6, valign: 'middle', overflow: 'linebreak' }, margin: { left: L, right: L } };
  const T = (opts) => { doc.autoTable({ ...base, ...opts, styles: { ...base.styles, ...(opts.styles || {}) } }); return doc.lastAutoTable.finalY; };
  const sh = (content, span = {}) => ({ content, ...span, styles: { fillColor: SHADE } });
  const W = () => doc.internal.pageSize.getWidth();
  function head(formNo, eff) {
    doc.addImage(logo, 'JPEG', L, 8, 40, 12.3);
    if (formNo) {
      doc.setFontSize(9); doc.setFont('helvetica', 'normal');
      doc.text(`Form No: ${formNo}`, W() - L, 12, { align: 'right' });
      doc.text(`Effective Date: ${eff}`, W() - L, 17, { align: 'right' });
    }
  }
  const centre = (txt, y, size, style = 'bold') => { doc.setFont('helvetica', style); doc.setFontSize(size); doc.text(txt, W() / 2, y, { align: 'center' }); };

  // ---------- Form 71, page 1 ----------
  head('WH-Form-71-R00', '30 November 2022');
  centre('Risk Assessment Compliance Inspection', 28, 11);
  const c1 = 49, c2 = (W() - 2 * L - c1) / 2, b = { fontStyle: 'bold' };
  let y = T({ startY: 32, columnStyles: { 0: { cellWidth: c1 }, 1: { cellWidth: c2 }, 2: { cellWidth: c2 } }, body: [
    ['Project Name:', { content: PROJECT, colSpan: 2, styles: b }],
    ['Company Inspected:', { content: COMPANY, colSpan: 2, styles: b }],
    ['Title of Risk Assessment: 1', { content: clean(o.title), colSpan: 2, styles: b }],
    ['RA Ref No & Rev No:', { content: REF, colSpan: 2, styles: b }],
    ['Last Review Date:', { content: H.review, colSpan: 2, styles: b }],
    [{ content: 'Inspection Team Members:', rowSpan: 4 }, { content: 'WH RM / RA Team member', styles: { halign: 'center', fontSize: 8 } }, { content: 'WH WSHE', styles: { halign: 'center', fontSize: 8 } }],
    [{ content: '', styles: { minCellHeight: 9 } }, ''],
    [{ content: 'Job Supervisor', styles: { halign: 'center', fontSize: 8 } }, { content: 'Contractor WSHE', styles: { halign: 'center', fontSize: 8 } }],
    [{ content: '', styles: { minCellHeight: 9 } }, ''],
    ['Date & Time of Inspection:', { content: `${o.date}  ,  ____________ hrs`, colSpan: 2 }],
  ] });
  const k2 = 31, k1 = W() - 2 * L - k2;
  const chk = [
    'Is the RA accessible/ available for the foreman/ supervisor for the work?',
    'Has the worker received adequate training/ instruction with reference to the RA and SWP prior to the work?\nSample 1 worker as a minimum      Worker interviewed: ______________________',
    'Is equipment or machinery in use for the work evaluated in the RA?',
    'Is hazardous chemical in use for the work evaluated in the RA?',
    'Is worker provided and wearing the PPE listed in the RA for the job?',
    'Are safety and health hazards and environmental aspects adequately identified in the RA?',
    'Are adequate control measures identified in the RA to address the hazards identified?',
  ];
  T({ startY: y + 6, columnStyles: { 0: { cellWidth: k1 }, 1: { cellWidth: k2 } }, body: [
    [sh('RA Adequacy, Provisions and Understanding', { colSpan: 2 })],
    ['RA Check Items', { content: 'Compliance\n(Tick, X, NA)', styles: { halign: 'center', fontSize: 8 } }],
    ...chk.map((c) => [{ content: c, styles: { minCellHeight: 8 } }, '']),
    [{ content: 'Where ‘X’ is listed in the above, please provide the details of the non-compliance below', colSpan: 2 }],
    [{ content: '(for physical findings observations and rectifications to use Form No: WH-Form-38-R00)', colSpan: 2, styles: { minCellHeight: 50, valign: 'bottom', halign: 'center', fontSize: 8 } }],
  ] });
  const pageNo = (n) => { doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.text(`Page ${n} of 2`, W() - L, 290, { align: 'right' }); };
  pageNo(1);

  // ---------- Form 71, page 2 ----------
  doc.addPage('a4', 'portrait'); head('WH-Form-71-R00', '30 November 2022');
  const a = (W() - 2 * L) / 3, ctr = (t) => ({ content: t, styles: { halign: 'center' } });
  y = T({ startY: 26, columnStyles: { 0: { cellWidth: a }, 1: { cellWidth: a }, 2: { cellWidth: a } }, body: [
    [sh('Required Action/s for Compliance', { colSpan: 3 })],
    [{ content: '', colSpan: 3, styles: { minCellHeight: 62 } }],
    [ctr('Action By'), ctr('Signature'), ctr('Date')],
    [{ content: '', styles: { minCellHeight: 12 } }, '', ''],
    [{ content: 'Require Review of RA? (tick)', rowSpan: 2 }, ctr('Yes'), ctr('No')],
    [{ content: '', styles: { minCellHeight: 8 } }, ''],
    [{ content: 'Distribution: WH RM Team Member', colSpan: 3 }],
  ] });
  doc.setFontSize(8); doc.setFont('helvetica', 'normal'); doc.text('*Section of RA assessed to be attached to this inspection form', L, y + 4);
  const d1 = 49, d3 = 34, d2 = W() - 2 * L - d1 - d3;
  y = T({ startY: y + 9, columnStyles: { 0: { cellWidth: d1 }, 1: { cellWidth: d2 }, 2: { cellWidth: d3 } }, body: [
    [sh('Closure of Actions', { colSpan: 3 })],
    ['', ctr('Name and signature of Action Owner'), ctr('Date')],
    [{ content: 'Required actions are taken 2', styles: { minCellHeight: 11 } }, '', ''],
    ['', ctr('Name and signature of WH WSHE'), ctr('Date')],
    [{ content: 'Verified by', styles: { minCellHeight: 11 } }, '', ''],
    ['', ctr('Name and signature of WH RM Team Member'), ctr('Date')],
    [{ content: 'Review of RA 3\n*where applicable', styles: { minCellHeight: 11 } }, '', ''],
  ] });
  doc.setFont('helvetica', 'italic'); doc.setFontSize(8);
  ['1  Selection of the RA inspection should be planned together with the RA selected for review.',
    '2  Attach photographic evidence in inspection closure report, Form No: WH-Form-38-R00',
    '3  Attached records of reviewed RA'].forEach((t, i) => doc.text(t, L, y + 7 + i * 5));
  pageNo(2);

  // ---------- RA excerpt (landscape) ----------
  doc.addPage('a4', 'landscape');
  const LM = 11;
  const raHead = () => doc.addImage(logo, 'JPEG', LM, 6, 36, 11);
  raHead();
  centre('WORKPLACE SAFETY, HEALTH & ENVIRONMENT IMPACT AND RISK ASSESSMENT – SECTION OF RA ASSESSED', 23, 10);
  const groups = Object.values(items.reduce((g, id) => { const n = id.replace(/\D+$/, ''); (g[n] = g[n] || []).push(id); return g; }, {}))
    .map((x) => (x.length > 1 ? `${x[0]}–${x[x.length - 1]}` : x[0])).join(', ');
  const iw = (W() - 2 * LM) / 4, s8 = { fontSize: 8 }, s8b = { fontSize: 8, fontStyle: 'bold' };
  y = T({ startY: 26, margin: { left: LM, right: LM }, columnStyles: { 0: { cellWidth: iw * 0.67 }, 1: { cellWidth: iw * 1.33 }, 2: { cellWidth: iw * 0.67 }, 3: { cellWidth: iw * 1.33 } }, body: [
    [{ content: 'Title:', styles: s8b }, { content: H.title || 'Newport Plaza Project', styles: s8 }, { content: 'Doc. No. / Revision:', styles: s8b }, { content: REF, styles: s8 }],
    [{ content: 'Company:', styles: s8b }, { content: COMPANY, styles: s8 }, { content: 'Original RA Date:', styles: s8b }, { content: H.original, styles: s8 }],
    [{ content: 'Section of RA assessed:', styles: s8b }, { content: 'S/N ' + groups, styles: s8b }, { content: 'This RA Review Date / Next Review:', styles: s8b }, { content: `${H.review}  /  ${H.next}`, styles: s8 }],
  ] });
  if (hl.length) { doc.setFont('helvetica', 'bolditalic'); doc.setFontSize(8); doc.text(`Highlighted: S/N ${hl.join(', ')} – sub-activity inspected`, LM, y + 4.5); }
  const CW = [9, 26, 23, 21, 0, 6, 6, 6, 23, 6, 6, 6, 25, 19, 14];
  CW[4] = W() - 2 * LM - CW.reduce((s, v) => s + v, 0);
  const hs = { fillColor: SHADE, fontStyle: 'bold', halign: 'center', fontSize: 6.5 };
  const hc = (content, extra = {}) => ({ content, styles: hs, ...extra });
  const body = items.map((id) => {
    const r = RA[id]; const st = hl.includes(id) ? { fillColor: YEL } : {};
    const c = (t, al) => ({ content: clean(t), styles: { ...st, ...(al ? { halign: 'center' } : {}) } });
    return [c(r.A, 1), c(r.B), c(r.D), c(r.E), c(r.F), c(r.G, 1), c(r.H, 1), c(r.I, 1), c(r.J || r.K), c(r.L, 1), c(r.M, 1), c(r.N, 1), c(r.O), c(r.P, 1), c(r.Q, 1)];
  });
  doc.autoTable({
    ...base, startY: y + (hl.length ? 7 : 3), margin: { left: LM, right: LM, top: 20, bottom: 12 },
    styles: { ...base.styles, fontSize: 6.5, cellPadding: 1, valign: 'top' },
    columnStyles: Object.fromEntries(CW.map((w, i) => [i, { cellWidth: w }])),
    head: [
      [hc('1. Hazards and Risk Identifications', { colSpan: 4 }), hc('2. Risk Evaluations and Controls', { colSpan: 4 }), hc('3. Risk Evaluations and Controls', { colSpan: 7 })],
      [hc('S/N', { rowSpan: 2 }), hc('Activity Description', { rowSpan: 2 }), hc('Environmental Aspects / Workplace Hazards', { rowSpan: 2 }), hc('Environmental Impacts / Workplace Risks', { rowSpan: 2 }),
        hc('EXISTING CONTROL MEASURES', { rowSpan: 2 }), hc('INITIAL RISK RATING', { colSpan: 3 }), hc('ADDITIONAL CONTROL MEASURES', { rowSpan: 2 }), hc('RESIDUAL RISK RATING', { colSpan: 3 }),
        hc('Person-In-Charge (PIC)', { rowSpan: 2 }), hc('Due Date', { rowSpan: 2 }), hc('Remarks', { rowSpan: 2 })],
      ['L', 'S', 'R', 'L', 'S', 'R'].map((x) => hc(x)),
    ],
    showHead: 'everyPage', body, rowPageBreak: 'auto',
    willDrawPage: (d) => { if (d.pageNumber > 1) raHead(); },
    didDrawPage: () => { doc.setFont('helvetica', 'italic'); doc.setFontSize(7); doc.text(`Extract of RA ${REF} – attached to RA Compliance Inspection of ${o.date}`, W() - LM, 203, { align: 'right' }); },
  });

  // ---------- photos (portrait) ----------
  doc.addPage('a4', 'portrait');
  doc.setFont('helvetica', 'normal'); doc.setFontSize(11);
  doc.text('RA COMPLIANCE INTERVIEW TO WORKERS', L, 20);
  doc.text(`DATE: ${o.date} @ ________ HRS`, L, 27);
  const ph = o.photos || [], n = ph.length, cols = n <= 2 ? 1 : 2, rows = Math.ceil(n / cols);
  const gap = 4, boxW = (W() - 2 * L - (cols - 1) * gap) / cols, boxH = (297 - 36 - 12 - (rows - 1) * gap) / rows;
  ph.forEach((p, i) => {
    const r = Math.floor(i / cols), cI = i % cols, sc = Math.min(boxW / p.w, boxH / p.h);
    const w = p.w * sc, h = p.h * sc;
    const inRow = Math.min(cols, n - r * cols), rowW = inRow * boxW + (inRow - 1) * gap, x0 = (W() - rowW) / 2;
    doc.addImage(p.data, 'JPEG', x0 + cI * (boxW + gap) + (boxW - w) / 2, 36 + r * (boxH + gap), w, h);
  });

  // ---------- Form 38 (landscape) ----------
  doc.addPage('a4', 'landscape'); head('WH-Form-38-R00', '31 May 2019');
  centre('RA Compliance Inspection Close Up Report', 27, 12);
  doc.setLineWidth(0.3); const tw = doc.getTextWidth('RA Compliance Inspection Close Up Report'); doc.line(W() / 2 - tw / 2, 28, W() / 2 + tw / 2, 28);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.text('Name of Site: ', L, 36);
  doc.setFont('helvetica', 'bold'); doc.text(SITE, L + doc.getTextWidth('Name of Site: ') + 1, 36);
  doc.text(o.date, W() - L, 36, { align: 'right' });
  doc.setFont('helvetica', 'normal'); doc.text('Date of Inspection: ', W() - L - doc.getTextWidth(o.date) - 1, 36, { align: 'right' });
  const FW = [14, 65, 62, 26, 26, 26, 0]; FW[6] = W() - 2 * L - FW.reduce((s, v) => s + v, 0);
  const cc = (content, extra = {}) => ({ content, styles: { halign: 'center' }, ...extra });
  y = T({ startY: 40, styles: { fontSize: 9 }, columnStyles: Object.fromEntries(FW.map((w, i) => [i, { cellWidth: w }])), body: [
    [cc('S/No', { rowSpan: 2 }), cc('Type Of Unsafe Acts/Unsafe Conditions\n(Before)\n(Risk Level; High, Medium Low)', { rowSpan: 2 }), cc('Remedial Actions/Preventive Measures To Be Taken\n(After)\n(Person In-charge)', { rowSpan: 2 }),
      cc('Targeted & Completion Date', { rowSpan: 2 }), cc('Corrective/Preventive Action Verified by Site Safety Personnel', { colSpan: 3 })],
    [cc('Date'), cc('Signature'), cc('Remarks')],
    [{ content: '1', styles: { halign: 'center', valign: 'top', minCellHeight: 75 } }, { content: `Finding:\n\nLocation:\n\nCompany: ${COMPANY}`, styles: { valign: 'top' } }, { content: 'Recommended action:\n\nPIC:', styles: { valign: 'top' } }, '', '', '', ''],
  ] });
  doc.setFontSize(10); doc.text('Reported By: _______________________________________', L, y + 9);
  doc.setFont('helvetica', 'italic'); doc.setFontSize(8); doc.text('Name of WSHC / Signature / Date', L + 45, y + 13);
  doc.setFont('helvetica', 'bolditalic');
  ['Note', '1)   This inspection register should be kept available at the worksite for inspection by site WSH Officer', '2)   A separate page should be used for each inspection.']
    .forEach((t, i) => doc.text(t, L, y + 19 + i * 4));
  return doc.output('blob');
}
root.RACompliancePDF = { build };
})(this);
