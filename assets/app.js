// Basic form handling: client-side validation and success alert display
(function () {
  const form = document.getElementById('jobAlertForm');
  const successArea = document.getElementById('successArea');
  const addQualificationBtn = document.getElementById('addQualificationBtn');
  const qualificationsGroup = document.getElementById('qualificationsGroup');
  const responseArea = document.getElementById('responseArea');

  // Reveal on scroll
  const revealItems = document.querySelectorAll('.reveal');
  if (revealItems.length) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('show');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });

    revealItems.forEach((el) => observer.observe(el));
  }

  if (!form) return;

  // Add more qualification inputs dynamically
  if (addQualificationBtn && qualificationsGroup) {
    addQualificationBtn.addEventListener('click', function () {
      const group = document.createElement('div');
      group.className = 'input-group input-group-lg';

      const span = document.createElement('span');
      span.className = 'input-group-text';
      span.innerHTML = '<i class="bi bi-mortarboard"></i>';

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'form-control';
      input.name = 'qualifications[]';
      input.placeholder = 'Add another qualification';

      group.appendChild(span);
      group.appendChild(input);
      qualificationsGroup.appendChild(group);
    });
  }

  // Simple health check on load (optional, logs to console)
  (async () => {
    try {
      const API_BASE = (window.location.protocol === 'file:' || !/localhost:3000$/i.test(location.host))
        ? 'http://localhost:3000'
        : '';
      const resp = await fetch(`${API_BASE}/api/health`, { cache: 'no-store' });
      // eslint-disable-next-line no-console
      console.log('API health:', resp.ok ? 'OK' : resp.status);
    } catch (e) {
      // eslint-disable-next-line no-console
      console.warn('API health check failed:', e?.message || e);
    }
  })();

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    event.stopPropagation();

    // Bootstrap validation styling
    form.classList.add('was-validated');

    if (!form.checkValidity()) {
      return;
    }

    // Collect form data
    const jobTitle = document.getElementById('jobTitle')?.value?.trim() || '';
    const location = document.getElementById('location')?.value?.trim() || '';
    const experience = document.getElementById('experience')?.value?.trim() || '';
    const keywords = document.getElementById('keywords')?.value?.trim() || '';
    const telegramId = document.getElementById('telegramId')?.value?.trim() || '';
    const qualifications = Array.from(document.querySelectorAll('input[name="qualifications[]"]'))
      .map(i => i.value.trim())
      .filter(Boolean);

    // Determine API base (supports opening index.html via file://)
    const API_BASE = (window.location.protocol === 'file:' || !/localhost:3000$/i.test(location.host))
      ? 'http://localhost:3000'
      : '';

    // Call backend API
    try {
      // Timeout-safe fetch
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);

      const res = await fetch(`${API_BASE}/api/job-alert`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobTitle, location, experience, keywords, telegramId, qualifications }),
        signal: controller.signal
      });
      clearTimeout(timeout);
      // Safely parse response (JSON or text)
      const contentType = res.headers.get('content-type') || '';
      let data;
      if (contentType.includes('application/json')) {
        data = await res.json();
      } else {
        const text = await res.text();
        data = { success: res.ok, message: text || '' };
      }

      if (responseArea) {
        const alertBox = responseArea.querySelector('.alert');
        responseArea.classList.remove('d-none');
        if (res.ok && data.success) {
          alertBox.className = 'alert alert-success';
          alertBox.textContent = data.message || 'Job alert created successfully!';
          // Also show the top success message animation
          if (successArea) {
            successArea.classList.remove('d-none');
            const alertEl = successArea.querySelector('.alert');
            if (alertEl) {
              alertEl.classList.remove('success-pop');
              void alertEl.offsetWidth;
              alertEl.classList.add('success-pop');
            }
          }
        } else {
          alertBox.className = 'alert alert-danger';
          alertBox.textContent = data.message || `Request failed (${res.status}).`;
        }
        responseArea.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } catch (e) {
      if (responseArea) {
        const alertBox = responseArea.querySelector('.alert');
        responseArea.classList.remove('d-none');
        alertBox.className = 'alert alert-danger';
        alertBox.textContent = `Network error: ${e?.name === 'AbortError' ? 'Request timed out' : (e?.message || 'Please try again')}`;
      }
    }
  });
})();


