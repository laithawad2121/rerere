(function(){
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer:fine)').matches;
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);
  const memory = Number(navigator.deviceMemory || 8);
  const cores = Number(navigator.hardwareConcurrency || 8);
  const compactViewport = window.matchMedia('(max-width: 1023px)').matches;
  const lowPower = saveData || compactViewport || !finePointer || memory <= 4 || cores <= 4;
  const canUseRichMotion = !reduceMotion && !lowPower;
  const $ = (selector, root=document) => root.querySelector(selector);
  const $$ = (selector, root=document) => Array.from(root.querySelectorAll(selector));

  document.documentElement.classList.toggle('performance-lite', lowPower);
  document.documentElement.classList.toggle('rich-motion', canUseRichMotion);

  function safeSessionGet(key){
    try { return sessionStorage.getItem(key); } catch (_) { return null; }
  }
  function safeSessionSet(key, value){
    try { sessionStorage.setItem(key, value); } catch (_) {}
  }
  function escapeHTML(value){
    return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  }

  function revealPage(){
    const transition = $('.page-transition');
    document.body.classList.remove('is-loading');
    document.body.classList.add('page-ready');
    requestAnimationFrame(() => transition?.classList.add('is-away'));
  }

  function initLoader(){
    const loader = $('.site-loader');
    const transition = $('.page-transition');
    if(!loader || !transition){ revealPage(); return; }

    const shouldShow = !safeSessionGet('mwp-loader-seen') && !reduceMotion;
    if(!shouldShow){
      loader.classList.add('is-hidden');
      revealPage();
      return;
    }

    safeSessionSet('mwp-loader-seen', '1');
    document.body.classList.add('is-loading');
    requestAnimationFrame(() => loader.classList.add('is-active'));

    const images = $$('.site-loader__media img', loader);
    const count = $('.loader-count', loader);
    let imageIndex = 0;
    let finished = false;
    const setImage = index => images.forEach((img, i) => img.classList.toggle('is-current', i === index));
    setImage(0);

    const cycleTimer = images.length > 1 ? window.setInterval(() => {
      imageIndex = (imageIndex + 1) % images.length;
      setImage(imageIndex);
    }, 340) : 0;

    const started = performance.now();
    const minimum = 720;
    const maximum = 1250;
    const updateCount = now => {
      if(finished) return;
      const elapsed = now - started;
      const progress = Math.min(99, Math.floor((elapsed / minimum) * 100));
      if(count) count.textContent = String(progress);
      requestAnimationFrame(updateCount);
    };
    requestAnimationFrame(updateCount);

    const finish = () => {
      if(finished) return;
      finished = true;
      if(cycleTimer) clearInterval(cycleTimer);
      if(count) count.textContent = '100';
      loader.classList.add('is-leaving');
      document.body.classList.add('page-ready');
      window.setTimeout(() => {
        loader.classList.add('is-hidden');
        document.body.classList.remove('is-loading');
        transition.classList.add('is-away');
      }, 430);
    };

    window.setTimeout(finish, minimum);
    window.setTimeout(finish, maximum);
  }

  function initPageTransitions(){
    const transition = $('.page-transition');
    if(!transition || reduceMotion) return;

    document.addEventListener('click', event => {
      const link = event.target.closest('a[href]');
      if(!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const raw = link.getAttribute('href');
      if(!raw || raw.startsWith('#') || raw.startsWith('mailto:') || raw.startsWith('tel:') || raw.startsWith('javascript:') || link.target === '_blank' || link.hasAttribute('download')) return;

      let target;
      try { target = new URL(link.href, window.location.href); } catch (_) { return; }
      if(target.origin !== window.location.origin) return;
      if(target.pathname === location.pathname && target.search === location.search) return;

      event.preventDefault();
      transition.classList.remove('is-away','is-entering');
      transition.classList.add('is-covering');
      window.setTimeout(() => { window.location.href = target.href; }, 390);
    });

    window.addEventListener('pageshow', event => {
      if(!event.persisted) return;
      $('.site-loader')?.classList.add('is-hidden');
      document.body.classList.remove('is-loading','menu-open');
      document.body.classList.add('page-ready');
      $('.header')?.classList.remove('open');
      transition.classList.remove('is-covering','is-entering');
      transition.classList.add('is-away');
    });
  }

  function initSmoothScroll(){
    if(!canUseRichMotion || typeof window.Lenis !== 'function') return;
    const lenis = new window.Lenis({
      duration: .82,
      smoothWheel: true,
      wheelMultiplier: .9,
      touchMultiplier: 1,
      anchors: {offset: -84}
    });
    let running = true;
    const raf = time => {
      if(running) lenis.raf(time);
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
    window.__mainWallPrintLenis = lenis;

    const syncState = () => {
      const paused = document.hidden || document.body.classList.contains('menu-open');
      running = !paused;
      if(paused) lenis.stop(); else lenis.start();
    };
    document.addEventListener('visibilitychange', syncState);
    const header = $('.header');
    if(header) new MutationObserver(syncState).observe(header,{attributes:true,attributeFilter:['class']});
  }

  function initSplitText(){
    const headings = $$('[data-split-lines]');
    headings.forEach(el => {
      if(el.classList.contains('split-ready')) return;
      const original = el.textContent.trim();
      if(!original) return;
      el.setAttribute('aria-label', original);
      el.innerHTML = original.split(/\s+/).map((word, index) =>
        `<span class="split-word" aria-hidden="true"><span class="split-word__inner" style="transition-delay:${Math.min(index * 28, 260)}ms">${escapeHTML(word)}</span></span>`
      ).join(' ');
      el.classList.add('split-ready');
    });

    if(reduceMotion || lowPower){ headings.forEach(el => el.classList.add('text-visible')); return; }
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if(!entry.isIntersecting) return;
        entry.target.classList.add('text-visible');
        observer.unobserve(entry.target);
      });
    }, {threshold:.16, rootMargin:'0px 0px -5%'});
    headings.forEach(el => observer.observe(el));
  }

  function initReveals(){
    const nodes = $$('.section-head, .mosaic-card, .photo-tile, .trust-card, .benefit-accordion-item, .steps article, .project-step, .related-card, .panel, .result-card, .tracking-result, .team-screen, .contact-form, .project-detail-panel');
    nodes.forEach((node,index) => {
      if(node.hasAttribute('data-reveal') || node.hasAttribute('data-motion')) return;
      node.setAttribute('data-motion','');
      node.style.transitionDelay = `${Math.min(index % 3, 2) * 45}ms`;
    });
    const targets = $$('[data-motion]');
    if(reduceMotion){ targets.forEach(el => el.classList.add('is-visible')); return; }
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if(!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, {threshold:.07, rootMargin:'0px 0px -4%'});
    targets.forEach(el => observer.observe(el));
  }

  function initParallax(){
    if(!canUseRichMotion || innerWidth < 1180) return;
    const media = $$('.photo-tile:nth-child(-n+4) img, .mood-strip img:nth-child(-n+2), .project-hero-art');
    if(!media.length) return;
    let ticking = false;
    const update = () => {
      const viewport = innerHeight;
      media.forEach(el => {
        const rect = el.getBoundingClientRect();
        if(rect.bottom < -80 || rect.top > viewport + 80) return;
        const progress = (rect.top + rect.height / 2 - viewport / 2) / viewport;
        const amount = Math.max(-12, Math.min(12, progress * -16));
        if(el.matches('.project-hero-art')) el.style.backgroundPosition = `center calc(50% + ${amount}px)`;
        else el.style.translate = `0 ${amount}px`;
      });
      ticking = false;
    };
    addEventListener('scroll', () => {
      if(!ticking){ ticking = true; requestAnimationFrame(update); }
    }, {passive:true});
    addEventListener('resize', update, {passive:true});
    update();
  }

  function initHeroMotion(){
    if(!canUseRichMotion || innerWidth < 1180) return;
    const hero = $('.az-hero, .project-hero-detail');
    const content = hero?.querySelector('.hero-content, .project-hero-copy');
    const media = hero?.querySelector('.hero-media-shell, .project-hero-art');
    if(!hero) return;
    let ticking = false;
    const update = () => {
      const rect = hero.getBoundingClientRect();
      const y = Math.max(0, Math.min(-rect.top, innerHeight));
      if(content){
        content.style.translate = `0 ${y * .045}px`;
        content.style.opacity = String(Math.max(.45, 1 - y / innerHeight * .48));
      }
      if(media) media.style.translate = `0 ${y * .018}px`;
      ticking = false;
    };
    addEventListener('scroll', () => {
      if(!ticking){ ticking = true; requestAnimationFrame(update); }
    }, {passive:true});
  }

  function initMagnetic(){
    if(!canUseRichMotion || innerWidth < 1100) return;
    $$('.btn, .nav-cta, .mini-btn, .menu-toggle').forEach(el => {
      el.addEventListener('pointermove', event => {
        const rect = el.getBoundingClientRect();
        const x = event.clientX - rect.left - rect.width / 2;
        const y = event.clientY - rect.top - rect.height / 2;
        el.style.translate = `${x * .055}px ${y * .055}px`;
      }, {passive:true});
      el.addEventListener('pointerleave', () => { el.style.translate = ''; });
    });
  }

  function initCursor(){
    if(!canUseRichMotion || innerWidth < 1200) return;
    const dot = $('.cursor-dot');
    const ring = $('.cursor-ring');
    const label = $('.cursor-label');
    if(!dot || !ring) return;
    let frame = 0;
    document.addEventListener('pointermove', event => {
      if(frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const x = event.clientX;
        const y = event.clientY;
        dot.style.opacity='1';
        ring.style.opacity='1';
        dot.style.transform=`translate3d(${x-2.5}px,${y-2.5}px,0)`;
        ring.style.transform=`translate3d(${x-17}px,${y-17}px,0)`;
        if(label){
          label.style.setProperty('--cursor-x', `${x + 22}px`);
          label.style.setProperty('--cursor-y', `${y + 22}px`);
        }
        frame = 0;
      });
    }, {passive:true});

    $$('a,button,input,select,textarea,summary,.mosaic-card,.photo-tile,.related-card').forEach(el=>{
      el.addEventListener('pointerenter',()=>document.body.classList.add('cursor-active'));
      el.addEventListener('pointerleave',()=>document.body.classList.remove('cursor-active'));
    });
    $$('[data-cursor-text]').forEach(el => {
      el.addEventListener('pointerenter', () => {
        if(!label) return;
        label.textContent = el.getAttribute('data-cursor-text') || 'Öffnen';
        label.classList.add('is-active');
      });
      el.addEventListener('pointerleave', () => label?.classList.remove('is-active'));
    });
  }

  function initMenuPreview(){
    const frame = $('.nav-menu-media__frame');
    const image = frame?.querySelector('img');
    if(!frame || !image || lowPower) return;
    $$('[data-menu-image]').forEach(link => {
      link.addEventListener('pointerenter', () => {
        const next = link.getAttribute('data-menu-image');
        if(!next || image.getAttribute('src') === next) return;
        frame.classList.add('is-switching');
        const preload = new Image();
        preload.decoding = 'async';
        preload.onload = () => {
          image.src = next;
          requestAnimationFrame(() => frame.classList.remove('is-switching'));
        };
        preload.src = next;
      });
    });
  }


  function initHeroVideo(){
    const video = $('.hero-bg-video');
    const button = $('.hero-video-control');
    if(!video) return;

    // The homepage uses the original site's simple autoplay/loop behavior.
    if(video.closest('.hero-clean.video-hero')){
      video.muted = true;
      video.defaultMuted = true;
      video.playsInline = true;
      video.setAttribute('muted','');
      video.setAttribute('playsinline','');
      video.setAttribute('webkit-playsinline','');
      const originalPlay = video.play();
      if(originalPlay && typeof originalPlay.catch === 'function') originalPlay.catch(() => {});
      return;
    }

    const shell = video.closest('.hero-media-shell');
    let userPaused = false;
    let autoplayBlocked = false;

    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute('muted','');
    video.setAttribute('playsinline','');
    video.setAttribute('webkit-playsinline','');

    const markReady = () => {
      video.classList.add('is-ready');
      video.dataset.videoReady = 'true';
      shell?.classList.add('video-ready');
    };

    const markFailed = () => {
      if(video.error){
        document.body.classList.add('hero-video-failed');
        shell?.classList.add('video-failed');
      }
    };

    ['loadedmetadata','loadeddata','canplay','playing'].forEach(type => {
      video.addEventListener(type, markReady, {passive:true});
    });
    video.addEventListener('error', markFailed, {passive:true});
    if(video.readyState >= 2) markReady();

    const updateButton = () => {
      if(!button) return;
      const paused = video.paused;
      button.setAttribute('aria-pressed', String(paused));
      button.setAttribute('aria-label', paused ? 'Video abspielen' : 'Video pausieren');
      button.classList.toggle('is-blocked', autoplayBlocked && paused);
      const icon = $('.hero-video-control__icon', button);
      const label = $('.hero-video-control__label', button);
      if(icon) icon.textContent = paused ? '▶' : 'Ⅱ';
      if(label) label.textContent = paused ? 'Video abspielen' : 'Video pausieren';
    };

    const safePlay = () => {
      if(userPaused || document.hidden) return;
      const promise = video.play();
      if(promise && typeof promise.then === 'function'){
        promise.then(() => {
          autoplayBlocked = false;
          markReady();
          updateButton();
        }).catch(() => {
          autoplayBlocked = true;
          markReady();
          updateButton();
        });
      }
    };

    button?.addEventListener('click', () => {
      if(video.paused){
        userPaused = false;
        autoplayBlocked = false;
        safePlay();
      } else {
        userPaused = true;
        video.pause();
      }
      updateButton();
    });

    video.addEventListener('play', () => {
      autoplayBlocked = false;
      markReady();
      updateButton();
    });
    video.addEventListener('pause', updateButton);

    // Load immediately; the poster remains visible until the first frame is ready.
    if(video.networkState === HTMLMediaElement.NETWORK_EMPTY) video.load();
    if(reduceMotion){
      userPaused = true;
      markReady();
      video.pause();
    } else {
      safePlay();
    }

    if('IntersectionObserver' in window){
      const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if(entry.isIntersecting && entry.intersectionRatio > .08) safePlay();
          else if(!entry.isIntersecting) video.pause();
        });
      }, {threshold:[0,.08,.25]});
      observer.observe(video);
    }

    document.addEventListener('visibilitychange', () => {
      if(document.hidden) video.pause();
      else safePlay();
    });
    window.addEventListener('pageshow', safePlay, {passive:true});
    updateButton();
  }

  function init(){
    revealPage();
    initLoader();
    initPageTransitions();
    initSmoothScroll();
    initSplitText();
    initReveals();
    initParallax();
    initHeroMotion();
    initMagnetic();
    initCursor();
    initMenuPreview();
    initHeroVideo();
  }


  // Never let decorative motion hide real content if any later feature fails.
  window.setTimeout(revealPage, 1200);
  window.addEventListener('error', revealPage);
  window.addEventListener('unhandledrejection', revealPage);

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();
