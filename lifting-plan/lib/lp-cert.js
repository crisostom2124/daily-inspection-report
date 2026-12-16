// Reads MOM "Certificate of Test and Examination of Lifting Equipment" (new layout and old Form B).
// parseCert(text) is pure; readCert(file) needs pdf.js + tesseract in the browser.
(function (root) {
  const DATE = /(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(20\d\d)/;
  const iso = (m) => (+m[1] >= 1 && +m[1] <= 31 && +m[2] >= 1 && +m[2] <= 12) ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : '';
  const clean = (s) => String(s || '').replace(/[|©®“”"‘’]+/g, ' ').replace(/\s+/g, ' ').trim();

  // OCR reads 1 as I, l, T, i and 0 as O inside registration numbers.
  function fixReg(s) {
    s = s.toUpperCase().replace(/\s+/g, ' ').trim();
    const m = s.match(/^(L[A-Z])\s?(.*)$/); if (!m) return s;
    let body = m[2].replace(/\s*-\s*/g, '-').replace(/\s*TO\s*/g, ' TO ');
    // in the leading serial part, letters that look like digits become digits (keep a trailing check letter)
    body = body.replace(/^([0-9A-Z]+?)([A-Z]?)(?=$|[- ])/, (all, core, tail) => core.replace(/[IlTi|]/g, '1').replace(/O/g, '0') + tail);
    return m[1] + body;
  }
  function regNo(text) {
    const t = text.replace(/\r/g, '');
    const re = /\bL\s?[A-Z]\s?[0-9IlTO][0-9A-Z]{3,}(?:\s*-\s*\d+\s*TO\s*\d+|\s+TO\s+\d+)?/g;
    const cands = [...t.matchAll(re)].map((m) => ({ s: m[0], i: m.index }));
    // prefer the one right after "Registration No"
    const lab = t.search(/Registration\s*N[o0]/i);
    let best = null;
    if (lab >= 0) best = cands.find((c) => c.i > lab && c.i - lab < 260);
    best = best || cands[0];
    if (!best) {
      const d = t.match(/Distinctive\s*No\.?\s*\*{0,2}\s*[:;]?\s*([A-Z0-9][A-Z0-9\- ]{4,30}?)(?:\s{2,}|\n|ENERGY|REGISTRATION|Date)/i);
      return d ? clean(d[1]) : '';
    }
    return fixReg(best.s);
  }
  // top box (registration no., SWL, expiry) sits above "OWNER AND WORKPLACE DETAILS" on the new layout
  const head = (t) => { const k = t.search(/OWNER\s*AND\s*WORK|Owner\s*of\s*Lifting/i); return k > 0 ? t.slice(0, k) : t.slice(0, 900); };
  function swl(text) {
    const fromLabel = (t) => { const i = t.search(/Max[.,]?\s*Safe\s*Working\s*Load/i); if (i < 0) return null;
      return t.slice(i, i + 700).match(/Load\s*[:;]?[\s\S]*?(\d[\d,]*(?:\.\d+)?)\s*(kg|KG|Kg|ton|TON)\b/); };
    const m = fromLabel(text) || head(text).match(/(\d[\d,]*(?:\.\d+)?)\s*(kg|KG|Kg)\b/);
    if (!m) return null;
    let v = parseFloat(m[1].replace(/,/g, '')); if (/^t/i.test(m[2])) v *= 1000;
    return v > 0 && v < 1e6 ? Math.round(v) : null;
  }
  function expiry(text) {
    const i = text.search(/Expiry\s*Da/i);
    const m = (i >= 0 && text.slice(i, i + 400).match(DATE)) || head(text).match(DATE);
    return m ? iso(m) : '';
  }
  function field(text, label, stops) {
    const re = new RegExp(label + '\\s*[:;.+1]?\\s*(.+)', 'i'); const m = text.match(re); if (!m) return '';
    let v = m[1]; for (const s of stops) { const k = v.search(new RegExp(s, 'i')); if (k > 0) v = v.slice(0, k); }
    return clean(v.replace(/^[:;.+1]\s+/, ''));
  }
  function guessType(s) {
    s = s.toLowerCase();
    if (/winch/.test(s)) return 'winch';
    if (/chain\s*block|hoist/.test(s)) return 'block';
    if (/web+ing|polyester|fibre|fiber/.test(s)) return 'web';
    if (/wire\s*rope/.test(s)) return 'wire';
    if (/shackle/.test(s)) return 'shackle';
    if (/chain/.test(s)) return 'chain';
    if (/crane/.test(s)) return 'crane';
    return 'other';
  }
  function parseCert(text) {
    const t = String(text || '');
    let reg = regNo(t);
    const cls = field(t, 'EQUIPMENT\\s*CLASS', ['OWNER', 'Classification', '\\s{3,}']) || (/LIFTING\s*GEAR/i.test(t) ? 'Lifting Gear' : '');
    const desc = field(t, '(?:EQUIPMENT\\s*DESCRIPTION|EQUIPMENT\\s*:|Type and Description of Lifting Equipment|Type and Description)', ['YEAR OF', 'COUNTRY', 'Classification', 'QTY', '\\s{3,}']);
    const brand = field(t, '(?:BRAND AND MODEL|Brand Name)', ['ENERGY', 'FLY JIB', 'Distinctive', '\\s{3,}']);
    // the class line is read more reliably than the 2nd letter of the number
    const pfx = /lifting\s*gear/i.test(cls) ? 'LG' : /appliance/i.test(cls) ? 'LA' : /machine|crane/i.test(cls) ? 'LM' : '';
    if (pfx && /^L[A-Z]\d/.test(reg) && reg.slice(0, 2) !== pfx && !/^LP/.test(reg)) reg = pfx + reg.slice(2);
    const q1 = t.match(/QTY\s*[:;.]?\s*(\d+)/i); const q2 = reg.match(/-?(\d+)\s*TO\s*(\d+)/);
    const qty = q1 ? +q1[1] : q2 ? (+q2[2] - +q2[1] + 1) : 1;
    const kind = /^LG/.test(reg) || /lifting gear/i.test(cls) ? 'LG' : 'LM';
    const type = guessType(`${cls} ${desc}`);
    return { reg, swl: swl(t), exp: expiry(t), cls, desc, brand, qty: qty > 0 && qty < 500 ? qty : 1, kind: type === 'block' || type === 'winch' ? 'LM' : kind, type };
  }

  // ---------- browser: file -> text + page images ----------
  async function pdfPages(file, maxPages) {
    const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const out = [];
    for (let n = 1; n <= Math.min(pdf.numPages, maxPages); n++) {
      const pg = await pdf.getPage(n);
      const tc = await pg.getTextContent();
      // group text items into lines by y so the label/value order matches the printed layout
      const rows = new Map();
      for (const it of tc.items) { const y = Math.round(it.transform[5] / 3); (rows.get(y) || rows.set(y, []).get(y)).push(it); }
      const text = [...rows.entries()].sort((a, b) => b[0] - a[0]).map(([, its]) => its.sort((a, b) => a.transform[4] - b.transform[4]).map((i) => i.str).join('  ')).join('\n');
      const vp0 = pg.getViewport({ scale: 1 }); const sc = 2000 / Math.max(vp0.width, vp0.height);
      const vp = pg.getViewport({ scale: sc }); const cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height;
      const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
      await pg.render({ canvasContext: cx, viewport: vp }).promise;
      out.push({ text, canvas: cv });
    }
    return out;
  }
  async function imageCanvas(file) {
    let bmp; try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch { bmp = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); }); }
    const sc = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * sc); cv.height = Math.round(bmp.height * sc);
    const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(bmp, 0, 0, cv.width, cv.height);
    return cv;
  }
  let worker = null;
  async function ocr(canvas, onProgress) {
    if (!worker) {
      worker = await Tesseract.createWorker('eng', 1, {
        // absolute URLs: the worker resolves relative paths against its own folder
        workerPath: new URL('lib/tess/worker.min.js', location.href).href, corePath: new URL('lib/tess/', location.href).href, langPath: new URL('lib/tess', location.href).href,
        logger: (m) => onProgress && m.status === 'recognizing text' && onProgress(m.progress),
      });
    }
    const { data } = await worker.recognize(canvas); return data.text;
  }
  const toJpeg = (cv) => new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.82));
  // returns { fields, pages: [jpeg Blob], source: 'text'|'ocr' }
  async function readCert(file, onProgress) {
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    const pages = isPdf ? await pdfPages(file, 4) : [{ text: '', canvas: await imageCanvas(file) }];
    let text = pages.map((p) => p.text).join('\n'); let source = 'text';
    if (text.replace(/\s/g, '').length < 80) { text = await ocr(pages[0].canvas, onProgress); source = 'ocr'; }
    const blobs = []; for (const p of pages) blobs.push(await toJpeg(p.canvas));
    return { fields: parseCert(text), pages: blobs, source, text };
  }
  const api = { parseCert, fixReg, readCert };
  if (typeof module !== 'undefined') module.exports = api; else root.LPCert = api;
})(this);
