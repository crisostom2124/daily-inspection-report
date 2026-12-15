// RA Compliance Inspection set generator – browser port of build_ra_compliance.js
// (WH-Form-71 + RA extract + photo page + WH-Form-38). Works in the browser (global docx) and in Node.
(function (root) {
const D = (typeof docx !== 'undefined') ? docx : require('docx');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType,
  BorderStyle, ShadingType, ImageRun, Header, Footer, PageOrientation, VerticalAlign, TabStopType,
  PageNumber, HeightRule,
} = D;
const LOGO_B64 = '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qTuboK+Y/Fett4g8SyakJPLGACNu0HHB+vT9a9Z+KHitbGxbRbR0M8gAkyuSueRivECuUy6E5OTn1rxcfV5pKCNoK0SMgKN5cAlvu4xxVizt7i+mijtC0znKqij7x+tRuGYkkgfNjmvYPhV4QeGL+3dQiVlk5gU5BQg9cdDmssPhnUlboE52Wm55z/whfi7COmh3Hl+XvJOCPp9atDwd4sjmdG0G5+UrtIA7/jX0nt7dqUD2r1o4SmuhnzySsfM8ng7xc8g26DeFTk9AOnvms24sZNPu5ba9t3triI7Wifk5+vevqrArzX4p+D31Kx/t3TY2+026HzEQE7165x7DPNaciinyjU31PFXDSSMYVLAHkHrXTeB9a/4Rzxhb3GS1rLmKRXYrtLYG7A44rlo385FEOFUjO4GhnaVi28jaRtIHf1rypYtqfM+htKKcbo+to2V4w6MGU8gjoadXnnwv8V/2poY0e6YfarRQobcWMo5JPtivQ69anUU4po5gooorQAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooA8c1zQLDVPGLJe+bLg+WCX5wAcc1np4P0gzSR5uAu5xgP6KSO1FFYShHm2FdhofhLR5fEVlHNHJKske9t7Z5yR6V7dBBHbW6QQrtSNQqj0FFFaxSS0EiWiiiqKCmSqrxGNhlW+Uj1BoopPYDyDVfBOgnV9SKQSRCGZUVY2wMEc545plt4H0ORkBE4Xa/AcY+VSR29RRRWUqcXuhSbSNLwp4U0vT9Us9TtDPHPLB5zkPwTkjGMdK9TFFFaRilHQFsFFFFUMKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKAP/Z';
const b64 = (s) => (typeof Buffer !== 'undefined') ? Buffer.from(s, 'base64') : Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const LOGO = b64(LOGO_B64);
const LOGO_TYPE = 'jpg';
let RA, CFG, H, RA_REF, RA_LAST_REVIEW, PROJECT, SITE, COMPANY;
const FONT = 'Calibri';
const SHADE = 'DCE3F0';


// ---------- helpers ----------
const line = { style: BorderStyle.SINGLE, size: 6, color: '000000' };
const borders = { top: line, bottom: line, left: line, right: line };
const t = (text, o = {}) => new TextRun({ text, font: FONT, size: o.size || 20, bold: o.bold, italics: o.italics, underline: o.underline ? {} : undefined, superScript: o.sup, color: o.color });
const p = (runs, o = {}) => new Paragraph({ children: Array.isArray(runs) ? runs : [runs], alignment: o.align, spacing: { before: o.before || 0, after: o.after || 0 }, tabStops: o.tabs });
const cell = (content, w, o = {}) => new TableCell({
  children: Array.isArray(content) ? content : [typeof content === 'string' ? p(t(content, o), o) : content],
  width: { size: w, type: WidthType.DXA }, borders, columnSpan: o.span, rowSpan: o.rowSpan,
  verticalAlign: o.valign || VerticalAlign.CENTER,
  shading: o.shade ? { fill: o.shade, type: ShadingType.CLEAR, color: 'auto' } : undefined,
  margins: { top: 50, bottom: 50, left: 90, right: 90 },
});
const row = (cells, h, exact) => new TableRow({ children: cells, height: h ? { value: h, rule: exact ? HeightRule.EXACT : HeightRule.ATLEAST } : undefined, cantSplit: true });
const table = (widths, rows) => new Table({ width: { size: widths.reduce((a, b) => a + b), type: WidthType.DXA }, columnWidths: widths, rows });
const gap = (n = 120) => new Paragraph({ children: [], spacing: { before: 0, after: n } });

function formHeader(formNo, eff, width) {
  return new Header({ children: [
    new Table({ width: { size: width, type: WidthType.DXA }, columnWidths: [width / 2, width / 2],
      borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE }, insideHorizontal: { style: BorderStyle.NONE }, insideVertical: { style: BorderStyle.NONE } },
      rows: [new TableRow({ children: [
        new TableCell({ width: { size: width / 2, type: WidthType.DXA }, borders: {}, children: [new Paragraph({ children: [new ImageRun({ type: LOGO_TYPE, data: LOGO, transformation: { width: 150, height: 46 } })] })] }),
        new TableCell({ width: { size: width / 2, type: WidthType.DXA }, borders: {}, verticalAlign: VerticalAlign.CENTER, children: formNo ? [
          p(t(`Form No: ${formNo}`, { size: 20 }), { align: AlignmentType.RIGHT, after: 60 }),
          p(t(`Effective Date: ${eff}`, { size: 20 }), { align: AlignmentType.RIGHT })] : [p(t(''))] }),
      ] })] }),
  ] });
}
const pageFooter = () => new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [
  new TextRun({ font: FONT, size: 18, children: ['Page ', PageNumber.CURRENT, ' of 2'] })] })] });

