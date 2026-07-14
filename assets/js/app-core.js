(function(){
  'use strict';

  const STORAGE_POSTS = 'mwp_posts_v1';
  const STORAGE_INQUIRIES = 'mwp_inquiries_v1';
  const CONTACT_FILES_LIMIT = 4;
  const FILE_SIZE_LIMIT = 900 * 1024;
  const CONTACT_EMAIL = 'LAIITHTT81@GMAIL.COM';

  const defaultPosts = [
    {
      id:'demo-1',
      title:'Druck auf Akustikpaneele',
      category:'Service',
      status:'published',
      date:'2026-06-16',
      excerpt:'Bedruckte Akustikpaneele für Räume, in denen Gestaltung und Akustik zusammengehören.',
      body:'Wir prüfen Material, Paneelaufteilung und Motiv, bevor die Druckdatei vorbereitet wird.',
      image:''
    },
    {
      id:'demo-2',
      title:'Wanddrucke',
      category:'Service',
      status:'published',
      date:'2026-06-12',
      excerpt:'Logos, Texte und Bilder direkt auf die vorbereitete Wand.',
      body:'Untergrund, Größe und Position werden vor dem Termin gemeinsam abgestimmt.',
      image:''
    },
    {
      id:'demo-3',
      title:'Designerstellung',
      category:'Design',
      status:'published',
      date:'2026-06-08',
      excerpt:'Prüfung und Erstellung von Druckdaten für die tatsächliche Fläche.',
      body:'Auflösung, Maßstab, Farben und Lesbarkeit werden vor der Freigabe kontrolliert.',
      image:''
    }
  ];

  const $ = (sel, root=document) => root.querySelector(sel);
  const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));

  function safeParse(value, fallback){
    try { return JSON.parse(value) || fallback; } catch { return fallback; }
  }
  function getPosts(){
    const stored = safeParse(localStorage.getItem(STORAGE_POSTS), []);
    return Array.isArray(stored) && stored.length ? stored : defaultPosts;
  }
  function getInquiries(){
    return safeParse(localStorage.getItem(STORAGE_INQUIRIES), []);
  }
  function saveInquiries(list){
    localStorage.setItem(STORAGE_INQUIRIES, JSON.stringify(list));
  }
  function uid(prefix='id'){
    return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }
  function trackingId(){
    const d = new Date();
    const stamp = d.toISOString().slice(0,10).replaceAll('-','');
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `MWP-${stamp}-${rand}`;
  }
  const ORDER_STATUSES = {
    new:'Neu',
    review:'In Prüfung',
    design:'Design / Vorbereitung',
    awaiting_approval:'Warten auf Freigabe',
    scheduled:'Termin geplant',
    printing:'In Produktion',
    completed:'Abgeschlossen',
    cancelled:'Storniert'
  };
  function statusLabel(value){ return ORDER_STATUSES[value] || value || 'Neu'; }
  function statusProgress(value){
    const order = ['new','review','design','awaiting_approval','scheduled','printing','completed'];
    if(value === 'cancelled') return 0;
    const idx = Math.max(0, order.indexOf(value || 'new'));
    return Math.round((idx / (order.length - 1)) * 100);
  }
  function normalizeInquiry(item){
    if(!item) return item;
    if(!item.trackingId) item.trackingId = trackingId();
    if(!item.status) item.status = 'new';
    if(!Array.isArray(item.statusHistory)){
      item.statusHistory = [{status:item.status, date:item.createdAt || new Date().toISOString(), note:'Anfrage wurde erstellt.'}];
    }
    return item;
  }
  function toast(message){
    const box = $('#toast');
    if(!box) return alert(message);
    box.textContent = message;
    box.classList.add('show');
    clearTimeout(window.__mwpToast);
    window.__mwpToast = setTimeout(()=>box.classList.remove('show'), 3400);
  }
  function currencySymbol(){
    return '€';
  }
  function formatMoney(amount, code){
    const rounded = Math.round(amount / 5) * 5;
    const symbol = currencySymbol(code);
    if(code === 'JOD') return `${rounded.toLocaleString('de-DE')} ${symbol}`;
    return `${symbol} ${rounded.toLocaleString('de-DE')}`;
  }
  function convertFromEUR(value){
    return value;
  }
  function readFile(file){
    return new Promise((resolve) => {
      if(!file) return resolve(null);
      const reader = new FileReader();
      reader.onload = () => resolve({
        name:file.name,
        type:file.type || 'unknown',
        size:file.size,
        dataUrl:reader.result
      });
      reader.onerror = () => resolve({name:file.name,type:file.type || 'unknown',size:file.size,error:'Could not read file'});
      reader.readAsDataURL(file);
    });
  }
  async function readFiles(input, limit=CONTACT_FILES_LIMIT){
    const files = Array.from(input?.files || []).slice(0, limit);
    const safeFiles = files.filter(f => f.size <= FILE_SIZE_LIMIT);
    const skipped = files.filter(f => f.size > FILE_SIZE_LIMIT);
    const read = await Promise.all(safeFiles.map(readFile));
    return {files:read.filter(Boolean), skipped};
  }
  function clamp(value, min, max){ return Math.min(max, Math.max(min, value)); }
  function loadImage(dataUrl){
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = dataUrl;
    });
  }
  function estimateBgColor(data, width, height){
    const step = Math.max(1, Math.floor(Math.min(width, height) / 80));
    let r = 0, g = 0, b = 0, count = 0;
    const sampleAt = (x, y) => {
      const i = (y * width + x) * 4;
      const alpha = data[i+3];
      if(alpha < 30) return;
      r += data[i]; g += data[i+1]; b += data[i+2]; count++;
    };
    for(let x=0; x<width; x+=step){ sampleAt(x, 0); sampleAt(x, height - 1); }
    for(let y=step; y<height-step; y+=step){ sampleAt(0, y); sampleAt(width - 1, y); }
    if(!count) return {r:245, g:245, b:245};
    return {r:r/count, g:g/count, b:b/count};
  }
  async function autoRemoveBackground(readResult){
    if(!readResult?.dataUrl || !String(readResult.type || '').startsWith('image/')) return readResult;
    try {
      const img = await loadImage(readResult.dataUrl);
      const maxSide = 1800;
      const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
      const width = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
      const height = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      const ctx = canvas.getContext('2d', {willReadFrequently:true});
      ctx.drawImage(img, 0, 0, width, height);
      const imageData = ctx.getImageData(0, 0, width, height);
      const pixels = imageData.data;
      const bg = estimateBgColor(pixels, width, height);
      const threshold = 26;
      const softness = 36;
      for(let i=0; i<pixels.length; i+=4){
        const alpha = pixels[i+3];
        if(alpha === 0) continue;
        const rr = pixels[i], gg = pixels[i+1], bb = pixels[i+2];
        const dist = Math.sqrt((rr - bg.r) ** 2 + (gg - bg.g) ** 2 + (bb - bg.b) ** 2);
        const max = Math.max(rr, gg, bb), min = Math.min(rr, gg, bb);
        const sat = max - min;
        const lum = (rr + gg + bb) / 3;
        const likelyBg = dist < (threshold + softness) || (lum > 242 && sat < 22);
        if(!likelyBg) continue;
        let newAlpha = Math.round(clamp((dist - threshold) / softness, 0, 1) * 255);
        if(lum > 247 && sat < 12) newAlpha = Math.min(newAlpha, 10);
        pixels[i+3] = Math.min(alpha, newAlpha);
      }
      ctx.putImageData(imageData, 0, 0);
      return Object.assign({}, readResult, { type:'image/png', dataUrl:canvas.toDataURL('image/png') });
    } catch(err){
      console.warn('Background removal skipped:', err);
      return readResult;
    }
  }
  async function prepareArtworkFile(file){
    const read = await readFile(file);
    if(!read?.dataUrl) return read;
    return autoRemoveBackground(read);
  }
  function renderFileList(input, target){
    const box = typeof target === 'string' ? $(target) : target;
    if(!box || !input) return;
    const files = Array.from(input.files || []);
    box.innerHTML = files.length ? files.map(file => {
      const size = file.size > 1024*1024 ? `${(file.size/1024/1024).toFixed(1)} MB` : `${Math.round(file.size/1024)} KB`;
      const warn = file.size > FILE_SIZE_LIMIT ? ' - Datei ist zu groß' : '';
      return `<span class="file-pill">${escapeHTML(file.name)} · ${size}${warn}</span>`;
    }).join('') : '';
  }
  function escapeHTML(str){
    return String(str ?? '').replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
  }
  function downloadJSON(filename, data){
    const blob = new Blob([JSON.stringify(data, null, 2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  }


  function initHeaderScroll(){
    const update = () => {
      const progress = Math.min(Math.max(window.scrollY / 500, 0), 1);
      document.documentElement.style.setProperty('--header-darkness', progress.toFixed(3));
      document.body.classList.toggle('header-scrolled', progress > 0.02);
    };
    update();
    window.addEventListener('scroll', update, {passive:true});
    window.addEventListener('resize', update);
  }

  function initNav(){
    const header = $('.header');
    const toggle = $('.menu-toggle');
    if(!header || !toggle) return;
    const closeMenu = () => {
      header.classList.remove('open');
      document.body.classList.remove('menu-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Navigation öffnen');
    };
    toggle.addEventListener('click', () => {
      const open = header.classList.toggle('open');
      document.body.classList.toggle('menu-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Navigation schließen' : 'Navigation öffnen');
    });
    $$('.nav a').forEach(a => a.addEventListener('click', closeMenu));
    document.addEventListener('keydown', event => { if(event.key === 'Escape') closeMenu(); });
  }

  function initReveal(){
    const items = $$('[data-reveal]');
    if(!items.length) return;
    items.forEach(el => el.classList.add('reveal-init'));
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if(entry.isIntersecting){
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, {threshold:.12});
    items.forEach(el => observer.observe(el));
  }

  function initHeroPrint(){
    const wall = $('.hero-wall');
    const textInput = $('#heroTextInput');
    const heroText = $('#heroPrintText');
    const fileInput = $('#heroImageInput');
    const image = $('#heroPrintImage');
    const replay = $('#heroReplay');
    const clear = $('#heroClear');
    const moveUp = $('#heroMoveUp');
    const moveDown = $('#heroMoveDown');
    const moveLeft = $('#heroMoveLeft');
    const moveRight = $('#heroMoveRight');
    const sizeRange = $('#heroPrintSize');
    if(!wall || !textInput || !heroText) return;

    const pos = {x:25, y:22, size:53};

    function clamp(value, min, max){
      return Math.min(Math.max(value, min), max);
    }

    function applyPosition(){
      if(image){
        image.style.left = `${pos.x}%`;
        image.style.top = `${pos.y}%`;
        image.style.width = `${pos.size}%`;
      }
      heroText.style.left = `${pos.x}%`;
      heroText.style.top = `${pos.y + 3}%`;
      heroText.style.fontSize = `${Math.round(pos.size * 1.65)}px`;
      heroText.style.maxWidth = '86%';
      heroText.style.lineHeight = '.9';
    }

    function nudge(dx=0, dy=0){
      pos.x = clamp(pos.x + dx, 4, 70);
      pos.y = clamp(pos.y + dy, 6, 62);
      applyPosition();
      play();
    }

    function play(){
      wall.classList.remove('printing');
      void wall.offsetWidth;
      wall.classList.add('printing');
    }

    textInput.addEventListener('input', () => {
      heroText.textContent = textInput.value.trim() || 'Main WallPrint';
      wall.classList.remove('image-mode');
      applyPosition();
      play();
    });

    fileInput?.addEventListener('change', async () => {
      const file = fileInput.files && fileInput.files[0];
      if(!file) return;
      toast('Motiv wird vorbereitet …');
      const prepared = await prepareArtworkFile(file);
      if(prepared?.dataUrl){
        image.src = prepared.dataUrl;
        wall.classList.add('image-mode');
        applyPosition();
        play();
        toast('Motiv gesetzt.');
      }
    });

    moveUp?.addEventListener('click', () => nudge(0, -5));
    moveDown?.addEventListener('click', () => nudge(0, 5));
    moveLeft?.addEventListener('click', () => nudge(-5, 0));
    moveRight?.addEventListener('click', () => nudge(5, 0));
    sizeRange?.addEventListener('input', () => {
      pos.size = clamp(Number(sizeRange.value) || 53, 28, 82);
      applyPosition();
    });

    replay?.addEventListener('click', play);
    clear?.addEventListener('click', () => {
      if(image) image.removeAttribute('src');
      if(fileInput) fileInput.value = '';
      wall.classList.remove('image-mode');
      heroText.textContent = textInput.value.trim() || 'Main WallPrint';
      pos.x = 25; pos.y = 22; pos.size = Number(sizeRange?.value) || 53;
      applyPosition();
      play();
      toast('Motiv wurde gelöscht.');
    });

    applyPosition();
    setTimeout(play, 700);
  }

  function initCalculator(){
    const form = $('#priceForm');
    if(!form) return;
    const fields = ['width','height','distanceKm','serviceType','printQuality','designService','urgency'].map(id => $('#'+id));
    const priceOutput = $('#priceOutput');
    const areaOutput = $('#areaOutput');
    const breakdown = $('#breakdown');
    const copy = $('#copyEstimate');
    const heightField = $('#height');
    heightField?.setAttribute('max', '4');

    const BASE_RATE_EUR = 220;
    const MIN_BILLABLE_AREA = 2;
    const MAX_HEIGHT_M = 4;
    const FREE_DISTANCE_KM = 50;
    const EXTRA_KM_RATE_EUR = 0.50;

    const multipliers = {
      designService:{ready:0, minor:0, new:150},
      urgency:{normal:1, fast:1.18}
    };

    const designLabels = {
      ready:'Design ist fertig, keine Anpassung nötig',
      minor:'Kleine Anpassung nötig',
      new:'Neues Design vollständig erstellen'
    };

    const urgencyLabels = {
      normal:'Normal',
      fast:'Schneller Termin'
    };

    function calc(){
      const widthRaw = parseFloat($('#width')?.value);
      const heightRaw = parseFloat($('#height')?.value);
      const distanceRaw = parseFloat($('#distanceKm')?.value);
      const width = Number.isFinite(widthRaw) ? Math.max(widthRaw, 0) : 0;
      const height = Number.isFinite(heightRaw) ? Math.max(heightRaw, 0) : 0;
      const distanceKm = Number.isFinite(distanceRaw) ? Math.max(distanceRaw, 0) : 0;
      const area = width * height;

      if(height > MAX_HEIGHT_M){
        priceOutput.textContent = '—';
        areaOutput.textContent = `Die maximale Druckhöhe beträgt ${MAX_HEIGHT_M.toFixed(1).replace('.', ',')} m.`;
        breakdown.innerHTML = `<div class="breakdown-row"><span>Hinweis</span><strong>Maximale Höhe: ${MAX_HEIGHT_M.toFixed(1).replace('.', ',')} m</strong></div>`;
        priceOutput.closest('.result-card')?.classList.remove('is-calculated');
        return {valid:false,width,height,distanceKm,area,price:'—',currency:'EUR',reason:'max-height'};
      }

      if(width <= 0 || height <= 0){
        priceOutput.textContent = '—';
        areaOutput.textContent = 'Bitte geben Sie eine Breite und Höhe größer als 0 ein.';
        breakdown.innerHTML = '<div class="breakdown-row"><span>Hinweis</span><strong>Ungültige Maße</strong></div>';
        priceOutput.closest('.result-card')?.classList.remove('is-calculated');
        return {valid:false,width,height,distanceKm,area:0,price:'—',currency:'EUR'};
      }
      const billableArea = Math.max(area, MIN_BILLABLE_AREA);
      const serviceType = $('#serviceType')?.value || 'wanddruck';
      const printQuality = $('#printQuality')?.value || 'standard';
      const design = $('#designService')?.value || 'ready';
      const urgency = $('#urgency')?.value || 'normal';
      const currency = 'EUR';

      const printEUR = billableArea * BASE_RATE_EUR;
      const designEUR = multipliers.designService[design] || 0;
      const chargeableKm = Math.max(0, distanceKm - FREE_DISTANCE_KM);
      const travelEUR = chargeableKm * EXTRA_KM_RATE_EUR;
      const subtotalEUR = (printEUR + designEUR + travelEUR) * (multipliers.urgency[urgency] || 1);
      const converted = convertFromEUR(subtotalEUR, currency);

      const serviceLabels = {wanddruck:'Direkter Wanddruck',akustik:'Druck auf Akustikpaneele',stoffbanner:'Druck auf Stoffbanner',leinwand:'Druck auf Leinwand'};
      const qualityLabels = {standard:'Standard',detail:'Detailreich',photo:'Fotorealistisch'};
      const rows = [
        ['Druckart', serviceLabels[serviceType] || serviceType],
        ['Druckqualität', qualityLabels[printQuality] || printQuality],
        ['Tatsächliche Fläche', `${area.toFixed(2)} m²`],
        ['Berechnete Fläche', `${billableArea.toFixed(2)} m²`],
        ['Mindestfläche', `${MIN_BILLABLE_AREA.toFixed(2)} m²`],
        ['Preis pro m²', formatMoney(convertFromEUR(BASE_RATE_EUR, currency), currency)],
        ['Druckpreis', formatMoney(convertFromEUR(printEUR, currency), currency)],
        ['Design-Service', `${designLabels[design] || design} · ${formatMoney(convertFromEUR(designEUR, currency), currency)}`],
        ['Entfernung ab Frankfurt', `${distanceKm.toFixed(0)} km`],
        ['Anfahrtskosten', chargeableKm > 0 ? `${chargeableKm.toFixed(0)} km × 0,50 € = ${formatMoney(convertFromEUR(travelEUR, currency), currency)}` : 'kostenlos innerhalb von 50 km'],
        ['Dringlichkeit', urgency === 'fast' ? '+18%' : 'Normal']
      ];

      priceOutput.textContent = formatMoney(converted, currency);
      priceOutput.closest('.result-card')?.classList.add('is-calculated');
      areaOutput.textContent = `Schätzung für eine Fläche von ${width.toFixed(1)} m × ${height.toFixed(1)} m. Die ersten ${FREE_DISTANCE_KM} km rund um Frankfurt sind kostenlos, danach jeder zusätzliche Kilometer 0,50 €.`;
      breakdown.innerHTML = rows.map(([k,v]) => `<div class="breakdown-row"><span>${k}</span><strong>${v}</strong></div>`).join('');

      return {valid:true,width,height,distanceKm,serviceType,printQuality,freeDistanceKm:FREE_DISTANCE_KM,extraKmRateEUR:EXTRA_KM_RATE_EUR,chargeableKm,travelEUR,area,billableArea,baseRate:BASE_RATE_EUR,price:formatMoney(converted,currency),currency,design,designLabel:designLabels[design] || design,designEUR,urgency,urgencyLabel:urgencyLabels[urgency] || urgency};
    }

    fields.forEach(el => el?.addEventListener('input', calc));
    fields.forEach(el => el?.addEventListener('change', calc));
    heightField?.addEventListener('blur', () => {
      const value = Number.parseFloat(heightField.value);
      if(Number.isFinite(value) && value > MAX_HEIGHT_M){
        heightField.value = String(MAX_HEIGHT_M);
        calc();
        toast(`Die maximale Druckhöhe beträgt ${MAX_HEIGHT_M} m.`);
      }
    });
    copy?.addEventListener('click', async () => {
      const c = calc();
      if(!c.valid && c.valid !== undefined){
        toast('Bitte geben Sie gültige Maße ein.');
        return;
      }
      const txt = estimateMailText(c);
      try {
        await sendWebsiteMail('estimate', 'Main WallPrint Kostenschätzung', Object.assign({}, c, {message:txt}));
        try { await navigator.clipboard.writeText(txt); } catch(err) {}
        toast('Schätzung wurde per E-Mail gesendet.');
      } catch(err) {
        try { await navigator.clipboard.writeText(txt); toast('E-Mail konnte nicht gesendet werden, die Schätzung wurde kopiert.'); }
        catch { downloadJSON('main-wallprint-estimate.json', c); toast('E-Mail konnte nicht gesendet werden, JSON-Datei wurde heruntergeladen.'); }
      }
    });
    calc();
  }

    function initConfigurator(){
    const form = $('#configForm');
    if(!form) return;
    const steps = $$('.config-step', form);
    let index = 0;
    const state = {contentType:'', designState:'', files:[]};
    const progress = $('#progressBar');
    const back = $('#configBack'), next = $('#configNext'), skip = $('#configSkip'), submit = $('#configSubmit');

    function setStep(i){
      index = Math.max(0, Math.min(steps.length-1, i));
      steps.forEach((step, idx) => step.classList.toggle('active', idx === index));
      if(progress) progress.style.width = `${((index+1)/steps.length)*100}%`;
      if(back) back.disabled = index === 0;
      next?.classList.toggle('hidden', index === steps.length-1);
      skip?.classList.toggle('hidden', index === steps.length-1);
      submit?.classList.toggle('hidden', index !== steps.length-1);
      if(index === steps.length-1) renderSummary();
    }
    $$('.option-grid').forEach(grid => {
      grid.addEventListener('click', e => {
        const btn = e.target.closest('button[data-value]'); if(!btn) return;
        $$('button', grid).forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        state[grid.dataset.name] = btn.dataset.value;
      });
    });
    $('#configFiles')?.addEventListener('change', e => renderFileList(e.currentTarget, '#configFileList'));
    function collectSummary(){
      return {
        id:uid('config'), trackingId:trackingId(), type:'configurator', status:'new', createdAt:new Date().toISOString(),
        statusHistory:[{status:'new', date:new Date().toISOString(), note:'Anfrage aus dem Konfigurator wurde erstellt.'}],
        contentType:state.contentType || 'Nicht angegeben',
        designState:state.designState || 'Nicht angegeben',
        width:$('#configWidth')?.value || '', height:$('#configHeight')?.value || '', unknownSize:$('#unknownSize')?.checked || false,
        name:$('#configName')?.value || '', email:$('#configEmail')?.value || '', notes:$('#configNotes')?.value || ''
      };
    }
    function renderSummary(){
      const s = collectSummary();
      const files = Array.from($('#configFiles')?.files || []).map(f=>f.name);
      $('#configSummary').innerHTML = `
        <div><strong>Inhalt:</strong> ${escapeHTML(s.contentType)}</div>
        <div><strong>Dateien:</strong> ${files.length ? files.map(escapeHTML).join(', ') : 'Keine Dateien ausgewählt'}</div>
        <div><strong>Maße:</strong> ${s.unknownSize ? 'Maße unbekannt' : `${escapeHTML(s.width || '?')}m × ${escapeHTML(s.height || '?')}m`}</div>
        <div><strong>Design:</strong> ${escapeHTML(s.designState)}</div>
        <div><strong>Kontakt:</strong> ${escapeHTML(s.name || '—')} · ${escapeHTML(s.email || '—')}</div>
        <div><strong>Notizen:</strong> ${escapeHTML(s.notes || '—')}</div>`;
    }
    back?.addEventListener('click', () => setStep(index-1));
    next?.addEventListener('click', () => setStep(index+1));
    skip?.addEventListener('click', () => setStep(index+1));
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const data = collectSummary();
      const {files, skipped} = await readFiles($('#configFiles'), 5);
      data.files = files;
      data.fileNames = files.map(f => f.name);
      data.skippedFiles = skipped.map(f => ({name:f.name,size:f.size,type:f.type}));
      const list = getInquiries(); list.unshift(data); saveInquiries(list);
      try {
        await sendWebsiteMail('configurator', 'Schnelle Projektanfrage von Main WallPrint', Object.assign({}, data, {messageText:configuratorMailText(data)}));
        toast('Anfrage wurde erfolgreich gesendet.');
      } catch(err) {
        downloadJSON(`main-wallprint-configurator-${Date.now()}.json`, data);
        toast('E-Mail konnte nicht gesendet werden, Anfrage wurde als JSON gespeichert.');
      }
      form.reset();
      $$('.option-grid button').forEach(b => b.classList.remove('selected'));
      state.contentType=''; state.designState=''; setStep(0); $('#configFileList').innerHTML='';
    });
    setStep(0);
  }

  function initPosts(){
    const grid = $('#postGrid');
    if(!grid) return;
    const posts = getPosts().filter(p => p.status === 'published').sort((a,b) => String(b.date).localeCompare(String(a.date))).slice(0,9);
    grid.innerHTML = posts.map(post => {
      const href = `project.html?post=${encodeURIComponent(post.id || post.title || '')}`;
      return `
      <article class="post-card project-preview-card">
        <a class="post-image post-link" href="${href}" aria-label="${escapeHTML(post.title)} Details öffnen">${post.image ? `<img src="${post.image}" alt="${escapeHTML(post.title)}">` : 'MWP'}</a>
        <div class="post-body">
          <a class="post-meta" href="${href}">${escapeHTML(post.category || 'Beitrag')} · ${escapeHTML(post.date || '')}</a>
          <h3><a class="project-title-link" href="${href}">${escapeHTML(post.title)}</a></h3>
          <p>${escapeHTML(post.excerpt || post.body || '')}</p>
          <a class="read-more" href="${href}">Mehr</a>
        </div>
      </article>`;
    }).join('');
  }

  function setContactStatus(message, isError=false){
    const box = $('#contactStatus');
    if(!box) return;
    box.innerHTML = message;
    box.classList.toggle('error', Boolean(isError));
    box.classList.add('show');
  }

  function buildContactPayload(){
    return {
      id:uid('contact'),
      trackingId:trackingId(),
      type:'Main WallPrint Kontaktformular',
      status:'new',
      createdAt:new Date().toISOString(),
      statusHistory:[{status:'new', date:new Date().toISOString(), note:'Kontaktanfrage wurde erstellt.'}],
      formName:'Main WallPrint Projektanfrage – Website',
      name:$('#contactName')?.value.trim() || '',
      email:$('#contactEmail')?.value.trim() || '',
      phone:$('#contactPhone')?.value.trim() || '',
      city:$('#contactCity')?.value.trim() || '',
      projectType:$('#contactProjectType')?.value || '',
      designState:$('#contactDesignState')?.value || '',
      width:$('#contactWidth')?.value || '',
      height:$('#contactHeight')?.value || '',
      surface:$('#contactSurface')?.value || '',
      message:$('#contactMessage')?.value.trim() || '',
      consent:$('#contactConsent')?.checked || false
    };
  }

  function contactMailText(data){
    return [
      'Neue Anfrage von der Main WallPrint Website',
      '',
      '— Kontaktdaten —',
      `Name: ${data.name || '-'}`,
      `E-Mail: ${data.email || '-'}`,
      `Telefon: ${data.phone || '-'}`,
      `Stadt / PLZ: ${data.city || '-'}`,
      '',
      '— Projektangaben —',
      `Projektart: ${data.projectType || '-'}`,
      `Designstatus: ${data.designState || '-'}`,
      `Maße: ${data.width || '?'} m × ${data.height || '?'} m`,
      `Wandzustand: ${data.surface || '-'}`,
      '',
      '— Nachricht —',
      data.message || '-',
      '',
      'Diese Anfrage wurde über das Website-Formular gesendet.'
    ].join('\n');
  }

  function openPreparedEmail(data){
    const subjectParts = ['Main WallPrint Anfrage'];
    if(data.projectType) subjectParts.push(data.projectType);
    if(data.city) subjectParts.push(data.city);
    const subject = subjectParts.join(' – ');
    const href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(contactMailText(data))}`;
    window.location.href = href;
  }

  async function sendWebsiteMail(kind, subject, data){
    const isStaticHost = location.hostname.endsWith('github.io') || location.protocol === 'file:';
    if(isStaticHost) throw new Error('static_host_no_php');
    const response = await fetch('./send-mail.php', {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({kind, subject, data})
    });
    let result = {};
    try { result = await response.json(); } catch(err) {}
    if(!response.ok || !result.ok){
      throw new Error(result.error || 'mail_failed');
    }
    return result;
  }

  function estimateMailText(c){
    return [
      'Main WallPrint Kostenschätzung',
      '',
      `Druckart: ${c.serviceType || 'wanddruck'}`,
      `Druckqualität: ${c.printQuality || 'standard'}`,
      `Fläche: ${c.width}m × ${c.height}m (${c.area.toFixed(2)} m²)`,
      `Berechnete Fläche: ${c.billableArea.toFixed(2)} m²`,
      `Preis pro m²: ${formatMoney(convertFromEUR(c.baseRate, c.currency), c.currency)}`,
      `Design-Service: ${c.designLabel || c.design} (${formatMoney(convertFromEUR(c.designEUR, c.currency), c.currency)})`,
      `Entfernung ab Frankfurt: ${c.distanceKm || 0} km`,
      `Anfahrtskosten: ${(c.chargeableKm || 0) > 0 ? `${c.chargeableKm} zusätzliche km × 0,50 €` : 'kostenlos innerhalb von 50 km'}`,
      `Dringlichkeit: ${c.urgencyLabel || c.urgency}`,
      `Geschätzter Preis: ${c.price}`,
      '',
      'Gesendet über den Preiskalkulator.'
    ].join('\n');
  }

  function configuratorMailText(data){
    return [
      'Main WallPrint Projektanfrage',
      '',
      `Tracking-ID: ${data.trackingId || '-'}`,
      `Inhalt: ${data.contentType || '-'}`,
      `Designstatus: ${data.designState || '-'}`,
      `Maße: ${data.unknownSize ? 'Maße unbekannt' : `${data.width || '?'}m × ${data.height || '?'}m`}`,
      `Name: ${data.name || '-'}`,
      `E-Mail: ${data.email || '-'}`,
      `Notizen: ${data.notes || '-'}`,
      `Dateien: ${(data.fileNames || []).join(', ') || '-'}`
    ].join('\n');
  }

  function validateContact(data){
    const errors = [];
    if(!data.name) errors.push('Name');
    if(!data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.push('gültige E-Mail-Adresse');
    if(!data.projectType) errors.push('Projektart');
    if(!data.designState) errors.push('Designstatus');
    if(!data.message) errors.push('Nachricht');
    if(!data.consent) errors.push('Einverständnis');
    return errors;
  }

  function initContact(){
    const form = $('#contactForm');
    if(!form) return;
    const fileInput = $('#contactFiles');
    const prepareEmailBtn = $('#prepareEmailBtn');
    fileInput?.addEventListener('change', e => renderFileList(e.currentTarget, '#contactFileList'));

    prepareEmailBtn?.addEventListener('click', () => {
      const data = buildContactPayload();
      const errors = validateContact(data).filter(label => label !== 'Einverständnis');
      if(errors.length){
        setContactStatus(`Bitte ergänzen: ${errors.join(', ')}.`, true);
        toast('Bitte füllen Sie die Pflichtfelder aus.');
        return;
      }
      openPreparedEmail(data);
      setContactStatus('Ein E-Mail-Entwurf mit den Daten wurde vorbereitet.');
    });

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const data = buildContactPayload();
      const errors = validateContact(data);
      if(errors.length){
        setContactStatus(`Bitte ergänzen: ${errors.join(', ')}.`, true);
        toast('Bitte prüfen Sie das Kontaktformular.');
        return;
      }
      const {files, skipped} = await readFiles(fileInput, 8);
      data.files = files;
      data.fileNames = files.map(f => f.name);
      data.skippedFiles = skipped.map(f => ({name:f.name,size:f.size,type:f.type}));
      const list = getInquiries();
      list.unshift(data);
      saveInquiries(list);
      try {
        await sendWebsiteMail('contact', 'Anfrage über das Main WallPrint Formular', Object.assign({}, data, {messageText:contactMailText(data)}));
        setContactStatus(`Danke! Anfrage wurde erfolgreich gesendet.<br><strong>Tracking-ID:</strong> ${escapeHTML(data.trackingId)}`);
        toast('Kontaktanfrage wurde gesendet.');
      } catch(err) {
        openPreparedEmail(data);
        setContactStatus('Der automatische Versand war nicht möglich, daher wurde ein E-Mail-Entwurf vorbereitet.', true);
        toast('Automatischer Versand nicht verfügbar.');
      }
      form.reset();
      $('#contactFileList').innerHTML = '';
    });
  }

  function initTeamPage(){
    const cards = $$('[data-team-card]');
    if(!cards.length) return;
    cards.forEach(card => {
      const open = $('.team-open', card);
      const close = $('.team-close', card);
      open?.addEventListener('click', () => {
        cards.forEach(c => c.classList.toggle('active', c === card));
        card.scrollIntoView({behavior:'smooth', block:'start'});
      });
      close?.addEventListener('click', (event) => {
        event.stopPropagation();
        card.classList.remove('active');
      });
    });
    document.addEventListener('keydown', (event) => {
      if(event.key === 'Escape') cards.forEach(c => c.classList.remove('active'));
    });
  }


  function renderTrackingResult(item){
    const box = $('#trackingResult');
    if(!box) return;
    if(!item){
      box.innerHTML = `<p class="eyebrow">Status</p><h3>Nichts gefunden</h3><p class="muted">Bitte prüfen Sie Tracking-ID und E-Mail der Anfrage.</p>`;
      box.classList.add('not-found');
      return;
    }
    normalizeInquiry(item);
    const progress = statusProgress(item.status);
    const history = (item.statusHistory || []).slice().reverse().map(h => `
      <li>
        <strong>${escapeHTML(statusLabel(h.status))}</strong>
        <span>${new Date(h.date).toLocaleString('de-DE')}</span>
        ${h.note ? `<p>${escapeHTML(h.note)}</p>` : ''}
      </li>`).join('');
    box.classList.remove('not-found');
    box.innerHTML = `
      <p class="eyebrow">Tracking-ID</p>
      <h3>${escapeHTML(item.trackingId)}</h3>
      <div class="status-pill">${escapeHTML(statusLabel(item.status))}</div>
      <div class="tracking-progress"><span style="width:${progress}%"></span></div>
      <div class="tracking-details">
        <div><strong>Kunde</strong><span>${escapeHTML(item.name || '—')}</span></div>
        <div><strong>E-Mail</strong><span>${escapeHTML(item.email || '—')}</span></div>
        <div><strong>Projekt</strong><span>${escapeHTML(item.projectType || item.contentType || '—')}</span></div>
        <div><strong>Datum</strong><span>${new Date(item.createdAt).toLocaleString('de-DE')}</span></div>
      </div>
      ${item.adminNote ? `<div class="client-note"><strong>Nachricht vom Team</strong><p>${escapeHTML(item.adminNote)}</p></div>` : ''}
      <ol class="tracking-history">${history}</ol>
    `;
  }

  function initTracking(){
    const form = $('#trackingForm');
    if(!form) return;
    form.addEventListener('submit', e => {
      e.preventDefault();
      const id = ($('#trackingIdInput')?.value || '').trim().toUpperCase();
      const email = ($('#trackingEmailInput')?.value || '').trim().toLowerCase();
      const inquiries = getInquiries().map(normalizeInquiry);
      saveInquiries(inquiries);
      const match = inquiries.find(item => String(item.trackingId || '').toUpperCase() === id && String(item.email || '').trim().toLowerCase() === email);
      renderTrackingResult(match || null);
    });
  }

  function initYear(){ const y=$('#year'); if(y) y.textContent = new Date().getFullYear(); }

  document.addEventListener('DOMContentLoaded', () => {
    initYear(); initHeroPrint(); initCalculator(); initConfigurator(); initPosts(); initTeamPage(); initTracking(); initContact();
  });

  window.MWP = {getPosts, getInquiries, saveInquiries, escapeHTML, readFile, downloadJSON, toast, STORAGE_POSTS, STORAGE_INQUIRIES, defaultPosts, trackingId, statusLabel, statusProgress, normalizeInquiry, ORDER_STATUSES};
})();
