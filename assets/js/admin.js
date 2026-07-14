
(function(){
  'use strict';

  const STORAGE_KEY = 'mwp_site_config_v1';
  const SESSION_KEY = 'mwp_admin_session_v2';
  const PASSWORD = 'mwp2026';
  const SECTIONS = [{"key": "hero", "title": "Hero"}, {"key": "about", "title": "Über uns / Vorteile"}, {"key": "why", "title": "Warum Main WallPrint?"}, {"key": "services", "title": "Leistungen"}, {"key": "gallery", "title": "Galerie"}, {"key": "moodboard", "title": "Moodboard"}, {"key": "calculator", "title": "Preiskalkulator"}, {"key": "process", "title": "Ablauf"}, {"key": "configurator", "title": "Projektformular"}, {"key": "team", "title": "Team"}, {"key": "faq", "title": "FAQ"}, {"key": "tracking", "title": "Auftrag verfolgen"}, {"key": "contact", "title": "Kontakt"}, {"key": "designTest", "title": "Design-Test"}];
  const DEFAULT_CONFIG = {
  "version": 2,
  "enabled": true,
  "__applyPreview": false,
  "sectionOrder": [
    "hero",
    "about",
    "why",
    "services",
    "gallery",
    "moodboard",
    "calculator",
    "process",
    "configurator",
    "team",
    "faq",
    "tracking",
    "contact",
    "designTest"
  ],
  "hiddenSections": [],
  "texts": {
    "meta.title": "Main WallPrint | Individuelle Wanddrucke",
    "meta.description": "Main WallPrint: individuelle Wanddrucke, Preiskalkulator, Wand-Preview, Upload-Konfigurator und Projektanfrage.",
    "hero.eyebrow": "Individuelle Wanddrucke",
    "hero.title": "Main WallPrint",
    "hero.lead": "Wanddrucke für Marken, Räume und kreative Ideen.",
    "hero.surfaces": "Putz · Beton · Gipskarton · Holz · Glas · Fliesen · Metall · Tapeten · Außenfassaden",
    "hero.primaryText": "Leistungen ansehen",
    "hero.secondaryText": "Preis berechnen",
    "about.eyebrow": "Über uns",
    "about.title": "Wanddruck mit Design und Technik.",
    "about.intro": "Wir drucken Bilder und Logos direkt auf die Wand – ob die Datei fertig ist oder ein neues Design benötigt wird.",
    "services.eyebrow": "Leistungen",
    "services.title": "Unsere Leistungen.",
    "gallery.eyebrow": "Galerie",
    "gallery.title": "Inspiration für Wände.",
    "gallery.intro": "Beispiele für Räume, Designs und Oberflächen.",
    "calculator.eyebrow": "Preiskalkulator",
    "calculator.title": "Preis berechnen.",
    "calculator.intro": "Fläche, Designaufwand und Dringlichkeit wählen.",
    "process.eyebrow": "Ablauf",
    "process.title": "Vier einfache Schritte.",
    "configurator.eyebrow": "Wunschbild-Konfigurator",
    "configurator.title": "Projekt schnell anfragen.",
    "configurator.intro": "Einfach und unverbindlich.",
    "team.eyebrow": "Team",
    "team.title": "Unser Team",
    "team.intro": "Planung, Design und Umsetzung.",
    "faq.eyebrow": "FAQ",
    "faq.title": "Individuelle Wanddesigns mit dem Wanddrucker.",
    "faq.masterLabel": "FAQ",
    "faq.masterText": "Fragen und Antworten anzeigen",
    "tracking.eyebrow": "Auftrag verfolgen",
    "tracking.title": "Projektstatus prüfen.",
    "tracking.intro": "Tracking-ID und E-Mail eingeben.",
    "contact.eyebrow": "Kontaktformular",
    "contact.title": "Kontaktdaten",
    "designTest.eyebrow": "Design-Test",
    "designTest.title": "Testen Sie Ihr Motiv direkt auf der Wand.",
    "designTest.intro": "Motiv hochladen, positionieren und testen."
  },
  "links": {
    "hero.primaryHref": "#services",
    "hero.secondaryHref": "#calculator"
  },
  "benefits": [
    {
      "title": "Direkt vor Ort gedruckt",
      "text": "Der Druck erfolgt direkt bei Ihnen vor Ort – ohne aufwendige Vorarbeiten."
    },
    {
      "title": "Präzise und hochwertig",
      "text": "Saubere Ergebnisse mit hoher Auflösung und professioneller Verarbeitung."
    },
    {
      "title": "Individuelle Motive & Logos",
      "text": "Eigene Designs, Markenlogos und Wunschmotive können flexibel umgesetzt werden."
    },
    {
      "title": "Blickfang für Geschäftsräume",
      "text": "Ein innovatives Highlight für Büros, Ausstellungsräume, Praxen und Verkaufsflächen."
    },
    {
      "title": "Moderne Raumgestaltung",
      "text": "Ideal für Unternehmen, die Räume modern, kreativ und markenstark gestalten möchten."
    },
    {
      "title": "Kostenlose Anfahrt im Umkreis von 50 km",
      "text": "Wir fahren kostenlos im gesamten Rhein-Main-Gebiet an – im Radius von 50 km um Frankfurt."
    },
    {
      "title": "Sauber und ohne Chaos",
      "text": "Beim Service entsteht keinerlei Müll; wir arbeiten schnell, sauber und ohne Rückstände."
    },
    {
      "title": "Sehr lange Haltbarkeit",
      "text": "Die Drucke überzeugen durch langlebige Qualität für dauerhaft starke Wandflächen."
    }
  ],
  "services": [
  {
    "title": "Druck auf Akustikpaneele",
    "description": "Wir bedrucken geeignete Akustikpaneele mit Logos, Mustern oder Illustrationen. Die Paneelaufteilung wird im Entwurf berücksichtigt, damit das Motiv sauber über die Fläche läuft.",
    "href": "project.html?project=akustikpaneele",
    "image": "assets/img/mainwall-pics/mwp-acoustic-lath.webp"
  },
  {
    "title": "Wanddrucke",
    "description": "Logos, Fotos, Typografie und Illustrationen werden direkt auf die vorbereitete Wand gedruckt. Ohne Folie und ohne Tapetenbahnen.",
    "href": "project.html?project=wanddrucke",
    "image": "assets/img/mainwall-pics/mwp-wall-tropical.webp"
  },
  {
    "title": "Druck auf Stoffbanner",
    "description": "Textile Banner für Messe, Bühne, Verkaufsfläche oder Fotohintergrund. Format und Druckdaten werden auf Einsatzort und Betrachtungsabstand abgestimmt.",
    "href": "project.html?project=stoffbanner",
    "image": "assets/img/mainwall-pics/mwp-banner-rollup.webp"
  },
  {
    "title": "Druck auf Leinwand",
    "description": "Fotos, Kunstmotive und Unternehmensgrafiken auf Leinwand. Bildausschnitt, Format und Auflösung stimmen wir auf den vorgesehenen Raum ab.",
    "href": "project.html?project=leinwand",
    "image": "assets/img/mainwall-pics/mwp-leinwand-sunflowers.webp"
  },
  {
    "title": "Designerstellung",
    "description": "Sie schicken Logo, Foto, Skizze oder eine grobe Idee. Wir prüfen Auflösung, Maßstab, Farben und Lesbarkeit und erstellen daraus eine druckfähige Datei.",
    "href": "project.html?project=designerstellung",
    "image": "assets/img/mainwall-pics/mwp-designer-tablet-restored.webp"
  }
],
  "process": [
    {
      "title": "Bilder senden",
      "text": "Design oder Wandfoto senden."
    },
    {
      "title": "Vorschau erhalten",
      "text": "Wir erstellen eine Vorschau."
    },
    {
      "title": "Drucktermin",
      "text": "Freigeben und Termin planen."
    },
    {
      "title": "Fertige Wand",
      "text": "Fertige Wand übernehmen."
    }
  ],
  "team": [
    {
      "name": "Sophia",
      "role": "Projektkoordination & Design",
      "hint": "Klicken für Details",
      "bio": "Sophia koordiniert Projekte und achtet auf klare Umsetzung.",
      "image": "assets/img/team-sophia.jpg"
    },
    {
      "name": "Sroddha",
      "role": "Kreatives Konzept & Motivgestaltung",
      "hint": "Klicken für Details",
      "bio": "Sroddha entwickelt Motive, Farben und visuelle Konzepte.",
      "image": "assets/img/team-sroddha.jpg"
    }
  ],
  "faq": [
      {
          "question": "Was ist Wallprint?",
          "answer": "Wallprint ist eine moderne Drucktechnik, mit der individuelle Motive direkt auf Wände gedruckt werden. Mit unserem Wanddrucker verwandeln wir Fotos, Logos, Grafiken, Schriftzüge oder Designs in hochwertige Wandgestaltungen – direkt vor Ort und ohne Folien oder Tapeten."
      },
      {
          "question": "Auf welchen Oberflächen kann gedruckt werden?",
          "answer": "Der Wanddruck ist auf vielen Oberflächen möglich, darunter:\n• Putz\n• Beton\n• Gipskarton\n• Holz\n• Glas\n• Fliesen\n• Metall\n• Tapeten\n• Außenfassaden\nFalls Sie unsicher sind, prüfen wir die Eignung Ihrer Wand gerne vorab."
      },
      {
          "question": "Wie groß kann ein Wanddruck sein?",
          "answer": "Die Größe ist nahezu frei wählbar. Vom kleinen Logo bis hin zu großflächigen Wandmotiven über mehrere Meter ist fast alles möglich."
      },
      {
          "question": "Kann ich mein eigenes Motiv verwenden?",
          "answer": "Ja. Sie können eigene Fotos, Logos oder Grafiken bereitstellen, sofern Sie die Rechte daran besitzen. Wir prüfen die Druckqualität und beraten Sie bei Bedarf zur optimalen Umsetzung."
      },
      {
          "question": "Wie lange dauert ein Wanddruck?",
          "answer": "Die Dauer hängt von Größe und Detailgrad des Motivs ab. Kleinere Motive sind oft innerhalb von 2–3 Stunden fertig. Größere Projekte können mehrere Stunden oder einen Arbeitstag in Anspruch nehmen."
      },
      {
          "question": "Muss die Wand speziell vorbereitet werden?",
          "answer": "Die Wand sollte sauber, trocken und möglichst eben sein. Kleine Unebenheiten sind in der Regel kein Problem. Bei Bedarf beraten wir Sie zur optimalen Vorbereitung."
      },
      {
          "question": "Sind die Drucke langlebig?",
          "answer": "Ja. Die verwendeten Farben sind langlebig, UV-beständig und für den Innenbereich ausgelegt. Bei normaler Nutzung bleiben die Drucke über viele Jahre farbintensiv. Durch die UV-Aushärtung ist der Wanddruck sofort trocken."
      },
      {
          "question": "Kann der Druck wieder entfernt werden?",
          "answer": "Der Wanddruck kann je nach Oberfläche entfernt oder überstrichen werden. Welche Lösung sinnvoll ist, hängt vom Untergrund und der späteren Nutzung ab."
      },
      {
          "question": "Für wen eignet sich Wallprint?",
          "answer": "Unsere Wanddrucke eignen sich unter anderem für:\n• Privatwohnungen und Häuser\n• Büros und Unternehmen\n• Restaurants und Cafés\n• Hotels\n• Praxen und Kanzleien\n• Fitnessstudios\n• Schulen und Kindergärten\n• Messen und Events"
      },
      {
          "question": "Welche Motive sind möglich?",
          "answer": "Nahezu alles ist möglich:\n• Firmenlogos\n• Fotos\n• Kunstwerke\n• Schriftzüge und Zitate\n• Kinderzimmer-Motive\n• Landschaften\n• Individuelle Designs"
      },
      {
          "question": "Wie läuft eine Bestellung ab?",
          "answer": "1. Sie senden uns Ihre Idee oder Ihr Motiv.\n2. Wir prüfen die Umsetzbarkeit und erstellen ein Angebot.\n3. Gemeinsam legen wir Größe und Position fest.\n4. Der Wanddruck wird direkt bei Ihnen vor Ort umgesetzt."
      },
      {
          "question": "Was kostet ein Wanddruck?",
          "answer": "Die Kosten richten sich nach Größe, Motiv, Untergrund und Aufwand. Gerne erstellen wir Ihnen ein individuelles und unverbindliches Angebot.",
          "link": {
              "href": "#calculator",
              "text": "Zum Preiskalkulator"
          }
      },
      {
          "question": "Ist der Druck umweltfreundlich?",
          "answer": "Wir verwenden moderne Drucktechnologien mit emissionsarmen Farben aus europäischer Herstellung. Dadurch ist der Druckprozess sauber und für Innenräume geeignet. Im Vergleich zu klassischem Graffiti oder einer Wandbemalung wird deutlich weniger Farbe benötigt – etwa ein Esslöffel pro Quadratmeter."
      },
      {
          "question": "In welchem Gebiet bieten Sie Ihre Leistungen an?",
          "answer": "Wir sind flexibel und führen Projekte sowohl regional als auch überregional durch. Kontaktieren Sie uns einfach mit Ihrem Standort und Ihrem Projektwunsch."
      },
      {
          "question": "Ist der Druck kratzfest?",
          "answer": "Der Druck ist sofort trocken und im normalen Gebrauch robust gegen Kratzer. Die Belastbarkeit hängt zusätzlich von der Oberfläche und der Nutzung des Raums ab."
      },
      {
          "question": "Wie kann ich ein Angebot anfordern?",
          "answer": "Senden Sie uns Ihr Wunschmotiv, die ungefähren Maße der Wand sowie einige Fotos der Fläche. Anschließend erhalten Sie ein individuelles Angebot.",
          "link": {
              "href": "#contact",
              "text": "Zum Kontaktformular"
          }
      }
  ],
  "media": {
    "logo": "assets/img/main-wallprint-logo.png",
    "heroVideo": "assets/video/hero-video.mp4",
    "heroPoster": "",
    "gallery": [
      {
        "src": "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=82",
        "caption": "Wandgestaltung",
        "alt": "Modernes Interior mit Wandgestaltung"
      },
      {
        "src": "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=900&q=82",
        "caption": "Büro",
        "alt": "Modernes Büro Interior"
      },
      {
        "src": "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=82",
        "caption": "Akzentwand",
        "alt": "Heller Raum mit Wandfläche"
      },
      {
        "src": "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=900&q=82",
        "caption": "Markenraum",
        "alt": "Kreativer Arbeitsbereich"
      }
    ],
    "moodboard": [
      {
        "src": "https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=600&q=82",
        "alt": "Design Muster"
      },
      {
        "src": "https://images.unsplash.com/photo-1557683316-973673baf926?auto=format&fit=crop&w=600&q=82",
        "alt": "Farbverlauf Design"
      },
      {
        "src": "https://images.unsplash.com/photo-1550684376-efcbd6e3f031?auto=format&fit=crop&w=600&q=82",
        "alt": "Kreative Wand"
      },
      {
        "src": "https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=600&q=82",
        "alt": "Team arbeitet an Projekt"
      }
    ]
  },
  "pricing": {
    "baseRateEUR": 220,
    "minArea": 2,
    "maxHeightM": 4,
    "newDesignEUR": 150,
    "fastMultiplier": 1.18
  },
  "contact": {
    "email": "LAIITHTT81@GMAIL.COM",
    "phone": "",
    "city": "Frankfurt / Rhein-Main"
  },
  "social": {
    "facebook": "#",
    "instagram": "#",
    "x": "#"
  },
  "design": {
    "accent": "#3894C4",
    "peach": "#f3b398",
    "bg": "#050505",
    "fontWeight": "750",
    "spacing": ""
  },
  "privateNotes": {
    "briefing": "Main WallPrint bietet direkte Wanddrucke, Druck auf Akustikpaneele, Designerstellung, Stoffbanner und Leinwanddrucke. Premium, modern, sauber, klar.",
    "seo": "Wanddruck, Wallprint, Wanddrucker, Wandgestaltung, Logo Wanddruck, Akustikpaneele bedrucken, Leinwanddruck, Textilbanner, Frankfurt, Rhein-Main.",
    "todos": ""
  }
};
  const TEXT_GROUPS = [{"title": "SEO", "keys": ["meta.title", "meta.description"]}, {"title": "Hero", "keys": ["hero.eyebrow", "hero.title", "hero.lead", "hero.surfaces", "hero.primaryText", "hero.secondaryText"]}, {"title": "Über uns", "keys": ["about.eyebrow", "about.title", "about.intro"]}, {"title": "Bereiche", "keys": ["services.eyebrow", "services.title", "gallery.eyebrow", "gallery.title", "gallery.intro"]}, {"title": "Tools", "keys": ["calculator.eyebrow", "calculator.title", "calculator.intro", "configurator.eyebrow", "configurator.title", "configurator.intro"]}, {"title": "Team FAQ Kontakt", "keys": ["team.eyebrow", "team.title", "team.intro", "faq.eyebrow", "faq.title", "faq.masterLabel", "faq.masterText", "tracking.eyebrow", "tracking.title", "tracking.intro", "contact.eyebrow", "contact.title", "designTest.eyebrow", "designTest.title", "designTest.intro"]}];
  const LABELS = {"meta.title": "Seitentitel", "meta.description": "Meta-Beschreibung", "hero.eyebrow": "Kleine Zeile", "hero.title": "Haupttitel", "hero.lead": "Einleitung", "hero.surfaces": "Oberflächen", "hero.primaryText": "Button 1", "hero.secondaryText": "Button 2", "about.eyebrow": "Eyebrow", "about.title": "Titel", "about.intro": "Einleitung", "services.eyebrow": "Leistungen Eyebrow", "services.title": "Leistungen Titel", "gallery.eyebrow": "Galerie Eyebrow", "gallery.title": "Galerie Titel", "gallery.intro": "Galerie Intro", "calculator.eyebrow": "Kalkulator Eyebrow", "calculator.title": "Kalkulator Titel", "calculator.intro": "Kalkulator Intro", "configurator.eyebrow": "Anfrage Eyebrow", "configurator.title": "Anfrage Titel", "configurator.intro": "Anfrage Intro", "team.eyebrow": "Team Eyebrow", "team.title": "Team Titel", "team.intro": "Team Intro", "faq.eyebrow": "FAQ Eyebrow", "faq.title": "FAQ Titel", "faq.masterLabel": "FAQ Button klein", "faq.masterText": "FAQ Button Text", "tracking.eyebrow": "Tracking Eyebrow", "tracking.title": "Tracking Titel", "tracking.intro": "Tracking Intro", "contact.eyebrow": "Kontakt Eyebrow", "contact.title": "Kontakt Titel", "designTest.eyebrow": "Live Test Eyebrow", "designTest.title": "Live Test Titel", "designTest.intro": "Live Test Intro"};

  let config = loadConfig();
  let dragging = null;

  const $ = (sel, root=document) => root.querySelector(sel);
  const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));

  function clone(obj){ return JSON.parse(JSON.stringify(obj)); }
  function merge(a,b){
    if(!b || typeof b !== 'object') return clone(a);
    const out = clone(a);
    Object.keys(b).forEach(key => {
      if(b[key] && typeof b[key] === 'object' && !Array.isArray(b[key]) && out[key] && typeof out[key] === 'object' && !Array.isArray(out[key])) out[key] = Object.assign(out[key], b[key]);
      else out[key] = b[key];
    });
    return out;
  }
  function loadConfig(){
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      return stored ? merge(DEFAULT_CONFIG, stored) : clone(DEFAULT_CONFIG);
    } catch(e) { return clone(DEFAULT_CONFIG); }
  }
  function save(preview=false){
    config.__applyPreview = Boolean(preview);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    refreshPreview();
  }
  function publicConfig(){
    const c = clone(config);
    c.__applyPreview = false;
    delete c.privateNotes;
    return c;
  }
  function toast(msg){
    const el = $('#adminToast');
    if(!el) return;
    el.textContent = msg;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 2400);
  }
  function escapeHtml(str){ return String(str ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function download(name, data){
    const blob = new Blob([JSON.stringify(data, null, 2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  }
  function refreshPreview(){
    const frame = $('#previewFrame');
    if(frame) frame.contentWindow?.location?.reload();
  }
  function setTab(tab){
    $$('.admin-nav button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    $$('.admin-panel').forEach(p => p.classList.toggle('active', p.dataset.panel === tab));
  }

  function initLogin(){
    const box = $('#adminLogin');
    if(sessionStorage.getItem(SESSION_KEY) === '1') box?.classList.add('hidden');
    $('#adminLoginBtn')?.addEventListener('click', () => {
      if(($('#adminPassword')?.value || '') === PASSWORD) {
        sessionStorage.setItem(SESSION_KEY, '1');
        box?.classList.add('hidden');
      } else toast('Passwort stimmt nicht.');
    });
    $('#adminPassword')?.addEventListener('keydown', e => { if(e.key === 'Enter') $('#adminLoginBtn')?.click(); });
  }

  function initNav(){
    $$('.admin-nav button[data-tab]').forEach(btn => btn.addEventListener('click', () => setTab(btn.dataset.tab)));
    $$('[data-jump]').forEach(btn => btn.addEventListener('click', () => setTab(btn.dataset.jump)));
    $('#adminSearch')?.addEventListener('input', e => {
      const q = e.target.value.toLowerCase().trim();
      $$('.editor-card,.section-item').forEach(card => card.style.display = !q || card.textContent.toLowerCase().includes(q) ? '' : 'none');
    });
  }

  function renderSections(){
    const box = $('#sectionList'); if(!box) return;
    const order = config.sectionOrder.concat(SECTIONS.map(s => s.key).filter(k => !config.sectionOrder.includes(k)));
    config.sectionOrder = order;
    box.innerHTML = order.map(key => {
      const s = SECTIONS.find(x => x.key === key) || {title:key};
      const hidden = config.hiddenSections.includes(key);
      return `<div class="section-item" draggable="true" data-key="${key}">
        <div class="drag-handle">☰</div>
        <div class="section-title"><strong>${escapeHtml(s.title)}</strong><small>${escapeHtml(key)}</small></div>
        <div class="section-actions">
          <label><input type="checkbox" data-visible="${key}" ${hidden ? '' : 'checked'}> sichtbar</label>
          <button data-up="${key}" type="button">↑</button><button data-down="${key}" type="button">↓</button>
        </div></div>`;
    }).join('');
    $$('.section-item', box).forEach(item => {
      item.addEventListener('dragstart', () => { dragging = item.dataset.key; item.classList.add('dragging'); });
      item.addEventListener('dragend', () => { dragging = null; item.classList.remove('dragging'); });
      item.addEventListener('dragover', e => e.preventDefault());
      item.addEventListener('drop', e => {
        e.preventDefault();
        if(!dragging || dragging === item.dataset.key) return;
        const arr = config.sectionOrder.filter(k => k !== dragging);
        arr.splice(arr.indexOf(item.dataset.key), 0, dragging);
        config.sectionOrder = arr; renderSections(); save(false);
      });
    });
    $$('[data-visible]', box).forEach(input => input.addEventListener('change', () => {
      const set = new Set(config.hiddenSections);
      input.checked ? set.delete(input.dataset.visible) : set.add(input.dataset.visible);
      config.hiddenSections = Array.from(set); save(false);
    }));
    $$('[data-up]', box).forEach(btn => btn.addEventListener('click', () => move(btn.dataset.up, -1)));
    $$('[data-down]', box).forEach(btn => btn.addEventListener('click', () => move(btn.dataset.down, 1)));
  }
  function move(key, dir){
    const arr = config.sectionOrder.slice(); const i = arr.indexOf(key); const j = i + dir;
    if(i < 0 || j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]]; config.sectionOrder = arr; renderSections(); save(false);
  }

  function field(path, label, value, type='text') {
    const full = type === 'textarea' || String(value || '').length > 85;
    const input = full ? `<textarea data-path="${path}" rows="4">${escapeHtml(value)}</textarea>` : `<input data-path="${path}" value="${escapeHtml(value)}">`;
    return `<div class="field ${full ? 'full' : ''}"><label>${escapeHtml(label)}</label>${input}</div>`;
  }
  function bindPaths(root=document){
    $$('[data-path]', root).forEach(el => el.addEventListener('input', () => setPath(el.dataset.path, el.value)));
  }
  function setPath(path, value){
    const parts = path.split('.');
    let obj = config;
    for(let i=0;i<parts.length-1;i++) {
      const p = parts[i];
      if(/^\d+$/.test(parts[i+1])) { obj[p] = obj[p] || []; }
      else obj[p] = obj[p] || {};
      obj = obj[p];
      if(Array.isArray(obj) && /^\d+$/.test(parts[i+1])) { /* next loop indexes */ }
    }
    obj[parts[parts.length-1]] = value;
  }

  function renderTexts(){
    const box = $('#textEditor'); if(!box) return;
    box.innerHTML = TEXT_GROUPS.map(group => `<div class="editor-card"><h3>${escapeHtml(group.title)}</h3><div class="field-grid">${group.keys.map(k => field('texts.'+k, LABELS[k] || k, config.texts[k] || '')).join('')}</div></div>`).join('');
    bindPaths(box);
  }
  function renderServices(){
    $('#servicesEditor').innerHTML = config.services.map((s,i) => `<div class="editor-card"><h3>Leistung ${i+1}</h3><div class="field-grid">${
      field(`services.${i}.title`, 'Titel', s.title) + field(`services.${i}.href`, 'Link', s.href) + field(`services.${i}.description`, 'Beschreibung', s.description, 'textarea') + field(`services.${i}.image`, 'Bildpfad / URL', s.image)
    }</div></div>`).join('');
    bindPaths($('#servicesEditor'));
  }
  function renderFaq(){
    const box = $('#faqEditor');
    box.innerHTML = config.faq.map((f,i) => `<div class="editor-card"><h3>Frage ${i+1}</h3><div class="field-grid">${
      field(`faq.${i}.question`, 'Frage', f.question) + field(`faq.${i}.answer`, 'Antwort', f.answer, 'textarea')
    }</div><div class="mini-actions"><button data-faq-up="${i}" type="button">↑</button><button data-faq-down="${i}" type="button">↓</button><button data-faq-del="${i}" type="button">Löschen</button></div></div>`).join('');
    bindPaths(box);
    $$('[data-faq-del]').forEach(b => b.onclick = () => { config.faq.splice(Number(b.dataset.faqDel),1); renderFaq(); });
    $$('[data-faq-up]').forEach(b => b.onclick = () => moveArray(config.faq, Number(b.dataset.faqUp), -1, renderFaq));
    $$('[data-faq-down]').forEach(b => b.onclick = () => moveArray(config.faq, Number(b.dataset.faqDown), 1, renderFaq));
  }
  function moveArray(arr,i,dir,cb){ const j=i+dir; if(j<0||j>=arr.length)return; [arr[i],arr[j]]=[arr[j],arr[i]]; cb(); }
  function renderTeam(){
    $('#teamEditor').innerHTML = config.team.map((m,i) => `<div class="editor-card"><h3>Team ${i+1}</h3><div class="field-grid">${
      field(`team.${i}.name`, 'Name', m.name) + field(`team.${i}.role`, 'Rolle', m.role) + field(`team.${i}.hint`, 'Button Text', m.hint) + field(`team.${i}.image`, 'Bildpfad / URL', m.image) + field(`team.${i}.bio`, 'Kurzprofil', m.bio, 'textarea')
    }</div></div>`).join('');
    bindPaths($('#teamEditor'));
  }
  function renderMedia(){
    const gallery = (config.media.gallery || []).map((g,i) => field(`media.gallery.${i}.src`, `Galerie ${i+1} Bild`, g.src) + field(`media.gallery.${i}.caption`, `Galerie ${i+1} Caption`, g.caption) + field(`media.gallery.${i}.alt`, `Galerie ${i+1} Alt`, g.alt)).join('');
    const mood = (config.media.moodboard || []).map((g,i) => field(`media.moodboard.${i}.src`, `Moodboard ${i+1} Bild`, g.src) + field(`media.moodboard.${i}.alt`, `Moodboard ${i+1} Alt`, g.alt)).join('');
    $('#mediaEditor').innerHTML = `<div class="editor-card"><h3>Logo & Video</h3><div class="field-grid">${field('media.logo','Logo-Pfad',config.media.logo)+field('media.heroVideo','Hero-Video-Pfad',config.media.heroVideo)+field('media.heroPoster','Hero-Poster-Pfad',config.media.heroPoster)}</div></div><div class="editor-card"><h3>Galerie</h3><div class="field-grid">${gallery}</div></div><div class="editor-card"><h3>Moodboard</h3><div class="field-grid">${mood}</div></div>`;
    bindPaths($('#mediaEditor'));
  }
  function renderTools(){
    $('#toolsEditor').innerHTML = `<div class="editor-card"><h3>Preiskalkulator</h3><div class="field-grid">${
      field('pricing.baseRateEUR','Preis pro m² in EUR',config.pricing.baseRateEUR)+
      field('pricing.minArea','Mindestfläche m² (mindestens 2)',config.pricing.minArea)+field('pricing.maxHeightM','Maximale Druckhöhe m',config.pricing.maxHeightM || 4)+
      field('pricing.newDesignEUR','Kosten neues Design €',config.pricing.newDesignEUR)+
      field('pricing.fastMultiplier','Faktor schneller Termin',config.pricing.fastMultiplier)+
      field('pricing.freeDistanceKm','Kostenlose Entfernung um Frankfurt (km)',config.pricing.freeDistanceKm || 50)+
      field('pricing.extraKmRateEUR','Preis pro zusätzlichem km €',config.pricing.extraKmRateEUR || 0.50)
    }</div></div>`;
    bindPaths($('#toolsEditor'));
  }
  function renderDesign(){
    $('#designEditor').innerHTML = `<div class="editor-card"><h3>Design</h3><div class="field-grid">${
      field('design.accent','Akzentfarbe',config.design.accent)+field('design.peach','Nebenfarbe',config.design.peach)+field('design.bg','Hintergrund',config.design.bg)+field('design.fontWeight','Schriftgewicht',config.design.fontWeight)+field('design.spacing','Abstände normal/compact',config.design.spacing)
    }</div></div>`;
    bindPaths($('#designEditor'));
  }
  function renderContact(){
    $('#contactEditor').innerHTML = `<div class="editor-card"><h3>Kontakt</h3><div class="field-grid">${
      field('contact.email','E-Mail',config.contact.email)+field('contact.phone','Telefon',config.contact.phone)+field('contact.city','Region',config.contact.city)+field('social.facebook','Facebook',config.social.facebook)+field('social.instagram','Instagram',config.social.instagram)+field('social.x','X / Twitter',config.social.x)+field('links.hero.primaryHref','Hero Button 1 Link',config.links.hero?.primaryHref || '#services')+field('links.hero.secondaryHref','Hero Button 2 Link',config.links.hero?.secondaryHref || '#calculator')
    }</div></div>`;
    bindPaths($('#contactEditor'));
  }
  function renderPrivate(){
    $('#privateEditor').innerHTML = `<div class="editor-card"><h3>Nur intern</h3><div class="field-grid single">${
      field('privateNotes.briefing','Brand Briefing',config.privateNotes.briefing,'textarea')+field('privateNotes.seo','SEO / Keywords',config.privateNotes.seo,'textarea')+field('privateNotes.todos','To-dos',config.privateNotes.todos,'textarea')
    }</div></div>`;
    bindPaths($('#privateEditor'));
  }

  function bindActions(){
    $('#saveBtn').onclick = () => { save(false); toast('Gespeichert.'); };
    $('#previewBtn').onclick = () => { save(true); toast('Vorschau aktiv.'); refreshPreview(); };
    $('#exportBtn').onclick = () => download('site-config.json', publicConfig());
    $('#downloadPublicBtn').onclick = () => download('site-config.json', publicConfig());
    $('#downloadFullBtn').onclick = () => download('main-wallprint-admin-backup.json', config);
    $('#refreshPreviewBtn').onclick = refreshPreview;
    $('#addFaqBtn').onclick = () => { config.faq.push({question:'Neue Frage', answer:'Antwort eingeben.'}); renderFaq(); };
    $('#resetBtn').onclick = () => { if(confirm('Wirklich zurücksetzen?')) { config = clone(DEFAULT_CONFIG); renderAll(); save(false); } };
    $('#importConfig').onchange = async e => {
      const file = e.target.files?.[0]; if(!file) return;
      try { config = merge(DEFAULT_CONFIG, JSON.parse(await file.text())); renderAll(); save(false); toast('Importiert.'); }
      catch(err) { toast('Import fehlgeschlagen.'); }
    };
    document.addEventListener('input', e => { if(e.target.matches('[data-path]')) save(false); });
  }
  function renderAll(){
    renderSections(); renderTexts(); renderServices(); renderFaq(); renderMedia(); renderTeam(); renderTools(); renderDesign(); renderContact(); renderPrivate();
  }
  document.addEventListener('DOMContentLoaded', () => { initLogin(); initNav(); renderAll(); bindActions(); });
})();
