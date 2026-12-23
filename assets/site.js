(() => {
  // Mark that this script actually initialised. The inline <head> snippet drops
  // the `js` animation gate again if this never runs, so a missing or broken
  // site.js can never leave the page's content permanently hidden.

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
      types: { all: 'All projects', retail: 'Retail', exhibition: 'Exhibition', workplace: 'Workplace', residential: 'Residential', branding: 'Brand identity', cgi: 'CGI' },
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
      types: { all: 'Tüm projeler', retail: 'Mağaza ve showroom', exhibition: 'Fuar ve sergileme', workplace: 'Çalışma alanı', residential: 'Konut', branding: 'Görsel kimlik', cgi: '3B görselleştirme' },
      orders: { default: 'Önerilen sıra', newest: 'Yeniden eskiye', oldest: 'Eskiden yeniye', az: 'Alfabetik (A–Z)', za: 'Alfabetik (Z–A)' },
      countOne: 'proje',
      countMany: 'proje',
      sortLocale: 'tr'
    }
  };
  const T = UI[LANG];

  // Appearance preference is shared by every project and both languages.
  const themeRoot = doc.documentElement;
  const themeKey = 'uidstudio.appearance';
  const themeMedia = window.matchMedia('(prefers-color-scheme: dark)');
  const readTheme = () => {
    try { const v = localStorage.getItem(themeKey); return /^(day|night)$/.test(v || '') ? v : null; }
    catch (_) { return null; }
  };
  let chosenTheme = readTheme();
  let themeTimer;
  const themeTail = doc.querySelector('.header-tail');
  const themeButton = doc.createElement('button');
  themeButton.type = 'button';
  themeButton.className = 'theme-toggle';
  themeButton.innerHTML = '<svg class="theme-toggle__icon theme-toggle__sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M4.93 4.93l2.12 2.12m9.9 9.9 2.12 2.12M4.93 19.07l2.12-2.12m9.9-9.9 2.12-2.12"/></svg><svg class="theme-toggle__icon theme-toggle__moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 15.1A9 9 0 0 1 8.9 3.2a9.1 9.1 0 1 0 11.9 11.9Z"/></svg>';
  if (themeTail) themeTail.appendChild(themeButton);
  const applyTheme = (theme, animate) => {
    if (animate && !reducedMotion) {
      clearTimeout(themeTimer);
      themeRoot.classList.add('is-theme-changing');
      themeTimer = setTimeout(() => themeRoot.classList.remove('is-theme-changing'), 672);
    }
    themeRoot.dataset.theme = theme;
    const night = theme === 'night';
    const label = LANG === 'tr' ? (night ? 'Gündüz moduna geç' : 'Gece moduna geç') : (night ? 'Switch to day mode' : 'Switch to night mode');
    themeButton.setAttribute('aria-label', label);
    themeButton.title = label;
    const meta = doc.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = getComputedStyle(body).getPropertyValue('--paper').trim();
  };
  const preferredTheme = () => chosenTheme || (themeMedia.matches ? 'night' : 'day');
  applyTheme(preferredTheme(), false);
  themeButton.addEventListener('click', () => {
    chosenTheme = themeRoot.dataset.theme === 'night' ? 'day' : 'night';
    try { localStorage.setItem(themeKey, chosenTheme); } catch (_) {}
    applyTheme(chosenTheme, true);
  });
  const onSystemTheme = () => { if (!chosenTheme) applyTheme(preferredTheme(), true); };
  if (themeMedia.addEventListener) themeMedia.addEventListener('change', onSystemTheme);
  else if (themeMedia.addListener) themeMedia.addListener(onSystemTheme);
  window.addEventListener('storage', (event) => {
    if (event.key === themeKey || event.key === null) {
      chosenTheme = readTheme();
      applyTheme(preferredTheme(), true);
    }
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      chosenTheme = readTheme() || chosenTheme;
      applyTheme(preferredTheme(), false);
    }
  });


  const portraitCoverLimit = body.dataset.page === 'work' ? 960 : 900;
  const portraitCovers = window.matchMedia(`(max-width: ${portraitCoverLimit}px) and (orientation: portrait)`);
  const updateCoverDescriptions = () => {
    doc.querySelectorAll('.cover-picture img').forEach((image) => {
      const media = image.parentElement.querySelector('source')?.media;
      const usePortrait = media ? window.matchMedia(media).matches : portraitCovers.matches;
      const description = usePortrait ? image.dataset.portraitAlt : image.dataset.wideAlt;
      if (image.classList.contains('home-hero__slide')) {
        image.dataset.alt = description;
        image.alt = image.classList.contains('is-active') ? description : '';
      } else {
        image.alt = description;
      }
    });
  };
  updateCoverDescriptions();
  window.matchMedia('(orientation: portrait)').addEventListener?.('change', updateCoverDescriptions);
  if (portraitCovers.addEventListener) portraitCovers.addEventListener('change', updateCoverDescriptions);
  else if (portraitCovers.addListener) portraitCovers.addListener(updateCoverDescriptions);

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
  window.setTimeout(() => body.classList.add('is-settled'), 4500);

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

  // Direction-aware header: upward scrolling on wheel, touch and keyboard,
  // plus desktop edge hover. Keep one real nav and its original layout height.
  const edgeHeader = doc.querySelector('.site-header');
  if (edgeHeader) {
    const root = doc.documentElement;
    const spacer = doc.createElement('div');
    spacer.className = 'uid-header-spacer';
    spacer.setAttribute('aria-hidden', 'true');
    edgeHeader.before(spacer);

    const EDGE = 12;
    const HIDE_DELAY = 1350;
    const SCROLL_THRESHOLD = 6;
    let floating = false;
    let pointerInside = false;
    let height = 0;
    let hideTimer = 0;
    let scrollFrame = 0;
    let animationGeneration = 0;
    let lastY = Math.max(0, window.scrollY);
    let directionTravel = 0;

    const menuOpen = () => root.classList.contains('is-menu-open');
    const blocked = () => root.classList.contains('is-lightbox-open') || body.classList.contains('is-leaving');
    const keyboardInside = () => {
      const active = doc.activeElement;
      if (!active || !edgeHeader.contains(active)) return false;
      try { return active.matches(':focus-visible'); } catch (_) { return true; }
    };
    const cancelHide = () => {
      if (hideTimer) window.clearTimeout(hideTimer);
      hideTimer = 0;
    };
    const conceal = () => {
      cancelHide();
      root.classList.remove('uid-header-visible');
    };
    const reveal = () => {
      if (!floating || blocked()) return;
      cancelHide();
      root.classList.add('uid-header-visible');
    };
    const scheduleHide = () => {
      if (!floating || pointerInside || keyboardInside() || menuOpen() || hideTimer ||
          !root.classList.contains('uid-header-visible')) return;
      hideTimer = window.setTimeout(() => {
        hideTimer = 0;
        if (!pointerInside && !keyboardInside() && !menuOpen()) conceal();
      }, HIDE_DELAY);
    };

    const syncHeader = () => {
      const measured = edgeHeader.getBoundingClientRect().height;
      if (measured > 0 && measured !== height) {
        height = measured;
        spacer.style.height = height + 'px';
      }
      const shouldFloat = height > 0 && Math.max(0, window.scrollY) > height + 2;
      if (shouldFloat !== floating) {
        floating = shouldFloat;
        pointerInside = false;
        conceal();
        root.classList.remove('uid-header-animate');
        root.classList.toggle('uid-header-floating', floating);
        const generation = ++animationGeneration;
        if (floating) {
          // Wait until the initial off-screen position has painted before
          // enabling transitions. The normal header must not flash back in.
          window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
            if (floating && generation === animationGeneration) root.classList.add('uid-header-animate');
          }));
          if (keyboardInside()) reveal();
        }
      }
      if (blocked()) { pointerInside = false; conceal(); }
      else if (menuOpen()) reveal();
    };
    const onHeaderScroll = () => {
      if (scrollFrame) return;
      scrollFrame = window.requestAnimationFrame(() => {
        scrollFrame = 0;
        const y = Math.max(0, window.scrollY);
        const delta = y - lastY;
        lastY = y;
        syncHeader();
        if (!floating || blocked() || menuOpen()) {
          directionTravel = 0;
          return;
        }
        if (!delta) return;
        // Accumulate tiny trackpad, touch and eased wheel scroll steps rather
        // than treating every fractional frame as a direction change.
        if (directionTravel && Math.sign(delta) !== Math.sign(directionTravel)) directionTravel = 0;
        directionTravel += delta;
        if (directionTravel <= -SCROLL_THRESHOLD) {
          directionTravel = 0;
          reveal();
          scheduleHide();
        } else if (directionTravel >= SCROLL_THRESHOLD) {
          directionTravel = 0;
          if (!pointerInside && !keyboardInside()) conceal();
        }
      });
    };
    doc.addEventListener('pointermove', (event) => {
      if (!floating || (event.pointerType && event.pointerType !== 'mouse' && event.pointerType !== 'pen')) return;
      if (blocked()) { pointerInside = false; conceal(); return; }
      const atEdge = event.clientY >= 0 && event.clientY <= EDGE;
      const visible = root.classList.contains('uid-header-visible');
      if (atEdge || (visible && event.clientY >= 0 && event.clientY <= height)) {
        pointerInside = true;
        reveal();
      } else {
        pointerInside = false;
        scheduleHide();
      }
    }, { passive: true });
    root.addEventListener('pointerleave', () => {
      pointerInside = false;
      scheduleHide();
    });
    window.addEventListener('blur', () => {
      pointerInside = false;
      scheduleHide();
    });
    edgeHeader.addEventListener('focusin', () => { reveal(); scheduleHide(); });
    edgeHeader.addEventListener('focusout', () => window.requestAnimationFrame(scheduleHide));
    // The mobile menu must remain fully accessible while open. After closing
    // the sheet, start the same brief grace period as an upward scroll.
    edgeHeader.addEventListener('click', () => window.requestAnimationFrame(() => {
      syncHeader();
      scheduleHide();
    }));
    window.addEventListener('scroll', onHeaderScroll, { passive: true });
    window.addEventListener('resize', syncHeader, { passive: true });
    window.addEventListener('pageshow', () => {
      pointerInside = false;
      lastY = Math.max(0, window.scrollY);
      directionTravel = 0;
      conceal();
      syncHeader();
      if (keyboardInside()) reveal();
    });
    if ('ResizeObserver' in window) new ResizeObserver(syncHeader).observe(edgeHeader);
    syncHeader();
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

  // Use the real available column width, not just viewport breakpoints.
  // A word that is wider than a headline's column reduces the headline size
  // before wrapping. Keep the author's original scale whenever it fits.
  const editorialTitles = Array.from(doc.querySelectorAll(
    'h1, h2, h3, .case-intro__lead, .studio-lead, .statement__text'
  ));
  const originalTitleSizes = new Map(editorialTitles.map(node => [node, node.style.fontSize]));
  const measureContext = doc.createElement('canvas').getContext('2d');
  const fitEditorialTitles = () => {
    if (!measureContext) return;
    for (const node of editorialTitles) {
      node.style.fontSize = originalTitleSizes.get(node);
      const width = node.clientWidth;
      if (!width || !node.getClientRects().length) continue;
      const style = getComputedStyle(node);
      const size = parseFloat(style.fontSize);
      if (!size) continue;
      measureContext.font = [style.fontStyle, style.fontWeight, style.fontSize, style.fontFamily].join(' ');
      const spacing = parseFloat(style.letterSpacing) || 0;
      let content = node.getAttribute('aria-label') || node.textContent;
      if (style.textTransform === 'uppercase') content = content.toLocaleUpperCase(LANG);
      if (style.textTransform === 'lowercase') content = content.toLocaleLowerCase(LANG);
      const widths = content.trim().split(/\s+/).map(word =>
        measureContext.measureText(word).width + Math.max(0, spacing) * word.length
      );
      const longest = Math.max(0, ...widths);
      // A small safety margin allows for font rounding and italic overhang.
      if (longest > width - 4) {
        const minimum = Math.min(size, 16);
        node.style.fontSize = Math.max(minimum, Math.floor(size * Math.max(1, width - 4) / longest)) + 'px';
      }
    }
  };
  let titleFitFrame = 0;
  const scheduleTitleFit = () => {
    if (titleFitFrame) return;
    titleFitFrame = requestAnimationFrame(() => {
      titleFitFrame = 0;
      fitEditorialTitles();
    });
  };
  fitEditorialTitles();
  window.addEventListener('resize', scheduleTitleFit, { passive: true });
  window.addEventListener('pageshow', scheduleTitleFit);
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(scheduleTitleFit);
  // Refit when a grid column changes size without resizing the window.
  // Only width changes trigger a fit, so line-height changes cannot loop.
  if ('ResizeObserver' in window) {
    const observedWidths = new WeakMap();
    const titleObserver = new ResizeObserver(entries => {
      let changed = false;
      for (const entry of entries) {
        const width = entry.contentRect.width;
        if (observedWidths.get(entry.target) !== width) {
          observedWidths.set(entry.target, width);
          changed = true;
        }
      }
      if (changed) scheduleTitleFit();
    });
    editorialTitles.forEach(node => titleObserver.observe(node));
  }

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
    const HERO_INTERVAL = 4200;
    const key = slide => slide.parentElement.dataset.motionKey || (slide.parentElement.querySelector('source')?.getAttribute('srcset') || slide.parentElement.querySelector('source')?.getAttribute('data-srcset') || '').match(/\/([a-z]+)-portrait-cover\.(?:webp|jpe?g)/)?.[1];
    const furniture = slide => ['wave','masaa'].includes(key(slide));
    const shuffle = array => {for(let i=array.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[array[i],array[j]]=[array[j],array[i]];}return array;};
    const architecture=heroSlides.filter(s=>!furniture(s)), furnitureSlides=heroSlides.filter(furniture);
    let previous;
    try { previous=localStorage.getItem('uid-overview-last-opening'); } catch (_) {}
    const choices=heroSlides.filter(s=>key(s)!==previous);
    const weighted=choices.flatMap(s=>Array(furniture(s)?1:6).fill(s));
    const opening=weighted[Math.floor(Math.random()*weighted.length)]||heroSlides[0];
    try {localStorage.setItem('uid-overview-last-opening',key(opening));} catch (_) {}
    let queue=[];
    let current=heroSlides.find(s=>s.classList.contains('is-active'))||heroSlides[0];
    let timer=null, visible=true, focused=false, busy=false, paused=false;
    let architectureCount=furniture(opening)?0:1;
    const load = slide => {
      const source=slide.parentElement.querySelector('source[data-srcset]');
      if(source)source.srcset=source.dataset.srcset;
      if(!slide.hasAttribute('src')&&slide.dataset.src)slide.src=slide.dataset.src;
      return slide;
    };
    const show = slide => {
      heroSlides.forEach(s=>{
        const active=s===slide;
        s.classList.toggle('is-active',active);
        s.alt=active?(s.dataset.alt||s.dataset.wideAlt||''):'';
      });
      current=slide;
    };
    const next = () => {
      if(architectureCount>=4 && furnitureSlides.length) {
        architectureCount=0;
        const options=furnitureSlides.filter(s=>s!==current);
        return options[Math.floor(Math.random()*options.length)]||furnitureSlides[0];
      }
      if(!queue.length)queue=shuffle(architecture.slice());
      let candidate=queue.shift();
      if(candidate===current){if(!queue.length)queue=shuffle(architecture.filter(s=>s!==current));candidate=queue.shift();}
      architectureCount++;
      return candidate||architecture[0];
    };
    let pending;
    const allowed=()=>!doc.hidden&&visible&&!focused&&!reducedMotion&&!paused;
    const stop=()=>{clearTimeout(timer);timer=null;};
    const schedule=()=>{stop();if(allowed())timer=setTimeout(advance,HERO_INTERVAL);};
    async function advance(){
      if(!allowed()||busy)return;
      busy=true;
      const slide=pending||load(next());
      try {await slide.decode();} catch (_) {}
      if(allowed() && slide.naturalWidth){show(slide);pending=load(next());}
      else if(!slide.naturalWidth)pending=load(next());
      busy=false;schedule();
    }
    async function initialise(){
      const chosen=load(opening);
      try{await chosen.decode();}catch(_){}
      if(chosen.naturalWidth)show(chosen);
      heroMedia.classList.add('uid-opening-ready');
      setTimeout(()=>heroMedia.classList.add('uid-rotation-ready'),100);
      pending=load(next());busy=false;schedule();
    }
    busy=true;initialise();
    setTimeout(()=>heroMedia.classList.add('uid-opening-ready','uid-rotation-ready'),2500);
    doc.addEventListener('visibilitychange',()=>{if(allowed())schedule();else stop();});
    const heroSection=heroMedia.closest('.home-hero');
    if(heroSection&&'IntersectionObserver' in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(allowed()&&!busy)schedule();else stop();},{threshold:.15}).observe(heroSection);
    if(heroSection && !reducedMotion){
      const top=heroSection.querySelector('.home-hero__top');
      const meta=top?.querySelector('.micro');
      if(top&&meta){
        const group=doc.createElement('div');
        group.className='home-hero__top-meta';
        top.appendChild(group);group.appendChild(meta);
        const toggle=doc.createElement('button');
        toggle.type='button';toggle.className='home-hero__pause';
        const update=()=>{
          const label=paused?(LANG==='tr'?'Görsel geçişlerini sürdür':'Resume image rotation'):(LANG==='tr'?'Görsel geçişlerini duraklat':'Pause image rotation');
          toggle.setAttribute('aria-label',label);toggle.title=label;
          toggle.innerHTML=paused?'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2L14 8L4 14Z"/></svg>':'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 2H6V14H3Z M10 2H13V14H10Z"/></svg>';
          heroSection.classList.toggle('is-rotation-paused',paused);
        };
        toggle.addEventListener('click',()=>{paused=!paused;update();if(paused)stop();else{focused=false;schedule();}});
        group.appendChild(toggle);update();
      }
    }
    if(heroSection){
      heroSection.addEventListener('focusin',()=>{focused=true;stop();});
      heroSection.addEventListener('focusout',e=>{if(!heroSection.contains(e.relatedTarget)){focused=false;schedule();}});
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
      image.src = source.dataset.zoomSrc || source.currentSrc || source.src;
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
      // Wait for the visible frame; some touch browsers finish the click's
      // default focus action after the first animation frame. Retry only
      // if focus is still outside the dialog, without stealing user focus.
      const focusDialog = () => {
        if (isOpen() && !lightbox.contains(doc.activeElement)) close.focus({ preventScroll: true });
      };
      window.requestAnimationFrame(() => {
        focusDialog();
        window.requestAnimationFrame(focusDialog);
        window.setTimeout(focusDialog, 70);
      });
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
      if (event.key === 'Tab') {
        const buttons = [close, prev, next].filter(Boolean);
        const first = buttons[0], last = buttons[buttons.length - 1];
        if (event.shiftKey && (doc.activeElement === first || !lightbox.contains(doc.activeElement))) {
          event.preventDefault(); last.focus();
        } else if (!event.shiftKey && (doc.activeElement === last || !lightbox.contains(doc.activeElement))) {
          event.preventDefault(); first.focus();
        }
        return;
      }
      if (event.key === 'Escape') { closeLightbox(); return; }
      if (event.key === 'ArrowLeft') { event.preventDefault(); step(-1); return; }
      if (event.key === 'ArrowRight') { event.preventDefault(); step(1); }
    });
  }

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
      }, 266);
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
    if (body.classList.contains('is-leaving')) return;
    body.classList.add('is-leaving');
    window.setTimeout(() => { window.location.href = url.href; }, 315);
  });
  // Only mark the page ready after its essential handlers have initialized.
  document.documentElement.setAttribute('data-uid-booted', '');
})();


