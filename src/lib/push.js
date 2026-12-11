import { DEMO, supabase } from './supabase';

const KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY;

const toBytes = (b64) => {
  const raw = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

// 'unsupported' | 'needs-install' (iPhone sin instalar) | 'denied' | 'off' | 'on'
export async function pushState() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    return isIOS() && !installed() ? 'needs-install' : 'unsupported';
  }
  if (Notification.permission === 'denied') return 'denied';
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = reg && (await reg.pushManager.getSubscription());
    return sub && Notification.permission === 'granted' ? 'on' : 'off';
  } catch { return 'off'; }
}

export async function enablePush() {
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return pushState();
  if (!KEY) throw new Error('Los avisos todavía no están configurados.');
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(KEY) }));
  const j = sub.toJSON();
  if (!DEMO) {
    const { error } = await supabase.rpc('save_push_sub', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
    if (error) { await sub.unsubscribe(); throw new Error('No pude activar los avisos. Intenta de nuevo.'); }
  }
  return 'on';
}

export async function disablePush() {
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = reg && (await reg.pushManager.getSubscription());
    if (sub) {
      if (!DEMO) await supabase.rpc('remove_push_sub', { p_endpoint: sub.endpoint });
      await sub.unsubscribe();
    }
  } catch { /* si falla, el aviso simplemente deja de servir */ }
}

// Devuelve cuántos aparatos suyos están registrados (0 = ninguno, así que no hay a quién avisar).
export async function sendTestPush() {
  if (DEMO) {
    const reg = await navigator.serviceWorker.ready;
    await reg.showNotification('Rolpi: aviso de prueba', { body: 'Si ves esto, los avisos funcionan en este aparato.', icon: '/rolpi-pleased.png', badge: '/icon-192.png' });
    return 1;
  }
  const { data, error } = await supabase.rpc('send_test_push');
  if (error) throw new Error('No pude mandar el aviso de prueba. Corre el paso 6b en Supabase.');
  return data;
}
