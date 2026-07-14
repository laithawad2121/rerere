(function () {
  'use strict';

  const STORAGE_KEY = 'mwp_site_config_v1';
  const sectionSelectors = {
    hero: '.editorial-hero',
    about: '#about',
    why: '#why',
    services: '#services',
    calculator: '#calculator',
    process: '#process',
    team: '#team',
    faq: '#faq',
    tracking: '#tracking',
    contact: '#contact',
    designTest: '#designTest'
  };

  const textSelectors = {
    'meta.title': 'title',
    'meta.description': 'meta[name="description"]',
    'hero.title': '.hero__content h1',
    'hero.primaryText': '.hero__actions .editorial-button--primary',
    'hero.secondaryText': '.hero__actions .editorial-button--dark',
    'about.eyebrow': '#about .eyebrow',
    'about.title': '#about h2',
    'about.intro': '#about .service-benefits-intro',
    'services.eyebrow': '#services .eyebrow',
    'services.title': '#services h2',
    'calculator.eyebrow': '#calculator .eyebrow',
    'calculator.title': '#calculator h2',
    'calculator.intro': '#calculator .section-head .muted',
    'process.eyebrow': '#process .eyebrow',
    'process.title': '#process h2',
    'team.eyebrow': '#team .eyebrow',
    'team.title': '#team h2',
    'team.intro': '#team .team-header .muted',
    'faq.eyebrow': '#faq .eyebrow',
    'faq.title': '#faq h2',
    'faq.masterLabel': '#faq .faq-master-accordion > summary span',
    'faq.masterText': '#faq .faq-master-accordion > summary strong',
    'tracking.eyebrow': '#tracking .eyebrow',
    'tracking.title': '#tracking h2',
    'tracking.intro': '#tracking .section-head .muted'
  };

  function safeParse(raw) {
    try { return JSON.parse(raw); } catch (error) { return null; }
  }

  async function loadConfig() {
    const local = safeParse(localStorage.getItem(STORAGE_KEY) || '');
    if (local && local.__applyPreview === true) return local;
    try {
      const response = await fetch('assets/data/site-config.json?ts=' + Date.now(), { cache: 'no-store' });
      if (!response.ok) return null;
      return await response.json();
    } catch (error) {
      return null;
    }
  }

  function setText(selector, value) {
    if (value === undefined || value === null) return;
    if (selector === 'title') {
      document.title = 'Main WallPrint';
      return;
    }
    if (selector === 'meta[name="description"]') {
      let meta = document.querySelector(selector);
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = 'description';
        document.head.appendChild(meta);
      }
      meta.content = String(value);
      return;
    }
    document.querySelectorAll(selector).forEach(function (node) {
      if (selector === '.hero__content h1') {
        const words = String(value).trim().split(/\s+/);
        const first = words.shift() || 'Main';
        const second = words.join(' ') || 'WallPrint';
        node.innerHTML = '<span></span><span></span>';
        node.children[0].textContent = first;
        node.children[1].textContent = second;
      } else {
        node.textContent = String(value);
      }
    });
  }

  function applyTexts(texts) {
    if (!texts || typeof texts !== 'object') return;
    Object.entries(texts).forEach(function (entry) {
      const selector = textSelectors[entry[0]] || entry[0];
      setText(selector, entry[1]);
    });
  }

  function applyLinks(links) {
    if (!links || typeof links !== 'object') return;
    const map = {
      'hero.primaryHref': '.hero__actions .editorial-button--primary',
      'hero.secondaryHref': '.hero__actions .editorial-button--dark'
    };
    Object.entries(links).forEach(function (entry) {
      const selector = map[entry[0]] || entry[0];
      document.querySelectorAll(selector).forEach(function (link) {
        if (entry[1]) link.setAttribute('href', String(entry[1]));
      });
    });
  }

  function applyMedia(media) {
    if (!media || typeof media !== 'object') return;
    if (media.logo) {
      document.querySelectorAll('.site-brand img, .mobile-menu__head img, .footer-brand img').forEach(function (image) {
        image.src = media.logo;
      });
    }
    if (media.heroVideo) {
      document.querySelectorAll('.hero__video source').forEach(function (source) {
        if (source.getAttribute('src') === media.heroVideo) return;
        source.setAttribute('src', media.heroVideo);
        source.closest('video')?.load();
      });
    }
    if (media.heroPoster) {
      document.querySelectorAll('.hero__video').forEach(function (video) { video.poster = media.heroPoster; });
    }
    if (Array.isArray(media.moodboard)) {
      document.querySelectorAll('.inspiration-strip img').forEach(function (image, index) {
        const item = media.moodboard[index];
        if (!item) return;
        if (item.src) image.src = item.src;
        if (item.alt) image.alt = item.alt;
      });
    }
  }

  function applyBenefits(items) {
    if (!Array.isArray(items)) return;
    document.querySelectorAll('.benefit-accordion-item').forEach(function (detail, index) {
      const item = items[index];
      if (!item) return;
      const title = detail.querySelector('summary h3');
      const text = detail.querySelector('p');
      if (item.title && title) {
        title.textContent = String(item.title)
          .replace(/\s*&\s*Druckdaten\s*$/i, '')
          .trim();
      }
      if (item.text && text) text.textContent = item.text;
    });
  }

  function applyServices(items) {
    if (!Array.isArray(items)) return;
    document.querySelectorAll('#services .mosaic-card').forEach(function (card, index) {
      const item = items[index];
      if (!item) return;
      const title = card.querySelector('h3 a, h3');
      const text = card.querySelector('p');
      const image = card.querySelector('.mosaic-art img');
      const links = card.querySelectorAll('a');
      if (item.title && title) {
        title.textContent = String(item.title)
          .replace(/\s*&\s*Druckdaten\s*$/i, '')
          .trim();
      }
      if (item.description && text) text.textContent = item.description;
      if (item.image && image) image.src = item.image;
      if (item.href) links.forEach(function (link) { link.href = item.href; });
    });
  }

  function applyProcess(items) {
    if (!Array.isArray(items)) return;
    document.querySelectorAll('#process .steps article').forEach(function (card, index) {
      const item = items[index];
      if (!item) return;
      const title = card.querySelector('h3');
      const text = card.querySelector('p');
      if (item.title && title) {
        title.textContent = String(item.title)
          .replace(/\s*&\s*Druckdaten\s*$/i, '')
          .trim();
      }
      if (item.text && text) text.textContent = item.text;
    });
  }

  function applyTeam(items) {
    if (!Array.isArray(items)) return;
    document.querySelectorAll('#team [data-team-card]').forEach(function (card, index) {
      const item = items[index];
      if (!item) return;
      card.querySelectorAll('.team-name, .team-bio h3').forEach(function (node) {
        if (item.name) node.textContent = item.name;
      });
      card.querySelectorAll('.team-role, .team-bio strong').forEach(function (node) {
        if (item.role) node.textContent = item.role;
      });
      const bio = card.querySelector('.team-bio p:not(.eyebrow)');
      if (item.bio && bio) bio.textContent = item.bio;
    });
  }

  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, function (char) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char];
    });
  }

  function renderFaqAnswer(item) {
    const lines = String(item.answer || '').split(/\n+/).map(function (line) {
      return line.trim();
    }).filter(Boolean);
    const parts = [];
    let index = 0;

    while (index < lines.length) {
      const line = lines[index];

      if (/^•\s+/.test(line)) {
        const list = [];
        while (index < lines.length && /^•\s+/.test(lines[index])) {
          list.push('<li>' + escapeHTML(lines[index].replace(/^•\s+/, '')) + '</li>');
          index += 1;
        }
        parts.push('<ul>' + list.join('') + '</ul>');
        continue;
      }

      if (/^\d+\.\s+/.test(line)) {
        const list = [];
        while (index < lines.length && /^\d+\.\s+/.test(lines[index])) {
          list.push('<li>' + escapeHTML(lines[index].replace(/^\d+\.\s+/, '')) + '</li>');
          index += 1;
        }
        parts.push('<ol>' + list.join('') + '</ol>');
        continue;
      }

      parts.push('<p>' + escapeHTML(line) + '</p>');
      index += 1;
    }

    if (item.link && item.link.href && item.link.text) {
      parts.push('<a class="faq-link" href="' + escapeHTML(item.link.href) + '">' + escapeHTML(item.link.text) + ' <span aria-hidden="true">↗</span></a>');
    }

    return parts.join('');
  }

  function applyFaq(items) {
    if (!Array.isArray(items) || !items.length) return;
    const grid = document.querySelector('#faq .faq-grid');
    if (!grid) return;
    grid.innerHTML = items.map(function (item) {
      return '<details><summary>' + escapeHTML(item.question || '') + '</summary><div class="faq-answer">' + renderFaqAnswer(item) + '</div></details>';
    }).join('');
  }

  function applyVisibility(hidden) {
    if (!Array.isArray(hidden)) return;
    Object.entries(sectionSelectors).forEach(function (entry) {
      const section = document.querySelector(entry[1]);
      if (!section) return;
      section.hidden = hidden.includes(entry[0]);
    });
  }

  function applyOrder(order) {
    if (!Array.isArray(order)) return;
    const main = document.querySelector('main');
    if (!main) return;
    const nodes = {};
    Object.entries(sectionSelectors).forEach(function (entry) {
      const node = document.querySelector(entry[1]);
      if (node) nodes[entry[0]] = node;
    });
    order.forEach(function (key) {
      if (nodes[key]) main.appendChild(nodes[key]);
    });
  }

  function applyDesign(design) {
    if (!design || typeof design !== 'object') return;
    if (design.accent) { const legacy = ['#43ff5f','#43ff61','#75ff89','#75ff88','#8cff9d','#78d69c','#74df9b','#1ac23a','#36ff63','#20bf3c','#71ff85'].includes(String(design.accent).toLowerCase()); document.documentElement.style.setProperty('--mwp-green', legacy ? '#3894C4' : design.accent); }
  }

  function applyPricing(pricing) {
    if (!pricing || typeof pricing !== 'object') return;
    const width = document.querySelector('#width');
    const height = document.querySelector('#height');
    const distance = document.querySelector('#distanceKm');
    const serviceType = document.querySelector('#serviceType');
    const printQuality = document.querySelector('#printQuality');
    const designService = document.querySelector('#designService');
    const urgency = document.querySelector('#urgency');
    const currency = document.querySelector('#currency');
    const priceOutput = document.querySelector('#priceOutput');
    const areaOutput = document.querySelector('#areaOutput');
    const breakdown = document.querySelector('#breakdown');
    if (!width || !height || !priceOutput || !breakdown) return;
    const MAX_HEIGHT_M = Math.max(Number(pricing.maxHeightM) || 4, 0.2);
    height.setAttribute('max', String(MAX_HEIGHT_M));

    const rates = { EUR: 1 };
    const symbols = { EUR: '€' };
    function format(value, code) {
      return (symbols[code] || code) + ' ' + Math.max(0, Math.round(value)).toLocaleString('de-DE');
    }
    function calculate() {
      const widthValue = Number.parseFloat(width.value);
      const heightValue = Number.parseFloat(height.value);
      const distanceValue = Number.parseFloat(distance?.value);
      const w = Number.isFinite(widthValue) ? Math.max(widthValue, 0) : 0;
      const h = Number.isFinite(heightValue) ? Math.max(heightValue, 0) : 0;
      const km = Number.isFinite(distanceValue) ? Math.max(distanceValue, 0) : 0;
      if (h > MAX_HEIGHT_M) {
        priceOutput.textContent = '—';
        if (areaOutput) areaOutput.textContent = 'Die maximale Druckhöhe beträgt ' + MAX_HEIGHT_M.toFixed(1).replace('.', ',') + ' m.';
        breakdown.innerHTML = '<div class="breakdown-row"><span>Hinweis</span><strong>Maximale Höhe: ' + MAX_HEIGHT_M.toFixed(1).replace('.', ',') + ' m</strong></div>';
        return;
      }
      if (w <= 0 || h <= 0) {
        priceOutput.textContent = '—';
        if (areaOutput) areaOutput.textContent = 'Bitte geben Sie eine Breite und Höhe größer als 0 ein.';
        breakdown.innerHTML = '<div class="breakdown-row"><span>Hinweis</span><strong>Ungültige Maße</strong></div>';
        return;
      }
      const area = w * h;
      const minArea = Math.max(Number(pricing.minArea) || 2, 2);
      const billable = Math.max(area, minArea);
      const base = Math.max(Number(pricing.baseRateEUR) || 220, 0);
      const designCost = designService?.value === 'new' ? Math.max(Number(pricing.newDesignEUR) || 150, 0) : 0;
      const freeKm = Math.max(Number(pricing.freeDistanceKm) || 50, 0);
      const extraRate = Math.max(Number(pricing.extraKmRateEUR) || .5, 0);
      const chargedKm = Math.max(0, km - freeKm);
      const travel = chargedKm * extraRate;
      const fast = urgency?.value === 'fast' ? Math.max(Number(pricing.fastMultiplier) || 1.18, 1) : 1;
      const code = 'EUR';
      const total = (billable * base + designCost + travel) * fast * (rates[code] || 1);
      priceOutput.textContent = format(total, code);
      if (areaOutput) areaOutput.textContent = 'Fläche ' + area.toFixed(2) + ' m² · berechnet ' + billable.toFixed(2) + ' m² · die ersten ' + freeKm + ' km rund um Frankfurt kostenlos';
      const serviceLabels = {wanddruck:'Direkter Wanddruck',akustik:'Druck auf Akustikpaneele',stoffbanner:'Druck auf Stoffbanner',leinwand:'Druck auf Leinwand'};
      const qualityLabels = {standard:'Standard',detail:'Detailreich',photo:'Fotorealistisch'};
      breakdown.innerHTML = [
        ['Druckart', serviceLabels[serviceType?.value] || serviceType?.value || 'Direkter Wanddruck'],
        ['Druckqualität', qualityLabels[printQuality?.value] || printQuality?.value || 'Standard'],
        ['Preis pro m²', format(base * (rates[code] || 1), code)],
        ['Mindestfläche', minArea.toFixed(2) + ' m²'],
        ['Design', format(designCost * (rates[code] || 1), code)],
        ['Entfernung', km.toFixed(0) + ' km'],
        ['Anfahrtskosten', chargedKm > 0 ? format(travel * (rates[code] || 1), code) : 'kostenlos'],
        ['Dringlichkeit', urgency?.value === 'fast' ? 'Schneller Termin' : 'Normal']
      ].map(function (row) {
        return '<div class="breakdown-row"><span>' + row[0] + '</span><strong>' + row[1] + '</strong></div>';
      }).join('');
    }
    [width, height, distance, serviceType, printQuality, designService, urgency].forEach(function (field) {
      field?.addEventListener('input', calculate);
      field?.addEventListener('change', calculate);
    });
    height.addEventListener('blur', function () {
      const value = Number.parseFloat(height.value);
      if (Number.isFinite(value) && value > MAX_HEIGHT_M) {
        height.value = String(MAX_HEIGHT_M);
        calculate();
      }
    });
    calculate();
  }

  async function applyConfig() {
    const config = await loadConfig();
    if (!config || config.enabled === false) return;
    applyDesign(config.design);
    applyVisibility(config.hiddenSections);
    applyOrder(config.sectionOrder);
    applyTexts(config.texts);
    applyLinks(config.links);
    applyMedia(config.media);
    applyBenefits(config.benefits);
    applyServices(config.services);
    applyProcess(config.process);
    applyTeam(config.team);
    applyFaq(config.faq);
    applyPricing(config.pricing);
  }

  function schedule() {
    applyConfig();
    window.setTimeout(applyConfig, 250);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', schedule, { once: true });
  } else {
    schedule();
  }
})();
