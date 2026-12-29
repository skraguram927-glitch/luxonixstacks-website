(function () {
  'use strict';
  document.addEventListener('DOMContentLoaded', async () => {
    const docsList = document.getElementById('docsList');
    if (!docsList) return;
    const { api, el, icon, toast, formatBytes } = window.LXS;
    const modal = document.getElementById('requestModal');
    const requestForm = document.getElementById('requestForm');
    const requestStatus = document.getElementById('requestStatus');
    const requestSubmit = document.getElementById('requestSubmit');
    const docTitle = document.getElementById('requestDocTitle');
    const docIdInput = document.getElementById('requestDocumentId');
    const statusForm = document.getElementById('statusForm');
    const statusResult = document.getElementById('statusResult');
    const statusBtn = document.getElementById('statusSubmit');
    let documents = [];

    function openModal(doc) {
      docIdInput.value = doc.id;
      docTitle.textContent = doc.title + ' · ' + formatBytes(doc.size_bytes);
      requestStatus.className = 'form-status'; requestStatus.textContent = '';
      requestForm.reset(); docIdInput.value = doc.id;
      modal.classList.add('open');
      document.body.style.overflow = 'hidden';
      setTimeout(() => { const n = document.getElementById('rName'); if (n) n.focus(); }, 80);
    }
    function closeModal() {
      modal.classList.remove('open'); document.body.style.overflow = '';
    }
    document.getElementById('requestModalClose').addEventListener('click', closeModal);
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && modal.classList.contains('open')) closeModal(); });

    try {
      const data = await api('/api/documents/public');
      documents = data.documents || [];
      docsList.textContent = '';
      if (!documents.length) {
        docsList.appendChild(el('div', 'empty-state', 'No documents are currently available for request. Please contact luxonixstacks@gmail.com for assistance.'));
      }
      documents.forEach((doc, i) => {
        const card = el('article', 'doc-card reveal' + (i % 2 ? ' reveal-delay-1' : ''));
        const ic = el('div', 'doc-icon'); ic.innerHTML = icon('file'); card.appendChild(ic);
        const main = el('div', 'doc-main');
        main.appendChild(el('div', 'doc-cat', doc.category || 'Document'));
        main.appendChild(el('h3', '', doc.title));
        main.appendChild(el('p', '', doc.description || ''));
        const meta = el('div', 'doc-meta');
        meta.appendChild(el('span', '', 'File: ' + (doc.file_name || 'document')));
        meta.appendChild(el('span', '', 'Size: ' + formatBytes(doc.size_bytes)));
        meta.appendChild(el('span', '', 'Approval required'));
        main.appendChild(meta);
        card.appendChild(main);
        const btn = el('button', 'btn btn-dark btn-sm', 'Request download');
        btn.type = 'button'; btn.addEventListener('click', () => openModal(doc)); card.appendChild(btn);
        docsList.appendChild(card);
      });
      docsList.querySelectorAll('.reveal').forEach(n => n.classList.add('in-view'));
    } catch (err) {
      docsList.textContent = '';
      docsList.appendChild(el('div', 'empty-state', 'Documents could not be loaded. Please refresh the page or email luxonixstacks@gmail.com.'));
    }

    function renderStatus(data) {
      statusResult.textContent = '';
      statusResult.className = 'status-result show ' + data.status;
      if (data.status === 'pending') {
        statusResult.appendChild(el('h4', '', 'Awaiting managing director approval'));
        statusResult.appendChild(el('p', '', 'Your request for "' + data.document_title + '" is in the review queue. You will receive an email as soon as it is approved or rejected.'));
      } else if (data.status === 'approved') {
        statusResult.appendChild(el('h4', '', 'Approved — ready to download'));
        statusResult.appendChild(el('p', '', 'Your request for "' + data.document_title + '" was approved. Downloads remaining: ' + data.downloads_left + '. Link expires: ' + (data.expires_at ? String(data.expires_at).slice(0, 10) : '—') + '.'));
        const a = el('a', 'btn btn-primary btn-sm', 'Download ' + (data.file_name || 'document'));
        a.href = data.download_url; statusResult.appendChild(a);
      } else if (data.status === 'rejected') {
        statusResult.appendChild(el('h4', '', 'Request not approved'));
        statusResult.appendChild(el('p', '', (data.rejection_reason || 'This request was not approved.') + ' Reference: ' + data.reference));
      } else {
        statusResult.appendChild(el('h4', '', 'Download link expired'));
        statusResult.appendChild(el('p', '', 'This approved link has expired or reached its download limit. Please submit a new request.'));
      }
    }
    async function checkStatus(e) {
      if (e) e.preventDefault();
      const ref = String(document.getElementById('statusReference').value || '').trim();
      const email = String(document.getElementById('statusEmail').value || '').trim();
      if (!ref || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        statusResult.className = 'status-result show rejected'; statusResult.textContent = 'Please enter your reference number and the email used for the request.';
        return;
      }
      const old = statusBtn.textContent; statusBtn.disabled = true; statusBtn.textContent = 'Checking…';
      try {
        const res = await fetch('/api/download-requests/status?reference=' + encodeURIComponent(ref) + '&email=' + encodeURIComponent(email), { headers: { Accept: 'application/json' } });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'No request was found for that reference and email.');
        renderStatus(data);
      } catch (err) {
        statusResult.className = 'status-result show rejected'; statusResult.textContent = err.message || 'We could not check that request. Please try again.';
      } finally { statusBtn.disabled = false; statusBtn.textContent = old; }
    }
    statusForm.addEventListener('submit', checkStatus);

    requestForm.addEventListener('submit', async e => {
      e.preventDefault();
      requestStatus.className = 'form-status'; requestStatus.textContent = '';
      const payload = Object.fromEntries(new FormData(requestForm).entries());
      if (String(payload.name || '').trim().length < 2) { requestStatus.className = 'form-status show error'; requestStatus.textContent = 'Please enter your full name.'; return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(payload.email || '').trim())) { requestStatus.className = 'form-status show error'; requestStatus.textContent = 'Please enter a valid email address.'; return; }
      if (String(payload.purpose || '').trim().length < 5) { requestStatus.className = 'form-status show error'; requestStatus.textContent = 'Please state the purpose of your download request.'; return; }
      const old = requestSubmit.textContent; requestSubmit.disabled = true; requestSubmit.textContent = 'Submitting…';
      try {
        const data = await api('/api/download-requests', { method: 'POST', body: payload });
        requestStatus.className = 'form-status show success';
        requestStatus.textContent = 'Request submitted. Your reference is ' + data.reference + '. You will receive an email once a managing director reviews it.';
        toast('Request submitted: ' + data.reference, 'success');
        document.getElementById('statusReference').value = data.reference;
        document.getElementById('statusEmail').value = payload.email;
        setTimeout(() => { closeModal(); checkStatus(); document.getElementById('statusCard').scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 700);
      } catch (err) {
        requestStatus.className = 'form-status show error'; requestStatus.textContent = err.message || 'We could not submit your request. Please try again.';
      } finally { requestSubmit.disabled = false; requestSubmit.textContent = old; }
    });

    const params = new URLSearchParams(location.search);
    const ref = params.get('reference'); const email = params.get('email');
    if (ref && email) {
      document.getElementById('statusReference').value = ref;
      document.getElementById('statusEmail').value = email;
      checkStatus();
    }
  });
})();
