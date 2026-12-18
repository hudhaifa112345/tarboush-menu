/* Menu app: render, item sheet, cart, three-step checkout, WhatsApp message, edit/cancel window after sending.
   Everything user-visible comes from window.RESTAURANT (data.js). Text is escaped before it reaches innerHTML. */
(function () {
  'use strict';
  const R = window.RESTAURANT;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Number(n).toLocaleString('en-US');
  const money = (n) => `${fmt(n)} ${R.currency}`;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const icon = (id) => `<svg class="i"><use href="#i-${id}"/></svg>`;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------- theme ---------- */
  const t = R.theme || {};
  const map = { bg: '--bg', card: '--card', ink: '--ink', ink2: '--ink-2', muted: '--muted', line: '--line', brand: '--brand', onBrand: '--on-brand', cta: '--cta', onCta: '--on-cta', ok: '--ok', bad: '--bad', soft: '--soft', tint: '--tint', logoBg: '--logo-bg' };
  Object.entries(map).forEach(([k, v]) => { if (t[k]) document.documentElement.style.setProperty(v, t[k]); });

  /* ---------- index ---------- */
  const items = new Map();
  R.categories.forEach((c) => c.items.forEach((it) => items.set(it.id, { ...it, cat: c.id })));
  const orderable = (it) => (it.variants && it.variants.length) || typeof it.price === 'number';
  const unit = (it, v) => (it.variants ? it.variants[v].price : it.price);
  const vName = (it, v) => (it.variants ? it.variants[v].name : '');
  const count = (n) => (n === 1 ? 'صنف واحد' : n === 2 ? 'صنفين' : n <= 10 ? `${n} أصناف` : `${n} صنف`);
  const dishes = (n) => (n === 1 ? 'طبق واحد' : n === 2 ? 'طبقين' : n <= 10 ? `${n} أطباق` : `${n} طبق`);
  const minutes = (n) => (n === 1 ? 'دقيقة' : n === 2 ? 'دقيقتين' : n <= 10 ? `${n} دقايق` : `${n} دقيقة`);
  const clock = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  /* ---------- storage (per restaurant). Stored data is untrusted: anyone can edit their own storage. ---------- */
  const KEY = 'menu-cart-v2-' + R.slug, LAST = 'menu-last-v1-' + R.slug, INFO = 'menu-info-v1-' + R.slug;
  const load = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const store = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } };
  const cleanLines = (arr) => (Array.isArray(arr) ? arr : []).filter((l) => {
    const it = l && items.get(l.id);
    if (!it || !orderable(it) || !Number.isInteger(l.qty) || l.qty < 1 || l.qty > 99 || !Number.isInteger(l.v)) return false;
    return it.variants ? l.v >= 0 && l.v < it.variants.length : l.v === -1;
  }).map((l) => ({ id: l.id, v: l.v, qty: l.qty }));
  const INFO_MAX = { name: 60, phone: 20, table: 3, address: 200, landmark: 100, notes: 200 };
  const cleanInfo = (o) => { const r = {}; Object.keys(INFO_MAX).forEach((k) => { r[k] = o && typeof o[k] === 'string' ? o[k].slice(0, INFO_MAX[k]) : ''; }); return r; };

  // The cart, the order type, and (while editing a sent order) that order's number.
  let state = { type: R.orderTypes[0], lines: [], edit: null };
  const s0 = load(KEY);
  if (s0 && typeof s0 === 'object') state = { type: s0.type, lines: cleanLines(s0.lines), edit: s0.edit };
  if (!R.orderTypes.includes(state.type)) state.type = R.orderTypes[0];
  const save = () => store(KEY, state);
  const sumOf = (lines) => lines.reduce((a, l) => { a.n += l.qty; a.sum += l.qty * unit(items.get(l.id), l.v); return a; }, { n: 0, sum: 0 });
  const totals = () => sumOf(state.lines);

  // The last order sent: the customer may edit or cancel it for R.cancelMinutes after sending.
  const WINDOW = Math.max(1, Number(R.cancelMinutes) || 5) * 60000;
  let last = load(LAST);
  if (last && typeof last === 'object' && /^\d{4}$/.test(last.no) && Number.isFinite(last.at) && last.at <= Date.now() + 60000 && Date.now() - last.at < 864e5) {
    last = { no: last.no, at: last.at, type: R.orderTypes.includes(last.type) ? last.type : R.orderTypes[0], lines: cleanLines(last.lines), info: cleanInfo(last.info), status: last.status === 'canceled' ? 'canceled' : 'sent', edited: last.edited === true };
    if (!last.lines.length) last = null;
  } else last = null;
  if (!last) store(LAST, null);
  const left = () => (last ? Math.max(0, last.at + WINDOW - Date.now()) : 0);
  const canChange = () => !!last && last.status === 'sent' && left() > 0;
  const editingLive = () => !!state.edit && canChange() && state.edit === last.no;
  if (state.edit && !(last && state.edit === last.no && last.status === 'sent')) state.edit = null;

  let view = null, step = 0, lastY = 0; // what the router shows now

  /* ---------- hero ---------- */
  document.title = `${R.name} – المنيو`;
  { // name and place each stay whole; on a narrow phone the place drops to its own line
    const h = $('#r-name'), nm = document.createElement('span');
    nm.className = 'nm'; nm.textContent = R.name; h.replaceChildren(nm);
    if (R.place) { const pl = document.createElement('span'); pl.className = 'pl'; pl.textContent = R.place; h.append(' ', pl); }
  }
  $('#r-tag').textContent = R.tagline || '';
  $('#r-hours').textContent = R.hours || '';
  $('#r-open').hidden = !R.open24;
  $('.st').hidden = !R.hours && !R.open24; // no opening hours given: no empty status line
  if (R.cover) $('#cover-img').src = R.cover; else $('#cover-img').remove();
  $('#wa-top').href = `https://wa.me/${R.whatsapp}`;
  $('#r-addr').textContent = R.address;
  $('#r-phone').textContent = R.phoneDisplay; $('#r-tel').href = 'tel:' + R.phone; $('#r-tel').setAttribute('aria-label', 'اتصال ' + R.phoneDisplay);
  // More call numbers (R.morePhones: [{ phone, display }]): one row each, under the first.
  (R.morePhones || []).reduce((prev, p) => {
    const a = $('#r-tel').cloneNode(true); a.removeAttribute('id');
    a.href = 'tel:' + p.phone; a.setAttribute('aria-label', 'اتصال ' + p.display);
    $('bdi', a).removeAttribute('id'); $('bdi', a).textContent = p.display;
    prev.after(a); return a;
  }, $('#r-tel'));
  $('#s-phone').textContent = R.phoneDisplay; $('#s-tel').href = 'tel:' + R.phone;
  $('#share').addEventListener('click', async () => {
    const data = { title: R.name, text: `منيو ${R.name}`, url: location.href.split('#')[0] };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(data.url); toast('تم نسخ رابط المنيو'); }
    } catch (e) { /* user closed the share sheet */ }
  });

  /* ---------- order type ---------- */
  const D = R.delivery || null;
  const feeRange = D ? `${fmt(D.from)} – ${fmt(D.to)} ${R.currency}` : '';
  const TYPES = {
    pickup: { label: 'استلام من داخل المطعم', sub: 'تطلب من طاولتك أو تستلمه من الكاشير', hint: 'تطلب من طاولتك أو تستلم طلبك من الكاشير.', icon: 'store', msg: 'استلام من داخل المطعم' },
    delivery: {
      label: 'توصيل إلى بيتك', icon: 'home', msg: 'توصيل إلى البيت',
      sub: D ? `${D.area} · الأجرة ${feeRange}` : 'نوصله لباب بيتك، والأجرة تتأكد على واتساب',
      hint: D ? `التوصيل ل${D.area}، والأجرة من ${fmt(D.from)} إلى ${fmt(D.to)} ${R.currency} حسب منطقتك، تتأكد على واتساب.` : 'نوصل طلبك لباب بيتك، وأجرة التوصيل تتأكد على واتساب.'
    }
  };
  if (D) $('#del-note').textContent = `التوصيل ل${D.area}. الأجرة من ${fmt(D.from)} إلى ${fmt(D.to)} ${R.currency} حسب المنطقة، والمطعم يأكدها وياك على واتساب.`;
  // Built once; switching only moves the sliding thumb and swaps the line under it, so the change is felt.
  $$('.seg').forEach((el) => {
    el.innerHTML = R.orderTypes.map((k) => `<button type="button" data-type="${k}">${icon(TYPES[k].icon)}<span>${TYPES[k].label}</span></button>`).join('');
  });
  $('#co-types').innerHTML = R.orderTypes.map((k) => `
    <label class="type"><input type="radio" name="otype" value="${k}">
      <span class="ic">${icon(TYPES[k].icon)}</span>
      <span class="tt"><b>${TYPES[k].label}</b><small>${TYPES[k].sub}</small></span>
      <span class="dot" aria-hidden="true"></span></label>`).join('');
  const hint = $('#seg-hint');
  let hintT;
  function paintTypes(animate) {
    $$('.seg').forEach((el) => {
      el.dataset.i = R.orderTypes.indexOf(state.type);
      $$('button', el).forEach((b) => { const on = b.dataset.type === state.type; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    });
    $$('#co-types input').forEach((r) => { r.checked = r.value === state.type; });
    const txt = TYPES[state.type].hint;
    clearTimeout(hintT);
    if (!animate || reduced) { hint.textContent = txt; hint.classList.remove('swap'); return; }
    hint.classList.add('swap');
    hintT = setTimeout(() => { hint.textContent = txt; hint.classList.remove('swap'); }, 160);
  }
  function setType(k) { if (!TYPES[k] || state.type === k) return; state.type = k; save(); paintTypes(true); syncCheckout(); }
  document.addEventListener('click', (e) => { const b = e.target.closest('.seg button[data-type]'); if (b) setType(b.dataset.type); });
  $('#co-types').addEventListener('change', (e) => { if (e.target.name === 'otype') setType(e.target.value); });
  paintTypes(false);

  /* ---------- menu ---------- */
  // Each choice is its own tile with its price; tapping one opens the dish with that choice already picked.
  const priceHtml = (it) => {
    if (it.variants)
      return `<span class="vlist">${it.variants.map((x, i) => `<span data-v="${i}"><span>${esc(x.short || x.name)}</span><b>${money(x.price)}</b></span>`).join('')}</span>`;
    if (it.ask) return `<span class="ask">${icon('chat')}اطلبه على واتساب</span>`;
    return typeof it.price === 'number' ? `<span class="price">${money(it.price)}</span>` : '<span class="price na">السعر عند الكاشير</span>';
  };
  const thumb = (src) => (src && src.startsWith('img/') ? 'img/t/' + src.slice(4) : src);
  // A dish with no picture yet shows the restaurant's logo on its own colour, not an empty box.
  const img = (src, w, alt = '') => src ? `<img src="${esc(src)}" alt="${esc(alt)}" width="${w}" height="${w}" loading="lazy" decoding="async">`
    : R.logo ? `<img class="ph" src="${esc(R.logo)}" alt="" width="${w}" height="${w}" loading="lazy" decoding="async">` : '';

  $('#cats-row').innerHTML = R.categories.map((c) => `<a href="#c-${esc(c.id)}" data-cat="${esc(c.id)}"${c.featured ? ' class="feat"' : ''}>${img(thumb(c.img), 34)}<span>${esc(c.name)}</span></a>`).join('');
  $('#menu').innerHTML = R.categories.map((c) => `
    <section class="sec" id="c-${esc(c.id)}" aria-labelledby="h-${esc(c.id)}">
      <div class="sec-h"><h2 id="h-${esc(c.id)}">${esc(c.name)}</h2>${c.items.length > 1 ? `<span class="cnt">${count(c.items.length)}</span>` : ''}</div>
      ${c.desc ? `<p class="sd">${esc(c.desc)}</p>` : ''}
      <div class="list">${c.items.map((it) => `
        <article class="card${it.variants ? ' has-v' : ''}${c.featured ? ' feat' : ''}" data-id="${esc(it.id)}" data-text="${esc([it.name, it.desc, ...(it.variants || []).map((x) => x.name)].join(' ').toLowerCase())}">
          ${it.ask ? `<a class="card-main" href="https://wa.me/${R.whatsapp}?text=${encodeURIComponent(`مرحبا، أريد أستفسر عن ${it.name}`)}" target="_blank" rel="noopener">` : `<button type="button" class="card-main" data-open="${esc(it.id)}" aria-label="${esc(it.name)}">`}
            <span class="txt"><span class="nm">${esc(it.name)}${it.tag ? `<span class="tag">${esc(it.tag)}</span>` : ''}</span>${it.desc ? `<span class="desc">${esc(it.desc)}</span>` : ''}<span class="pr-row">${priceHtml(it)}</span></span>
            <span class="pic">${img(thumb(it.img), 104)}</span>
          ${it.ask ? '</a>' : '</button>'}${orderable(it) ? `<button type="button" class="add" data-add="${esc(it.id)}" aria-label="أضف ${esc(it.name)}">${icon('plus')}</button>` : ''}
        </article>`).join('')}</div>
    </section>`).join('') + '<p class="empty-search" id="no-res" hidden>ما لقينا شي بهذا الاسم.</p>';

  /* ---------- search ---------- */
  const q = $('#q');
  q.addEventListener('input', () => {
    const term = q.value.trim().toLowerCase().slice(0, 40);
    let any = false;
    $$('.sec').forEach((sec) => {
      let shown = 0;
      $$('.card', sec).forEach((card) => { const ok = !term || card.dataset.text.includes(term); card.hidden = !ok; if (ok) shown++; });
      sec.hidden = !shown; if (shown) any = true;
    });
    $('#no-res').hidden = any;
    measure(); spy();
  });

  /* ---------- sticky category bar: scroll spy on cached offsets (no layout reads while scrolling) ---------- */
  const catsRow = $('#cats-row'), cats = $('#cats');
  let offs = [], curCat, spyQueued = false;
  function measure() {
    offs = $$('.sec').filter((s) => !s.hidden).map((s) => ({ id: s.id.slice(2), top: s.getBoundingClientRect().top + scrollY }));
  }
  function markCat(id) {
    $$('a', catsRow).forEach((a) => { const on = a.dataset.cat === id; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    const on = $('a.on', catsRow);
    if (on) catsRow.scrollTo({ left: on.offsetLeft - (catsRow.clientWidth - on.offsetWidth) / 2, behavior: reduced ? 'auto' : 'smooth' });
  }
  function spy() {
    spyQueued = false;
    if (view !== 'menu' || !offs.length) return;
    const line = scrollY + cats.offsetHeight + 16;
    let id = null;
    for (const o of offs) { if (o.top <= line) id = o.id; else break; }
    if (scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2) id = offs[offs.length - 1].id; // page end
    if (id !== curCat) { curCat = id; markCat(id); }
  }
  addEventListener('scroll', () => { if (!spyQueued) { spyQueued = true; requestAnimationFrame(spy); } }, { passive: true });
  addEventListener('resize', () => { measure(); spy(); });
  addEventListener('load', () => { measure(); spy(); });
  if (document.fonts) document.fonts.ready.then(() => { measure(); spy(); });
  catsRow.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-cat]'); if (!a) return; e.preventDefault();
    const sec = $('#c-' + a.dataset.cat); if (!sec) return;
    window.scrollTo({ top: sec.getBoundingClientRect().top + scrollY - cats.offsetHeight + 2, behavior: reduced ? 'auto' : 'smooth' });
  });

  /* ---------- sheets: each open sheet is a history entry, so the phone's back button closes it ---------- */
  let popWait = [], backing = false; // backing: we asked the browser to step back and wait for it
  function openSheet(d) {
    if (d.open) return;
    history.pushState({ app: 1, sheet: d.id, from: location.hash }, '', location.href);
    d.classList.remove('out');
    d.showModal(); document.body.style.overflow = 'hidden';
    void d.offsetHeight; d.classList.add('in'); // reflow first so the slide-up transition runs
  }
  function closeSheet(d) {
    if (!d.open) return Promise.resolve();
    d.classList.add('out'); d.classList.remove('in');
    return wait(reduced ? 0 : 220).then(() => { d.close(); d.classList.remove('out'); if (!$$('dialog[open]').length) document.body.style.overflow = ''; });
  }
  // Close from the page (X, backdrop, "add"): step back over the sheet's history entry; popstate does the closing.
  function dismiss(d) {
    if (!(history.state && history.state.sheet === d.id)) return closeSheet(d);
    if (backing) return Promise.resolve();
    return new Promise((resolve) => {
      let done = false;
      const fin = () => { if (!done) { done = true; closeSheet(d).then(resolve); } };
      backing = true; popWait.push(fin); history.back();
      setTimeout(fin, 1500); // in case the browser never reports the step back
      setTimeout(() => { backing = false; }, 3000);
    });
  }
  $$('dialog.sheet').forEach((d) => {
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) dismiss(d); });
    d.addEventListener('cancel', (e) => { e.preventDefault(); dismiss(d); });
    // Closed some other way (the browser's own close on Android back): drop its history entry too.
    d.addEventListener('close', () => { if (!backing && history.state && history.state.sheet === d.id) { backing = true; history.back(); } });
  });

  /* ---------- item sheet: picture, name, contents, price, choices, quantity ---------- */
  const itemSheet = $('#item-sheet');
  let cur = null; // { it, v, qty }
  function openItem(id, pick) {
    const it = items.get(id); if (!it) return;
    if (!orderable(it)) { toast('سعر هذا الصنف عند الكاشير'); return; }
    const v = it.variants ? (Number.isInteger(pick) && pick >= 0 && pick < it.variants.length ? pick : 0) : -1;
    cur = { it, v, qty: 1 };
    $('#it-body').innerHTML = `
      ${it.img ? `<div class="it-img${it.tall ? ' tall' : ''}"><img src="${esc(it.img)}" alt="${esc(it.name)}" width="720" height="540"></div>` : ''}
      <div class="pad">
        <h2 id="it-h">${esc(it.name)}</h2>
        ${it.desc ? `<div class="contains"><b>يحتوي على</b><p>${esc(it.desc)}</p></div>` : ''}
        <p class="it-price" id="it-price"></p>
        ${it.variants ? `<fieldset class="vars"><legend>${esc(it.variantLabel || 'اختار')}<small>مطلوب</small></legend><div class="vgrid">
          ${it.variants.map((x, i) => `<label class="vopt"><input type="radio" name="var" value="${i}" ${i === v ? 'checked' : ''}><span class="vn"><span>${esc(x.name)}</span>${x.note ? `<small>${esc(x.note)}</small>` : ''}</span><em>${money(x.price)}</em></label>`).join('')}
        </div></fieldset>` : ''}
        <div class="qrow"><span id="q-l">${esc(it.qtyLabel || 'كم طبق تريد؟')}</span>
          <div class="qty" role="group" aria-labelledby="q-l"><button type="button" id="it-minus" aria-label="إنقاص">${icon('minus')}</button><b id="it-qty" aria-live="polite">1</b><button type="button" id="it-plus" aria-label="زيادة">${icon('plus')}</button></div>
        </div>
      </div>`;
    $('#it-body').scrollTop = 0;
    paintItem(); openSheet(itemSheet);
  }
  function paintItem() {
    const u = unit(cur.it, cur.v);
    $('#it-price').textContent = money(u);
    $('#it-qty').textContent = cur.qty;
    $('#it-minus').disabled = cur.qty <= 1;
    $('#it-add').innerHTML = `أضف إلى طلبي · <span class="num">${money(u * cur.qty)}</span>`;
  }
  $('#it-body').addEventListener('change', (e) => { if (cur && itemSheet.open && e.target.name === 'var') { cur.v = +e.target.value; paintItem(); } });
  $('#it-body').addEventListener('click', (e) => {
    if (!cur) return;
    if (e.target.closest('#it-minus') && cur.qty > 1) { cur.qty--; paintItem(); }
    if (e.target.closest('#it-plus') && cur.qty < 50) { cur.qty++; paintItem(); }
  });
  $('#it-add').addEventListener('click', () => {
    if (!cur || !itemSheet.open || itemSheet.classList.contains('out')) return; // a second tap while closing adds nothing
    const from = $('.it-img img', itemSheet), pick = cur;
    cur = null;
    addLine(pick.it, pick.v, pick.qty, from);
    dismiss(itemSheet);
  });

  document.addEventListener('click', (e) => {
    const add = e.target.closest('[data-add]');
    if (add) {
      const it = items.get(add.dataset.add);
      if (it.variants) openItem(it.id, 0); // needs a choice first
      else addLine(it, -1, 1, $('.pic img', add.closest('.card')));
      return;
    }
    const op = e.target.closest('[data-open]');
    if (op) { const tile = e.target.closest('[data-v]'); openItem(op.dataset.open, tile ? +tile.dataset.v : 0); }
  });

  /* ---------- cart ---------- */
  const cartbar = $('#cartbar');
  let flashT;
  function addLine(it, v, qty, fromImg) {
    const ex = state.lines.find((l) => l.id === it.id && l.v === v);
    if (ex) ex.qty = Math.min(99, ex.qty + qty); else state.lines.push({ id: it.id, v, qty });
    save();
    const wasShown = cartbar.classList.contains('show');
    syncCart();
    fly(fromImg, wasShown);
    // The bar itself confirms: it turns green and says what was added, then returns to count + total.
    $('#cb-ok-t').textContent = `أُضيف ${qty > 1 ? dishes(qty) + ' ' : ''}${it.name} لطلبك`;
    cartbar.classList.add('flash');
    clearTimeout(flashT); flashT = setTimeout(() => cartbar.classList.remove('flash'), 1500);
    if (!reduced) { const n = $('#cb-n'); n.classList.remove('pop'); void n.offsetWidth; n.classList.add('pop'); }
  }
  function fly(fromImg, wasShown) {
    if (reduced || !fromImg || !fromImg.complete) return;
    const a = fromImg.getBoundingClientRect(); if (!a.width) return;
    const n = $('#cb-n').getBoundingClientRect();
    const barShift = wasShown ? 0 : new DOMMatrix(getComputedStyle(cartbar).transform).m42; // bar may still be sliding in
    const size = Math.min(a.width, 120), x0 = a.left + (a.width - size) / 2, y0 = a.top + (a.height - size) / 2;
    const tx = n.left + n.width / 2 - (x0 + size / 2), ty = n.top - barShift + n.height / 2 - (y0 + size / 2);
    const el = document.createElement('img'); el.src = fromImg.currentSrc || fromImg.src; el.className = 'fly'; el.alt = '';
    Object.assign(el.style, { left: x0 + 'px', top: y0 + 'px', width: size + 'px', height: size + 'px' });
    document.body.appendChild(el);
    el.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1, borderRadius: '14px' },
      { transform: `translate(${tx}px,${ty}px) scale(.18)`, opacity: .6, borderRadius: '50%' }
    ], { duration: 520, easing: 'cubic-bezier(.5,0,.2,1)' }).finished.then(() => el.remove(), () => el.remove());
  }
  function changeQty(i, d) {
    const l = state.lines[i]; if (!l) return;
    l.qty = Math.max(0, Math.min(99, l.qty + d));
    state.lines = state.lines.filter((x) => x.qty > 0);
    save(); syncCart();
  }
  const lineHtml = (l, i) => {
    const it = items.get(l.id), u = unit(it, l.v), sub = [vName(it, l.v), `${money(u)} للطبق`].filter(Boolean).join(' · ');
    return `<li class="ln"><span class="th">${img(thumb(it.img), 58)}</span>
      <span class="ln-t"><b>${esc(it.name)}</b><small>${esc(sub)}</small></span>
      <span class="ln-r"><b class="ln-p">${money(u * l.qty)}</b>
        <span class="qty sm"><button type="button" data-q="-1" data-i="${i}" class="${l.qty === 1 ? 'del' : ''}" aria-label="${l.qty === 1 ? 'حذف ' + esc(it.name) : 'إنقاص'}">${icon(l.qty === 1 ? 'trash' : 'minus')}</button><b>${l.qty}</b><button type="button" data-q="1" data-i="${i}" aria-label="زيادة">${icon('plus')}</button></span>
      </span></li>`;
  };
  const miniHtml = (lines) => lines.map((l) => {
    const it = items.get(l.id);
    return `<li><span class="q">${l.qty}×</span><span class="m"><b>${esc(it.name)}</b>${it.variants ? `<small>${esc(vName(it, l.v))}</small>` : ''}</span><span class="p">${money(unit(it, l.v) * l.qty)}</span></li>`;
  }).join('');
  function syncCart() {
    const { n, sum } = totals();
    cartbar.classList.toggle('show', n > 0 && view === 'menu');
    $('#cb-n').textContent = n; $('#cb-t').textContent = money(sum);
    $('#cartbar-btn').setAttribute('aria-label', `عرض طلبي: ${dishes(n)}، ${money(sum)}`);
    syncCheckout();
  }
  $('#co-lines').addEventListener('click', (e) => { const b = e.target.closest('[data-q]'); if (b) changeQty(+b.dataset.i, +b.dataset.q); });
  $('#cartbar-btn').addEventListener('click', () => go('#checkout'));

  let toastT;
  function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 1800); }

  /* ---------- checkout: 1 your order, 2 your info, 3 review and send ---------- */
  const co = $('#co');
  const F = (k) => co.elements.namedItem(k);
  $('#cc').textContent = R.countryCode;
  function normPhone(v) {
    let d = String(v).replace(/[٠-٩]/g, (c) => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/\D/g, '');
    if (d.startsWith('00964')) d = d.slice(5); else if (d.startsWith('964')) d = d.slice(3);
    if (d.startsWith('0')) d = d.slice(1);
    return /^7\d{9}$/.test(d) ? '0' + d : null;
  }
  const FIELDS = {
    name: () => F('name').value.trim().length >= 2,
    phone: () => !!normPhone(F('phone').value),
    address: () => state.type !== 'delivery' || F('address').value.trim().length >= 6
  };
  const BOX = { name: '#f-name', phone: '#f-phone', address: '#f-addr' };
  const firstInvalid = () => Object.keys(FIELDS).find((k) => !FIELDS[k]()) || null;
  const touched = new Set(); let tried = false;
  // A field turns red only after the customer has left it with something typed, or pressed next. Never while untouched.
  function paintErrors() {
    let first = null;
    Object.keys(FIELDS).forEach((k) => {
      const bad = (tried || touched.has(k)) && !FIELDS[k]();
      $(BOX[k]).classList.toggle('bad', bad);
      F(k).setAttribute('aria-invalid', bad ? 'true' : 'false');
      if (bad && !first) first = k;
    });
    return first;
  }

  // Name, phone and address are kept on the phone for the next order; table and notes are per order.
  const KEEP = ['name', 'phone', 'address', 'landmark'];
  const readInfo = () => { const r = {}; Object.keys(INFO_MAX).forEach((k) => { r[k] = F(k).value.trim().slice(0, INFO_MAX[k]); }); return r; };
  const fillInfo = (i) => { Object.keys(INFO_MAX).forEach((k) => { if (i && typeof i[k] === 'string') F(k).value = i[k]; }); };
  fillInfo(cleanInfo(load(INFO)));
  F('table').value = ''; F('notes').value = '';
  let infoT;
  co.addEventListener('input', (e) => {
    const k = e.target.name;
    if (k in FIELDS && $(BOX[k]).classList.contains('bad')) paintErrors();
    clearTimeout(infoT);
    infoT = setTimeout(() => { const i = readInfo(), keep = {}; KEEP.forEach((x) => { keep[x] = i[x]; }); store(INFO, keep); }, 400);
  });
  co.addEventListener('focusout', (e) => { const k = e.target.name; if (k in FIELDS && e.target.value.trim()) { touched.add(k); paintErrors(); } });

  const STEPS = { 1: { h: 'طلبك', next: 'التالي: معلوماتك' }, 2: { h: 'معلوماتك', next: 'التالي: مراجعة الطلب' }, 3: { h: 'مراجعة وإرسال' } };
  const winText = minutes(Math.round(WINDOW / 60000));

  function paintStep(dir) {
    $$('.step').forEach((sec) => {
      const on = +sec.dataset.step === step;
      sec.hidden = !on;
      sec.classList.remove('fwd', 'bwd');
      if (on && dir && !reduced) { void sec.offsetWidth; sec.classList.add(dir > 0 ? 'fwd' : 'bwd'); }
    });
    $('#co-h').textContent = STEPS[step].h;
    $('#co-sub').textContent = `الخطوة ${step} من 3`;
    $$('#steps li').forEach((li, i) => { li.classList.toggle('done', i + 1 < step); li.classList.toggle('on', i + 1 === step); });
    $('#co-back').setAttribute('aria-label', step === 1 ? 'رجوع للمنيو' : 'رجوع للخطوة السابقة');
    paintNext();
  }
  function paintNext() {
    const b = $('#co-next'), { sum } = totals();
    b.classList.toggle('wa', step === 3);
    b.classList.toggle('split', step === 1);
    if (step === 3) b.innerHTML = `${icon('chat')}<span>${editingLive() ? 'إرسال التعديل على واتساب' : 'إرسال الطلب على واتساب'}</span>`;
    else b.innerHTML = `<span>${STEPS[step].next}</span>${step === 1 ? `<span class="num">${money(sum)}</span>` : icon('next')}`;
    $('#co-hint').hidden = step !== 3;
    $('#co-hint').textContent = editingLive()
      ? 'يفتح واتساب ورسالة التعديل جاهزة بنفس رقم الطلب، بس اضغط إرسال.'
      : `يفتح واتساب ورسالة الطلب جاهزة، بس اضغط إرسال. وبعدها عندك ${winText} إذا تريد تعدّل أو تلغي.`;
  }
  // While editing a sent order: a bar on top with the order number and the time left.
  function paintBanner() {
    const bar = $('#ebar');
    if (!state.edit || view !== 'co') { bar.hidden = true; return; }
    bar.hidden = false;
    const live = editingLive();
    bar.classList.toggle('late', !live);
    $('#eb-t').textContent = live
      ? `تعدّل الطلب رقم ${state.edit} · باقي ${clock(left())}`
      : `خلص وقت التعديل. طلبك رقم ${state.edit} ماشي، وهذا راح ينرسل كطلب جديد منفصل.`;
    if (step === 3) paintNext();
  }
  $('#eb-x').addEventListener('click', () => {
    state.lines = []; state.edit = null; save();
    go(last ? '#sent' : '', true);
  });

  function whoHtml(i, type) {
    const del = type === 'delivery';
    const rows = [['طريقة الطلب', TYPES[type].label], ['الاسم', i.name], ['الهاتف', normPhone(i.phone) || i.phone]];
    if (!del && i.table) rows.push(['رقم الطاولة', i.table.replace(/\D/g, '')]);
    if (del) { rows.push(['العنوان', i.address]); if (i.landmark) rows.push(['أقرب نقطة دالة', i.landmark]); }
    if (i.notes) rows.push(['ملاحظات', i.notes]);
    return rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
  }
  function syncCheckout() {
    const del = state.type === 'delivery';
    $('#delivery-f').hidden = !del; $('#pickup-f').hidden = del;
    const { n, sum } = totals();
    $('#co-lines').innerHTML = state.lines.map(lineHtml).join('');
    $('#co-n').textContent = dishes(n);
    $('#co-mini').innerHTML = miniHtml(state.lines);
    $('#co-who').innerHTML = whoHtml(readInfo(), state.type);
    $('#sum').innerHTML = `<div><span>المجموع (${dishes(n)})</span><span>${money(sum)}</span></div>
      ${del ? `<div class="mut"><span>أجرة التوصيل</span><span>${D ? feeRange + '، تتأكد على واتساب' : 'تتأكد على واتساب'}</span></div>` : ''}
      <div class="mut"><span>طريقة الدفع</span><span>نقداً عند ${del ? 'التسليم' : 'الاستلام'}</span></div>
      <div class="tot"><span>الإجمالي</span><span>${money(sum)}${del ? ' + التوصيل' : ''}</span></div>`;
    if (view === 'co') { paintNext(); paintBanner(); }
    if (tried || touched.size) paintErrors();
    if (!n && view === 'co') go('', true);
  }
  $('#co-more').addEventListener('click', () => back(''));
  $('#co-back').addEventListener('click', () => back(step === 1 ? '' : hashOf('co', step - 1)));
  $('#view-co').addEventListener('click', (e) => { const g = e.target.closest('[data-goto]'); if (g) go(hashOf('co', +g.dataset.goto)); });

  co.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!state.lines.length) return;
    if (step === 1) { go('#checkout/2'); return; }
    if (step === 2) {
      tried = true;
      const first = paintErrors();
      if (first) { const el = F(first); el.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' }); el.focus({ preventScroll: true }); return; }
      go('#checkout/3'); return;
    }
    send();
  });

  /* ---------- WhatsApp messages ---------- */
  const clean = (s, n) => String(s || '').replace(/[*_~`]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
  function orderMessage(o, isEdit) {
    const f = o.info, del = o.type === 'delivery';
    const L = [isEdit ? `*تعديل على الطلب رقم ${o.no} – ${R.name}*` : `*طلب جديد رقم ${o.no} – ${R.name}*`];
    if (isEdit) L.push(`هذا يلغي الطلب السابق رقم ${o.no} ويحل محله.`);
    L.push(`طريقة الطلب: ${TYPES[o.type].msg}`);
    if (!del && f.table.replace(/\D/g, '')) L.push(`رقم الطاولة: ${clean(f.table.replace(/\D/g, ''), 3)}`);
    L.push(`الاسم: ${clean(f.name, 60)}`, `الهاتف: ${normPhone(f.phone)}`);
    if (del) {
      L.push(`العنوان: ${clean(f.address, 200)}`);
      if (f.landmark) L.push(`أقرب نقطة دالة: ${clean(f.landmark, 100)}`);
    }
    L.push('', '*الطلب:*');
    o.lines.forEach((l) => {
      const it = items.get(l.id), vn = vName(it, l.v);
      L.push(`${l.qty} × ${it.name}${vn ? ` (${vn})` : ''} = ${money(unit(it, l.v) * l.qty)}`);
    });
    L.push('', `*الإجمالي: ${money(sumOf(o.lines).sum)}*${del ? ' + أجرة التوصيل' : ''}`);
    if (del && D) L.push(`أجرة التوصيل: ${feeRange} حسب المنطقة (${D.area})`);
    L.push(`الدفع: نقداً عند ${del ? 'التسليم' : 'الاستلام'}`);
    if (f.notes) L.push(`ملاحظات: ${clean(f.notes, 200)}`);
    return L.join('\n');
  }
  const cancelMessage = (o) => [
    `*إلغاء الطلب رقم ${o.no} – ${R.name}*`,
    `الاسم: ${clean(o.info.name, 60)}`, `الهاتف: ${normPhone(o.info.phone) || clean(o.info.phone, 16)}`,
    '', `أرجو إلغاء طلبي رقم ${o.no}. شكراً.`
  ].join('\n');
  const openWA = (text) => { window.location.href = `https://wa.me/${R.whatsapp}?text=${encodeURIComponent(text)}`; };
  function newNo() {
    let no;
    do { no = String(1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000)); } while (last && last.no === no);
    return no;
  }
  const draft = () => ({ no: editingLive() ? last.no : '0000', type: state.type, lines: state.lines, info: readInfo() });
  window.__menuMessage = () => orderMessage(draft(), editingLive()); // for testing

  function send() {
    const isEdit = editingLive();
    const order = { no: isEdit ? last.no : newNo(), at: isEdit ? last.at : Date.now(), type: state.type, lines: state.lines.map((l) => ({ ...l })), info: readInfo(), status: 'sent', edited: isEdit };
    const text = orderMessage(order, isEdit);
    last = order; store(LAST, last);
    state.lines = []; state.edit = null; save();
    F('table').value = ''; F('notes').value = ''; tried = false; touched.clear();
    go('#sent', true);
    openWA(text);
  }

  /* ---------- after sending ---------- */
  function paintSent() {
    if (!last) return;
    const off = last.status === 'canceled';
    $('#s-badge').classList.toggle('off', off);
    $('#s-badge').innerHTML = icon(off ? 'plus' : 'check');
    $('#s-h').textContent = off ? 'طلبت إلغاء الطلب' : last.edited ? 'انرسل التعديل' : 'انرسل طلبك';
    $('#s-no').textContent = last.no;
    $('#s-p').textContent = off
      ? 'رسالة الإلغاء انفتحت بواتساب. تأكد إنك ضغطت إرسال حتى توصل للمطعم.'
      : 'تأكد إنك ضغطت إرسال بواتساب حتى يوصل الطلب للمطعم.';
    $('#s-resend-t').textContent = off ? 'افتح رسالة الإلغاء مرة ثانية' : 'ما انفتح واتساب؟ افتحه مرة ثانية';
    $('#s-wp').textContent = `عندك ${winText} من وقت الإرسال تعدّل طلبك أو تلغيه، وبعدها المطعم يبدي يحضّره.`;
    $('#s-lines').innerHTML = miniHtml(last.lines);
    const del = last.type === 'delivery';
    $('#s-sum').textContent = money(sumOf(last.lines).sum) + (del ? ' + التوصيل' : '');
    tick();
  }
  // Runs every second while there is a countdown on screen.
  function tick() {
    const open = canChange(), ms = left();
    if (view === 'sent' && last) {
      $('#s-win').hidden = !open;
      $('#s-late').hidden = open || last.status === 'canceled';
      if (open) { $('#s-t').textContent = clock(ms); $('#s-bar').style.transform = `scaleX(${ms / WINDOW})`; }
    }
    const pill = $('#last-pill');
    pill.hidden = !(view === 'menu' && open && !state.edit);
    if (!pill.hidden) $('#lp-t').innerHTML = `طلبك رقم <b class="num">${last.no}</b> انرسل · تكدر تعدّله أو تلغيه خلال <b class="num">${clock(ms)}</b>`;
    if (view === 'co') paintBanner();
  }
  setInterval(() => { if (last && (view === 'sent' || view === 'menu' || state.edit)) tick(); }, 1000);

  $('#s-resend').addEventListener('click', () => { if (last) openWA(last.status === 'canceled' ? cancelMessage(last) : orderMessage(last, last.edited)); });
  $('#s-edit').addEventListener('click', () => {
    if (!canChange()) { tick(); return; }
    // The sent order goes back into the cart; anything picked since is kept too.
    const merged = last.lines.map((l) => ({ ...l }));
    state.lines.forEach((l) => { const ex = merged.find((m) => m.id === l.id && m.v === l.v); if (ex) ex.qty = Math.min(99, ex.qty + l.qty); else merged.push({ ...l }); });
    state.lines = merged; state.type = last.type; state.edit = last.no; save();
    fillInfo(last.info); paintTypes(false);
    go('#checkout');
  });
  const cancelSheet = $('#cancel-sheet');
  $('#s-cancel').addEventListener('click', () => {
    if (!canChange()) { tick(); return; }
    $('#cx-no').textContent = last.no;
    openSheet(cancelSheet);
  });
  $('#cx-yes').addEventListener('click', () => {
    if (!canChange()) { dismiss(cancelSheet).then(tick); return; }
    last.status = 'canceled'; store(LAST, last);
    if (state.edit === last.no) { state.edit = null; state.lines = []; save(); }
    const text = cancelMessage(last);
    dismiss(cancelSheet).then(() => { paintSent(); openWA(text); });
  });
  $('#s-back').addEventListener('click', () => back(''));
  $('#s-new').addEventListener('click', () => back(''));

  /* ---------- routing: '' menu · #checkout, #checkout/2, #checkout/3 · #sent ---------- */
  function parse(h) {
    if (h === '#sent') return { v: 'sent', s: 0 };
    const m = /^#checkout(?:\/([123]))?$/.exec(h);
    return m ? { v: 'co', s: +(m[1] || 1) } : { v: 'menu', s: 0 };
  }
  function hashOf(v, s) { return v === 'co' ? (s > 1 ? `#checkout/${s}` : '#checkout') : v === 'sent' ? '#sent' : ''; }
  const urlOf = (h) => h || location.pathname + location.search;
  function go(h, replace) {
    if (replace) history.replaceState({ app: 1, from: history.state && history.state.from }, '', urlOf(h));
    else history.pushState({ app: 1, from: location.hash }, '', urlOf(h));
    route();
  }
  // In-page back: if the entry before this one is where "back" should land, use the browser's own back, so the
  // phone's back button and ours stay in step. Otherwise go there directly.
  function back(parent) {
    const st = history.state;
    if (st && st.app && !st.sheet && st.from === parent) history.back();
    else go(parent, true);
  }
  function route() {
    let p = parse(location.hash);
    if (p.v === 'co' && !state.lines.length) p = { v: 'menu', s: 0 };
    if (p.v === 'sent' && !last) p = { v: 'menu', s: 0 };
    if (p.v === 'co' && p.s === 3 && firstInvalid()) p.s = 2;
    const h = hashOf(p.v, p.s);
    if (h !== location.hash && !(h === '' && location.hash === '#')) history.replaceState(history.state, '', urlOf(h));
    if (p.v === view && p.s === step) { syncCart(); tick(); return; }
    const prev = view, dir = p.v === 'co' && prev === 'co' ? Math.sign(p.s - step) : 0;
    if (prev === 'menu') lastY = scrollY;
    view = p.v; step = p.s;
    $('#view-menu').hidden = view !== 'menu'; $('#view-co').hidden = view !== 'co'; $('#view-sent').hidden = view !== 'sent';
    document.body.classList.toggle('co-on', view !== 'menu');
    if (view === 'co') paintStep(dir);
    const v = $('#view-' + view);
    if (!reduced && prev && prev !== view) { v.classList.remove('view-enter'); void v.offsetWidth; v.classList.add('view-enter'); }
    if (prev !== null) window.scrollTo(0, view === 'menu' ? lastY : 0);
    syncCart(); measure(); spy();
    if (view === 'sent') paintSent(); else tick();
  }
  addEventListener('popstate', () => {
    backing = false;
    const st = history.state;
    const closing = $$('dialog.sheet[open]').filter((d) => !st || st.sheet !== d.id).map(closeSheet);
    const w = popWait; popWait = [];
    Promise.all(closing).then(() => w.forEach((f) => f()));
    route();
  });
  addEventListener('hashchange', route);
  history.replaceState({ app: 1, from: history.state && history.state.from }, '', location.href);
  route();

  /* ---------- keep files on the phone so the next visit opens at once, even on a weak line ---------- */
  if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
})();
