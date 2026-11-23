/* Mammoth CRM — Field assistant screen: talk or type the job, attach site photos or video, check the read-back, create the estimate. */
(function () {
  'use strict';
  const MT = window.MT;
  const u = MT.u, ui = MT.ui, store = MT.store;
  const A = () => MT.assistant;
  const DRAFT_KEY = 'mammothcrm.assistant.text';

  const view = { title: 'Field assistant', step: 'compose', text: null, files: [], draft: null, forceNew: false, busy: '' };
  const readText = () => { try { return localStorage.getItem(DRAFT_KEY) || ''; } catch (e) { return ''; } };
  const keepText = (t) => { try { if (t) localStorage.setItem(DRAFT_KEY, t); else localStorage.removeItem(DRAFT_KEY); } catch (e) { /* private mode */ } };
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;

  view.render = function (root) {
    if (view.text == null) view.text = readText();
    if (view.step === 'review' && view.draft) return renderReview(root);
    renderCompose(root);
  };

  /* ================= Step 1: tell it about the job ================= */
  function renderCompose(root) {
    const ai = A().aiReady();
    root.innerHTML = `
      <div class="stack fa">
        <section class="panel">
          <div class="panel-head"><h3>Tell me about the job</h3>${ai ? ui.badge('AI on', 'good') : ui.badge('Basic reader', '')}</div>
          <p class="hint">Say or type it the way you'd text it: the homeowner's name, phone or email, the address, and the work. Then attach a video or photos of the site.</p>
          <label class="field"><span class="sr-only">Job details</span>
            <textarea class="input fa-text" id="fa-text" rows="7" placeholder="Example: Homeowner is Dana Whitaker, 614-555-0142, dana@example.com. 412 Oak St, Dublin. Take down the big dead ash in the back yard, about 70 ft, over the fence. Grind the stump, haul everything away. Gate on the left side, dog in the yard.">${u.esc(view.text)}</textarea></label>
          <div class="btn-row fa-actions">
            ${Speech ? `<button class="btn ghost" id="fa-mic" type="button" aria-pressed="false">${micIcon()}<span>Talk</span></button>` : '<span class="hint">Tip: tap the microphone on your keyboard to talk instead of typing.</span>'}
            <label class="btn ghost" for="fa-file">${camIcon()}<span>Add video or photos</span></label>
            <input type="file" id="fa-file" accept="image/*,video/*" multiple hidden>
          </div>
          <div class="fa-files" id="fa-files">${filesHTML()}</div>
        </section>
        <div class="btn-row fa-go">
          <button class="btn primary lg" id="fa-draft" ${view.busy ? 'disabled' : ''}>${view.busy ? u.esc(view.busy) + '…' : 'Draft the estimate'}</button>
          ${view.text || view.files.length ? '<button class="btn ghost" id="fa-clear">Start over</button>' : ''}
        </div>
        ${setupNote(ai)}
      </div>`;
    const ta = u.qs('#fa-text', root);
    ta.addEventListener('input', () => { view.text = ta.value; keepText(ta.value); });
    u.qs('#fa-file', root).addEventListener('change', (e) => {
      const add = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/') || f.type.startsWith('video/'));
      view.files = view.files.concat(add);
      e.target.value = '';
      u.qs('#fa-files', root).innerHTML = filesHTML(); bindFiles(root);
    });
    bindFiles(root);
    const mic = u.qs('#fa-mic', root);
    if (mic) mic.addEventListener('click', () => toggleMic(mic, ta));
    const clr = u.qs('#fa-clear', root);
    if (clr) clr.addEventListener('click', () => { reset(); view.render(root); });
    u.qs('#fa-draft', root).addEventListener('click', () => run(root));
  }

  function setupNote(ai) {
    if (ai) return A().aiSeesPhotos() ? '' : '<p class="note">The AI reads your words but can\'t see photos through this connector yet. Update the Mammoth Connector (steps below the Integrations → Square card) to version ' + MT.payConnector.VERSION + '.</p>';
    const st = A().setupState();
    const steps = {
      'no-connector': '<li>Set up the Mammoth Connector first: <a href="#integrations">Integrations → Square</a>.</li>',
      'needs-update': '<li>Go to <a href="#integrations">Integrations → Square</a>, copy the connector code, paste it over the old code in Apps Script, and choose <b>Deploy → Manage deployments → Edit → Version: New version</b>. The web address stays the same.</li>',
      'needs-key': '',
    }[st];
    return `<section class="panel"><h3>Turn on the AI</h3>
      <p>Right now a basic reader picks out names, phone numbers, emails, addresses, and the price book items it recognizes. With the AI on, it understands everyday wording, looks at your photos and video, sizes the trees, and notes access problems and hazards.</p>
      <ol class="fa-steps">${steps}
        <li>Create an API key at <b>console.anthropic.com</b> (pay as you go; a typical job with a video costs a few cents to about 15 cents).</li>
        <li>In Apps Script, open <b>Project Settings → Script properties</b> and add <b>AI_KEY</b> with that key. It stays on Google's servers, never on phones.</li>
        <li>Back in <a href="#integrations">Integrations → Square</a>, select <b>Save &amp; test</b> so the CRM sees the AI is on.</li></ol></section>`;
  }

  function filesHTML() {
    if (!view.files.length) return '';
    return view.files.map((f, i) => `<div class="fa-file" data-i="${i}">
        <span class="fa-kind">${f.type.startsWith('video/') ? 'Video' : 'Photo'}</span>
        <span class="fa-name">${u.esc(f.name || 'Untitled')}</span><span class="row-sub">${(f.size / 1048576).toFixed(1)} MB</span>
        <button class="icon-btn" data-rm="${i}" aria-label="Remove ${u.esc(f.name || 'file')}">&times;</button></div>`).join('');
  }
  function bindFiles(root) {
    u.qsa('[data-rm]', root).forEach((b) => b.addEventListener('click', () => { view.files.splice(+b.dataset.rm, 1); u.qs('#fa-files', root).innerHTML = filesHTML(); bindFiles(root); }));
  }

  function toggleMic(btn, ta) {
    if (rec) { rec.stop(); return; }
    rec = new Speech();
    rec.lang = 'en-US'; rec.continuous = true; rec.interimResults = true;
    const start = ta.value && !/\s$/.test(ta.value) ? ta.value + ' ' : ta.value;
    let finalText = '';
    rec.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) { if (e.results[i].isFinal) finalText += e.results[i][0].transcript + ' '; else interim += e.results[i][0].transcript; }
      ta.value = start + finalText + interim;
      view.text = ta.value; keepText(ta.value);
    };
    rec.onerror = (e) => { if (e.error === 'not-allowed') ui.toast('Allow the microphone for this app to talk instead of typing.', 'err'); };
    rec.onend = () => { rec = null; btn.classList.remove('on'); btn.setAttribute('aria-pressed', 'false'); u.qs('span', btn).textContent = 'Talk'; };
    try { rec.start(); } catch (e) { rec = null; ui.toast('The microphone could not start.', 'err'); return; }
    btn.classList.add('on'); btn.setAttribute('aria-pressed', 'true'); u.qs('span', btn).textContent = 'Listening… tap to stop';
  }

  async function run(root) {
    if (rec) rec.stop();
    if (!String(view.text || '').trim() && !view.files.length) { ui.toast('Tell me about the job first, or attach a video or photos.', 'err'); return; }
    if (!String(view.text || '').trim() && !A().aiReady()) { ui.toast('Without the AI, I need words: the homeowner, address, and work.', 'err'); return; }
    view.busy = 'Getting started';
    view.render(root);
    const btn = () => u.qs('#fa-draft');
    try {
      view.draft = await A().draft(view.text, view.files, (msg) => { view.busy = msg; const b = btn(); if (b) b.textContent = msg + '…'; });
      view.forceNew = false;
      view.step = 'review';
      if (view.draft.aiError) ui.toast('The AI couldn\'t answer (' + view.draft.aiError + '). The basic reader filled in what it could.', 'err');
      if (MT.fx && MT.fx.play) { try { MT.fx.play('ping'); } catch (e) { /* sounds are optional */ } }
    } catch (e) {
      ui.toast(e.message || 'Something went wrong.', 'err');
    }
    view.busy = '';
    if (MT.app.route === 'assistant') view.render(u.qs('#view'));
  }

  /* ================= Step 2: "This is what I have" ================= */
  function renderReview(root) {
    const d = view.draft;
    const s = store.state;
    const match = view.forceNew ? null : A().match(d);
    const t = A().totals(d);
    const needs = d.items.filter((x) => x.needsPrice).length;
    const addonName = (id) => ((s.overhead.addons || []).find((a) => a.id === id) || {}).name || 'Add-on';
    const eqName = (id) => ((s.overhead.equipment || []).find((q) => q.id === id) || {}).name || 'Equipment';
    root.innerHTML = `
      <div class="stack fa">
        <section class="panel fa-readback">
          <div class="panel-head"><h3>Here's what I have</h3>${d.source === 'ai' ? ui.badge('AI draft' + (d.pictures ? ' · saw ' + d.pictures + ' pictures' : ''), 'good') : ui.badge('Basic reader', '')}</div>
          <p class="fa-summary">${u.esc(d.summary || 'Check the details below.')}</p>
          <p class="fa-total"><span>Estimate total</span> <b>${u.money(t.total, true)}</b>${needs ? ' <span class="neg">plus ' + needs + (needs === 1 ? ' line' : ' lines') + ' to price</span>' : ''}</p>
          ${d.missing.length ? `<div class="note"><b>Please confirm</b><ul>${d.missing.map((m) => '<li>' + u.esc(m) + '</li>').join('')}</ul></div>` : ''}
          ${(d.errors || []).length ? `<p class="hint neg">${u.esc(d.errors.slice(0, 2).join(' '))}</p>` : ''}
          <div class="btn-row fa-go">
            <button class="btn primary lg" id="fa-save">Create the estimate</button>
            <button class="btn ghost" id="fa-back">Back to my notes</button>
          </div>
        </section>

        <section class="panel">
          <div class="panel-head"><h3>Client</h3>${match ? ui.badge('Already in your CRM', 'info') : ui.badge('New client', 'good')}</div>
          ${match ? `<p class="hint">Matches <b>${u.esc(match.name)}</b>${match.phone ? ' · ' + u.esc(match.phone) : ''}${match.address ? ' · ' + u.esc(match.address) : ''}. The estimate goes on their card, and any missing details are filled in. <button class="btn ghost sm" id="fa-new">This is someone else</button></p>` : view.forceNew ? '<p class="hint">A new client will be added. <button class="btn ghost sm" id="fa-unnew">Use the matching client</button></p>' : ''}
          <div class="form-grid">
            ${field('client.name', 'Name', d.client.name)}${field('client.phone', 'Phone', d.client.phone, 'tel')}
            ${field('client.email', 'Email', d.client.email, 'email')}${field('client.company', 'Company (optional)', d.client.company)}
            ${field('job.address', 'Job site address', d.job.address)}${field('job.city', 'City', d.job.city)}
          </div>
        </section>

        <section class="panel">
          <div class="panel-head"><h3>Work</h3></div>
          <div class="form-grid">${field('job.title', 'Job title', d.job.title)}
            <label class="field"><span>Crew hours on site</span><input class="input" type="number" min="0" step="0.5" data-f="crewHours" value="${u.esc(d.crewHours)}"></label></div>
          <div class="table-wrap"><table class="items">
            <thead><tr><th>Description</th><th class="num">Qty</th><th>Unit</th><th class="num">Price</th><th class="num">Line total</th><th></th></tr></thead>
            <tbody>${d.items.map((it, i) => `<tr data-i="${i}" class="${it.needsPrice ? 'fa-needs' : ''}">
                <td><input class="input" data-item="desc" value="${u.esc(it.desc)}" aria-label="Description"></td>
                <td class="num"><input class="input num" type="number" min="0" step="any" data-item="qty" value="${u.esc(it.qty)}" aria-label="Quantity"></td>
                <td><input class="input unit" data-item="unit" value="${u.esc(it.unit)}" aria-label="Unit"></td>
                <td class="num"><input class="input num" type="number" min="0" step="any" data-item="price" value="${u.esc(it.price)}" aria-label="Unit price"></td>
                <td class="num line-total">${u.money(u.num(it.qty) * u.num(it.price), true)}</td>
                <td><button class="icon-btn" data-del="${i}" aria-label="Remove line">&times;</button></td></tr>`).join('')}
              ${d.addons.map((x, i) => `<tr><td colspan="4">${u.esc(addonName(x.addonId))} <span class="row-sub">add-on × ${u.esc(x.qty)}</span></td><td></td><td><button class="icon-btn" data-del-addon="${i}" aria-label="Remove add-on">&times;</button></td></tr>`).join('')}
            </tbody></table></div>
          <div class="btn-row"><select class="input" id="fa-pb" aria-label="Add from price book">${u.options(s.settings.priceBook.map((p) => ({ value: p.id, label: p.name + ', ' + u.money(p.price, p.price % 1 !== 0) + '/' + p.unit })), '', 'Add from price book')}</select></div>
          ${d.equipment.length ? `<p class="hint">Equipment: ${d.equipment.map((x) => u.esc(eqName(x.equipmentId)) + ' (' + u.esc(x.hours) + ' hrs)').join(', ')}</p>` : ''}
          <label class="field"><span>Scope of work (the homeowner sees this)</span><textarea class="input" rows="4" data-f="job.scope">${u.esc(d.job.scope)}</textarea></label>
          <label class="field"><span>Crew notes (internal: access, gates, hazards)</span><textarea class="input" rows="3" data-f="job.siteNotes">${u.esc([d.job.siteNotes].concat(d.job.hazards.map((h) => 'Hazard: ' + h)).filter(Boolean).join('\n'))}</textarea></label>
        </section>
        ${view.files.length ? `<p class="hint">${view.files.length} ${view.files.length === 1 ? 'file goes' : 'files go'} into a new Job cam folder for this job, labeled "Before".</p>` : ''}
      </div>`;
    bindReview(root);
  }

  function field(path, label, value, type) {
    return `<label class="field"><span>${u.esc(label)}</span><input class="input" ${type ? 'type="' + type + '"' : ''} data-f="${path}" value="${u.esc(value)}"></label>`;
  }

  function bindReview(root) {
    const d = view.draft;
    const set = (path, v) => { const [a, b] = path.split('.'); if (b) d[a][b] = v; else d[a] = v; };
    u.qsa('[data-f]', root).forEach((el) => el.addEventListener('input', () => {
      if (el.dataset.f === 'job.siteNotes') { d.job.siteNotes = el.value; d.job.hazards = []; return; }
      set(el.dataset.f, el.dataset.f === 'crewHours' ? u.num(el.value) : el.value);
    }));
    u.qsa('[data-f^="client."]', root).forEach((el) => el.addEventListener('change', () => view.render(root)));
    u.qsa('tr[data-i] [data-item]', root).forEach((el) => el.addEventListener('change', () => {
      const it = d.items[+el.closest('tr').dataset.i];
      const k = el.dataset.item;
      it[k] = k === 'qty' || k === 'price' ? u.num(el.value) : el.value;
      if (k === 'price' && u.num(el.value) > 0) it.needsPrice = false;
      view.render(root);
    }));
    u.qsa('[data-del]', root).forEach((b) => b.addEventListener('click', () => { d.items.splice(+b.dataset.del, 1); view.render(root); }));
    u.qsa('[data-del-addon]', root).forEach((b) => b.addEventListener('click', () => { d.addons.splice(+b.dataset.delAddon, 1); view.render(root); }));
    u.qs('#fa-pb', root).addEventListener('change', (e) => {
      const p = store.state.settings.priceBook.find((x) => x.id === e.target.value);
      if (p) { d.items.push({ priceBookId: p.id, desc: p.name, qty: 1, unit: p.unit, price: p.price, needsPrice: false }); view.render(root); }
    });
    const nw = u.qs('#fa-new', root); if (nw) nw.addEventListener('click', () => { view.forceNew = true; view.render(root); });
    const un = u.qs('#fa-unnew', root); if (un) un.addEventListener('click', () => { view.forceNew = false; view.render(root); });
    u.qs('#fa-back', root).addEventListener('click', () => { view.step = 'compose'; view.render(root); });
    u.qs('#fa-save', root).addEventListener('click', async (ev) => {
      if (!d.items.length && !d.addons.length) { ui.toast('Add at least one line of work.', 'err'); return; }
      if (!d.client.name.trim()) { ui.toast('Add the homeowner\'s name.', 'err'); u.qs('[data-f="client.name"]', root).focus(); return; }
      ev.target.disabled = true; ev.target.textContent = view.files.length ? 'Saving the estimate and photos…' : 'Saving…';
      try {
        const r = await A().save(d, view.files, { forceNew: view.forceNew });
        ui.toast('Estimate ' + r.estimate.number + ' created for ' + r.customer.name + (r.folder ? ', with ' + r.folder.media.length + ' site ' + (r.folder.media.length === 1 ? 'file' : 'files') + ' in Job cam' : ''));
        reset();
        MT.app.go('estimator', { mode: 'build' });
      } catch (e) {
        ev.target.disabled = false; ev.target.textContent = 'Create the estimate';
        ui.toast(e.message || 'The estimate could not be saved.', 'err');
      }
    });
  }

  function reset() { view.step = 'compose'; view.text = ''; view.files = []; view.draft = null; view.forceNew = false; keepText(''); }

  const micIcon = () => '<svg viewBox="0 0 24 24" aria-hidden="true" class="ico"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>';
  const camIcon = () => '<svg viewBox="0 0 24 24" aria-hidden="true" class="ico"><path d="M3.5 8.5h3.2l1.8-3h7l1.8 3h3.2v11h-17z"/><circle cx="12" cy="13.5" r="3.6"/></svg>';

  MT.views = MT.views || {};
  MT.views.assistant = view;
})();
