/* Mammoth CRM — field assistant engine.
   You describe a job in plain words (typed or spoken) and attach photos or videos from the site. The assistant turns that into
   a client, a job, and estimate lines priced from your own price book, then shows it back to you for a yes before anything is saved.
   - With an AI key in the connector (SEO → Setup), the AI reads the words and looks at the photos and video frames.
   - Without one, a built-in reader still picks out the name, phone, email, address, and the price book items it recognizes.
   Both return the same draft shape, so the review screen and saving never change. A future texting connector can hand in the
   same { text, files } and reuse everything here. */
(function () {
  'use strict';
  const MT = window.MT;
  const u = MT.u, store = MT.store, calc = MT.calc;

  const MAX_IMAGES = 12;
  const FRAMES_PER_VIDEO = 6;
  const EDGE = 1280;

  /* ================= Photos and video frames ================= */
  function canvasJPEG(src, w, h) {
    const scale = Math.min(1, EDGE / Math.max(w || 1, h || 1));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * scale));
    c.height = Math.max(1, Math.round(h * scale));
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    const url = c.toDataURL('image/jpeg', 0.72);
    return { media_type: 'image/jpeg', data: url.slice(url.indexOf(',') + 1), preview: url };
  }
  function imageFrame(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => { try { resolve([canvasJPEG(img, img.naturalWidth, img.naturalHeight)]); } catch (e) { reject(e); } URL.revokeObjectURL(url); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read ' + (file.name || 'a photo') + '.')); };
      img.src = url;
    });
  }
  /** Takes evenly spaced still frames from a video, so the AI can "watch" it. */
  function videoFrames(file, n) {
    return new Promise((resolve, reject) => {
      const v = document.createElement('video');
      const url = URL.createObjectURL(file);
      const out = [];
      let done = false;
      const finish = (err) => { if (done) return; done = true; URL.revokeObjectURL(url); v.removeAttribute('src'); if (out.length) resolve(out); else reject(err || new Error('Could not read the video ' + (file.name || '') + '.')); };
      v.muted = true; v.playsInline = true; v.preload = 'auto';
      v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
      setTimeout(() => finish(new Error('The video took too long to read.')), 45000);
      v.onerror = () => finish();
      v.onloadeddata = async () => {
        const dur = isFinite(v.duration) && v.duration > 0 ? v.duration : 1;
        const count = dur < 4 ? Math.min(2, n) : n;
        for (let i = 0; i < count && !done; i++) {
          const t = Math.min(dur - 0.05, (dur * (i + 0.5)) / count);
          await new Promise((r) => { const on = () => { v.removeEventListener('seeked', on); r(); }; v.addEventListener('seeked', on); v.currentTime = Math.max(0, t); setTimeout(r, 4000); });
          try { if (v.videoWidth) { const f = canvasJPEG(v, v.videoWidth, v.videoHeight); f.at = t; out.push(f); } } catch (e) { /* skip this frame */ }
        }
        finish();
      };
      v.src = url;
    });
  }
  /** Turns the attached files into small JPEGs for the AI. Videos give several frames each. */
  async function prepare(files, onStep) {
    const imgs = files.filter((f) => f.type.startsWith('image/'));
    const vids = files.filter((f) => f.type.startsWith('video/'));
    const out = [], errors = [];
    const perVideo = vids.length ? Math.max(2, Math.min(FRAMES_PER_VIDEO, Math.floor((MAX_IMAGES - Math.min(imgs.length, MAX_IMAGES / 2)) / vids.length))) : 0;
    for (const f of imgs) {
      if (out.length >= (vids.length ? MAX_IMAGES / 2 : MAX_IMAGES)) break;
      if (onStep) onStep('Reading photo ' + (out.length + 1));
      try { out.push(...(await imageFrame(f))); } catch (e) { errors.push(e.message); }
    }
    for (let i = 0; i < vids.length; i++) {
      if (out.length >= MAX_IMAGES) break;
      if (onStep) onStep('Watching video ' + (i + 1) + ' of ' + vids.length);
      try { out.push(...(await videoFrames(vids[i], Math.min(perVideo, MAX_IMAGES - out.length)))); } catch (e) { errors.push(e.message); }
    }
    return { images: out, errors };
  }

  /* ================= What the AI is told ================= */
  const STR = { type: 'string' }, NUM = { type: 'number' };
  const obj = (props) => ({ type: 'object', properties: props, required: Object.keys(props), additionalProperties: false });
  const SCHEMA = obj({
    summary: STR,
    client: obj({ name: STR, phone: STR, email: STR, address: STR, city: STR, company: STR, notes: STR }),
    job: obj({ title: STR, address: STR, city: STR, scope: STR, siteNotes: STR, hazards: { type: 'array', items: STR } }),
    items: { type: 'array', items: obj({ priceBookId: STR, desc: STR, qty: NUM, unit: STR, price: NUM, needsPrice: { type: 'boolean' } }) },
    addons: { type: 'array', items: obj({ addonId: STR, qty: NUM }) },
    equipment: { type: 'array', items: obj({ equipmentId: STR, hours: NUM }) },
    crewHours: NUM,
    missing: { type: 'array', items: STR },
  });

  function system() {
    const co = store.state.settings.company || {};
    return 'You are the field assistant for ' + (co.name || 'a tree service') + '. The owner or a crew lead is standing at a job site and has described the job, ' +
      'sometimes with photos or still frames from a site video. Turn it into a draft estimate the owner will check before anything is saved.\n' +
      'Rules:\n' +
      '- Use only what the message and pictures show. Never invent a client name, phone, email, or address; leave a field empty if it was not given.\n' +
      '- Price work only from the PRICE BOOK and ADD-ONS below, using their ids and prices exactly. Never make up a price. If work is needed that is not in the price book, add a line with priceBookId "", price 0, and needsPrice true.\n' +
      '- Pick the price book size (small, medium, large) from the heights or trunk sizes given. When the message does not say and the pictures do not make it clear, pick the most likely size and say in "missing" that the size should be confirmed.\n' +
      '- Add-ons such as a crane, a sub, or rentals are only added when the message asks for them or the pictures clearly need them (say why in siteNotes).\n' +
      '- crewHours is your best guess at crew hours on site. Equipment hours usually match it.\n' +
      '- job.scope is the scope of work written for the homeowner: plain, specific sentences listing each tree and what will be done, including cleanup and stump work if mentioned. No prices in it.\n' +
      '- job.siteNotes and job.hazards are for the crew only (access, gates, power lines, structures, pets, ground conditions).\n' +
      '- "missing" lists short questions about anything the owner should confirm before sending.\n' +
      '- "summary" is a short read-back to the owner, like a text message: who, where, and what work, in 2 or 3 sentences.';
  }
  function context() {
    const s = store.state;
    const pb = s.settings.priceBook.map((p) => p.id + ' | ' + p.name + ' | $' + p.price + ' per ' + p.unit).join('\n');
    const ad = (s.overhead.addons || []).map((a) => a.id + ' | ' + a.name + ' | $' + (Math.round(calc.addonPrice(a) * 100) / 100) + ' per ' + calc.addonUnitLabel(a.unit)).join('\n');
    const eq = (s.overhead.equipment || []).map((e) => e.id + ' | ' + e.name).join('\n');
    const yard = (s.settings.branding && s.settings.branding.yard) || '';
    return 'PRICE BOOK (id | item | price)\n' + pb + '\n\nADD-ONS (id | item | price)\n' + (ad || '(none)') + '\n\nEQUIPMENT (id | name)\n' + (eq || '(none)') +
      '\n\nCrew day: ' + (u.num(s.overhead.hoursPerDay) || 8) + ' hours. Typical crew size: ' + (u.num(s.overhead.crewSize) || 3) + '.' + (yard ? ' Yard: ' + yard + '.' : '') + ' Today is ' + u.todayISO() + '.';
  }

  /* ================= Reading without AI ================= */
  const SIZE = [[/\b(huge|massive|giant|large|big|tall|60\s*(ft|feet|')\+?|[6-9]\d\s*(ft|feet|'))/i, 'large'], [/\b(medium|mid|[3-5]\d\s*(ft|feet|'))/i, 'medium'], [/\b(small|little|short|[1-2]\d\s*(ft|feet|'))/i, 'small']];
  const NUMS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  function qtyBefore(text, re) {
    const m = text.match(new RegExp('\\b(\\d+|a|an|one|two|three|four|five|six|seven|eight|nine|ten)\\s+(?:\\w+\\s+){0,3}?' + re.source, 'i'));
    if (!m) return 1;
    return /^\d+$/.test(m[1]) ? +m[1] : NUMS[m[1].toLowerCase()] || 1;
  }
  function basic(text) {
    const t = String(text || '');
    const pick = (re) => { const m = t.match(re); return m ? m[1].trim() : ''; };
    const email = pick(/([^\s@<>(),;:]+@[^\s@<>(),;:]+\.[a-z]{2,})/i);
    const phone = pick(/((?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4})/);
    const name = pick(/(?:\b[Hh]ome\s?owner(?:['’]s)?(?: name)?(?: is)?|\b[Cc]lient(?:['’]s)?(?: name)?(?: is)?|\b[Cc]ustomer(?:['’]s)?(?: name)?(?: is)?|\b[Nn]ame is|\b[Ff]or)\s*[:,-]?\s*([A-Z][a-z'’-]+(?:\s+[A-Z][a-z'’-]+){1,2})/) ||
      pick(/^([A-Z][a-z'’-]+\s+[A-Z][a-z'’-]+)\b/m);
    const addrM = t.match(/\b(\d{1,6}\s+(?:[NSEW]\.?\s+)?[A-Za-z0-9.'’ ]{2,40}?\s(?:St|Street|Ave|Avenue|Rd|Road|Ln|Lane|Dr|Drive|Ct|Court|Blvd|Boulevard|Way|Pl|Place|Cir|Circle|Ter|Terrace|Pkwy|Parkway|Hwy|Highway|Trl|Trail)\b\.?)(?:\s*,?\s*([A-Z][A-Za-z .'-]+?(?:,\s*[A-Z]{2})?(?:\s+\d{5})?)(?=[.\n;]|$|\s+(?:the|homeowner|name|phone|email|scope|they|she|he)\b))?/);
    const s = store.state, pb = s.settings.priceBook;
    const find = (re) => pb.find((p) => re.test(p.name));
    const items = [], missing = [];
    const add = (p, qty, note) => { if (p && !items.some((x) => x.priceBookId === p.id)) items.push({ priceBookId: p.id, desc: p.name, qty, unit: p.unit, price: p.price, needsPrice: false }); if (note) missing.push(note); };
    if (/\b(remov|take\s+down|cut\s+down|drop)\w*/i.test(t)) {
      const size = (SIZE.find(([re]) => re.test(t)) || [null, 'medium'])[1];
      const p = find(new RegExp('removal.*' + size, 'i')) || find(/removal/i);
      add(p, qtyBefore(t, /trees?\b/), SIZE.some(([re]) => re.test(t)) ? '' : 'Confirm the tree size (I used medium).');
    }
    if (/\b(trim|prun|thin)\w*/i.test(t)) add(find(/thinning|pruning/i), qtyBefore(t, /trees?\b/));
    if (/\bdead\s*wood|\bdeadwood|dead (limbs|branches)/i.test(t)) add(find(/deadwood/i), 1);
    if (/\b(raise|clearance|lift)\b/i.test(t)) add(find(/raising|clearance/i), 1);
    if (/\bstump/i.test(t)) {
      const inch = t.match(/(\d{1,3})\s*(?:"|in\b|inch)/i);
      if (inch) add(find(/stump.*inch/i), +inch[1]); else add(find(/stump.*minimum/i) || find(/stump/i), qtyBefore(t, /stumps?\b/), 'Confirm stump sizes (I used the minimum).');
    }
    if (/\bcabl|brac/i.test(t)) add(find(/cabling/i), 1);
    if (/\bstorm|emergency/i.test(t)) add(find(/emergency/i), 2);
    if (!items.length) { items.push({ priceBookId: '', desc: 'Tree work as described', qty: 1, unit: 'job', price: 0, needsPrice: true }); missing.push('Add the price.'); }
    const addons = [];
    (s.overhead.addons || []).forEach((a) => { const key = String(a.name).split(/[\s(,]/)[0]; if (key.length > 3 && new RegExp('\\b' + key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i').test(t)) addons.push({ addonId: a.id, qty: 1 }); });
    if (!name) missing.push('Who is the homeowner?');
    if (!phone && !email) missing.push('Add a phone number or email for the homeowner.');
    if (!addrM) missing.push('What is the job site address?');
    const scope = t.replace(/\s+/g, ' ').trim();
    return {
      summary: [name || 'A client', addrM ? 'at ' + addrM[1] : '', '— ' + items.map((x) => (x.qty > 1 ? x.qty + ' × ' : '') + x.desc.toLowerCase()).join(', ')].filter(Boolean).join(' ') + '.',
      client: { name, phone, email, address: addrM ? addrM[1] : '', city: addrM && addrM[2] ? addrM[2].trim() : '', company: '', notes: '' },
      job: { title: items[0].desc, address: addrM ? addrM[1] : '', city: addrM && addrM[2] ? addrM[2].trim() : '', scope, siteNotes: '', hazards: [] },
      items, addons, equipment: [], crewHours: Math.max(2, Math.round(items.reduce((n, x) => n + u.num(x.price) * u.num(x.qty), 0) / 235)), missing,
    };
  }

  /* ================= Drafting ================= */
  const assistant = {
    SCHEMA,
    prepare,
    basic,
    /** Which connector runs the AI: the Mammoth Connector (v5+, AI_KEY set) first, else the SEO connector's AI. */
    route() {
      const pc = MT.pay && MT.pay.connected() && MT.pay.cfg();
      if (pc && pc.ai && u.num(pc.version) >= 5) return { post: (body) => MT.pay.post('ai', body), photos: true };
      if (MT.seoAI && MT.seoAI.available()) { const st = MT.seo.state.settings.connector.status; return { post: (body) => MT.seo.conn.post('ai', body), photos: !!(st && st.version >= 2) }; }
      return null;
    },
    /** True when a connector has an AI key, so the assistant can read photos and everyday wording. */
    aiReady() { return !!assistant.route(); },
    aiSeesPhotos() { const r = assistant.route(); return !!(r && r.photos); },
    /** Where setup stands, for the help panel: 'ready', 'needs-update' (connector older than v5), 'needs-key', or 'no-connector'. */
    setupState() {
      if (assistant.aiReady()) return 'ready';
      if (!(MT.pay && MT.pay.connected())) return 'no-connector';
      return u.num(MT.pay.cfg().version) < 5 ? 'needs-update' : 'needs-key';
    },
    async draft(text, files, onStep) {
      files = files || [];
      const step = onStep || (() => {});
      let images = [], errors = [];
      const via = assistant.route();
      if (via && via.photos && files.length) { const r = await prepare(files, step); images = r.images; errors = r.errors; }
      if (via) {
        step(images.length ? 'Looking at ' + images.length + ' pictures and writing the estimate' : 'Writing the estimate');
        try {
          const r = await via.post({
            system: system(),
            prompt: 'MESSAGE FROM THE FIELD\n' + (String(text || '').trim() || '(no words, only pictures)') + (images.length ? '\n\n' + images.length + ' pictures are attached' + (files.some((f) => f.type.startsWith('video/')) ? ' (some are frames taken from a site video, in order)' : '') + '.' : '') + '\n\n' + context(),
            schema: SCHEMA,
            images: images.map((x) => ({ media_type: x.media_type, data: x.data })),
            maxTokens: 6000,
            effort: 'medium',
          });
          const d = normalize(JSON.parse(r.text));
          d.source = 'ai'; d.model = r.model || ''; d.pictures = images.length; d.errors = errors;
          return d;
        } catch (e) {
          const d = normalize(basic(text));
          d.source = 'basic'; d.aiError = e.message; d.errors = errors;
          return d;
        }
      }
      const d = normalize(basic(text));
      d.source = 'basic'; d.errors = errors;
      return d;
    },
    /** Line totals for the review screen, using the same math as the estimator. */
    totals(d) { return calc.estimate(Object.assign({ taxRate: store.state.settings.taxRate || 0 }, toEstimate(d, '')), store.state); },
    /** Finds the client already in the CRM, if any. */
    match(d) {
      const c = clean(d.client);
      const dg = (x) => String(x || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
      const list = store.state.customers;
      // A phone or email match beats a name match: two clients can share a name.
      return (dg(c.phone).length === 10 && list.find((x) => dg(x.phone) === dg(c.phone))) ||
        (c.email && list.find((x) => x.email && x.email.toLowerCase() === c.email.toLowerCase())) ||
        (c.name && list.find((x) => x.name.toLowerCase() === c.name.toLowerCase() && (!c.address || !x.address || x.address.toLowerCase() === c.address.toLowerCase()) && !(dg(c.phone).length === 10 && dg(x.phone).length === 10))) || null;
    },
    /** Saves everything: client (new or matched), the estimate (and its deal), and a job cam folder with the files. */
    async save(d, files, opts) {
      opts = opts || {};
      const s = store.state;
      let c = opts.customerId ? store.customer(opts.customerId) : opts.forceNew ? null : assistant.match(d);
      const fresh = clean(d.client);
      if (c) {
        ['phone', 'email', 'address', 'city', 'company'].forEach((k) => { if (!c[k] && fresh[k]) c[k] = fresh[k]; });
        if (fresh.notes && !(c.notes || '').includes(fresh.notes)) c.notes = [c.notes, fresh.notes].filter(Boolean).join('\n');
      } else {
        c = Object.assign({ id: u.uid('c'), source: '', type: fresh.company ? 'Commercial' : 'Residential', createdAt: u.todayISO() }, fresh);
        if (!c.name) c.name = 'New client ' + u.todayISO();
        s.customers.unshift(c);
        store.log('customer', 'Added client ' + c.name + ' (field assistant)', { customerId: c.id });
      }
      const e = MT.views.estimator.createFrom(toEstimate(d, c.id));
      if (!e) throw new Error('The estimate could not be saved.');
      const deal = store.deal(e.dealId);
      const crewNotes = [d.job.siteNotes, d.job.hazards.length ? 'Hazards: ' + d.job.hazards.join('; ') : ''].filter(Boolean).join('\n');
      if (deal && crewNotes) deal.notes = [deal.notes, crewNotes].filter(Boolean).join('\n');
      store.log('estimate', 'Field assistant drafted ' + e.number + ' for ' + c.name, { customerId: c.id, dealId: e.dealId });
      let folder = null;
      if (files && files.length) {
        folder = { id: u.uid('jf'), name: e.title || 'Site visit', customerId: c.id, dealId: e.dealId, address: e.jobAddress, status: 'pending', notes: [d.job.scope, crewNotes].filter(Boolean).join('\n\n'), media: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
        s.jobFolders.unshift(folder);
        MT.media.persist();
        for (const f of files) {
          try { const rec = await MT.media.ingest(f); rec.tag = 'before'; folder.media.push(rec); } catch (err) { /* the estimate is still saved */ }
        }
        store.log('jobcam', 'Site photos from the field assistant: "' + folder.name + '"', { customerId: c.id, dealId: e.dealId });
      }
      store.save();
      if (folder && folder.media.length && MT.sync.ready() && MT.sync.cfg().mediaAuto) MT.media.backupAll().catch(() => null);
      return { customer: c, estimate: e, folder };
    },
  };

  function clean(c) {
    const row = [c.name, c.phone, c.email, c.address, c.city, c.company, c.notes].map((x) => String(x || '').trim());
    const out = MT.clientImport.toClient(row, { name: 0, phone: 1, email: 2, address: 3, city: 4, company: 5, notes: 6 });
    ['name', 'phone', 'email', 'address', 'city', 'company', 'notes'].forEach((k) => { if (out[k] == null) out[k] = ''; });
    return { name: out.name, phone: out.phone, email: out.email, address: out.address, city: out.city, company: out.company, notes: out.notes };
  }

  /** Keeps only what the CRM knows: real price book, add-on, and equipment ids, sensible numbers. */
  function normalize(d) {
    const s = store.state;
    d = d || {};
    const str = (x) => String(x == null ? '' : x).trim();
    const pos = (x, dflt) => { const n = u.num(x); return n > 0 ? n : dflt; };
    const client = d.client || {}, job = d.job || {};
    const pb = (id) => s.settings.priceBook.find((p) => p.id === id);
    const items = (Array.isArray(d.items) ? d.items : []).map((x) => {
      const p = pb(str(x.priceBookId));
      return p
        ? { priceBookId: p.id, desc: str(x.desc) || p.name, qty: pos(x.qty, 1), unit: p.unit, price: p.price, needsPrice: false }
        : { priceBookId: '', desc: str(x.desc) || 'Tree work', qty: pos(x.qty, 1), unit: str(x.unit) || 'job', price: Math.max(0, u.num(x.price)), needsPrice: !(u.num(x.price) > 0) };
    }).filter((x) => x.desc);
    const addons = (Array.isArray(d.addons) ? d.addons : []).map((x) => ({ addonId: str(x.addonId), qty: pos(x.qty, 1) })).filter((x) => (s.overhead.addons || []).some((a) => a.id === x.addonId));
    const equipment = (Array.isArray(d.equipment) ? d.equipment : []).map((x) => ({ equipmentId: str(x.equipmentId), hours: pos(x.hours, 1) })).filter((x) => (s.overhead.equipment || []).some((q) => q.id === x.equipmentId));
    return {
      summary: str(d.summary),
      client: { name: str(client.name), phone: str(client.phone), email: str(client.email), address: str(client.address), city: str(client.city), company: str(client.company), notes: str(client.notes) },
      job: { title: str(job.title) || (items[0] && items[0].desc) || 'Tree work', address: str(job.address) || str(client.address), city: str(job.city) || str(client.city), scope: str(job.scope), siteNotes: str(job.siteNotes), hazards: (Array.isArray(job.hazards) ? job.hazards : []).map(str).filter(Boolean) },
      items: items.length ? items : [{ priceBookId: '', desc: 'Tree work as described', qty: 1, unit: 'job', price: 0, needsPrice: true }],
      addons, equipment,
      crewHours: Math.min(200, pos(d.crewHours, 4)),
      missing: (Array.isArray(d.missing) ? d.missing : []).map(str).filter(Boolean),
    };
  }

  function toEstimate(d, customerId) {
    const s = store.state;
    const lines = d.items.map((x) => ({ desc: x.desc, qty: u.num(x.qty), unit: x.unit, price: u.num(x.price) }));
    d.addons.forEach((x) => {
      const a = (s.overhead.addons || []).find((y) => y.id === x.addonId);
      if (a) lines.push({ desc: a.name, qty: u.num(x.qty) || 1, unit: calc.addonUnitLabel(a.unit), price: Math.round(calc.addonPrice(a) * 100) / 100, cost: u.num(a.cost) });
    });
    return {
      customerId,
      title: d.job.title,
      jobAddress: [d.job.address, d.job.city].filter(Boolean).join(', '),
      items: lines,
      crewHours: u.num(d.crewHours) || 4,
      equipment: d.equipment.map((x) => ({ equipmentId: x.equipmentId, hours: u.num(x.hours) || u.num(d.crewHours) || 1 })),
      notes: d.job.scope,
    };
  }

  MT.assistant = assistant;
})();
