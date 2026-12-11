// La cara de Rolpi depende de cuánto tiempo lleva algo sin atenderse.
// Mismos tiempos y textos que los recordatorios por notificación (supabase/paso6-avisos-push.sql).
const HOUR = 3600 * 1000;

export function ageHours(dates) {
  const t = dates.map((d) => new Date(d).getTime()).filter(Number.isFinite);
  return t.length ? (Date.now() - Math.min(...t)) / HOUR : 0;
}

export function moodFromAge(hours) {
  if (hours < 2) return 'alert';
  if (hours < 12) return 'explaining';
  if (hours < 36) return 'thinking';
  if (hours < 96) return 'worried';
  return 'sad';
}

const plural = (n, one, many) => (n === 1 ? one : many);
const days = (h) => Math.max(1, Math.round(h / 24));

// who: 'brand' (sus clientes sin contactar) o 'admin' (marcas por revisar + clientes sin contactar)
export function moodFor(who, { leads = 0, brands = 0, hours = 0 }) {
  const n = leads + brands;
  if (n === 0) return { mood: 'pleased', text: who === 'admin' ? 'Todo al día. No hay nada por revisar.' : 'Todo al día. No tienes clientes esperando respuesta.', level: 0 };
  const mood = moodFromAge(hours);
  const d = days(hours);
  if (who === 'brand') {
    const c = plural(leads, 'cliente', 'clientes');
    const text = {
      alert: leads === 1 ? '¡Te llegó un cliente nuevo! Escríbele cuando puedas.' : `¡Te llegaron ${leads} clientes nuevos! Escríbeles cuando puedas.`,
      explaining: `Tienes ${leads} ${c} esperando respuesta. Entre más rápido contestes, más fácil es que cierren contigo.`,
      thinking: `${leads} ${c} ${plural(leads, 'sigue', 'siguen')} sin respuesta. Ya pasó más de medio día.`,
      worried: `Van ${d} días y ${leads} ${c} ${plural(leads, 'no ha', 'no han')} recibido respuesta. Se pueden enfriar.`,
      sad: `Llevan ${d} días esperando. Si ya los contactaste, márcalos como Contactado y listo.`,
    }[mood];
    return { mood, text, level: 1 + ['alert', 'explaining', 'thinking', 'worried', 'sad'].indexOf(mood) };
  }
  const partes = [brands ? `${brands} ${plural(brands, 'marca', 'marcas')} por revisar` : '', leads ? `${leads} ${plural(leads, 'cliente', 'clientes')} sin contactar` : ''].filter(Boolean).join(' y ');
  const text = {
    alert: `¡Hay algo nuevo! ${partes}.`,
    explaining: `Tienes pendiente: ${partes}.`,
    thinking: `Sigue pendiente: ${partes}. Ya pasó más de medio día.`,
    worried: `Van ${d} días con ${partes}. Las marcas y los clientes están esperando.`,
    sad: `Llevan ${d} días esperando: ${partes}.`,
  }[mood];
  return { mood, text, level: 1 + ['alert', 'explaining', 'thinking', 'worried', 'sad'].indexOf(mood) };
}

// Número rojo sobre el ícono de la app instalada (donde el sistema lo permite).
export function setBadge(n) {
  try { if (navigator.setAppBadge) { if (n > 0) navigator.setAppBadge(n); else navigator.clearAppBadge(); } } catch { /* no disponible */ }
}
