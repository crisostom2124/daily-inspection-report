// Builds the lifting plan PDF with jsPDF + autotable, laid out like the WH Appendix 2.6D Word file.
// Takes the same data object as LPDocx.fill, plus fonts {reg, bold} (binary strings) and logo {data, w, h}.
(function (root) {
  const W = 210, H = 297, M = 16, CW = W - 2 * M;
  const GREY = [217, 217, 217];

  function build(d, assets) {
    const { jsPDF } = root.jspdf;
    const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
    pdf.addFileToVFS('LS-R.ttf', assets.fonts.reg); pdf.addFont('LS-R.ttf', 'LS', 'normal');
    pdf.addFileToVFS('LS-B.ttf', assets.fonts.bold); pdf.addFont('LS-B.ttf', 'LS', 'bold');
    pdf.setFont('LS', 'normal');
    const v = (k) => (d.v && d.v[k] != null ? String(d.v[k]) : '');
    const cb = (k) => (d.c && d.c[k] ? '■' : '□');
    const T = (s) => String(s).replace(/\{\{c:([^}]+)\}\}/g, (a, k) => cb(k)).replace(/\{\{([^}]+)\}\}/g, (a, k) => v(k));
    const st = { font: 'LS', fontSize: 9, cellPadding: { top: 1.3, bottom: 1.3, left: 1.6, right: 1.6 }, lineColor: [64, 64, 64], lineWidth: 0.2, textColor: [0, 0, 0], valign: 'middle' };
    let y = 0;
    const pages = { cover: 1 };

    const headed = new Set();
    function header() {
      const pg = pdf.internal.getCurrentPageInfo().pageNumber; if (headed.has(pg)) return; headed.add(pg);
      const lw = 42, lh = lw * assets.logo.h / assets.logo.w;
      pdf.addImage(assets.logo.data, 'JPEG', M, 8, lw, lh);
      pdf.setFont('LS', 'normal'); pdf.setFontSize(8.5);
      pdf.text('WH-WSHEMS-PRO-02', W - M, 11, { align: 'right' }); pdf.text('Appendix 2.6D', W - M, 15, { align: 'right' });
    }
    function newPage() { pdf.addPage(); header(); y = 28; }
    function need(h) { if (y + h > H - 18) newPage(); }
    // rows: arrays of cells; a cell is string or {content, colSpan, styles}
    function table(title, rows, widths, opts = {}) {
      const body = rows.map((r) => r.map((c) => (typeof c === 'string' ? { content: T(c) } : { ...c, content: T(c.content) })));
      const head = title ? [[{ content: title, colSpan: widths.length, styles: { fillColor: GREY, fontStyle: 'bold' } }]] : undefined;
      need(14);
      pdf.autoTable({
        startY: y, margin: { left: M, right: M, top: 28, bottom: 18 }, head, body, theme: 'grid', styles: st,
        headStyles: { fillColor: GREY, textColor: 0, fontStyle: 'bold', font: 'LS' },
        columnStyles: Object.fromEntries(widths.map((w, i) => [i, { cellWidth: w }])),
        didDrawPage: () => { if (pdf.internal.getNumberOfPages() > 1) header(); },
        ...opts,
      });
      y = pdf.lastAutoTable.finalY + 4;
    }
    function sigCell(key) { // autotable hook: draw the signature picture in the cell
      return (data) => {
        const s = data.cell.raw && data.cell.raw.sig && d.sigs && d.sigs[data.cell.raw.sig];
        if (data.section !== 'body' || !s) return;
        const maxW = Math.min(30, data.cell.width - 4), maxH = data.cell.height - 2;
        const k = Math.min(maxW / s.w, maxH / s.h), w = s.w * k, h = s.h * k;
        const x = data.cell.raw.sigRight ? data.cell.x + data.cell.width - w - 3 : data.cell.x + (data.cell.width - w) / 2;
        pdf.addImage(s.data, 'PNG', x, data.cell.y + (data.cell.height - h) / 2, w, h);
      };
    }

    // ---------- cover ----------
    pdf.setFont('LS', 'bold'); pdf.setFontSize(18); pdf.text('LIFTING PLAN', W / 2, 52, { align: 'center' });
    pdf.setFontSize(15); pdf.text('FOR', W / 2, 62, { align: 'center' });
    y = 74;
    table(null, [['Contractor:', { content: '{{contractor_cover}}', styles: { halign: 'center', fontStyle: 'bold' } }],
      ['Job Site:', { content: '{{site}}', styles: { halign: 'center', fontStyle: 'bold' } }],
      ['Title:', { content: '{{title}}', styles: { halign: 'center', fontStyle: 'bold' } }],
      ['Crane:', { content: '{{crane}}', styles: { halign: 'center', fontStyle: 'bold' } }]], [50, CW - 50],
    { styles: { ...st, fontSize: 11, minCellHeight: 17 } });
    y += 10;
    const sg = (name, key) => ({ content: name, sig: key, sigRight: true });
    table(null, [['Prepared by', sg('{{s.prep.name}}', 'prep')], ['Assessed by', sg('{{s.assess.name}}', 'assess')], ['Approved by', sg('{{s.approve.name}}', 'approve')],
      ['Document No.', '{{doc_no}}'], ['Last review date', '{{review_last}}'], ['Next review date', '{{review_next}}'],
      ['Reviewed by WH WSHE', sg('{{s.wsh.name}}', 'wsh')], ['Acknowledged by WH DPM / PM', sg('{{s.pm.name}}', 'pm')]], [58, CW - 58],
    { styles: { ...st, fontSize: 9.5, minCellHeight: 11 }, didDrawCell: sigCell() });

    // ---------- form ----------
    newPage();
    pdf.setFont('LS', 'bold'); pdf.setFontSize(11); pdf.text('11.0   Lifting plan', M, y + 2);
    pdf.setFont('LS', 'normal'); pdf.setFontSize(10); pdf.rect(W - M - 70, y - 3, 70, 7); pdf.text(v('lp_ref'), W - M - 35, y + 1.8, { align: 'center' });
    y += 9;
    const L = 56, R = CW - L;
    table('1. GENERAL INFORMATION', [['Project (Workplace number)', { content: '{{project}}', colSpan: 3 }], ['Location of lifting operation', { content: '{{location}}', colSpan: 3 }],
      ['Contractor', { content: '{{contractor}}', colSpan: 3 }], ['Type of lifting operation', { content: '{{c:op.routine}} Routine          {{c:op.nonroutine}} Non-routine', colSpan: 3 }],
      [{ content: 'For Non-Routine Lifting Kindly Provide Following Information', colSpan: 4 }],
      ['Date of lifting operation:', '{{date}}', { content: 'Time of lifting operation:   {{time}}', colSpan: 2 }],
      ['Validity period of lifting operation', { content: '{{validity}}', colSpan: 3 }]], [L, 40, 40, R - 80]);
    table('2. DETAIL OF LOAD', [['Description of load', { content: '{{load}}', colSpan: 2 }], ['Overall dimension', { content: '{{dims}}', colSpan: 2 }],
      ['Weight of load', '{{weight}}', '{{c:wt.known}} Known Weight    {{c:wt.est}} Estimated Weight'],
      ['Centre of Gravity', { content: '{{c:cog.acc}} Accurate    {{c:cog.est}} Estimated    {{c:cog.dwg}} Determined by drawing', colSpan: 2 }],
      ['Condition of anchoring point', { content: '{{c:anc.good}} Good   {{c:anc.bad}} Not acceptable   {{c:anc.pe}} Required PE design   {{c:anc.na}} NA', colSpan: 2 }]], [L, 40, R - 40]);
    const lmRows = (d.lm && d.lm.length ? d.lm : [{}]).map((m) => [m.label || '', m.no || '', `SWL: ${m.swl || ''}`, `EXPIRY: ${m.exp || ''}`]);
    const lgRows = (d.lg && d.lg.length ? d.lg : [{}]).map((g) => [`Maximum SWL of ${g.ord || ''} LG/LA`, g.no || '', `SWL: ${g.swl || ''}`, `EXP: ${g.exp || ''}`]);
    table('3. DETAIL OF THE LIFTING EQUIPMENT / LIFTING GEARS', [
      ['Type of lifting equipment', { content: '{{c:eq.tower}} Tower crane     {{c:eq.mobile}} Mobile crane     {{c:eq.crawler}} Crawler crane\n{{c:eq.lorry}} Lorry crane     {{c:eq.other}} Other: {{eq_other}}', colSpan: 3 }],
      ...lmRows, ['Maximum SWL of LM', '{{lm_swl}}', '', '{{lm_exp}}'],
      ['Max boom/Jib length', '{{boom}}', 'Fly jib/ offset', '{{c:fly.no}} No    {{c:fly.yes}} Yes'],
      ['Intended load radius', '{{radius}}', 'SWL at this radius', '{{swl_radius}}'],
      ['Type of lifting gear', { content: '{{c:g.chain}} Chain sling    {{c:g.wire}} Wire rope sling    {{c:g.web}} Webbing sling\n{{c:g.shackle}} Shackle    {{c:g.block}} Chain block    {{c:g.other}} Other: {{g_other}}', colSpan: 3 }],
      ...lgRows, ['Combined weight of LG/LA', { content: '{{gear_wt}}', colSpan: 3 }], ['Weight of hook block', { content: '{{hook}}', colSpan: 3 }],
      [{ content: 'Kindly Ensure Following:\n{{chk1}}\n{{chk2}}\n{{chk3}}', colSpan: 3 }, { content: '{{cc_sf}}', styles: { halign: 'center', fontStyle: 'bold' } }]], [L, 40, 38, R - 78]);
    pdf.setFontSize(7.5); pdf.setFont('LS', 'normal');
    need(8); pdf.text(pdf.splitTextToSize('Note: SWL of LG/LA is after consideration of safety factor. Safety factor will be affected by rigging method and angle of rigging (Refer to attachment behind)', CW), M, y - 1); y += 6;
    table('4. MEAN OF COMMUNICATION', [['Can the operator see the loading and unloading point for the load from his position?\n      {{c:see.yes}}  Yes                              {{c:see.no}}  No'],
      ['What are the means of communication between the lifting crew?\n      {{c:com.hand}}  Hand signals          {{c:com.radio}}  Walkie-Talkie          {{c:com.other}}  Others: {{com_other}}']], [CW]);
    pdf.setFontSize(7.5); need(8);
    pdf.text('LG   Lifting Gear          LA   Lifting Appliances          LM   Lifting Machine', M, y - 1); pdf.text('NA   Not applicable       WP   Work permit', M, y + 2.5); y += 7;
    const yn = (k) => `{{c:${k}.yes}} Yes   {{c:${k}.no}} No   {{c:${k}.na}} NA`;
    table('5. PHYSICAL AND ENVIRONMENTAL CONSIDERATION', [
      [{ content: 'Ground conditions', rowSpan: 2 }, 'Is the ground made safe (e.g., steel plate provided)?', yn('ground')], ['Are the outrigger evenly extended?', yn('outrigger')],
      [{ content: 'Obstacles', rowSpan: 2 }, 'Are there any overhead obstacles such as power lines?', yn('overhead')],
      ['Are there nearby buildings or structure, equipment or stacked materials that may obstruct lifting operation from being carried out safely?', yn('nearby')],
      ['Lighting', 'Is the lighting condition adequate?', yn('light')],
      ['Demarcation', 'Has the zone of operation been barricaded (with warning signs and barriers) to prevent unauthorized access?', yn('barricade')],
      ['Environment', 'Do not proceed with the lifting operation under the following circumstances:\n> Thunderstorm and lightning strikes in the area. The ground condition must be checked after the thunderstorm.\n> Strong winds that may sway the suspended load.\n> Other circumstances: ____________', '{{c:env.good}} Environment is good\n{{c:env.na}} NA\n{{c:env.bad}} Environment is not safe for lifting operation']], [34, 98, CW - 132]);
    table('6. ZONE OF OPERATION (Not applicable for tower crane and routine lift)', [['Initial location of load: {{zone_from}}'], ['Final location of load: {{zone_to}}'], ['Distance of travelling of crane: {{travel}}']], [CW]);
    table('7. TAGLINE', [['{{c:tag.no}} Not required                    {{c:tag.yes}} Yes ( {{tag_n}} ) number(s) of tagline required']], [CW]);
    table('8. RISK ASSESSMENT AND SAFE WORK PROCEDURE', [['Refer to risk assessment: {{ra}}'], ['Refer to safe work procedure: {{swp}}']], [CW]);
    table('9. SEQUENCE / SPECIAL PRECAUTIONS', (d.steps && d.steps.length ? d.steps : ['']).map((s) => [s]), [CW], { styles: { ...st, lineWidth: 0, cellPadding: { top: 1.6, bottom: 1.6, left: 1.6, right: 1.6 } }, tableLineWidth: 0.2, tableLineColor: [64, 64, 64] });
    if (d.diagram) {
      const k = Math.min(CW / d.diagram.w, 190 / d.diagram.h), w = d.diagram.w * k, h = d.diagram.h * k;
      need(h + 8); pdf.setFont('LS', 'bold'); pdf.setFontSize(10); pdf.text('RIGGING ARRANGEMENT DIAGRAM', M, y + 1); y += 4;
      pdf.addImage(d.diagram.data, d.diagram.ext === 'png' ? 'PNG' : 'JPEG', M + (CW - w) / 2, y, w, h); y += h + 6;
    }
    // sign-off + personnel
    newPage(); pages.signoff = pdf.internal.getNumberOfPages();
    const so = (lab, key, sig) => [lab, `{{s.${key}.name}}`, { content: '', sig }, `{{s.${key}.date}}`, `{{s.${key}.time}}`];
    table(null, [so('Applicant', 'app', 'prep'), so('Prepared by', 'prep', 'prep'), so('Assessed by', 'assess', 'assess'), so('Approved by', 'approve', 'approve')], [30, 46, 46, 28, CW - 150],
      { head: [['', 'NAME', 'SIGNATURE', 'DATE', 'TIME'].map((c) => ({ content: c, styles: { halign: 'center', fillColor: GREY, fontStyle: 'bold' } }))], styles: { ...st, minCellHeight: 12 }, didDrawCell: sigCell() });
    table('10. Personnel Involved in lifting operation', [[{ content: 'Position', styles: { fontStyle: 'bold' } }, { content: 'Name (NRIC/WP Number)', styles: { fontStyle: 'bold' } }, { content: 'Work experience (Years)', styles: { fontStyle: 'bold', halign: 'center' } }],
      ...(d.p && d.p.length ? d.p : [{}]).map((p) => [p.role || '', p.name || '', { content: p.exp || '', styles: { halign: 'center' } }])], [48, 84, CW - 132]);
    // attachment
    if (d.attach) {
      newPage();
      if (v('factor_line')) { pdf.setFont('LS', 'bold'); pdf.setFontSize(9.5); pdf.setTextColor(192, 0, 0); pdf.text(pdf.splitTextToSize(v('factor_line'), CW), M, y); pdf.setTextColor(0); y += 6; }
      const k = Math.min(CW / d.attach.w, (H - y - 20) / d.attach.h);
      pdf.addImage(d.attach.data, 'PNG', M, y, d.attach.w * k, d.attach.h * k);
    }
    const formPages = pdf.internal.getNumberOfPages();
    for (const c of d.certs || []) {
      pdf.addPage(); const k = Math.min((W - 20) / c.w, (H - 20) / c.h);
      pdf.addImage(c.data, 'JPEG', (W - c.w * k) / 2, (H - c.h * k) / 2, c.w * k, c.h * k);
    }
    // page numbers on the form pages, like the Word footer
    pdf.setFont('LS', 'normal'); pdf.setFontSize(8);
    for (let i = 2; i <= formPages; i++) { pdf.setPage(i); pdf.text(`Page ${i} of ${formPages}`, W - M, H - 8, { align: 'right' }); }
    return pdf.output('blob');
  }
  root.LPPdf = { build };
})(typeof window !== 'undefined' ? window : globalThis);
