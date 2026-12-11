// Manda los correos de aviso de Rolpi con Resend.
// Lo llama la base de datos (Supabase) cuando entra una marca o un cliente, o cuando OLPROS revisa una marca.
// Variables en Netlify: RESEND_API_KEY, NOTIFY_SECRET (y opcionales AVISOS_ADMIN y AVISOS_FROM).

const SITE = process.env.URL || 'https://rolpi.netlify.app';
const admins = () => (process.env.AVISOS_ADMIN || 'rodrigo@olpros.com.mx,kaliastz88@gmail.com').split(',').map((x) => x.trim()).filter(Boolean);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const wrap = (title, lines, button) => `<div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:0 auto;color:#112e5c">
<h2 style="margin:0 0 12px">${esc(title)}</h2>
${lines.filter(Boolean).map((l) => `<p style="margin:0 0 10px;font-size:15px;line-height:1.5">${l}</p>`).join('')}
${button ? `<p style="margin:18px 0"><a href="${esc(button.url)}" style="background:#04fdc2;color:#112e5c;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:700">${esc(button.label)}</a></p>` : ''}
<p style="margin:18px 0 0;font-size:12px;color:#5b6676">Rolpi · Red de especialistas OLPROS</p></div>`;

// Devuelve la lista de correos que hay que mandar para cada evento.
export function buildMessages(p) {
  const out = [];
  const add = (to, subject, html) => { (Array.isArray(to) ? to : [to]).filter(Boolean).forEach((t) => out.push({ to: t, subject, html })); };
  switch (p.event) {
    case 'brand_new':
    case 'brand_resubmitted':
      add(admins(), p.event === 'brand_new' ? `Nueva marca por revisar: ${p.name}` : `${p.name} corrigió su perfil y espera revisión`,
        wrap(p.event === 'brand_new' ? 'Hay una marca nueva' : 'Una marca corrigió su perfil', [`<strong>${esc(p.name)}</strong>${p.specialty ? ` · ${esc(p.specialty)}` : ''}`, 'Entra al panel para aprobarla o pedirle cambios.'], { label: 'Revisar marcas', url: SITE }));
      break;
    case 'brand_approved':
      add(p.email, 'Tu marca ya está en la red de Rolpi', wrap('¡Tu marca fue aprobada!', [`<strong>${esc(p.name)}</strong> ya está en la red. Este es tu link para compartir con tus clientes:`, `<a href="${esc(SITE)}/r/${esc(p.slug)}">${esc(SITE)}/r/${esc(p.slug)}</a>`], { label: 'Entrar a mi cuenta', url: SITE }));
      break;
    case 'brand_changes':
      add(p.email, 'OLPROS te pide unos ajustes', wrap('Te pedimos unos ajustes', [`Antes de publicar <strong>${esc(p.name)}</strong>, OLPROS pide esto:`, `<em>${esc(p.note)}</em>`], { label: 'Corregir mi perfil', url: SITE }));
      break;
    case 'lead_new': {
      const l = p.lead || {};
      const body = [`<strong>${esc(l.name)}</strong> dejó sus datos.`, l.message ? `“${esc(l.message)}”` : '', `WhatsApp o teléfono: ${esc(l.phone)}${l.email ? ` · ${esc(l.email)}` : ''}`,
        p.wants && p.wants.name ? `Quiere hablar con ${esc(p.wants.name)}.` : '', p.referrer && p.referrer.name ? `Llegó por el link de ${esc(p.referrer.name)}.` : ''];
      const subject = `Nuevo cliente: ${l.name}`;
      const html = wrap('Llegó un cliente nuevo', body, { label: 'Ver clientes', url: SITE });
      const to = new Set([...admins(), p.wants && p.wants.email, p.referrer && p.referrer.email].filter(Boolean));
      add([...to], subject, html);
      break;
    }
    default:
  }
  return out;
}

async function send(m) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.AVISOS_FROM || 'Rolpi <onboarding@resend.dev>', to: [m.to], subject: m.subject, html: m.html }),
  });
  return { to: m.to, ok: r.ok, status: r.status };
}

export default async (req) => {
  if (req.method !== 'POST') return new Response('Método no permitido', { status: 405 });
  if (!process.env.NOTIFY_SECRET || req.headers.get('x-secret') !== process.env.NOTIFY_SECRET) return new Response('No autorizado', { status: 401 });
  if (!process.env.RESEND_API_KEY) return new Response('Falta RESEND_API_KEY', { status: 500 });
  let payload;
  try { payload = await req.json(); } catch { return new Response('Datos inválidos', { status: 400 }); }
  // Se manda uno por uno: si un correo falla (por ejemplo, un dominio sin verificar), los demás sí salen.
  const results = [];
  for (const m of buildMessages(payload)) results.push(await send(m).catch(() => ({ to: m.to, ok: false })));
  return new Response(JSON.stringify(results), { status: 200, headers: { 'Content-Type': 'application/json' } });
};
