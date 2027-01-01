/* Luxonixstacks — Managing Director Portal */
(function () {
  'use strict';

  const ICONS = {
    overview: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
    leads: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/>',
    applications: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M2 13h20"/>',
    visitors: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    requests: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
    documents: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/>',
    certificates: '<circle cx="12" cy="8" r="5"/><path d="m8.5 12.5-1.5 9 5-3 5 3-1.5-9"/>',
    team: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    content: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    mails: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    audit: '<path d="M12 8v4l3 2"/><circle cx="12" cy="12" r="9"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4M21 3v6h-6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    warning: '<path d="M10.3 3.7 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M2 13h20"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    trend: '<path d="M3 3v18h18M7 16l4-5 3 3 5-7"/>',
    backup: '<path d="M21 12a9 9 0 1 1-2.6-6.4M21 3v6h-6"/><path d="M12 8v8M8 12h8"/>'
  };
  function icon(name, cls) {
    return `<svg class="${cls || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.info}</svg>`;
  }
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  function append(parent, children) {
    children.forEach(child => {
      if (child === null || child === undefined || child === false) return;
      if (Array.isArray(child)) append(parent, child);
      else if (child instanceof Node) parent.appendChild(child);
      else parent.appendChild(document.createTextNode(String(child)));
    });
  }
  function h(tag, props, ...children) {
    const node = document.createElement(tag);
    if (props) {
      for (const [k, v] of Object.entries(props)) {
        if (v === null || v === undefined || v === false) continue;
        if (k === 'class') node.className = v;
        else if (k === 'text') node.textContent = v;
        else if (k === 'html') node.innerHTML = v;
        else if (k === 'on') for (const [ev, fn] of Object.entries(v)) node.addEventListener(ev, fn);
        else if (k === 'dataset') Object.assign(node.dataset, v);
        else if (k === 'style') Object.assign(node.style, v);
        else if (k === 'attrs') { for (const [a, val] of Object.entries(v)) { if (val !== null && val !== undefined && val !== false) node.setAttribute(a, val === true ? '' : val); } }
        else { try { node[k] = v; } catch (e) { node.setAttribute(k, v); } }
      }
    }
    append(node, children);
    return node;
  }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); return node; }
  function fmtDate(iso, short) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    const opts = short ? { day: '2-digit', month: 'short' } : { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' };
    return d.toLocaleString('en-IN', opts);
  }
  function timeAgo(iso) {
    const t = new Date(iso).getTime(); if (!t) return '';
    const s = Math.floor((Date.now() - t) / 1000);
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + 'm ago';
    if (s < 86400) return Math.floor(s / 3600) + 'h ago';
    if (s < 604800) return Math.floor(s / 86400) + 'd ago';
    return fmtDate(iso, true);
  }
  function initials(name) { return String(name || 'LX').trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase() || 'LX'; }
  function formatBytes(bytes) {
    const n = Number(bytes || 0);
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1048576).toFixed(1) + ' MB';
  }
  function labelize(s) { return String(s || '').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()); }
  function pill(text, cls) { return h('span', { class: 'pill ' + (cls || String(text || '').toLowerCase().replace(/\s+/g, '_')) }, labelize(text)); }
  function toast(message, type) {
    const stack = $('#toastStack');
    const node = h('div', { class: 'toast' + (type ? ' ' + type : ''), text: message });
    stack.appendChild(node);
    setTimeout(() => { node.style.opacity = '0'; node.style.transform = 'translateY(6px)'; setTimeout(() => node.remove(), 250); }, 4200);
  }
  function download(url) { const a = h('a', { href: url, style: { display: 'none' } }); document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 500); }
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); toast('Copied to clipboard.', 'success'); }
    catch (e) { toast('Could not copy automatically. Select and copy the text manually.', 'error'); }
  }
  function avatarNode(url, name, cls) {
    const box = h('div', { class: cls || 'sb-avatar' });
    if (url) {
      const img = h('img', { src: url, alt: '' });
      img.addEventListener('error', () => { img.remove(); box.textContent = initials(name); });
      box.appendChild(img);
    } else box.textContent = initials(name);
    return box;
  }
  function photoUrl(url) { return url ? url + (url.includes('?') ? '&' : '?') + 't=' + Date.now() : null; }

  const state = { user: null, section: 'overview', overview: null, content: null, contentTab: 'brand', filters: { leads: { q: '', status: 'all' }, applications: { q: '', status: 'all', type: 'all' }, visitors: 30, requests: 'all' }, modalOnClose: null };
  const SECTION_META = {
    overview: ['Overview', 'Your firm at a glance'], leads: ['Enquiries', 'Website enquiries and project requests'], applications: ['Applications', 'Job and internship applications'],
    visitors: ['Visitor insights', 'Traffic recorded by the website backend'], careers: ['Job openings', 'Roles published on the careers page'], certificates: ['Certificates', 'Company registrations and certifications'], 'internship-certificates': ['Internship certificates', 'Issue and manage OTP-verified internship certificates'], templates: ['Document templates', 'Upload certificate and offer letter layouts with placeholders'], products: ['Products & pricing', 'Software products and hardware items with prices shown on the website'], projects: ['Projects', 'Project pictures and details shown on the website'], staff: ['Staff accounts', 'Create staff logins and manage details and passwords'],
    team: ['Managing directors', 'Leadership profiles shown on the website'], documents: ['Document room', 'Upload files and control external access'],
    requests: ['Download approvals', 'Approve or reject external download requests'], content: ['Website content', 'Edit and publish website copy, services and software'],
    mails: ['Email outbox', 'Every notification generated by the website'], audit: ['Audit & backup', 'Activity trail, exports and data backup']
  };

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
    if (res.status === 401) { showLogin('Your session has expired. Please sign in again.'); throw new Error('Session expired. Please sign in again.'); }
    if (!res.ok || (data && data.ok === false)) {
      const err = new Error((data && (data.error || data.message)) || 'Something went wrong. Please try again.');
      err.status = res.status; err.data = data; throw err;
    }
    return data;
  }

  /* ---------- modal ---------- */
  function openModal(title, body, opts = {}) {
    const backdrop = $('#portalModal');
    const card = $('#portalModalCard');
    $('#portalModalTitle').textContent = title;
    $('#portalModalSubtitle').textContent = opts.subtitle || '';
    $('#portalModalSubtitle').style.display = opts.subtitle ? '' : 'none';
    card.className = 'p-modal' + (opts.wide ? ' wide' : '');
    clear($('#portalModalBody')).appendChild(body);
    state.modalOnClose = opts.onClose || null;
    backdrop.classList.add('open');
    document.body.classList.add('modal-open');
    setTimeout(() => { const bodyEl = $('#portalModalBody'); const first = bodyEl.querySelector('input:not([type=hidden]):not(.hp), select, textarea') || bodyEl.querySelector('button') || card.querySelector('button'); if (first && opts.focus !== false) first.focus(); }, 60);
  }
  function closeModal() {
    $('#portalModal').classList.remove('open');
    document.body.classList.remove('modal-open');
    const cb = state.modalOnClose; state.modalOnClose = null;
    if (cb) cb();
  }
  function confirmAction(title, message, confirmLabel, danger = true) {
    return new Promise(resolve => {
      let settled = false;
      const finish = value => { if (settled) return; settled = true; resolve(value); };
      const body = h('div', null,
        h('p', { class: 'muted', style: { lineHeight: '1.7', marginBottom: '4px' } }, message),
        h('div', { class: 'p-modal-foot' },
          h('button', { class: 'btn btn-ghost', type: 'button', text: 'Cancel', on: { click: () => closeModal() } }),
          h('button', { class: 'btn ' + (danger ? 'btn-danger' : 'btn-primary'), type: 'button', text: confirmLabel || 'Confirm', on: { click: () => { settled = true; closeModal(); resolve(true); } } })
        )
      );
      openModal(title, body, { onClose: () => finish(false), focus: false });
    });
  }

  /* ---------- auth / shell ---------- */
  function showLogin(message) {
    $('#appView').hidden = true; $('#loginView').hidden = false;
    $('#loginError').hidden = !message; $('#loginError').textContent = message || '';
    $('#loginPassword').value = '';
    $('#loginYear').textContent = new Date().getFullYear();
    setTimeout(() => { const el = $('#loginId'); if (el && !el.value) el.focus(); }, 60);
  }
  function applyUser(user) {
    state.user = user;
    $('#sbName').textContent = user.name; $('#sbRole').textContent = user.title || 'Managing Director';
    $('#tbName').textContent = user.name;
    const sbA = $('#sbAvatar'), tbA = $('#tbAvatar');
    clear(sbA); clear(tbA);
    if (user.photo_url) {
      const src = photoUrl(user.photo_url);
      const i1 = h('img', { src, alt: '' }); i1.addEventListener('error', () => { i1.remove(); sbA.textContent = initials(user.name); }); sbA.appendChild(i1);
      const i2 = h('img', { src, alt: '' }); i2.addEventListener('error', () => { i2.remove(); tbA.textContent = initials(user.name); }); tbA.appendChild(i2);
    } else { sbA.textContent = initials(user.name); tbA.textContent = initials(user.name); }
  }
  function showApp(user) {
    applyUser(user);
    $('#loginView').hidden = true; $('#appView').hidden = false;
    if (user.role === 'staff') {
      $$('.nav-item').forEach(b => { b.hidden = true; });
      $('#pageTitle').textContent = 'Staff profile';
      $('#pageSubtitle').textContent = 'Your staff account details';
      renderStaffSelf();
      return;
    }
    $$('.nav-item').forEach(b => { b.hidden = false; });
    setSection('overview');
  }
  function renderStaffSelf() {
    const u = state.user;
    const root = clear($('#viewRoot'));
    root.appendChild(h('div', { class: 'card' },
      h('h3', { text: u.name }),
      h('p', { class: 'muted', text: (u.title || 'Staff') + (u.department ? ' · ' + u.department : '') }),
      h('div', { class: 'detail-box mono', text: 'Staff ID: ' + u.username }),
      h('p', { text: 'Email: ' + (u.email || '—') }),
      h('p', { text: 'Phone: ' + (u.phone || '—') }),
      h('p', { class: 'muted small', text: 'Your managing director can update your details and reset your password at any time.' })
    ));
  }
  function closeSidebar() { $('#sidebar').classList.remove('open'); $('#sidebarBackdrop').classList.remove('open'); }
  async function refreshBadges() {
    try {
      const data = await api('/api/admin/overview');
      state.overview = data;
      setBadge('#badgeLeads', data.counts.leads_new);
      setBadge('#badgeApplications', data.counts.applications_new);
      setBadge('#badgeRequests', data.counts.requests_pending);
    } catch (e) {}
  }
  function setBadge(sel, n) { const el = $(sel); if (!el) return; if (n > 0) { el.textContent = n > 99 ? '99+' : String(n); el.hidden = false; } else el.hidden = true; }
  function setSection(section) {
    state.section = section;
    $$('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.section === section));
    const meta = SECTION_META[section] || ['Portal', ''];
    $('#pageTitle').textContent = meta[0]; $('#pageSubtitle').textContent = meta[1];
    closeSidebar(); window.scrollTo(0, 0);
    return renderSection(section);
  }
  function loading() { clear($('#viewRoot')); $('#viewRoot').appendChild(h('div', { class: 'page-loading' }, h('div', { class: 'skeleton', style: { minHeight: '110px' } }), h('div', { class: 'skeleton', style: { minHeight: '240px' } }), h('div', { class: 'skeleton', style: { minHeight: '240px' } }))); }
  async function refreshCurrent() { await setSection(state.section); refreshBadges(); }
  async function renderSection(section) {
    loading();
    try {
      if (section === 'overview') await renderOverview();
      else if (section === 'leads') await renderLeads();
      else if (section === 'applications') await renderApplications();
      else if (section === 'visitors') await renderVisitors();
      else if (section === 'careers') await renderCareers();
      else if (section === 'certificates') await renderCertificates();
      else if (section === 'internship-certificates') await renderInternshipCertificates();
      else if (section === 'templates') await renderTemplates();
      else if (section === 'products') await renderProducts();
      else if (section === 'projects') await renderProjects();
      else if (section === 'staff') await renderStaff();
      else if (section === 'team') await renderTeam();
      else if (section === 'documents') await renderDocuments();
      else if (section === 'requests') await renderRequests();
      else if (section === 'content') await renderContent();
      else if (section === 'mails') await renderMails();
      else if (section === 'audit') await renderAudit();
    } catch (err) {
      if (err.message && /sign in|session/i.test(err.message)) return;
      clear($('#viewRoot')).appendChild(h('div', { class: 'card' }, h('h3', { text: 'Could not load this section' }), h('p', { class: 'muted', style: { marginTop: '8px' }, text: err.message || 'Please try again.' }), h('button', { class: 'btn btn-ghost btn-sm', style: { marginTop: '14px' }, text: 'Retry', on: { click: () => refreshCurrent() } })));
    }
  }

  /* ---------- overview ---------- */
  function kpi(iconName, value, label, note, section) {
    return h('div', { class: 'kpi', on: { click: () => setSection(section) } },
      h('div', { class: 'kpi-top' }, h('div', { class: 'kpi-icon', html: icon(iconName) }), h('span', { class: 'kpi-delta', text: note || '' })),
      h('b', { text: String(value) }), h('span', { class: 'kpi-label', text: label })
    );
  }
  function chartNode(chart, opts = {}) {
    const data = chart || [];
    const max = Math.max(1, ...data.map(d => Math.max(Number(d.views) || 0, Number(d.unique) || 0)));
    if (!data.some(d => d.views > 0 || d.unique > 0)) return h('div', { class: 'chart-empty' }, 'No visits recorded in this period yet. Once the website receives visitors, the chart will appear here.');
    const cols = data.map((d, i) => {
      const viewsH = Math.max(2, Math.round((Number(d.views) || 0) / max * 100));
      const uniqueH = Math.max(2, Math.round((Number(d.unique) || 0) / max * 100));
      const showLabel = data.length <= 14 ? true : (i % Math.ceil(data.length / 10) === 0 || i === data.length - 1);
      return h('div', { class: 'chart-col', attrs: { title: `${d.day}: ${d.views} views, ${d.unique} unique visitors` } },
        h('div', { class: 'chart-bars' }, h('div', { class: 'chart-bar', style: { height: viewsH + '%' } }), h('div', { class: 'chart-bar unique', style: { height: uniqueH + '%' } })),
        h('small', { text: showLabel ? String(d.day).slice(5) : '' })
      );
    });
    return h('div', null, h('div', { class: 'chart' }, cols), h('div', { class: 'chart-legend' }, h('span', null, h('i'), 'Page views'), h('span', null, h('i', { class: 'unique' }), 'Unique visitors')));
  }
  function miniItem(title, sub, time, onClick) {
    return h('div', { class: 'mini-item', on: { click: onClick } }, h('div', { class: 'mi-avatar', text: initials(title) }), h('div', { class: 'mi-main' }, h('strong', { text: title }), h('span', { text: sub })), h('time', { text: timeAgo(time) }));
  }
  async function renderOverview() {
    const data = await api('/api/admin/overview');
    state.overview = data;
    setBadge('#badgeLeads', data.counts.leads_new); setBadge('#badgeApplications', data.counts.applications_new); setBadge('#badgeRequests', data.counts.requests_pending);
    const c = data.counts;
    const root = clear($('#viewRoot'));
    root.appendChild(h('div', { class: 'kpi-grid' },
      kpi('leads', c.leads_new, 'New enquiries', c.leads_total + ' total', 'leads'),
      kpi('applications', c.applications_new, 'New applications', c.applications_total + ' total', 'applications'),
      kpi('requests', c.requests_pending, 'Pending approvals', 'document requests', 'requests'),
      kpi('visitors', c.visitors_unique_30d, 'Unique visitors · 30 days', c.views_30d + ' page views', 'visitors'),
      kpi('trend', c.views_today, 'Page views today', c.unique_today + ' unique today', 'visitors'),
      kpi('leads', c.leads_total, 'Total enquiries', 'all time', 'leads'),
      kpi('documents', c.documents_total, 'Documents in room', c.jobs_open + ' open roles', 'documents'),
      kpi('certificates', c.internship_certificates_total, 'Internship certificates', 'OTP-verified records', 'internship-certificates')
    ));
    const quick = h('div', { class: 'card' },
      h('div', { class: 'card-title-row' }, h('div', null, h('h3', { text: 'Quick actions' }), h('p', { text: 'Common managing director tasks' }))),
      h('div', { class: 'quick-actions' },
        h('button', { class: 'quick-action', type: 'button', on: { click: () => openInternshipModal(null) } }, h('span', { html: icon('certificates') }), 'Add internship certificate'),
        h('button', { class: 'quick-action', type: 'button', on: { click: () => openDocumentModal(null) } }, h('span', { html: icon('upload') }), 'Upload document'),
        h('button', { class: 'quick-action', type: 'button', on: { click: () => setSection('content') } }, h('span', { html: icon('edit') }), 'Edit website'),
        h('button', { class: 'quick-action', type: 'button', on: { click: () => openJobModal(null) } }, h('span', { html: icon('briefcase') }), 'Post a job'),
        h('button', { class: 'quick-action', type: 'button', on: { click: () => openPasswordModal() } }, h('span', { html: icon('lock') }), 'Change password'),
        h('button', { class: 'quick-action', type: 'button', on: { click: () => { setSection('audit'); } } }, h('span', { html: icon('backup') }), 'Export / backup')
      ),
      h('div', { class: 'notice info', style: { marginTop: '14px' } }, h('span', { html: icon('info') }), h('span', null, 'Signed in as ', h('b', { text: data.user.name }), '. Every change you make is recorded in the audit trail.'))
    );
    root.appendChild(h('div', { class: 'overview-grid' },
      h('div', { class: 'card' }, h('div', { class: 'card-title-row' }, h('div', null, h('h3', { text: 'Visitor activity · last 14 days' }), h('p', { text: 'Recorded server-side for every public page view' })), h('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: 'Full report', on: { click: () => setSection('visitors') } })), chartNode(data.chart)),
      quick
    ));
    const recentLeads = h('div', { class: 'card' },
      h('div', { class: 'card-title-row' }, h('div', null, h('h3', { text: 'Recent enquiries' }), h('p', { text: 'Latest project requests from the website' })), h('button', { class: 'btn-link', type: 'button', text: 'View all →', on: { click: () => setSection('leads') } })),
      data.recentLeads.length ? h('div', { class: 'mini-list' }, data.recentLeads.map(l => miniItem(l.name, (l.company ? l.company + ' · ' : '') + (l.service || 'General enquiry'), l.created_at, () => setSection('leads')))) : h('p', { class: 'muted small', text: 'No enquiries yet.' })
    );
    const recentApps = h('div', { class: 'card' },
      h('div', { class: 'card-title-row' }, h('div', null, h('h3', { text: 'Recent applications' }), h('p', { text: 'Latest job and internship submissions' })), h('button', { class: 'btn-link', type: 'button', text: 'View all →', on: { click: () => setSection('applications') } })),
      data.recentApplications.length ? h('div', { class: 'mini-list' }, data.recentApplications.map(a => miniItem(a.name, (a.type === 'internship' ? 'Internship · ' : 'Job · ') + (a.position || 'General'), a.created_at, () => setSection('applications')))) : h('p', { class: 'muted small', text: 'No applications yet.' })
    );
    root.appendChild(h('div', { class: 'two-col', style: { marginBottom: '16px' } }, recentLeads, recentApps));
    root.appendChild(h('div', { class: 'card' },
      h('div', { class: 'card-title-row' }, h('div', null, h('h3', { text: 'Recent download approvals' }), h('p', { text: 'External document requests awaiting or completed review' })), h('button', { class: 'btn-link', type: 'button', text: 'Open approvals →', on: { click: () => setSection('requests') } })),
      data.recentRequests.length ? h('div', { class: 'mini-list' }, data.recentRequests.map(r => h('div', { class: 'mini-item', on: { click: () => setSection('requests') } }, h('div', { class: 'mi-avatar', text: initials(r.requester_name) }), h('div', { class: 'mi-main' }, h('strong', { text: r.requester_name + ' · ' + (r.document_title || 'Document') }), h('span', { text: r.reference + ' · ' + (r.requester_email || '') })), pill(r.status, r.status), h('time', { text: timeAgo(r.created_at) })))) : h('p', { class: 'muted small', text: 'No document requests yet.' })
    ));
  }

  /* ---------- shared table helpers ---------- */
  function toolbarSearch(placeholder, value, onInput) {
    const input = h('input', { type: 'search', placeholder, value: value || '', attrs: { 'aria-label': placeholder } });
    let timer = null;
    input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { state._refocusSearch = true; onInput(input.value.trim()); }, 280); });
    return h('div', { class: 'search' }, h('span', { html: icon('search') }), input);
  }
  function selectFilter(options, value, onChange) {
    const sel = h('select', { attrs: { 'aria-label': 'Filter' } });
    options.forEach(([val, label]) => sel.appendChild(h('option', { value: val, text: label, selected: val === value })));
    sel.addEventListener('change', () => onChange(sel.value));
    return sel;
  }
  function refocusSearch() {
    if (!state._refocusSearch) return;
    state._refocusSearch = false;
    const input = $('#viewRoot .toolbar .search input');
    if (input) { input.focus(); const len = input.value.length; try { input.setSelectionRange(len, len); } catch (e) {} }
  }
  function emptyRow(cols, text) { return h('tr', null, h('td', { class: 'empty-row', attrs: { colspan: cols }, text: text || 'Nothing here yet.' })); }

  /* ---------- leads ---------- */
  function decisionSummary(record) {
    if (!record.decision) return h('span', { class: 'sub', text: 'No decision yet' });
    const sent = Number(record.reply_sent || 0) === 1;
    const cls = record.decision === 'accepted' ? 'selected' : 'rejected';
    return h('div', null,
      pill(record.decision, cls),
      h('span', { class: 'sub', text: sent ? 'Email sent' + (record.reply_sent_at ? ' · ' + fmtDate(record.reply_sent_at, true) : '') : (record.reply_error ? 'Email failed: ' + record.reply_error : 'Email not sent') })
    );
  }
  async function renderLeads() {
    const f = state.filters.leads;
    const data = await api('/api/admin/leads?status=' + encodeURIComponent(f.status) + '&q=' + encodeURIComponent(f.q));
    const root = clear($('#viewRoot'));
    root.appendChild(h('div', { class: 'toolbar' },
      toolbarSearch('Search name, email, company, reference…', f.q, v => { f.q = v; renderLeads(); }),
      selectFilter([['all', 'All statuses'], ['new', 'New'], ['contacted', 'Contacted'], ['qualified', 'Qualified'], ['proposal', 'Proposal'], ['won', 'Won'], ['lost', 'Lost'], ['archived', 'Archived']], f.status, v => { f.status = v; renderLeads(); }),
      h('span', { class: 'spacer' }),
      h('button', { class: 'btn btn-ghost btn-sm', type: 'button', html: icon('refresh') + '<span>Refresh</span>', on: { click: () => renderLeads() } }),
      h('button', { class: 'btn btn-ghost btn-sm', type: 'button', html: icon('download') + '<span>Export CSV</span>', on: { click: () => download('/api/admin/export/leads.csv') } })
    ));
    const tbody = h('tbody');
    if (!data.leads.length) tbody.appendChild(emptyRow(8, 'No enquiries match these filters yet. New website enquiries will appear here automatically.'));
    data.leads.forEach(l => {
      tbody.appendChild(h('tr', null,
        h('td', null, h('span', { class: 'strong mono', text: l.reference }), h('span', { class: 'sub', text: fmtDate(l.created_at) })),
        h('td', null, h('span', { class: 'strong', text: l.name }), h('span', { class: 'sub', text: l.company || '—' })),
        h('td', null, h('span', { class: 'strong', text: l.email }), h('span', { class: 'sub', text: l.phone || '—' })),
        h('td', { text: l.service || '—' }),
        h('td', { text: l.budget || '—' }),
        h('td', null, pill(l.status, l.status)),
        h('td', null, decisionSummary(l)),
        h('td', { class: 'actions' }, h('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: 'View', on: { click: () => openLeadModal(l) } }))
      ));
    });
    root.appendChild(h('div', { class: 'table-wrap' }, h('table', { class: 'data' }, h('thead', null, h('tr', null, ['Reference', 'Received', 'Contact', 'Service', 'Budget', 'Status', 'Decision', ''].map(t => h('th', { text: t })))), tbody)));
    refocusSearch();
  }
  function openLeadModal(lead) {
    const status = h('select', null); ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost', 'archived'].forEach(s => status.appendChild(h('option', { value: s, text: labelize(s), selected: s === lead.status })));
    const notes = h('textarea', { value: lead.notes || '', placeholder: 'Internal follow-up notes…', maxLength: 5000 });
    const replyMessage = h('textarea', { value: lead.reply_message || '', placeholder: 'Optional custom reply message to include in the decision email…', maxLength: 5000 });
    const saveBtn = h('button', { class: 'btn btn-primary', type: 'button', text: 'Save changes' });
    const delBtn = h('button', { class: 'btn btn-danger', type: 'button', text: 'Delete' });
    const acceptBtn = h('button', { class: 'btn btn-primary', type: 'button', html: icon('check') + '<span>' + (lead.decision === 'accepted' ? 'Resend accept email' : 'Accept enquiry') + '</span>' });
    const rejectBtn = h('button', { class: 'btn btn-danger', type: 'button', html: icon('x') + '<span>' + (lead.decision === 'rejected' ? 'Resend reject email' : 'Reject enquiry') + '</span>' });
    const resendBtn = lead.decision && Number(lead.reply_sent || 0) === 1 ? h('button', { class: 'btn btn-ghost btn-sm', type: 'button', html: icon('mails') + '<span>Resend last decision email</span>' }) : null;
    const decisionNotice = h('div', { class: 'notice info' },
      h('span', { html: icon('mails') }),
      h('span', null,
        h('b', { text: lead.decision ? 'Current decision: ' + labelize(lead.decision) : 'No decision yet. ' }),
        lead.decision ? (' · ' + (Number(lead.reply_sent || 0) === 1 ? 'Email sent' : (lead.reply_error ? 'Email failed: ' + lead.reply_error : 'Email not sent')) + (lead.decided_by_name ? ' · by ' + lead.decided_by_name : '')) : 'Accept/Select or Reject to automatically email the enquirer.'
      )
    );
    const body = h('div', null,
      h('div', { class: 'detail-grid' },
        dg('Reference', lead.reference), dg('Received', fmtDate(lead.created_at)), dg('Name', lead.name), dg('Email', lead.email, 'mailto:' + lead.email), dg('Phone', lead.phone || '—'), dg('Company', lead.company || '—'), dg('Service', lead.service || '—'), dg('Budget', lead.budget || '—'),
        dg('Requirement', lead.message, null, true)
      ),
      h('div', { class: 'field-row' }, h('div', { class: 'field' }, h('label', { text: 'Status' }), status), h('div', { class: 'field' }, h('label', { text: 'Source' }), h('input', { value: lead.source || 'website', disabled: true }))),
      h('div', { class: 'field' }, h('label', { text: 'Internal notes' }), notes),
      h('div', { class: 'form-section-title', text: 'MD decision & reply email' }),
      decisionNotice,
      h('div', { class: 'field' }, h('label', { text: 'Custom reply message (optional)' }), replyMessage, h('span', { class: 'hint', text: 'If left blank, a clean default accept/reject email is used. Emails are sent to ' + lead.email + '.' })),
      h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' } }, acceptBtn, rejectBtn, resendBtn),
      h('div', { class: 'p-modal-foot' }, delBtn, h('span', { class: 'spacer' }), h('button', { class: 'btn btn-ghost', type: 'button', text: 'Close', on: { click: () => closeModal() } }), saveBtn)
    );
    async function submitDecision(decision, resend) {
      acceptBtn.disabled = true; rejectBtn.disabled = true; if (resendBtn) resendBtn.disabled = true;
      try {
        const res = await api('/api/admin/leads/' + lead.id + '/decision', { method: 'POST', body: { decision, message: replyMessage.value, resend: resend ? 1 : 0 } });
        const ok = res.email_sent || res.skipped;
        toast(res.message || 'Decision saved.', ok ? 'success' : 'error');
        closeModal(); renderLeads(); refreshBadges();
      } catch (err) {
        toast(err.message, 'error'); acceptBtn.disabled = false; rejectBtn.disabled = false; if (resendBtn) resendBtn.disabled = false;
      }
    }
    acceptBtn.addEventListener('click', () => submitDecision('accepted', lead.decision === 'accepted'));
    rejectBtn.addEventListener('click', () => submitDecision('rejected', lead.decision === 'rejected'));
    if (resendBtn) resendBtn.addEventListener('click', () => submitDecision(lead.decision, true));
    saveBtn.addEventListener('click', async () => {
      saveBtn.disabled = true; saveBtn.textContent = 'Saving…';
      try { await api('/api/admin/leads/' + lead.id, { method: 'PATCH', body: { status: status.value, notes: notes.value } }); toast('Enquiry updated.', 'success'); closeModal(); renderLeads(); refreshBadges(); }
      catch (err) { toast(err.message, 'error'); saveBtn.disabled = false; saveBtn.textContent = 'Save changes'; }
    });
    delBtn.addEventListener('click', async () => {
      if (!(await confirmAction('Delete enquiry?', 'This permanently removes ' + lead.reference + ' from the database. This cannot be undone.', 'Delete enquiry'))) return;
      try { await api('/api/admin/leads/' + lead.id, { method: 'DELETE' }); toast('Enquiry deleted.', 'success'); renderLeads(); refreshBadges(); }
      catch (err) { toast(err.message, 'error'); }
    });
    openModal('Enquiry ' + lead.reference, body, { wide: true, subtitle: lead.name + (lead.company ? ' · ' + lead.company : '') });
  }
  function dg(label, value, href, full) {
    const val = h('div', { class: 'dg-value' });
    if (href) val.appendChild(h('a', { href, text: value })); else val.textContent = value === null || value === undefined || value === '' ? '—' : String(value);
    return h('div', { class: 'dg-item' + (full ? ' full' : '') }, h('div', { class: 'dg-label', text: label }), val);
  }

  /* ---------- applications ---------- */
  async function renderApplications() {
    const f = state.filters.applications;
    const data = await api('/api/admin/applications?status=' + encodeURIComponent(f.status) + '&type=' + encodeURIComponent(f.type) + '&q=' + encodeURIComponent(f.q));
    const root = clear($('#viewRoot'));
    root.appendChild(h('div', { class: 'toolbar' },
      toolbarSearch('Search name, email, position, reference…', f.q, v => { f.q = v; renderApplications(); }),
      selectFilter([['all', 'All types'], ['job', 'Jobs'], ['internship', 'Internships']], f.type, v => { f.type = v; renderApplications(); }),
      selectFilter([['all', 'All statuses'], ['new', 'New'], ['shortlisted', 'Shortlisted'], ['interview', 'Interview'], ['selected', 'Selected'], ['rejected', 'Rejected'], ['on_hold', 'On hold']], f.status, v => { f.status = v; renderApplications(); }),
      h('span', { class: 'spacer' }),
      h('button', { class: 'btn btn-ghost btn-sm', type: 'button', html: icon('refresh') + '<span>Refresh</span>', on: { click: () => renderApplications() } }),
      h('button', { class: 'btn btn-ghost btn-sm', type: 'button', html: icon('download') + '<span>Export CSV</span>', on: { click: () => download('/api/admin/export/applications.csv') } })
    ));
    const tbody = h('tbody');
    if (!data.applications.length) tbody.appendChild(emptyRow(8, 'No applications match these filters yet.'));
    data.applications.forEach(a => {
      tbody.appendChild(h('tr', null,
        h('td', null, h('span', { class: 'strong mono', text: a.reference }), h('span', { class: 'sub', text: fmtDate(a.created_at) })),
        h('td', null, h('span', { class: 'strong', text: a.name }), h('span', { class: 'sub', text: a.email })),
        h('td', null, h('span', { class: 'strong', text: a.position || 'General' }), h('span', { class: 'sub', text: a.type === 'internship' ? 'Internship' : 'Job' })),
        h('td', { text: a.qualification || '—' }),
        h('td', { text: a.experience || '—' }),
        h('td', null, pill(a.status, a.status)),
        h('td', null, decisionSummary(a)),
        h('td', { class: 'actions' },
          a.resume_key ? h('a', { class: 'btn btn-ghost btn-sm', href: '/api/admin/applications/' + a.id + '/resume', text: 'Resume' }) : null,
          h('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: 'View', on: { click: () => openApplicationModal(a) } })
        )
      ));
    });
    root.appendChild(h('div', { class: 'table-wrap' }, h('table', { class: 'data' }, h('thead', null, h('tr', null, ['Reference', 'Candidate', 'Role', 'Qualification', 'Experience', 'Status', 'Decision', ''].map(t => h('th', { text: t })))), tbody)));
    refocusSearch();
  }
  function openApplicationModal(a) {
    const status = h('select', null); ['new', 'shortlisted', 'interview', 'selected', 'rejected', 'on_hold'].forEach(s => status.appendChild(h('option', { value: s, text: labelize(s), selected: s === a.status })));
    const notes = h('textarea', { value: a.notes || '', placeholder: 'Interview feedback or next steps…', maxLength: 5000 });
    const replyMessage = h('textarea', { value: a.reply_message || '', placeholder: 'Optional custom reply message to include in the decision email…', maxLength: 5000 });
    const saveBtn = h('button', { class: 'btn btn-primary', type: 'button', text: 'Save changes' });
    const delBtn = h('button', { class: 'btn btn-danger', type: 'button', text: 'Delete' });
    const acceptBtn = h('button', { class: 'btn btn-primary', type: 'button', html: icon('check') + '<span>' + (a.decision === 'accepted' ? 'Resend selection email' : 'Select candidate') + '</span>' });
    const rejectBtn = h('button', { class: 'btn btn-danger', type: 'button', html: icon('x') + '<span>' + (a.decision === 'rejected' ? 'Resend rejection email' : 'Reject candidate') + '</span>' });
    const resendBtn = a.decision && Number(a.reply_sent || 0) === 1 ? h('button', { class: 'btn btn-ghost btn-sm', type: 'button', html: icon('mails') + '<span>Resend last decision email</span>' }) : null;
    const decisionNotice = h('div', { class: 'notice info' },
      h('span', { html: icon('mails') }),
      h('span', null,
        h('b', { text: a.decision ? 'Current decision: ' + (a.decision === 'accepted' ? 'Selected' : 'Rejected') : 'No decision yet. ' }),
        a.decision ? (' · ' + (Number(a.reply_sent || 0) === 1 ? 'Email sent' : (a.reply_error ? 'Email failed: ' + a.reply_error : 'Email not sent')) + (a.decided_by_name ? ' · by ' + a.decided_by_name : '')) : 'Select or Reject to automatically email the candidate.'
      )
    );
    const body = h('div', null,
      h('div', { class: 'detail-grid' },
        dg('Reference', a.reference), dg('Received', fmtDate(a.created_at)), dg('Candidate', a.name), dg('Email', a.email, 'mailto:' + a.email), dg('Phone', a.phone || '—'), dg('Position', a.position || 'General application'),
        dg('Application type', a.type === 'internship' ? 'Internship' : 'Job'), dg('Qualification', a.qualification || '—'), dg('Experience', a.experience || '—'),
        dg('Resume', a.resume_key ? (a.resume_name + ' (' + formatBytes(a.resume_size) + ')') : 'Not attached', a.resume_key ? '/api/admin/applications/' + a.id + '/resume' : null),
        dg('Cover note', a.cover_letter || '—', null, true)
      ),
      h('div', { class: 'field' }, h('label', { text: 'Status' }), status),
      h('div', { class: 'field' }, h('label', { text: 'Internal notes' }), notes),
      h('div', { class: 'form-section-title', text: 'MD decision & reply email' }),
      decisionNotice,
      h('div', { class: 'field' }, h('label', { text: 'Custom reply message (optional)' }), replyMessage, h('span', { class: 'hint', text: 'If left blank, a clean default selection/rejection email is used. Emails are sent to ' + a.email + '.' })),
      h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' } }, acceptBtn, rejectBtn, resendBtn),
      h('div', { class: 'p-modal-foot' }, delBtn, h('span', { class: 'spacer' }), h('button', { class: 'btn btn-ghost', type: 'button', text: 'Close', on: { click: () => closeModal() } }), saveBtn)
    );
    async function submitDecision(decision, resend) {
      acceptBtn.disabled = true; rejectBtn.disabled = true; if (resendBtn) resendBtn.disabled = true;
      try {
        const res = await api('/api/admin/applications/' + a.id + '/decision', { method: 'POST', body: { decision, message: replyMessage.value, resend: resend ? 1 : 0 } });
        const ok = res.email_sent || res.skipped;
        toast(res.message || 'Decision saved.', ok ? 'success' : 'error');
        closeModal(); renderApplications(); refreshBadges();
      } catch (err) {
        toast(err.message, 'error'); acceptBtn.disabled = false; rejectBtn.disabled = false; if (resendBtn) resendBtn.disabled = false;
      }
    }
    acceptBtn.addEventListener('click', () => submitDecision('accepted', a.decision === 'accepted'));
    rejectBtn.addEventListener('click', () => submitDecision('rejected', a.decision === 'rejected'));
    if (resendBtn) resendBtn.addEventListener('click', () => submitDecision(a.decision, true));
    saveBtn.addEventListener('click', async () => {
      saveBtn.disabled = true; saveBtn.textContent = 'Saving…';
      try { await api('/api/admin/applications/' + a.id, { method: 'PATCH', body: { status: status.value, notes: notes.value } }); toast('Application updated.', 'success'); closeModal(); renderApplications(); refreshBadges(); }
      catch (err) { toast(err.message, 'error'); saveBtn.disabled = false; saveBtn.textContent = 'Save changes'; }
    });
    delBtn.addEventListener('click', async () => {
      if (!(await confirmAction('Delete application?', 'This permanently removes ' + a.reference + ' and its resume from storage. This cannot be undone.', 'Delete application'))) return;
      try { await api('/api/admin/applications/' + a.id, { method: 'DELETE' }); toast('Application deleted.', 'success'); renderApplications(); refreshBadges(); }
      catch (err) { toast(err.message, 'error'); }
    });
    openModal('Application ' + a.reference, body, { wide: true, subtitle: a.name + ' · ' + (a.position || 'General application') });
  }

  /* ---------- visitors ---------- */
  async function renderVisitors() {
    const days = state.filters.visitors;
    const data = await api('/api/admin/visitors?days=' + days);
    const root = clear($('#viewRoot'));
    root.appendChild(h('div', { class: 'toolbar' },
      selectFilter([['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days']], String(days), v => { state.filters.visitors = Number(v); renderVisitors(); }),
      h('span', { class: 'spacer' }),
      h('button', { class: 'btn btn-ghost btn-sm', type: 'button', html: icon('refresh') + '<span>Refresh</span>', on: { click: () => renderVisitors() } }),
      h('button', { class: 'btn btn-ghost btn-sm', type: 'button', html: icon('download') + '<span>Export CSV</span>', on: { click: () => download('/api/admin/export/visitors.csv') } })
    ));
    root.appendChild(h('div', { class: 'kpi-grid', style: { gridTemplateColumns: 'repeat(2, 1fr)' } },
      kpi('visitors', data.totals.unique, 'Unique visitors · last ' + days + ' days', 'server-side cookie', 'visitors'),
      kpi('trend', data.totals.views, 'Total page views', 'last ' + days + ' days', 'visitors')
    ));
    root.appendChild(h('div', { class: 'card', style: { marginBottom: '16px' } }, h('div', { class: 'card-title-row' }, h('div', null, h('h3', { text: 'Daily traffic' }), h('p', { text: 'Views and unique visitors per day' }))), chartNode(data.chart)));
    const pages = h('div', { class: 'card' }, h('div', { class: 'card-title-row' }, h('div', null, h('h3', { text: 'Top pages' }), h('p', { text: 'Most visited public pages' }))));
    if (!data.pages.length) pages.appendChild(h('p', { class: 'muted small', text: 'No page views recorded yet.' }));
    else data.pages.forEach(p => pages.appendChild(h('div', { class: 'mini-item', style: { cursor: 'default' } }, h('div', { class: 'mi-avatar', text: '↗' }), h('div', { class: 'mi-main' }, h('strong', { class: 'mono', text: p.path || '/' }), h('span', { text: p.unique_visitors + ' unique visitors' })), h('strong', { style: { fontSize: '13px' }, text: p.views + ' views' }))));
    const recent = h('div', { class: 'card' }, h('div', { class: 'card-title-row' }, h('div', null, h('h3', { text: 'Recent visits' }), h('p', { text: 'Latest 100 recorded page views' }))));
    if (!data.recent.length) recent.appendChild(h('p', { class: 'muted small', text: 'No visits recorded yet.' }));
    else {
      const tbody = h('tbody');
      data.recent.slice(0, 30).forEach(v => {
        tbody.appendChild(h('tr', null,
          h('td', { class: 'nowrap', text: fmtDate(v.created_at, true) + ' ' + new Date(v.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) }),
          h('td', null, h('span', { class: 'mono', text: v.path || '/' })),
          h('td', null, h('span', { class: 'sub', text: v.referrer ? (() => { try { return new URL(v.referrer).hostname; } catch (e) { return v.referrer.slice(0, 40); } })() : 'Direct' })),
          h('td', null, h('span', { class: 'mono small', text: String(v.visitor_id || '').slice(0, 10) + '…' })),
          h('td', null, h('span', { class: 'sub', text: v.ip || '—' }))
        ));
      });
      recent.appendChild(h('div', { class: 'table-wrap', style: { border: '0' } }, h('table', { class: 'data', style: { minWidth: '560px' } }, h('thead', null, h('tr', null, ['When', 'Page', 'Source', 'Visitor', 'IP'].map(t => h('th', { text: t })))), tbody)));
    }
    root.appendChild(h('div', { class: 'two-col' }, pages, recent));
  }

  /* ---------- careers / jobs ---------- */
  async function renderCareers() {
    const data = await api('/api/admin/jobs');
    const root = clear($('#viewRoot'));
    root.appendChild(h('div', { class: 'toolbar' }, h('button', { class: 'btn btn-primary', type: 'button', html: icon('plus') + '<span>Add job opening</span>', on: { click: () => openJobModal(null) } }), h('span', { class: 'spacer' }), h('span', { class: 'muted small', text: 'Open roles appear on the public careers page immediately.' })));
    if (!data.jobs.length) { root.appendChild(h('div', { class: 'card' }, h('p', { class: 'muted', text: 'No job openings yet. Add your first role to publish it on the careers page.' }))); return; }
    const grid = h('div', { class: 'three-col' });
    data.jobs.forEach(j => {
      grid.appendChild(h('div', { class: 'card job-admin-card' },
        h('div', { class: 'ta-meta', style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } }, pill(j.status, j.status === 'open' ? 'open' : 'closed'), h('span', { class: 'pill blue', text: j.type })),
        h('h3', { text: j.title }),
        h('p', { class: 'muted small', text: [j.department, j.location].filter(Boolean).join(' · ') }),
        h('p', { text: j.description || '' }),
        h('div', { class: 'ja-foot' },
          h('button', { class: 'btn btn-ghost btn-sm', type: 'button', html: icon('edit') + '<span>Edit</span>', on: { click: () => openJobModal(j) } }),
          h('button', { class: 'btn btn-danger btn-sm', type: 'button', html: icon('trash') + '<span>Delete</span>', on: { click: () => deleteJob(j) } })
        )
      ));
    });
    root.appendChild(grid);
  }
  function openJobModal(job) {
    const title = h('input', { type: 'text', value: job ? job.title : '', placeholder: 'e.g. Full Stack Developer', maxLength: 200, required: true });
    const type = h('select', null); ['Full-time', 'Part-time', 'Internship', 'Contract'].forEach(t => type.appendChild(h('option', { value: t, text: t, selected: job && job.type === t })));
    const dept = h('input', { type: 'text', value: job ? job.department || '' : '', placeholder: 'e.g. Engineering', maxLength: 120 });
    const location = h('input', { type: 'text', value: job ? job.location || '' : 'Salem, Tamil Nadu', maxLength: 160 });
    const status = h('select', null); ['open', 'closed'].forEach(s => status.appendChild(h('option', { value: s, text: labelize(s), selected: job ? job.status === s : s === 'open' })));
    const desc = h('textarea', { value: job ? job.description || '' : '', placeholder: 'Role overview, responsibilities and requirements…', maxLength: 5000 });
    const saveBtn = h('button', { class: 'btn btn-primary', type: 'button', text: job ? 'Save changes' : 'Publish opening' });
    const body = h('div', null,
      h('div', { class: 'field' }, h('label', { text: 'Job title *' }), title),
      h('div', { class: 'field-row-3' }, h('div', { class: 'field' }, h('label', { text: 'Type' }), type), h('div', { class: 'field' }, h('label', { text: 'Department' }), dept), h('div', { class: 'field' }, h('label', { text: 'Status' }), status)),
      h('div', { class: 'field' }, h('label', { text: 'Location' }), location),
      h('div', { class: 'field' }, h('label', { text: 'Description' }), desc),
      h('div', { class: 'p-modal-foot' }, h('button', { class: 'btn btn-ghost', type: 'button', text: 'Cancel', on: { click: () => closeModal() } }), saveBtn)
    );
    saveBtn.addEventListener('click', async () => {
      if (title.value.trim().length < 2) { toast('Job title is required.', 'error'); title.focus(); return; }
      saveBtn.disabled = true; saveBtn.textContent = 'Saving…';
      const payload = { title: title.value, type: type.value, department: dept.value, location: location.value, description: desc.value, status: status.value };
      try {
        if (job) await api('/api/admin/jobs/' + job.id, { method: 'PUT', body: payload }); else await api('/api/admin/jobs', { method: 'POST', body: payload });
        toast(job ? 'Opening updated.' : 'Opening published.', 'success'); closeModal(); if (state.section === 'careers') renderCareers(); else if (state.section === 'overview') refreshCurrent(); else refreshBadges();
      } catch (err) { toast(err.message, 'error'); saveBtn.disabled = false; saveBtn.textContent = job ? 'Save changes' : 'Publish opening'; }
    });
    openModal(job ? 'Edit job opening' : 'Add job opening', body, { subtitle: 'Published on the careers page and application form.' });
  }
  async function deleteJob(job) {
    if (!(await confirmAction('Delete job opening?', 'Delete "' + job.title + '"? Existing applications are kept. This cannot be undone.', 'Delete opening'))) return;
    try { await api('/api/admin/jobs/' + job.id, { method: 'DELETE' }); toast('Opening deleted.', 'success'); if (state.section === 'careers') renderCareers(); else if (state.section === 'overview') refreshCurrent(); else refreshBadges(); }
    catch (err) { toast(err.message, 'error'); }
  }

  /* ---------- products & pricing ---------- */
  async function renderProducts() {
    const data = await api('/api/admin/products');
    const root = clear($('#viewRoot'));
    root.appendChild(h('div', { class: 'toolbar' },
      h('button', { class: 'btn btn-primary', type: 'button', html: icon('plus') + '<span>Add product</span>', on: { click: () => openProductModal(null) } }),
      h('span', { class: 'spacer' }),
      h('a', { class: 'btn btn-ghost btn-sm', href: '/#software', target: '_blank', rel: 'noopener', html: icon('eye') + '<span>View website</span>' })
    ));
    if (!data.products.length) { root.appendChild(h('div', { class: 'card' }, h('p', { class: 'muted', text: 'No products yet. Add software products and hardware items with prices.' }))); return; }
    ['software', 'hardware'].forEach(type => {
      const items = data.products.filter(p => p.type === type);
      root.appendChild(h('h3', { style: { margin: '22px 0 12px', fontSize: '18px' }, text: type === 'software' ? 'Software products' : 'Hardware items' }));
      if (!items.length) { root.appendChild(h('div', { class: 'card' }, h('p', { class: 'muted', text: 'No ' + type + ' products yet.' }))); return; }
      const grid = h('div', { class: 'three-col' });
      items.forEach(p => {
        grid.appendChild(h('div', { class: 'card job-admin-card' },
          h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' } }, pill(p.status === 'active' ? 'Active' : 'Archived', p.status === 'active' ? 'success' : 'danger')),
          h('h3', { text: p.name }),
          h('p', { class: 'muted small', text: p.availability || '' }),
          h('p', { text: p.description || '' }),
          h('div', { class: 'detail-box', style: { fontWeight: '800', color: '#0b6bd6' }, text: p.price_label || ('₹' + Number(p.price_amount || 0).toLocaleString('en-IN')) }),
          h('div', { class: 'ja-foot' },
            h('button', { class: 'btn btn-ghost btn-sm', type: 'button', html: icon('edit') + '<span>Edit</span>', on: { click: () => openProductModal(p) } }),
            h('button', { class: 'btn btn-danger btn-sm', type: 'button', html: icon('trash') + '<span>Delete</span>', on: { click: () => deleteProduct(p) } })
          )
        ));
      });
      root.appendChild(grid);
    });
  }
  function openProductModal(product) {
    const type = h('select', null); [['software', 'Software product'], ['hardware', 'Hardware item']].forEach(([v, l]) => type.appendChild(h('option', { value: v, text: l, selected: product ? product.type === v : v === 'software' })));
    const name = h('input', { type: 'text', value: product ? product.name : '', placeholder: 'Product or hardware name', maxLength: 200 });
    const desc = h('textarea', { value: product ? product.description || '' : '', placeholder: 'Description shown on the website', maxLength: 3000 });
    const priceLabel = h('input', { type: 'text', value: product ? product.price_label || '' : '', placeholder: 'e.g. From ₹24,999', maxLength: 80 });
    const priceAmount = h('input', { type: 'number', value: product ? product.price_amount || 0 : 0, min: 0, step: '1' });
    const features = h('input', { type: 'text', value: product ? product.features || '' : '', placeholder: 'Comma separated features (optional)', maxLength: 1000 });
    const availability = h('input', { type: 'text', value: product ? product.availability || '' : '', placeholder: 'e.g. Available on order', maxLength: 80 });
    const status = h('select', null); [['active', 'Active (show on website)'], ['archived', 'Archived (hide)']].forEach(([v, l]) => status.appendChild(h('option', { value: v, text: l, selected: product ? product.status === v : v === 'active' })));
    const order = h('input', { type: 'number', value: product ? product.sort_order : 0, min: 0, max: 999 });
    const saveBtn = h('button', { class: 'btn btn-primary', type: 'button', text: product ? 'Save changes' : 'Add product' });
    const body = h('div', null,
      h('div', { class: 'field-row' }, h('div', { class: 'field' }, h('label', { text: 'Type *' }), type), h('div', { class: 'field' }, h('label', { text: 'Product name *' }), name)),
      h('div', { class: 'field' }, h('label', { text: 'Description' }), desc),
      h('div', { class: 'field-row-3' }, h('div', { class: 'field' }, h('label', { text: 'Price label' }), priceLabel, h('span', { class: 'hint', text: 'Shown on the website. Example: From ₹24,999' })), h('div', { class: 'field' }, h('label', { text: 'Price amount (₹)' }), priceAmount), h('div', { class: 'field' }, h('label', { text: 'Availability' }), availability)),
      h('div', { class: 'field-row' }, h('div', { class: 'field' }, h('label', { text: 'Features (comma separated)' }), features), h('div', { class: 'field' }, h('label', { text: 'Status' }), status)),
      h('div', { class: 'field', style: { maxWidth: '160px' } }, h('label', { text: 'Sort order' }), order),
      h('div', { class: 'p-modal-foot' }, h('button', { class: 'btn btn-ghost', type: 'button', text: 'Cancel', on: { click: () => closeModal() } }), saveBtn)
    );
    saveBtn.addEventListener('click', async () => {
      const payload = { type: type.value, name: name.value, description: desc.value, price_label: priceLabel.value, price_amount: Number(priceAmount.value) || 0, features: features.value, availability: availability.value, status: status.value, sort_order: Number(order.value) || 0 };
      if (String(payload.name).trim().length < 2) { toast('Product name is required.', 'error'); name.focus(); return; }
      saveBtn.disabled = true; saveBtn.textContent = 'Saving…';
      try {
        if (product) await api('/api/admin/products/' + product.id, { method: 'PUT', body: payload }); else await api('/api/admin/products', { method: 'POST', body: payload });
        toast(product ? 'Product updated.' : 'Product added.', 'success'); closeModal(); if (state.section === 'products') renderProducts();
      } catch (err) { toast(err.message, 'error'); saveBtn.disabled = false; saveBtn.textContent = product ? 'Save changes' : 'Add product'; }
    });
    openModal(product ? 'Edit product' : 'Add product', body, { wide: true, subtitle: 'Active products appear in the Software and Hardware sections of the website with their price.' });
  }
  async function deleteProduct(product) {
    if (!(await confirmAction('Delete product?', 'Delete "' + product.name + '"? It will be removed from the website immediately.', 'Delete product'))) return;
    try { await api('/api/admin/products/' + product.id, { method: 'DELETE' }); toast('Product deleted.', 'success'); if (state.section === 'products') renderProducts(); }
    catch (err) { toast(err.message, 'error'); }
  }

  /* ---------- projects ---------- */
  async function renderProjects() {
    const data = await api('/api/admin/projects');
    const root = clear($('#viewRoot'));
    root.appendChild(h('div', { class: 'toolbar' },
      h('button', { class: 'btn btn-primary', type: 'button', html: icon('plus') + '<span>Add project</span>', on: { click: () => openProjectModal(null) } }),
      h('span', { class: 'spacer' }),
      h('a', { class: 'btn btn-ghost btn-sm', href: '/#projects', target: '_blank', rel: 'noopener', html: icon('eye') + '<span>View website</span>' })
    ));
    if (!data.projects.length) { root.appendChild(h('div', { class: 'card' }, h('p', { class: 'muted', text: 'No projects yet. Add project pictures and details.' }))); return; }
    const grid = h('div', { class: 'three-col' });
    data.projects.forEach(p => {
      grid.appendChild(h('div', { class: 'card job-admin-card' },
        p.image_key ? h('img', { src: '/api/projects/' + p.id + '/image?t=' + Date.now(), alt: '', style: { width: '100%', height: '150px', objectFit: 'cover', borderRadius: '10px', marginBottom: '12px' } }) : null,
        h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' } }, pill(p.status === 'active' ? 'Active' : 'Archived', p.status === 'active' ? 'success' : 'danger')),
        h('h3', { text: p.title }),
        h('p', { class: 'muted small', text: p.location || '' }),
        h('p', { text: p.description || '' }),
        h('div', { class: 'ja-foot' },
          h('button', { class: 'btn btn-ghost btn-sm', type: 'button', html: icon('edit') + '<span>Edit</span>', on: { click: () => openProjectModal(p) } }),
          h('button', { class: 'btn btn-danger btn-sm', type: 'button', html: icon('trash') + '<span>Delete</span>', on: { click: () => deleteProject(p) } })
        )
      ));
    });
    root.appendChild(grid);
  }
  function openProjectModal(project) {
    const title = h('input', { type: 'text', value: project ? project.title : '', placeholder: 'Project title', maxLength: 200 });
    const location = h('input', { type: 'text', value: project ? project.location || '' : '', placeholder: 'Location / client (optional)', maxLength: 160 });
    const desc = h('textarea', { value: project ? project.description || '' : '', placeholder: 'Project details shown on the website', maxLength: 5000 });
    const status = h('select', null); [['active', 'Active (show on website)'], ['archived', 'Archived (hide)']].forEach(([v, l]) => status.appendChild(h('option', { value: v, text: l, selected: project ? project.status === v : v === 'active' })));
    const order = h('input', { type: 'number', value: project ? project.sort_order : 0, min: 0, max: 999 });
    const image = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp' });
    const remove = h('input', { type: 'checkbox' });
    const saveBtn = h('button', { class: 'btn btn-primary', type: 'button', text: project ? 'Save changes' : 'Add project' });
    const body = h('div', null,
      h('div', { class: 'field' }, h('label', { text: 'Project title *' }), title),
      h('div', { class: 'field-row' }, h('div', { class: 'field' }, h('label', { text: 'Location / client' }), location), h('div', { class: 'field' }, h('label', { text: 'Status' }), status)),
      h('div', { class: 'field' }, h('label', { text: 'Project details' }), desc),
      h('div', { class: 'field' }, h('label', { text: 'Project picture (JPG, PNG or WebP, max 2 MB)' }), image, project && project.image_key ? h('label', { style: { display: 'flex', gap: '8px', alignItems: 'center', marginTop: '8px' } }, remove, 'Remove current picture') : null),
      h('div', { class: 'field', style: { maxWidth: '160px' } }, h('label', { text: 'Sort order' }), order),
      h('div', { class: 'p-modal-foot' }, h('button', { class: 'btn btn-ghost', type: 'button', text: 'Cancel', on: { click: () => closeModal() } }), saveBtn)
    );
    saveBtn.addEventListener('click', async () => {
      if (String(title.value).trim().length < 2) { toast('Project title is required.', 'error'); title.focus(); return; }
      const fd = new FormData(); fd.append('title', title.value); fd.append('location', location.value); fd.append('description', desc.value); fd.append('status', status.value); fd.append('sort_order', order.value); if (remove.checked) fd.append('remove_image', '1'); if (image.files && image.files[0]) fd.append('image', image.files[0]);
      saveBtn.disabled = true; saveBtn.textContent = 'Saving…';
      try {
        if (project) await api('/api/admin/projects/' + project.id, { method: 'PUT', body: fd }); else await api('/api/admin/projects', { method: 'POST', body: fd });
        toast(project ? 'Project updated.' : 'Project added.', 'success'); closeModal(); if (state.section === 'projects') renderProjects();
      } catch (err) { toast(err.message, 'error'); saveBtn.disabled = false; saveBtn.textContent = project ? 'Save changes' : 'Add project'; }
    });
    openModal(project ? 'Edit project' : 'Add project', body, { wide: true, subtitle: 'Active projects appear in the Projects section of the website.' });
  }
  async function deleteProject(project) {
    if (!(await confirmAction('Delete project?', 'Delete "' + project.title + '"? It will be removed from the website immediately.', 'Delete project'))) return;
    try { await api('/api/admin/projects/' + project.id, { method: 'DELETE' }); toast('Project deleted.', 'success'); if (state.section === 'projects') renderProjects(); }
    catch (err) { toast(err.message, 'error'); }
  }

  /* ---------- staff ---------- */
  async function renderStaff() {
    const data = await api('/api/admin/staff');
    const root = clear($('#viewRoot'));
    root.appendChild(h('div', { class: 'toolbar' },
      h('button', { class: 'btn btn-primary', type: 'button', html: icon('plus') + '<span>Add staff</span>', on: { click: () => openStaffModal(null) } }),
      h('span', { class: 'spacer' }),
      h('span', { class: 'muted small', text: 'Staff sign in at /portal with their Staff ID and password.' })
    ));
    if (!data.staff.length) { root.appendChild(h('div', { class: 'card' }, h('p', { class: 'muted', text: 'No staff accounts yet.' }))); return; }
    const grid = h('div', { class: 'three-col' });
    data.staff.forEach(st => {
      grid.appendChild(h('div', { class: 'card job-admin-card' },
        h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' } }, pill(st.active ? 'Active' : 'Disabled', st.active ? 'success' : 'danger')),
        h('h3', { text: st.name }),
        h('p', { class: 'muted small', text: (st.title || 'Staff') + (st.department ? ' · ' + st.department : '') }),
        h('div', { class: 'detail-box mono small', text: 'Staff ID: ' + st.username }),
        h('p', { class: 'small', text: 'Email: ' + (st.email || '—') }),
        h('p', { class: 'small', text: 'Phone: ' + (st.phone || '—') }),
        h('div', { class: 'ja-foot' },
          h('button', { class: 'btn btn-ghost btn-sm', type: 'button', html: icon('edit') + '<span>Edit / reset password</span>', on: { click: () => openStaffModal(st) } }),
          h('button', { class: 'btn btn-danger btn-sm', type: 'button', html: icon('trash') + '<span>Delete</span>', on: { click: () => deleteStaff(st) } })
        )
      ));
    });
    root.appendChild(grid);
  }
  function openStaffModal(staff) {
    const name = h('input', { type: 'text', value: staff ? staff.name : '', placeholder: 'Staff full name', maxLength: 160 });
    const title = h('input', { type: 'text', value: staff ? staff.title || '' : '', placeholder: 'Role / designation', maxLength: 160 });
    const department = h('input', { type: 'text', value: staff ? staff.department || '' : '', placeholder: 'Department', maxLength: 160 });
    const email = h('input', { type: 'email', value: staff ? staff.email || '' : '', placeholder: 'Email', maxLength: 190 });
    const phone = h('input', { type: 'tel', value: staff ? staff.phone || '' : '', placeholder: 'Phone', maxLength: 30 });
    const password = h('input', { type: 'text', value: '', placeholder: staff ? 'Leave blank to keep current password' : 'Set initial password (min 8 chars, letter + number)', maxLength: 128 });
    const active = h('select', null); [['1', 'Active'], ['0', 'Disabled']].forEach(([v, l]) => active.appendChild(h('option', { value: v, text: l, selected: staff ? String(staff.active) === v : v === '1' })));
    const saveBtn = h('button', { class: 'btn btn-primary', type: 'button', text: staff ? 'Save changes' : 'Create staff account' });
    const body = h('div', null,
      h('div', { class: 'field-row' }, h('div', { class: 'field' }, h('label', { text: 'Staff name *' }), name), h('div', { class: 'field' }, h('label', { text: 'Role / designation' }), title)),
      h('div', { class: 'field-row' }, h('div', { class: 'field' }, h('label', { text: 'Department' }), department), h('div', { class: 'field' }, h('label', { text: 'Status' }), active)),
      h('div', { class: 'field-row' }, h('div', { class: 'field' }, h('label', { text: 'Email' }), email), h('div', { class: 'field' }, h('label', { text: 'Phone' }), phone)),
      h('div', { class: 'field' }, h('label', { text: staff ? 'New password (optional reset)' : 'Initial password *' }), password, h('span', { class: 'hint', text: 'Staff ID is generated automatically, for example LXS-STF-0001. The staff member signs in with that ID and this password.' })),
      h('div', { class: 'p-modal-foot' }, h('button', { class: 'btn btn-ghost', type: 'button', text: 'Cancel', on: { click: () => closeModal() } }), saveBtn)
    );
    saveBtn.addEventListener('click', async () => {
      const payload = { name: name.value, title: title.value, department: department.value, email: email.value, phone: phone.value, active: Number(active.value) };
      if (String(payload.name).trim().length < 2) { toast('Staff name is required.', 'error'); name.focus(); return; }
      if (!staff && !password.value) { toast('Initial password is required.', 'error'); password.focus(); return; }
      if (password.value) payload.password = password.value;
      saveBtn.disabled = true; saveBtn.textContent = 'Saving…';
      try {
        let data;
        if (staff) data = await api('/api/admin/staff/' + staff.id, { method: 'PUT', body: payload });
        else data = await api('/api/admin/staff', { method: 'POST', body: payload });
        toast(staff ? 'Staff account updated.' : 'Staff account created. Staff ID: ' + (data.staff ? data.staff.username : ''), 'success'); closeModal(); if (state.section === 'staff') renderStaff();
      } catch (err) { toast(err.message, 'error'); saveBtn.disabled = false; saveBtn.textContent = staff ? 'Save changes' : 'Create staff account'; }
    });
    openModal(staff ? 'Edit staff account' : 'Add staff account', body, { wide: true, subtitle: staff ? 'Staff ID: ' + staff.username : 'A Staff ID will be generated automatically.' });
  }
  async function deleteStaff(staff) {
    if (!(await confirmAction('Delete staff account?', 'Delete ' + staff.name + ' (' + staff.username + ')? They will no longer be able to sign in.', 'Delete staff'))) return;
    try { await api('/api/admin/staff/' + staff.id, { method: 'DELETE' }); toast('Staff account deleted.', 'success'); if (state.section === 'staff') renderStaff(); }
    catch (err) { toast(err.message, 'error'); }
  }
  function openCertificateImport() {
    const file = h('input', { type: 'file', accept: '.csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const result = h('div', { class: 'notice info', style: { marginTop: '12px', display: 'none' } });
    const btn = h('button', { class: 'btn btn-primary', type: 'button', text: 'Import certificates' });
    const body = h('div', null,
      h('p', { class: 'muted', style: { lineHeight: '1.7' }, text: 'Upload a CSV or Excel file with columns: certificate_number, candidate_name, mobile, email, program, start_date, end_date, issued_on, status, notes. Existing certificate numbers are updated; new ones are added.' }),
      h('div', { class: 'field' }, h('label', { text: 'CSV or Excel file *' }), file),
      h('p', { class: 'small' }, h('a', { href: '/api/admin/internship-certificates/template', target: '_blank', rel: 'noopener', style: { color: '#0b6bd6', fontWeight: '700' }, text: 'Download CSV template' })),
      result,
      h('div', { class: 'p-modal-foot' }, h('button', { class: 'btn btn-ghost', type: 'button', text: 'Cancel', on: { click: () => closeModal() } }), btn)
    );
    btn.addEventListener('click', async () => {
      if (!file.files || !file.files[0]) { toast('Please choose a CSV or Excel file.', 'error'); return; }
      const fd = new FormData(); fd.append('file', file.files[0]);
      btn.disabled = true; btn.textContent = 'Importing…';
      try {
        const data = await api('/api/admin/internship-certificates/import', { method: 'POST', body: fd });
        result.style.display = ''; result.innerHTML = '';
        result.appendChild(h('span', { html: icon('check') }));
        result.appendChild(h('span', { text: 'Imported: ' + data.inserted + ' added, ' + data.updated + ' updated, ' + data.skipped + ' skipped.' + ((data.errors && data.errors.length) ? ' ' + data.errors.join(' ') : '') }));
        toast('Certificate import completed.', 'success');
        if (state.section === 'internship-certificates') renderInternshipCertificates();
      } catch (err) { toast(err.message, 'error'); btn.disabled = false; btn.textContent = 'Import certificates'; }
    });
    openModal('Import internship certificates', body, { wide: true, subtitle: 'Bulk add or update candidates from Excel or CSV.' });
  }

  /* ---------- internship certificates ---------- */
  async function renderInternshipCertificates() {
    const data = await api('/api/admin/internship-certificates');
    const root = clear($('#viewRoot'));
    root.appendChild(h('div', { class: 'toolbar' },
      h('button', { class: 'btn btn-primary', type: 'button', html: icon('plus') + '<span>Add internship certificate</span>', on: { click: () => openInternshipModal(null) } }),
      h('button', { class: 'btn btn-ghost', type: 'button', html: icon('upload') + '<span>Import Excel / CSV</span>', on: { click: () => openCertificateImport() } }),
      h('span', { class: 'spacer' }),
      h('a', { class: 'btn btn-ghost btn-sm', href: '/verify', target: '_blank', rel: 'noopener', html: icon('eye') + '<span>Open verification page</span>' })
    ));
    if (!data.certificates.length) { root.appendChild(h('div', { class: 'card' }, h('p', { class: 'muted', text: 'No internship certificate records yet.' }))); return; }
    const grid = h('div', { class: 'three-col' });
    data.certificates.forEach(c => {
      const approval = c.approval_status || 'pending';
      const eligibilityLabel = c.eligible ? 'Released' : 'Locked';
      const eligibilityText = c.eligible
        ? (c.eligibility_reason === 'md_approved' ? 'Released by MD approval' : 'Released 24 hours after completion')
        : (c.available_at ? 'Locked — auto-unlocks ' + fmtDate(c.available_at) : 'Locked — pending MD approval');
      const approvalButtons = [];
      if (approval !== 'approved') approvalButtons.push(h('button', { class: 'btn btn-success btn-sm', type: 'button', text: 'Approve', on: { click: () => updateInternshipApproval(c, 'approve') } }));
      if (approval !== 'rejected') approvalButtons.push(h('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: 'Reject', on: { click: () => updateInternshipApproval(c, 'reject') } }));
      if (approval !== 'pending') approvalButtons.push(h('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: 'Revoke approval', on: { click: () => updateInternshipApproval(c, 'revoke') } }));
      grid.appendChild(h('div', { class: 'card job-admin-card' },
        h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' } },
          pill(c.status, String(c.status || '').toLowerCase() === 'active' ? 'success' : 'danger'),
          pill('Approval: ' + approval, approval),
          pill(eligibilityLabel, c.eligible ? 'approved' : 'pending')
        ),
        h('h3', { text: c.candidate_name }),
        h('p', { class: 'muted small', text: c.program || '' }),
        h('div', { class: 'detail-box mono small', text: 'Ref: ' + (c.reference_number || '—') }),
        h('div', { class: 'detail-box mono small', text: c.certificate_number }),
        h('p', { class: 'small', text: 'Mobile: ' + (c.mobile || '—') }),
        h('p', { class: 'small', text: 'Email: ' + (c.email || '—') }),
        h('p', { class: 'small muted', text: (c.start_date || '—') + ' to ' + (c.end_date || '—') + ' · Issued ' + (c.issued_on || '—') }),
        h('p', { class: 'small', text: 'Eligibility: ' + eligibilityText }),
        h('p', { class: 'small muted', text: c.available_at ? 'Auto-available after: ' + fmtDate(c.available_at) : 'No completion date recorded' }),
        h('p', { class: 'small muted', text: 'Approved: ' + (c.approved_at ? (c.approved_by_name ? c.approved_by_name + ' · ' : '') + fmtDate(c.approved_at) : '—') }),
        h('p', { class: 'small muted', text: 'Certificate email: ' + (c.certificate_emailed_at ? 'Emailed ' + fmtDate(c.certificate_emailed_at) : 'Not emailed yet') }),
        h('p', { class: 'small muted', text: 'Certificate PDF: ' + (c.certificate_file_key ? 'Uploaded (' + (c.certificate_file_name || 'PDF') + ')' : 'Auto-generated fallback') + ' · Offer letter PDF: ' + (c.offer_letter_file_key ? 'Uploaded (' + (c.offer_letter_file_name || 'PDF') + ')' : 'Auto-generated fallback') }),
        h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '8px' } },
          h('a', { class: 'btn btn-ghost btn-sm', href: '/api/admin/internship-certificates/' + c.id + '/certificate', target: '_blank', rel: 'noopener', html: icon('download') + '<span>Certificate PDF</span>' }),
          h('a', { class: 'btn btn-ghost btn-sm', href: '/api/admin/internship-certificates/' + c.id + '/offer-letter', target: '_blank', rel: 'noopener', html: icon('download') + '<span>Offer letter PDF</span>' })
        ),
        approvalButtons.length ? h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '8px' } }, ...approvalButtons) : null,
        h('div', { class: 'ja-foot' },
          h('button', { class: 'btn btn-ghost btn-sm', type: 'button', html: icon('edit') + '<span>Edit</span>', on: { click: () => openInternshipModal(c) } }),
          h('button', { class: 'btn btn-danger btn-sm', type: 'button', html: icon('trash') + '<span>Delete</span>', on: { click: () => deleteInternship(c) } })
        )
      ));
    });
    root.appendChild(grid);
  }
  function openInternshipModal(cert) {
    const reference = h('input', { type: 'text', value: cert ? cert.reference_number || '' : '', placeholder: 'Leave blank to auto-generate (LSISR2026001)', maxLength: 80, style: { textTransform: 'uppercase' } });
    const number = h('input', { type: 'text', value: cert ? cert.certificate_number : '', placeholder: 'Leave blank to auto-generate (LXS-INT-YYYY-0001)', maxLength: 80, style: { textTransform: 'uppercase' } });
    const name = h('input', { type: 'text', value: cert ? cert.candidate_name : '', placeholder: 'Candidate full name', maxLength: 160 });
    const mobile = h('input', { type: 'tel', value: cert ? cert.mobile || '' : '', placeholder: '10-digit registered mobile number', maxLength: 20 });
    const email = h('input', { type: 'email', value: cert ? cert.email || '' : '', placeholder: 'Registered email address for OTP', maxLength: 190 });
    const program = h('input', { type: 'text', value: cert ? cert.program : '', placeholder: 'e.g. Full Stack Web Development Internship', maxLength: 220 });
    const start = h('input', { type: 'date', value: cert ? cert.start_date || '' : '' });
    const end = h('input', { type: 'date', value: cert ? cert.end_date || '' : '' });
    const issued = h('input', { type: 'date', value: cert ? cert.issued_on || '' : '' });
    const status = h('select', null); ['Active', 'Revoked'].forEach(v => status.appendChild(h('option', { value: v, text: v, selected: cert ? cert.status === v : v === 'Active' })));
    const notes = h('textarea', { value: cert ? cert.notes || '' : '', placeholder: 'Internal notes (optional)', maxLength: 2000 });

    const certFileInput = h('input', { type: 'file', id: 'internshipCertFile', accept: 'application/pdf,.pdf' });
    const certFileName = h('strong', { text: cert && cert.certificate_file_key ? 'Current: ' + (cert.certificate_file_name || 'certificate.pdf') + ' — choose a replacement (optional)' : 'Choose certificate PDF (optional)' });
    certFileInput.addEventListener('change', () => { const f = certFileInput.files && certFileInput.files[0]; if (f) certFileName.textContent = f.name + ' (' + formatBytes(f.size) + ')'; });
    const removeCert = cert && cert.certificate_file_key ? h('input', { type: 'checkbox' }) : null;

    const offerFileInput = h('input', { type: 'file', id: 'internshipOfferFile', accept: 'application/pdf,.pdf' });
    const offerFileName = h('strong', { text: cert && cert.offer_letter_file_key ? 'Current: ' + (cert.offer_letter_file_name || 'offer-letter.pdf') + ' — choose a replacement (optional)' : 'Choose offer letter PDF (optional)' });
    offerFileInput.addEventListener('change', () => { const f = offerFileInput.files && offerFileInput.files[0]; if (f) offerFileName.textContent = f.name + ' (' + formatBytes(f.size) + ')'; });
    const removeOffer = cert && cert.offer_letter_file_key ? h('input', { type: 'checkbox' }) : null;

    const saveBtn = h('button', { class: 'btn btn-primary', type: 'button', text: cert ? 'Save changes' : 'Add certificate' });
    const body = h('div', null,
      h('div', { class: 'field-row' }, h('div', { class: 'field' }, h('label', { text: 'Reference number' }), reference, h('span', { class: 'hint', text: 'Leave blank to auto-generate sequentially from LSISR2026001.' })), h('div', { class: 'field' }, h('label', { text: 'Certificate number' }), number, h('span', { class: 'hint', text: 'Leave blank to auto-generate. The candidate can use this number, the reference number, or registered email on the verification page.' }))),
      h('div', { class: 'field-row' }, h('div', { class: 'field' }, h('label', { text: 'Candidate name *' }), name), h('div', { class: 'field' }, h('label', { text: 'Registered mobile *' }), mobile)),
      h('div', { class: 'field' }, h('label', { text: 'Registered email *' }), email, h('span', { class: 'hint', text: 'OTP and verified certificate/offer letter are sent to this email address.' })),
      h('div', { class: 'field' }, h('label', { text: 'Internship / programme *' }), program),
      h('div', { class: 'field-row-3' }, h('div', { class: 'field' }, h('label', { text: 'Start date' }), start), h('div', { class: 'field' }, h('label', { text: 'End date' }), end), h('div', { class: 'field' }, h('label', { text: 'Issued on' }), issued)),
      h('div', { class: 'field-row' }, h('div', { class: 'field' }, h('label', { text: 'Status' }), status), h('div', { class: 'field' }, h('label', { text: 'Notes' }), notes)),
      h('div', { class: 'field' }, h('label', { text: 'Certificate PDF (upload)' }),
        h('label', { class: 'file-drop', for: 'internshipCertFile' }, h('span', { html: icon('upload') }), h('span', { class: 'fd-text' }, certFileName, h('span', { text: 'PDF only · max 15 MB · if not uploaded, a safe auto-generated certificate PDF is used' })), certFileInput)),
      removeCert ? h('label', { style: { display: 'flex', alignItems: 'center', gap: '7px', fontSize: '12px', color: 'var(--muted)', marginBottom: '10px' } }, removeCert, 'Remove uploaded certificate PDF (use auto-generated fallback)') : null,
      h('div', { class: 'field' }, h('label', { text: 'Offer letter PDF (upload)' }),
        h('label', { class: 'file-drop', for: 'internshipOfferFile' }, h('span', { html: icon('upload') }), h('span', { class: 'fd-text' }, offerFileName, h('span', { text: 'PDF only · max 15 MB · if not uploaded, a safe auto-generated offer letter PDF is used' })), offerFileInput)),
      removeOffer ? h('label', { style: { display: 'flex', alignItems: 'center', gap: '7px', fontSize: '12px', color: 'var(--muted)', marginBottom: '10px' } }, removeOffer, 'Remove uploaded offer letter PDF (use auto-generated fallback)') : null,
      h('div', { class: 'p-modal-foot' }, h('button', { class: 'btn btn-ghost', type: 'button', text: 'Cancel', on: { click: () => closeModal() } }), saveBtn)
    );
    saveBtn.addEventListener('click', async () => {
      const payload = { reference_number: reference.value, certificate_number: number.value, candidate_name: name.value, mobile: mobile.value, email: email.value, program: program.value, start_date: start.value, end_date: end.value, issued_on: issued.value, status: status.value, notes: notes.value };
      if (String(payload.candidate_name).trim().length < 2) { toast('Candidate name is required.', 'error'); name.focus(); return; }
      if (!/^[0-9+\-\s()]{10,18}$/.test(String(payload.mobile).trim())) { toast('Enter a valid mobile number.', 'error'); mobile.focus(); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(payload.email).trim())) { toast('Enter a valid registered email address.', 'error'); email.focus(); return; }
      if (String(payload.program).trim().length < 3) { toast('Internship / programme is required.', 'error'); program.focus(); return; }
      const certFile = certFileInput.files && certFileInput.files[0];
      const offerFile = offerFileInput.files && offerFileInput.files[0];
      const isPdf = f => f && /\.pdf$/i.test(f.name) && (f.type === '' || f.type === 'application/pdf');
      if (certFile && !isPdf(certFile)) { toast('Certificate file must be a PDF.', 'error'); return; }
      if (offerFile && !isPdf(offerFile)) { toast('Offer letter file must be a PDF.', 'error'); return; }
      if (certFile && certFile.size > 15 * 1024 * 1024) { toast('Certificate PDF must be 15 MB or smaller.', 'error'); return; }
      if (offerFile && offerFile.size > 15 * 1024 * 1024) { toast('Offer letter PDF must be 15 MB or smaller.', 'error'); return; }
      const fd = new FormData();
      Object.keys(payload).forEach(k => fd.append(k, payload[k]));
      if (certFile) fd.append('certificate_file', certFile);
      if (offerFile) fd.append('offer_letter_file', offerFile);
      if (removeCert && removeCert.checked) fd.append('remove_certificate_file', '1');
      if (removeOffer && removeOffer.checked) fd.append('remove_offer_letter_file', '1');
      saveBtn.disabled = true; saveBtn.textContent = 'Saving…';
      try {
        if (cert) await api('/api/admin/internship-certificates/' + cert.id, { method: 'PUT', body: fd }); else await api('/api/admin/internship-certificates', { method: 'POST', body: fd });
        toast(cert ? 'Internship certificate updated.' : 'Internship certificate added.', 'success'); closeModal(); if (state.section === 'internship-certificates') renderInternshipCertificates();
      } catch (err) { toast(err.message, 'error'); saveBtn.disabled = false; saveBtn.textContent = cert ? 'Save changes' : 'Add certificate'; }
    });
    openModal(cert ? 'Edit internship certificate' : 'Add internship certificate', body, { wide: true, subtitle: 'The candidate can verify with certificate number, reference number, or registered email and an email OTP.' });
  }
  async function updateInternshipApproval(cert, decision) {
    const labels = { approve: 'Approve certificate release', reject: 'Reject certificate release', revoke: 'Revoke MD approval' };
    if (!(await confirmAction(labels[decision] || 'Update approval', (decision === 'approve' ? 'Approve release of ' : decision === 'reject' ? 'Reject release of ' : 'Revoke approval for ') + '"' + cert.certificate_number + '" for ' + cert.candidate_name + '?', labels[decision] || 'Confirm'))) return;
    try {
      await api('/api/admin/internship-certificates/' + cert.id + '/approval', { method: 'POST', body: { decision } });
      toast(decision === 'approve' ? 'Certificate approved and released.' : decision === 'reject' ? 'Certificate release rejected.' : 'MD approval revoked.', 'success');
      if (state.section === 'internship-certificates') renderInternshipCertificates();
    } catch (err) { toast(err.message, 'error'); }
  }
  async function deleteInternship(cert) {
    if (!(await confirmAction('Delete internship certificate?', 'Delete "' + cert.certificate_number + '" (' + (cert.reference_number || '') + ') for ' + cert.candidate_name + '? The candidate will no longer be able to verify it.', 'Delete certificate'))) return;
    try { await api('/api/admin/internship-certificates/' + cert.id, { method: 'DELETE' }); toast('Internship certificate deleted.', 'success'); if (state.section === 'internship-certificates') renderInternshipCertificates(); }
    catch (err) { toast(err.message, 'error'); }
  }

  /* ---------- document templates ---------- */
  async function renderTemplates() {
    const data = await api('/api/admin/templates');
    const root = clear($('#viewRoot'));
    root.appendChild(h('div', { class: 'toolbar' },
      h('span', { class: 'muted small', text: 'Upload HTML, HTM or TXT layouts with placeholders. Generated certificate and offer letter PDFs use the uploaded template, or the built-in default when none is uploaded.' }),
      h('span', { class: 'spacer' }),
      h('button', { class: 'btn btn-ghost btn-sm', type: 'button', html: icon('refresh') + '<span>Refresh</span>', on: { click: () => renderTemplates() } })
    ));
    const grid = h('div', { class: 'two-col' });
    (data.templates || []).forEach(t => {
      const fileInput = h('input', { type: 'file', id: 'tplFile-' + t.key, accept: '.html,.htm,.txt,text/html,text/plain', style: { display: 'none' } });
      const fileLabel = h('span', { class: 'muted small', text: 'No file chosen' });
      fileInput.addEventListener('change', () => { const f = fileInput.files && fileInput.files[0]; fileLabel.textContent = f ? f.name + ' (' + formatBytes(f.size) + ')' : 'No file chosen'; });
      const uploadBtn = h('button', { class: 'btn btn-primary btn-sm', type: 'button', html: icon('upload') + '<span>' + (t.uploaded ? 'Replace template' : 'Upload template') + '</span>' });
      const previewBtn = h('button', { class: 'btn btn-ghost btn-sm', type: 'button', html: icon('eye') + '<span>Preview sample PDF</span>', on: { click: () => window.open('/api/admin/templates/' + t.key + '/preview', '_blank', 'noopener') } });
      const resetBtn = t.uploaded ? h('button', { class: 'btn btn-danger btn-sm', type: 'button', html: icon('refresh') + '<span>Reset to default</span>' }) : null;
      uploadBtn.addEventListener('click', async () => {
        const f = fileInput.files && fileInput.files[0];
        if (!f) { toast('Choose an HTML, HTM or TXT template file first.', 'error'); return; }
        if (!/\.(html?|txt)$/i.test(f.name)) { toast('Template must be an HTML, HTM or TXT file.', 'error'); return; }
        if (f.size > 512 * 1024) { toast('Template file must be 512 KB or smaller.', 'error'); return; }
        const fd = new FormData(); fd.append('file', f);
        uploadBtn.disabled = true; uploadBtn.textContent = 'Uploading…';
        try {
          const res = await api('/api/admin/templates/' + t.key, { method: 'POST', body: fd });
          toast(res.message || 'Template uploaded.', 'success'); renderTemplates();
        } catch (err) { toast(err.message, 'error'); uploadBtn.disabled = false; uploadBtn.innerHTML = icon('upload') + '<span>' + (t.uploaded ? 'Replace template' : 'Upload template') + '</span>'; }
      });
      if (resetBtn) resetBtn.addEventListener('click', async () => {
        if (!(await confirmAction('Reset template to default?', 'The uploaded ' + t.label.toLowerCase() + ' will be removed and the built-in default template will be used for future PDFs.', 'Reset to default'))) return;
        try { const res = await api('/api/admin/templates/' + t.key + '/reset', { method: 'POST' }); toast(res.message || 'Template reset.', 'success'); renderTemplates(); }
        catch (err) { toast(err.message, 'error'); }
      });
      grid.appendChild(h('div', { class: 'card' },
        h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' } }, pill(t.source === 'uploaded' ? 'Uploaded template' : 'Default template', t.source === 'uploaded' ? 'blue' : 'neutral'), t.warning ? pill('Invalid — fallback active', 'failed') : null),
        h('h3', { text: t.label }),
        h('p', { class: 'muted small', text: t.description }),
        t.warning ? h('div', { class: 'notice warn', style: { marginTop: '10px' } }, h('span', { html: icon('warning') }), h('span', { text: t.warning })) : null,
        h('div', { class: 'detail-box small' },
          'File: ' + (t.file_name || '—'),
          h('br'), 'Size: ' + (t.file_size ? formatBytes(t.file_size) : 'Built-in'),
          h('br'), 'Updated: ' + (t.updated_at ? fmtDate(t.updated_at) + (t.uploaded_by_name ? ' by ' + t.uploaded_by_name : '') : 'Built-in default')
        ),
        h('div', { class: 'form-section-title', text: 'Supported placeholders' }),
        h('div', { style: { display: 'flex', gap: '5px', flexWrap: 'wrap', marginBottom: '12px' } }, (t.placeholders || []).map(p => h('span', { class: 'pill neutral mono', text: '{{' + p + '}}' }))),
        h('div', { class: 'form-section-title', text: 'Upload / replace template' }),
        h('label', { class: 'file-drop', for: 'tplFile-' + t.key, style: { cursor: 'pointer' } }, h('span', { html: icon('upload') }), h('span', { class: 'fd-text' }, h('strong', { text: t.uploaded ? 'Choose a replacement HTML / HTM / TXT file' : 'Choose an HTML / HTM / TXT template file' }), fileLabel, h('span', { text: 'Max 512 KB · must include at least one recognised placeholder' })), fileInput),
        h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '10px' } }, uploadBtn, previewBtn, resetBtn),
        h('details', { style: { marginTop: '12px' } },
          h('summary', { class: 'small muted', style: { cursor: 'pointer' }, text: 'View current template content' }),
          h('div', { class: 'detail-box mono small', style: { whiteSpace: 'pre-wrap', marginTop: '8px', maxHeight: '260px', overflow: 'auto' }, text: t.stored_content || t.default_content || '' })
        )
      ));
    });
    root.appendChild(grid);
  }

  /* ---------- certificates ---------- */
  async function renderCertificates() {
    const data = await api('/api/admin/certificates');
    const root = clear($('#viewRoot'));
    root.appendChild(h('div', { class: 'toolbar' },
      h('button', { class: 'btn btn-primary', type: 'button', html: icon('plus') + '<span>Add certificate</span>', on: { click: () => openCertificateModal(null) } }),
      h('span', { class: 'spacer' }),
      h('a', { class: 'btn btn-ghost btn-sm', href: '/verify', target: '_blank', rel: 'noopener', html: icon('eye') + '<span>Open public registry</span>' })
    ));
    if (!data.certificates.length) { root.appendChild(h('div', { class: 'card' }, h('p', { class: 'muted', text: 'No certificate records yet.' }))); return; }
    const grid = h('div', { class: 'three-col' });
    data.certificates.forEach(c => {
      grid.appendChild(h('div', { class: 'card job-admin-card' },
        h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' } }, pill(c.status, c.status.toLowerCase()), h('span', { class: 'pill neutral', text: 'Order ' + c.sort_order })),
        h('h3', { text: c.title }),
        h('p', { class: 'muted small', text: c.authority || c.standard || '' }),
        h('div', { class: 'detail-box mono small', text: c.verification_code }),
        h('p', { text: c.description || '' }),
        h('div', { class: 'ja-foot' },
          h('button', { class: 'btn btn-ghost btn-sm', type: 'button', html: icon('edit') + '<span>Edit</span>', on: { click: () => openCertificateModal(c) } }),
          h('button', { class: 'btn btn-danger btn-sm', type: 'button', html: icon('trash') + '<span>Delete</span>', on: { click: () => deleteCertificate(c) } })
        )
      ));
    });
    root.appendChild(grid);
  }
  function openCertificateModal(cert) {
    const code = h('input', { type: 'text', value: cert ? cert.verification_code : '', placeholder: 'e.g. LXS-ISO-9001-2015', maxLength: 60, style: { textTransform: 'uppercase' } });
    const title = h('input', { type: 'text', value: cert ? cert.title : '', placeholder: 'Certificate or registration title', maxLength: 200 });
    const authority = h('input', { type: 'text', value: cert ? cert.authority || '' : '', placeholder: 'Issuing authority', maxLength: 220 });
    const standard = h('input', { type: 'text', value: cert ? cert.standard || '' : '', placeholder: 'e.g. ISO 9001:2015 (Non-IAF)', maxLength: 160 });
    const certNo = h('input', { type: 'text', value: cert ? cert.certificate_no || '' : '', placeholder: 'Certificate / registration number (optional)', maxLength: 160 });
    const holder = h('input', { type: 'text', value: cert ? cert.holder || 'Luxonixstacks LLP' : 'Luxonixstacks LLP', maxLength: 200 });
    const status = h('select', null); ['Active', 'Suspended', 'Expired', 'Revoked'].forEach(s => status.appendChild(h('option', { value: s, text: s, selected: cert ? cert.status === s : s === 'Active' })));
    const issued = h('input', { type: 'date', value: cert ? cert.issued_on || '' : '' });
    const valid = h('input', { type: 'date', value: cert ? cert.valid_until || '' : '' });
    const order = h('input', { type: 'number', value: cert ? cert.sort_order : 0, min: 0, max: 999 });
    const desc = h('textarea', { value: cert ? cert.description || '' : '', placeholder: 'Short description shown on the verification result…', maxLength: 3000 });
    const saveBtn = h('button', { class: 'btn btn-primary', type: 'button', text: cert ? 'Save changes' : 'Add certificate' });
    const body = h('div', null,
      h('div', { class: 'field' }, h('label', { text: 'Verification code *' }), code, h('span', { class: 'hint', text: 'People enter this code on the public verification page. Letters, numbers and hyphens only.' })),
      h('div', { class: 'field' }, h('label', { text: 'Title *' }), title),
      h('div', { class: 'field-row' }, h('div', { class: 'field' }, h('label', { text: 'Issuing authority' }), authority), h('div', { class: 'field' }, h('label', { text: 'Standard / registration' }), standard)),
      h('div', { class: 'field-row' }, h('div', { class: 'field' }, h('label', { text: 'Certificate number' }), certNo), h('div', { class: 'field' }, h('label', { text: 'Holder' }), holder)),
      h('div', { class: 'field-row-3' }, h('div', { class: 'field' }, h('label', { text: 'Status' }), status), h('div', { class: 'field' }, h('label', { text: 'Issued on' }), issued), h('div', { class: 'field' }, h('label', { text: 'Valid until' }), valid)),
      h('div', { class: 'field', style: { maxWidth: '160px' } }, h('label', { text: 'Sort order' }), order),
      h('div', { class: 'field' }, h('label', { text: 'Description' }), desc),
      h('div', { class: 'p-modal-foot' }, h('button', { class: 'btn btn-ghost', type: 'button', text: 'Cancel', on: { click: () => closeModal() } }), saveBtn)
    );
    saveBtn.addEventListener('click', async () => {
      const payload = { verification_code: code.value, title: title.value, authority: authority.value, standard: standard.value, certificate_no: certNo.value, holder: holder.value, status: status.value, issued_on: issued.value, valid_until: valid.value, description: desc.value, sort_order: Number(order.value) || 0 };
      if (String(payload.verification_code).trim().length < 3) { toast('Verification code is required.', 'error'); code.focus(); return; }
      if (String(payload.title).trim().length < 3) { toast('Certificate title is required.', 'error'); title.focus(); return; }
      saveBtn.disabled = true; saveBtn.textContent = 'Saving…';
      try {
        if (cert) await api('/api/admin/certificates/' + cert.id, { method: 'PUT', body: payload }); else await api('/api/admin/certificates', { method: 'POST', body: payload });
        toast(cert ? 'Certificate updated.' : 'Certificate added.', 'success'); closeModal(); if (state.section === 'certificates') renderCertificates(); else if (state.section === 'overview') refreshCurrent(); else refreshBadges();
      } catch (err) { toast(err.message, 'error'); saveBtn.disabled = false; saveBtn.textContent = cert ? 'Save changes' : 'Add certificate'; }
    });
    openModal(cert ? 'Edit certificate' : 'Add certificate', body, { wide: true, subtitle: 'Changes take effect on the public verification page immediately.' });
  }
  async function deleteCertificate(cert) {
    if (!(await confirmAction('Delete certificate?', 'Delete "' + cert.title + '" (' + cert.verification_code + ')? Public verification for this code will stop working immediately.', 'Delete certificate'))) return;
    try { await api('/api/admin/certificates/' + cert.id, { method: 'DELETE' }); toast('Certificate deleted.', 'success'); if (state.section === 'certificates') renderCertificates(); else if (state.section === 'overview') refreshCurrent(); else refreshBadges(); }
    catch (err) { toast(err.message, 'error'); }
  }

  /* ---------- team ---------- */
  async function renderTeam() {
    const data = await api('/api/admin/team');
    const root = clear($('#viewRoot'));
    root.appendChild(h('div', { class: 'toolbar' },
      h('span', { class: 'muted small', text: 'These profiles appear in the Leadership section of the website. Photos and text can be changed at any time.' }),
      h('span', { class: 'spacer' }),
      h('button', { class: 'btn btn-ghost btn-sm', type: 'button', html: icon('lock') + '<span>Change my password</span>', on: { click: () => openPasswordModal() } })
    ));
    const stack = h('div', { class: 'stack' });
    data.team.forEach(m => {
      const photo = h('div', { class: 'team-admin-photo' });
      if (m.photo_url) { const img = h('img', { src: photoUrl(m.photo_url), alt: m.name }); img.addEventListener('error', () => { img.remove(); photo.textContent = initials(m.name); }); photo.appendChild(img); } else photo.textContent = initials(m.name);
      stack.appendChild(h('div', { class: 'card team-admin-card' }, photo,
        h('div', { class: 'team-admin-body' },
          h('h3', { text: m.name }), h('div', { class: 'ta-role', text: m.title || 'Managing Director' }),
          h('div', { class: 'ta-meta' }, h('span', { class: 'pill ' + (m.active ? 'active' : 'closed'), text: m.active ? 'Active' : 'Inactive' }), h('span', { class: 'pill neutral', text: 'Login: ' + m.username }), h('span', { class: 'pill neutral', text: 'Order ' + m.display_order })),
          h('p', { text: m.bio || 'No profile bio yet.' }),
          h('div', { class: 'ja-foot' },
            h('button', { class: 'btn btn-ghost btn-sm', type: 'button', html: icon('edit') + '<span>Edit profile &amp; photo</span>', on: { click: () => openTeamModal(m) } })
          )
        )
      ));
    });
    root.appendChild(stack);
  }
  function openTeamModal(member) {
    const preview = h('img', { class: 'photo-preview', alt: 'Photo preview', src: member.photo_url ? photoUrl(member.photo_url) : '' });
    if (!member.photo_url) { preview.style.display = 'none'; }
    const fileInput = h('input', { type: 'file', id: 'teamPhotoInput', accept: 'image/jpeg,image/png,image/webp' });
    const fileName = h('strong', { text: 'Choose a new photo (JPG, PNG or WebP)' });
    let removePhoto = false;
    fileInput.addEventListener('change', () => {
      const f = fileInput.files && fileInput.files[0];
      if (!f) return;
      if (f.size > 2 * 1024 * 1024) { toast('Photo must be 2 MB or smaller.', 'error'); fileInput.value = ''; return; }
      fileName.textContent = f.name + ' (' + formatBytes(f.size) + ')';
      preview.src = URL.createObjectURL(f); preview.style.display = ''; removePhoto = false;
    });
    const name = h('input', { type: 'text', value: member.name, maxLength: 160 });
    const title = h('input', { type: 'text', value: member.title || '', maxLength: 160 });
    const email = h('input', { type: 'email', value: member.email || '', placeholder: 'Optional contact email', maxLength: 190 });
    const order = h('input', { type: 'number', value: member.display_order, min: 0, max: 999 });
    const active = h('input', { type: 'checkbox', checked: !!member.active, disabled: member.id === state.user.id });
    const bio = h('textarea', { value: member.bio || '', maxLength: 1200, placeholder: 'Short profile shown on the website…' });
    const removeWrap = member.photo_url ? h('label', { style: { display: 'flex', alignItems: 'center', gap: '7px', fontSize: '12px', color: 'var(--muted)' } }, h('input', { type: 'checkbox', on: { change: e => { removePhoto = e.target.checked; if (removePhoto) { preview.style.display = 'none'; fileInput.value = ''; fileName.textContent = 'Photo will be removed on save'; } } } }), 'Remove current photo') : null;
    const saveBtn = h('button', { class: 'btn btn-primary', type: 'button', text: 'Save profile' });
    const body = h('div', null,
      h('div', { style: { display: 'flex', gap: '16px', alignItems: 'flex-start', marginBottom: '16px', flexWrap: 'wrap' } },
        preview,
        h('div', { style: { flex: '1', minWidth: '220px' } },
          h('label', { class: 'file-drop', for: 'teamPhotoInput' }, h('span', { html: icon('upload') }), h('span', { class: 'fd-text' }, fileName, h('span', { text: 'Square or portrait photo works best · max 2 MB' })), fileInput),
          removeWrap ? h('div', { style: { marginTop: '9px' } }, removeWrap) : null
        )
      ),
      h('div', { class: 'field-row' }, h('div', { class: 'field' }, h('label', { text: 'Full name *' }), name), h('div', { class: 'field' }, h('label', { text: 'Title' }), title)),
      h('div', { class: 'field-row' }, h('div', { class: 'field' }, h('label', { text: 'Email (optional)' }), email), h('div', { class: 'field' }, h('label', { text: 'Display order' }), order)),
      h('div', { class: 'field' }, h('label', { text: 'Bio' }), bio),
      h('label', { style: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', color: 'var(--muted)' } }, active, member.id === state.user.id ? 'Active (you cannot deactivate your own account)' : 'Active — show this profile on the website'),
      h('div', { class: 'p-modal-foot' }, h('button', { class: 'btn btn-ghost', type: 'button', text: 'Cancel', on: { click: () => closeModal() } }), saveBtn)
    );
    saveBtn.addEventListener('click', async () => {
      if (name.value.trim().length < 2) { toast('Name is required.', 'error'); name.focus(); return; }
      const fd = new FormData();
      fd.append('name', name.value); fd.append('title', title.value); fd.append('email', email.value); fd.append('display_order', order.value); fd.append('active', active.checked ? '1' : '0'); fd.append('bio', bio.value);
      if (fileInput.files && fileInput.files[0]) fd.append('photo', fileInput.files[0]);
      if (removePhoto) fd.append('remove_photo', '1');
      saveBtn.disabled = true; saveBtn.textContent = 'Saving…';
      try {
        const res = await api('/api/admin/team/' + member.id, { method: 'PUT', body: fd });
        if (member.id === state.user.id) { const me = await api('/api/auth/me'); if (me.user) applyUser(me.user); }
        toast('Profile updated.', 'success'); closeModal(); if (state.section === 'team') renderTeam(); else if (state.section === 'overview') refreshCurrent(); else refreshBadges();
      } catch (err) { toast(err.message, 'error'); saveBtn.disabled = false; saveBtn.textContent = 'Save profile'; }
    });
    openModal('Edit ' + member.name, body, { wide: true, subtitle: 'Profile details and photo shown on the public website.' });
  }
  function openPasswordModal() {
    const current = h('input', { type: 'password', autocomplete: 'current-password', placeholder: 'Current password' });
    const next = h('input', { type: 'password', autocomplete: 'new-password', placeholder: 'New password (min 8 characters)' });
    const confirm = h('input', { type: 'password', autocomplete: 'new-password', placeholder: 'Repeat new password' });
    const saveBtn = h('button', { class: 'btn btn-primary', type: 'button', text: 'Update password' });
    const body = h('div', null,
      h('div', { class: 'notice info', style: { marginBottom: '16px' } }, h('span', { html: icon('info') }), h('span', { text: 'Use at least 8 characters with a letter and a number. Updating your password signs out your other sessions.' })),
      h('div', { class: 'field' }, h('label', { text: 'Current password *' }), current),
      h('div', { class: 'field' }, h('label', { text: 'New password *' }), next),
      h('div', { class: 'field' }, h('label', { text: 'Confirm new password *' }), confirm),
      h('div', { class: 'p-modal-foot' }, h('button', { class: 'btn btn-ghost', type: 'button', text: 'Cancel', on: { click: () => closeModal() } }), saveBtn)
    );
    saveBtn.addEventListener('click', async () => {
      if (next.value.length < 8) { toast('New password must be at least 8 characters.', 'error'); next.focus(); return; }
      if (next.value !== confirm.value) { toast('New passwords do not match.', 'error'); confirm.focus(); return; }
      saveBtn.disabled = true; saveBtn.textContent = 'Updating…';
      try { await api('/api/auth/password', { method: 'POST', body: { current_password: current.value, new_password: next.value } }); toast('Password updated. Other sessions signed out.', 'success'); closeModal(); }
      catch (err) { toast(err.message, 'error'); saveBtn.disabled = false; saveBtn.textContent = 'Update password'; }
    });
    openModal('Change password', body, { subtitle: 'For ' + state.user.name + ' (' + state.user.username + ')' });
  }

  /* ---------- documents ---------- */
  async function renderDocuments() {
    const data = await api('/api/admin/documents');
    const root = clear($('#viewRoot'));
    root.appendChild(h('div', { class: 'toolbar' },
      h('button', { class: 'btn btn-primary', type: 'button', html: icon('upload') + '<span>Upload document</span>', on: { click: () => openDocumentModal(null) } }),
      h('span', { class: 'spacer' }),
      h('a', { class: 'btn btn-ghost btn-sm', href: '/documents', target: '_blank', rel: 'noopener', html: icon('eye') + '<span>Open public document room</span>' })
    ));
    const tbody = h('tbody');
    if (!data.documents.length) tbody.appendChild(emptyRow(7, 'No documents uploaded yet. Upload a company profile or compliance pack to start receiving approval-based requests.'));
    data.documents.forEach(d => {
      tbody.appendChild(h('tr', null,
        h('td', null, h('span', { class: 'strong', text: d.title }), h('span', { class: 'sub', text: d.category || 'General' })),
        h('td', null, h('span', { class: 'strong', text: d.file_name }), h('span', { class: 'sub', text: formatBytes(d.size_bytes) })),
        h('td', null, pill(d.visibility === 'requestable' ? 'Requestable' : 'Private', d.visibility === 'requestable' ? 'blue' : 'neutral')),
        h('td', { text: String(d.download_count || 0) }),
        h('td', null, d.pending_requests ? pill(d.pending_requests + ' pending', 'pending') : h('span', { class: 'muted', text: '—' })),
        h('td', { class: 'nowrap', text: fmtDate(d.created_at, true) }),
        h('td', { class: 'actions' },
          h('button', { class: 'btn btn-ghost btn-sm', type: 'button', html: icon('download'), attrs: { title: 'Download' }, on: { click: () => download('/api/admin/documents/' + d.id + '/download') } }),
          h('button', { class: 'btn btn-ghost btn-sm', type: 'button', html: icon('edit'), attrs: { title: 'Edit' }, on: { click: () => openDocumentModal(d) } }),
          h('button', { class: 'btn btn-danger btn-sm', type: 'button', html: icon('trash'), attrs: { title: 'Delete' }, on: { click: () => deleteDocument(d) } })
        )
      ));
    });
    root.appendChild(h('div', { class: 'table-wrap' }, h('table', { class: 'data' }, h('thead', null, h('tr', null, ['Document', 'File', 'Access', 'Downloads', 'Requests', 'Uploaded', ''].map(t => h('th', { text: t })))), tbody)));
  }
  function openDocumentModal(doc) {
    const title = h('input', { type: 'text', value: doc ? doc.title : '', placeholder: 'e.g. Luxonixstacks Company Profile', maxLength: 220 });
    const category = h('input', { type: 'text', value: doc ? doc.category || '' : 'Company Profile', placeholder: 'e.g. Company Profile, Compliance, Capability', maxLength: 100 });
    const visibility = h('select', null); [['requestable', 'Requestable — visible on the public document room'], ['private', 'Private — managing directors only']].forEach(([v, l]) => visibility.appendChild(h('option', { value: v, text: l, selected: doc ? doc.visibility === v : v === 'requestable' })));
    const desc = h('textarea', { value: doc ? doc.description || '' : '', placeholder: 'What does this document contain?', maxLength: 3000 });
    const fileInput = h('input', { type: 'file', id: 'docFileInput', accept: '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,.png,.jpg,.jpeg,.webp' });
    const fileName = h('strong', { text: doc ? 'Choose a replacement file (optional)' : 'Choose a file or drag it here' });
    fileInput.addEventListener('change', () => { const f = fileInput.files && fileInput.files[0]; if (f) fileName.textContent = f.name + ' (' + formatBytes(f.size) + ')'; });
    const saveBtn = h('button', { class: 'btn btn-primary', type: 'button', text: doc ? 'Save changes' : 'Upload document' });
    const body = h('div', null,
      h('div', { class: 'field' }, h('label', { text: 'Title *' }), title),
      h('div', { class: 'field-row' }, h('div', { class: 'field' }, h('label', { text: 'Category' }), category), h('div', { class: 'field' }, h('label', { text: 'Access' }), visibility)),
      h('div', { class: 'field' }, h('label', { text: 'Description' }), desc),
      h('div', { class: 'field' }, h('label', { text: doc ? 'Current file: ' + doc.file_name + ' (' + formatBytes(doc.size_bytes) + ')' : 'File *' }),
        h('label', { class: 'file-drop', for: 'docFileInput' }, h('span', { html: icon('upload') }), h('span', { class: 'fd-text' }, fileName, h('span', { text: 'PDF, Office, text, CSV, ZIP or image · max 20 MB' })), fileInput)),
      h('div', { class: 'p-modal-foot' }, h('button', { class: 'btn btn-ghost', type: 'button', text: 'Cancel', on: { click: () => closeModal() } }), saveBtn)
    );
    saveBtn.addEventListener('click', async () => {
      if (title.value.trim().length < 2) { toast('Document title is required.', 'error'); title.focus(); return; }
      const file = fileInput.files && fileInput.files[0];
      if (!doc && !file) { toast('Please choose a file to upload.', 'error'); return; }
      if (file && file.size > 20 * 1024 * 1024) { toast('Document must be 20 MB or smaller.', 'error'); return; }
      const fd = new FormData(); fd.append('title', title.value); fd.append('category', category.value); fd.append('visibility', visibility.value); fd.append('description', desc.value);
      if (file) fd.append('file', file);
      saveBtn.disabled = true; saveBtn.textContent = 'Uploading…';
      try {
        if (doc) await api('/api/admin/documents/' + doc.id, { method: 'PUT', body: fd }); else await api('/api/admin/documents', { method: 'POST', body: fd });
        toast(doc ? 'Document updated.' : 'Document uploaded.', 'success'); closeModal(); if (state.section === 'documents') renderDocuments(); else if (state.section === 'overview') refreshCurrent(); else refreshBadges();
      } catch (err) { toast(err.message, 'error'); saveBtn.disabled = false; saveBtn.textContent = doc ? 'Save changes' : 'Upload document'; }
    });
    openModal(doc ? 'Edit document' : 'Upload document', body, { wide: true, subtitle: doc ? 'Replace the file or change who can request it.' : 'Upload a file to the controlled document room.' });
  }
  async function deleteDocument(doc) {
    if (!(await confirmAction('Delete document?', 'Delete "' + doc.title + '"? Its file and all download requests for it will be permanently removed. This cannot be undone.', 'Delete document'))) return;
    try { await api('/api/admin/documents/' + doc.id, { method: 'DELETE' }); toast('Document deleted.', 'success'); if (state.section === 'documents') renderDocuments(); else if (state.section === 'overview') refreshCurrent(); else refreshBadges(); }
    catch (err) { toast(err.message, 'error'); }
  }

  /* ---------- download requests ---------- */
  async function renderRequests() {
    const f = state.filters.requests;
    const data = await api('/api/admin/download-requests?status=' + encodeURIComponent(f));
    const root = clear($('#viewRoot'));
    root.appendChild(h('div', { class: 'toolbar' },
      selectFilter([['all', 'All requests'], ['pending', 'Pending approval'], ['approved', 'Approved'], ['rejected', 'Rejected']], f, v => { state.filters.requests = v; renderRequests(); }),
      h('span', { class: 'spacer' }),
      h('button', { class: 'btn btn-ghost btn-sm', type: 'button', html: icon('refresh') + '<span>Refresh</span>', on: { click: () => renderRequests() } }),
      h('button', { class: 'btn btn-ghost btn-sm', type: 'button', html: icon('download') + '<span>Export CSV</span>', on: { click: () => download('/api/admin/export/download-requests.csv') } })
    ));
    const tbody = h('tbody');
    if (!data.requests.length) tbody.appendChild(emptyRow(7, 'No download requests match this filter.'));
    data.requests.forEach(r => {
      const effective = r.effective_status || r.status;
      const actions = h('td', { class: 'actions' });
      if (r.status === 'pending') {
        actions.appendChild(h('button', { class: 'btn btn-success btn-sm', type: 'button', text: 'Approve', on: { click: () => openApproveModal(r) } }));
        actions.appendChild(h('button', { class: 'btn btn-danger btn-sm', type: 'button', text: 'Reject', on: { click: () => openRejectModal(r) } }));
      }
      actions.appendChild(h('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: 'View', on: { click: () => openRequestModal(r) } }));
      tbody.appendChild(h('tr', null,
        h('td', null, h('span', { class: 'strong mono', text: r.reference }), h('span', { class: 'sub', text: fmtDate(r.created_at) })),
        h('td', null, h('span', { class: 'strong', text: r.document_title || 'Deleted document' }), h('span', { class: 'sub', text: r.file_name || '' })),
        h('td', null, h('span', { class: 'strong', text: r.requester_name }), h('span', { class: 'sub', text: r.requester_email + (r.organization ? ' · ' + r.organization : '') })),
        h('td', null, h('span', { class: 'sub', text: (r.purpose || '').slice(0, 70) + ((r.purpose || '').length > 70 ? '…' : '') })),
        h('td', null, pill(effective, effective)),
        h('td', { class: 'nowrap', text: r.status === 'approved' ? (r.downloads_left + ' left') : '—' }),
        actions
      ));
    });
    root.appendChild(h('div', { class: 'table-wrap' }, h('table', { class: 'data' }, h('thead', null, h('tr', null, ['Reference', 'Document', 'Requester', 'Purpose', 'Status', 'Downloads', ''].map(t => h('th', { text: t })))), tbody)));
  }
  function openApproveModal(r) {
    const max = h('input', { type: 'number', value: 3, min: 1, max: 10 });
    const approveBtn = h('button', { class: 'btn btn-success', type: 'button', text: 'Approve & email link' });
    const body = h('div', null,
      h('div', { class: 'detail-grid' }, dg('Document', r.document_title), dg('Requester', r.requester_name), dg('Email', r.requester_email), dg('Organisation', r.organization || '—'), dg('Purpose', r.purpose || '—', null, true)),
      h('div', { class: 'notice info', style: { marginBottom: '16px' } }, h('span', { html: icon('info') }), h('span', { text: 'Approving generates a secure link valid for 7 days and emails it to the requester. You can also view and share the link from this portal.' })),
      h('div', { class: 'field', style: { maxWidth: '220px' } }, h('label', { text: 'Maximum downloads allowed' }), max, h('span', { class: 'hint', text: 'Between 1 and 10. Default is 3.' })),
      h('div', { class: 'p-modal-foot' }, h('button', { class: 'btn btn-ghost', type: 'button', text: 'Cancel', on: { click: () => closeModal() } }), approveBtn)
    );
    approveBtn.addEventListener('click', async () => {
      approveBtn.disabled = true; approveBtn.textContent = 'Approving…';
      try {
        await api('/api/admin/download-requests/' + r.id + '/approve', { method: 'POST', body: { max_downloads: Number(max.value) || 3 } });
        toast('Approved. Download link emailed to ' + r.requester_email + '.', 'success'); closeModal(); if (state.section === 'requests') renderRequests(); else if (state.section === 'overview') refreshCurrent(); else refreshBadges();
      } catch (err) { toast(err.message, 'error'); approveBtn.disabled = false; approveBtn.textContent = 'Approve & email link'; }
    });
    openModal('Approve download request', body, { subtitle: r.reference + ' · ' + r.document_title, wide: true });
  }
  function openRejectModal(r) {
    const reason = h('textarea', { value: '', placeholder: 'Explain briefly why this request is not approved…', maxLength: 1000 });
    const rejectBtn = h('button', { class: 'btn btn-danger', type: 'button', text: 'Reject & notify requester' });
    const body = h('div', null,
      h('p', { class: 'muted', style: { marginBottom: '14px', lineHeight: '1.7' } }, 'Reject the request from ' + r.requester_name + ' for "' + r.document_title + '"? The requester receives an email with your reason.'),
      h('div', { class: 'field' }, h('label', { text: 'Reason (optional)' }), reason),
      h('div', { class: 'p-modal-foot' }, h('button', { class: 'btn btn-ghost', type: 'button', text: 'Cancel', on: { click: () => closeModal() } }), rejectBtn)
    );
    rejectBtn.addEventListener('click', async () => {
      rejectBtn.disabled = true; rejectBtn.textContent = 'Rejecting…';
      try { await api('/api/admin/download-requests/' + r.id + '/reject', { method: 'POST', body: { reason: reason.value } }); toast('Request rejected and requester notified.', 'success'); closeModal(); if (state.section === 'requests') renderRequests(); else if (state.section === 'overview') refreshCurrent(); else refreshBadges(); }
      catch (err) { toast(err.message, 'error'); rejectBtn.disabled = false; rejectBtn.textContent = 'Reject & notify requester'; }
    });
    openModal('Reject download request', body, { subtitle: r.reference + ' · ' + r.document_title });
  }
  function openRequestModal(r) {
    const effective = r.effective_status || r.status;
    const link = r.status === 'approved' && r.token ? location.origin + '/api/download/' + r.token : '';
    const body = h('div', null,
      h('div', { class: 'detail-grid' },
        dg('Reference', r.reference), dg('Status', labelize(effective)), dg('Document', r.document_title || 'Deleted'), dg('File', r.file_name || '—'),
        dg('Requester', r.requester_name), dg('Email', r.requester_email, 'mailto:' + r.requester_email), dg('Phone', r.requester_phone || '—'), dg('Organisation', r.organization || '—'),
        dg('Requested', fmtDate(r.created_at)), dg('Reviewed by', r.reviewer_name ? r.reviewer_name + ' · ' + fmtDate(r.reviewed_at) : '—'), dg('Downloads', r.status === 'approved' ? r.download_count + ' of ' + r.max_downloads + ' used' : '—'), dg('Link expires', r.token_expires_at ? fmtDate(r.token_expires_at) : '—'),
        dg('Purpose', r.purpose || '—', null, true),
        r.rejection_reason ? dg('Rejection reason', r.rejection_reason, null, true) : null
      ),
      link ? h('div', { class: 'field' }, h('label', { text: 'Secure download link' }), h('div', { style: { display: 'flex', gap: '7px', flexWrap: 'wrap' } }, h('input', { type: 'text', value: link, readOnly: true, style: { flex: '1', minWidth: '200px' } }), h('button', { class: 'btn btn-ghost', type: 'button', html: icon('download') + '<span>Copy link</span>', on: { click: () => copyText(link) } }))) : null,
      h('div', { class: 'p-modal-foot' },
        r.status === 'pending' ? h('button', { class: 'btn btn-danger', type: 'button', text: 'Reject', on: { click: () => { closeModal(); openRejectModal(r); } } }) : null,
        r.status === 'pending' ? h('button', { class: 'btn btn-success', type: 'button', text: 'Approve', on: { click: () => { closeModal(); openApproveModal(r); } } }) : null,
        h('span', { class: 'spacer' }),
        h('button', { class: 'btn btn-ghost', type: 'button', text: 'Close', on: { click: () => closeModal() } })
      )
    );
    openModal('Download request ' + r.reference, body, { wide: true, subtitle: r.requester_name + ' · ' + (r.document_title || 'Document') });
  }

  /* ---------- content editor ---------- */
  function getPath(obj, path) { return path.split('.').reduce((o, k) => (o === null || o === undefined ? undefined : o[k]), obj); }
  function setPath(obj, path, value) { const keys = path.split('.'); let cur = obj; for (let i = 0; i < keys.length - 1; i++) { const k = keys[i]; if (cur[k] === undefined || cur[k] === null) cur[k] = /^\d+$/.test(keys[i + 1]) ? [] : {}; cur = cur[k]; } cur[keys[keys.length - 1]] = value; }
  function contentInput(label, path, value, opts = {}) {
    const node = opts.multiline ? h('textarea', { attrs: { 'data-path': path }, maxLength: opts.max || 5000, placeholder: opts.placeholder || '', style: opts.rows ? { minHeight: opts.rows + 'px' } : null }) : h('input', { type: opts.type || 'text', attrs: { 'data-path': path }, maxLength: opts.max || 5000, placeholder: opts.placeholder || '' });
    node.value = value === undefined || value === null ? '' : value;
    if (opts.csv) node.dataset.type = 'csv';
    return h('div', { class: 'field' + (opts.full ? ' full' : '') }, h('label', { text: label }), node, opts.hint ? h('span', { class: 'hint', text: opts.hint }) : null);
  }
  function contentSelect(label, path, value, options, hint) {
    const sel = h('select', { attrs: { 'data-path': path } });
    options.forEach(([v, l]) => sel.appendChild(h('option', { value: v, text: l, selected: v === value })));
    return h('div', { class: 'field' }, h('label', { text: label }), sel, hint ? h('span', { class: 'hint', text: hint }) : null);
  }
  function removeRepeaterItem(path, index) {
    syncContentFromForm();
    const arr = getPath(state.content, path);
    if (Array.isArray(arr)) arr.splice(index, 1);
    renderContentSection();
  }
  function addRepeaterItem(path, template) {
    syncContentFromForm();
    let arr = getPath(state.content, path);
    if (!Array.isArray(arr)) { arr = []; setPath(state.content, path, arr); }
    arr.push(template);
    renderContentSection();
    const inputs = $$('#contentForm [data-path^="' + path + '"]');
    if (inputs.length) { const last = inputs[inputs.length - 1]; last.focus(); last.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  }
  function repeaterHead(title, path, index) {
    return h('div', { class: 'repeater-head' }, h('strong', { text: title + ' ' + (index + 1) }), h('div', { class: 'rp-actions' }, h('button', { class: 'btn btn-danger btn-sm', type: 'button', html: icon('trash') + '<span>Remove</span>', on: { click: () => removeRepeaterItem(path, index) } })));
  }
  async function renderContent() {
    const data = await api('/api/admin/content');
    state.content = data.content;
    if (!state.contentTab) state.contentTab = 'brand';
    renderContentSection();
  }
  function syncContentFromForm() {
    const form = $('#contentForm'); if (!form || !state.content) return;
    $$('[data-path]', form).forEach(input => {
      const path = input.dataset.path;
      let value = input.value;
      if (input.dataset.type === 'csv') value = String(value).split(',').map(s => s.trim()).filter(Boolean);
      else if (input.type === 'number') value = Number(value);
      setPath(state.content, path, value);
    });
  }
  function renderContentSection() {
    const root = clear($('#viewRoot'));
    const tabs = [['brand', 'Brand & contact'], ['home', 'Homepage & about'], ['reviews', 'Reviews & SEO']];
    const tabBar = h('div', { class: 'tabs' });
    tabs.forEach(([key, label]) => tabBar.appendChild(h('button', { class: 'tab' + (state.contentTab === key ? ' active' : ''), type: 'button', text: label, on: { click: () => { syncContentFromForm(); state.contentTab = key; renderContentSection(); } } })));
    root.appendChild(tabBar);
    const form = h('form', { id: 'contentForm', class: 'card', novalidate: true, on: { submit: e => { e.preventDefault(); saveContent(); } } });
    const c = state.content;
    if (state.contentTab === 'brand') {
      form.appendChild(h('div', { class: 'form-section-title', text: 'Brand & contact details' }));
      form.appendChild(h('div', { class: 'field-row' }, contentInput('Brand name', 'brand.name', c.brand.name), contentInput('Legal name', 'brand.legal_name', c.brand.legal_name)));
      form.appendChild(h('div', { class: 'field-row' }, contentInput('Tagline', 'brand.tagline', c.brand.tagline), contentInput('Public email', 'brand.email', c.brand.email, { type: 'email' })));
      form.appendChild(h('div', { class: 'field-row' }, contentInput('Phone (digits for links)', 'brand.phone', c.brand.phone), contentInput('Phone (display format)', 'brand.phone_display', c.brand.phone_display)));
      form.appendChild(contentInput('Office address', 'brand.address', c.brand.address, { full: true }));
      form.appendChild(h('div', { class: 'field-row' }, contentInput('Working hours', 'brand.hours', c.brand.hours), contentInput('Map search query', 'brand.map_query', c.brand.map_query, { hint: 'Used as a reference; the Google Maps embed is set under Reviews & SEO.' })));
    } else if (state.contentTab === 'home') {
      form.appendChild(h('div', { class: 'form-section-title', text: 'Hero & announcement' }));
      form.appendChild(contentInput('Announcement bar', 'home.announcement', c.home.announcement));
      form.appendChild(h('div', { class: 'field-row' }, contentInput('Hero eyebrow (Tag · Description)', 'home.hero_eyebrow', c.home.hero_eyebrow, { hint: 'Text before the first "·" becomes the highlighted badge; the rest follows it.' }), contentInput('Highlight phrase in headline', 'home.hero_highlight', c.home.hero_highlight, { hint: 'This phrase in the hero title gets the gradient highlight.' })));
      form.appendChild(contentInput('Hero headline', 'home.hero_title', c.home.hero_title, { multiline: true, rows: 76 }));
      form.appendChild(contentInput('Hero paragraph', 'home.hero_subtitle', c.home.hero_subtitle, { multiline: true, rows: 86 }));
      form.appendChild(h('div', { class: 'field-row' }, contentInput('Primary button label', 'home.hero_primary_cta', c.home.hero_primary_cta), contentInput('Secondary button label', 'home.hero_secondary_cta', c.home.hero_secondary_cta)));
      form.appendChild(h('div', { class: 'form-section-title', text: 'About section' }));
      form.appendChild(contentInput('About heading', 'home.about_title', c.home.about_title));
      form.appendChild(contentInput('About paragraph', 'home.about_text', c.home.about_text, { multiline: true, rows: 100 }));
      form.appendChild(h('div', { class: 'field-row' }, contentInput('Mission', 'home.mission', c.home.mission, { multiline: true, rows: 80 }), contentInput('Vision', 'home.vision', c.home.vision, { multiline: true, rows: 80 })));
      form.appendChild(h('div', { class: 'form-section-title', text: 'Statistics cards' }));
      const stats = h('div', { class: 'repeater' });
      (c.home.stats || []).forEach((s, i) => stats.appendChild(h('div', { class: 'repeater-item' }, repeaterHead('Stat', 'home.stats', i), h('div', { class: 'field-row' }, contentInput('Value', 'home.stats.' + i + '.value', s.value), contentInput('Label', 'home.stats.' + i + '.label', s.label)))));
      form.appendChild(stats);
      form.appendChild(h('button', { class: 'btn btn-ghost btn-sm', type: 'button', html: icon('plus') + '<span>Add stat</span>', on: { click: () => addRepeaterItem('home.stats', { value: '', label: '' }) } }));
      form.appendChild(h('div', { class: 'form-section-title', text: 'Why choose us cards' }));
      const why = h('div', { class: 'repeater' });
      (c.home.why || []).forEach((w, i) => why.appendChild(h('div', { class: 'repeater-item' }, repeaterHead('Card', 'home.why', i), contentInput('Title', 'home.why.' + i + '.title', w.title), contentInput('Text', 'home.why.' + i + '.text', w.text, { multiline: true, rows: 70 }))));
      form.appendChild(why);
      form.appendChild(h('button', { class: 'btn btn-ghost btn-sm', type: 'button', html: icon('plus') + '<span>Add card</span>', on: { click: () => addRepeaterItem('home.why', { title: '', text: '' }) } }));
    } else if (state.contentTab === 'reviews') {
      form.appendChild(h('div', { class: 'form-section-title', text: 'Google reviews & map' }));
      form.appendChild(contentInput('Section heading', 'reviews.heading', c.reviews.heading));
      form.appendChild(contentInput('Intro note', 'reviews.note', c.reviews.note, { multiline: true, rows: 64 }));
      form.appendChild(contentInput('Google reviews / Maps link', 'reviews.google_link', c.reviews.google_link, { hint: 'Button target for "Read reviews on Google" and "Open in Maps".' }));
      form.appendChild(contentInput('Google Maps embed URL', 'reviews.map_embed', c.reviews.map_embed, { hint: 'Use the src URL from Google Maps → Share → Embed a map.' }));
      form.appendChild(contentInput('Google Place ID (optional, for live reviews)', 'reviews.place_id', c.reviews.place_id || '', { hint: 'When GOOGLE_MAPS_API_KEY and a Place ID are configured on the server, live rating and reviews replace the link card.' }));
      form.appendChild(h('div', { class: 'notice info', style: { marginTop: '6px' } }, h('span', { html: icon('info') }), h('span', { text: 'Reviews are never invented. Without a Places API key, the website shows a verified Google Maps link instead of sample ratings.' })));
      form.appendChild(h('div', { class: 'form-section-title', text: 'Search engine listing' }));
      form.appendChild(contentInput('Page title', 'seo.title', c.seo.title));
      form.appendChild(contentInput('Meta description', 'seo.description', c.seo.description, { multiline: true, rows: 70 }));
      form.appendChild(contentInput('Meta keywords', 'seo.keywords', c.seo.keywords));
    }
    form.appendChild(h('div', { class: 'content-savebar' }, h('button', { class: 'btn btn-primary', type: 'submit', html: icon('check') + '<span>Save &amp; publish</span>' }), h('span', { class: 'saved-note', text: 'Changes go live on the public website immediately after saving.' }), h('span', { class: 'spacer' }), h('a', { class: 'btn btn-ghost btn-sm', href: '/', target: '_blank', rel: 'noopener', html: icon('eye') + '<span>Preview website</span>' })));
    root.appendChild(form);
  }
  async function saveContent() {
    syncContentFromForm();
    const btn = $('#contentForm button[type="submit"]');
    if (btn) { btn.disabled = true; btn.textContent = 'Publishing…'; }
    try {
      const data = await api('/api/admin/content', { method: 'PUT', body: { content: state.content } });
      state.content = data.content; toast('Website content saved and published.', 'success'); renderContentSection();
    } catch (err) { toast(err.message, 'error'); if (btn) { btn.disabled = false; btn.innerHTML = icon('check') + '<span>Save &amp; publish</span>'; } }
  }

  /* ---------- mails ---------- */
  async function renderMails() {
    const data = await api('/api/admin/mails');
    const root = clear($('#viewRoot'));
    if (!data.smtp_configured) root.appendChild(h('div', { class: 'notice warn', style: { marginBottom: '14px' } }, h('span', { html: icon('warning') }), h('span', null, h('b', { text: 'SMTP is not configured. ' }), 'Emails are being saved to the outbox and written to storage/outbox. Add a Gmail App Password as SMTP_PASS in .env and restart the server to deliver them.')));
    root.appendChild(h('div', { class: 'toolbar' }, h('span', { class: 'muted small', text: 'Every enquiry, application and document request generates a notification to luxonixstacks@gmail.com. Approval and rejection emails go to the requester.' }), h('span', { class: 'spacer' }), h('button', { class: 'btn btn-ghost btn-sm', type: 'button', html: icon('refresh') + '<span>Refresh</span>', on: { click: () => renderMails() } })));
    const tbody = h('tbody');
    if (!data.mails.length) tbody.appendChild(emptyRow(6, 'No emails generated yet.'));
    data.mails.forEach(m => {
      tbody.appendChild(h('tr', null,
        h('td', { class: 'nowrap', text: fmtDate(m.created_at) }),
        h('td', null, h('span', { class: 'strong', text: m.to_email }), h('span', { class: 'sub', text: m.related_type ? labelize(m.related_type) + (m.related_id ? ' · ' + m.related_id : '') : '' })),
        h('td', { text: m.subject }),
        h('td', null, pill(m.status, m.status)),
        h('td', null, h('span', { class: 'sub', text: m.error || '—' })),
        h('td', { class: 'actions' },
          h('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: 'View', on: { click: () => openMailModal(m) } }),
          h('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: 'Resend', on: { click: () => resendMail(m) } })
        )
      ));
    });
    root.appendChild(h('div', { class: 'table-wrap' }, h('table', { class: 'data' }, h('thead', null, h('tr', null, ['Time', 'To', 'Subject', 'Status', 'Detail', ''].map(t => h('th', { text: t })))), tbody)));
  }
  function openMailModal(m) {
    const body = h('div', null,
      h('div', { class: 'detail-grid' }, dg('To', m.to_email), dg('Status', labelize(m.status)), dg('Created', fmtDate(m.created_at)), dg('Sent', m.sent_at ? fmtDate(m.sent_at) : '—'), dg('Subject', m.subject, null, true), m.error ? dg('Error / note', m.error, null, true) : null),
      h('div', { class: 'detail-box mail-body', text: m.body || '' }),
      h('div', { class: 'p-modal-foot' }, h('button', { class: 'btn btn-ghost', type: 'button', text: 'Close', on: { click: () => closeModal() } }), h('button', { class: 'btn btn-primary', type: 'button', text: 'Resend email', on: { click: () => { closeModal(); resendMail(m); } } }))
    );
    openModal('Email details', body, { wide: true, subtitle: m.subject });
  }
  async function resendMail(m) {
    try { const res = await api('/api/admin/mails/' + m.id + '/resend', { method: 'POST' }); toast(res.message || 'Email processed.', res.result && res.result.status === 'failed' ? 'error' : 'success'); if (state.section === 'mails') renderMails(); }
    catch (err) { toast(err.message, 'error'); }
  }

  /* ---------- audit & backup ---------- */
  async function renderAudit() {
    const data = await api('/api/admin/audit?limit=200');
    const root = clear($('#viewRoot'));
    const exportBtn = (label, url, iconName) => h('button', { class: 'btn btn-ghost btn-sm', type: 'button', html: icon(iconName || 'download') + '<span>' + label + '</span>', on: { click: () => download(url) } });
    root.appendChild(h('div', { class: 'card', style: { marginBottom: '16px' } },
      h('div', { class: 'card-title-row' }, h('div', null, h('h3', { text: 'Download your data' }), h('p', { text: 'Exports are generated from the live database and downloaded directly to your device.' }))),
      h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
        exportBtn('Enquiries CSV', '/api/admin/export/leads.csv'), exportBtn('Applications CSV', '/api/admin/export/applications.csv'), exportBtn('Visitors CSV', '/api/admin/export/visitors.csv'), exportBtn('Download requests CSV', '/api/admin/export/download-requests.csv'), exportBtn('Full JSON backup', '/api/admin/backup', 'backup')
      )
    ));
    const tbody = h('tbody');
    if (!data.logs.length) tbody.appendChild(emptyRow(5, 'No activity recorded yet.'));
    data.logs.forEach(l => {
      tbody.appendChild(h('tr', null,
        h('td', { class: 'nowrap', text: fmtDate(l.created_at) }),
        h('td', { text: l.user_name || 'System' }),
        h('td', null, h('span', { class: 'strong', text: labelize(l.action) }), h('span', { class: 'sub', text: l.entity ? l.entity + (l.entity_id ? ' #' + l.entity_id : '') : '' })),
        h('td', null, h('span', { class: 'sub', text: (l.details || '').slice(0, 140) + ((l.details || '').length > 140 ? '…' : '') })),
        h('td', { class: 'mono small', text: l.ip || '—' })
      ));
    });
    root.appendChild(h('div', { class: 'table-wrap' }, h('table', { class: 'data' }, h('thead', null, h('tr', null, ['When', 'Who', 'Action', 'Details', 'IP'].map(t => h('th', { text: t })))), tbody)));
  }

  /* ---------- boot ---------- */
  function bindEvents() {
    $('#loginForm').addEventListener('submit', async e => {
      e.preventDefault();
      const error = $('#loginError'); error.hidden = true;
      const username = $('#loginId').value.trim(); const password = $('#loginPassword').value;
      if (!username || !password) { error.hidden = false; error.textContent = 'Please enter your partner login ID and password.'; return; }
      const btn = $('#loginSubmit'); const old = btn.innerHTML; btn.disabled = true; btn.textContent = 'Signing in…';
      try {
        const res = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ username, password }) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Invalid login ID or password.');
        $('#loginPassword').value = '';
        showApp(data.user); toast('Welcome, ' + data.user.name.split(' ')[0] + '.', 'success');
      } catch (err) { error.hidden = false; error.textContent = err.message || 'Sign in failed. Please try again.'; }
      finally { btn.disabled = false; btn.innerHTML = old; }
    });
    $('#pwToggle').addEventListener('click', () => {
      const input = $('#loginPassword'); const show = input.type === 'password'; input.type = show ? 'text' : 'password';
      $('#pwToggle').setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    });
    $('#logoutBtn').addEventListener('click', async () => {
      try { await fetch('/api/auth/logout', { method: 'POST', headers: { Accept: 'application/json' } }); } catch (e) {}
      state.user = null; state.content = null; showLogin(); toast('Signed out.', 'success');
    });
    $$('.nav-item').forEach(btn => btn.addEventListener('click', () => setSection(btn.dataset.section)));
    $('#menuBtn').addEventListener('click', () => { $('#sidebar').classList.add('open'); $('#sidebarBackdrop').classList.add('open'); });
    $('#sidebarBackdrop').addEventListener('click', closeSidebar);
    $('#portalModalClose').addEventListener('click', closeModal);
    $('#portalModal').addEventListener('click', e => { if (e.target === $('#portalModal')) closeModal(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#portalModal').classList.contains('open')) closeModal(); });
    $('#changePasswordBtn').addEventListener('click', openPasswordModal);
  }
  async function boot() {
    bindEvents();
    try {
      const res = await fetch('/api/auth/me', { headers: { Accept: 'application/json' } });
      const data = await res.json();
      if (data.authenticated && data.user) showApp(data.user); else showLogin();
    } catch (e) { showLogin('The portal could not reach the server. Please check that the website is running.'); }
  }
  document.addEventListener('DOMContentLoaded', boot);
})();
