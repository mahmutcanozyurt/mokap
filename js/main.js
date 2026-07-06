// ===== MOKAP Temizlik — main.js (tüm sayfalarda ortak) =====

// ---- Mobil menü ----
const navToggle = document.getElementById('navToggle');
const nav = document.getElementById('nav');

if (navToggle && nav) {
  navToggle.addEventListener('click', () => {
    nav.classList.toggle('is-open');
  });
  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => nav.classList.remove('is-open'));
  });
}

// ---- Reveal-on-scroll (motion 3/10 — subtle) ----
const revealEls = document.querySelectorAll('.reveal');
if (revealEls.length && 'IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealEls.forEach((el) => revealObserver.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add('is-visible'));
}

// ---- Sayaç animasyonu (ana sayfa hero istatistikleri) ----
const counters = document.querySelectorAll('[data-count]');
if (counters.length) {
  const animateCounter = (el) => {
    const target = parseInt(el.dataset.count, 10);
    const duration = 1400;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
      el.textContent = Math.round(target * eased);
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        counterObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  counters.forEach((c) => counterObserver.observe(c));
}

// ---- Teklif formu, tek sayfa (teklif.html) ----
const form = document.getElementById('quoteForm');
if (form) {
  const successBox = document.getElementById('quoteSuccess');
  const serviceError = document.getElementById('serviceError');

  function validateForm() {
    let valid = true;

    form.querySelectorAll('input[required], select[required]').forEach((field) => {
      let fieldValid;
      if (field.type === 'radio') {
        fieldValid = !!form.querySelector(`input[name="${field.name}"]:checked`);
      } else if (field.type === 'checkbox') {
        fieldValid = field.checked;
      } else {
        fieldValid = field.value.trim() !== '';
      }
      field.classList.toggle('is-invalid', !fieldValid);
      if (!fieldValid) valid = false;
    });

    // En az bir hizmet seçilmeli
    const anyService = form.querySelector('input[name="hizmet"]:checked');
    if (serviceError) serviceError.style.display = anyService ? 'none' : 'block';
    if (!anyService) valid = false;

    if (!valid) {
      const firstInvalid = form.querySelector('.is-invalid') || serviceError;
      if (firstInvalid) firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    return valid;
  }

  // Hizmet sayfasından "Teklif Al" ile gelindiyse (?hizmet=...) ilgili hizmeti işaretle
  const preselected = new URLSearchParams(window.location.search).get('hizmet');
  if (preselected) {
    const match = form.querySelector(`input[name="hizmet"][value="${CSS.escape(preselected)}"]`);
    if (match) match.checked = true;
  }

  const WHATSAPP_NUMBER = '905473255555';

  function buildWhatsAppUrl(data) {
    const lines = [
      'Merhaba, web sitenizden teklif talebi gönderiyorum:',
      '',
      `Ad Soyad: ${data.adSoyad || '-'}`,
      `Telefon: ${data.telefon || '-'}`,
      `Bölge: ${data.bolge || '-'}`,
      `Mekân: ${data.mekanTipi || '-'} (${data.buyukluk || '-'})`,
      `Hizmetler: ${(data.hizmetler || []).join(', ') || '-'}`,
    ];
    if (data.notlar) lines.push(`Not: ${data.notlar}`);
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
  }

  function showFormError(message, waUrl) {
    let box = document.getElementById('quoteSubmitError');
    if (!box) {
      box = document.createElement('div');
      box.id = 'quoteSubmitError';
      box.style.cssText = 'margin-top:1rem;padding:1rem 1.25rem;border:1.5px solid var(--color-destructive);border-radius:12px;background:#FDECEC;color:#B91C1C;font-size:0.95rem';
      form.appendChild(box);
    }
    box.innerHTML = `${message}<br><a href="${waUrl}" target="_blank" rel="noopener" class="btn btn--primary btn--sm" style="margin-top:0.75rem">Talebi WhatsApp'tan Gönder</a>`;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const data = Object.fromEntries(new FormData(form).entries());
    data.hizmetler = [...form.querySelectorAll('input[name="hizmet"]:checked')].map((i) => i.value);
    delete data.hizmet; // hizmetler dizisi varken tekil checkbox değeri gereksiz
    delete data.kvkk;   // onay kutusunun "on" değerinin veritabanında yeri yok (form zaten required ile zorluyor)
    const waUrl = buildWhatsAppUrl(data);

    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Gönderiliyor…'; }

    try {
      const [{ db }, { collection, addDoc, serverTimestamp, doc, updateDoc, increment }] = await Promise.all([
        import('./firebase-init.js'),
        import('https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js'),
      ]);
      data.tarih = serverTimestamp();
      data.status = 'yeni';
      await addDoc(collection(db, 'teklifler'), data);

      // Yeni talep = "devam eden hizmet" — ana sayfa sayacını otomatik artır (kritik değil, başarısız olursa formu etkilemez)
      updateDoc(doc(db, 'ayarlar', 'istatistikler'), { devamEdenHizmetler: increment(1) }).catch((err) => {
        console.error('İstatistik sayacı güncellenemedi:', err);
      });

      form.querySelectorAll('.form-section, button[type="submit"]').forEach((el) => { el.hidden = true; });
      const errBox = document.getElementById('quoteSubmitError');
      if (errBox) errBox.remove();
      if (successBox) {
        successBox.hidden = false;
        // Başarı ekranına "WhatsApp'tan da ilet" butonu ekle (talep özeti hazır mesaj olarak)
        if (!document.getElementById('quoteWaBtn')) {
          const waBtn = document.createElement('a');
          waBtn.id = 'quoteWaBtn';
          waBtn.href = waUrl;
          waBtn.target = '_blank';
          waBtn.rel = 'noopener';
          waBtn.className = 'btn btn--dark';
          waBtn.style.marginTop = '1.25rem';
          waBtn.textContent = 'Talebi WhatsApp\'tan da İlet';
          successBox.appendChild(waBtn);
        }
        // Aynı anda WhatsApp sohbetini hazır mesajla açmayı dene (tarayıcı engellerse buton kalır)
        window.open(waUrl, '_blank', 'noopener');
      }
    } catch (err) {
      console.error('Teklif gönderilemedi:', err);
      showFormError('Teklif kaydedilirken bir sorun oluştu. Talebinizi tek tıkla WhatsApp\'tan iletebilirsiniz:', waUrl);
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Teklif İste'; }
    }
  });
}
