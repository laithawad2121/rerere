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
  function currencySymbol(code){
    return code === 'JOD' ? 'JOD' : code === 'USD' ? '$' : '€';
  }
  function formatMoney(amount, code){
    const rounded = Math.round(amount / 5) * 5;
    const symbol = currencySymbol(code);
    if(code === 'JOD') return `${rounded.toLocaleString('de-DE')} ${symbol}`;
    return `${symbol} ${rounded.toLocaleString('de-DE')}`;
  }
  function convertFromEUR(value, code){
    if(code === 'JOD') return value * 0.77;
    if(code === 'USD') return value * 1.08;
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
    const fields = ['width','height','distanceKm','designService','urgency','currency'].map(id => $('#'+id));
    const priceOutput = $('#priceOutput');
    const areaOutput = $('#areaOutput');
    const breakdown = $('#breakdown');
    const copy = $('#copyEstimate');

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
        return {valid:false,width,height,distanceKm,area,price:'—',currency:$('#currency')?.value || 'EUR',reason:'max-height'};
      }

      if(width <= 0 || height <= 0){
        priceOutput.textContent = '—';
        areaOutput.textContent = 'Bitte geben Sie eine Breite und Höhe größer als 0 ein.';
        breakdown.innerHTML = '<div class="breakdown-row"><span>Hinweis</span><strong>Ungültige Maße</strong></div>';
        priceOutput.closest('.result-card')?.classList.remove('is-calculated');
        return {valid:false,width,height,distanceKm,area:0,price:'—',currency:$('#currency')?.value || 'EUR'};
      }
      const billableArea = Math.max(area, MIN_BILLABLE_AREA);
      const design = $('#designService')?.value || 'ready';
      const urgency = $('#urgency')?.value || 'normal';
      const currency = $('#currency')?.value || 'EUR';

      const printEUR = billableArea * BASE_RATE_EUR;
      const designEUR = multipliers.designService[design] || 0;
      const chargeableKm = Math.max(0, distanceKm - FREE_DISTANCE_KM);
      const travelEUR = chargeableKm * EXTRA_KM_RATE_EUR;
      const subtotalEUR = (printEUR + designEUR + travelEUR) * (multipliers.urgency[urgency] || 1);
      const converted = convertFromEUR(subtotalEUR, currency);

      const rows = [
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

      return {width,height,distanceKm,freeDistanceKm:FREE_DISTANCE_KM,extraKmRateEUR:EXTRA_KM_RATE_EUR,chargeableKm,travelEUR,area,billableArea,baseRate:BASE_RATE_EUR,price:formatMoney(converted,currency),currency,design,designLabel:designLabels[design] || design,designEUR,urgency,urgencyLabel:urgencyLabels[urgency] || urgency};
    }

    fields.forEach(el => el?.addEventListener('input', calc));
    fields.forEach(el => el?.addEventListener('change', calc));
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

  function initSimulator(){
    const wall = $('#simWall');
    const obj = $('#simObject');
    if(!wall || !obj) return;
    const text = $('#simText'), artwork = $('#simArtwork'), wallUpload = $('#simWallUpload'), size = $('#simSize'), x = $('#simX'), y = $('#simY');
    function updatePosition(){
      obj.style.left = `${x.value}%`;
      obj.style.top = `${y.value}%`;
      if(obj.classList.contains('image-mode')){
        obj.style.width = `${size.value}%`;
        obj.style.fontSize = '';
      } else {
        obj.style.width = 'auto';
        obj.style.fontSize = `${Math.max(18, Number(size.value) * 1.2)}px`;
      }
    }
    text?.addEventListener('input', () => {
      obj.classList.remove('image-mode');
      obj.classList.add('text-mode');
      obj.textContent = text.value.trim() || 'Main WallPrint';
      updatePosition();
    });
    artwork?.addEventListener('change', async () => {
      const file = artwork.files && artwork.files[0];
      if(!file) return;
      toast('Motiv wird vorbereitet und freigestellt …');
      const prepared = await prepareArtworkFile(file);
      if(prepared?.dataUrl){
        obj.classList.add('image-mode');
        obj.classList.remove('text-mode');
        obj.innerHTML = `<img alt="Preview artwork" src="${prepared.dataUrl}">`;
        updatePosition();
        toast('Vorschau aktualisiert, Hintergrund wurde soweit möglich entfernt.');
      }
    });
    wallUpload?.addEventListener('change', async () => {
      const file = wallUpload.files && wallUpload.files[0];
      if(!file) return;
      const read = await readFile(file);
      if(read?.dataUrl){
        wall.style.background = `linear-gradient(0deg,rgba(0,0,0,.15),rgba(0,0,0,.15)), url('${read.dataUrl}') center/cover`;
      }
    });
    [size,x,y].forEach(input => input?.addEventListener('input', updatePosition));
    $('#simReset')?.addEventListener('click', () => {
      if(text) text.value='Main WallPrint'; if(size) size.value=38; if(x) x.value=50; if(y) y.value=42;
      obj.className='sim-object text-mode'; obj.textContent='Main WallPrint';
      updatePosition();
    });
    $('#simRemoveImages')?.addEventListener('click', () => {
      if(artwork) artwork.value=''; if(wallUpload) wallUpload.value='';
      wall.removeAttribute('style'); obj.className='sim-object text-mode'; obj.textContent = text?.value || 'Main WallPrint'; updatePosition();
    });
    updatePosition();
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
    initYear(); initHeaderScroll(); initNav(); initHeroPrint(); initCalculator(); initSimulator(); initConfigurator(); initPosts(); initTeamPage(); initTracking(); initContact();
  });

  window.MWP = {getPosts, getInquiries, saveInquiries, escapeHTML, readFile, downloadJSON, toast, STORAGE_POSTS, STORAGE_INQUIRIES, defaultPosts, trackingId, statusLabel, statusProgress, normalizeInquiry, ORDER_STATUSES};
})();


