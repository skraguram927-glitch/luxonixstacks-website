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
  function renderDetails(cert) {
    const box = $('internshipResult');
    if (!box) return;
    const rows = [
      ['Candidate name', cert.candidate_name],
      ['Certificate number', cert.certificate_number],
      ['Internship / programme', cert.program],
      ['Start date', cert.start_date || '—'],
      ['End date', cert.end_date || '—'],
      ['Issued on', cert.issued_on || '—'],
      ['Status', cert.status],
      ['Issued by', cert.organisation || 'Luxonixstacks LLP'],
      ['Registered email', cert.email_masked || '']
    ];
    box.className = 'verify-result show success';
    let html = '<div class="vr-head">OTP verified — certificate is valid</div>';
    html += '<div class="vr-title">' + esc(cert.candidate_name) + '</div><div class="vr-meta">';
    rows.forEach(r => { html += '<div><b>' + esc(r[0]) + ':</b> ' + esc(r[1]) + '</div>'; });
    html += '</div>';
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
    let lastNumber = '';

    async function requestOtp() {
      const number = String(numberInput.value || '').trim().toUpperCase();
      if (!number) { showError('Please enter the internship certificate number.'); return; }
      clearError();
      requestBtn.disabled = true; const old = requestBtn.textContent; requestBtn.textContent = 'Sending OTP…';
      try {
        const data = await post('/api/internship-certificates/request-otp', { certificate_number: number });
        lastNumber = number;
        otpBox.hidden = false;
        masked.textContent = 'OTP sent to registered email ' + (data.masked_email || '******') + '. Enter the 6-digit OTP to continue.';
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
        const data = await post('/api/internship-certificates/verify-otp', { certificate_number: lastNumber || String(numberInput.value || '').trim().toUpperCase(), otp });
        renderDetails(data.certificate || {});
      } catch (err) {
        showError(err.message || 'OTP verification failed. Please try again.');
      } finally { verifyBtn.disabled = false; verifyBtn.textContent = old; }
    });
  });
})();
