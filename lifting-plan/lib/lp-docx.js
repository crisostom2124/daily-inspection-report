// Fills data/template.docx (tokens made by build/make_template.py). Needs JSZip.
(function (root) {
  const JSZip = root.JSZip || (typeof require !== 'undefined' && require('jszip'));
  const EMU = 914400;
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const tok = (x, f) => x.replace(/\{\{([^}]+)\}\}/g, (all, k) => f(k, all));

  function span(xml, i, open, close) { // element that contains index i
    let a = -1;
    for (const o of open) a = Math.max(a, xml.lastIndexOf(o, i));
    return [a, xml.indexOf(close, i) + close.length];
  }
  function cloneBlock(xml, marker, items, fill, open, close) {
    const i = xml.indexOf(marker); if (i < 0) return xml;
    const [a, b] = span(xml, i, open, close); const blk = xml.slice(a, b);
    const out = (items.length ? items : [{}]).map((it) => tok(blk, (k, all) => (k.startsWith(marker.slice(2)) ? esc(fill(it, k.slice(marker.length - 2))) : all))).join('');
    return xml.slice(0, a) + out + xml.slice(b);
  }
  function drawing(rid, id, wIn, hIn, name) {
    const cx = Math.round(wIn * EMU), cy = Math.round(hIn * EMU);
    return `<w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="${name}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${id}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing>`;
  }
  const fit = (w, h, maxW, maxH) => { const s = Math.min(maxW / w, maxH / h); return [w * s, h * s]; };

  // d: { v:{}, c:{}, lm:[], lg:[], p:[], steps:[], sigs:{key:{data,w,h}}, diagram:{data,w,h,ext}, attach:{data}, certs:[{data,w,h}] }
  async function fill(tplBuf, d) {
    const z = await JSZip.loadAsync(tplBuf);
    let x = await z.file('word/document.xml').async('string');
    let rels = await z.file('word/_rels/document.xml.rels').async('string');
    let ct = await z.file('[Content_Types].xml').async('string');
    let n = 0;
    const addImg = (img, ext) => {
      n++; const rid = `rIdLp${n}`, path = `media/lp_${n}.${ext}`;
      z.file('word/' + path, img.data);
      rels = rels.replace('</Relationships>', `<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${path}"/></Relationships>`);
      return rid;
    };
    for (const e of ['png', 'jpeg']) if (!new RegExp(`Extension="${e}"`, 'i').test(ct)) ct = ct.replace(/(<Types[^>]*>)/, `$1<Default Extension="${e}" ContentType="image/${e}"/>`);

    const TR = ['<w:tr>', '<w:tr '], P = ['<w:p>', '<w:p '];
    x = cloneBlock(x, '{{lm.', d.lm || [], (it, k) => it[k], TR, '</w:tr>');
    x = cloneBlock(x, '{{lg.', d.lg || [], (it, k) => it[k], TR, '</w:tr>');
    x = cloneBlock(x, '{{p.', d.p || [], (it, k) => it[k], TR, '</w:tr>');
    x = cloneBlock(x, '{{step', (d.steps || []).map((s) => ({ s })), (it) => it.s, P, '</w:p>');

    // pictures replace their token inside the run text
    const inRun = (dr) => `</w:t></w:r><w:r>${dr}</w:r><w:r><w:t xml:space="preserve">`;
    x = x.replace(/\{\{sig:(\w+)\}\}/g, (all, k) => {
      const s = d.sigs && d.sigs[k]; if (!s) return '';
      const [w, h] = fit(s.w, s.h, 1.5, 0.42); return inRun(drawing(addImg(s, 'png'), 5000 + n, w, h, `Signature ${k}`));
    });
    x = x.replace('{{diagram}}', () => {
      const g = d.diagram; if (!g) return '';
      const [w, h] = fit(g.w, g.h, 6.3, 7.6); return inRun(drawing(addImg(g, g.ext), 5000 + n, w, h, 'Rigging arrangement diagram'));
    });
    if (d.attach) z.file('word/media/image4.png', d.attach.data); // attachment page with the app's circles

    x = tok(x, (k) => {
      if (k.startsWith('c:')) return d.c && d.c[k.slice(2)] ? '■' : '☐';
      return esc(d.v && d.v[k] != null ? d.v[k] : '');
    });

    // certificates: one page each at the end
    if (d.certs && d.certs.length) {
      const pages = d.certs.map((c) => {
        const [w, h] = fit(c.w, c.h, 6.5, 9.0);
        return `<w:p><w:r><w:br w:type="page"/></w:r></w:p><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r>${drawing(addImg(c, 'jpeg'), 5000 + n, w, h, 'Certificate')}</w:r></w:p>`;
      }).join('');
      const s = x.lastIndexOf('<w:sectPr'); x = x.slice(0, s) + pages + x.slice(s);
    }
    z.file('word/document.xml', x); z.file('word/_rels/document.xml.rels', rels); z.file('[Content_Types].xml', ct);
    return z.generateAsync({ type: typeof Blob !== 'undefined' && !root.process ? 'blob' : 'nodebuffer', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', compression: 'DEFLATE' });
  }
  const api = { fill };
  if (typeof module !== 'undefined') module.exports = api; else root.LPDocx = api;
})(typeof window !== 'undefined' ? window : globalThis);