// ---------- Form 71 (portrait, 2 pages) ----------
const PW = 11906, PH = 16838, LW = 16838, LH = 11906;
const pMargin = { top: 1300, bottom: 900, left: 1000, right: 1000, header: 450, footer: 450 };
const PTW = PW - 2000; // 9906

function form71(s) {
  const c1 = 2700, c2 = (PTW - c1) / 2; // 3603
  const info = table([c1, c2, c2], [
    row([cell('Project Name:', c1), cell(PROJECT, c2 * 2, { span: 2, bold: true })], 420),
    row([cell('Company Inspected:', c1), cell(COMPANY, c2 * 2, { span: 2, bold: true })], 420),
    row([cell([p([t('Title of Risk Assessment: '), t('1', { sup: true })])], c1), cell(s.title, c2 * 2, { span: 2, bold: true })], 420),
    row([cell('RA Ref No & Rev No:', c1), cell(RA_REF, c2 * 2, { span: 2, bold: true })], 420),
    row([cell('Last Review Date:', c1), cell(RA_LAST_REVIEW, c2 * 2, { span: 2, bold: true })], 420),
    row([cell('Inspection Team Members:', c1, { rowSpan: 4 }), cell('WH RM / RA Team member', c2, { align: AlignmentType.CENTER, size: 18 }), cell('WH WSHE', c2, { align: AlignmentType.CENTER, size: 18 })]),
    row([cell('', c2), cell('', c2)], 460),
    row([cell('Job Supervisor', c2, { align: AlignmentType.CENTER, size: 18 }), cell('Contractor WSHE', c2, { align: AlignmentType.CENTER, size: 18 })]),
    row([cell('', c2), cell('', c2)], 460),
    row([cell('Date & Time of Inspection:', c1), cell([p([t(s.date, { bold: true }), t('  ,  ____________ hrs')])], c2 * 2, { span: 2 })], 420),
  ]);

  const k1 = 8100, k2 = PTW - k1;
  const items = [
    [t('Is the RA accessible/ available for the foreman/ supervisor for the work?')],
    null, // training row built separately
    [t('Is equipment or machinery in use for the work evaluated in the RA?')],
    [t('Is hazardous chemical in use for the work evaluated in the RA?')],
    [t('Is worker provided and wearing the PPE listed in the RA for the job?')],
    [t('Are safety and health hazards and environmental aspects adequately identified in the RA?')],
    [t('Are adequate control measures identified in the RA to address the hazards identified?')],
  ];
  const checkRows = items.map((r) => r
    ? row([cell([p(r)], k1), cell('', k2)], 400)
    : row([cell([
        p(t('Has the worker received adequate training/ instruction with reference to the RA and SWP prior to the work?')),
        p([t('Sample 1 worker as a minimum', { size: 14 }), t('      Worker interviewed: ______________________________', { size: 18 })], { before: 40 })], k1), cell('', k2)], 400));
  const check = table([k1, k2], [
    row([cell('RA Adequacy, Provisions and Understanding', PTW, { span: 2, shade: SHADE })]),
    row([cell('RA Check Items', k1), cell([p(t('Compliance', { size: 18 }), { align: AlignmentType.CENTER }), p(t('(✓, X, NA)', { size: 14 }), { align: AlignmentType.CENTER })], k2)]),
    ...checkRows,
    row([cell('Where ‘X’ is listed in the above, please provide the details of the non-compliance below', PTW, { span: 2 })]),
    row([new TableCell({ columnSpan: 2, width: { size: PTW, type: WidthType.DXA }, borders, verticalAlign: VerticalAlign.BOTTOM, margins: { left: 90, right: 90, bottom: 40 },
      children: [p(t('(for physical findings observations and rectifications to use Form No: WH-Form-38-R00)', { size: 18 }), { align: AlignmentType.CENTER })] })], 3000),
  ]);

  const page1 = [
    p(t('Risk Assessment Compliance Inspection', { bold: true, size: 22 }), { align: AlignmentType.CENTER, after: 160 }),
    info, gap(200), check,
  ];

  const a = PTW / 3;
  const actions = table([a, a, a], [
    row([cell('Required Action/s for Compliance', PTW, { span: 3, shade: SHADE })]),
    row([cell('', PTW, { span: 3 })], 3600),
    row([cell('Action By', a, { align: AlignmentType.CENTER }), cell('Signature', a, { align: AlignmentType.CENTER }), cell('Date', a, { align: AlignmentType.CENTER })]),
    row([cell('', a), cell('', a), cell('', a)], 700),
    row([cell('Require Review of RA? (tick)', a, { rowSpan: 2 }), cell('Yes', a, { align: AlignmentType.CENTER }), cell('No', a, { align: AlignmentType.CENTER })]),
    row([cell('', a), cell('', a)], 460),
    row([cell('Distribution: WH RM Team Member', PTW, { span: 3 })]),
  ]);
  const d1 = 2700, d3 = 1900, d2 = PTW - d1 - d3;
  const closure = table([d1, d2, d3], [
    row([cell('Closure of Actions', PTW, { span: 3, shade: SHADE })]),
    row([cell('', d1), cell('Name and signature of Action Owner', d2, { align: AlignmentType.CENTER }), cell('Date', d3, { align: AlignmentType.CENTER })]),
    row([cell([p([t('Required actions are taken'), t('2', { sup: true })])], d1), cell('', d2), cell('', d3)], 620),
    row([cell('', d1), cell('Name and signature of WH WSHE', d2, { align: AlignmentType.CENTER }), cell('Date', d3, { align: AlignmentType.CENTER })]),
    row([cell('Verified by', d1), cell('', d2), cell('', d3)], 620),
    row([cell('', d1), cell('Name and signature of WH RM Team Member', d2, { align: AlignmentType.CENTER }), cell('Date', d3, { align: AlignmentType.CENTER })]),
    row([cell([p([t('Review of RA'), t('3', { sup: true })]), p(t('*where applicable', { size: 14 }))], d1), cell('', d2), cell('', d3)], 620),
  ]);
  const page2 = [
    new Paragraph({ pageBreakBefore: true, children: [] }),
    actions,
    p(t('*Section of RA assessed to be attached to this inspection form', { size: 18 }), { before: 40, after: 220 }),
    closure,
    p([t('1 ', { sup: true, size: 18 }), t('Selection of the RA inspection should be planned together with the RA selected for review.', { italics: true, size: 18 })], { before: 160, after: 80 }),
    p([t('2 ', { sup: true, size: 18 }), t('Attach photographic evidence in inspection closure report, Form No: WH-Form-38-R00', { italics: true, size: 18 })], { after: 80 }),
    p([t('3 ', { sup: true, size: 18 }), t('Attached records of reviewed RA', { italics: true, size: 18 })]),
  ];
  return {
    properties: { page: { size: { width: PW, height: PH }, margin: pMargin } },
    headers: { default: formHeader('WH-Form-71-R00', '30 November 2022', PTW) },
    footers: { default: pageFooter() },
    children: [...page1, ...page2],
  };
}

