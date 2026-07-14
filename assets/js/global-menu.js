(function () {
  'use strict';

  const menu = document.getElementById('globalMenu');
  const triggers = Array.from(document.querySelectorAll('[data-global-menu-trigger]'));
  if (!menu || !triggers.length) return;

  const closeButton = menu.querySelector('[data-global-menu-close]');
  const focusableSelector = 'a[href], button:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';
  let lastFocused = null;

  function setOpen(open) {
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    document.body.classList.toggle('global-menu-open', open);
    triggers.forEach(function (trigger) {
      trigger.setAttribute('aria-expanded', String(open));
    });

    if (open) {
      lastFocused = document.activeElement;
      window.setTimeout(function () {
        closeButton?.focus({ preventScroll: true });
      }, 80);
    } else if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus({ preventScroll: true });
    }
  }

  triggers.forEach(function (trigger) {
    trigger.addEventListener('click', function () {
      setOpen(!menu.classList.contains('is-open'));
    });
  });

  closeButton?.addEventListener('click', function () { setOpen(false); });

  menu.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', function () { setOpen(false); });
  });

  document.addEventListener('keydown', function (event) {
    if (!menu.classList.contains('is-open')) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      return;
    }

    if (event.key !== 'Tab') return;
    const focusable = Array.from(menu.querySelectorAll(focusableSelector)).filter(function (element) {
      return !element.hasAttribute('hidden') && element.offsetParent !== null;
    });
    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
})();
