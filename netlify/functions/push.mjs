// Manda avisos al celular (Web Push). Lo llama la base de datos con la lista de aparatos ya incluida,
// así que esta función no necesita acceso a la base. Variables en Netlify: NOTIFY_SECRET, VAPID_PRIVATE_KEY.
import * as webpush from 'web-push';

const PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || 'BHNgmlHZCzeBAvHSWR5kK3FoDYp1ydJgrS6NkJ907-bMejB-HfoCTN5ouwqfcmRucfIg9DcW5wTY1YjNjQfgl4Q';
const MOODS = ['alert', 'explaining', 'thinking', 'worried', 'sad', 'pleased'];

export const deps = { webpush };

export function buildPayload(b) {
  return JSON.stringify({
    title: String(b.title || 'Rolpi').slice(0, 80),
    body: String(b.body || '').slice(0, 200),
    mood: MOODS.includes(b.mood) ? b.mood : 'explaining',
    url: typeof b.url === 'string' && b.url.startsWith('/') && !b.url.startsWith('//') ? b.url : '/',
    tag: 'rolpi-pendientes',
  });
}

export default async (req) => {
  if (req.method !== 'POST') return new Response('Método no permitido', { status: 405 });
  if (!process.env.NOTIFY_SECRET || req.headers.get('x-secret') !== process.env.NOTIFY_SECRET) return new Response('No autorizado', { status: 401 });
  if (!process.env.VAPID_PRIVATE_KEY) return new Response('Falta VAPID_PRIVATE_KEY', { status: 500 });

  let b;
  try { b = await req.json(); } catch { return new Response('Datos inválidos', { status: 400 }); }
  const subs = Array.isArray(b.subs) ? b.subs.slice(0, 50) : [];
  deps.webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:rodrigo@olpros.com.mx', PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
  const payload = buildPayload(b);

  const results = await Promise.all(subs.map(async (s) => {
    if (!s || typeof s.endpoint !== 'string' || !s.keys) return { ok: false, status: 400 };
    try { await deps.webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, payload, { TTL: 60 * 60 * 24 }); return { ok: true }; }
    catch (e) { return { ok: false, status: e.statusCode || 500 }; } // 404/410: el aparato ya no existe
  }));
  return Response.json({ sent: results.filter((r) => r.ok).length, failed: results.filter((r) => !r.ok).length, gone: results.filter((r) => r.status === 404 || r.status === 410).length });
};