// ---------- RA extract (landscape) ----------
const lMargin = { top: 1150, bottom: 700, left: 650, right: 650, header: 400, footer: 400 };
const LTW = LW - 1300; // 15538
function multiline(text, size = 15) {
  return String(text).split('\n').map((l) => l.replace(/\t/g, ' ').trimEnd()).filter((l, i, arr) => l.length || (i > 0 && i < arr.length - 1))
    .map((l) => {
      const head = /^(Elimination|Substitution|Engineering|Administrative|PPE)/i.test(l.trim()) && l.trim().length < 40;
      return p(t(l, { size, bold: head }), { after: 10 });
    });
}
function raExtract(s) {
  const W = [520, 1500, 1350, 1250, 4700, 330, 330, 330, 1330, 330, 330, 330, 1438, 1100, 800];
  const sum = W.reduce((a, b) => a + b); if (sum !== LTW) W[4] += LTW - sum;
  const sh = { shade: SHADE, bold: true, size: 15, align: AlignmentType.CENTER };
  const hrow = (cells) => new TableRow({ children: cells, tableHeader: true, cantSplit: true });
  const hdr1 = hrow([
    cell('1. Hazards and Risk Identifications', W[0] + W[1] + W[2] + W[3], { ...sh, span: 4 }),
    cell('2. Risk Evaluations and Controls', W[4] + W[5] + W[6] + W[7], { ...sh, span: 4 }),
    cell('3. Risk Evaluations and Controls', W.slice(8).reduce((a, b) => a + b), { ...sh, span: 7 }),
  ]);
  const hdr2 = hrow([
    cell('S/N', W[0], { ...sh, rowSpan: 2 }), cell('Activity Description', W[1], { ...sh, rowSpan: 2 }),
    cell('Environmental Aspects / Workplace Hazards', W[2], { ...sh, rowSpan: 2 }), cell('Environmental Impacts / Workplace Risks', W[3], { ...sh, rowSpan: 2 }),
    cell('EXISTING CONTROL MEASURES', W[4], { ...sh, rowSpan: 2 }), cell('INITIAL RISK RATING', W[5] * 3, { ...sh, span: 3 }),
    cell('ADDITIONAL CONTROL MEASURES', W[8], { ...sh, rowSpan: 2 }), cell('RESIDUAL RISK RATING', W[9] * 3, { ...sh, span: 3 }),
    cell('Person-In-Charge (PIC)', W[12], { ...sh, rowSpan: 2 }), cell('Due Date', W[13], { ...sh, rowSpan: 2 }), cell('Remarks', W[14], { ...sh, rowSpan: 2 }),
  ]);
  const hdr3 = hrow(['L', 'S', 'R'].map((x) => cell(x, W[5], sh)).concat(['L', 'S', 'R'].map((x) => cell(x, W[9], sh))));
  const top = { valign: VerticalAlign.TOP, size: 15 };
  const body = s.items.map((id) => {
    const r = RA[id];
    const hl = (CFG.highlight || []).includes(id) ? { shade: 'FFFF00' } : {};
    const mk = (txt, w, o = {}) => cell(multiline(txt || '', 15), w, { ...top, ...hl, ...o });
    const ctr = (txt, w) => cell(String(txt || ''), w, { ...top, ...hl, align: AlignmentType.CENTER });
    return new TableRow({ children: [
      ctr(r.A, W[0]), mk(r.B, W[1]), mk(r.D, W[2]), mk(r.E, W[3]), mk(r.F, W[4]),
      ctr(r.G, W[5]), ctr(r.H, W[6]), ctr(r.I, W[7]),
      mk(r.J || r.K || '', W[8]),
      ctr(r.L, W[9]), ctr(r.M, W[10]), ctr(r.N, W[11]),
      mk(r.O, W[12]), ctr(r.P, W[13]), ctr(r.Q, W[14]),
    ] });
  });
  const realTbl = new Table({ width: { size: LTW, type: WidthType.DXA }, columnWidths: W, rows: [hdr1, hdr2, hdr3, ...body] });
  const info = table([2600, 5169, 2600, 5169], [
    row([cell('Title:', 2600, { bold: true, size: 17 }), cell(H.title || 'Newport Plaza Project', 5169, { size: 17 }), cell('Doc. No. / Revision:', 2600, { bold: true, size: 17 }), cell(RA_REF, 5169, { size: 17 })]),
    row([cell('Company:', 2600, { bold: true, size: 17 }), cell(COMPANY, 5169, { size: 17 }), cell('Original RA Date:', 2600, { bold: true, size: 17 }), cell(H.original, 5169, { size: 17 })]),
    row([cell('Section of RA assessed:', 2600, { bold: true, size: 17 }), cell('S/N ' + Object.values(s.items.reduce((g, id) => { const n = id.replace(/\D+$/, ''); (g[n] = g[n] || []).push(id); return g; }, {})).map((a) => a.length > 1 ? `${a[0]}–${a[a.length - 1]}` : a[0]).join(', '), 5169, { size: 17, bold: true }), cell('This RA Review Date / Next Review:', 2600, { bold: true, size: 17 }), cell(`${RA_LAST_REVIEW}  /  ${H.next}`, 5169, { size: 17 })]),
  ]);
  return {
    properties: { page: { size: { width: PW, height: PH, orientation: PageOrientation.LANDSCAPE }, margin: lMargin } },
    headers: { default: formHeader(null, null, LTW) },
    footers: { default: new Footer({ children: [p(t(`Extract of RA ${RA_REF} – attached to RA Compliance Inspection of ${s.date}`, { size: 16, italics: true }), { align: AlignmentType.RIGHT })] }) },
    children: [
      p(t('WORKPLACE SAFETY, HEALTH & ENVIRONMENT IMPACT AND RISK ASSESSMENT – SECTION OF RA ASSESSED', { bold: true, size: 20 }), { align: AlignmentType.CENTER, after: 100 }),
      info, gap(120),
      ...((CFG.highlight || []).length ? [p(t(`Highlighted: S/N ${CFG.highlight.join(', ')} – sub-activity inspected`, { size: 16, bold: true, italics: true }), { after: 80 })] : []),
      realTbl,
    ],
  };
}

