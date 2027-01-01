(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function showError(msg) {
    const box = $('internshipResult');
    if (!box) return;
    box.className = 'verify-result show error';
    box.innerHTML = '<div class="vr-head">Verification unsuccessful</div><div class="vr-meta">' + esc(msg) + '</div>';
  }
  function clearError() {
    const box = $('internshipResult');
    if (box) { box.className = 'verify-result'; box.innerHTML = ''; }
  }
  function renderDetails(cert, data) {
    const box = $('internshipResult');
    if (!box) return;
    const rows = [
      ['Candidate name', cert.candidate_name],
      ['Reference number', cert.reference_number],
      ['Internship / programme', cert.program],
      ['Start date', cert.start_date || '—'],
      ['End date', cert.end_date || '—'],
      ['Issued on', cert.issued_on || '—'],
      ['Status', cert.status],
      ['Issued by', cert.organisation || 'Luxonixstacks LLP'],
      ['Registered email', cert.email_masked || '']
    ];
    const eligible = !(data && data.eligible === false);
    box.className = 'verify-result show ' + (eligible ? 'success' : 'error');
    let html = '<div class="vr-head">' + (eligible ? 'OTP verified — certificate is released' : 'OTP verified — certificate not yet released') + '</div>';
    html += '<div class="vr-title">' + esc(cert.candidate_name) + '</div><div class="vr-meta">';
    rows.forEach(r => { html += '<div><b>' + esc(r[0]) + ':</b> ' + esc(r[1]) + '</div>'; });
    html += '</div>';
    if (!eligible) {
      const status = data.approval_status ? String(data.approval_status).replace(/_/g, ' ') : 'pending';
      html += '<div class="vr-locked" style="margin-top:12px;padding:12px;border-radius:10px;background:#fff7ed;border:1px solid #fed7aa;color:#7c2d12;font-size:13.5px;line-height:1.6">';
      html += '<div><b>Status:</b> ' + esc(status) + '</div>';
      if (data.available_at) html += '<div><b>Expected availability:</b> ' + esc(data.available_at) + '</div>';
      html += '<div>' + esc(data.eligibility_message || data.message || 'This certificate is pending MD approval or 24 hours after internship completion.') + '</div>';
      html += '</div>';
      box.innerHTML = html;
      return;
    }
    const links = (data && data.download_links) || {};
    if (links.certificate || links.offer_letter) {
      html += '<div class="vr-downloads" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">';
      if (links.certificate) html += '<a class="btn btn-primary btn-sm" href="' + esc(links.certificate) + '" download>Download certificate</a>';
      if (links.offer_letter) html += '<a class="btn btn-outline-dark btn-sm" href="' + esc(links.offer_letter) + '" download>Download offer letter</a>';
      html += '</div>';
    }
    if (data && data.already_emailed) {
      html += '<div class="vr-email-note" style="margin-top:10px;font-size:12.5px;color:#166534">Certificate already emailed' + (cert.email_masked ? ' to ' + esc(cert.email_masked) : '') + '.</div>';
    } else if (data && data.email_message) {
      html += '<div class="vr-email-note" style="margin-top:10px;font-size:12.5px;color:#4b5d76">' + esc(data.email_message) + '</div>';
    }
    box.innerHTML = html;
  }
  async function post(path, payload) {
    const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) });
    let data = null; try { data = await res.json(); } catch (e) {}
    if (!res.ok || !data || data.ok === false) throw new Error((data && (data.error || data.message)) || 'Something went wrong. Please try again.');
    return data;
  }
  document.addEventListener('DOMContentLoaded', () => {
    const form = $('internshipForm');
    if (!form) return;
    const numberInput = $('internshipNumber');
    const requestBtn = $('internshipRequestBtn');
    const otpBox = $('internshipOtpBox');
    const masked = $('internshipMasked');
    const demoNote = $('internshipDemoNote');
    const otpForm = $('internshipOtpForm');
    const otpInput = $('internshipOtp');
    const verifyBtn = $('internshipVerifyBtn');
    const resendBtn = $('internshipResendBtn');
    let lastCertificateNumber = '';
    let lastIdentifier = '';

    function identifierPayload(value) {
      const v = String(value || '').trim();
      if (v.includes('@')) return { email: v.toLowerCase() };
      if (/^LSISR/i.test(v)) return { reference_number: v.toUpperCase() };
      return { certificate_number: v.toUpperCase() };
    }

    async function requestOtp() {
      const raw = String(numberInput.value || '').trim();
      if (!raw) { showError('Please enter your reference number or registered email address.'); return; }
      clearError();
      requestBtn.disabled = true; const old = requestBtn.textContent; requestBtn.textContent = 'Sending OTP…';
      try {
        const data = await post('/api/internship-certificates/request-otp', identifierPayload(raw));
        lastIdentifier = raw;
        lastCertificateNumber = data.certificate_number || (/^LSISR/i.test(raw) || raw.includes('@') ? '' : raw.toUpperCase());
        otpBox.hidden = false;
        const refText = data.reference_number ? ' for ' + data.reference_number : '';
        masked.textContent = 'OTP sent to registered email ' + (data.masked_email || '******') + refText + '. Enter the 6-digit OTP to continue.';
        if (data.demo && data.demo_otp) {
          demoNote.textContent = 'Demo OTP (email delivery not configured): ' + data.demo_otp;
        } else {
          demoNote.textContent = 'Email sent via ' + (data.provider || 'email service') + '.';
        }
        otpInput.value = '';
        otpInput.focus();
      } catch (err) {
        showError(err.message || 'Could not send OTP. Please try again.');
      } finally { requestBtn.disabled = false; requestBtn.textContent = old; }
    }

    form.addEventListener('submit', e => { e.preventDefault(); requestOtp(); });
    resendBtn.addEventListener('click', () => { if (numberInput.value.trim()) requestOtp(); });
    otpForm.addEventListener('submit', async e => {
      e.preventDefault();
      const otp = String(otpInput.value || '').trim();
      if (!/^[0-9]{6}$/.test(otp)) { showError('Please enter the 6-digit OTP.'); return; }
      verifyBtn.disabled = true; const old = verifyBtn.textContent; verifyBtn.textContent = 'Verifying…';
      try {
        const fallback = lastCertificateNumber || String(numberInput.value || '').trim();
        const payload = Object.assign(identifierPayload(fallback || lastIdentifier), { otp });
        const data = await post('/api/internship-certificates/verify-otp', payload);
        renderDetails(data.certificate || {}, data);
      } catch (err) {
        showError(err.message || 'OTP verification failed. Please try again.');
      } finally { verifyBtn.disabled = false; verifyBtn.textContent = old; }
    });
  });
})();
