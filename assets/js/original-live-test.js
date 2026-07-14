(function () {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const compactViewport = window.matchMedia('(max-width: 760px)');
  const deviceMemory = Number(navigator.deviceMemory || 8);
  const hardwareConcurrency = Number(navigator.hardwareConcurrency || 8);
  const lowPowerDevice = deviceMemory <= 4 || hardwareConcurrency <= 4;
  const DEFAULT_WALL = 'assets/img/mainwall-pics/mwp-design-analytical.webp';
  const MAX_FILE_SIZE = 12 * 1024 * 1024;
  const PRINT_DURATION = prefersReducedMotion ? 100 : 4200;
  const SAFE_MARGIN_CM = 25;
  const REFERENCE_WALL_WIDTH_CM = 400;
  const REFERENCE_WALL_HEIGHT_CM = 250;
  const BACKGROUND_WORKER_URL = 'assets/js/live-bg-worker.js?v=performance-20260714';

  const elements = {
    app: $('#liveTestApp'),
    wallStage: $('#wallStage'),
    wallSurface: $('#wallSurface'),
    printSafeArea: $('#printSafeArea'),
    wallPhoto: $('#wallPhoto'),
    artwork: $('#artwork'),
    artworkText: $('#artworkText'),
    artworkImage: $('#artworkImage'),
    textInput: $('#textInput'),
    textColor: $('#textColor'),
    textColorValue: $('#textColorValue'),
    fontStyle: $('#fontStyle'),
    textModeButton: $('#textModeButton'),
    imageModeButton: $('#imageModeButton'),
    textControls: $('#textControls'),
    imageControls: $('#imageControls'),
    modeBadge: $('#modeBadge'),
    imageInput: $('#imageInput'),
    artworkDropZone: $('#artworkDropZone'),
    fileFeedback: $('#fileFeedback'),
    removeBackground: $('#removeBackground'),
    wallImageInput: $('#wallImageInput'),
    resetWallPhoto: $('#resetWallPhoto'),
    wallFileFeedback: $('#wallFileFeedback'),
    sizeRange: $('#sizeRange'),
    opacityRange: $('#opacityRange'),
    rotationRange: $('#rotationRange'),
    sizeValue: $('#sizeValue'),
    opacityValue: $('#opacityValue'),
    rotationValue: $('#rotationValue'),
    sizeReadout: $('#sizeReadout'),
    positionReadout: $('#positionReadout'),
    centerDesign: $('#centerDesign'),
    centerDesignPad: $('#centerDesignPad'),
    resetAll: $('#resetAll'),
    startPrint: $('#startPrint'),
    replayPrint: $('#replayPrint'),
    stopPrint: $('#stopPrint'),
    clearDesign: $('#clearDesign'),
    previewStatus: $('#previewStatus'),
    statusMessage: $('#statusMessage'),
    printProgressBar: $('#printProgressBar'),
    toast: $('#toast'),
    controlsCard: $('.controls-card'),
    accordionButtons: $$('[data-mobile-accordion-trigger]'),
    accordionItems: $$('.mobile-accordion__item')
  };

  const state = {
    mode: 'text',
    x: 50,
    y: 38,
    size: 48,
    opacity: 100,
    rotation: 0,
    visible: true,
    printing: false,
    originalArtworkUrl: '',
    processedArtworkUrl: '',
    artworkFileName: '',
    wallObjectUrl: '',
    printFinishTimer: 0,
    progressTimer: 0,
    resetProgressTimer: 0,
    drag: null,
    renderFrame: 0,
    resizeFrame: 0,
    geometryDirty: true,
    measureDirty: true,
    baseWidth: 0,
    baseHeight: 0,
    geometry: null,
    processingToken: 0,
    worker: null,
    workerRequestId: 0,
    workerRequests: new Map()
  };

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function setMessage(message, type) {
    if (!elements.statusMessage) return;
    elements.statusMessage.textContent = message;
    elements.statusMessage.classList.toggle('is-error', type === 'error');
    elements.statusMessage.classList.toggle('is-success', type === 'success');
  }

  function toast(message) {
    if (!elements.toast) return;
    elements.toast.textContent = message;
    elements.toast.classList.add('is-visible');
    clearTimeout(window.__mwpLiveToast);
    window.__mwpLiveToast = window.setTimeout(function () {
      elements.toast.classList.remove('is-visible');
    }, 2200);
  }

  function formatFileSize(bytes) {
    if (!Number.isFinite(bytes)) return '';
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function validateImageFile(file, allowSvg) {
    if (!file) return 'Keine Datei ausgewählt.';
    const allowed = allowSvg
      ? ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
      : ['image/png', 'image/jpeg', 'image/webp'];
    if (!allowed.includes(file.type)) return 'Dieses Dateiformat wird nicht unterstützt.';
    if (file.size <= 0) return 'Die ausgewählte Datei ist leer.';
    if (file.size > MAX_FILE_SIZE) return 'Die Datei ist größer als 12 MB.';
    return '';
  }

  function revokeUrl(url) {
    if (!url || !url.startsWith('blob:')) return;
    try { URL.revokeObjectURL(url); } catch (error) { /* no-op */ }
  }

  function loadImage(url) {
    return new Promise(function (resolve, reject) {
      const image = new Image();
      image.decoding = 'async';
      image.onload = function () { resolve(image); };
      image.onerror = function () { reject(new Error('Das Bild konnte nicht geladen werden.')); };
      image.src = url;
    });
  }

  function sampleBackgroundColor(pixels, width, height) {
    const samples = [];
    const points = [
      [2, 2], [width - 3, 2], [2, height - 3], [width - 3, height - 3],
      [Math.floor(width / 2), 2], [Math.floor(width / 2), height - 3],
      [2, Math.floor(height / 2)], [width - 3, Math.floor(height / 2)]
    ];

    points.forEach(function (point) {
      const x = clamp(point[0], 0, width - 1);
      const y = clamp(point[1], 0, height - 1);
      const index = ((y * width) + x) * 4;
      if (pixels[index + 3] > 20) samples.push([pixels[index], pixels[index + 1], pixels[index + 2]]);
    });

    if (!samples.length) return { r: 255, g: 255, b: 255 };
    samples.sort(function (a, b) { return (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]); });
    const middle = samples[Math.floor(samples.length / 2)];
    return { r: middle[0], g: middle[1], b: middle[2] };
  }

  function initBackgroundWorker() {
    if (!('Worker' in window) || state.worker) return state.worker;
    try {
      state.worker = new Worker(BACKGROUND_WORKER_URL);
      state.worker.onmessage = function (event) {
        const data = event.data || {};
        const pending = state.workerRequests.get(data.id);
        if (!pending) return;
        state.workerRequests.delete(data.id);
        clearTimeout(pending.timeout);
        if (data.error) pending.reject(new Error(data.error));
        else pending.resolve(data.buffer);
      };
      state.worker.onerror = function () {
        state.workerRequests.forEach(function (pending) {
          clearTimeout(pending.timeout);
          pending.reject(new Error('background-worker-error'));
        });
        state.workerRequests.clear();
        try { state.worker.terminate(); } catch (error) { /* no-op */ }
        state.worker = null;
      };
    } catch (error) {
      state.worker = null;
    }
    return state.worker;
  }

  function cancelBackgroundWork() {
    if (state.worker) {
      try { state.worker.terminate(); } catch (error) { /* no-op */ }
      state.worker = null;
    }
    state.workerRequests.forEach(function (pending) {
      clearTimeout(pending.timeout);
      pending.reject(new Error('background-processing-cancelled'));
    });
    state.workerRequests.clear();
  }

  function processPixelsFallback(pixels, background, hardThreshold, feather) {
    return new Promise(function (resolve) {
      let index = 0;
      const chunkSize = 120000;

      function processChunk(deadline) {
        const end = Math.min(pixels.length, index + chunkSize);
        for (; index < end; index += 4) {
          if (pixels[index + 3] === 0) continue;
          const red = pixels[index];
          const green = pixels[index + 1];
          const blue = pixels[index + 2];
          const distance = Math.hypot(red - background.r, green - background.g, blue - background.b);
          const luminance = (red * .2126) + (green * .7152) + (blue * .0722);
          const saturation = Math.max(red, green, blue) - Math.min(red, green, blue);
          const likelyLightBackground = luminance > 232 && saturation < 34;
          const likelySampledBackground = distance < hardThreshold + feather;
          if (!likelyLightBackground && !likelySampledBackground) continue;
          const distanceAlpha = clamp((distance - hardThreshold) / feather, 0, 1);
          const lightAlpha = clamp((255 - luminance) / 25, 0, 1);
          pixels[index + 3] = Math.min(pixels[index + 3], Math.round(Math.max(distanceAlpha, lightAlpha) * 255));
        }

        if (index < pixels.length) {
          if ('requestIdleCallback' in window) window.requestIdleCallback(processChunk, { timeout: 40 });
          else window.setTimeout(processChunk, 0);
        } else {
          resolve(pixels.buffer);
        }
      }

      processChunk();
    });
  }

  function processPixels(pixels, background) {
    const worker = initBackgroundWorker();
    const hardThreshold = 27;
    const feather = 54;

    if (!worker) return processPixelsFallback(pixels, background, hardThreshold, feather);

    return new Promise(function (resolve, reject) {
      const id = ++state.workerRequestId;
      const timeout = window.setTimeout(function () {
        state.workerRequests.delete(id);
        reject(new Error('background-worker-timeout'));
      }, 15000);
      state.workerRequests.set(id, { resolve: resolve, reject: reject, timeout: timeout });
      worker.postMessage({
        id: id,
        buffer: pixels.buffer,
        background: background,
        hardThreshold: hardThreshold,
        feather: feather
      }, [pixels.buffer]);
    });
  }

  function canvasToBlob(canvas) {
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (blob) {
        if (blob) resolve(blob);
        else reject(new Error('Das Bild konnte nicht verarbeitet werden.'));
      }, 'image/png');
    });
  }

  async function removeLightBackground(sourceUrl) {
    const source = await loadImage(sourceUrl);
    const naturalWidth = source.naturalWidth || source.width;
    const naturalHeight = source.naturalHeight || source.height;
    const maximumDimension = compactViewport.matches || lowPowerDevice ? 900 : 1300;
    const scale = Math.min(1, maximumDimension / Math.max(naturalWidth, naturalHeight));
    const width = Math.max(1, Math.round(naturalWidth * scale));
    const height = Math.max(1, Math.round(naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { alpha: true, willReadFrequently: false });
    if (!context) return sourceUrl;

    context.drawImage(source, 0, 0, width, height);
    const imageData = context.getImageData(0, 0, width, height);
    const background = sampleBackgroundColor(imageData.data, width, height);
    const buffer = await processPixels(imageData.data, background);
    const processedPixels = new Uint8ClampedArray(buffer);
    context.putImageData(new ImageData(processedPixels, width, height), 0, 0);
    const blob = await canvasToBlob(canvas);
    canvas.width = 1;
    canvas.height = 1;
    return URL.createObjectURL(blob);
  }

  function markArtworkMeasurementDirty() {
    state.measureDirty = true;
  }

  function refreshGeometry() {
    const stageWidth = Math.max(1, elements.wallStage.clientWidth);
    const stageHeight = Math.max(1, elements.wallStage.clientHeight);
    let surfaceLeft = 0;
    let surfaceTop = 0;
    let surfaceWidth = stageWidth;
    let surfaceHeight = stageHeight * .73;

    if (elements.wallStage.classList.contains('has-custom-wall') && elements.wallSurface) {
      surfaceLeft = elements.wallSurface.offsetLeft;
      surfaceTop = elements.wallSurface.offsetTop;
      surfaceWidth = elements.wallSurface.offsetWidth;
      surfaceHeight = elements.wallSurface.offsetHeight;
    }

    const marginX = surfaceWidth * (SAFE_MARGIN_CM / REFERENCE_WALL_WIDTH_CM);
    const marginY = surfaceHeight * (SAFE_MARGIN_CM / REFERENCE_WALL_HEIGHT_CM);
    const localLeft = surfaceLeft + marginX;
    const localTop = surfaceTop + marginY;
    const localRight = surfaceLeft + surfaceWidth - marginX;
    const localBottom = surfaceTop + surfaceHeight - marginY;

    state.geometry = {
      stageWidth: stageWidth,
      stageHeight: stageHeight,
      localLeft: localLeft,
      localTop: localTop,
      localRight: localRight,
      localBottom: localBottom,
      width: Math.max(1, localRight - localLeft),
      height: Math.max(1, localBottom - localTop)
    };
    state.geometryDirty = false;

    elements.printSafeArea.style.transform = `translate3d(${localLeft.toFixed(2)}px, ${localTop.toFixed(2)}px, 0)`;
    elements.printSafeArea.style.width = `${state.geometry.width.toFixed(2)}px`;
    elements.printSafeArea.style.height = `${state.geometry.height.toFixed(2)}px`;
  }

  function measureArtwork() {
    state.baseWidth = Math.max(1, elements.artwork.offsetWidth);
    state.baseHeight = Math.max(1, elements.artwork.offsetHeight);
    state.measureDirty = false;
  }

  function rotatedBounds(width, height, degrees) {
    const radians = Math.abs(degrees) * Math.PI / 180;
    const cosine = Math.cos(radians);
    const sine = Math.sin(radians);
    return {
      width: Math.abs(width * cosine) + Math.abs(height * sine),
      height: Math.abs(width * sine) + Math.abs(height * cosine)
    };
  }

  function renderArtwork() {
    state.renderFrame = 0;
    if (state.geometryDirty || !state.geometry) refreshGeometry();
    if (state.measureDirty || !state.baseWidth || !state.baseHeight) measureArtwork();

    const geometry = state.geometry;
    const selectedScale = clamp(state.size / 48, .375, 1.708);
    let finalScale = selectedScale;
    let bounds = rotatedBounds(state.baseWidth * finalScale, state.baseHeight * finalScale, state.rotation);
    let limited = false;

    if (bounds.width > geometry.width || bounds.height > geometry.height) {
      const fitRatio = Math.min(
        geometry.width / Math.max(bounds.width, 1),
        geometry.height / Math.max(bounds.height, 1)
      );
      finalScale = Math.max(.08, finalScale * fitRatio * .97);
      bounds = rotatedBounds(state.baseWidth * finalScale, state.baseHeight * finalScale, state.rotation);
      limited = true;
    }

    let centerX = (state.x / 100) * geometry.stageWidth;
    let centerY = (state.y / 100) * geometry.stageHeight;
    centerX = clamp(centerX, geometry.localLeft + (bounds.width / 2), geometry.localRight - (bounds.width / 2));
    centerY = clamp(centerY, geometry.localTop + (bounds.height / 2), geometry.localBottom - (bounds.height / 2));
    state.x = (centerX / geometry.stageWidth) * 100;
    state.y = (centerY / geometry.stageHeight) * 100;

    elements.artwork.style.setProperty('--art-x', `${centerX.toFixed(2)}px`);
    elements.artwork.style.setProperty('--art-y', `${centerY.toFixed(2)}px`);
    elements.artwork.style.setProperty('--rotation', `${state.rotation}deg`);
    elements.artwork.style.setProperty('--art-scale', finalScale.toFixed(4));
    elements.artwork.style.setProperty('--art-opacity', String(state.opacity / 100));
    elements.artwork.classList.toggle('is-safe-limited', limited);
    elements.artwork.classList.toggle('is-hidden', !state.visible || (state.mode === 'image' && !state.originalArtworkUrl));

    elements.sizeValue.textContent = `${state.size} %`;
    elements.opacityValue.textContent = `${state.opacity} %`;
    elements.rotationValue.textContent = `${state.rotation}°`;
    elements.sizeReadout.textContent = limited ? `Größe ${state.size} % · begrenzt` : `Größe ${state.size} %`;
    elements.positionReadout.textContent = `Position ${Math.round(state.x)} / ${Math.round(state.y)}`;
  }

  function requestArtworkRender(options) {
    const settings = options || {};
    if (settings.geometry) state.geometryDirty = true;
    if (settings.measure) state.measureDirty = true;
    if (state.renderFrame) return;
    state.renderFrame = requestAnimationFrame(renderArtwork);
  }

  function flushArtworkRender(options) {
    const settings = options || {};
    if (settings.geometry) state.geometryDirty = true;
    if (settings.measure) state.measureDirty = true;
    if (state.renderFrame) cancelAnimationFrame(state.renderFrame);
    renderArtwork();
  }

  function updateModeUi(forceReport) {
    const isText = state.mode === 'text';
    elements.textModeButton.classList.toggle('is-active', isText);
    elements.imageModeButton.classList.toggle('is-active', !isText);
    elements.textModeButton.setAttribute('aria-selected', String(isText));
    elements.imageModeButton.setAttribute('aria-selected', String(!isText));
    elements.textControls.classList.toggle('is-active', isText);
    elements.imageControls.classList.toggle('is-active', !isText);
    elements.textControls.hidden = !isText;
    elements.imageControls.hidden = isText;
    elements.modeBadge.textContent = isText ? 'Text' : 'Bild';
    elements.artwork.classList.toggle('artwork--text', isText);
    elements.artwork.classList.toggle('artwork--image', !isText);
    markArtworkMeasurementDirty();
    requestArtworkRender({ measure: true });
    if (forceReport) reportHeightSoon();
  }

  function setMode(mode, notify) {
    if (mode === 'image' && !state.originalArtworkUrl) {
      elements.imageInput.click();
      if (notify) toast('Bitte zuerst ein Bild oder Logo auswählen.');
      return;
    }
    const changed = state.mode !== mode;
    state.mode = mode;
    state.visible = true;
    updateModeUi(changed);
  }

  function moveArtwork(deltaX, deltaY) {
    state.x = clamp(state.x + deltaX, 0, 100);
    state.y = clamp(state.y + deltaY, 0, 100);
    state.visible = true;
    elements.wallStage.classList.add('has-interacted');
    requestArtworkRender();
  }

  function centerArtwork() {
    if (state.geometryDirty || !state.geometry) refreshGeometry();
    const geometry = state.geometry;
    state.x = (((geometry.localLeft + geometry.localRight) / 2) / geometry.stageWidth) * 100;
    state.y = (((geometry.localTop + geometry.localBottom) / 2) / geometry.stageHeight) * 100;
    state.visible = true;
    elements.wallStage.classList.add('has-interacted');
    requestArtworkRender();
  }

  function stopPrint(reason) {
    clearTimeout(state.printFinishTimer);
    clearInterval(state.progressTimer);
    clearTimeout(state.resetProgressTimer);
    state.printFinishTimer = 0;
    state.progressTimer = 0;
    state.resetProgressTimer = 0;
    state.printing = false;
    elements.wallStage.classList.remove('is-printing');
    elements.startPrint.disabled = false;
    elements.replayPrint.disabled = false;
    elements.stopPrint.disabled = true;
    elements.printProgressBar.style.transform = 'scaleX(0)';
    elements.previewStatus.textContent = 'Vorschau bereit';
    if (reason) setMessage(reason);
  }

  function startPrint() {
    if (state.printing) return;
    if (!state.visible || (state.mode === 'image' && !state.originalArtworkUrl)) {
      setMessage('Bitte zuerst ein Motiv eingeben oder hochladen.', 'error');
      toast('Kein Motiv ausgewählt.');
      return;
    }

    flushArtworkRender();
    state.printing = true;
    elements.startPrint.disabled = true;
    elements.replayPrint.disabled = true;
    elements.stopPrint.disabled = false;
    elements.wallStage.classList.remove('is-printing');
    elements.printProgressBar.style.transform = 'scaleX(0)';
    elements.wallStage.classList.add('has-interacted');
    setMessage('Die Drucksimulation läuft. Sie können sie jederzeit stoppen.');

    requestAnimationFrame(function () {
      if (!state.printing) return;
      elements.wallStage.classList.add('is-printing');
    });

    const startedAt = performance.now();
    let lastPercentage = -1;
    state.progressTimer = window.setInterval(function () {
      if (!state.printing) return;
      const percentage = Math.min(99, Math.floor(((performance.now() - startedAt) / PRINT_DURATION) * 100));
      if (percentage === lastPercentage) return;
      lastPercentage = percentage;
      elements.previewStatus.textContent = `Drucksimulation ${percentage} %`;
    }, 180);

    state.printFinishTimer = window.setTimeout(function () {
      clearInterval(state.progressTimer);
      state.progressTimer = 0;
      state.printing = false;
      elements.wallStage.classList.remove('is-printing');
      elements.startPrint.disabled = false;
      elements.replayPrint.disabled = false;
      elements.stopPrint.disabled = true;
      elements.printProgressBar.style.transform = 'scaleX(1)';
      elements.previewStatus.textContent = 'Drucksimulation abgeschlossen';
      setMessage('Die Vorschau wurde vollständig simuliert.', 'success');
      toast('Drucksimulation abgeschlossen.');
      state.resetProgressTimer = window.setTimeout(function () {
        if (!state.printing) elements.printProgressBar.style.transform = 'scaleX(0)';
      }, 850);
    }, PRINT_DURATION + 30);
  }

  async function setArtworkImage(url) {
    elements.artworkImage.src = url;
    try {
      if (elements.artworkImage.decode) await elements.artworkImage.decode();
      else await loadImage(url);
    } catch (error) {
      await loadImage(url);
    }
    markArtworkMeasurementDirty();
    requestArtworkRender({ measure: true });
  }

  async function refreshProcessedArtwork() {
    if (!state.originalArtworkUrl) return;
    const token = ++state.processingToken;
    elements.fileFeedback.textContent = elements.removeBackground.checked ? 'Hintergrund wird entfernt …' : 'Motiv wird vorbereitet …';
    elements.fileFeedback.className = 'file-feedback';
    elements.removeBackground.disabled = true;

    try {
      let nextUrl = state.originalArtworkUrl;
      if (elements.removeBackground.checked) nextUrl = await removeLightBackground(state.originalArtworkUrl);

      if (token !== state.processingToken) {
        if (nextUrl !== state.originalArtworkUrl) revokeUrl(nextUrl);
        return;
      }

      if (state.processedArtworkUrl && state.processedArtworkUrl !== state.originalArtworkUrl) revokeUrl(state.processedArtworkUrl);
      state.processedArtworkUrl = nextUrl;
      await setArtworkImage(nextUrl);
      state.mode = 'image';
      state.visible = true;
      updateModeUi(true);
      elements.fileFeedback.textContent = `${state.artworkFileName} · bereit`;
      elements.fileFeedback.className = 'file-feedback is-success';
      setMessage('Das Motiv ist bereit und kann auf der Wand positioniert werden.', 'success');
      toast('Motiv wurde geladen.');
    } catch (error) {
      if (token !== state.processingToken) return;
      if (state.processedArtworkUrl && state.processedArtworkUrl !== state.originalArtworkUrl) revokeUrl(state.processedArtworkUrl);
      state.processedArtworkUrl = state.originalArtworkUrl;
      await setArtworkImage(state.originalArtworkUrl);
      state.mode = 'image';
      state.visible = true;
      updateModeUi(true);
      elements.fileFeedback.textContent = 'Der Hintergrund konnte nicht entfernt werden. Das Originalbild wird verwendet.';
      elements.fileFeedback.className = 'file-feedback is-error';
    } finally {
      if (token === state.processingToken) elements.removeBackground.disabled = false;
    }
  }

  async function handleArtworkFile(file) {
    const error = validateImageFile(file, true);
    if (error) {
      elements.fileFeedback.textContent = error;
      elements.fileFeedback.className = 'file-feedback is-error';
      setMessage(error, 'error');
      return;
    }

    stopPrint();
    cancelBackgroundWork();
    const token = ++state.processingToken;
    elements.fileFeedback.textContent = 'Datei wird geladen …';
    elements.fileFeedback.className = 'file-feedback';

    const nextOriginalUrl = URL.createObjectURL(file);
    try {
      await loadImage(nextOriginalUrl);
      if (token !== state.processingToken) {
        revokeUrl(nextOriginalUrl);
        return;
      }

      revokeUrl(state.originalArtworkUrl);
      if (state.processedArtworkUrl && state.processedArtworkUrl !== state.originalArtworkUrl) revokeUrl(state.processedArtworkUrl);
      state.originalArtworkUrl = nextOriginalUrl;
      state.processedArtworkUrl = '';
      state.artworkFileName = `${file.name} · ${formatFileSize(file.size)}`;
      await refreshProcessedArtwork();
    } catch (readError) {
      revokeUrl(nextOriginalUrl);
      elements.fileFeedback.textContent = readError.message || 'Die Datei konnte nicht geladen werden.';
      elements.fileFeedback.className = 'file-feedback is-error';
      setMessage(elements.fileFeedback.textContent, 'error');
    }
  }

  async function handleWallFile(file) {
    const error = validateImageFile(file, false);
    if (error) {
      elements.wallFileFeedback.textContent = error;
      elements.wallFileFeedback.className = 'field-note is-error';
      return;
    }

    const nextUrl = URL.createObjectURL(file);
    try {
      await loadImage(nextUrl);
      revokeUrl(state.wallObjectUrl);
      state.wallObjectUrl = nextUrl;
      elements.wallPhoto.src = nextUrl;
      elements.wallStage.classList.add('has-custom-wall');
      elements.wallFileFeedback.textContent = `${file.name} · ${formatFileSize(file.size)}`;
      elements.wallFileFeedback.className = 'field-note is-success';
      state.x = 50;
      state.y = 41;
      requestArtworkRender({ geometry: true, measure: true });
      toast('Eigenes Wandfoto wurde eingesetzt.');
    } catch (errorValue) {
      revokeUrl(nextUrl);
      elements.wallFileFeedback.textContent = 'Das Wandfoto konnte nicht geladen werden.';
      elements.wallFileFeedback.className = 'field-note is-error';
    }
  }

  function resetWallPhoto() {
    revokeUrl(state.wallObjectUrl);
    state.wallObjectUrl = '';
    elements.wallPhoto.src = DEFAULT_WALL;
    elements.wallImageInput.value = '';
    elements.wallStage.classList.remove('has-custom-wall');
    elements.wallFileFeedback.textContent = '';
    state.x = 50;
    state.y = 38;
    requestArtworkRender({ geometry: true, measure: true });
  }

  function clearDesign() {
    stopPrint();
    state.visible = false;
    elements.artwork.classList.add('is-hidden');
    setMessage('Das Motiv wurde aus der Vorschau entfernt. Eingabe oder Upload bleiben erhalten.');
    elements.previewStatus.textContent = 'Kein Motiv sichtbar';
  }

  function resetAll() {
    stopPrint();
    cancelBackgroundWork();
    state.processingToken++;
    revokeUrl(state.originalArtworkUrl);
    if (state.processedArtworkUrl !== state.originalArtworkUrl) revokeUrl(state.processedArtworkUrl);
    state.originalArtworkUrl = '';
    state.processedArtworkUrl = '';
    state.artworkFileName = '';
    state.mode = 'text';
    state.x = 50;
    state.y = 38;
    state.size = 48;
    state.opacity = 100;
    state.rotation = 0;
    state.visible = true;
    elements.textInput.value = 'Main WallPrint';
    elements.textColor.value = '#f4f4f2';
    elements.fontStyle.value = 'sans';
    elements.imageInput.value = '';
    elements.artworkImage.removeAttribute('src');
    elements.removeBackground.checked = true;
    elements.removeBackground.disabled = false;
    elements.sizeRange.value = '48';
    elements.opacityRange.value = '100';
    elements.rotationRange.value = '0';
    elements.fileFeedback.textContent = '';
    elements.fileFeedback.className = 'file-feedback';
    elements.wallStage.classList.remove('has-interacted');
    resetWallPhoto();
    elements.artworkText.textContent = 'Main WallPrint';
    elements.artworkText.style.color = '#f4f4f2';
    elements.artwork.classList.remove('font-serif', 'font-condensed');
    updateModeUi(true);
    requestArtworkRender({ geometry: true, measure: true });
    elements.previewStatus.textContent = 'Vorschau bereit';
    setMessage('Motiv innerhalb der markierten Fläche einstellen. Der Randabstand von 25 cm wird automatisch eingehalten.');
    toast('Live-Test wurde zurückgesetzt.');
  }

  function initDrag() {
    elements.artwork.addEventListener('pointerdown', function (event) {
      if (state.printing || !state.visible) return;
      event.preventDefault();
      if (state.geometryDirty || !state.geometry) refreshGeometry();
      const rect = elements.wallStage.getBoundingClientRect();
      elements.artwork.setPointerCapture(event.pointerId);
      state.drag = { pointerId: event.pointerId, rect: rect };
      elements.wallStage.classList.add('has-interacted', 'is-dragging');
    });

    elements.artwork.addEventListener('pointermove', function (event) {
      if (!state.drag || state.drag.pointerId !== event.pointerId) return;
      event.preventDefault();
      const samples = event.getCoalescedEvents ? event.getCoalescedEvents() : [event];
      const sample = samples[samples.length - 1] || event;
      const rect = state.drag.rect;
      state.x = clamp(((sample.clientX - rect.left) / rect.width) * 100, 0, 100);
      state.y = clamp(((sample.clientY - rect.top) / rect.height) * 100, 0, 100);
      requestArtworkRender();
    });

    function finishDrag(event) {
      if (!state.drag || state.drag.pointerId !== event.pointerId) return;
      state.drag = null;
      elements.wallStage.classList.remove('is-dragging');
      try { elements.artwork.releasePointerCapture(event.pointerId); } catch (error) { /* no-op */ }
      requestArtworkRender();
    }

    elements.artwork.addEventListener('pointerup', finishDrag);
    elements.artwork.addEventListener('pointercancel', finishDrag);
    elements.artwork.addEventListener('lostpointercapture', function () {
      state.drag = null;
      elements.wallStage.classList.remove('is-dragging');
    });
  }

  function initEvents() {
    elements.textModeButton.addEventListener('click', function () { setMode('text'); });
    elements.imageModeButton.addEventListener('click', function () { setMode('image', true); });

    elements.textInput.addEventListener('input', function () {
      const changedMode = state.mode !== 'text';
      state.mode = 'text';
      state.visible = true;
      elements.artworkText.textContent = elements.textInput.value.trim() || 'Main WallPrint';
      if (changedMode) updateModeUi(true);
      else requestArtworkRender({ measure: true });
    });

    elements.textColor.addEventListener('input', function () {
      elements.artworkText.style.color = elements.textColor.value;
      elements.textColorValue.textContent = elements.textColor.value.toUpperCase();
    });

    elements.fontStyle.addEventListener('change', function () {
      elements.artwork.classList.toggle('font-serif', elements.fontStyle.value === 'serif');
      elements.artwork.classList.toggle('font-condensed', elements.fontStyle.value === 'condensed');
      requestArtworkRender({ measure: true });
    });

    elements.imageInput.addEventListener('change', function () {
      const file = elements.imageInput.files && elements.imageInput.files[0];
      if (file) handleArtworkFile(file);
    });

    ['dragenter', 'dragover'].forEach(function (type) {
      elements.artworkDropZone.addEventListener(type, function (event) {
        event.preventDefault();
        elements.artworkDropZone.classList.add('is-dragover');
      });
    });

    ['dragleave', 'drop'].forEach(function (type) {
      elements.artworkDropZone.addEventListener(type, function (event) {
        event.preventDefault();
        elements.artworkDropZone.classList.remove('is-dragover');
      });
    });

    elements.artworkDropZone.addEventListener('drop', function (event) {
      const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
      if (file) handleArtworkFile(file);
    });

    elements.removeBackground.addEventListener('change', refreshProcessedArtwork);
    elements.wallImageInput.addEventListener('change', function () {
      const file = elements.wallImageInput.files && elements.wallImageInput.files[0];
      if (file) handleWallFile(file);
    });
    elements.resetWallPhoto.addEventListener('click', resetWallPhoto);

    elements.sizeRange.addEventListener('input', function () {
      state.size = clamp(Number(elements.sizeRange.value) || 48, 18, 82);
      state.visible = true;
      requestArtworkRender();
    });
    elements.opacityRange.addEventListener('input', function () {
      state.opacity = clamp(Number(elements.opacityRange.value) || 100, 20, 100);
      requestArtworkRender();
    });
    elements.rotationRange.addEventListener('input', function () {
      state.rotation = clamp(Number(elements.rotationRange.value) || 0, -15, 15);
      requestArtworkRender();
    });

    $$('[data-move-x], [data-move-y]').forEach(function (button) {
      button.addEventListener('click', function () {
        moveArtwork(Number(button.dataset.moveX) || 0, Number(button.dataset.moveY) || 0);
      });
    });

    elements.centerDesign.addEventListener('click', centerArtwork);
    elements.centerDesignPad.addEventListener('click', centerArtwork);
    elements.resetAll.addEventListener('click', resetAll);
    elements.startPrint.addEventListener('click', startPrint);
    elements.replayPrint.addEventListener('click', startPrint);
    elements.stopPrint.addEventListener('click', function () { stopPrint('Die Drucksimulation wurde gestoppt.'); });
    elements.clearDesign.addEventListener('click', clearDesign);

    elements.wallStage.addEventListener('keydown', function (event) {
      const moves = {
        ArrowUp: [0, -2],
        ArrowDown: [0, 2],
        ArrowLeft: [-2, 0],
        ArrowRight: [2, 0]
      };
      if (!moves[event.key]) return;
      event.preventDefault();
      moveArtwork.apply(null, moves[event.key]);
    });

    window.addEventListener('resize', function () {
      cancelAnimationFrame(state.resizeFrame);
      state.resizeFrame = requestAnimationFrame(function () {
        state.resizeFrame = 0;
        requestArtworkRender({ geometry: true, measure: true });
        reportHeightSoon();
      });
    }, { passive: true });

    window.addEventListener('message', function (event) {
      if (!event.data || event.data.type !== 'mwp-live-test-request-height') return;
      reportHeight();
    });

    window.addEventListener('pagehide', cleanup, { once: true });
  }

  let lastReportedHeight = 0;
  let heightFrame = 0;
  let heightTimer = 0;

  function getContentHeight() {
    const target = elements.app || document.querySelector('.live-test') || document.body;
    if (!target) return 0;

    // Measure the real content node rather than document.body.scrollHeight.
    // On iOS, body.scrollHeight can equal the iframe viewport and creates a
    // feedback loop that prevents the frame from shrinking or growing correctly.
    const rect = target.getBoundingClientRect();
    const styles = window.getComputedStyle(target);
    const marginTop = parseFloat(styles.marginTop) || 0;
    const marginBottom = parseFloat(styles.marginBottom) || 0;
    return Math.ceil(Math.max(rect.height, target.offsetHeight, target.scrollHeight) + marginTop + marginBottom + 2);
  }

  function reportHeight(force) {
    cancelAnimationFrame(heightFrame);
    heightFrame = requestAnimationFrame(function () {
      heightFrame = 0;
      const height = getContentHeight();
      if (!Number.isFinite(height) || height < 300) return;
      if (!force && Math.abs(height - lastReportedHeight) < 2) return;
      lastReportedHeight = height;
      if (window.parent !== window) {
        window.parent.postMessage({ type: 'mwp-live-test-height', height: height }, '*');
      }
    });
  }

  function reportHeightSoon(delay, force) {
    clearTimeout(heightTimer);
    heightTimer = window.setTimeout(function () { reportHeight(Boolean(force)); }, Number.isFinite(delay) ? delay : 40);
  }

  function reportDuringLayoutChange() {
    [0, 60, 140, 260, 380, 520].forEach(function (delay) {
      window.setTimeout(function () { reportHeight(delay === 520); }, delay);
    });
  }

  function initHeightReporting() {
    window.__mwpReportLiveTestHeight = reportDuringLayoutChange;
    window.addEventListener('load', reportDuringLayoutChange, { once: true });

    const target = elements.app || document.querySelector('.live-test') || document.body;
    if ('ResizeObserver' in window && target) {
      const observer = new ResizeObserver(function () { reportHeightSoon(20); });
      observer.observe(target);
      const section = target.querySelector && target.querySelector('.live-test__section');
      if (section) observer.observe(section);
    }

    if ('MutationObserver' in window && target) {
      const mutations = new MutationObserver(function () { reportHeightSoon(30); });
      mutations.observe(target, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['class', 'hidden', 'open', 'aria-expanded', 'aria-hidden']
      });
    }

    document.addEventListener('transitionend', function (event) {
      if (event.target && event.target.closest && event.target.closest('.mobile-accordion')) {
        reportDuringLayoutChange();
      }
    }, true);

    document.addEventListener('toggle', reportDuringLayoutChange, true);
    document.addEventListener('click', function (event) {
      if (event.target && event.target.closest && event.target.closest('[data-mobile-accordion-trigger], summary')) {
        reportDuringLayoutChange();
      }
    }, true);

    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', function () { reportHeightSoon(50, true); }, { passive: true });
    }

    reportDuringLayoutChange();
  }

  function initAccordion() {
    if (!elements.controlsCard || !elements.accordionButtons.length) return;

    function setOpenItem(nextKey, allowClose) {
      const nextItem = elements.accordionItems.find(function (item) {
        return item.dataset.mobileAccordionItem === nextKey;
      });
      if (!nextItem) return;

      const wasOpen = nextItem.classList.contains('is-open');
      const shouldOpen = allowClose ? !wasOpen : true;

      elements.accordionItems.forEach(function (item) {
        const open = item === nextItem && shouldOpen;
        item.classList.toggle('is-open', open);
        const trigger = item.querySelector('[data-mobile-accordion-trigger]');
        const content = item.querySelector('.mobile-accordion__content');
        if (trigger) trigger.setAttribute('aria-expanded', String(open));
        if (content) {
          content.setAttribute('aria-hidden', String(!open));
          if ('inert' in content) content.inert = !open;
        }
      });

      requestArtworkRender({ geometry: true, measure: true });
      reportDuringLayoutChange();
    }

    document.documentElement.classList.add('mobile-accordion-ready', 'desktop-accordion-ready');
    const current = elements.accordionItems.find(function (item) { return item.classList.contains('is-open'); });
    setOpenItem(current ? current.dataset.mobileAccordionItem : 'motiv', false);

    elements.accordionButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        setOpenItem(button.dataset.mobileAccordionTrigger, true);
      });
    });
  }

  function initPerformanceMode() {
    function updateMode() {
      const constrained = lowPowerDevice || compactViewport.matches;
      document.documentElement.classList.toggle('live-test-low-power', constrained);
      elements.wallStage.classList.toggle('is-low-power', constrained);
    }
    updateMode();
    if (compactViewport.addEventListener) compactViewport.addEventListener('change', updateMode);
  }

  function cleanup() {
    clearTimeout(state.printFinishTimer);
    clearInterval(state.progressTimer);
    clearTimeout(state.resetProgressTimer);
    clearTimeout(heightTimer);
    cancelAnimationFrame(state.renderFrame);
    cancelAnimationFrame(state.resizeFrame);
    cancelAnimationFrame(heightFrame);
    state.processingToken++;
    revokeUrl(state.originalArtworkUrl);
    if (state.processedArtworkUrl !== state.originalArtworkUrl) revokeUrl(state.processedArtworkUrl);
    revokeUrl(state.wallObjectUrl);
    cancelBackgroundWork();
  }

  function init() {
    if (!elements.wallStage || !elements.artwork) return;
    initPerformanceMode();
    elements.artworkText.textContent = elements.textInput.value.trim() || 'Main WallPrint';
    elements.artworkText.style.color = elements.textColor.value;
    elements.textColorValue.textContent = elements.textColor.value.toUpperCase();
    elements.artwork.classList.toggle('font-serif', elements.fontStyle.value === 'serif');
    elements.artwork.classList.toggle('font-condensed', elements.fontStyle.value === 'condensed');
    initEvents();
    initDrag();
    updateModeUi(false);
    flushArtworkRender({ geometry: true, measure: true });
    initAccordion();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        requestArtworkRender({ geometry: true, measure: true });
        reportHeightSoon(20);
      });
    }
    initHeightReporting();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