// ---------- Photos (portrait) ----------
function photoPage(s) {
  const imgs = s.photos;
  const n = imgs.length, cols = n <= 2 ? 1 : 2, rows = Math.ceil(n / cols);
  const maxW = cols === 1 ? 620 : 305, maxH = Math.floor((820 - (rows - 1) * 12) / rows);
  const runs = imgs.map((im) => { const sc = Math.min(maxW / im.w, maxH / im.h); return new ImageRun({ type: 'jpg', data: im.data, transformation: { width: Math.round(im.w * sc), height: Math.round(im.h * sc) } }); });
  const paras = [];
  for (let r = 0; r < rows; r++) {
    const ch = [];
    runs.slice(r * cols, r * cols + cols).forEach((ir, k) => { if (k) ch.push(new TextRun({ text: '   ' })); ch.push(ir); });
    paras.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 160 }, children: ch }));
  }
  return {
    properties: { page: { size: { width: PW, height: PH }, margin: { top: 900, bottom: 700, left: 1000, right: 1000, header: 400, footer: 400 } } },
    headers: { default: new Header({ children: [p(t(''))] }) },
    footers: { default: new Footer({ children: [p(t(''))] }) },
    children: [
      p(t('RA COMPLIANCE INTERVIEW TO WORKERS', { size: 22 }), { after: 120 }),
      p(t(`DATE: ${s.date} @ ________ HRS`, { size: 22 }), { after: 240 }),
      ...(paras.length ? paras : [p(t('(attach photos)', { italics: true }))]),
    ],
  };
}

