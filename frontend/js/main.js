/* Luxonixstacks public website — shared helpers + homepage */
(function () {
  'use strict';

  const ICONS = {
    code: '<path d="m8 9-3 3 3 3M16 9l3 3-3 3M13.5 6l-3 12"/>',
    cloud: '<path d="M17.5 19a4.5 4.5 0 0 0 .5-8.97A6 6 0 0 0 6.3 9.2 4.4 4.4 0 0 0 7 19h10.5Z"/>',
    data: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v7c0 1.66 3.58 3 8 3s8-1.34 8-3V5M4 12v7c0 1.66 3.58 3 8 3s8-1.34 8-3v-7"/>',
    mobile: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    consult: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
    badge: '<circle cx="12" cy="8" r="5"/><path d="m8.5 12.5-1.5 9 5-3 5 3-1.5-9"/>',
    building: '<path d="M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6"/>',
    landmark: '<path d="M3 22h18M6 18v-7M10 18v-7M14 18v-7M18 18v-7M3 8l9-6 9 6H3Z"/>',
    spark: '<path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
    xCircle: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.69 2.8a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.33 1.84.56 2.8.69A2 2 0 0 1 22 16.92Z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M9 13h6M9 17h6"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M2 13h20"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="m15 15 4 4"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>'
  };
  function icon(name, cls) {
    return `<svg class="${cls || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.code}</svg>`;
  }
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }
  function setText(id, text) { const node = document.getElementById(id); if (node && text !== undefined && text !== null) node.textContent = text; }
  function setHref(id, href) { const node = document.getElementById(id); if (node && href) node.setAttribute('href', href); }
  function safeHttpUrl(value, fallback) {
    try { const u = new URL(String(value), location.origin); if (u.protocol === 'http:' || u.protocol === 'https:') return u.href; } catch (e) {}
    return fallback;
  }
  async function api(path, options = {}) {
    const opts = Object.assign({}, options);
    opts.headers = Object.assign({ Accept: 'application/json' }, options.headers || {});
    if (opts.body && !(opts.body instanceof FormData) && typeof opts.body !== 'string') {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(opts.body);
    }
    const res = await fetch(path, opts);
    let data = null;
    try { data = await res.json(); } catch (e) {}
    if (!res.ok || (data && data.ok === false)) {
      const err = new Error((data && (data.error || data.message)) || 'Something went wrong. Please try again.');
      err.status = res.status; err.data = data;
      throw err;
    }
    return data;
  }
  function toast(message, type) {
    const stack = document.getElementById('toastStack');
    if (!stack) return;
    const node = el('div', 'toast' + (type ? ' ' + type : ''), message);
    stack.appendChild(node);
    setTimeout(() => { node.style.opacity = '0'; node.style.transform = 'translateY(6px)'; setTimeout(() => node.remove(), 250); }, 4500);
  }
  function renderHighlight(node, full, highlight) {
    node.textContent = '';
    const text = String(full || '');
    const key = String(highlight || '');
    const idx = key ? text.toLowerCase().indexOf(key.toLowerCase()) : -1;
    if (idx === -1) { node.textContent = text; return; }
    if (idx > 0) node.appendChild(document.createTextNode(text.slice(0, idx)));
    node.appendChild(el('span', 'gradient-text', text.slice(idx, idx + key.length)));
    if (idx + key.length < text.length) node.appendChild(document.createTextNode(text.slice(idx + key.length)));
  }
  function stars(rating) {
    const n = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
    return '★'.repeat(n) + '☆'.repeat(5 - n);
  }
  function initials(name) {
    return String(name || 'LX').trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase();
  }
  function formatBytes(bytes) {
    const n = Number(bytes || 0);
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1048576).toFixed(1) + ' MB';
  }

  /* ---------- certificate verification (shared) ---------- */
  function renderVerifyResult(container, data) {
    container.textContent = '';
    const verified = !!data.verified;
    container.className = 'verify-result show ' + (verified ? 'success' : 'error');
    const head = el('div', 'vr-head');
    head.innerHTML = icon(verified ? 'checkCircle' : 'xCircle');
    head.appendChild(document.createTextNode(verified ? 'Certificate verified' : 'Verification unsuccessful'));
    container.appendChild(head);
    const cert = data.certificate;
    if (cert) {
      container.appendChild(el('div', 'vr-title', cert.title));
      const meta = el('div', 'vr-meta');
      const lines = [];
      if (cert.standard) lines.push(['Standard / registration', cert.standard]);
      if (cert.authority) lines.push(['Issuing authority', cert.authority]);
      if (cert.certificate_no) lines.push(['Certificate number', cert.certificate_no]);
      if (cert.holder) lines.push(['Holder', cert.holder]);
      if (cert.status) lines.push(['Status', cert.status]);
      if (cert.issued_on) lines.push(['Issued on', cert.issued_on]);
      if (cert.valid_until) lines.push(['Valid until', cert.valid_until]);
      if (cert.verification_code) lines.push(['Verification code', cert.verification_code]);
      lines.forEach((pair, i) => {
        const row = document.createElement('div');
        row.appendChild(el('b', '', pair[0] + ': '));
        row.appendChild(document.createTextNode(pair[1]));
        meta.appendChild(row);
      });
      if (cert.description) meta.appendChild(el('div', '', cert.description));
      container.appendChild(meta);
    } else {
      container.appendChild(el('div', 'vr-meta', data.message || 'No matching record was found.'));
    }
  }
  async function verifyCertificate(code, container, button) {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) { renderVerifyResult(container, { verified: false, message: 'Please enter a certificate verification code.' }); return; }
    const oldLabel = button ? button.textContent : '';
    if (button) { button.disabled = true; button.textContent = 'Verifying…'; }
    try {
      const res = await fetch('/api/certificates/verify', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ code: clean }) });
      let data = null;
      try { data = await res.json(); } catch (e) {}
      if (res.status === 404 && data) return renderVerifyResult(container, data);
      if (!res.ok || !data) throw new Error((data && (data.error || data.message)) || 'Verification service is unavailable. Please try again.');
      renderVerifyResult(container, data);
    } catch (err) {
      renderVerifyResult(container, { verified: false, message: err.message || 'Verification service is unavailable. Please try again.' });
    } finally {
      if (button) { button.disabled = false; button.textContent = oldLabel; }
    }
  }

  window.LXS = { api, icon, el, $, $$, toast, setText, setHref, renderHighlight, stars, initials, formatBytes, verifyCertificate, renderVerifyResult, safeHttpUrl };

  /* ---------- navigation + reveal + tracking ---------- */
  function initNav() {
    const header = document.getElementById('siteHeader');
    const toggle = document.getElementById('navToggle');
    const nav = document.getElementById('mainNav');
    if (header) {
      const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 12);
      onScroll(); window.addEventListener('scroll', onScroll, { passive: true });
    }
    if (toggle && nav) {
      toggle.addEventListener('click', () => {
        const open = nav.classList.toggle('open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      });
      $$('a', nav).forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }));
    }
    const path = location.pathname.replace(/\/+$/, '') || '/';
    $$('#mainNav a').forEach(a => {
      const href = a.getAttribute('href') || '';
      if ((path === '/' && href === '/#services') || (path !== '/' && href === path)) a.classList.add('active');
    });
  }
  let revealObserver = null;
  function observeReveals() {
    const items = $$('.reveal:not(.in-view)');
    if (!('IntersectionObserver' in window)) { items.forEach(i => i.classList.add('in-view')); return; }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('in-view'); revealObserver.unobserve(entry.target); } });
      }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
    }
    items.forEach(item => revealObserver.observe(item));
  }
  function trackPage() {
    try {
      fetch('/api/track', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
        body: JSON.stringify({ path: location.pathname, referrer: document.referrer || '' })
      }).catch(() => {});
    } catch (e) {}
  }

  /* ---------- homepage rendering ---------- */
  function certIcon(cert) {
    const s = ((cert.title || '') + ' ' + (cert.standard || '')).toLowerCase();
    if (s.includes('iso')) return 'shield';
    if (s.includes('startup')) return 'spark';
    if (s.includes('msme')) return 'building';
    if (s.includes('mca') || s.includes('corporate')) return 'landmark';
    return 'badge';
  }
  function renderServices(services) {
    const grid = document.getElementById('servicesGrid');
    if (!grid) return;
    grid.textContent = '';
    services.forEach((s, i) => {
      const card = el('article', 'service-card reveal' + (i % 3 === 1 ? ' reveal-delay-1' : i % 3 === 2 ? ' reveal-delay-2' : ''));
      const top = el('div', 'service-top');
      const ic = el('div', 'service-icon'); ic.innerHTML = icon(s.icon || 'code'); top.appendChild(ic);
      top.appendChild(el('span', 'service-num', String(i + 1).padStart(2, '0')));
      card.appendChild(top);
      card.appendChild(el('h3', '', s.title));
      card.appendChild(el('p', '', s.description));
      const tags = el('div', 'tag-row');
      (s.tags || []).forEach(t => tags.appendChild(el('span', 'tag', t)));
      card.appendChild(tags);
      grid.appendChild(card);
    });
  }
  function productPrice(p) {
    if (p.price_label) return p.price_label;
    const n = Number(p.price_amount || 0);
    if (!Number.isFinite(n) || n <= 0) return 'Price on request';
    return '₹' + n.toLocaleString('en-IN');
  }
  function renderProducts(products) {
    const grid = document.getElementById('productsGrid');
    if (!grid) return;
    grid.textContent = '';
    products.forEach((p, i) => {
      const card = el('article', 'product-card reveal' + (i % 3 === 1 ? ' reveal-delay-1' : i % 3 === 2 ? ' reveal-delay-2' : ''));
      card.dataset.accent = p.accent || 'cyan';
      const badge = el('div', 'product-badge'); badge.appendChild(el('i')); badge.appendChild(document.createTextNode('Software product'));
      card.appendChild(badge);
      card.appendChild(el('h3', '', p.name));
      card.appendChild(el('div', 'product-tagline', p.tagline || p.availability || ''));
      card.appendChild(el('p', '', p.description || ''));
      const feats = el('div', 'product-features');
      const featureList = Array.isArray(p.features) ? p.features : String(p.features || '').split(',').map(x => x.trim()).filter(Boolean);
      featureList.forEach(f => feats.appendChild(el('span', '', f)));
      card.appendChild(feats);
      const price = el('div', 'product-price', productPrice(p));
      card.appendChild(price);
      grid.appendChild(card);
    });
    const cta = el('article', 'product-card cta-card reveal' + (products.length % 3 === 0 ? '' : products.length % 3 === 1 ? ' reveal-delay-1' : ' reveal-delay-2'));
    cta.appendChild(el('h3', '', 'Need something that does not exist yet?'));
    cta.appendChild(el('p', '', 'That is our favourite kind of brief. Bring us the workflow, the constraint or the ambitious idea — we will architect the custom software around it.'));
    const link = el('a', 'btn btn-primary', 'Discuss custom software');
    link.href = '#contact';
    cta.appendChild(link);
    grid.appendChild(cta);
  }
  function renderHardware(items) {
    const grid = document.getElementById('hardwareGrid');
    if (!grid) return;
    grid.textContent = '';
    (items || []).forEach((item, i) => {
      const card = el('article', 'product-card reveal' + (i % 3 === 1 ? ' reveal-delay-1' : i % 3 === 2 ? ' reveal-delay-2' : ''));
      const badge = el('div', 'product-badge'); badge.appendChild(el('i')); badge.appendChild(document.createTextNode('Hardware'));
      card.appendChild(badge);
      card.appendChild(el('h3', '', item.name || 'Hardware item'));
      card.appendChild(el('div', 'product-tagline', item.availability || 'Available on order'));
      card.appendChild(el('p', '', item.description || ''));
      const feats = el('div', 'product-features');
      String(item.features || '').split(',').map(x => x.trim()).filter(Boolean).forEach(f => feats.appendChild(el('span', '', f)));
      card.appendChild(feats);
      card.appendChild(el('div', 'product-price', productPrice(item)));
      grid.appendChild(card);
    });
    if (!(items || []).length) grid.appendChild(el('div', 'empty-state', 'Hardware items will be listed soon.'));
  }
  function renderProjects(projects) {
    const grid = document.getElementById('projectsGrid');
    if (!grid) return;
    grid.textContent = '';
    (projects || []).forEach((p, i) => {
      const card = el('article', 'project-card reveal' + (i % 3 === 1 ? ' reveal-delay-1' : i % 3 === 2 ? ' reveal-delay-2' : ''));
      const media = el('div', 'project-media');
      if (p.image_url) {
        const img = document.createElement('img'); img.src = p.image_url; img.alt = p.title || 'Project'; img.loading = 'lazy';
        img.addEventListener('error', () => { img.remove(); media.textContent = 'Luxonixstacks project'; });
        media.appendChild(img);
      } else media.appendChild(el('span', '', 'Luxonixstacks project'));
      card.appendChild(media);
      const body = el('div', 'project-body');
      if (p.location) body.appendChild(el('div', 'project-location', p.location));
      body.appendChild(el('h3', '', p.title || 'Project'));
      body.appendChild(el('p', '', p.description || ''));
      card.appendChild(body);
      grid.appendChild(card);
    });
    if (!(projects || []).length) grid.appendChild(el('div', 'empty-state', 'Projects will be added by the managing directors soon.'));
  }
  function renderAbout(content) {
    const home = content.home || {};
    setText('aboutTitle', home.about_title);
    setText('aboutText', home.about_text);
    setText('missionText', home.mission);
    setText('visionText', home.vision);
    const stats = document.getElementById('statsGrid');
    if (stats) {
      stats.textContent = '';
      (home.stats || []).forEach(s => {
        const card = el('div', 'stat-card');
        card.appendChild(el('b', '', s.value));
        card.appendChild(el('span', '', s.label));
        stats.appendChild(card);
      });
    }
    const why = document.getElementById('whyGrid');
    if (why) {
      why.textContent = '';
      (home.why || []).forEach((w, i) => {
        const item = el('div', 'why-item reveal' + (i % 2 ? ' reveal-delay-1' : ''));
        item.appendChild(el('h3', '', w.title));
        item.appendChild(el('p', '', w.text));
        why.appendChild(item);
      });
    }
  }
  function renderCertificates(site) {
    const certs = site.certificates || [];
    const intro = site.content.certifications || {};
    setText('certIntroTitle', ''); // custom highlight handled below
    const titleNode = document.getElementById('certIntroTitle');
    if (titleNode) renderHighlight(titleNode, intro.title || 'Certified. Registered. Accountable.', 'Accountable.');
    setText('certIntroSubtitle', intro.subtitle);
    const grid = document.getElementById('certGrid');
    if (!grid) return;
    grid.textContent = '';
    certs.forEach((cert, i) => {
      const card = el('article', 'cert-card reveal' + (i % 2 ? ' reveal-delay-1' : ''));
      const ic = el('div', 'cert-ic'); ic.innerHTML = icon(certIcon(cert)); card.appendChild(ic);
      card.appendChild(el('h3', '', cert.title));
      card.appendChild(el('div', 'cert-auth', cert.authority || cert.standard || ''));
      const foot = el('div', 'cert-foot');
      const pill = el('span', 'pill', cert.status || 'Active');
      foot.appendChild(pill);
      const btn = el('button', 'cert-verify-link', 'Verify');
      btn.type = 'button';
      btn.dataset.code = cert.verification_code || '';
      btn.innerHTML = 'Verify ' + icon('arrow');
      btn.addEventListener('click', () => {
        const input = document.getElementById('verifyCode');
        const result = document.getElementById('verifyResult');
        if (input) input.value = cert.verification_code || '';
        if (result) {
          verifyCertificate(cert.verification_code, result, document.getElementById('verifySubmit'));
          result.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
      foot.appendChild(btn);
      card.appendChild(foot);
      grid.appendChild(card);
    });
  }
  function renderTeam(team) {
    const grid = document.getElementById('teamGrid');
    if (!grid) return;
    grid.textContent = '';
    team.forEach((m, i) => {
      const card = el('article', 'leader-card reveal' + (i === 1 ? ' reveal-delay-1' : i === 2 ? ' reveal-delay-2' : ''));
      const photo = el('div', 'leader-photo');
      if (m.photo_url) {
        const img = document.createElement('img');
        img.src = m.photo_url; img.alt = m.name + ', ' + (m.title || 'Managing Director'); img.loading = 'lazy';
        img.addEventListener('error', () => { img.remove(); photo.insertBefore(el('div', 'leader-monogram', initials(m.name)), photo.firstChild); });
        photo.appendChild(img);
      } else {
        photo.appendChild(el('div', 'leader-monogram', initials(m.name)));
      }
      photo.appendChild(el('span', 'leader-badge', m.title || 'Managing Director'));
      card.appendChild(photo);
      const body = el('div', 'leader-body');
      body.appendChild(el('h3', '', m.name));
      body.appendChild(el('div', 'leader-role', m.title || 'Managing Director'));
      body.appendChild(el('p', '', m.bio || ''));
      card.appendChild(body);
      grid.appendChild(card);
    });
  }
  function renderReviews(reviews) {
    setText('reviewsHeading', '');
    const heading = document.getElementById('reviewsHeading');
    if (heading) renderHighlight(heading, reviews.heading || 'Trusted by businesses. Reviewed on Google.', 'Reviewed on Google.');
    setText('reviewsNote', reviews.note || '');
    const map = document.getElementById('mapEmbed');
    if (map && reviews.map_embed) map.src = safeHttpUrl(reviews.map_embed, map.src);
    const link = document.getElementById('googleLink');
    if (link && reviews.google_link) link.href = safeHttpUrl(reviews.google_link, link.href);
    const panel = document.getElementById('reviewsPanel');
    if (!panel) return;
    panel.textContent = '';
    if (reviews.live && reviews.reviews && reviews.reviews.length) {
      const summary = el('div', 'google-summary');
      summary.appendChild(el('div', 'google-g', 'G'));
      const main = el('div', 'gs-main');
      const rating = el('div', 'gs-rating');
      rating.appendChild(document.createTextNode(Number(reviews.rating || 0).toFixed(1)));
      rating.appendChild(el('span', 'stars', stars(reviews.rating)));
      rating.appendChild(el('small', '', reviews.total ? '(' + reviews.total + ' Google reviews)' : ''));
      main.appendChild(rating);
      main.appendChild(el('div', 'gs-note', 'Live rating from Google Business Profile'));
      summary.appendChild(main);
      panel.appendChild(summary);
      reviews.reviews.slice(0, 3).forEach(r => {
        const card = el('div', 'review-card');
        const head = el('div', 'rc-head');
        const avatar = el('div', 'review-avatar');
        if (r.photo) { const img = document.createElement('img'); img.src = r.photo; img.alt = ''; img.referrerPolicy = 'no-referrer'; avatar.appendChild(img); }
        else avatar.textContent = initials(r.author);
        head.appendChild(avatar);
        const who = document.createElement('div');
        who.appendChild(el('div', 'rc-name', r.author || 'Google user'));
        who.appendChild(el('div', 'rc-when', (r.when || '') + (r.rating ? ' · ' + stars(r.rating) : '')));
        head.appendChild(who);
        card.appendChild(head);
        card.appendChild(el('p', '', r.text || ''));
        panel.appendChild(card);
      });
    } else {
      const empty = el('div', 'reviews-empty');
      empty.appendChild(el('div', 'google-g', 'G'));
      empty.appendChild(el('h3', '', 'See what clients say on Google'));
      empty.appendChild(el('p', '', reviews.note || 'Read genuine reviews and find our office on Google Maps.'));
      const a = el('a', 'btn btn-primary', 'Read reviews on Google');
      a.href = safeHttpUrl(reviews.google_link, 'https://www.google.com/maps');
      a.target = '_blank'; a.rel = 'noopener';
      empty.appendChild(a);
      panel.appendChild(empty);
    }
  }
  function applyBrand(content) {
    const b = content.brand || {};
    document.title = (content.seo && content.seo.title) || document.title;
    const md = document.querySelector('meta[name="description"]'); if (md && content.seo && content.seo.description) md.setAttribute('content', content.seo.description);
    const mk = document.querySelector('meta[name="keywords"]'); if (mk && content.seo && content.seo.keywords) mk.setAttribute('content', content.seo.keywords);
    setText('announcementText', content.home && content.home.announcement);
    setText('contactAddress', b.address);
    setText('footerAddress', b.address);
    setText('contactEmail', b.email); setText('footerEmail', b.email);
    setText('contactPhone', b.phone_display || b.phone); setText('footerPhone', b.phone_display || b.phone);
    setText('contactHours', b.hours);
    const phoneDigits = String(b.phone || '').replace(/[^0-9+]/g, '');
    setHref('contactPhoneLink', 'tel:' + phoneDigits); setHref('footerPhone', 'tel:' + phoneDigits);
    setHref('contactEmailLink', 'mailto:' + b.email); setHref('footerEmail', 'mailto:' + b.email);
    setText('footerYear', new Date().getFullYear());
  }
  function initContactForm(services) {
    const form = document.getElementById('contactForm');
    if (!form) return;
    const select = document.getElementById('serviceSelect');
    if (select && services) {
      select.textContent = '';
      const first = document.createElement('option'); first.value = ''; first.textContent = 'Select a service'; select.appendChild(first);
      services.forEach(s => { const o = document.createElement('option'); o.value = s.title; o.textContent = s.title; select.appendChild(o); });
      ['Internship', 'Hardware enquiry', 'Software product customisation', 'Other'].forEach(v => { const o = document.createElement('option'); o.value = v; o.textContent = v; select.appendChild(o); });
    }
    if (form.dataset.bound === '1') return;
    form.dataset.bound = '1';
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const status = document.getElementById('contactStatus');
      const btn = document.getElementById('contactSubmit');
      status.className = 'form-status'; status.textContent = '';
      const fd = new FormData(form);
      const payload = Object.fromEntries(fd.entries());
      if (!payload.name || String(payload.name).trim().length < 2) return showFormError(status, 'Please enter your full name.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(payload.email || '').trim())) return showFormError(status, 'Please enter a valid email address.');
      if (!payload.message || String(payload.message).trim().length < 5) return showFormError(status, 'Please tell us a little about your requirement.');
      btn.disabled = true; const old = btn.innerHTML; btn.textContent = 'Sending…';
      try {
        const data = await api('/api/contact', { method: 'POST', body: payload });
        status.className = 'form-status show success';
        status.textContent = 'Thank you, ' + String(payload.name).trim().split(/\s+/)[0] + '. Your enquiry has been recorded with reference ' + data.reference + '. Our team will contact you shortly.';
        form.reset();
        toast('Enquiry sent successfully.', 'success');
      } catch (err) {
        showFormError(status, err.message || 'We could not send your enquiry. Please try again or email us directly.');
      } finally { btn.disabled = false; btn.innerHTML = old; }
    });
  }
  function showFormError(status, message) {
    if (!status) { toast(message, 'error'); return; }
    status.className = 'form-status show error'; status.textContent = message;
    status.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  async function initHome() {
    try {
      const site = await api('/api/site');
      const c = site.content;
      const home = c.home || {};
      applyBrand(c);
      setText('heroEyebrow', home.hero_eyebrow || 'Enterprise software, cloud and data');
      renderHighlight(document.getElementById('heroTitle'), home.hero_title, home.hero_highlight);
      setText('heroSubtitle', home.hero_subtitle);
      setText('heroPrimary', ''); // handled with icon below
      const primary = document.getElementById('heroPrimary');
      if (primary) { primary.textContent = (home.hero_primary_cta || 'Start a project') + ' '; primary.insertAdjacentHTML('beforeend', icon('arrow')); }
      setText('heroSecondary', home.hero_secondary_cta || 'Explore software');
      const allProducts = site.products || [];
      const softwareProducts = allProducts.filter(p => p.type === 'software');
      const hardwareProducts = allProducts.filter(p => p.type === 'hardware');
      renderProducts(softwareProducts.length ? softwareProducts : (c.products || []));
      renderHardware(hardwareProducts.length ? hardwareProducts : (c.hardware || []));
      renderProjects(site.projects || []);
      renderAbout(c);
      renderTeam(site.team || []);
      renderReviews(site.reviews || {});
      initContactForm(c.services || []);
      observeReveals();
    } catch (err) {
      console.error(err);
      const grid = document.getElementById('servicesGrid');
      if (grid) { grid.textContent = ''; const msg = el('div', 'empty-state', 'We could not load the latest content. Please refresh the page.'); msg.style.gridColumn = '1 / -1'; grid.appendChild(msg); }
      toast('Some content could not be loaded. Please refresh.', 'error');
    }
  }

  function initVerifyForm() {
    const form = document.getElementById('verifyForm');
    if (!form) return;
    form.addEventListener('submit', e => {
      e.preventDefault();
      const input = document.getElementById('verifyCode');
      const result = document.getElementById('verifyResult');
      const btn = document.getElementById('verifySubmit');
      verifyCertificate(input ? input.value : '', result, btn);
    });
  }

  if ('serviceWorker' in navigator) { window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); }); }

  document.addEventListener('DOMContentLoaded', () => {
    initNav();
    observeReveals();
    initVerifyForm();
    if (document.getElementById('contactForm')) initContactForm(null);
    if (document.getElementById('heroTitle')) initHome();
    trackPage();
  });
})();
