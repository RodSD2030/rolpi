export const NETWORK = 'Red de especialistas Rolpi';

export const CATS = {
  marketplaces: 'Marketplaces',
  identidad: 'Identidad de marca',
  registro: 'Registro de marca',
  crm: 'CRM y relaciones públicas',
  otra: 'Otra especialidad',
};

export const SERVICE_SUGGESTIONS = {
  marketplaces: ['Alta en Amazon y Mercado Libre', 'Posicionamiento de publicaciones', 'Contenido A+', 'Publicidad dentro del marketplace'],
  identidad: ['Manual de identidad', 'Logotipo', 'Paleta de colores y tipografías', 'Aplicaciones de marca'],
  registro: ['Búsqueda de anterioridades', 'Registro de marca ante el IMPI', 'Seguimiento del trámite', 'Renovaciones'],
  crm: ['Implementación de CRM', 'Seguimiento de clientes', 'Relaciones públicas', 'Manejo de reputación'],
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
  name: '', specialty: '', category: '', about: '', services: [],
  price_unit: CUSTOM_UNIT, price_amount: '', links: {}, portfolio: [], testimonials: [],
};

export const fmtMoney = (n) => Number(n || 0).toLocaleString('es-MX');

export function priceLabel(s) {
  const custom = s.price_unit === CUSTOM_UNIT || !Number(s.price_amount);
  return custom ? 'Cotización a la medida' : `Desde $${fmtMoney(s.price_amount)} ${s.price_unit}`;
}

export const linkSlug = (s) =>
  (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 40);

export const linkUrl = (s) => `${window.location.host}/r/${s.slug}`;

export const STATUS_LABEL = { pending: 'En revisión', approved: 'Aprobada', rejected: 'Necesita cambios' };
