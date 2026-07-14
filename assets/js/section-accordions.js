(function () {
  'use strict';

  function openSectionForTarget(target) {
    if (!target) return;
    const sectionDetails = target.matches('details[data-section-accordion]')
      ? target
      : target.querySelector('details[data-section-accordion]');
    if (sectionDetails) sectionDetails.open = true;
  }

  function openHashSection() {
    if (!window.location.hash) return;
    let target;
    try {
      target = document.querySelector(window.location.hash);
    } catch (_) {
      return;
    }
    openSectionForTarget(target);
  }

  function initOuterAccordions() {
    document.addEventListener('click', function (event) {
      const anchor = event.target.closest('a[href^="#"]');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      let target;
      try {
        target = document.querySelector(href);
      } catch (_) {
        return;
      }
      openSectionForTarget(target);
    }, true);

    window.addEventListener('hashchange', openHashSection);
    openHashSection();
  }

  function initFormAccordions() {
    const form = document.querySelector('#contactForm');
    if (!form) return;
    const groups = Array.from(form.querySelectorAll('[data-form-accordion]'));

    groups.forEach(function (group) {
      group.addEventListener('toggle', function () {
        if (!group.open) return;
        groups.forEach(function (other) {
          if (other !== group) other.open = false;
        });
      });
    });

    form.addEventListener('invalid', function (event) {
      const group = event.target.closest('[data-form-accordion]');
      if (group) group.open = true;
      const outer = form.closest('[data-section-accordion]');
      if (outer) outer.open = true;
    }, true);
  }

  function init() {
    initOuterAccordions();
    initFormAccordions();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
