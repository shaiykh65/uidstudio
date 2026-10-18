(() => {
  // Mark that this script actually initialised. The inline <head> snippet drops
  // the `js` animation gate again if this never runs, so a missing or broken
  // site.js can never leave the page's content permanently hidden.
  document.documentElement.setAttribute('data-uid-booted', '');

  const doc = document;
  const body = doc.body;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const transition = doc.createElement('div');
  transition.className = 'transition-screen';
  transition.setAttribute('aria-hidden', 'true');
  transition.innerHTML = '<span></span><span></span><span></span><span></span><span></span>';
  body.appendChild(transition);

  // Reveal the masked headlines. The double rAF lets the off-screen start state
  // paint before the transition runs, but rAF is suspended while the tab is
  // hidden/backgrounded (and can be throttled), which would leave the headline
  // of every page stuck outside its mask — i.e. invisible. The load,
  // visibilitychange and timeout fallbacks guarantee it always reveals.
  const markReady = () => body.classList.add('is-ready');
  requestAnimationFrame(() => requestAnimationFrame(markReady));
  window.addEventListener('load', markReady, { once: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) markReady(); });
  window.setTimeout(markReady, 2500);
  // Last-resort guarantee: if the transition never advanced (a suspended render
  // loop), snap the headline to its final position so it can never stay hidden.
  window.setTimeout(() => body.classList.add('is-settled'), 4000);

  const currentSection = body.dataset.section || body.dataset.page;
  doc.querySelectorAll('.site-nav a').forEach((link) => {
    if (link.dataset.nav === currentSection) link.setAttribute('aria-current', 'page');
  });

  const toggle = doc.querySelector('.menu-toggle');
  const nav = doc.querySelector('.site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const nextOpen = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(nextOpen));
      nav.classList.toggle('is-open', nextOpen);
      body.style.overflow = nextOpen ? 'hidden' : '';
    });
  }

  doc.querySelectorAll('[data-year]').forEach((node) => {
    node.textContent = new Date().getFullYear();
  });

  doc.querySelectorAll('[data-split]').forEach((node) => {
    const text = node.textContent.trim();
    node.setAttribute('aria-label', text);
    node.classList.add('split-text');
    node.innerHTML = text.split(/\s+/).map((word) => `<span class="word" aria-hidden="true"><span>${word}</span></span>`).join(' ');
  });

  const reveals = doc.querySelectorAll('[data-reveal], .teaser, .project-row, .gallery-item, .render-card');
  // Reveal anything already on screen, without touching what is still below the
  // fold (so the scroll-in effect is preserved). Used as a safety net because
  // IntersectionObserver callbacks only fire while the page is being rendered.
  const revealInView = () => {
    reveals.forEach((node) => {
      const box = node.getBoundingClientRect();
      if (box.top < window.innerHeight && box.bottom > 0) node.classList.add('is-visible');
    });
  };
  if ('IntersectionObserver' in window && !reducedMotion) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.06 });
    reveals.forEach((node) => observer.observe(node));
    window.addEventListener('load', revealInView, { once: true });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) revealInView(); });
  } else {
    reveals.forEach((node) => node.classList.add('is-visible'));
  }

  const progress = doc.querySelector('.project-progress');
  if (progress) {
    const updateProgress = () => {
      const max = doc.documentElement.scrollHeight - window.innerHeight;
      progress.style.setProperty('--progress', `${max > 0 ? Math.min(100, window.scrollY / max * 100) : 0}%`);
    };
    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
  }

  const zoomTargets = doc.querySelectorAll('[data-zoom]');
  if (zoomTargets.length) {
    const lightbox = doc.createElement('div');
    lightbox.className = 'lightbox';
    lightbox.setAttribute('role', 'dialog');
    lightbox.setAttribute('aria-modal', 'true');
    lightbox.setAttribute('aria-label', 'Image preview');
    lightbox.innerHTML = '<button class="lightbox__close" type="button" aria-label="Close image">×</button><img alt=""><div class="lightbox__caption"></div>';
    body.appendChild(lightbox);

    const image = lightbox.querySelector('img');
    const caption = lightbox.querySelector('.lightbox__caption');
    const close = lightbox.querySelector('.lightbox__close');

    const closeLightbox = () => {
      lightbox.classList.remove('is-open');
      body.style.overflow = '';
    };

    zoomTargets.forEach((target) => {
      target.addEventListener('click', () => {
        const source = target.querySelector('img') || target.closest('.gallery-item, .render-card')?.querySelector('img');
        if (!source) return;
        image.src = source.currentSrc || source.src;
        image.alt = source.alt;
        caption.textContent = source.dataset.caption || source.alt;
        lightbox.classList.add('is-open');
        body.style.overflow = 'hidden';
        close.focus();
      });
    });

    close.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (event) => {
      if (event.target === lightbox) closeLightbox();
    });
    doc.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && lightbox.classList.contains('is-open')) closeLightbox();
    });
  }

  const form = doc.querySelector('[data-inquiry]');
  if (form) {
    const INQUIRY_EMAIL = 'umutidil@icloud.com';
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const name = data.get('name') || '—';
      const summary = [
        'UID Studio — Project Inquiry',
        `Name: ${name}`,
        `Project type: ${data.get('type') || '—'}`,
        `Timeline: ${data.get('timeline') || '—'}`,
        `Brief: ${data.get('brief') || '—'}`
      ].join('\n');
      // A mailto body wants CRLF line breaks (RFC 6068) or some clients run the
      // lines together; the clipboard copy keeps plain \n.
      const mailBody = summary.replace(/\n/g, '\r\n');
      const status = form.querySelector('.form-status');

      // This is a static site, so mailto: is the only way to actually send
      // anything — hand the inquiry to the visitor's mail app pre-filled.
      // Triggered before any await so it stays inside the user-activation window.
      const mailto = `mailto:${INQUIRY_EMAIL}?subject=${encodeURIComponent(`Project inquiry — ${name}`)}&body=${encodeURIComponent(mailBody)}`;
      const launcher = doc.createElement('a');
      launcher.href = mailto;
      launcher.setAttribute('aria-hidden', 'true');
      launcher.style.cssText = 'position:fixed;left:-9999px;width:1px;height:1px;';
      body.appendChild(launcher);
      launcher.click();
      launcher.remove();

      // Also copy, so visitors on webmail (no mail app installed) can paste the
      // inquiry anywhere. Clipboard access needs a secure context (https/localhost).
      try {
        await navigator.clipboard.writeText(summary);
        status.textContent = `Opening your mail app — the inquiry is also copied to your clipboard (${INQUIRY_EMAIL}).`;
      } catch {
        status.textContent = `Opening your mail app. If nothing happens, email ${INQUIRY_EMAIL} with the details above.`;
      }
    });
  }

  const isPlainLeftClick = (event) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
  doc.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link || !isPlainLeftClick(event) || reducedMotion) return;
    if (link.target === '_blank' || link.hasAttribute('download')) return;
    const url = new URL(link.href, window.location.href);
    if (url.origin !== window.location.origin || url.protocol === 'mailto:' || url.protocol === 'tel:') return;
    if (url.pathname === window.location.pathname && url.hash) return;
    event.preventDefault();
    body.classList.add('is-leaving');
    window.setTimeout(() => { window.location.href = url.href; }, 760);
  });
})();
