(function () {
  'use strict';

  const compactQuery = window.matchMedia('(max-width: 820px)');
  const menu = document.querySelector('#mobileMenu');
  const menuButton = document.querySelector('.menu-button');
  const panel = menu?.querySelector('.mobile-menu__panel');

  function setViewportUnit() {
    const height = window.visualViewport?.height || window.innerHeight;
    document.documentElement.style.setProperty('--mwp-mobile-vh', height + 'px');
  }

  function closeMenuOnDesktop() {
    if (compactQuery.matches || !menu?.classList.contains('is-open')) return;
    menu.classList.remove('is-open');
    menu.setAttribute('aria-hidden', 'true');
    menuButton?.classList.remove('is-open');
    menuButton?.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('menu-open');
  }

  function initFocusContainment() {
    if (!menu || !panel) return;
    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Tab' || !menu.classList.contains('is-open')) return;
      const focusables = Array.from(panel.querySelectorAll('a, button, summary, input, select, textarea, [tabindex]:not([tabindex="-1"])'))
        .filter(function (element) { return !element.disabled && element.offsetParent !== null; });
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  function initMobileRevealOrder() {
    if (!compactQuery.matches) return;
    const groups = document.querySelectorAll('.trust-grid, .mosaic, .steps, .inspiration-strip, .team-fullscreen');
    groups.forEach(function (group) {
      Array.from(group.children).forEach(function (child, index) {
        child.style.setProperty('--mobile-reveal-delay', Math.min(index, 4) * 45 + 'ms');
      });
    });
  }

  function init() {
    setViewportUnit();
    initFocusContainment();
    initMobileRevealOrder();
    window.addEventListener('resize', function () {
      setViewportUnit();
      closeMenuOnDesktop();
    }, { passive: true });
    window.visualViewport?.addEventListener('resize', setViewportUnit, { passive: true });
    compactQuery.addEventListener?.('change', closeMenuOnDesktop);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
