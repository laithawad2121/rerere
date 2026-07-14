(function(){
  'use strict';

  const PROJECTS = {
    akustikpaneele: {
      category:"Akustikdruck",
      title:"Druck auf Akustikpaneele",
      detailTitle:"Was wir bei Akustikpaneelen beachten",
      excerpt:"Individuell bedruckte Akustikpaneele für Büros, Studios, Praxen und Besprechungsräume.",
      image:"assets/img/mainwall-pics/mwp-acoustic-lath.webp",
      body:[
        "Akustikpaneele lassen sich mit Logos, Linienmustern, Beschriftungen oder großflächigen Motiven gestalten. Das ist besonders sinnvoll, wenn die Paneele sichtbar bleiben und zum Raumkonzept gehören sollen.",
        "Vor dem Druck klären wir Material, Oberfläche, Format und Paneelaufteilung. Danach passen wir das Motiv an Fugen und Einzelelemente an und bereiten die Datei in der benötigten Größe vor."
      ],
      facts:{
        "Einsatzbereiche":"Besprechungsräume, Büros, Studios, Praxen und Hotels",
        "Vorab benötigt":"Foto der Paneele, Maße und möglichst eine Materialangabe",
        "Geeignete Motive":"Logo, Muster, Beschriftung, Illustration oder Farbfläche",
        "Besonderheit":"Die Aufteilung der einzelnen Paneele wird im Layout berücksichtigt"
      },
      features:[
        "Fugen und Paneelbreiten werden in der Gestaltung eingeplant",
        "Motive können über mehrere Elemente hinweg fortgeführt werden",
        "Material und Druckeignung werden vor der Produktion geprüft"
      ],
      process:[
        "Paneele und Einbausituation fotografieren",
        "Material, Maße und Motiv abstimmen",
        "Layout an die Paneelaufteilung anpassen",
        "Druck ausführen und Ergebnis kontrollieren"
      ]
    },
    wanddrucke: {
      category:"Direktdruck",
      title:"Wanddrucke",
      detailTitle:"Was beim direkten Wanddruck wichtig ist",
      excerpt:"Logos, Fotos, Texte und Illustrationen direkt auf der Wand – ohne Folie oder Tapete.",
      image:"assets/img/mainwall-pics/mwp-wall-tropical.webp",
      body:[
        "Beim direkten Wanddruck kommt das Motiv ohne zusätzliche Folie oder Tapete auf die Wand. Möglich sind Firmenlogos, Fotos, Texte, Ornamente und Illustrationen – vom kleinen Akzent bis zur großflächigen Gestaltung.",
        "Entscheidend sind Untergrund, Wandzustand und Dateigröße. Wir prüfen Fotos und Maße, legen Position und Endformat fest und bereiten die Druckdatei so vor, dass Linien, Farben und Schriften an der Wand sauber wirken."
      ],
      facts:{
        "Einsatzbereiche":"Büros, Restaurants, Shops, Wohnungen, Praxen und Hotels",
        "Geeignete Flächen":"Putz, Beton, Gipskarton, Holz, Glas, Fliesen und geeignete Metalle",
        "Vorab benötigt":"Wandfoto, ungefähre Maße, Ort und gewünschtes Motiv",
        "Umsetzung":"Druck direkt an der vorbereiteten Wand vor Ort"
      },
      features:[
        "Kein Verkleben von Folie und keine Tapetenbahnen",
        "Position und Größe werden vor dem Termin abgestimmt",
        "Auch Logos, Typografie und individuelle Motive sind möglich"
      ],
      process:[
        "Wandfoto, Maße und Motiv senden",
        "Untergrund und Druckfläche prüfen",
        "Position und Datei gemeinsam freigeben",
        "Vor Ort drucken und Ergebnis abnehmen"
      ]
    },
    designerstellung: {
      category:"Druckvorstufe",
      title:"Designerstellung",
      detailTitle:"So werden aus Ideen druckfähige Daten",
      excerpt:"Prüfung, Korrektur und Erstellung von Druckdaten für die tatsächliche Größe der Fläche.",
      image:"assets/img/mainwall-pics/mwp-designer-tablet-restored.webp",
      body:[
        "Nicht jede Datei ist sofort für einen großformatigen Druck geeignet. Wir prüfen Logos, Fotos und Grafiken auf Auflösung, Proportionen, Schriften und Farbanlage. Kleine technische Fehler lassen sich häufig direkt korrigieren.",
        "Wenn nur eine Skizze, Referenz oder Idee vorhanden ist, entwickeln wir daraus ein druckfähiges Motiv. Vor der Freigabe erhalten Sie eine Ansicht mit Größe und Position, damit Inhalt und Wirkung zur Fläche passen."
      ],
      facts:{
        "Ausgangsmaterial":"Logo, Foto, Skizze, PDF, Referenz oder Beschreibung",
        "Bearbeitung":"Auflösung, Maßstab, Farben, Schriften und Bildausschnitt",
        "Ergebnis":"Druckfertige Datei und eine Ansicht zur Freigabe",
        "Kosten":"Je nach Aufwand; neue Gestaltung in der Regel ab 150 €"
      },
      features:[
        "Bestehende Dateien werden technisch geprüft und bereinigt",
        "Fehlende Gestaltung kann von Grund auf erstellt werden",
        "Maßstab und Lesbarkeit werden für die reale Fläche kontrolliert"
      ],
      process:[
        "Dateien, Referenzen oder Idee senden",
        "Aufwand und gewünschte Richtung klären",
        "Entwurf oder Korrekturansicht abstimmen",
        "Druckdatei final erstellen und freigeben"
      ]
    },
    stoffbanner: {
      category:"Textildruck",
      title:"Druck auf Stoffbanner",
      detailTitle:"Was ein gutes Stoffbanner ausmacht",
      excerpt:"Textile Banner in passenden Formaten für Messe, Event, Bühne und Präsentation.",
      image:"assets/img/mainwall-pics/mwp-banner-rollup.webp",
      body:[
        "Stoffbanner eignen sich für mobile und großformatige Flächen, zum Beispiel auf Messen, Bühnen, in Showrooms oder als Fotohintergrund. Sie lassen sich leicht transportieren und je nach Ausführung mehrfach einsetzen.",
        "Wir stimmen Endformat, Betrachtungsabstand und Befestigung aufeinander ab. Bei der Dateiprüfung achten wir besonders auf Sicherheitsabstände, Schriftgrößen und Bildauflösung, damit wichtige Inhalte auch aus größerer Entfernung gut lesbar bleiben."
      ],
      facts:{
        "Formate":"Vom kompakten Display bis zum großflächigen Hintergrund",
        "Einsatz":"Messe, Event, Bühne, Verkaufsraum und Präsentation",
        "Druckdaten":"Druck-PDF oder offene Gestaltung nach Absprache",
        "Planung":"Format, Verarbeitung, Befestigung und Betrachtungsabstand"
      },
      features:[
        "Leicht zu transportieren und flexibel einsetzbar",
        "Geeignet für temporäre Aktionen und wiederkehrende Veranstaltungen",
        "Das Layout wird auf Fernwirkung und große Formate abgestimmt"
      ],
      process:[
        "Einsatzort und gewünschtes Format nennen",
        "Befestigung und Verarbeitung abstimmen",
        "Motiv auf Endformat und Lesbarkeit prüfen",
        "Banner produzieren und bereitstellen"
      ]
    },
    leinwand: {
      category:"Leinwanddruck",
      title:"Druck auf Leinwand",
      detailTitle:"Format, Ausschnitt und Bildqualität",
      excerpt:"Leinwanddruck für Fotos, Kunstmotive und dekorative Grafiken in privaten und gewerblichen Räumen.",
      image:"assets/img/mainwall-pics/mwp-leinwand-sunflowers.webp",
      body:[
        "Leinwanddruck eignet sich für Fotos, Kunstmotive, Illustrationen und dekorative Unternehmensgrafiken. Die textile Oberfläche wirkt ruhiger als ein glatter Druck und passt gut in Wohnräume, Büros, Hotels und Empfangsbereiche.",
        "Vor der Produktion prüfen wir Bildausschnitt, Auflösung und Seitenverhältnis. Dabei berücksichtigen wir auch, welche Bildbereiche später um den Rahmen laufen, damit wichtige Inhalte sichtbar bleiben."
      ],
      facts:{
        "Einsatzbereiche":"Wohnräume, Büros, Hotels, Restaurants und Empfangsbereiche",
        "Geeignete Motive":"Fotos, Kunst, Illustrationen und Unternehmensgrafiken",
        "Vorbereitung":"Bildausschnitt, Format, Auflösung und Randzugabe",
        "Wirkung":"Matte, textile Oberfläche mit ruhigem Charakter"
      },
      features:[
        "Format und Bildausschnitt werden vor dem Druck festgelegt",
        "Fotos und Kunstmotive werden auf ausreichende Qualität geprüft",
        "Geeignet als Einzelbild oder als zusammengehörige Serie"
      ],
      process:[
        "Motiv und Wunschformat auswählen",
        "Bildausschnitt und Bildqualität prüfen",
        "Freigabeansicht gemeinsam abstimmen",
        "Leinwand drucken und fertigstellen"
      ]
    }
  };

  const $ = (sel, root=document) => root.querySelector(sel);
  const params = new URLSearchParams(window.location.search);
  const slug = params.get('project') || 'wanddrucke';
  const data = PROJECTS[slug] || PROJECTS.wanddrucke;

  function escapeHTML(value){
    return String(value ?? '').replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
  }

  function setText(id, value){
    const el = $('#'+id);
    if(el) el.textContent = value || '';
  }

  function render(){
    document.documentElement.lang = 'de';
    document.title = 'Main WallPrint';

    const hero = $('#projectHeroArt');
    if(hero){
      hero.style.backgroundImage = `linear-gradient(180deg, rgba(0,0,0,.08), rgba(0,0,0,.52)), url("${data.image}")`;
      hero.href = 'index.html#services';
    }

    setText('projectCategory', data.category);
    setText('projectNumber', '');
    setText('projectTitle', data.title);
    setText('projectExcerpt', data.excerpt);
    setText('projectDetailTitle', data.detailTitle || data.title);

    const body = $('#projectBody');
    if(body) body.innerHTML = data.body.map(p => `<p>${escapeHTML(p)}</p>`).join('');

    const features = $('#projectFeatures');
    if(features){
      features.innerHTML = data.features.map(feature => `<article class="project-feature-card"><span></span><p>${escapeHTML(feature)}</p></article>`).join('');
    }

    const process = $('#projectProcess');
    if(process){
      process.innerHTML = data.process.map((step,index) => `<article class="project-step"><span>${String(index+1).padStart(2,'0')}</span><h3>${escapeHTML(step)}</h3></article>`).join('');
    }

    const related = $('#projectRelated');
    if(related){
      related.innerHTML = Object.entries(PROJECTS).filter(([key]) => key !== slug).sort(([a],[b]) => (a === 'designerstellung') - (b === 'designerstellung')).slice(0,4).map(([key,item]) => `
        <a class="related-card" href="project.html?project=${encodeURIComponent(key)}" style="background-image:url('${escapeHTML(item.image)}')">
          <span></span>
          <strong>${escapeHTML(item.title)}</strong>
          <small>${escapeHTML(item.excerpt)}</small>
        </a>`).join('');
    }
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render, {once:true});
  else render();
})();