/* UID optical motion — original high-resolution stills, no compressed video. */
(()=>{
  'use strict';
  const keys=new Set(['manisa','iiff','pow','datca','mobiliyum','renders','wave','masaa','topkapi']);
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const items=[];
  const sync=i=>{
    const active=i.visible&&!document.hidden&&!motion.matches&&(!i.hero||i.image.classList.contains('is-active'));
    clearTimeout(i.exitTimer);
    i.light.classList.toggle('is-motion-running',active);
    if(active){i.image.classList.add('is-motion-running');}
    else if(i.hero&&!i.image.classList.contains('is-active')){i.exitTimer=setTimeout(()=>{if(!i.image.classList.contains('is-active'))i.image.classList.remove('is-motion-running');},840);}
    else i.image.classList.remove('is-motion-running');
  };
  const observer='IntersectionObserver' in window?new IntersectionObserver(entries=>{
    entries.forEach(e=>items.filter(i=>i.container===e.target).forEach(i=>{i.visible=e.isIntersecting;sync(i);}));
  },{threshold:.12}):null;
  document.querySelectorAll('picture.cover-picture').forEach(picture=>{
    const image=picture.querySelector('img'),source=picture.querySelector('source');
    if(!image||!source)return;
    const key=picture.dataset.motionKey || (source.getAttribute('srcset')||source.getAttribute('data-srcset')||'').match(/\/([a-z]+)-portrait-cover\.(?:webp|jpe?g)/)?.[1];
    if(!keys.has(key))return;
    const container=picture.closest('.home-hero__media,.case-hero__media,.teaser__media,.project-row__media');
    if(!container)return;
    const hero=image.classList.contains('home-hero__slide');
    image.classList.add('uid-motion-still');image.dataset.motionKey=key;
    const light=document.createElement('span');
    light.className='uid-light-sweep';light.dataset.motionKey=key;light.setAttribute('aria-hidden','true');
    picture.after(light);
    const item={image,light,container,hero,visible:!observer||hero};items.push(item);
    if(hero)new MutationObserver(records=>{if(records.some(r=>r.oldValue?.includes('is-active')!==image.classList.contains('is-active')))sync(item);}).observe(image,{attributes:true,attributeFilter:['class'],attributeOldValue:true});
    if(observer)observer.observe(container);
    sync(item);
  });
  const refresh=()=>items.forEach(sync);
  document.addEventListener('visibilitychange',refresh);
  if(motion.addEventListener)motion.addEventListener('change',refresh);else if(motion.addListener)motion.addListener(refresh);
})();



