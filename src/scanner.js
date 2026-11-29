// ISBN barcode scanner. The camera reads the EAN-13 barcode on the back of a book.
// Android Chrome has a built-in BarcodeDetector; elsewhere (iPhone Safari, Firefox) a
// WebAssembly reader is loaded the first time the camera opens. Its .wasm file is served
// from this site, not a CDN.
import { t } from './i18n.js';

export const canScan = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.isSecureContext);

let detectorP = null;
function getDetector() {
  if (!detectorP) detectorP = (async () => {
    const formats = ['ean_13'];
    if ('BarcodeDetector' in window) {
      try {
        const ok = await window.BarcodeDetector.getSupportedFormats();
        if (ok.includes('ean_13')) return new window.BarcodeDetector({ formats });
      } catch (e) { /* fall back to the WebAssembly reader */ }
    }
    const [{ BarcodeDetector, prepareZXingModule }, { default: wasmUrl }] = await Promise.all([
      import('barcode-detector/ponyfill'),
      import('zxing-wasm/reader/zxing_reader.wasm?url'),
    ]);
    prepareZXingModule({ overrides: { locateFile: (path, prefix) => (path.endsWith('.wasm') ? wasmUrl : prefix + path) } });
    return new BarcodeDetector({ formats });
  })().catch((e) => { detectorP = null; throw e; });
  return detectorP;
}

// A scanned code or typed text → ISBN-13, or null. Accepts ISBN-10 (converted) and ISBN-13,
// with or without hyphens and spaces; the check digit must be right.
export function toIsbn(raw) {
  const s = String(raw || '').replace(/[\s-]/g, '').toUpperCase();
  if (/^97[89]\d{10}$/.test(s)) {
    const sum = [...s.slice(0, 12)].reduce((a, d, i) => a + (+d) * (i % 2 ? 3 : 1), 0);
    return (10 - (sum % 10)) % 10 === +s[12] ? s : null;
  }
  if (/^\d{9}[\dX]$/.test(s)) {
    const sum = [...s].reduce((a, d, i) => a + (d === 'X' ? 10 : +d) * (10 - i), 0);
    if (sum % 11) return null;
    const body = '978' + s.slice(0, 9);
    const c = (10 - ([...body].reduce((a, d, i) => a + (+d) * (i % 2 ? 3 : 1), 0) % 10)) % 10;
    return body + c;
  }
  return null;
}

// Opens a full-screen camera view. Resolves with an ISBN-13, or null if the reader closed it.
export function scanIsbn() {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'scanner';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', t('scan'));
    el.innerHTML = `
      <video playsinline muted autoplay></video>
      <div class="scan-frame" aria-hidden="true"></div>
      <p class="scan-msg" aria-live="polite">${t('scanStarting')}</p>
      <button type="button" class="btn scan-close">${t('cancel')}</button>`;
    document.body.appendChild(el);
    const video = el.querySelector('video'), msg = el.querySelector('.scan-msg');
    let stream = null, timer = null, done = false;

    const finish = (isbn) => {
      if (done) return; done = true;
      clearTimeout(timer);
      if (stream) stream.getTracks().forEach(tr => tr.stop());
      window.removeEventListener('keydown', onKey, true);
      el.remove();
      resolve(isbn);
    };
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); finish(null); } };
    window.addEventListener('keydown', onKey, true);
    el.querySelector('.scan-close').addEventListener('click', () => finish(null));

    (async () => {
      if (!canScan()) { msg.textContent = t('scanUnavailable'); return; }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } });
      } catch (e) {
        msg.textContent = e && e.name === 'NotAllowedError' ? t('scanDenied') : t('scanUnavailable');
        return;
      }
      if (done) { stream.getTracks().forEach(tr => tr.stop()); return; }
      video.srcObject = stream;
      try { await video.play(); } catch (e) { /* autoplay is allowed for muted video */ }
      let detector;
      try { detector = await getDetector(); } catch (e) { msg.textContent = t('scanUnavailable'); return; }
      msg.textContent = t('scanHint');
      const tick = async () => {
        if (done) return;
        try {
          if (video.readyState >= 2) {
            const codes = await detector.detect(video);
            for (const c of codes) {
              const isbn = toIsbn(c.rawValue);
              if (isbn) return finish(isbn);
              if (c.rawValue) msg.textContent = t('scanNotIsbn');
            }
          }
        } catch (e) { /* a frame that could not be read; try the next one */ }
        timer = setTimeout(tick, 180);
      };
      tick();
    })();
  });
}
