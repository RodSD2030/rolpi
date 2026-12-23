export const NETWORK = 'Red de especialistas Rolpi';

export const CATS = {
  marketplaces: 'Marketplaces',
  identidad: 'Identidad de marca',
  registro: 'Registro de marca',
  crm: 'CRM y relaciones públicas',
  otra: 'Otra especialidad',
};

export const SERVICE_SUGGESTIONS = {
  marketplaces: ['Lanzamiento de tu cuenta en Amazon o Mercado Libre', 'Diagnóstico y plan de acción', 'Consultoría 360'],
  identidad: ['Identidad de marca completa', 'Logotipo y paleta de colores', 'Manual de identidad y aplicaciones'],
  registro: ['Registro de marca (incluye estudio de factibilidad)', 'Solo estudio de factibilidad', 'Seguimiento de tu trámite'],
  crm: ['Implementación de tu CRM', 'Seguimiento de clientes', 'Manejo de reputación'],
  otra: [],
};

export const CUSTOM_UNIT = 'A la medida';
export const PRICE_UNITS = ['por proyecto', 'al mes', 'por sesión', CUSTOM_UNIT];

export const SPEC_LINKS = [
  { k: 'web', icon: 'Globe', ph: 'Página web: www.tumarca.com' },
  { k: 'ig', icon: 'Instagram', ph: 'Instagram: @tumarca' },
  { k: 'fb', icon: 'Facebook', ph: 'Facebook: /tumarca' },
  { k: 'tt', icon: 'AtSign', ph: 'TikTok: @tumarca' },
  { k: 'li', icon: 'Linkedin', ph: 'LinkedIn: /company/tumarca' },
];

export const EMPTY_DRAFT = {
  name: '', specialty: '', category: '', about: '', whatsapp: '', services: [],
  price_unit: CUSTOM_UNIT, price_amount: '', links: {}, portfolio: [], portfolio_notes: [], testimonials: [], doors: [],
};

// Cada marca tiene como máximo 3 "puertas": lo que Rolpi le muestra al cliente.
export const MAX_DOORS = 3;
export const DOOR_KINDS = { precio: 'Desde un precio', cotizacion: 'Cotización a la medida', llamada: 'Primero una llamada' };
export const UNIT_OPTS = ['por proyecto', 'al mes', 'por sesión'];
export const TESTI_KINDS = { todo: 'Le hice todo', oriente: 'Lo orienté', mejoro: 'Ya vendía y mejoró' };
export const emptyDoor = () => ({ name: '', desc: '', kind: 'cotizacion', amount: '', unit: 'por proyecto' });
export const doorPrice = (d) => (d.kind === 'precio' && Number(d.amount) > 0 ? `Desde $${fmtMoney(d.amount)} ${d.unit || 'por proyecto'}` : d.kind === 'llamada' ? 'Primero una llamada' : 'Cotización a la medida');
// Perfiles anteriores a las puertas: sus servicios se vuelven puertas.
export function doorsOf(s) {
  if (Array.isArray(s.doors) && s.doors.length) return s.doors;
  return (s.services || []).slice(0, MAX_DOORS).map((name, i) => ({ name, desc: '', kind: i === 0 && Number(s.price_amount) > 0 ? 'precio' : 'cotizacion', amount: i === 0 && s.price_amount ? String(s.price_amount) : '', unit: i === 0 && PRICE_UNITS.includes(s.price_unit) && s.price_unit !== CUSTOM_UNIT ? s.price_unit : 'por proyecto' }));
}

export const fmtMoney = (n) => Number(n || 0).toLocaleString('es-MX');

export function priceLabel(s) {
  const custom = s.price_unit === CUSTOM_UNIT || !Number(s.price_amount);
  return custom ? 'Cotización a la medida' : `Desde $${fmtMoney(s.price_amount)} ${s.price_unit}`;
}

export const linkSlug = (s) =>
  (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 40);

export const linkUrl = (s) => `${window.location.host}/r/${s.slug}`;

export const STATUS_LABEL = { pending: 'En revisión', approved: 'Aprobada', rejected: 'Necesita cambios' };

// ───────────── Diagnóstico para clientes ─────────────
export const QUESTIONS = [
  { key: 'canal', title: '¿Ya vendes en Amazon o Mercado Libre?', expr: 'explaining', opts: [{ id: 'no', label: 'Todavía no, estoy empezando' }, { id: 'uno', label: 'Sí, en uno de los dos' }, { id: 'dos', label: 'Sí, en los dos' }] },
  { key: 'registro', title: '¿Tu marca está registrada ante el IMPI?', expr: 'thinking', opts: [{ id: 'si', label: 'Sí, ya está registrada' }, { id: 'tramite', label: 'Está en trámite' }, { id: 'empiezo', label: 'Todavía no, estoy empezando' }, { id: 'no', label: 'No' }, { id: 'nose', label: 'No sé' }] },
  { key: 'identidad', title: '¿Tienes manual de identidad?', sub: 'Logo, colores y tipografías definidos.', expr: 'neutral', opts: [{ id: 'si', label: 'Sí, completo' }, { id: 'logo', label: 'Solo tengo logo' }, { id: 'empiezo', label: 'Todavía no, estoy empezando' }, { id: 'no', label: 'No' }] },
  { key: 'seguimiento', title: '¿Cómo das seguimiento a tus clientes?', expr: 'thinking', opts: [{ id: 'crm', label: 'Con un CRM' }, { id: 'manual', label: 'En Excel o WhatsApp' }, { id: 'no', label: 'No les doy seguimiento' }, { id: 'sinclientes', label: 'Todavía no tengo clientes' }] },
  { key: 'freno', title: '¿Qué es lo que más te frena hoy?', expr: 'explaining', opts: [{ id: 'empiezo', label: 'Estoy empezando y no sé por dónde' }, { id: 'ventas', label: 'Vendo poco' }, { id: 'visibles', label: 'No me encuentran' }, { id: 'copia', label: 'Me copian la marca o el producto' }, { id: 'imagen', label: 'Mi marca se ve poco profesional' }, { id: 'clientes', label: 'Pierdo clientes o reseñas' }] },
];