/* UID Studio — quiet motion. Native pointers and native touch/keyboard scrolling
   remain authoritative; this layer only enriches fine mouse interaction. */
(() => {
  'use strict';
  const root = document.documentElement;
  const body = document.body;
  const media = matchMedia('(min-width: 901px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const cursor = document.createElement('span');
  cursor.className = 'uid-cursor-mark';
  cursor.setAttribute('aria-hidden', 'true');
  body.appendChild(cursor);

  const blocked = () => root.classList.contains('is-menu-open') ||
    root.classList.contains('is-lightbox-open') || body.classList.contains('is-leaving');
  const inputTarget = 'input, textarea, select, [contenteditable]:not([contenteditable="false"]), iframe, video[controls]';
  const interactive = 'a[href], button, [role="button"], [data-zoom], summary, label[for]';
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

  // Keep the cross beside (never in place of) the true pointer. The bounded
  // lag makes the mark feel alive while keeping its position legible.
  let cursorFrame = 0, cursorTime = 0, visible = false;
  let mx = 0, my = 0, cx = 0, cy = 0, angle = 0, scale = 1, desiredScale = 1;
  const hideCursor = () => {
    visible = false;
    cursor.classList.remove('is-visible');
    cancelAnimationFrame(cursorFrame);
    cursorFrame = 0;
    cursorTime = 0;
  };
  const drawCursor = (now) => {
    cursorFrame = 0;
    if (!visible || !media.matches || blocked() || document.hidden) { hideCursor(); return; }
    const dt = cursorTime ? clamp(now - cursorTime, 1, 40) : 16.7;
    cursorTime = now;
    const a = 1 - Math.exp(-dt / 75.6);
    const dx = mx - cx, dy = my - cy;
    cx = mx - clamp(dx * (1 - a), -7, 7);
    cy = my - clamp(dy * (1 - a), -7, 7);
    angle += (clamp(dx * .8, -8, 8) - angle) * a;
    scale += (desiredScale - scale) * a;
    const left = mx > innerWidth - 50 ? -36 : 14;
    const top = my > innerHeight - 50 ? -36 : 15;
    cursor.style.transform = 'translate3d(' + (cx + left).toFixed(2) + 'px,' +
      (cy + top).toFixed(2) + 'px,0) rotate(' + angle.toFixed(2) +
      'deg) scale(' + scale.toFixed(3) + ')';
    if (Math.abs(mx - cx) + Math.abs(my - cy) > .1 ||
        Math.abs(angle) > .04 || Math.abs(desiredScale - scale) > .003) {
      cursorFrame = requestAnimationFrame(drawCursor);
    } else {
      cx = mx; cy = my; angle = 0; scale = desiredScale;
      cursor.style.transform = 'translate3d(' + (cx + left) + 'px,' +
        (cy + top) + 'px,0) scale(' + scale + ')';
      cursorTime = 0;
    }
  };
  document.addEventListener('pointermove', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!media.matches || event.pointerType !== 'mouse' || blocked() || document.hidden ||
        !target || target.closest(inputTarget) || event.buttons) { hideCursor(); return; }
    mx = event.clientX; my = event.clientY;
    desiredScale = target.closest(interactive) ? 1.12 : 1;
    if (!visible) {
      cx = mx; cy = my; angle = 0; scale = 1;
      cursor.style.transform = 'translate3d(' + (mx + (mx > innerWidth - 50 ? -36 : 14)) + 'px,' +
        (my + (my > innerHeight - 50 ? -36 : 15)) + 'px,0)';
      cursor.classList.add('is-visible');
      visible = true;
    }
    if (!cursorFrame) cursorFrame = requestAnimationFrame(drawCursor);
  }, { passive: true });
  document.addEventListener('pointerout', (event) => { if (!event.relatedTarget) hideCursor(); }, { passive: true });
  root.addEventListener('pointerleave', hideCursor);

  // Ease physical wheel steps with an approximately 147 ms time constant.
  // Precision trackpads already supply inertia. Unrecognised, horizontal and
  // modifier-wheel events are passed through so zoom and OS gestures are native.
  let scrollFrame = 0, scrollTime = 0, goal = 0, lastWrite = 0;
  const maxY = () => Math.max(0, (document.scrollingElement || root).scrollHeight - innerHeight);
  const stopGlide = () => {
    cancelAnimationFrame(scrollFrame);
    scrollFrame = 0;
    scrollTime = 0;
    root.classList.remove('uid-wheel-glide');
  };
  const glide = (now) => {
    if (!media.matches || blocked() || document.hidden) { stopGlide(); return; }
    const dt = scrollTime ? clamp(now - scrollTime, 1, 40) : 16.7;
    scrollTime = now;
    const current = window.scrollY;
    goal = clamp(goal, 0, maxY());
    const remaining = goal - current;
    const end = Math.abs(remaining) <= 1;
    // A whole-pixel minimum on the tail avoids subpixel rounding stalls.
    const step = Math.sign(remaining) * Math.min(Math.abs(remaining),
      Math.max(1, Math.abs(remaining) * (1 - Math.exp(-dt / 147))));
    lastWrite = end ? goal : current + step;
    window.scrollTo(0, lastWrite);
    if (end) stopGlide();
    else scrollFrame = requestAnimationFrame(glide);
  };
  const nestedScroll = (target) => {
    for (let node = target; node && node !== body && node !== root; node = node.parentElement) {
      if (node.scrollHeight > node.clientHeight + 2 &&
          /^(auto|scroll|overlay)$/.test(getComputedStyle(node).overflowY)) return true;
    }
    return false;
  };
  document.addEventListener('wheel', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const delta = Math.abs(event.deltaY);
    const discrete = event.deltaMode === 1 ||
      (event.deltaMode === 0 && delta >= 80 && (delta % 100 === 0 || delta % 120 === 0));
    if (!media.matches || blocked() || document.hidden || !event.cancelable || event.defaultPrevented ||
        event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.deltaX ||
        !delta || !discrete || !target || target.closest(inputTarget) || nestedScroll(target)) {
      if (scrollFrame) stopGlide();
      return;
    }
    const max = maxY();
    const from = scrollFrame ? goal : window.scrollY;
    // Two physical wheel detents now cover one former detent distance.
    // Trackpads and touch scrolling still use native inertia.
    const amount = (event.deltaMode === 1 ? event.deltaY * 24 : event.deltaY) * .5;
    const next = clamp(from + amount, 0, max);
    if (!max || (Math.abs(next - from) < .5 && !scrollFrame)) return;
    event.preventDefault();
    goal = next;
    if (!scrollFrame) {
      lastWrite = window.scrollY;
      root.classList.add('uid-wheel-glide');
      scrollFrame = requestAnimationFrame(glide);
    }
  }, { passive: false });
  // Native scroll actions and focus movement always win over the glide.
  window.addEventListener('scroll', () => {
    if (scrollFrame && Math.abs(window.scrollY - lastWrite) > 3) stopGlide();
  }, { passive: true });
  document.addEventListener('pointerdown', () => { stopGlide(); hideCursor(); }, { passive: true });
  document.addEventListener('keydown', () => { stopGlide(); hideCursor(); });
  document.addEventListener('focusin', stopGlide);
  window.addEventListener('hashchange', stopGlide);
  window.addEventListener('resize', () => { stopGlide(); hideCursor(); }, { passive: true });
  const suspend = () => { stopGlide(); hideCursor(); };
  window.addEventListener('blur', suspend);
  window.addEventListener('pagehide', suspend);
  document.addEventListener('visibilitychange', suspend);
  if (media.addEventListener) media.addEventListener('change', suspend);
  else if (media.addListener) media.addListener(suspend);
})();