/* ===== MWP subtle interaction layer ===== */
(function(){
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  const $ = (sel, root=document) => root.querySelector(sel);
  const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));

  function injectStyles(){
    if($('#mwp-interaction-style')) return;
    const style = document.createElement('style');
    style.id = 'mwp-interaction-style';
    style.textContent = `
      .mwp-cursor-glow{
        position:fixed;
        left:0;
        top:0;
        width:320px;
        height:320px;
        border-radius:50%;
        pointer-events:none;
        z-index:1;
        opacity:0;
        transform:translate3d(-50%,-50%,0);
        background:radial-gradient(circle, rgba(56, 148, 196,.12), rgba(56, 148, 196,.045) 32%, transparent 68%);
        filter:blur(8px);
        transition:opacity .35s ease;
        mix-blend-mode:screen;
      }
      .mwp-ripple{
        position:absolute;
        border-radius:50%;
        pointer-events:none;
        width:12px;
        height:12px;
        opacity:.28;
        background:currentColor;
        transform:translate(-50%,-50%) scale(1);
        animation:mwpRipple .55s ease-out forwards;
      }
      @keyframes mwpRipple{
        to{opacity:0;transform:translate(-50%,-50%) scale(18)}
      }
      .mwp-tilt-ready{
        transform-style:preserve-3d;
        will-change:transform;
      }
      .mwp-soft-visible{
        opacity:1 !important;
        transform:none !important;
      }
      @media (pointer:coarse){
        .mwp-cursor-glow{display:none !important}
      }
    `;
    document.head.appendChild(style);
  }

  function initSmoothAnchors(){
    document.addEventListener('click', event => {
      const link = event.target.closest('a[href^="#"]');
      if(!link) return;
      const href = link.getAttribute('href');
      if(!href || href === '#') return;
      const target = href === '#top' ? document.body : document.querySelector(href);
      if(!target) return;
      event.preventDefault();
      const header = $('.header');
      const offset = header ? header.offsetHeight + 12 : 0;
      const top = target === document.body ? 0 : Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset);
      window.scrollTo({top, behavior: prefersReducedMotion ? 'auto' : 'smooth'});
      $('.header')?.classList.remove('open');
      $('.menu-toggle')?.setAttribute('aria-expanded', 'false');
    }, true);
  }

  function initMobileNavPolish(){
    const header = $('.header');
    const toggle = $('.menu-toggle');
    const nav = $('.nav');
    if(!header || !toggle || !nav) return;

    document.addEventListener('click', event => {
      if(!header.classList.contains('open')) return;
      if(header.contains(event.target)) return;
      header.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    });

    document.addEventListener('keydown', event => {
      if(event.key !== 'Escape') return;
      header.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    });

    let lastY = window.scrollY;
    window.addEventListener('scroll', () => {
      if(!header.classList.contains('open')) return;
      if(Math.abs(window.scrollY - lastY) > 80){
        header.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      }
      lastY = window.scrollY;
    }, {passive:true});
  }

  function initCursorGlow(){
    if(!finePointer || prefersReducedMotion) return;
    const glow = document.createElement('div');
    glow.className = 'mwp-cursor-glow';
    document.body.appendChild(glow);

    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let tx = x;
    let ty = y;
    let visible = false;

    const show = () => {
      if(visible) return;
      visible = true;
      glow.style.opacity = '1';
    };

    const hide = () => {
      visible = false;
      glow.style.opacity = '0';
    };

    window.addEventListener('pointermove', event => {
      tx = event.clientX;
      ty = event.clientY;
      show();
    }, {passive:true});
    document.addEventListener('mouseleave', hide);

    function render(){
      x += (tx - x) * 0.08;
      y += (ty - y) * 0.08;
      glow.style.transform = `translate3d(${x - 160}px,${y - 160}px,0)`;
      requestAnimationFrame(render);
    }
    render();
  }

  function initMagneticButtons(){
    if(!finePointer || prefersReducedMotion) return;
    const items = $$('.btn, .mini-btn, .team-hint, .read-more');
    items.forEach(item => {
      item.addEventListener('pointermove', event => {
        const rect = item.getBoundingClientRect();
        const x = (event.clientX - rect.left - rect.width / 2) * 0.16;
        const y = (event.clientY - rect.top - rect.height / 2) * 0.16;
        item.style.transform = `translate3d(${x}px,${y}px,0)`;
      });
      item.addEventListener('pointerleave', () => {
        item.style.transform = '';
      });
    });
  }

  function initRipple(){
    document.addEventListener('click', event => {
      const item = event.target.closest('.btn, .mini-btn, .nav a, .team-hint');
      if(!item) return;
      const computed = getComputedStyle(item);
      if(computed.position === 'static') item.style.position = 'relative';
      item.style.overflow = 'hidden';
      const rect = item.getBoundingClientRect();
      const ripple = document.createElement('span');
      ripple.className = 'mwp-ripple';
      ripple.style.left = `${event.clientX - rect.left}px`;
      ripple.style.top = `${event.clientY - rect.top}px`;
      item.appendChild(ripple);
      setTimeout(() => ripple.remove(), 650);
    }, true);
  }

  function initCardTilt(){
    if(!finePointer || prefersReducedMotion) return;
    const cards = $$('.mosaic-card, .photo-tile, .project-feature-card, .related-card, .team-screen');
    cards.forEach(card => {
      card.classList.add('mwp-tilt-ready');
      card.addEventListener('pointermove', event => {
        const rect = card.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width - 0.5;
        const py = (event.clientY - rect.top) / rect.height - 0.5;
        const rotateX = Math.max(-5, Math.min(5, -py * 6));
        const rotateY = Math.max(-5, Math.min(5, px * 6));
        card.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translate3d(0,-2px,0)`;
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });
  }

  function initHeroDepth(){
    if(!finePointer || prefersReducedMotion) return;
    const hero = $('.video-hero, .hero');
    const content = $('.hero-content');
    const shade = $('.hero-video-shade');
    if(!hero || !content) return;

    hero.addEventListener('pointermove', event => {
      const rect = hero.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      content.style.transform = `translate3d(${x * 10}px,${y * 8}px,0)`;
      if(shade) shade.style.transform = `translate3d(${x * -8}px,${y * -6}px,0)`;
    }, {passive:true});

    hero.addEventListener('pointerleave', () => {
      content.style.transform = '';
      if(shade) shade.style.transform = '';
    });
  }

  function initDetailsPolish(){
    const groups = [
      '.benefit-accordion',
      '.faq-grid'
    ];
    groups.forEach(selector => {
      const group = $(selector);
      if(!group) return;
      group.addEventListener('toggle', event => {
        const detail = event.target;
        if(!(detail instanceof HTMLDetailsElement) || !detail.open) return;
        if(selector === '.faq-grid'){
          $$('details', group).forEach(item => {
            if(item !== detail) item.open = false;
          });
        }
      }, true);
    });
  }

  function initLazyAssets(){
    $$('img').forEach(img => {
      if(!img.hasAttribute('loading')) img.loading = 'lazy';
      if(!img.hasAttribute('decoding')) img.decoding = 'async';
    });
    $$('video').forEach(video => {
      video.addEventListener('loadeddata', () => video.classList.add('mwp-soft-visible'), {once:true});
    });
  }

  function initTeamTouch(){
    const cards = $$('[data-team-card]');
    if(!cards.length) return;
    cards.forEach(card => {
      let startX = 0;
      card.addEventListener('touchstart', event => {
        startX = event.touches?.[0]?.clientX || 0;
      }, {passive:true});
      card.addEventListener('touchend', event => {
        const endX = event.changedTouches?.[0]?.clientX || startX;
        if(Math.abs(endX - startX) > 70 && card.classList.contains('active')){
          card.classList.remove('active');
        }
      }, {passive:true});
    });
  }

  function initSectionFocus(){
    if(prefersReducedMotion) return;
    const sections = $$('main section[id]');
    if(!sections.length || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if(entry.isIntersecting) entry.target.dataset.activeSection = 'true';
        else delete entry.target.dataset.activeSection;
      });
    }, {threshold:.35});
    sections.forEach(section => observer.observe(section));
  }

  function init(){
    injectStyles();
    initSmoothAnchors();
    initMobileNavPolish();
    // Performance: motion.js owns the cursor, reveal and depth effects.
    // Avoid running duplicate pointer and requestAnimationFrame loops here.
    initRipple();
    initDetailsPolish();
    initLazyAssets();
    initTeamTouch();
  }

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', init, {once:true});
  } else {
    init();
  }
})();
/* ===== End MWP subtle interaction layer ===== */



/* ===== MWP exact mobile accordions ===== */
(function(){
  'use strict';

  const mq = window.matchMedia('(max-width: 760px)');
  const $ = (sel, root=document) => root.querySelector(sel);
  const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));

  function closeSiblings(item, selector){
    const parent = item.parentElement;
    if(!parent) return;
    $$(selector, parent).forEach(other => {
      if(other !== item) other.classList.remove('is-mobile-open');
    });
  }

  function toggleItem(item, selector){
    if(!mq.matches) return;
    const willOpen = !item.classList.contains('is-mobile-open');
    closeSiblings(item, selector);
    item.classList.toggle('is-mobile-open', willOpen);
  }

  function refreshInitial(){
    $$('.services-clean .mosaic-card').forEach((card, index) => {
      card.classList.toggle('is-mobile-open', mq.matches && index === 0);
      if(mq.matches){
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');
      } else {
        card.removeAttribute('role');
        card.removeAttribute('tabindex');
        card.classList.remove('is-mobile-open');
      }
    });

    $$('.premium-form .form-section').forEach((section, index) => {
      section.classList.toggle('is-mobile-open', mq.matches && index === 0);
      const head = $('.form-section-head', section);
      if(!head) return;
      if(mq.matches){
        head.setAttribute('role', 'button');
        head.setAttribute('tabindex', '0');
      } else {
        head.removeAttribute('role');
        head.removeAttribute('tabindex');
        section.classList.remove('is-mobile-open');
      }
    });
  }

  function initBenefits(){
    const group = $('.benefit-accordion');
    if(!group) return;
    group.addEventListener('toggle', event => {
      if(!mq.matches) return;
      const detail = event.target;
      if(!(detail instanceof HTMLDetailsElement) || !detail.open) return;
      $$('details', group).forEach(other => {
        if(other !== detail) other.open = false;
      });
    }, true);
  }

  function initServices(){
    $$('.services-clean .mosaic-card').forEach(card => {
      card.addEventListener('click', event => {
        if(!mq.matches) return;
        const readMore = event.target.closest('.read-more');
        if(readMore && card.classList.contains('is-mobile-open')) return;
        event.preventDefault();
        toggleItem(card, '.mosaic-card');
      });

      card.addEventListener('keydown', event => {
        if(!mq.matches || !['Enter',' '].includes(event.key)) return;
        event.preventDefault();
        toggleItem(card, '.mosaic-card');
      });
    });
  }

  function initFaq(){
    const faq = $('.wallprint-faq .faq-grid, .faq-grid');
    if(!faq) return;
    faq.addEventListener('toggle', event => {
      if(!mq.matches) return;
      const detail = event.target;
      if(!(detail instanceof HTMLDetailsElement) || !detail.open) return;
      $$('details', faq).forEach(other => {
        if(other !== detail) other.open = false;
      });
    }, true);
  }

  function openAllContactSections(){
    $$('.premium-form .form-section').forEach(section => section.classList.add('is-mobile-open'));
  }

  function initContact(){
    $$('.premium-form .form-section').forEach(section => {
      const head = $('.form-section-head', section);
      if(!head) return;

      head.addEventListener('click', () => toggleItem(section, '.form-section'));
      head.addEventListener('keydown', event => {
        if(!mq.matches || !['Enter',' '].includes(event.key)) return;
        event.preventDefault();
        toggleItem(section, '.form-section');
      });
    });

    const form = $('#contactForm');
    if(!form) return;

    form.querySelectorAll('[type="submit"]').forEach(button => {
      button.addEventListener('pointerdown', openAllContactSections, {capture:true});
      button.addEventListener('click', openAllContactSections, {capture:true});
    });

    form.addEventListener('invalid', event => {
      if(!mq.matches) return;
      const section = event.target.closest('.form-section');
      section?.classList.add('is-mobile-open');
    }, true);
  }

  function init(){
    refreshInitial();
    initBenefits();
    initServices();
    initFaq();
    initContact();
    mq.addEventListener?.('change', refreshInitial);
  }

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', init, {once:true});
  } else {
    init();
  }
})();
/* ===== End MWP exact mobile accordions ===== */






/* ===== MWP public admin config runtime ===== */
(function(){
  'use strict';

  const STORAGE_KEY = 'mwp_site_config_v1';

  const SECTION_SELECTORS = {
    hero:'.video-hero',
    about:'#about',
    why:'#why',
    services:'#services',
    gallery:'#gallery',
    moodboard:'.moodboard-section',
    calculator:'#calculator',
    simulator:'#simulator',
    process:'#process',
    configurator:'#configurator',
    team:'#team',
    faq:'#faq',
    tracking:'#tracking',
    contact:'#contact',
    designTest:'#designTest'
  };

  const TEXT_SELECTORS = {
    'meta.title':'title',
    'meta.description':'meta[name="description"]',
    'hero.eyebrow':'.hero-content .eyebrow',
    'hero.title':'.hero-content h1',
    'hero.lead':'.hero-content .lead',
    'hero.surfaces':'.hero-kicker-line',
    'hero.primaryText':'.hero-actions .btn.primary',
    'hero.secondaryText':'.hero-actions .btn.ghost',
    'about.eyebrow':'#about .about-benefits-heading .eyebrow',
    'about.title':'#about .about-benefits-heading h2',
    'about.intro':'#about .service-benefits-intro',
    'services.eyebrow':'#services .section-head .eyebrow',
    'services.title':'#services .section-head h2',
    'gallery.eyebrow':'#gallery .section-head .eyebrow',
    'gallery.title':'#gallery .section-head h2',
    'gallery.intro':'#gallery .section-head .muted',
    'mood.eyebrow':'.moodboard-section .mood-copy .eyebrow',
    'mood.title':'.moodboard-section .mood-copy h2',
    'mood.intro':'.moodboard-section .mood-copy .muted',
    'calculator.eyebrow':'#calculator .section-head .eyebrow',
    'calculator.title':'#calculator .section-head h2',
    'calculator.intro':'#calculator .section-head .muted',
    'simulator.eyebrow':'#simulator .section-head .eyebrow',
    'simulator.title':'#simulator .section-head h2',
    'simulator.intro':'#simulator .section-head .muted',
    'process.eyebrow':'#process .section-head .eyebrow',
    'process.title':'#process .section-head h2',
    'configurator.eyebrow':'#configurator .section-head .eyebrow',
    'configurator.title':'#configurator .section-head h2',
    'configurator.intro':'#configurator .section-head .muted',
    'team.eyebrow':'#team .team-header .eyebrow',
    'team.title':'#team .team-header h2',
    'team.intro':'#team .team-header .muted',
    'faq.eyebrow':'#faq .section-head .eyebrow',
    'faq.title':'#faq .section-head h2',
    'faq.masterLabel':'#faq .faq-master-accordion > summary span',
    'faq.masterText':'#faq .faq-master-accordion > summary strong',
    'tracking.eyebrow':'#tracking .section-head .eyebrow',
    'tracking.title':'#tracking .section-head h2',
    'tracking.intro':'#tracking .section-head .muted',
    'contact.eyebrow':'#contact .contact-form .eyebrow',
    'contact.title':'#contact .contact-form h2',
    'designTest.eyebrow':'#designTest .section-head .eyebrow',
    'designTest.title':'#designTest .section-head h2',
    'designTest.intro':'#designTest .section-head .muted',
    'footer.copyright':'.footer > div:first-child'
  };

  function safeParse(raw){
    try { return JSON.parse(raw); } catch(err){ return null; }
  }

  async function fetchPublicConfig(){
    try {
      const response = await fetch('./assets/data/site-config.json?ts=' + Date.now(), {cache:'no-store'});
      if(!response.ok) return null;
      const data = await response.json();
      return data && typeof data === 'object' ? data : null;
    } catch(err){
      return null;
    }
  }

  async function loadConfig(){
    const local = safeParse(localStorage.getItem(STORAGE_KEY) || '');
    if(local && local.__applyPreview === true) return local;
    return await fetchPublicConfig();
  }

  function textContent(selector, value){
    if(value === undefined || value === null) return;
    if(selector === 'title'){
      document.title = 'Main WallPrint';
      return;
    }
    if(selector === 'meta[name="description"]'){
      let meta = document.querySelector(selector);
      if(!meta){
        meta = document.createElement('meta');
        meta.name = 'description';
        document.head.appendChild(meta);
      }
      meta.content = String(value);
      return;
    }
    document.querySelectorAll(selector).forEach(node => {
      node.textContent = String(value);
    });
  }

  function htmlContent(node, html){
    node.innerHTML = String(html || '');
  }

  function applyTexts(texts){
    if(!texts || typeof texts !== 'object') return;
    Object.entries(texts).forEach(([key, value]) => {
      const selector = TEXT_SELECTORS[key] || key;
      textContent(selector, value);
    });
  }

  function applyLinks(links){
    if(!links || typeof links !== 'object') return;
    const map = {
      'hero.primaryHref':'.hero-actions .btn.primary',
      'hero.secondaryHref':'.hero-actions .btn.ghost',
      'project.primaryHref':'.project-actions .btn.primary',
      'project.secondaryHref':'.project-actions .btn.ghost',
      'footer.topHref':'.footer a[href="#top"]'
    };
    Object.entries(links).forEach(([key, value]) => {
      const selector = map[key] || key;
      document.querySelectorAll(selector).forEach(a => {
        if(value) a.setAttribute('href', String(value));
      });
    });
  }

  function applyMedia(media){
    if(!media || typeof media !== 'object') return;
    if(media.logo){
      document.querySelectorAll('.brand-logo-img').forEach(img => img.src = media.logo);
    }
    if(media.heroVideo){
      document.querySelectorAll('.hero-bg-video source[data-config-video]').forEach(src => {
        if(src.getAttribute('src') !== media.heroVideo){
          src.setAttribute('src', media.heroVideo);
          src.closest('video')?.load();
        }
      });
    }
    if(media.heroPoster){
      document.querySelectorAll('.hero-bg-video').forEach(video => video.poster = media.heroPoster);
    }
    if(Array.isArray(media.gallery)){
      document.querySelectorAll('#gallery .photo-tile[data-config-gallery-index]').forEach(tile => {
        const index = Number(tile.dataset.configGalleryIndex);
        const item = media.gallery[index];
        if(!item) return;
        const img = tile.querySelector('img');
        const cap = tile.querySelector('figcaption');
        if(item.src && img) img.src = item.src;
        if(item.alt && img) img.alt = item.alt;
        if(item.caption && cap) cap.textContent = item.caption;
      });
    }
    if(Array.isArray(media.moodboard)){
      document.querySelectorAll('.mood-strip img').forEach((img, index) => {
        const item = media.moodboard[index];
        if(!item) return;
        if(item.src) img.src = item.src;
        if(item.alt) img.alt = item.alt;
      });
    }
  }

  function applyBenefits(items){
    if(!Array.isArray(items)) return;
    document.querySelectorAll('.benefit-accordion-item').forEach((detail, index) => {
      const item = items[index];
      if(!item) return;
      const title = detail.querySelector('summary h3');
      const text = detail.querySelector('p');
      if(item.title && title) title.textContent = item.title;
      if(item.text && text) text.textContent = item.text;
    });
  }

  function applyServices(services){
    if(!Array.isArray(services)) return;
    services.forEach((service, index) => {
      const card = document.querySelector(`#services .mosaic-card:nth-of-type(${index + 1})`);
      if(!card || !service) return;
      const title = card.querySelector('h3 a, h3');
      const desc = card.querySelector('p');
      const more = card.querySelector('.read-more');
      const art = card.querySelector('.mosaic-art');
      if(service.title && title) title.textContent = service.title;
      if(service.description && desc) desc.textContent = service.description;
      if(service.href){
        [title, more, art].forEach(el => {
          if(el && el.tagName === 'A') el.href = service.href;
        });
      }
      if(service.image && art){
        art.style.background = `linear-gradient(180deg, rgba(0,0,0,.05), rgba(0,0,0,.62)), url("${String(service.image).replace(/"/g,'%22')}") center/cover`;
      }
    });
  }

  function applyProcess(items){
    if(!Array.isArray(items)) return;
    document.querySelectorAll('#process .steps article').forEach((card, index) => {
      const item = items[index];
      if(!item) return;
      const title = card.querySelector('h3');
      const text = card.querySelector('p');
      if(item.title && title) title.textContent = item.title;
      if(item.text && text) text.textContent = item.text;
    });
  }

  function applyTeam(team){
    if(!Array.isArray(team)) return;
    document.querySelectorAll('#team [data-team-card]').forEach((card, index) => {
      const item = team[index];
      if(!item) return;
      const name = card.querySelector('.team-name');
      const role = card.querySelector('.team-role');
      const hint = card.querySelector('.team-hint');
      const bioTitle = card.querySelector('.team-bio h3');
      const bioStrong = card.querySelector('.team-bio strong');
      const bioText = card.querySelector('.team-bio p:not(.eyebrow)');
      if(item.name){ if(name) name.textContent = item.name; if(bioTitle) bioTitle.textContent = item.name; }
      if(item.role){ if(role) role.textContent = item.role; if(bioStrong) bioStrong.textContent = item.role; }
      if(item.hint && hint) hint.textContent = item.hint;
      if(item.bio && bioText) bioText.textContent = item.bio;
      if(item.image) card.style.setProperty('--team-image', `url("${String(item.image).replace(/"/g,'%22')}")`);
    });
  }

  function applyFaq(faq){
    if(!Array.isArray(faq) || !faq.length) return;
    const grid = document.querySelector('#faq .faq-grid');
    if(!grid) return;
    grid.innerHTML = faq.map(item => {
      const q = escapeHTML(item.question || '');
      const a = item.answerHtml || `<p>${escapeHTML(item.answer || '')}</p>`;
      return `<details><summary>${q}</summary>${a}</details>`;
    }).join('');
  }

  function applyContact(contact){
    if(!contact || typeof contact !== 'object') return;
    if(contact.email){
      document.querySelectorAll('[href^="mailto:"]').forEach(a => a.href = 'mailto:' + contact.email);
    }
    if(contact.phone){
      document.querySelectorAll('[href^="tel:"]').forEach(a => a.href = 'tel:' + contact.phone);
    }
  }

  function applySocial(social){
    if(!social || typeof social !== 'object') return;
    const labels = {facebook:'Facebook', instagram:'Instagram', x:'X / Twitter'};
    Object.entries(labels).forEach(([key, label]) => {
      const url = social[key];
      if(!url) return;
      document.querySelectorAll(`a[aria-label="${label}"]`).forEach(a => a.href = url);
    });
  }

  function applyVisibility(hidden){
    if(!Array.isArray(hidden)) return;
    Object.entries(SECTION_SELECTORS).forEach(([key, selector]) => {
      const node = document.querySelector(selector);
      if(!node) return;
      const isHidden = hidden.includes(key);
      node.hidden = isHidden;
      node.style.display = isHidden ? 'none' : '';
    });
  }

  function applyOrder(order){
    if(!Array.isArray(order)) return;
    const main = document.querySelector('main');
    if(!main) return;
    const nodes = {};
    Object.entries(SECTION_SELECTORS).forEach(([key, selector]) => {
      const node = document.querySelector(selector);
      if(node) nodes[key] = node;
    });
    order.forEach(key => {
      if(nodes[key]) main.appendChild(nodes[key]);
    });
  }

  function applyDesign(design){
    if(!design || typeof design !== 'object') return;
    const root = document.documentElement;
    if(design.accent){const legacy=['#43ff5f','#43ff61','#75ff89','#75ff88','#8cff9d','#78d69c','#74df9b','#1ac23a','#36ff63','#20bf3c','#71ff85'].includes(String(design.accent).toLowerCase());root.style.setProperty('--green',legacy?'#3894C4':design.accent);}
    if(design.peach) root.style.setProperty('--peach', design.peach);
    if(design.bg) root.style.setProperty('--bg', design.bg);
    if(design.fontWeight) document.body.style.setProperty('--mwp-admin-font-weight', design.fontWeight);
    document.body.classList.toggle('mwp-compact-layout', design.spacing === 'compact');
  }

  function applyPricing(pricing){
    if(!pricing || typeof pricing !== 'object') return;
    const width = document.querySelector('#width');
    const height = document.querySelector('#height');
    const distance = document.querySelector('#distanceKm');
    const designService = document.querySelector('#designService');
    const urgency = document.querySelector('#urgency');
    const currency = document.querySelector('#currency');
    const priceOutput = document.querySelector('#priceOutput');
    const areaOutput = document.querySelector('#areaOutput');
    const breakdown = document.querySelector('#breakdown');
    if(!width || !height || !priceOutput) return;

    const rates = {EUR:1};
    const symbols = {EUR:'€'};
    function fmt(value, curr){
      return `${symbols[curr] || curr} ${Math.round(value).toLocaleString('de-DE')}`;
    }
    function calc(){
      const w = Math.max(parseFloat(width.value) || 0, 0);
      const h = Math.max(parseFloat(height.value) || 0, 0);
      const distanceKm = Math.max(parseFloat(distance?.value) || 0, 0);
      const maxHeightM = Math.max(Number(pricing.maxHeightM || 4), 0.2);
      if(h > maxHeightM){
        priceOutput.textContent = '—';
        if(areaOutput) areaOutput.textContent = `Die maximale Druckhöhe beträgt ${maxHeightM.toFixed(1).replace('.', ',')} m.`;
        if(breakdown) breakdown.innerHTML = `<div class="breakdown-row"><span>Hinweis</span><strong>Maximale Höhe: ${maxHeightM.toFixed(1).replace('.', ',')} m</strong></div>`;
        return;
      }
      const area = w * h;
      const minArea = Math.max(Number(pricing.minArea || 2), 2);
      const billable = Math.max(area, minArea);
      const base = Number(pricing.baseRateEUR || 220);
      const newDesign = Number(pricing.newDesignEUR || 150);
      const fast = Number(pricing.fastMultiplier || 1.18);
      const freeKm = Number(pricing.freeDistanceKm || 50);
      const extraKmRate = Number(pricing.extraKmRateEUR || 0.50);
      const designValue = designService?.value === 'new' ? newDesign : 0;
      const chargeableKm = Math.max(0, distanceKm - freeKm);
      const travelEUR = chargeableKm * extraKmRate;
      const urgencyMultiplier = urgency?.value === 'fast' ? fast : 1;
      const curr = 'EUR';
      const totalEUR = (billable * base + designValue + travelEUR) * urgencyMultiplier;
      const total = totalEUR * (rates[curr] || 1);
      priceOutput.textContent = fmt(total, curr);
      if(areaOutput) areaOutput.textContent = `Fläche ${area.toFixed(2)} m² · berechnet ${billable.toFixed(2)} m² · die ersten ${freeKm} km rund um Frankfurt kostenlos`;
      if(breakdown){
        breakdown.innerHTML = [
          ['Preis pro m²', fmt(base * (rates[curr] || 1), curr)],
          ['Mindestfläche', `${minArea.toFixed(2)} m²`],
          ['Design', fmt(designValue * (rates[curr] || 1), curr)],
          ['Entfernung', `${distanceKm.toFixed(0)} km`],
          ['Anfahrtskosten', chargeableKm > 0 ? fmt(travelEUR * (rates[curr] || 1), curr) : 'kostenlos'],
          ['Dringlichkeit', urgency?.value === 'fast' ? 'Schneller Termin' : 'Normal']
        ].map(row => `<div class="breakdown-row"><span>${row[0]}</span><strong>${row[1]}</strong></div>`).join('');
      }
    }
    [width,height,distance,designService,urgency].forEach(el => {
      el?.addEventListener('input', calc);
      el?.addEventListener('change', calc);
    });
    calc();
  }

  function escapeHTML(str){
    return String(str ?? '').replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
  }

  async function applyConfig(){
    const cfg = await loadConfig();
    if(!cfg || cfg.enabled === false) return;
    applyDesign(cfg.design);
    applyVisibility(cfg.hiddenSections);
    applyOrder(cfg.sectionOrder);
    applyTexts(cfg.texts);
    applyLinks(cfg.links);
    applyMedia(cfg.media);
    applyBenefits(cfg.benefits);
    applyServices(cfg.services);
    applyProcess(cfg.process);
    applyTeam(cfg.team);
    applyFaq(cfg.faq);
    applyContact(cfg.contact);
    applySocial(cfg.social);
    applyPricing(cfg.pricing);
  }

  function scheduleApply(){
    applyConfig();
    setTimeout(applyConfig, 120);
    setTimeout(applyConfig, 600);
    setTimeout(applyConfig, 1400);
  }

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', scheduleApply, {once:true});
  } else {
    scheduleApply();
  }
})();
/* ===== End MWP public admin config runtime ===== */