// ---------- Form 38 (landscape) ----------
function form38(s) {
  const W = [800, 3700, 3500, 1500, 1500, 1500, 3038];
  const sum = W.reduce((a, b) => a + b); W[6] += LTW - sum;
  const c = { align: AlignmentType.CENTER, size: 19 };
  const tbl = table(W, [
    row([cell('S/No', W[0], { ...c, rowSpan: 2 }),
      cell([p(t('Type Of Unsafe Acts/Unsafe Conditions', { size: 19 }), { align: AlignmentType.CENTER }), p(t('(Before)', { size: 19 }), { align: AlignmentType.CENTER }), p(t('(Risk Level; High, Medium Low)', { size: 19 }), { align: AlignmentType.CENTER })], W[1], { rowSpan: 2 }),
      cell([p(t('Remedial Actions/Preventive Measures To Be Taken', { size: 19 }), { align: AlignmentType.CENTER }), p(t('(After)', { size: 19 }), { align: AlignmentType.CENTER }), p(t('(Person In-charge)', { size: 19 }), { align: AlignmentType.CENTER })], W[2], { rowSpan: 2 }),
      cell('Targeted & Completion Date', W[3], { ...c, rowSpan: 2 }),
      cell('Corrective/Preventive Action Verified by Site Safety Personnel', W[4] + W[5] + W[6], { ...c, span: 3 })], 700),
    row([cell('Date', W[4], c), cell('Signature', W[5], c), cell('Remarks', W[6], c)]),
    row([cell('1', W[0], { ...c, valign: VerticalAlign.TOP }),
      cell([p(t('Finding:', { size: 19 }), { after: 120 }), p(t('Location:', { size: 19 }), { after: 120 }), p(t(`Company: ${COMPANY}`, { size: 19 }))], W[1], { valign: VerticalAlign.TOP }),
      cell([p(t('Recommended action:', { size: 19 }), { after: 120 }), p(t('PIC:', { size: 19 }))], W[2], { valign: VerticalAlign.TOP }),
      cell('', W[3]), cell('', W[4]), cell('', W[5]), cell('', W[6])], 4300),
  ]);
  return {
    properties: { page: { size: { width: PW, height: PH, orientation: PageOrientation.LANDSCAPE }, margin: lMargin } },
    headers: { default: formHeader('WH-Form-38-R00', '31 May 2019', LTW) },
    footers: { default: new Footer({ children: [p(t(''))] }) },
    children: [
      p(t('RA Compliance Inspection Close Up Report', { bold: true, underline: true, size: 24 }), { align: AlignmentType.CENTER, after: 120 }),
      new Paragraph({ tabStops: [{ type: TabStopType.RIGHT, position: LTW }], spacing: { after: 160 }, children: [
        t('Name of Site: ', { size: 24 }), t(SITE, { size: 26, bold: true, underline: true }),
        new TextRun({ text: '\t', font: FONT }), t('Date of Inspection: ', { size: 22 }), t(s.date, { size: 22, bold: true, underline: true })] }),
      tbl,
      p([t('Reported By: ', { size: 22 }), t('_______________________________________', { size: 22 })], { before: 260 }),
      p(t('                              Name of WSHC / Signature / Date', { size: 18, italics: true }), { after: 200 }),
      p(t('Note', { size: 17, bold: true, italics: true })),
      p(t('1)   This inspection register should be kept available at the worksite for inspection by site WSH Officer', { size: 17, bold: true, italics: true })),
      p(t('2)   A separate page should be used for each inspection.', { size: 17, bold: true, italics: true })),
    ],
  };
}


function build(opts) {
  // opts: {header, rows:{sn:row}, items:[sn...], date, title, highlight:[sn], photos:[{data,w,h}], project?, site?}
  H = opts.header; RA = opts.rows; CFG = { highlight: opts.highlight || [] };
  RA_REF = H.docRev.replace(/\s*\/\s*/, ' / '); RA_LAST_REVIEW = H.review;
  PROJECT = opts.project || 'FJX – Newport Plaza Project (NPP)'; SITE = opts.site || 'FJX-Newport Plaza';
  COMPANY = H.company || 'Jangho Curtain Wall Singapore Pte Ltd';
  const S = { date: opts.date, title: opts.title, items: opts.items, photos: opts.photos || [] };
  for (const id of S.items) if (!RA[id]) throw new Error('missing RA row ' + id);
  return new Document({
    styles: { default: { document: { run: { font: FONT, size: 20 } } } },
    sections: [form71(S), raExtract(S), photoPage(S), form38(S)],
  });
}
const api = { build, Packer, LOGO_B64 };
if (typeof module !== 'undefined') module.exports = api; else root.RACompliance = api;
})(this);
