(() => {
  // Mark that this script actually initialised. The inline <head> snippet drops
  // the `js` animation gate again if this never runs, so a missing or broken
  // site.js can never leave the page's content permanently hidden.
  document.documentElement.setAttribute('data-uid-booted', '');

  const doc = document;
  const body = doc.body;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Every word the script itself writes, in the two languages the site ships.
  // The language is declared by the document (`<html lang>`) and by the address,
  // never guessed from the browser and never stored: the URL decides which file
  // you are reading. Everything else on the page is already in its own HTML.
  const LANG = (doc.documentElement.lang || 'en').toLowerCase().indexOf('tr') === 0 ? 'tr' : 'en';
  const UI = {
    en: {
      menuOpen: 'Open menu',
      menuClose: 'Close menu',
      preview: 'Image preview',
      prevImage: 'Previous image',
      nextImage: 'Next image',
      closeImage: 'Close image',
      swipeGallery: 'Image gallery. Swipe or use the arrow keys to change images.',
      galleryPosition: (current, total) => `Image ${current} of ${total}`,
      types: { all: 'All projects', retail: 'Retail', exhibition: 'Exhibition', workplace: 'Workplace', residential: 'Residential', cgi: 'CGI' },
      orders: { default: 'Curated order', newest: 'Newest first', oldest: 'Oldest first', az: 'Name (A–Z)', za: 'Name (Z–A)' },
      countOne: 'project',
      countMany: 'projects',
      sortLocale: 'en'
    },
    tr: {
      menuOpen: 'Menüyü aç',
      menuClose: 'Menüyü kapat',
      preview: 'Görsel önizleme',
      prevImage: 'Önceki görsel',
      nextImage: 'Sonraki görsel',
      closeImage: 'Görseli kapat',
      swipeGallery: 'Görsel galerisi. Değiştirmek için kaydırın veya ok tuşlarını kullanın.',
      galleryPosition: (current, total) => `Görsel ${current} / ${total}`,
      types: { all: 'Tüm projeler', retail: 'Mağaza ve showroom', exhibition: 'Fuar ve sergileme', workplace: 'Çalışma alanı', residential: 'Konut', cgi: '3B görselleştirme' },
      orders: { default: 'Önerilen sıra', newest: 'Yeniden eskiye', oldest: 'Eskiden yeniye', az: 'Alfabetik (A–Z)', za: 'Alfabetik (Z–A)' },
      countOne: 'proje',
      countMany: 'proje',
      sortLocale: 'tr'
    }
  };
  const T = UI[LANG];

  // The language links carry whatever state the page has: the project index
  // keeps its filter and order in the address, so switching language must not
  // drop the view the visitor is looking at. Read at the moment of the click,
  // because the index rewrites the address without a reload.
  doc.querySelectorAll('.lang-switch a[href]').forEach((link) => {
    const base = link.getAttribute('href').split('#')[0].split('?')[0];
    link.addEventListener('click', () => {
      link.setAttribute('href', base + window.location.search + window.location.hash);
    });
  });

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

  // A document restored from the back/forward cache still carries whatever
  // state it had when it was left: the leaving class would keep the opaque
  // transition panels over it, and an open preview would keep the page locked.
  // Clear both, or the site comes back from Back as a blank screen.
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    body.classList.remove('is-leaving');
    body.classList.add('is-ready', 'is-settled');
    body.style.overflow = '';
    doc.documentElement.classList.remove('is-lightbox-open');
    doc.querySelectorAll('[inert]').forEach((node) => { node.inert = false; });
    // Panels that were open when the page was left are put away too, so the
    // state on return always matches an unlocked page.
    doc.querySelectorAll('.lightbox.is-open').forEach((node) => node.classList.remove('is-open'));
    if (doc.documentElement.classList.contains('is-menu-open')) {
      doc.documentElement.classList.remove('is-menu-open');
      doc.querySelectorAll('.site-nav.is-open').forEach((node) => node.classList.remove('is-open'));
      const menuToggle = doc.querySelector('.menu-toggle');
      if (menuToggle) {
        menuToggle.setAttribute('aria-expanded', 'false');
        menuToggle.setAttribute('aria-label', T.menuOpen);
      }
    }
  });

  const currentSection = body.dataset.section || body.dataset.page;
  doc.querySelectorAll('.site-nav a').forEach((link) => {
    if (link.dataset.nav === currentSection) link.setAttribute('aria-current', 'page');
  });

  const toggle = doc.querySelector('.menu-toggle');
  const nav = doc.querySelector('.site-nav');
  if (toggle && nav) {
    const root = doc.documentElement;
    const desktop = window.matchMedia('(min-width: 901px)');
    const menuBehind = [doc.querySelector('main'), doc.querySelector('.site-footer')].filter(Boolean);
    if (!nav.id) nav.id = 'site-nav';
    toggle.setAttribute('aria-controls', nav.id);

    // One place decides whether the sheet is open: the button state, the panel
    // class, the scroll lock on the document and the focus all move together.
    // Focus is handed to the menu on open (preventScroll, so the page does not
    // jump under the fixed panel) and back to the button on close.
    const setMenu = (open, moveFocus) => {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? T.menuClose : T.menuOpen);
      nav.classList.toggle('is-open', open);
      root.classList.toggle('is-menu-open', open);
      // While the sheet covers the page, the content behind it must not take a
      // tab stop or be read out; the header stays live so the button still works.
      menuBehind.forEach((node) => { if (open) node.setAttribute('inert', ''); else node.removeAttribute('inert'); });
      if (!moveFocus) return;
      if (open) {
        const target = nav.querySelector('a[aria-current="page"]') || nav.querySelector('a');
        if (target) target.focus({ preventScroll: true });
      } else {
        toggle.focus({ preventScroll: true });
      }
    };

    const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-label', isOpen() ? T.menuClose : T.menuOpen);

    toggle.addEventListener('click', () => setMenu(!isOpen(), true));
    nav.addEventListener('click', (event) => { if (event.target.closest('a')) setMenu(false, false); });
    doc.addEventListener('keydown', (event) => { if (event.key === 'Escape' && isOpen()) setMenu(false, true); });

    // A window that grows past the phone breakpoint brings the inline nav back,
    // so the sheet has to let go of the scroll lock as well.
    const closeOnDesktop = () => { if (desktop.matches && isOpen()) setMenu(false, false); };
    if (desktop.addEventListener) desktop.addEventListener('change', closeOnDesktop);
    else if (desktop.addListener) desktop.addListener(closeOnDesktop);
    window.addEventListener('resize', closeOnDesktop, { passive: true });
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

  // Home hero: rotate the opening frame through the studio's work, in the order
  // the images were supplied. Only the first frame ships in the initial payload;
  // the rest are swapped in from data-src once the page has settled, so the
  // first paint never waits on six full-bleed photographs.
  const heroMedia = doc.querySelector('[data-hero-slides]');
  const heroSlides = heroMedia ? Array.from(heroMedia.querySelectorAll('.home-hero__slide')) : [];
  if (heroSlides.length > 1) {
    const HERO_INTERVAL = 2500;
    let heroIndex = 0;
    let heroTimer = null;

    const showHeroSlide = (next) => {
      heroSlides.forEach((slide, i) => {
        const active = i === next;
        slide.classList.toggle('is-active', active);
        // Keep exactly one described image in the accessibility tree. Without
        // JS only the first frame is visible, so the others ship with empty alt.
        slide.alt = active ? (slide.dataset.alt || '') : '';
      });
      heroIndex = next;
    };

    const stopHero = () => {
      if (heroTimer === null) return;
      window.clearInterval(heroTimer);
      heroTimer = null;
    };

    // Only the frame on screen and the one after it are fetched up front; from
    // then on each interval pulls in the one that follows. Priming all eight at
    // once spent close to a megabyte of mobile data on frames the visitor might
    // never reach.
    const loadHeroSlide = (index) => {
      const slide = heroSlides[index];
      if (slide && !slide.hasAttribute('src') && slide.dataset.src) slide.src = slide.dataset.src;
    };

    const startHero = () => {
      if (heroTimer !== null || reducedMotion) return;
      heroTimer = window.setInterval(() => {
        const next = (heroIndex + 1) % heroSlides.length;
        loadHeroSlide(next);
        // Wait for the frame to be decoded rather than fading in a blank slide.
        if (!heroSlides[next].complete) return;
        showHeroSlide(next);
        loadHeroSlide((next + 1) % heroSlides.length);
      }, HERO_INTERVAL);
    };

    const primeHero = () => {
      loadHeroSlide(heroIndex);
      loadHeroSlide((heroIndex + 1) % heroSlides.length);
      startHero();
    };
    if (doc.readyState === 'complete') window.setTimeout(primeHero, 1200);
    else window.addEventListener('load', () => window.setTimeout(primeHero, 1200), { once: true });

    // Never animate what nobody is looking at.
    doc.addEventListener('visibilitychange', () => {
      if (doc.hidden) stopHero();
      else startHero();
    });

    const heroSection = heroMedia.closest('.home-hero');
    if (heroSection) {
      if ('IntersectionObserver' in window) {
        new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) startHero();
            else stopHero();
          });
        }, { threshold: 0.2 }).observe(heroSection);
      }
      // Hover/focus holds the frame so a visitor can actually study it.
      heroSection.addEventListener('mouseenter', stopHero);
      heroSection.addEventListener('mouseleave', startHero);
      heroSection.addEventListener('focusin', stopHero);
      heroSection.addEventListener('focusout', startHero);
    }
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
    lightbox.setAttribute('aria-label', T.preview);
    // Paging only makes sense when the page holds more than one frame.
    const pager = zoomTargets.length > 1
      ? `<button class="lightbox__nav lightbox__nav--prev" type="button" aria-label="${T.prevImage}">‹</button>`
        + `<button class="lightbox__nav lightbox__nav--next" type="button" aria-label="${T.nextImage}">›</button>`
      : '';
    lightbox.innerHTML = `<button class="lightbox__close" type="button" aria-label="${T.closeImage}">×</button>` + pager + '<img alt=""><div class="lightbox__caption"></div>';
    body.appendChild(lightbox);

    const image = lightbox.querySelector('img');
    const caption = lightbox.querySelector('.lightbox__caption');
    const close = lightbox.querySelector('.lightbox__close');
    const prev = lightbox.querySelector('.lightbox__nav--prev');
    const next = lightbox.querySelector('.lightbox__nav--next');
    // DOM order is the gallery order, so stepping walks the project in the
    // order the images were laid out (name-sorted folders included).
    const targets = Array.from(zoomTargets);
    let current = 0;
    let touchOrigin = null;
    let didSwipe = false;
    let suppressClickUntil = 0;
    let multiTouch = false;
    const activePointers = new Set();
    const resetSwipe = () => {
      touchOrigin = null;
      didSwipe = false;
      suppressClickUntil = 0;
      multiTouch = false;
      activePointers.clear();
    };

    const isOpen = () => lightbox.classList.contains('is-open');

    // Read the frame off the page on every change, so a lazy-loaded image opens
    // at the size it was actually fetched at.
    const show = (index) => {
      const target = targets[index];
      const source = target.querySelector('img') || target.closest('.gallery-item, .render-card')?.querySelector('img');
      if (!source) return;
      current = index;
      image.src = source.currentSrc || source.src;
      image.alt = source.alt;
      caption.textContent = source.dataset.caption || source.alt;
    };

    // Wraps around, so the last frame steps forward into the first.
    const step = (delta) => {
      if (!isOpen() || targets.length < 2) return;
      show((current + delta + targets.length) % targets.length);
    };

    // The preview covers the page, so everything behind it leaves the tab order
    // (inert) while it is open, and focus returns to the thumbnail it was opened
    // from. Without this, Tab walked the page underneath a dialog that claims
    // aria-modal, and closing dropped focus on the body.
    let lastFocus = null;
    let held = [];

    const holdBackground = () => {
      held = Array.from(body.children).filter((node) => node !== lightbox && node.tagName !== 'SCRIPT');
      held.forEach((node) => { node.inert = true; });
    };

    const releaseBackground = () => {
      held.forEach((node) => { node.inert = false; });
      held = [];
    };

    const closeLightbox = () => {
      resetSwipe();
      lightbox.classList.remove('is-open');
      doc.documentElement.classList.remove('is-lightbox-open');
      body.style.overflow = '';
      releaseBackground();
      if (lastFocus && doc.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
      lastFocus = null;
    };

    const openLightbox = (index, trigger) => {
      resetSwipe();
      lastFocus = trigger || null;
      show(index);
      lightbox.classList.add('is-open');
      doc.documentElement.classList.add('is-lightbox-open');
      body.style.overflow = 'hidden';
      holdBackground();
      // The dialog is still visibility:hidden in this frame, so focus has to
      // wait for the next one, when it can actually take it.
      window.requestAnimationFrame(() => close.focus({ preventScroll: true }));
    };

    targets.forEach((target, index) => {
      target.addEventListener('click', () => openLightbox(index, target));
    });

    if (prev) prev.addEventListener('click', () => step(-1));
    if (next) next.addEventListener('click', () => step(1));
    close.addEventListener('click', closeLightbox);

    // Swiping pages the preview, the way a phone expects. The flag stops a swiped
    // gesture from also being read as a tap on the backdrop.
    lightbox.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse') return;
      activePointers.add(event.pointerId);
      if (!event.isPrimary || activePointers.size > 1) {
        multiTouch = true;
        touchOrigin = null;
        return;
      }
      didSwipe = false;
      suppressClickUntil = 0;
      touchOrigin = event.target.closest('button') ? null
        : { id: event.pointerId, x: event.clientX, y: event.clientY };
    });
    lightbox.addEventListener('pointerup', (event) => {
      activePointers.delete(event.pointerId);
      const origin = touchOrigin;
      touchOrigin = null;
      const wasMultiTouch = multiTouch;
      if (!activePointers.size) multiTouch = false;
      if (!origin || origin.id !== event.pointerId || wasMultiTouch || !isOpen()) return;
      const dx = event.clientX - origin.x;
      const dy = event.clientY - origin.y;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        didSwipe = true;
        suppressClickUntil = performance.now() + 500;
        step(dx < 0 ? 1 : -1);
      }
    });
    lightbox.addEventListener('pointercancel', (event) => {
      activePointers.delete(event.pointerId);
      touchOrigin = null;
      if (!activePointers.size) multiTouch = false;
    });

    // Consume only the synthetic click following this swipe. A later pointer
    // down (or a keyboard click) is a fresh action and must remain usable.
    lightbox.addEventListener('click', (event) => {
      if (didSwipe && performance.now() <= suppressClickUntil && event.detail !== 0) {
        didSwipe = false;
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);

    lightbox.addEventListener('click', (event) => {
      didSwipe = false;
      if (event.target === lightbox) closeLightbox();
    });
    doc.addEventListener('keydown', (event) => {
      if (!isOpen()) return;
      if (event.key === 'Escape') { closeLightbox(); return; }
      if (event.key === 'ArrowLeft') { event.preventDefault(); step(-1); return; }
      if (event.key === 'ArrowRight') { event.preventDefault(); step(1); }
    });
  }

  // Move the existing figures into a native swipe track on phones. Comment
  // anchors keep their exact desktop positions and all zoom/reveal listeners.
  // Without JavaScript the original vertically arranged gallery still works.
  const phoneGallery = window.matchMedia('(max-width: 640px)');
  doc.querySelectorAll('.case-gallery').forEach((gallery) => {
    const figures = Array.from(gallery.querySelectorAll('.gallery-item'));
    if (figures.length < 2) return;
    const positions = figures.map((figure) => {
      const marker = doc.createComment('gallery-position');
      figure.before(marker);
      return { figure, marker };
    });
    const wrapper = doc.createElement('div');
    wrapper.className = 'mobile-gallery';
    wrapper.hidden = true;
    const track = doc.createElement('div');
    track.className = 'mobile-gallery__track';
    track.tabIndex = 0;
    track.setAttribute('role', 'group');
    track.setAttribute('aria-label', T.swipeGallery);
    const controls = doc.createElement('div');
    controls.className = 'mobile-gallery__controls';
    const previous = doc.createElement('button');
    previous.className = 'mobile-gallery__prev';
    previous.type = 'button';
    previous.textContent = '‹';
    previous.setAttribute('aria-label', T.prevImage);
    const next = doc.createElement('button');
    next.className = 'mobile-gallery__next';
    next.type = 'button';
    next.textContent = '›';
    next.setAttribute('aria-label', T.nextImage);
    const counter = doc.createElement('span');
    counter.className = 'mobile-gallery__count';
    counter.setAttribute('aria-live', 'polite');
    counter.setAttribute('aria-atomic', 'true');
    controls.append(previous, counter, next);
    wrapper.append(track, controls);
    gallery.insertBefore(wrapper, gallery.querySelector('.gallery-row'));
    let active = false;
    let selected = 0;
    let updateFrame = null;
    let gesture = null;
    let afterGesture = null;
    let blockClickUntil = 0;

    const positionOf = (figure) => figure.getBoundingClientRect().left
      - track.getBoundingClientRect().left + track.scrollLeft;
    const update = () => {
      updateFrame = null;
      if (!active || !track.clientWidth) return;
      let closest = Infinity;
      figures.forEach((figure, index) => {
        const distance = Math.abs(positionOf(figure) - track.scrollLeft);
        if (distance < closest) { closest = distance; selected = index; }
      });
      counter.textContent = `${String(selected + 1).padStart(2, '0')} / ${String(figures.length).padStart(2, '0')}`;
      counter.setAttribute('aria-label', T.galleryPosition(selected + 1, figures.length));
      previous.disabled = selected === 0;
      next.disabled = selected === figures.length - 1;
    };
    const queueUpdate = () => {
      if (updateFrame === null) updateFrame = window.requestAnimationFrame(update);
    };
    const goTo = (index, animate = true) => {
      if (!active) return;
      const target = Math.max(0, Math.min(figures.length - 1, index));
      track.scrollTo({ left: positionOf(figures[target]), behavior: animate && !reducedMotion ? 'smooth' : 'auto' });
      if (!animate || reducedMotion) update();
    };
    const setPhoneLayout = () => {
      if (phoneGallery.matches === active) return;
      active = phoneGallery.matches;
      if (active) {
        figures.forEach((figure) => { track.appendChild(figure); figure.classList.add('is-visible'); });
        wrapper.hidden = false;
        gallery.classList.add('is-mobile-gallery');
        goTo(selected, false);
        queueUpdate();
      } else {
        positions.forEach(({ figure, marker }) => marker.after(figure));
        gallery.classList.remove('is-mobile-gallery');
        wrapper.hidden = true;
        gesture = null;
        afterGesture = null;
        blockClickUntil = 0;
      }
    };
    previous.addEventListener('click', () => goTo(selected - 1));
    next.addEventListener('click', () => goTo(selected + 1));
    track.addEventListener('keydown', (event) => {
      if (event.target !== track || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        goTo(selected + (event.key === 'ArrowLeft' ? -1 : 1));
      }
    });
    track.addEventListener('scroll', () => {
      const recent = gesture || (afterGesture && performance.now() < afterGesture.until ? afterGesture : null);
      if (recent && Math.abs(track.scrollLeft - recent.left) > 8) blockClickUntil = performance.now() + 400;
      queueUpdate();
    }, { passive: true });
    track.addEventListener('pointerdown', (event) => {
      blockClickUntil = 0;
      afterGesture = null;
      gesture = event.pointerType === 'mouse' || !event.isPrimary ? null
        : { id: event.pointerId, x: event.clientX, y: event.clientY, left: track.scrollLeft };
    }, { passive: true });
    const endGesture = (event) => {
      if (!gesture || gesture.id !== event.pointerId) return;
      const dx = event.clientX - gesture.x;
      const dy = event.clientY - gesture.y;
      if ((Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) || Math.abs(track.scrollLeft - gesture.left) > 8) {
        blockClickUntil = performance.now() + 400;
      }
      afterGesture = { left: gesture.left, until: performance.now() + 500 };
      gesture = null;
    };
    track.addEventListener('pointerup', endGesture, { passive: true });
    track.addEventListener('pointercancel', endGesture, { passive: true });
    track.addEventListener('click', (event) => {
      if (event.detail !== 0 && performance.now() < blockClickUntil) {
        blockClickUntil = 0;
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);
    window.addEventListener('resize', () => {
      if (!active || !phoneGallery.matches) return;
      goTo(selected, false);
    }, { passive: true });
    if (phoneGallery.addEventListener) phoneGallery.addEventListener('change', setPhoneLayout);
    else phoneGallery.addListener(setPhoneLayout);
    setPhoneLayout();
  });

  // The project index. Categories are counted from the rows themselves, so the
  // numbers in the bar can never drift from what is on the page, and both the
  // type and the order are mirrored in the address, so a view can be shared.
  const indexBar = doc.querySelector('[data-project-index]');
  const workList = doc.querySelector('.work-list');
  if (indexBar && workList) {
    const rows = Array.from(workList.querySelectorAll('.project-row'));
    const typeChips = Array.from(indexBar.querySelectorAll('[data-filter]'));
    const sortSelect = indexBar.querySelector('[data-project-sort]');
    const status = indexBar.querySelector('[data-index-status]');
    const TYPE_WORDS = T.types;
    const ORDER_WORDS = T.orders;
    const curated = new Map(rows.map((row, i) => [row, i]));
    const nameOf = (row) => {
      const heading = row.querySelector('h2');
      return heading ? heading.textContent.trim() : '';
    };
    const yearOf = (row) => Number(row.dataset.release) || 0;
    const monthOf = (row) => Number(row.dataset.month) || 0;
    const collator = new Intl.Collator(T.sortLocale, { sensitivity: 'base', numeric: true });
    const owns = (words, key) => Object.prototype.hasOwnProperty.call(words, key);
    // Never infer a calendar month: year-only entries follow dated entries
    // in the same year in both directions; exact ties keep the curated order.
    const byDate = (a, b, direction) => {
      const yearDifference = yearOf(a) - yearOf(b);
      if (yearDifference) return direction * yearDifference;
      const monthA = monthOf(a);
      const monthB = monthOf(b);
      if (Boolean(monthA) !== Boolean(monthB)) return monthA ? -1 : 1;
      return direction * (monthA - monthB) || curated.get(a) - curated.get(b);
    };
    let type = 'all';
    let sort = 'default';

    typeChips.forEach((chip) => {
      const value = chip.dataset.filter;
      const count = value === 'all' ? rows.length : rows.filter((row) => row.dataset.type === value).length;
      const slot = chip.querySelector('.index-chip__count');
      if (slot) slot.textContent = String(count);
      if (!count) chip.disabled = true;
    });

    const apply = () => {
      const visible = rows.filter((row) => type === 'all' || row.dataset.type === type);
      const ordered = visible.slice();
      if (sort === 'newest') ordered.sort((a, b) => byDate(a, b, -1));
      else if (sort === 'oldest') ordered.sort((a, b) => byDate(a, b, 1));
      else if (sort === 'az') ordered.sort((a, b) => collator.compare(nameOf(a), nameOf(b)) || curated.get(a) - curated.get(b));
      else if (sort === 'za') ordered.sort((a, b) => collator.compare(nameOf(b), nameOf(a)) || curated.get(a) - curated.get(b));

      rows.forEach((row) => { row.hidden = true; });
      ordered.forEach((row, i) => {
        row.hidden = false;
        const number = row.querySelector('.project-row__number');
        if (number) number.textContent = `${String(i + 1).padStart(2, '0')} / ${String(ordered.length).padStart(2, '0')}`;
        workList.appendChild(row);
      });

      typeChips.forEach((chip) => chip.setAttribute('aria-pressed', String(chip.dataset.filter === type)));
      if (sortSelect) sortSelect.value = sort;

      if (status) {
        status.textContent = `${ordered.length} ${ordered.length === 1 ? T.countOne : T.countMany} · ${TYPE_WORDS[type]}`;
      }

      // Keep the address shareable without adding history entries.
      try {
        const url = new URL(window.location.href);
        if (type === 'all') url.searchParams.delete('type');
        else url.searchParams.set('type', type);
        if (sort === 'default') url.searchParams.delete('order');
        else url.searchParams.set('order', sort);
        const query = url.searchParams.toString();
        window.history.replaceState({}, '', url.pathname + (query ? `?${query}` : '') + url.hash);
      } catch { /* history unavailable */ }
    };

    // A short fade covers the re-order, so rows do not jump under the cursor.
    let renderTimer = null;
    const render = (animate) => {
      window.clearTimeout(renderTimer);
      if (!animate || reducedMotion) {
        workList.classList.remove('is-shuffling');
        apply();
        return;
      }
      workList.classList.add('is-shuffling');
      renderTimer = window.setTimeout(() => {
        apply();
        workList.classList.remove('is-shuffling');
      }, 190);
    };

    typeChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        if (chip.dataset.filter === type) return;
        type = chip.dataset.filter;
        render(true);
      });
    });

    if (sortSelect) {
      sortSelect.addEventListener('change', () => {
        const wanted = sortSelect.value;
        if (!owns(ORDER_WORDS, wanted) || wanted === sort) return;
        sort = wanted;
        render(true);
      });
    }

    // Restore a shared view before the first paint of the list.
    try {
      const params = new URLSearchParams(window.location.search);
      const wantedType = params.get('type');
      const wantedSort = params.get('order');
      if (wantedType && owns(TYPE_WORDS, wantedType)) type = wantedType;
      if (sortSelect && wantedSort && owns(ORDER_WORDS, wantedSort)) sort = wantedSort;
    } catch { /* no query string */ }

    apply();
  }

  const form = doc.querySelector('[data-inquiry]');
  if (form) {
    const status = form.querySelector('.form-status');
    const draft = form.querySelector('.email-draft');
    const message = form.querySelector('#draft-message');
    const recipient = form.querySelector('#draft-recipient');
    const copyStatus = form.querySelector('[data-copy-status]');
    const copy = async (field) => {
      try {
        await navigator.clipboard.writeText(field.value);
        copyStatus.textContent = LANG === 'tr' ? 'Kopyalandı.' : 'Copied.';
      } catch {
        field.focus();
        field.select();
        copyStatus.textContent = LANG === 'tr'
          ? 'Metin seçildi. Kopyalamak için Ctrl+C veya cihazınızın Kopyala komutunu kullanın.'
          : 'Text selected. Use Ctrl+C or your device’s Copy command.';
      }
    };
    form.querySelector('[data-copy-recipient]').addEventListener('click', () => copy(recipient));
    form.querySelector('[data-copy-message]').addEventListener('click', () => copy(message));
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const fields = ['name', 'email', 'type', 'timeline', 'brief'];
      fields.forEach((name) => {
        const field = form.elements.namedItem(name);
        field.value = field.value.trim();
      });
      if (!form.reportValidity()) return;
      const name = form.elements.namedItem('name').value;
      const email = form.elements.namedItem('email').value;
      const type = form.elements.namedItem('type').selectedOptions[0].textContent;
      const timeline = form.elements.namedItem('timeline').value;
      const brief = form.elements.namedItem('brief').value;
      const subject = (LANG === 'tr' ? 'Yeni Proje Talebi — ' : 'New Project Inquiry — ') + type;
      const lines = LANG === 'tr' ? [
        'Merhaba,', '',
        'Ben ' + name + '. ' + type + ' projesi için sizinle iletişime geçiyorum.', '',
        'Projemiz için hedeflediğimiz tarih: ' + timeline + '.', '',
        'Proje hakkında:', '', brief, '',
        'Projemizi birlikte değerlendirmek ve olası bir iş birliği hakkında görüşmek isterim.', '',
        'İyi çalışmalar,', name, email
      ] : [
        'Hello,', '',
        'My name is ' + name + ', and I am reaching out regarding a ' + type + ' project.', '',
        'Our target date is ' + timeline + '.', '',
        'Project details:', '', brief, '',
        'I would be happy to discuss the project and explore the possibility of working together.', '',
        'Best regards,', name, email
      ];
      const bodyText = lines.join('\r\n');
      message.value = subject + '\r\n\r\n' + bodyText;
      draft.hidden = false;
      copyStatus.textContent = '';
      status.textContent = LANG === 'tr'
        ? 'Taslağınız hazır. E-posta uygulamanız açılmazsa aşağıdaki metni ve alıcıyı kopyalayabilirsiniz.'
        : 'Your draft is ready. If your email app does not open, copy the message and recipient below.';
      window.location.href = 'mailto:umutidil@icloud.com?subject='
        + encodeURIComponent(subject) + '&body=' + encodeURIComponent(bodyText);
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