/* ===== Killer Arabic interactions ===== */
(function(){
  'use strict';
  const fine = matchMedia('(pointer:fine)').matches;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s,r=document)=>r.querySelector(s);
  const $$ = (s,r=document)=>Array.from(r.querySelectorAll(s));
  function activeHeader(){
    const header = $('.header');
    if(!header) return;
    const onScroll = () => header.classList.toggle('mwp-scrolled', scrollY > 24);
    onScroll();
    addEventListener('scroll', onScroll, {passive:true});
  }
  function revealSections(){
    if(reduce || !('IntersectionObserver' in window)) return;
    const items = $$('main section, .trust-card, .mosaic-card, .benefit-accordion-item, .photo-tile, .project-detail-panel');
    items.forEach(el => el.classList.add('mwp-reveal-ready'));
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if(entry.isIntersecting){
          entry.target.classList.add('mwp-revealed');
          io.unobserve(entry.target);
        }
      });
    }, {threshold:.12, rootMargin:'0px 0px -8% 0px'});
    items.forEach(el => io.observe(el));
  }
  function premiumTilt(){
    if(!fine || reduce) return;
    $$('.mosaic-card,.trust-card,.photo-tile,.benefit-accordion-item,.team-screen,.panel,.result-card').forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5;
        const y = (e.clientY - r.top) / r.height - .5;
        card.style.transform = `perspective(900px) rotateX(${-y*3}deg) rotateY(${x*3}deg) translateY(-3px)`;
      });
      card.addEventListener('pointerleave', () => card.style.transform = '');
    });
  }
  function init(){ /* Performance: duplicate reveal/tilt layer disabled; motion.js handles it once. */ }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();
/* ===== End Killer Arabic interactions ===== */


/* ===== Final responsive performance helpers ===== */
(function(){
  'use strict';

  function lazyMedia(){
    document.querySelectorAll('img').forEach(img => {
      if(!img.hasAttribute('loading')) img.setAttribute('loading','lazy');
      if(!img.hasAttribute('decoding')) img.setAttribute('decoding','async');
    });
  }

  function closeMobileMenuOnResize(){
    const header = document.querySelector('.header');
    const toggle = document.querySelector('.menu-toggle');
    if(!header || !toggle) return;
    addEventListener('resize', () => {
      if(innerWidth > 1050){
        header.classList.remove('open');
        toggle.setAttribute('aria-expanded','false');
      }
    }, {passive:true});
  }

  function init(){
    lazyMedia();
    closeMobileMenuOnResize();
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();
/* ===== End final responsive performance helpers ===== */

