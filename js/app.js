(() => {
  'use strict';

  /* ------------------------------------------------------------------
     Dark / Light mode toggle (persisted in localStorage)
  ------------------------------------------------------------------ */
  const THEME_KEY = 'finomo-theme';
  const root = document.documentElement;
  const themeToggleBtn = document.getElementById('theme-toggle');
  const coin = themeToggleBtn.querySelector('.coin');

  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const savedTheme = localStorage.getItem(THEME_KEY);
  const initialTheme = savedTheme || (prefersDark ? 'dark' : 'light');

  applyTheme(initialTheme, true);

  themeToggleBtn.addEventListener('click', () => {
    const current = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';

    const switchTheme = () => {
      applyTheme(next);
      localStorage.setItem(THEME_KEY, next);
    };

    if (!document.startViewTransition) {
      switchTheme();
      return;
    }

    const rect = themeToggleBtn.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = document.startViewTransition(switchTheme);

    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${maxRadius}px at ${x}px ${y}px)`
          ]
        },
        {
          duration: 650,
          easing: 'ease-in-out',
          pseudoElement: '::view-transition-new(root)'
        }
      );
    });
  });

  function applyTheme(theme, skipAnimation) {
    if (skipAnimation) coin.style.transition = 'none';

    if (theme === 'dark') {
      root.setAttribute('data-theme', 'dark');
      coin.classList.add('is-flipped');
    } else {
      root.removeAttribute('data-theme');
      coin.classList.remove('is-flipped');
    }

    if (skipAnimation) {
      requestAnimationFrame(() => { coin.style.transition = ''; });
    }
  }

  /* ------------------------------------------------------------------
     Scroll reveal animations via Intersection Observer
  ------------------------------------------------------------------ */
  const revealEls = document.querySelectorAll('.reveal');

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

  revealEls.forEach((el) => revealObserver.observe(el));

  /* ------------------------------------------------------------------
     Header 
  ------------------------------------------------------------------ */
  const introSection = document.querySelector('.intro');
  const headerStatus = document.getElementById('header-status');

  if (introSection && headerStatus) {
    const introObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        headerStatus.classList.toggle('is-visible', !entry.isIntersecting);
      });
    }, { threshold: 0 });

    introObserver.observe(introSection);
  }

  /* ------------------------------------------------------------------
     Trend line drawing animation
  ------------------------------------------------------------------ */
  const trendPath = document.querySelector('.intro__trend path');
  if (trendPath) {
    const pathLength = trendPath.getTotalLength();
    trendPath.style.strokeDasharray = pathLength;
    trendPath.style.strokeDashoffset = pathLength;
  }

  /* ------------------------------------------------------------------
    HERO Mockup
  ------------------------------------------------------------------ */
  const donut = document.querySelector('.donut');

  if (donut) {
    const CIRCUMFERENCE = 2 * Math.PI * 50;
    const legendItems = document.querySelectorAll('.mockup__legend b');
    let animated = false;

    const chartObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && !animated) {
          animated = true;
          animateDonut();
          animateCounters();
          observer.disconnect();
        }
      });
    }, { threshold: 0.4 });

    chartObserver.observe(donut);

    function animateDonut() {
      let offsetAccumulated = 0;
      legendItems.forEach((item, index) => {
        const percent = Number(item.dataset.count);
        const seg = donut.querySelector(`.donut__seg[data-seg="${index + 1}"]`);
        const segLength = (percent / 100) * CIRCUMFERENCE;
        seg.style.strokeDasharray = `${segLength} ${CIRCUMFERENCE}`;
        seg.style.strokeDashoffset = -offsetAccumulated;
        offsetAccumulated += segLength;
      });
    }

    function animateCounters() {
      legendItems.forEach((item) => {
        const target = Number(item.dataset.count);
        const duration = 900;
        const start = performance.now();

        function tick(now) {
          const progress = Math.min((now - start) / duration, 1);
          item.textContent = `${Math.round(progress * target)}%`;
          if (progress < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
    }
  }

  /* ------------------------------------------------------------------
     Target audience tabs
  ------------------------------------------------------------------ */
  const tabButtons = document.querySelectorAll('.tabs__btn');
  const tabPanels = document.querySelectorAll('.tabs__panel');

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-tab');

      tabButtons.forEach((b) => {
        b.classList.remove('is-active');
        b.setAttribute('aria-selected', 'false');
      });
      tabPanels.forEach((panel) => panel.classList.remove('is-active'));

      btn.classList.add('is-active');
      btn.setAttribute('aria-selected', 'true');
      document.getElementById(target).classList.add('is-active');
    });
  });

  /* ------------------------------------------------------------------
     "Haberdar Ol" modal + Google Sheets submission
  ------------------------------------------------------------------ */
  const GOOGLE_SHEETS_WEB_APP_URL = window.GOOGLE_SHEETS_WEB_APP_URL || 'PASTE_YOUR_APPS_SCRIPT_URL_HERE';

  const notifyModal = document.getElementById('notify-modal');
  const notifyForm = document.getElementById('notify-form');
  const notifyEmailInput = document.getElementById('notify-email');
  const notifyHoneypot = document.getElementById('notify-company');
  const notifyMessage = document.getElementById('notify-message');
  const notifyButtons = document.querySelectorAll('.btn-notify:not(.notify-form__submit)');

  if (notifyModal && notifyForm) {
    notifyButtons.forEach((btn) => {
      btn.addEventListener('click', openNotifyModal);
    });

    notifyModal.querySelectorAll('[data-modal-close]').forEach((el) => {
      el.addEventListener('click', closeNotifyModal);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && notifyModal.classList.contains('is-open')) {
        closeNotifyModal();
      }
    });

    notifyForm.addEventListener('submit', handleNotifySubmit);
  }

  function openNotifyModal() {
    notifyModal.classList.add('is-open');
    notifyModal.setAttribute('aria-hidden', 'false');
    notifyMessage.textContent = '';
    notifyMessage.className = 'notify-form__message';
    notifyEmailInput.value = '';
    notifyEmailInput.focus();
  }

  function closeNotifyModal() {
    notifyModal.classList.remove('is-open');
    notifyModal.setAttribute('aria-hidden', 'true');
  }

  function handleNotifySubmit(e) {
    e.preventDefault();

    // Honeypot: gerçek kullanıcılar bu alanı göremez/dolduramaz, botlar genelde doldurur.
    if (notifyHoneypot && notifyHoneypot.value) {
      showNotifyMessage('Teşekkürler! Yayına girdiğimizde haberin olacak.', 'success');
      notifyForm.reset();
      return;
    }

    const email = notifyEmailInput.value.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
      showNotifyMessage('Lütfen geçerli bir e-posta adresi girin.', 'error');
      return;
    }

    if (GOOGLE_SHEETS_WEB_APP_URL.includes('PASTE_YOUR')) {
      showNotifyMessage('Kayıt sistemi henüz bağlanmadı.', 'error');
      return;
    }

    const submitBtn = notifyForm.querySelector('.notify-form__submit');
    submitBtn.disabled = true;
    showNotifyMessage('Gönderiliyor...', '');

    fetch(GOOGLE_SHEETS_WEB_APP_URL, {
      method: 'POST',
      mode: 'no-cors',
      body: new URLSearchParams({ email })
    })
      .then(() => {
        showNotifyMessage('Teşekkürler! Yayına girdiğimizde haberin olacak.', 'success');
        notifyForm.reset();
      })
      .catch(() => {
        showNotifyMessage('Bir şeyler ters gitti, lütfen tekrar dene.', 'error');
      })
      .finally(() => {
        submitBtn.disabled = false;
      });
  }

  function showNotifyMessage(text, type) {
    notifyMessage.textContent = text;
    notifyMessage.className = 'notify-form__message' + (type ? ` notify-form__message--${type}` : '');
  }
})();
