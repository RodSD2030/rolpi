// Detecta si Rolpi ya está instalada y guarda el aviso de instalación de Chrome/Android (llega una sola vez, al cargar).
let deferred = null;
const listeners = new Set();
const notify = () => listeners.forEach((l) => l());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; notify(); });
  window.addEventListener('appinstalled', () => { deferred = null; notify(); });
}

export const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
export const canPromptInstall = () => !!deferred;
export async function promptInstall() {
  if (!deferred) return false;
  deferred.prompt();
  const r = await deferred.userChoice;
  deferred = null; notify();
  return r.outcome === 'accepted';
}

export const isStandalone = () => typeof window !== 'undefined' && ((window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true);
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isAndroid = () => /android/i.test(navigator.userAgent);
// En iPhone solo Safari puede instalar; Chrome, Instagram, WhatsApp, etc. traen otro nombre en el navegador.
export const isIOSSafari = () => isIOS() && /safari/i.test(navigator.userAgent) && !/crios|fxios|edgios|instagram|fban|fbav|line|gsa/i.test(navigator.userAgent);

const KEY = 'rolpi-install-dismissed';
export const wasDismissed = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
export const dismiss = () => { try { localStorage.setItem(KEY, '1'); } catch { /* sin almacenamiento: volverá a salir */ } };
