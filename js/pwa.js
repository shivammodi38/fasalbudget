import { getSavedLanguage } from './storage.js';

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Service worker registration failed or unsupported; app still works online
    });
  });
}

function getConnectivityText(isOnline, lang) {
  if (lang === 'hi') {
    return isOnline
      ? 'इंटरनेट जुड़ा है'
      : 'इंटरनेट नहीं है — आपकी सहेजी योजनाएं और कैलकुलेटर अभी भी काम करते हैं।';
  }
  return isOnline
    ? 'Internet connected'
    : 'No internet — your saved plans and calculators still work.';
}

function initConnectivityIndicator() {
  const main = document.querySelector('main');
  if (!main) return;

  const pill = document.createElement('div');
  pill.id = 'connectivity-pill';
  pill.setAttribute('role', 'status');
  pill.className = 'no-print inline-flex items-center gap-2 self-start px-3 py-1.5 rounded-full border border-outline-variant bg-surface-card font-label text-label-md text-on-surface-variant';
  main.prepend(pill);

  function update() {
    const isOnline = navigator.onLine !== false;
    const lang = getSavedLanguage();
    const dotColor = isOnline ? 'bg-primary' : 'bg-harvest-yellow';
    pill.innerHTML = `<span class="w-2.5 h-2.5 rounded-full ${dotColor} shrink-0"></span><span>${getConnectivityText(isOnline, lang)}</span>`;
  }

  window.addEventListener('online', update);
  window.addEventListener('offline', update);
  window.addEventListener('fasalbudget:langchange', update);
  update();
}

initConnectivityIndicator();