// Rolpi diagnostica el problema; no da el paso a paso (eso es lo que vende cada especialista).
const AREAS = {
  marketplaces: { title: 'Vender más en marketplaces', why: { no: 'Todavía no estás en Amazon ni en Mercado Libre, y ahí ya están tus compradores.', uno: 'Estás en un solo marketplace; el otro es un canal que hoy no aprovechas.', dos: 'Ya estás en los dos. Posicionar mejor tus publicaciones puede subir tus ventas.' }, frenoWhy: 'Dices que vendes poco, que no te encuentran o que apenas empiezas: conviene planear cómo vas a vender en marketplaces desde el inicio.' },
  registro: { title: 'Proteger tu marca', why: { no: 'Tu marca no está protegida. Amazon pide tener marca registrada o en trámite para inscribirla en Brand Registry.', empiezo: 'Estás empezando: es el mejor momento para proteger tu nombre antes de lanzar y que nadie más lo use.', nose: 'Conviene confirmar si tu marca está protegida antes de crecer.', tramite: 'Tu registro está en trámite; dale seguimiento para no perder la protección.' }, frenoWhy: 'Si te copian, registrar tu marca es la forma de defenderla.' },
  identidad: { title: 'Una identidad de marca consistente', why: { no: 'Sin manual de identidad, tu marca se ve distinta en cada publicación.', empiezo: 'Estás empezando: definir tu identidad desde cero, antes de lanzar, te ahorra rehacer todo después.', logo: 'Tienes logo, pero sin colores ni tipografías definidas tu marca pierde consistencia.' }, frenoWhy: 'Si tu marca se ve poco profesional, un manual de identidad lo resuelve de raíz.' },
  crm: { title: 'Seguimiento de clientes y reputación', why: { no: 'Sin seguimiento pierdes clientes que podrían volver a comprar.', manual: 'Llevarlo en Excel o WhatsApp se complica cuando creces.' }, frenoWhy: 'Si pierdes clientes o reseñas, un buen seguimiento los recupera.' },
};
const AREA_BASE = { marketplaces: ['canal', { no: 3, uno: 2, dos: 1 }], registro: ['registro', { no: 3, empiezo: 3, nose: 2, tramite: 1 }], identidad: ['identidad', { no: 3, empiezo: 3, logo: 2 }], crm: ['seguimiento', { no: 3, manual: 2 }] };
const FRENO_AREA = { empiezo: 'marketplaces', ventas: 'marketplaces', visibles: 'marketplaces', copia: 'registro', imagen: 'identidad', clientes: 'crm' };
export const LEVEL_LABEL = { 3: 'Prioridad alta', 2: 'Prioridad media', 1: 'Oportunidad' };
export const OLPROS_SLUG = 'olpros';

// La ruta va en orden de construcción: primero la base de la marca (identidad, protección), luego vender, luego dar seguimiento.
const ROUTE = ['identidad', 'registro', 'marketplaces', 'crm'];

// En marketplaces siempre va primero OLPROS; después la marca que compartió el link; después el resto.
export function diagnose(ans, brands, referrerId) {
  const rank = (b) => (b.slug === OLPROS_SLUG ? 0 : b.id === referrerId ? 1 : 2);
  return Object.keys(AREAS).map((cat) => {
    const [k, map] = AREA_BASE[cat];
    let level = map[ans[k]] || 0;
    let why = AREAS[cat].why[ans[k]];
    if (FRENO_AREA[ans.freno] === cat) { if (!level) { level = 1; why = AREAS[cat].frenoWhy; } else level = Math.min(3, level + 1); }
    const specialists = brands.filter((b) => b.category === cat || (cat === 'marketplaces' && b.slug === OLPROS_SLUG)).sort((a, b) => rank(a) - rank(b));
    return { cat, level, why, title: AREAS[cat].title, specialists };
  }).filter((a) => a.level > 0).sort((a, b) => ROUTE.indexOf(a.cat) - ROUTE.indexOf(b.cat));
}
export const answerLabel = (q, ans) => (q.opts.find((o) => o.id === ans[q.key]) || {}).label || '';
export const whatsappUrl = (phone, text) => `https://wa.me/${String(phone).replace(/\D/g, '').replace(/^(\d{10})$/, '52$1')}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

// Primer mensaje para el cliente, ya escrito (la marca lo puede cambiar antes de enviar).
export function firstMessage(lead, brand) {
  const first = String(lead.name || '').trim().split(/\s+/)[0] || '';
  const door = lead.answers && lead.answers.door;
  return `Hola${first ? ` ${first}` : ''}, te escribo de ${brand || 'OLPROS'}. Vi que hiciste tu diagnóstico con Rolpi${door ? ` y te interesa "${door}"` : ''}. ¿Tienes unos minutos para platicar?`;
}
