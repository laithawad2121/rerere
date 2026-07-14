(function () {
  'use strict';

  const root = document.documentElement;
  const body = document.body;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const header = document.querySelector('.site-header');
  const hero = document.querySelector('.editorial-hero');
  const menu = document.querySelector('#mobileMenu');
  const menuButton = document.querySelector('.menu-button');
  const menuClose = document.querySelector('.mobile-menu__close');
  const menuBackdrop = document.querySelector('.mobile-menu__backdrop');

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function updateHeader() {
    if (!header || !hero) return;
    const heroHeight = Math.max(hero.offsetHeight - header.offsetHeight, 1);
    const progress = clamp(window.scrollY / heroHeight, 0, 1);
    const alpha = progress * 0.94;
    header.style.setProperty('--header-alpha', alpha.toFixed(3));
    header.classList.toggle('is-dark', progress > 0.06);
  }

  let headerTicking = false;
  function requestHeaderUpdate() {
    if (headerTicking) return;
    headerTicking = true;
    window.requestAnimationFrame(function () {
      updateHeader();
      headerTicking = false;
    });
  }

  function setMenu(open) {
    if (!menu || !menuButton) return;
    menu.classList.toggle('is-open', open);
    menuButton.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Navigation schließen' : 'Navigation öffnen');
    body.classList.toggle('menu-open', open);

    if (open) {
      window.setTimeout(function () {
        const firstLink = menu.querySelector('a, summary, button');
        firstLink?.focus({ preventScroll: true });
      }, 80);
    } else {
      menu.querySelector('.mobile-services')?.removeAttribute('open');
    }
  }

  function initMenu() {
    if (!menu || !menuButton) return;
    menuButton.addEventListener('click', function () {
      setMenu(!menu.classList.contains('is-open'));
    });
    menuClose?.addEventListener('click', function () { setMenu(false); });
    menuBackdrop?.addEventListener('click', function () { setMenu(false); });
    menu.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () { setMenu(false); });
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') setMenu(false);
    });
  }

  function initAnchorScrolling() {
    document.addEventListener('click', function (event) {
      const link = event.target.closest('a[href^="#"]');
      if (!link) return;
      const href = link.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (!target) return;
      event.preventDefault();
      const offset = (header?.offsetHeight || 0) + 12;
      const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset);
      window.scrollTo({ top: top, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      setMenu(false);
    });
  }

  function initReveal() {
    const items = Array.from(document.querySelectorAll('[data-reveal]'));
    if (!items.length || prefersReducedMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (item) { item.classList.add('is-visible'); });
      return;
    }

    body.classList.add('motion-ready');
    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -8% 0px' });

    items.forEach(function (item) { observer.observe(item); });
  }


  function initLiveDesignFrame() {
    const frame = document.querySelector('.original-live-test-frame');
    if (!frame) return;

    let updateFrame = 0;
    let lastHeight = 0;
    let resizeTimer = 0;
    let childObserver = null;
    let childMutationObserver = null;
    let safetyPoll = 0;

    function setFrameHeight(height) {
      const nextHeight = Math.ceil(Number(height));
      if (!Number.isFinite(nextHeight) || nextHeight < 300 || nextHeight > 7000) return;
      if (Math.abs(nextHeight - lastHeight) < 2) return;
      lastHeight = nextHeight;
      cancelAnimationFrame(updateFrame);
      updateFrame = requestAnimationFrame(function () {
        frame.style.height = nextHeight + 'px';
        frame.setAttribute('height', String(nextHeight));
      });
    }

    function fallbackHeight() {
      const width = window.innerWidth;
      setFrameHeight(width <= 430 ? 1120 : width <= 760 ? 1220 : width <= 1100 ? 1280 : 1080);
    }

    function measureChildDirectly() {
      try {
        const doc = frame.contentDocument;
        if (!doc) return 0;
        const target = doc.getElementById('liveTestApp') || doc.querySelector('.live-test') || doc.body;
        if (!target) return 0;
        const rect = target.getBoundingClientRect();
        const styles = frame.contentWindow.getComputedStyle(target);
        const margins = (parseFloat(styles.marginTop) || 0) + (parseFloat(styles.marginBottom) || 0);
        const height = Math.ceil(Math.max(rect.height, target.offsetHeight, target.scrollHeight) + margins + 2);
        if (height >= 300) setFrameHeight(height);
        return height;
      } catch (error) {
        return 0;
      }
    }

    function requestHeight() {
      measureChildDirectly();
      try {
        if (frame.contentWindow) {
          frame.contentWindow.postMessage({ type: 'mwp-live-test-request-height' }, '*');
        }
      } catch (error) { /* same-origin fallback above remains active */ }
    }

    function observeChild() {
      if (childObserver) childObserver.disconnect();
      if (childMutationObserver) childMutationObserver.disconnect();
      clearInterval(safetyPoll);

      try {
        const doc = frame.contentDocument;
        const target = doc && (doc.getElementById('liveTestApp') || doc.querySelector('.live-test') || doc.body);
        if (!target) return;

        try {
          const ResizeObserverCtor = frame.contentWindow.ResizeObserver || window.ResizeObserver;
          if (ResizeObserverCtor) {
            childObserver = new ResizeObserverCtor(function () { measureChildDirectly(); });
            childObserver.observe(target);
            const section = target.querySelector('.live-test__section');
            if (section) childObserver.observe(section);
          }
        } catch (error) { /* safety polling below covers Safari edge cases */ }

        try {
          const MutationObserverCtor = frame.contentWindow.MutationObserver || window.MutationObserver;
          if (MutationObserverCtor) {
            childMutationObserver = new MutationObserverCtor(function () {
              window.setTimeout(measureChildDirectly, 20);
              window.setTimeout(measureChildDirectly, 380);
            });
            childMutationObserver.observe(target, {
              subtree: true,
              childList: true,
              attributes: true,
              attributeFilter: ['class', 'hidden', 'open', 'aria-expanded', 'aria-hidden']
            });
          }
        } catch (error) { /* safety polling below remains active */ }

        // Safari occasionally misses observer notifications inside iframes.
        // A light, visibility-aware safety check keeps the frame exact without
        // running an animation loop.
        safetyPoll = window.setInterval(function () {
          if (document.hidden) return;
          const rect = frame.getBoundingClientRect();
          if (rect.bottom < -300 || rect.top > window.innerHeight + 800) return;
          measureChildDirectly();
        }, 500);
      } catch (error) {
        // Even if direct DOM access fails, postMessage remains available.
        clearInterval(safetyPoll);
        safetyPoll = window.setInterval(requestHeight, 700);
      }
    }

    fallbackHeight();
    frame.addEventListener('load', function () {
      observeChild();
      [30, 120, 360, 700].forEach(function (delay) {
        window.setTimeout(requestHeight, delay);
      });
    });

    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        requestHeight();
        window.setTimeout(requestHeight, 260);
      }, 100);
    }, { passive: true });

    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', function () {
        clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(requestHeight, 80);
      }, { passive: true });
    }

    window.addEventListener('message', function (event) {
      if (event.source !== frame.contentWindow) return;
      if (!event.data || event.data.type !== 'mwp-live-test-height') return;
      setFrameHeight(event.data.height);
    });

    window.addEventListener('pagehide', function () {
      if (childObserver) childObserver.disconnect();
      if (childMutationObserver) childMutationObserver.disconnect();
      clearInterval(safetyPoll);
    }, { once: true });
  }

  function initHeroVideo() {
    const video = document.querySelector('.hero__video');
    if (!video) return;
    video.muted = true;
    const promise = video.play();
    if (promise && typeof promise.catch === 'function') {
      promise.catch(function () {
        video.controls = true;
        video.setAttribute('aria-label', 'Hero-Video abspielen');
      });
    }
  }

  function init() {
    updateHeader();
    initMenu();
    initAnchorScrolling();
    initReveal();
    initLiveDesignFrame();
    initHeroVideo();

    window.addEventListener('scroll', requestHeaderUpdate, { passive: true });
    window.addEventListener('resize', requestHeaderUpdate, { passive: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
