(function () {
  'use strict';
  document.addEventListener('DOMContentLoaded', async () => {
    const grid = document.getElementById('jobsGrid');
    const form = document.getElementById('applicationForm');
    if (!grid || !form) return;
    const { api, el, icon, toast } = window.LXS;
    const positionSelect = document.getElementById('positionSelect');
    const status = document.getElementById('applicationStatus');
    const submitBtn = document.getElementById('applicationSubmit');
    const fileInput = document.getElementById('resumeInput');
    const fileName = document.getElementById('fileName');
    const fileDrop = document.getElementById('fileDrop');
    let jobs = [];

    function currentType() {
      const checked = form.querySelector('input[name="type"]:checked');
      return checked ? checked.value : 'job';
    }
    function fillPositions(selected) {
      const type = currentType();
      positionSelect.textContent = '';
      const general = document.createElement('option');
      general.value = type === 'internship' ? 'General internship application' : 'General application';
      general.textContent = general.value;
      positionSelect.appendChild(general);
      jobs.filter(j => type === 'internship' ? j.type === 'Internship' : j.type !== 'Internship').forEach(j => {
        const o = document.createElement('option'); o.value = j.title; o.textContent = j.title + (j.department ? ' — ' + j.department : ''); positionSelect.appendChild(o);
      });
      if (selected) {
        const exists = Array.from(positionSelect.options).some(o => o.value === selected);
        if (!exists) { const o = document.createElement('option'); o.value = selected; o.textContent = selected; positionSelect.appendChild(o); }
        positionSelect.value = selected;
      }
    }
    function applyFor(job) {
      const radios = form.querySelectorAll('input[name="type"]');
      radios.forEach(r => { r.checked = r.value === (job.type === 'Internship' ? 'internship' : 'job'); });
      fillPositions(job.title);
      document.getElementById('apply').scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => { const n = document.getElementById('aName'); if (n) n.focus({ preventScroll: true }); }, 500);
    }
    try {
      const data = await api('/api/jobs');
      jobs = data.jobs || [];
      grid.textContent = '';
      if (!jobs.length) {
        const empty = el('div', 'empty-state', 'There are no open roles right now. You can still submit a general application below.');
        empty.style.gridColumn = '1 / -1'; grid.appendChild(empty);
      }
      jobs.forEach((job, i) => {
        const card = el('article', 'job-card reveal' + (i % 3 === 1 ? ' reveal-delay-1' : i % 3 === 2 ? ' reveal-delay-2' : ''));
        const meta = el('div', 'job-meta');
        meta.appendChild(el('span', 'pill blue', job.type || 'Full-time'));
        if (job.department) meta.appendChild(el('span', 'pill neutral', job.department));
        card.appendChild(meta);
        card.appendChild(el('h3', '', job.title));
        const loc = el('div', 'job-location'); loc.innerHTML = icon('pin'); loc.appendChild(document.createTextNode(job.location || 'Salem, Tamil Nadu')); card.appendChild(loc);
        card.appendChild(el('p', '', job.description || ''));
        const btn = el('button', 'btn btn-dark btn-sm', 'Apply for this role');
        btn.type = 'button'; btn.addEventListener('click', () => applyFor(job)); card.appendChild(btn);
        grid.appendChild(card);
      });
      fillPositions();
      if (window.LXS && typeof window.IntersectionObserver === 'function') {
        grid.querySelectorAll('.reveal').forEach(n => n.classList.add('in-view'));
      }
    } catch (err) {
      grid.textContent = '';
      const empty = el('div', 'empty-state', 'Open roles could not be loaded. You can still submit a general application below.');
      empty.style.gridColumn = '1 / -1'; grid.appendChild(empty);
      fillPositions();
    }

    form.querySelectorAll('input[name="type"]').forEach(r => r.addEventListener('change', () => fillPositions()));

    function showFile() {
      const f = fileInput.files && fileInput.files[0];
      if (!f) { fileName.textContent = 'Choose a file or drag it here'; return; }
      if (f.size > 5 * 1024 * 1024) {
        fileName.textContent = 'File is larger than 5 MB — please choose a smaller file';
        fileInput.value = '';
        return;
      }
      fileName.textContent = f.name + ' (' + window.LXS.formatBytes(f.size) + ')';
    }
    fileInput.addEventListener('change', showFile);
    ['dragenter', 'dragover'].forEach(ev => fileDrop.addEventListener(ev, e => { e.preventDefault(); fileDrop.classList.add('dragover'); }));
    ['dragleave', 'drop'].forEach(ev => fileDrop.addEventListener(ev, e => { e.preventDefault(); fileDrop.classList.remove('dragover'); }));
    fileDrop.addEventListener('drop', e => {
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) { fileInput.files = e.dataTransfer.files; showFile(); }
    });

    function showStatus(type, message) {
      status.className = 'form-status show ' + type; status.textContent = message;
      status.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    form.addEventListener('submit', async e => {
      e.preventDefault();
      status.className = 'form-status'; status.textContent = '';
      const fd = new FormData(form);
      const name = String(fd.get('name') || '').trim();
      const email = String(fd.get('email') || '').trim();
      const phone = String(fd.get('phone') || '').trim();
      if (name.length < 2) return showStatus('error', 'Please enter your full name.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return showStatus('error', 'Please enter a valid email address.');
      if (!/^[0-9+\-()\s]{6,30}$/.test(phone)) return showStatus('error', 'Please enter a valid phone number.');
      const file = fileInput.files && fileInput.files[0];
      if (!file) return showStatus('error', 'Please upload your resume. It is required for job and internship applications.');
      if (file) {
        if (!/\.(pdf|doc|docx)$/i.test(file.name)) return showStatus('error', 'Resume must be a PDF, DOC or DOCX file.');
        if (file.size > 5 * 1024 * 1024) return showStatus('error', 'Resume must be 5 MB or smaller.');
      }
      const old = submitBtn.innerHTML; submitBtn.disabled = true; submitBtn.textContent = 'Submitting…';
      try {
        const data = await api('/api/applications', { method: 'POST', body: fd });
        status.className = 'form-status show success';
        status.textContent = 'Thank you, ' + name.split(/\s+/)[0] + '. Your application has been received with reference ' + data.reference + '. Our team will contact you if there is a fit.';
        form.reset(); fillPositions(); fileName.textContent = 'Choose a file or drag it here';
        toast('Application submitted successfully.', 'success');
      } catch (err) {
        showStatus('error', err.message || 'We could not submit your application. Please try again.');
      } finally { submitBtn.disabled = false; submitBtn.innerHTML = old; }
    });
  });
})();
